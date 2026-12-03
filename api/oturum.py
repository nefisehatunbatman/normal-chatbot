"""Oturumlar ve giriş deneme sınırı (erp-asistan'dan).

- Oturum anahtarı (jeton) rastgele 32 bayttır, yalnızca kullanıcının çerezinde durur; veritabanında
  SHA-256 özeti tutulur. Veritabanı dosyası ele geçse de oturum çalınamaz.
- Oturum, bitiş zamanı geçmişse ya da kullanıcı pasifse geçersizdir.
- Deneme sınırı: bir e-posta için PENCERE içinde SINIR hatalı denemeden sonra giriş reddedilir (429).
"""

import hashlib
import secrets
from datetime import datetime, timedelta

from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from api.ayarlar import Ayarlar
from api.depolama import GirisDenemesi, Kullanici, Oturum, simdi

SINIR, PENCERE = 5, timedelta(minutes=10)
SON_KULLANIM_ARALIGI = timedelta(minutes=1)  # her istekte yazılmasın
TARAYICILAR = (("Edg/", "Edge"), ("OPR/", "Opera"), ("Firefox/", "Firefox"), ("Chrome/", "Chrome"),
               ("Safari/", "Safari"))  # fmt: skip
SISTEMLER = (("Windows", "Windows"), ("Android", "Android"), ("iPhone", "iOS"), ("iPad", "iOS"),
             ("Mac OS", "macOS"), ("Linux", "Linux"))  # fmt: skip


def ozet(metin: str) -> str:
    return hashlib.sha256(metin.encode("utf-8")).hexdigest()


def cihaz_adi(tarayici_tanimi: str | None) -> str:
    tanim = tarayici_tanimi or ""
    tarayici = next((ad for iz, ad in TARAYICILAR if iz in tanim), None)
    sistem = next((ad for iz, ad in SISTEMLER if iz in tanim), None)
    parcalar = [p for p in (tarayici, sistem) if p]
    return " · ".join(parcalar) if parcalar else "Bilinmeyen cihaz"


def oturum_ac(
    db: Session, kullanici: Kullanici, hatirla: bool, tarayici: str | None, ayarlar: Ayarlar
) -> tuple[str, Oturum]:
    """(jeton, oturum). Jeton yalnızca çereze yazılır; saklanmaz."""
    sure = timedelta(days=ayarlar.hatirla_gun) if hatirla else timedelta(hours=ayarlar.oturum_saat)
    jeton = secrets.token_urlsafe(32)
    oturum = Oturum(
        kullanici_id=kullanici.id, jeton_ozeti=ozet(jeton), cihaz=cihaz_adi(tarayici), bitis=simdi() + sure
    )
    db.add(oturum)
    db.commit()
    return jeton, oturum


def oturumu_bul(db: Session, jeton: str | None) -> Oturum | None:
    if not jeton or len(jeton) > 100:
        return None
    oturum = db.scalar(select(Oturum).where(Oturum.jeton_ozeti == ozet(jeton)))
    if oturum is None:
        return None
    zaman = simdi()
    if oturum.bitis <= zaman or not oturum.kullanici.aktif:
        db.delete(oturum)
        db.commit()
        return None
    if zaman - oturum.son_kullanim >= SON_KULLANIM_ARALIGI:
        oturum.son_kullanim = zaman
        db.commit()
    return oturum


def oturumu_kapat(db: Session, oturum: Oturum) -> None:
    db.delete(oturum)
    db.commit()


def diger_oturumlari_kapat(db: Session, kullanici_id: str, haric: str | None) -> None:
    """Kaydetmez: çağıran, bağlı değişiklikle (şifre, pasif, silme) tek işlemde kaydeder."""
    sorgu = delete(Oturum).where(Oturum.kullanici_id == kullanici_id)
    if haric is not None:
        sorgu = sorgu.where(Oturum.id != haric)
    db.execute(sorgu)


def gecerli_oturumlar(db: Session, kullanici_id: str) -> list[Oturum]:
    return list(
        db.scalars(
            select(Oturum)
            .where(Oturum.kullanici_id == kullanici_id, Oturum.bitis > simdi())
            .order_by(Oturum.son_kullanim.desc())
        )
    )


def suresi_dolanlari_sil(db: Session) -> None:
    zaman = simdi()
    db.execute(delete(Oturum).where(Oturum.bitis <= zaman))
    db.execute(delete(GirisDenemesi).where(GirisDenemesi.zaman <= zaman - PENCERE))
    db.commit()


def cok_deneme_var_mi(db: Session, eposta: str, zaman: datetime | None = None) -> bool:
    zaman = zaman or simdi()
    sayi = db.scalar(
        select(func.count())
        .select_from(GirisDenemesi)
        .where(GirisDenemesi.eposta_ozeti == ozet(eposta), GirisDenemesi.zaman > zaman - PENCERE)
    )
    return (sayi or 0) >= SINIR


def hatali_deneme_kaydet(db: Session, eposta: str) -> None:
    db.add(GirisDenemesi(eposta_ozeti=ozet(eposta)))
    db.commit()


def denemeleri_temizle(db: Session, eposta: str) -> None:
    db.execute(delete(GirisDenemesi).where(GirisDenemesi.eposta_ozeti == ozet(eposta)))
    db.commit()
