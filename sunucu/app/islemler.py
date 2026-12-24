from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, BackgroundTasks, HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .kimlik import Gorevli, Uye, bildir
from .modeller import AKTIF, Kitap, Kullanici, Nusha, Odunc, Rezervasyon
from .semalar import OduncCikti, OduncGirdi, RezervasyonCikti, RezervasyonGirdi
from .veritabani import DB

router = APIRouter()


def simdi():
    return datetime.now(timezone.utc).replace(tzinfo=None)


def bul(db, model, kimlik):
    kayit = db.get(model, kimlik)
    if kayit is None:
        raise HTTPException(404, "Kayıt bulunamadı.")
    return kayit


def engelle(kosul, mesaj):
    if kosul:
        raise HTTPException(409, mesaj)


def sira(db: Session, kitap_id: int):
    return db.scalars(select(Rezervasyon).where(
        Rezervasyon.kitap_id == kitap_id, Rezervasyon.durum.in_(AKTIF)
    ).order_by(Rezervasyon.olusturma_zamani, Rezervasyon.id)).all()


def hazirla(db, kitap, gorevler):
    # Hazır bekleyen her üyeye bir raftaki nüsha ayrılır.
    db.flush()
    kuyruk = sira(db, kitap.id)
    bos = kitap.rafta - sum(r.durum == "hazir" for r in kuyruk)
    for r in kuyruk:
        if bos <= 0:
            break
        if r.durum == "bekliyor":
            r.durum = "hazir"
            gorevler.add_task(bildir, r.kullanici_id, kitap.baslik)
            bos -= 1


@router.get("/oduncler/benim", response_model=list[OduncCikti])
def benim(db: DB, uye: Uye):
    return db.scalars(select(Odunc).where(Odunc.kullanici_id == uye.id).order_by(Odunc.id.desc())).all()


@router.get("/oduncler", response_model=list[OduncCikti])
def aktifler(db: DB, gorevli: Gorevli, gecikmis: bool = False):
    sorgu = select(Odunc).where(Odunc.durum == "aktif")
    if gecikmis:
        sorgu = sorgu.where(Odunc.son_iade_tarihi < simdi())
    return db.scalars(sorgu.order_by(Odunc.son_iade_tarihi)).all()


@router.post("/oduncler", status_code=201, response_model=OduncCikti)
def odunc_ver(veri: OduncGirdi, db: DB, gorevli: Gorevli):
    n = bul(db, Nusha, veri.nusha_id)
    uye = bul(db, Kullanici, veri.kullanici_id)
    if uye.rol != "uye":
        raise HTTPException(422, "Yalnız üyeler ödünç alabilir.")
    engelle(n.durum != "rafta", "Nüsha rafta değil.")
    sayi = db.scalar(select(func.count()).select_from(Odunc).where(
        Odunc.kullanici_id == uye.id, Odunc.durum == "aktif"))
    engelle(sayi >= 3, "Üyenin üç kitaplık ödünç limiti dolu.")
    hazir = [r for r in sira(db, n.kitap_id) if r.durum == "hazir"]
    benimki = next((r for r in hazir if r.kullanici_id == uye.id), None)
    engelle(not benimki and len(hazir) >= n.kitap.rafta, "Bu nüsha sıradaki üyeye ayrılmış.")
    if benimki:
        benimki.durum = "tamamlandi"
    zaman = simdi()
    n.durum = "oduncte"
    odunc = Odunc(**veri.model_dump(), alis_tarihi=zaman, son_iade_tarihi=zaman + timedelta(days=14))
    db.add(odunc)
    db.commit()
    return odunc


@router.post("/oduncler/{kimlik}/iade", response_model=OduncCikti)
def iade(kimlik: int, db: DB, gorevli: Gorevli, gorevler: BackgroundTasks):
    o = bul(db, Odunc, kimlik)
    engelle(o.durum != "aktif", "Bu kitap zaten iade edilmiş.")
    o.iade_tarihi = simdi()
    o.durum = "iade_edildi"
    o.nusha.durum = "rafta"
    hazirla(db, o.nusha.kitap, gorevler)
    db.commit()
    return o


@router.post("/oduncler/{kimlik}/uzat", response_model=OduncCikti)
def uzat(kimlik: int, db: DB, uye: Uye):
    o = bul(db, Odunc, kimlik)
    if o.kullanici_id != uye.id:
        raise HTTPException(403, "Bu ödünç size ait değil.")
    engelle(o.durum != "aktif" or o.uzatildi, "Bu ödünç uzatılamaz.")
    engelle(sira(db, o.nusha.kitap_id), "Kitap için bekleyen rezervasyon var.")
    o.son_iade_tarihi += timedelta(days=7)
    o.uzatildi = True
    db.commit()
    return o


@router.get("/rezervasyonlar/benim", response_model=list[RezervasyonCikti])
def rezervasyonlar(db: DB, uye: Uye):
    return db.scalars(select(Rezervasyon).where(
        Rezervasyon.kullanici_id == uye.id).order_by(Rezervasyon.id.desc())).all()


@router.post("/rezervasyonlar", status_code=201, response_model=RezervasyonCikti)
def ayirt(veri: RezervasyonGirdi, db: DB, uye: Uye):
    kitap = bul(db, Kitap, veri.kitap_id)
    engelle(kitap.rafta, "Rafta nüsha varken rezervasyon yapılamaz.")
    engelle(any(r.kullanici_id == uye.id for r in sira(db, kitap.id)), "Zaten sıradasınız.")
    r = Rezervasyon(kitap_id=kitap.id, kullanici_id=uye.id, olusturma_zamani=simdi())
    db.add(r)
    db.commit()
    return r


@router.delete("/rezervasyonlar/{kimlik}", status_code=204)
def iptal(kimlik: int, db: DB, uye: Uye, gorevler: BackgroundTasks):
    r = bul(db, Rezervasyon, kimlik)
    if r.kullanici_id != uye.id:
        raise HTTPException(403, "Yalnız kendi rezervasyonunuzu iptal edebilirsiniz.")
    engelle(r.durum not in AKTIF, "Bu rezervasyon artık etkin değil.")
    r.durum = "iptal"
    hazirla(db, r.kitap, gorevler)
    db.commit()
