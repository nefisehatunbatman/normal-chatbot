"""FastAPI uygulamasını kurar. Testler kendi ayarlarıyla ve sahte modelle kurar."""

from pathlib import Path

from fastapi import FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from api.ayarlar import PROJE_KOKU, Ayarlar, ayarlari_yukle
from api.depolama import motor_olustur, oturum_uretici
from api.hatalar import ApiHatasi, hata_isleyicileri_bagla
from api.model import model_akisi
from api.uclar import giris, hesap, sohbet, yonetim

ON_EK = "/api"
ARAYUZ = PROJE_KOKU / "frontend" / "dist"


def _arayuzu_bagla(uygulama: FastAPI, klasor: Path) -> None:
    """Derlenmiş arayüz (npm run build) varsa kök adreste sunulur; nginx ayrıca sunuyorsa zararsız."""
    if not (klasor / "index.html").is_file():
        return
    if (klasor / "assets").is_dir():
        uygulama.mount("/assets", StaticFiles(directory=klasor / "assets"), name="assets")

    @uygulama.get("/{yol:path}", include_in_schema=False)
    def arayuz(yol: str):
        if yol == "api" or yol.startswith("api/"):
            raise ApiHatasi(404)  # bilinmeyen API adresi arayüz sayfası dönmesin
        dosya = (klasor / yol).resolve()
        if yol and dosya.is_file() and dosya.is_relative_to(klasor.resolve()):
            return FileResponse(dosya)
        return FileResponse(klasor / "index.html")


def uygulama_olustur(ayarlar: Ayarlar | None = None, model_akisi_=model_akisi, arayuz: Path | None = ARAYUZ) -> FastAPI:
    ayarlar = ayarlar or ayarlari_yukle()
    motor = motor_olustur(ayarlar.veritabani)
    uygulama = FastAPI(
        title="Normal Chatbot",
        docs_url=f"{ON_EK}/docs",
        openapi_url=f"{ON_EK}/openapi.json",
        redoc_url=None,
    )
    uygulama.state.ayarlar = ayarlar
    uygulama.state.motor = motor
    uygulama.state.oturum_uretici = oturum_uretici(motor)
    uygulama.state.model_akisi = model_akisi_
    uygulama.state.islenen_istekler = set()  # aynı istek kimliği modele iki kez gitmesin

    hata_isleyicileri_bagla(uygulama)
    for modul in (giris, hesap, sohbet, yonetim):
        uygulama.include_router(modul.yonlendirici, prefix=ON_EK)
    if arayuz is not None:
        _arayuzu_bagla(uygulama, arayuz)
    return uygulama
