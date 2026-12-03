"""Hesap uçları: /api/ben, şifre, oturumlar, tercihler.

GET /ben ve PUT /hesap/sifre geçici şifreli kullanıcıya da açıktır (yeni şifre ekranı bunları
kullanır); diğerleri şifre değiştirilmeden 403 döner.
"""

from fastapi import APIRouter, Response

from api import kullanici as kullanici_servisi
from api import oturum as oturum_servisi
from api import sifre as sifre_servisi
from api.bagimliliklar import AktifOturum, GecerliOturum, Veritabani
from api.hatalar import ApiHatasi
from api.semalar import AdIstegi, KullaniciYaniti, OturumYaniti, SifreIstegi, Tercihler

yonlendirici = APIRouter(tags=["hesap"])


@yonlendirici.get("/ben", response_model=KullaniciYaniti)
def ben(oturum: GecerliOturum):
    return kullanici_servisi.yanit(oturum.kullanici)


@yonlendirici.patch("/ben", response_model=KullaniciYaniti)
def ad_degistir(istek: AdIstegi, oturum: AktifOturum, db: Veritabani):
    ad = istek.ad_soyad.strip()
    if not ad:
        raise ApiHatasi(400, "Ad soyad boş olamaz.")
    oturum.kullanici.ad_soyad = ad
    db.commit()
    return kullanici_servisi.yanit(oturum.kullanici)


@yonlendirici.put("/hesap/sifre", status_code=204)
def sifre_degistir(istek: SifreIstegi, oturum: GecerliOturum, db: Veritabani) -> Response:
    """Başarılı olunca geçici şifre işareti kalkar, bu oturum dışındaki oturumlar kapanır."""
    kullanici = oturum.kullanici
    if not sifre_servisi.sifre_dogru_mu(istek.eski, kullanici.sifre_ozeti):
        raise ApiHatasi(400, "Mevcut şifre hatalı.")
    if sorun := sifre_servisi.sifre_kurali_sorunu(istek.yeni, istek.eski):
        raise ApiHatasi(400, sorun)
    kullanici.sifre_ozeti = sifre_servisi.sifre_ozeti(istek.yeni)
    kullanici.sifre_degismeli = False
    oturum_servisi.diger_oturumlari_kapat(db, kullanici.id, haric=oturum.id)
    db.commit()
    return Response(status_code=204)


@yonlendirici.get("/hesap/oturumlar", response_model=list[OturumYaniti])
def oturumlar(oturum: AktifOturum, db: Veritabani):
    return [
        OturumYaniti(id=o.id, cihaz=o.cihaz, son_giris=o.son_kullanim, bu_cihaz=o.id == oturum.id)
        for o in oturum_servisi.gecerli_oturumlar(db, oturum.kullanici_id)
    ]


@yonlendirici.delete("/hesap/oturumlar/{oturum_id}", status_code=204)
def oturum_kapat(oturum_id: str, oturum: AktifOturum, db: Veritabani) -> Response:
    """Yalnızca kendi oturumu; başkasınınki "bulunamadı" görünür."""
    hedef = next((o for o in oturum_servisi.gecerli_oturumlar(db, oturum.kullanici_id) if o.id == oturum_id), None)
    if hedef is None:
        raise ApiHatasi(404, "Oturum bulunamadı.")
    oturum_servisi.oturumu_kapat(db, hedef)
    return Response(status_code=204)


@yonlendirici.get("/hesap/tercihler", response_model=Tercihler)
def tercihler(oturum: AktifOturum):
    kayitli = oturum.kullanici.tercihler or {}
    return Tercihler.model_validate({k: v for k, v in kayitli.items() if k in Tercihler.model_fields})


@yonlendirici.put("/hesap/tercihler", status_code=204)
def tercih_kaydet(istek: Tercihler, oturum: AktifOturum, db: Veritabani) -> Response:
    oturum.kullanici.tercihler = istek.model_dump()
    db.commit()
    return Response(status_code=204)
