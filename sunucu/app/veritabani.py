from typing import Annotated
from fastapi import Depends, Request
from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy import create_engine, event
from sqlalchemy.orm import DeclarativeBase, Session


class Ayarlar(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")
    secret_key: SecretStr
    database_url: str = "sqlite:///./kampus.db"


ayar = Ayarlar()
if len(ayar.secret_key.get_secret_value()) < 32:
    raise ValueError("SECRET_KEY en az 32 karakter olmalı")

motor = create_engine(ayar.database_url, connect_args={"check_same_thread": False, "timeout": 10})


def kucult(metin: str):
    return metin.replace("İ", "i").replace("I", "ı").lower()


@event.listens_for(motor, "connect")
def baglan(baglanti, _):
    baglanti.execute("PRAGMA foreign_keys=ON")
    baglanti.create_function("kucult", 1, kucult)


class Base(DeclarativeBase):
    pass


def oturum(request: Request):
    with Session(motor, expire_on_commit=False) as db:
        # Sayım ve yazma arasına başka bir yazar giremesin.
        if request.method in {"POST", "PUT", "DELETE", "PATCH"} and not request.url.path.endswith("/auth/token"):
            db.connection().exec_driver_sql("BEGIN IMMEDIATE")
        yield db


DB = Annotated[Session, Depends(oturum)]
