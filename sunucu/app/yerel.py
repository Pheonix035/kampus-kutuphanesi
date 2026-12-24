"""Derlenmiş arayüzü ve API'yi tek yerel portta çalıştırır."""
from pathlib import Path
from fastapi import FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from .main import app as api, baslat, basliklar

dist = Path(__file__).resolve().parents[2] / "istemci" / "dist"
app = FastAPI(lifespan=baslat, docs_url=None, openapi_url=None)
app.middleware("http")(basliklar)
app.mount("/api", api)
app.mount("/assets", StaticFiles(directory=dist / "assets"))


@app.get("/{yol:path}")
def arayuz(yol: str):
    return FileResponse(dist / "index.html", headers={"Cache-Control": "no-cache"})
