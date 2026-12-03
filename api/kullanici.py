"""Kullanıcı işleri: e-posta düzeni, bulma, oluşturma, arayüzdeki Kullanici biçimine çevirme."""

import re

from sqlalchemy import select
from sqlalchemy.orm import Session

from api import sifre as sifre_servisi
from api.depolama import Kullanici
from api.semalar import KullaniciYaniti

EPOSTA_DESENI = re.compile(r"[^@\s]+@[^@\s]+\.[^@\s]+")
EN_UZUN_EPOSTA = 254


class KullaniciHatasi(ValueError):
    """Kullanıcı oluşturulamadı; mesaj kullanıcıya gösterilebilir."""


def eposta_duzenle(eposta: str) -> str:
    return eposta.strip().lower()


def eposta_gecerli_mi(eposta: str) -> bool:
    return len(eposta) <= EN_UZUN_EPOSTA and EPOSTA_DESENI.fullmatch(eposta) is not None


def bul(db: Session, eposta: str) -> Kullanici | None:
    """Silinmiş hesaplar bulunmaz."""
    return db.scalar(
        select(Kullanici).where(Kullanici.eposta == eposta_duzenle(eposta), Kullanici.silindi.is_(None))
    )


def olustur(db: Session, eposta: str, ad_soyad: str, yonetici: bool = False) -> tuple[Kullanici, str]:
    """(kullanıcı, geçici şifre). Commit yok: çağıran, denetim kaydıyla birlikte kaydeder.
    Kullanıcı ilk girişte şifresini değiştirmek zorundadır."""
    eposta = eposta_duzenle(eposta)
    if not eposta_gecerli_mi(eposta):
        raise KullaniciHatasi("E-posta geçerli değil.")
    if not ad_soyad.strip():
        raise KullaniciHatasi("Ad soyad boş olamaz.")
    if bul(db, eposta) is not None:
        raise KullaniciHatasi("Bu e-postayla bir kullanıcı zaten var.")
    gecici = sifre_servisi.gecici_sifre()
    kullanici = Kullanici(
        eposta=eposta,
        ad_soyad=ad_soyad.strip(),
        sifre_ozeti=sifre_servisi.sifre_ozeti(gecici),
        yonetici=yonetici,
        sifre_degismeli=True,
    )
    db.add(kullanici)
    db.flush()
    return kullanici, gecici


def yonetici_mi(kullanici: Kullanici) -> bool:
    return kullanici.admin or kullanici.yonetici


def yanit(kullanici: Kullanici) -> KullaniciYaniti:
    yonetici = yonetici_mi(kullanici)
    return KullaniciYaniti(
        ad_soyad=kullanici.ad_soyad,
        eposta=kullanici.eposta,
        rol="Yönetici" if yonetici else "Kullanıcı",
        yonetici=yonetici,
        admin=kullanici.admin,
        sifre_degismeli=kullanici.sifre_degismeli,
    )
