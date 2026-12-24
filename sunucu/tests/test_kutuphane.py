import os
import secrets
from datetime import datetime, timedelta
from pathlib import Path
from tempfile import TemporaryDirectory

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

gecici = TemporaryDirectory()
os.environ["DATABASE_URL"] = f"sqlite:///{gecici.name}/test.db"
os.environ["SECRET_KEY"] = secrets.token_hex(32)

from app.main import app
from app.kimlik import denemeler, ozet
from app.modeller import Kullanici, Kitap, Nusha, Odunc
from app.veritabani import Base, motor

sifre = ozet("denemesifre")
hesaplar = ("memur", "ali", "ece")


@pytest.fixture(scope="module")
def yetki():
    if Path(motor.url.database).resolve() != Path(gecici.name, "test.db").resolve():
        raise RuntimeError("Testler yalnız geçici veritabanında çalıştırılabilir.")
    Base.metadata.create_all(motor)
    with Session(motor) as db:
        for ad in hesaplar:
            db.add(Kullanici(kullanici_adi=ad, sifre_ozeti=sifre,
                             rol="kutuphaneci" if ad == "memur" else "uye"))
        db.commit()
    with TestClient(app) as c:
        return [{"Authorization": "Bearer " + c.post("/auth/token", data={
            "username": ad, "password": "denemesifre"}).json()["access_token"]} for ad in hesaplar]


@pytest.fixture()
def c(yetki):
    denemeler.clear()
    Base.metadata.drop_all(motor)
    Base.metadata.create_all(motor)
    with Session(motor) as db:
        for ad in hesaplar:
            db.add(Kullanici(kullanici_adi=ad, sifre_ozeti=sifre,
                             rol="kutuphaneci" if ad == "memur" else "uye"))
        for i in range(1, 6):
            db.add(Kitap(baslik=f"İnsan {i}", yazar="Çetin", isbn=f"{i:013}", yayin_yili=2020,
                         kategori="Bilim" if i == 1 else "Roman",
                         nushalar=[Nusha(barkod=f"B{i}")]))
        db.commit()
    with TestClient(app) as client:
        client.memur, client.ali, client.ece = yetki
        yield client


def ver(c, n=1, uye=2):
    return c.post("/oduncler", headers=c.memur, json={"kullaniciId": uye, "nushaId": n})


def ayir(c, kim):
    return c.post("/rezervasyonlar", headers=kim, json={"kitapId": 1})


def iade(c):
    return c.post("/oduncler/1/iade", headers=c.memur)


def test_katalog(c):
    assert c.get("/kitaplar").json()["toplam"] == 5
    assert c.get("/kitaplar/1").json()["rafta"] == 1
    assert c.get("/kitaplar/44").status_code == 404


def test_envanter_yetkisi(c):
    assert c.get("/envanter").status_code == 401
    assert c.get("/envanter", headers=c.ali).status_code == 403


def test_envanter_sayilari(c):
    def ozet():
        return c.get("/envanter", headers=c.memur).json()

    assert ozet() == dict(kitapSayisi=5, nushaSayisi=5, rafta=5, oduncte=0, kayip=0)
    yeni = c.post("/kitaplar/1/nushalar", headers=c.memur, json={"barkod": "B6"}).json()
    assert ozet() == dict(kitapSayisi=5, nushaSayisi=6, rafta=6, oduncte=0, kayip=0)
    c.put(f"/nushalar/{yeni['id']}", headers=c.memur, json={"barkod": "B6", "durum": "kayip"})
    ver(c)
    assert ozet() == dict(kitapSayisi=5, nushaSayisi=6, rafta=4, oduncte=1, kayip=1)
    iade(c)
    assert ozet() == dict(kitapSayisi=5, nushaSayisi=6, rafta=5, oduncte=0, kayip=1)


def test_arama(c):
    assert c.get("/kitaplar?q=insan&kategori=Roman&sayfa=2&boyut=2").json()["kitaplar"][0]["id"] == 4
    assert c.get("/kitaplar?q=çetin").json()["toplam"] == 5
    assert c.get("/kitaplar?q=" + "x"*81).status_code == 422


def test_kayit(c):
    veri = {"kullaniciAdi": "yeni", "sifre": "test1234"}
    r = c.post("/auth/kayit", json=veri)
    assert r.status_code == 201 and set(r.json()) == {"id", "kullaniciAdi", "rol"}
    assert c.post("/auth/kayit", json=veri).status_code == 409
    assert c.post("/auth/kayit", json={**veri, "rol": "kutuphaneci"}).status_code == 422


@pytest.mark.parametrize("yol", ["/oduncler/benim", "/rezervasyonlar/benim", "/auth/ben", "/uyeler"])
def test_kimliksiz(c, yol):
    assert c.get(yol).status_code == 401


def test_yetkisiz_kitap(c):
    assert c.post("/kitaplar", headers=c.ali, json={}).status_code == 403


def test_yetkisiz_iade(c):
    assert c.post("/oduncler/1/iade", headers=c.ali).status_code == 403


def test_gorevli_ayiramaz(c):
    assert ayir(c, c.memur).status_code == 403


