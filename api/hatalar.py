"""Tek hata biçimi: {"mesaj": "Kullanıcıya gösterilecek metin"} (frontend/API-Taslak.md).

Kodumuz kullanıcıya bir şey söylemek istediğinde ApiHatasi verir. Diğer bütün hatalar (404,
405, doğrulama, beklenmeyen istisna) sabit Türkçe mesaja çevrilir. İç ayrıntı (istisna metni,
yol, SQL, değer) yanıta girmez; FastAPI'nin varsayılan doğrulama yanıtı gelen değeri geri
yazdığı için o da değiştirilir.
"""

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException

GENEL_MESAJLAR = {
    401: "Oturumunuz yok ya da süresi doldu. Yeniden giriş yapın.",
    403: "Bu işlem için yetkiniz yok.",
    404: "İstenen adres bulunamadı.",
    405: "Bu adres bu istek türünü kabul etmiyor.",
    422: "İstek eksik ya da hatalı.",
    500: "Beklenmeyen bir hata oldu. Biraz sonra yeniden deneyin.",
    503: "Sistem şu an yoğun. Birkaç dakika sonra yeniden deneyin.",
}


class ApiHatasi(Exception):
    """Kullanıcıya gösterilecek hata. mesaj verilmezse durum koduna göre genel mesaj."""

    def __init__(self, durum: int, mesaj: str | None = None):
        super().__init__(durum)
        self.durum = durum
        self.mesaj = mesaj


def hata_yaniti(durum: int, mesaj: str | None = None) -> JSONResponse:
    metin = mesaj or GENEL_MESAJLAR.get(durum) or GENEL_MESAJLAR[500]
    return JSONResponse(status_code=durum, content={"mesaj": metin})


async def _api_hatasi(_: Request, hata: ApiHatasi) -> JSONResponse:
    return hata_yaniti(hata.durum, hata.mesaj)


async def _http_hatasi(_: Request, hata: HTTPException) -> JSONResponse:
    # Starlette'in kendi metinleri ("Not Found" gibi) İngilizcedir; genel mesaj kullanılır.
    return hata_yaniti(hata.status_code)


async def _dogrulama_hatasi(_: Request, __: RequestValidationError) -> JSONResponse:
    return hata_yaniti(422)


async def _beklenmeyen_hata(_: Request, __: Exception) -> JSONResponse:
    return hata_yaniti(500)


def hata_isleyicileri_bagla(uygulama: FastAPI) -> None:
    uygulama.add_exception_handler(ApiHatasi, _api_hatasi)
    uygulama.add_exception_handler(HTTPException, _http_hatasi)
    uygulama.add_exception_handler(RequestValidationError, _dogrulama_hatasi)
    uygulama.add_exception_handler(Exception, _beklenmeyen_hata)
