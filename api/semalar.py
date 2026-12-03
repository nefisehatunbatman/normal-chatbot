"""İstek/yanıt biçimleri (frontend/src/api/tipler.ts ve yonetimTipleri.ts).

Python'da alan adları alt çizgili, JSON'da arayüzün yazımıyla (camelCase).
"""

import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator
from pydantic.alias_generators import to_camel

SORU_SINIRI = 12000  # eski app.py'deki mesaj sınırıyla aynı


class Sema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, extra="forbid")


# --- Giriş ve hesap ---


class GirisIstegi(Sema):
    eposta: str = Field(max_length=254)
    sifre: str = Field(max_length=1024)
    hatirla: bool = False


class KullaniciYaniti(Sema):
    ad_soyad: str
    eposta: str
    rol: Literal["Yönetici", "Kullanıcı"]  # yalnızca gösterim; cevaplar role göre değişmez
    yonetici: bool  # Yönetim Paneli'ne girer
    admin: bool  # hesap silme yalnızca admin'de; admin hesabını yalnızca admin değiştirir
    sifre_degismeli: bool


class AdIstegi(Sema):
    ad_soyad: str = Field(min_length=1, max_length=200)


class SifreIstegi(Sema):
    eski: str = Field(max_length=1024)
    yeni: str = Field(max_length=1024)


class OturumYaniti(Sema):
    id: str
    cihaz: str
    son_giris: datetime
    bu_cihaz: bool


class Tercihler(Sema):
    # Arayüz indirme biçimi gibi başka alanlar da gönderebilir; bu uygulamada yalnızca tema saklanır.
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, extra="ignore")

    tema: Literal["koyu", "acik", "sistem"] = "acik"


# --- Sohbet ---


class SorIstegi(Sema):
    sohbet_id: str | None = Field(default=None, max_length=36)
    soru: str = Field(min_length=1, max_length=SORU_SINIRI)
    istek_id: str  # arayüzün ürettiği UUID

    @field_validator("soru")
    @classmethod
    def _soru(cls, deger: str) -> str:
        if not deger.strip():
            raise ValueError("soru boş")
        return deger.strip()

    @field_validator("istek_id")
    @classmethod
    def _istek(cls, deger: str) -> str:
        return str(uuid.UUID(deger))  # geçersizse 422


class YanlisIstegi(Sema):
    mesaj_id: str = Field(max_length=36)
    sebep: str = Field(min_length=1, max_length=200)
    aciklama: str = Field(default="", max_length=1000)


class SohbetOzeti(Sema):
    id: str
    baslik: str
    guncelleme: datetime


class Cevap(Sema):
    mesaj_id: str
    durum: Literal["tamam"] = "tamam"
    metin: str
    bildirildi: bool = False


class Tur(Sema):
    id: str
    soru: str
    cevap: Cevap


# --- Yönetim ---


class YonetilenKullanici(Sema):
    id: str
    ad_soyad: str
    eposta: str
    aktif: bool
    benim_hesabim: bool
    yonetici: bool
    admin: bool  # her zaman yönetici; yalnızca admin değiştirir; silinemez


class YetkiDegisikligi(Sema):
    aktif: bool
    yonetici: bool


class YeniKullanici(Sema):
    ad_soyad: str = Field(min_length=1, max_length=200)
    eposta: str = Field(max_length=254)
    yonetici: bool = False


class EklenenKullanici(YonetilenKullanici):
    gecici_sifre: str  # bir kez gösterilir; saklanmaz


class GeciciSifre(Sema):
    gecici_sifre: str


class BildirilenCevap(Sema):
    id: str
    tur: Literal["yanlis"] = "yanlis"
    soru: str
    tarih: datetime
    sebep: str
    aciklama: str | None = None
    kim: str | None = None
    incelendi: bool


class IncelendiIstegi(Sema):
    incelendi: bool


class DenetimKaydi(Sema):
    id: str
    kim: str
    zaman: datetime
    islem: str
    ayrinti: str


class DenetimSayfasi(Sema):
    kayitlar: list[DenetimKaydi]
    toplam: int
    sayfa: int
    boyut: int