def test_baskasinin_kaydi(c):
    ver(c)
    ayir(c, c.ece)
    assert c.delete("/rezervasyonlar/1", headers=c.ali).status_code == 403
    assert c.post("/oduncler/1/uzat", headers=c.ece).status_code == 403
    assert c.get("/oduncler/benim", headers=c.ece).json() == []


def test_ayni_nusha(c):
    o = ver(c).json()
    assert datetime.fromisoformat(o["sonIadeTarihi"]) - datetime.fromisoformat(o["alisTarihi"]) == timedelta(days=14)
    assert ver(c, 1, 3).status_code == 409
    assert c.delete("/kitaplar/1", headers=c.memur).status_code == 409


def test_kismi_indeks(c):
    ver(c)
    with Session(motor) as db:
        o = db.scalar(select(Odunc))
        db.add(Odunc(nusha_id=1, kullanici_id=3, alis_tarihi=o.alis_tarihi, son_iade_tarihi=o.son_iade_tarihi))
        with pytest.raises(IntegrityError):
            db.commit()


def test_limit(c):
    assert [ver(c, i).status_code for i in range(1, 5)] == [201, 201, 201, 409]


def test_iade_gecmisi(c):
    ver(c)
    assert iade(c).json()["iadeTarihi"]
    assert iade(c).status_code == 409
    assert c.get("/kitaplar/1").json()["rafta"] == 1
    assert ver(c).status_code == 201
    assert len(c.get("/oduncler/benim", headers=c.ali).json()) == 2


def test_rezervasyon(c):
    assert ayir(c, c.ali).status_code == 409
    ver(c)
    assert ayir(c, c.ece).status_code == 201
    assert ayir(c, c.ece).status_code == 409
    assert c.post("/oduncler/1/uzat", headers=c.ali).status_code == 409
    assert c.delete("/rezervasyonlar/1", headers=c.ece).status_code == 204


def test_sira_ve_bildirim(c):
    ver(c)
    ayir(c, c.ece)
    ayir(c, c.ali)
    with c.websocket_connect("/bildirimler") as ws:
        ws.send_text(c.ece["Authorization"].split()[1])
        assert ws.receive_json()["tur"] == "baglandi"
        assert iade(c).status_code == 200
        assert ws.receive_json() == {"tur": "hazir", "baslik": "İnsan 1"}
    assert ver(c).status_code == 409
    assert c.delete("/rezervasyonlar/1", headers=c.ece).status_code == 204
    assert ver(c).status_code == 201
    assert c.get("/rezervasyonlar/benim", headers=c.ali).json()[0]["durum"] == "tamamlandi"


def test_uzatma(c):
    son = ver(c).json()["sonIadeTarihi"]
    yeni = c.post("/oduncler/1/uzat", headers=c.ali).json()["sonIadeTarihi"]
    assert datetime.fromisoformat(yeni) - datetime.fromisoformat(son) == timedelta(days=7)
    assert c.post("/oduncler/1/uzat", headers=c.ali).status_code == 409


def test_gecikme(c):
    ver(c)
    with Session(motor) as db:
        db.get(Odunc, 1).son_iade_tarihi -= timedelta(days=15)
        db.commit()
    assert len(c.get("/oduncler?gecikmis=true", headers=c.memur).json()) == 1


def test_nusha(c):
    assert c.delete("/nushalar/1", headers=c.memur).status_code == 409
    for kod, durum in [("B1", 409), ("B6", 201)]:
        assert c.post("/kitaplar/1/nushalar", json={"barkod": kod}, headers=c.memur).status_code == durum
    assert c.put("/nushalar/6", headers=c.memur, json={"barkod": "B7", "durum": "kayip"}).status_code == 200
    assert c.delete("/nushalar/6", headers=c.memur).status_code == 204


def test_kitap(c):
    veri = dict(baslik="Ad", yazar="Yazar", isbn="9876543210", yayinYili=2015, kategori="Bilim")
    assert c.post("/kitaplar", json=dict(**veri, barkod="B9"), headers=c.memur).status_code == 201
    assert c.put("/kitaplar/6", json=veri, headers=c.memur).status_code == 200
    assert c.delete("/kitaplar/6", headers=c.memur).status_code == 204


def test_hiz_siniri(c):
    for _ in range(12):
        assert c.post("/auth/token", data={"username": "yok", "password": "abc"}).status_code == 401
    assert c.post("/auth/token", data={"username": "yok", "password": "abc"}).status_code == 429


def test_barkod_ve_yetki(c):
    assert c.get("/nushalar?barkod=B1", headers=c.memur).json()["id"] == 1
    assert c.get("/nushalar?barkod=B1", headers=c.ali).status_code == 403
    assert c.get("/nushalar?barkod=YOK", headers=c.memur).status_code == 404


def test_sifre_gizli(c):
    r = c.post("/auth/kayit", json={"kullaniciAdi": "ada", "sifre": "kisa"})
    assert r.status_code == 422 and "kisa" not in r.text
    r = c.get("/auth/ben", headers=c.ali)
    assert set(r.json()) == {"id", "kullaniciAdi", "rol"}
    assert r.headers["x-content-type-options"] == "nosniff"
    assert r.headers["x-frame-options"] == "DENY"
    assert r.headers["referrer-policy"] == "no-referrer"
