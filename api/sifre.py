"""Şifre özeti (scrypt), doğrulama, şifre kuralı ve geçici şifre.

- scrypt Python'un standart kitaplığındadır (hashlib); yeni bağımlılık yok. Parametreler OWASP'ın
  önerdiği seviyededir (N=2^15, r=8, p=3; ~32 MiB bellek). Özet kendi parametrelerini taşır:
  ileride parametre yükseltilirse eski özetler yine doğrulanır.
- Biçim: scrypt$N$r$p$<tuz, base64>$<özet, base64>
- Karşılaştırma sabit sürelidir (hmac.compare_digest). Kullanıcı bulunamadığında da bir özet
  hesaplanır (sahte_dogrulama): yanıt süresinden e-postanın kayıtlı olup olmadığı anlaşılmasın.
- Şifre hiçbir yere (log, hata mesajı, repr) yazılmaz.
"""

import base64
import hashlib
import hmac
import secrets
import string
from functools import cache

N, R, P = 2**15, 8, 3
TUZ_BAYT, OZET_BAYT = 16, 32
EN_KISA, EN_UZUN = 6, 256  # en uzun: çok uzun girdiyle hesap süresi şişmesin
# Şifrede bulunması gerekenler (frontend/src/sifreKurali.ts ile aynı). Türkçe harfler de sayılır.
# Noktalama: harf, rakam ya da boşluk olmayan her karakter (. , ! ? - _ @ # gibi).
SARTLAR = (
    ("bir büyük harf", str.isupper),
    ("bir küçük harf", str.islower),
    ("bir rakam", str.isdigit),
    ("bir noktalama işareti", lambda k: not k.isalnum() and not k.isspace()),
)
# Karışabilecek harfler (0/O, 1/l/I) geçici şifrede yok: kullanıcı elle yazacak.
_KARISAN = "0O1lI"
GECICI_KUMELER = (
    "".join(k for k in string.ascii_uppercase if k not in _KARISAN),
    "".join(k for k in string.ascii_lowercase if k not in _KARISAN),
    "".join(k for k in string.digits if k not in _KARISAN),
    ".-_!@#*+?",  # klavyede kolay yazılanlar
)
GECICI_ALFABE = "".join(GECICI_KUMELER)
GECICI_UZUNLUK = 16


def _hesapla(sifre: str, tuz: bytes, n: int, r: int, p: int) -> bytes:
    # maxmem: varsayılan (32 MiB) N=2^15, r=8 için sınırda kalır.
    return hashlib.scrypt(
        sifre.encode("utf-8"), salt=tuz, n=n, r=r, p=p, dklen=OZET_BAYT, maxmem=2**26
    )


def _b64(veri: bytes) -> str:
    return base64.b64encode(veri).decode("ascii")


def sifre_ozeti(sifre: str) -> str:
    tuz = secrets.token_bytes(TUZ_BAYT)
    return f"scrypt${N}${R}${P}${_b64(tuz)}${_b64(_hesapla(sifre, tuz, N, R, P))}"


def sifre_dogru_mu(sifre: str, ozet: str) -> bool:
    try:
        ad, n, r, p, tuz, beklenen = ozet.split("$")
        if ad != "scrypt":
            return False
        gelen = _hesapla(sifre, base64.b64decode(tuz), int(n), int(r), int(p))
        return hmac.compare_digest(gelen, base64.b64decode(beklenen))
    except (ValueError, TypeError):
        return False


@cache
def _sahte_ozet() -> str:
    return sifre_ozeti(secrets.token_urlsafe(16))


def sahte_dogrulama(sifre: str) -> None:
    """Kullanıcı yokken de aynı sürede çalış (sonucu kullanılmaz)."""
    sifre_dogru_mu(sifre, _sahte_ozet())


def sifre_kurali_sorunu(yeni: str, eski: str | None = None) -> str | None:
    """Kullanıcıya gösterilecek sorun; şifre uygunsa None."""
    if len(yeni) < EN_KISA:
        return f"Yeni şifre en az {EN_KISA} karakter olmalı."
    if len(yeni) > EN_UZUN:
        return f"Yeni şifre en fazla {EN_UZUN} karakter olabilir."
    if not yeni.strip():
        return "Yeni şifre yalnızca boşluktan oluşamaz."
    if eksik := [ad for ad, uyar in SARTLAR if not any(uyar(k) for k in yeni)]:
        liste = eksik[0] if len(eksik) == 1 else ", ".join(eksik[:-1]) + " ve " + eksik[-1]
        return f"Yeni şifrede en az {liste} olmalı."
    if eski is not None and yeni == eski:
        return "Yeni şifre eskisiyle aynı olamaz."
    return None


def gecici_sifre() -> str:
    """Şifre kuralına uyar: her kümeden en az bir karakter, gerisi rastgele, sırası karışık."""
    karakterler = [secrets.choice(kume) for kume in GECICI_KUMELER]
    karakterler += [secrets.choice(GECICI_ALFABE) for _ in range(GECICI_UZUNLUK - len(karakterler))]
    secrets.SystemRandom().shuffle(karakterler)
    return "".join(karakterler)
