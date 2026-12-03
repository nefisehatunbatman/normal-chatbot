"""POST /api/giris ve POST /api/cikis.

- Yanlış e-posta, yanlış şifre ve pasif hesap aynı mesajı verir; kullanıcı yokken de şifre özeti
  hesaplanır (aynı süre): dışarıdan hangi e-postanın kayıtlı olduğu anlaşılmaz.
- Bir e-posta için 10 dakikada 5 hatalı denemeden sonra 429.
- Çerez: HttpOnly, SameSite=Strict; istek HTTPS ile geldiyse Secure (ayar gerekmez).
"""

from fastapi import APIRouter, Request, Response

from api import kullanici as kullanici_servisi
from api import oturum as oturum_servisi
from api import sifre as sifre_servisi
from api.bagimliliklar import CEREZ_ADI, Ayarlar, Veritabani
from api.depolama import denetle
from api.hatalar import ApiHatasi
from api.semalar import GirisIstegi, KullaniciYaniti

yonlendirici = APIRouter(tags=["giriş"])

HATALI_GIRIS = "E-posta ya da şifre hatalı."
COK_DENEME = "Çok fazla hatalı deneme yapıldı. 10 dakika sonra yeniden deneyin."
CEREZ_YOLU = "/api"


def https_mi(istek: Request) -> bool:
    # Ters vekil (nginx) arkasında asıl şema X-Forwarded-Proto ile gelir.
    return istek.url.scheme == "https" or istek.headers.get("x-forwarded-proto") == "https"


def cerez_koy(istek: Request, yanit: Response, jeton: str, hatirla: bool, ayarlar) -> None:
    yanit.set_cookie(
        CEREZ_ADI,
        jeton,
        max_age=ayarlar.hatirla_gun * 86400 if hatirla else None,
        path=CEREZ_YOLU,
        httponly=True,
        samesite="strict",
        secure=https_mi(istek),
    )


def cerez_sil(istek: Request, yanit: Response) -> None:
    yanit.delete_cookie(CEREZ_ADI, path=CEREZ_YOLU, httponly=True, samesite="strict", secure=https_mi(istek))


@yonlendirici.post("/giris", response_model=KullaniciYaniti)
def giris(istek: GirisIstegi, http: Request, yanit: Response, db: Veritabani, ayarlar: Ayarlar):
    eposta = kullanici_servisi.eposta_duzenle(istek.eposta)
    oturum_servisi.suresi_dolanlari_sil(db)
    if oturum_servisi.cok_deneme_var_mi(db, eposta):
        raise ApiHatasi(429, COK_DENEME)

    kullanici = kullanici_servisi.bul(db, eposta)
    if kullanici is None:
        sifre_servisi.sahte_dogrulama(istek.sifre)
        dogru = False
    else:
        dogru = sifre_servisi.sifre_dogru_mu(istek.sifre, kullanici.sifre_ozeti)
    if not dogru or not kullanici.aktif:
        if kullanici is not None:
            denetle(db, kullanici.id, "giris", "Hatalı giriş denemesi")
        oturum_servisi.hatali_deneme_kaydet(db, eposta)  # denetim kaydıyla birlikte yazar
        raise ApiHatasi(401, HATALI_GIRIS)

    oturum_servisi.denemeleri_temizle(db, eposta)
    denetle(db, kullanici.id, "giris", "Giriş yapıldı")
    jeton, _ = oturum_servisi.oturum_ac(db, kullanici, istek.hatirla, http.headers.get("user-agent"), ayarlar)
    cerez_koy(http, yanit, jeton, istek.hatirla, ayarlar)
    return kullanici_servisi.yanit(kullanici)


@yonlendirici.post("/cikis", status_code=204)
def cikis(http: Request, db: Veritabani) -> Response:
    """Oturum yoksa da başarılı döner; çerez her durumda silinir."""
    bulunan = oturum_servisi.oturumu_bul(db, http.cookies.get(CEREZ_ADI))
    if bulunan is not None:
        oturum_servisi.oturumu_kapat(db, bulunan)
    yanit = Response(status_code=204)
    cerez_sil(http, yanit)
    return yanit
