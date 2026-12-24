from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy.exc import IntegrityError

from . import islemler, katalog, kimlik
from .veritabani import Base, motor


@asynccontextmanager
async def baslat(app):
    Base.metadata.create_all(motor)
    yield
    motor.dispose()


app = FastAPI(title="Kampüs Kütüphanesi", lifespan=baslat)
for router in (kimlik.router, katalog.router, islemler.router):
    app.include_router(router)


@app.exception_handler(IntegrityError)
async def cakisma(request, exc):
    # Oturum bağımlılığının with bloğu, başarısız işlemi geri alır.
    return JSONResponse({"detail": "Kayıt çakıştı. ISBN, barkod ve kullanıcı adı benzersiz olmalı."}, 409)


@app.exception_handler(RequestValidationError)
async def gecersiz(request, exc):
    # FastAPI'nin varsayılan doğrulama cevabı şifreyi de içerebilir.
    return JSONResponse({"detail": "Geçersiz giriş. Alanların uzunluğunu ve biçimini kontrol edin."}, 422)


@app.middleware("http")
async def basliklar(request: Request, call_next):
    yanit = await call_next(request)
    yanit.headers["X-Content-Type-Options"] = "nosniff"
    yanit.headers["X-Frame-Options"] = "DENY"
    yanit.headers["Referrer-Policy"] = "no-referrer"
    yanit.headers.setdefault("Cache-Control", "no-store")
    return yanit
