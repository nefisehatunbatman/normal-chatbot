"""Uçların ortak bağımlılıkları (FastAPI Depends).

Oturum denetimi iki seviyelidir:
- gecerli_oturum: giriş yapılmış mı (yoksa 401). Yalnızca GET /ben, PUT /hesap/sifre ve /cikis.
- aktif_oturum: giriş yapılmış ve geçici şifre değiştirilmiş mi (yoksa 403). Diğer bütün uçlar.
"""

from collections.abc import Iterator
from typing import Annotated

from fastapi import Depends, Request
from sqlalchemy.orm import Session

from api import oturum as oturum_servisi
from api.ayarlar import Ayarlar as AyarlarSinifi
from api.depolama import Oturum, oturumlar
from api.hatalar import ApiHatasi
from api.kullanici import yonetici_mi

CEREZ_ADI = "chatbot_oturum"
SIFRE_DEGISMELI_MESAJI = "Devam etmek için önce şifrenizi değiştirin."


def oturum(istek: Request) -> Iterator[Session]:
    yield from oturumlar(istek.app.state.oturum_uretici)


def ayarlar(istek: Request) -> AyarlarSinifi:
    return istek.app.state.ayarlar


Veritabani = Annotated[Session, Depends(oturum)]
Ayarlar = Annotated[AyarlarSinifi, Depends(ayarlar)]


def gecerli_oturum(istek: Request, db: Veritabani) -> Oturum:
    bulunan = oturum_servisi.oturumu_bul(db, istek.cookies.get(CEREZ_ADI))
    if bulunan is None:
        raise ApiHatasi(401)
    return bulunan


def aktif_oturum(bulunan: Annotated[Oturum, Depends(gecerli_oturum)]) -> Oturum:
    if bulunan.kullanici.sifre_degismeli:
        raise ApiHatasi(403, SIFRE_DEGISMELI_MESAJI)
    return bulunan


GecerliOturum = Annotated[Oturum, Depends(gecerli_oturum)]
AktifOturum = Annotated[Oturum, Depends(aktif_oturum)]


def yonetici_oturum(bulunan: AktifOturum) -> Oturum:
    """Yönetim Paneli uçları: yalnızca yönetici ve admin; öteki herkese 403."""
    if not yonetici_mi(bulunan.kullanici):
        raise ApiHatasi(403)
    return bulunan


YoneticiOturum = Annotated[Oturum, Depends(yonetici_oturum)]
