from datetime import datetime, timezone
from typing import Annotated, Literal
from pydantic import AliasPath, BaseModel, ConfigDict, Field, AfterValidator, field_validator
from pydantic.alias_generators import to_camel


class Model(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, from_attributes=True,
                              populate_by_name=True, extra="forbid")


Metin = Annotated[str, Field(min_length=1, max_length=150)]


class Girdi(Model):
    model_config = ConfigDict(str_strip_whitespace=True)


class Kayit(Model):
    kullanici_adi: str = Field(min_length=3, max_length=32, pattern=r"^[a-zA-Z0-9_.çğıöşüÇĞİÖŞÜ-]+$")
    sifre: str = Field(min_length=8, max_length=72)

    @field_validator("sifre")
    @classmethod
    def uzunluk(cls, v):
        if len(v.encode()) > 72:
            raise ValueError("Şifre en çok 72 bayt olabilir")
        return v


class Profil(Model):
    id: int
    kullanici_adi: str
    rol: Literal["uye", "kutuphaneci"]


class Token(Model):
    access_token: str = Field(serialization_alias="access_token")
    token_type: str = Field(default="bearer", serialization_alias="token_type")


class KitapGirdi(Girdi):
    baslik: Metin
    yazar: Metin
    isbn: str = Field(pattern=r"^(\d{13}|\d{9}[\dX])$")
    yayin_yili: int = Field(ge=1, le=2100)
    kategori: str = Field(min_length=1, max_length=50)


class NushaGirdi(Girdi):
    barkod: str = Field(min_length=1, max_length=40)


class KitapEkle(KitapGirdi):
    barkod: str = Field(min_length=1, max_length=40)


class NushaDuzenle(NushaGirdi):
    durum: Literal["rafta", "kayip", "oduncte"]


class NushaCikti(NushaDuzenle):
    id: int


class KitapCikti(KitapGirdi):
    id: int
    nushalar: list[NushaCikti]
    rafta: int


class Katalog(Model):
    kitaplar: list[KitapCikti]
    toplam: int
    kategoriler: list[str]


class EnvanterOzeti(Model):
    kitap_sayisi: int
    nusha_sayisi: int
    rafta: int
    oduncte: int
    kayip: int


class OduncGirdi(Model):
    kullanici_id: int = Field(gt=0)
    nusha_id: int = Field(gt=0)


class RezervasyonGirdi(Model):
    kitap_id: int = Field(gt=0)


# SQLite tarihleri UTC olarak, zaman dilimi eki olmadan saklar.
def utc(t: datetime):
    return t.replace(tzinfo=timezone.utc)


Tarih = Annotated[datetime, AfterValidator(utc)]


class OduncCikti(OduncGirdi):
    id: int
    durum: str
    alis_tarihi: Tarih
    son_iade_tarihi: Tarih
    iade_tarihi: Tarih | None
    uzatildi: bool
    nusha: NushaCikti
    kullanici: Profil
    baslik: str = Field(validation_alias=AliasPath("nusha", "kitap", "baslik"))


class RezervasyonCikti(RezervasyonGirdi):
    id: int
    durum: str
    olusturma_zamani: Tarih
    baslik: str = Field(validation_alias=AliasPath("kitap", "baslik"))
