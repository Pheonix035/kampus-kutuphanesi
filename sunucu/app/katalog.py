from fastapi import APIRouter, BackgroundTasks, Query
from sqlalchemy import func, or_, select
from sqlalchemy.orm import selectinload

from .islemler import bul, engelle, hazirla, sira
from .kimlik import Gorevli
from .modeller import Kitap, Nusha, Odunc, Rezervasyon
from .semalar import (
    EnvanterOzeti, Katalog, KitapCikti, KitapEkle, KitapGirdi, NushaCikti, NushaDuzenle, NushaGirdi,
)
from .veritabani import DB, kucult

router = APIRouter()


@router.get("/envanter", response_model=EnvanterOzeti)
def envanter(db: DB, gorevli: Gorevli):
    # Her kitap tek kez, her barkod ise ayrı bir nüsha olarak sayılır.
    sorgu = select(
        select(func.count(Kitap.id)).scalar_subquery().label("kitap_sayisi"),
        func.count(Nusha.id).label("nusha_sayisi"),
        func.count().filter(Nusha.durum == "rafta").label("rafta"),
        func.count().filter(Nusha.durum == "oduncte").label("oduncte"),
        func.count().filter(Nusha.durum == "kayip").label("kayip"),
    )
    return db.execute(sorgu).mappings().one()


@router.get("/kitaplar", response_model=Katalog)
def liste(db: DB, q: str = Query("", max_length=80), kategori: str = Query("", max_length=50),
          sayfa: int = Query(1, ge=1, le=100000), boyut: int = Query(10, ge=1, le=50),
          rafta: bool = False, sirala: str = Query("id", pattern="^(id|baslik|yil)$")):
    sorgu = select(Kitap)
    if q.strip():
        arama = kucult(q.strip())
        sorgu = sorgu.where(or_(*[func.kucult(alan).contains(arama, autoescape=True)
                                 for alan in (Kitap.baslik, Kitap.yazar, Kitap.isbn)]))
    if kategori:
        sorgu = sorgu.where(Kitap.kategori == kategori)
    if rafta:
        sorgu = sorgu.where(Kitap.nushalar.any(Nusha.durum == "rafta"))
    toplam = db.scalar(select(func.count()).select_from(sorgu.subquery()))
    anahtar = {"id": Kitap.id, "baslik": func.kucult(Kitap.baslik), "yil": Kitap.yayin_yili.desc()}
    sayfali = sorgu.options(selectinload(Kitap.nushalar)).order_by(anahtar[sirala], Kitap.id)
    return {"toplam": toplam, "kitaplar": db.scalars(sayfali.limit(boyut).offset((sayfa-1)*boyut)).all(),
            "kategoriler": db.scalars(select(Kitap.kategori).distinct().order_by(Kitap.kategori)).all()}


@router.get("/kitaplar/{kimlik}", response_model=KitapCikti)
def detay(kimlik: int, db: DB):
    return bul(db, Kitap, kimlik)


@router.get("/nushalar", response_model=NushaCikti)
def barkod_ara(db: DB, gorevli: Gorevli, barkod: str = Query(min_length=1, max_length=40)):
    kimlik = db.scalar(select(Nusha.id).where(Nusha.barkod == barkod))
    return bul(db, Nusha, kimlik or -1)


@router.post("/kitaplar", status_code=201, response_model=KitapCikti)
def ekle(veri: KitapEkle, db: DB, gorevli: Gorevli):
    kitap = Kitap(**veri.model_dump(exclude={"barkod"}), nushalar=[Nusha(barkod=veri.barkod)])
    db.add(kitap)
    db.commit()
    return kitap


@router.put("/kitaplar/{kimlik}", response_model=KitapCikti)
def duzenle(kimlik: int, veri: KitapGirdi, db: DB, gorevli: Gorevli):
    kitap = bul(db, Kitap, kimlik)
    for alan, deger in veri.model_dump().items():
        setattr(kitap, alan, deger)
    db.commit()
    return kitap


@router.delete("/kitaplar/{kimlik}", status_code=204)
def sil(kimlik: int, db: DB, gorevli: Gorevli):
    kitap = bul(db, Kitap, kimlik)
    gecmis = db.scalar(select(Odunc.id).join(Nusha).where(Nusha.kitap_id == kimlik))
    rezervasyon = db.scalar(select(Rezervasyon.id).where(Rezervasyon.kitap_id == kimlik))
    engelle(gecmis or rezervasyon, "İşlem geçmişi bulunan kitap silinemez.")
    db.delete(kitap)
    db.commit()


@router.post("/kitaplar/{kimlik}/nushalar", status_code=201, response_model=NushaCikti)
def nusha_ekle(kimlik: int, veri: NushaGirdi, db: DB, gorevli: Gorevli, gorevler: BackgroundTasks):
    kitap = bul(db, Kitap, kimlik)
    n = Nusha(kitap=kitap, barkod=veri.barkod)
    db.add(n)
    hazirla(db, kitap, gorevler)
    db.commit()
    return n


def ayrilmis_mi(db, n):
    ayrilan = sum(r.durum == "hazir" for r in sira(db, n.kitap_id))
    engelle(n.durum == "rafta" and n.kitap.rafta <= ayrilan, "Nüsha bir üyeye ayrılmış.")


@router.put("/nushalar/{kimlik}", response_model=NushaCikti)
def nusha_duzenle(kimlik: int, veri: NushaDuzenle, db: DB, gorevli: Gorevli, gorevler: BackgroundTasks):
    n = bul(db, Nusha, kimlik)
    engelle((n.durum == "oduncte") != (veri.durum == "oduncte"), "Ödünç veya iade formunu kullanın.")
    if veri.durum == "kayip":
        ayrilmis_mi(db, n)
    n.barkod, n.durum = veri.barkod, veri.durum
    hazirla(db, n.kitap, gorevler)
    db.commit()
    return n


@router.delete("/nushalar/{kimlik}", status_code=204)
def nusha_sil(kimlik: int, db: DB, gorevli: Gorevli):
    n = bul(db, Nusha, kimlik)
    engelle(len(n.kitap.nushalar) < 2, "Kitabın son nüshası silinemez.")
    engelle(db.scalar(select(Odunc.id).where(Odunc.nusha_id == kimlik)), "Ödünç geçmişi korunmalıdır.")
    ayrilmis_mi(db, n)
    db.delete(n)
    db.commit()
