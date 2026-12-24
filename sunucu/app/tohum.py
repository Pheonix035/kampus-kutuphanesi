"""Yerel gösterim için örnek hesaplar, temsili ISBN ve barkodlar."""
from datetime import timedelta
from sqlalchemy import select
from sqlalchemy.orm import Session

from .islemler import simdi
from .kimlik import ozet
from .modeller import Kitap, Kullanici, Nusha, Odunc
from .veritabani import Base, motor

KITAPLAR = [
    ("Kürk Mantolu Madonna", "Sabahattin Ali", 1943, "Roman"),
    ("1984", "George Orwell", 1949, "Roman"),
    ("Dune", "Frank Herbert", 1965, "Bilim Kurgu"),
    ("Suç ve Ceza", "Fyodor Dostoyevski", 1866, "Roman"),
    ("Küçük Prens", "Antoine de Saint-Exupéry", 1943, "Öykü"),
    ("Saatleri Ayarlama Enstitüsü", "Ahmet Hamdi Tanpınar", 1961, "Roman"),
    ("Sapiens", "Yuval Noah Harari", 2011, "Tarih"),
    ("Dönüşüm", "Franz Kafka", 1915, "Öykü"),
    ("İnsanın Anlam Arayışı", "Viktor E. Frankl", 1946, "Psikoloji"),
    ("Beyaz Geceler", "Fyodor Dostoyevski", 1848, "Öykü"),
    ("Simyacı", "Paulo Coelho", 1988, "Roman"),
    ("Kendime Düşünceler", "Marcus Aurelius", 180, "Felsefe"),
    ("Fahrenheit 451", "Ray Bradbury", 1953, "Bilim Kurgu"),
    ("Denemeler", "Montaigne", 1580, "Felsefe"),
    ("Satranç", "Stefan Zweig", 1942, "Öykü"),
    ("Zamanın Kısa Tarihi", "Stephen Hawking", 1988, "Bilim"),
    ("Hayvan Çiftliği", "George Orwell", 1945, "Roman"),
    ("Tutunamayanlar", "Oğuz Atay", 1971, "Roman"),
    ("Sergüzeşt", "Samipaşazade Sezai", 1888, "Roman"),
    ("Cesur Yeni Dünya", "Aldous Huxley", 1932, "Bilim Kurgu"),
    ("Çalıkuşu", "Reşat Nuri Güntekin", 1922, "Roman"),
    ("Bir Bilim Adamının Romanı", "Oğuz Atay", 1975, "Roman"),
    ("Anayurt Oteli", "Yusuf Atılgan", 1973, "Roman"),
    ("Bilinmeyen Bir Kadının Mektubu", "Stefan Zweig", 1922, "Öykü"),
]


def yukle(db: Session):
    if db.scalar(select(Kullanici.id)):
        return
    hesaplar = {}
    for ad in ("gorevli", "deniz", "ada", "cem"):
        hesaplar[ad] = Kullanici(kullanici_adi=ad, sifre_ozeti=ozet("Kampus123!"),
                                 rol="kutuphaneci" if ad == "gorevli" else "uye")
        db.add(hesaplar[ad])
    db.flush()
    for i, (ad, yazar, yil, tur) in enumerate(KITAPLAR, 1):
        kitap = Kitap(baslik=ad, yazar=yazar, yayin_yili=yil, kategori=tur, isbn=f"978000{i:07}")
        db.add(kitap)
        for j in range(1, 1 + (1 if i in (2, 8, 12) else 2)):
            n = Nusha(kitap=kitap, barkod=f"K{i:03}-{j}")
            db.add(n)
            if j == 1 and i in (1, 2, 4, 8, 12):
                n.durum = "oduncte"
                t = simdi() - timedelta(days=17 if i == 4 else i)
                db.add(Odunc(nusha=n, kullanici=hesaplar["deniz" if i in (1, 4) else "ada"],
                             alis_tarihi=t, son_iade_tarihi=t + timedelta(days=14)))
    db.commit()


if __name__ == "__main__":
    Base.metadata.create_all(motor)
    with Session(motor) as db:
        yukle(db)
    print("Örnek veriler hazır.")
