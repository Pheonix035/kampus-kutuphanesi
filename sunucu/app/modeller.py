from datetime import datetime
from sqlalchemy import ForeignKey, Index
from sqlalchemy.orm import Mapped, mapped_column, relationship
from .veritabani import Base


class Kullanici(Base):
    __tablename__ = "kullanicilar"
    id: Mapped[int] = mapped_column(primary_key=True)
    kullanici_adi: Mapped[str] = mapped_column(unique=True)
    sifre_ozeti: Mapped[str]
    rol: Mapped[str] = mapped_column(default="uye")


class Kitap(Base):
    __tablename__ = "kitaplar"
    id: Mapped[int] = mapped_column(primary_key=True)
    baslik: Mapped[str]
    yazar: Mapped[str]
    isbn: Mapped[str] = mapped_column(unique=True)
    yayin_yili: Mapped[int]
    kategori: Mapped[str]
    nushalar: Mapped[list["Nusha"]] = relationship(back_populates="kitap", cascade="all, delete-orphan")

    @property
    def rafta(self):
        return sum(n.durum == "rafta" for n in self.nushalar)


class Nusha(Base):
    __tablename__ = "nushalar"
    id: Mapped[int] = mapped_column(primary_key=True)
    kitap_id: Mapped[int] = mapped_column(ForeignKey("kitaplar.id"), index=True)
    barkod: Mapped[str] = mapped_column(unique=True)
    durum: Mapped[str] = mapped_column(default="rafta")
    kitap: Mapped[Kitap] = relationship(back_populates="nushalar")


class Odunc(Base):
    __tablename__ = "oduncler"
    id: Mapped[int] = mapped_column(primary_key=True)
    nusha_id: Mapped[int] = mapped_column(ForeignKey("nushalar.id"))
    kullanici_id: Mapped[int] = mapped_column(ForeignKey("kullanicilar.id"), index=True)
    alis_tarihi: Mapped[datetime]
    son_iade_tarihi: Mapped[datetime]
    iade_tarihi: Mapped[datetime | None]
    durum: Mapped[str] = mapped_column(default="aktif")
    uzatildi: Mapped[bool] = mapped_column(default=False)
    nusha: Mapped[Nusha] = relationship()
    kullanici: Mapped[Kullanici] = relationship()


Index("tek_aktif_odunc", Odunc.nusha_id, unique=True, sqlite_where=Odunc.durum == "aktif")


class Rezervasyon(Base):
    __tablename__ = "rezervasyonlar"
    id: Mapped[int] = mapped_column(primary_key=True)
    kitap_id: Mapped[int] = mapped_column(ForeignKey("kitaplar.id"))
    kullanici_id: Mapped[int] = mapped_column(ForeignKey("kullanicilar.id"), index=True)
    olusturma_zamani: Mapped[datetime]
    durum: Mapped[str] = mapped_column(default="bekliyor")
    kitap: Mapped[Kitap] = relationship()


AKTIF = ("bekliyor", "hazir")
Index("tek_rezervasyon", Rezervasyon.kitap_id, Rezervasyon.kullanici_id,
      unique=True, sqlite_where=Rezervasyon.durum.in_(AKTIF))
