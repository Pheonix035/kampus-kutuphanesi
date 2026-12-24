import asyncio
from collections import defaultdict, deque
from datetime import datetime, timedelta, timezone
from threading import Lock
from time import monotonic
from typing import Annotated

import bcrypt
import jwt
from fastapi import APIRouter, Depends, HTTPException, Request, WebSocket, WebSocketDisconnect
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from sqlalchemy import select

from .modeller import Kullanici
from .semalar import Kayit, Profil, Token
from .veritabani import DB, ayar

router = APIRouter()
oauth = OAuth2PasswordBearer(tokenUrl="auth/token")
anahtar = ayar.secret_key.get_secret_value()
denemeler = defaultdict(deque)
kilit = Lock()


def ozet(sifre: str):
    return bcrypt.hashpw(sifre.encode(), bcrypt.gensalt()).decode()


def coz(token: str):
    try:
        return jwt.decode(token, anahtar, algorithms=["HS256"], options={"require": ["exp", "sub"]})
    except jwt.InvalidTokenError:
        raise HTTPException(401, "Oturum geçersiz veya süresi doldu.")


def mevcut(db: DB, token: Annotated[str, Depends(oauth)]):
    kisi = db.get(Kullanici, int(coz(token)["sub"]))
    if not kisi:
        raise HTTPException(401, "Hesap bulunamadı.")
    return kisi


Kisi = Annotated[Kullanici, Depends(mevcut)]


def rol_gerekli(rol):
    def kontrol(kisi: Kisi):
        if kisi.rol != rol:
            raise HTTPException(403, "Bu işlem için yetkiniz yok.")
        return kisi
    return kontrol


Uye = Annotated[Kullanici, Depends(rol_gerekli("uye"))]
Gorevli = Annotated[Kullanici, Depends(rol_gerekli("kutuphaneci"))]


@router.post("/auth/kayit", response_model=Profil, status_code=201)
def kayit(veri: Kayit, db: DB):
    kisi = Kullanici(kullanici_adi=veri.kullanici_adi, sifre_ozeti=ozet(veri.sifre))
    db.add(kisi)
    db.commit()
    return kisi


@router.post("/auth/token", response_model=Token)
def giris(request: Request, db: DB, form: Annotated[OAuth2PasswordRequestForm, Depends()]):
    with kilit:
        zaman = monotonic()
        liste = denemeler[request.client.host]
        while liste and liste[0] <= zaman - 60:
            liste.popleft()
        if len(liste) >= 12:
            raise HTTPException(429, "Çok fazla giriş denemesi. Bir dakika bekleyin.")
        liste.append(zaman)
    kisi = db.scalar(select(Kullanici).where(Kullanici.kullanici_adi == form.username))
    parola = form.password.encode()
    if not kisi or len(parola) > 72 or not bcrypt.checkpw(parola, kisi.sifre_ozeti.encode()):
        raise HTTPException(401, "Kullanıcı adı veya şifre hatalı.")
    bitis = datetime.now(timezone.utc) + timedelta(hours=2)
    return Token(access_token=jwt.encode({"sub": str(kisi.id), "exp": bitis}, anahtar, algorithm="HS256"))


@router.get("/auth/ben", response_model=Profil)
def profil(kisi: Kisi):
    return kisi


@router.get("/uyeler", response_model=list[Profil])
def uyeler(db: DB, gorevli: Gorevli):
    return db.scalars(select(Kullanici).where(Kullanici.rol == "uye").order_by(Kullanici.id)).all()


# Tek sunucu sürecinde, aynı üyeye ait birden fazla sekme olabilir.
sekmeler: dict[int, set[WebSocket]] = defaultdict(set)


@router.websocket("/bildirimler")
async def dinle(ws: WebSocket):
    await ws.accept()
    try:
        veri = coz(await asyncio.wait_for(ws.receive_text(), 8))
        uid = int(veri["sub"])
        sekmeler[uid].add(ws)
        try:
            await ws.send_json({"tur": "baglandi"})
            async with asyncio.timeout(veri["exp"] - datetime.now(timezone.utc).timestamp()):
                while True:
                    await ws.receive_text()
        finally:
            sekmeler[uid].discard(ws)
            if not sekmeler[uid]:
                del sekmeler[uid]
    except (TimeoutError, HTTPException):
        await ws.close(code=1008)
    except WebSocketDisconnect:
        pass


async def bildir(uid: int, baslik: str):
    for ws in list(sekmeler.get(uid, ())):
        try:
            await ws.send_json({"tur": "hazir", "baslik": baslik})
        except (RuntimeError, OSError, WebSocketDisconnect):
            pass
