"""Yönetim Paneli uçları: yalnızca yönetici ve admin (öteki herkese 403).

Kurallar (erp-asistan'dan, rol/departman olmadan):
- Kişi kendi durumunu ve yöneticiliğini değiştiremez; sistemde en az bir aktif yönetici kalır.
- Admin her zaman yöneticidir; admin hesabını yalnızca admin değiştirir; hesap silme yalnızca admin'de,
  admin silinemez.
- Pasif yapılan, şifresi sıfırlanan ya da silinen kullanıcının açık oturumları kapanır.
- Geçici şifre yanıtta bir kez döner; saklanmaz, loga ve denetim kaydına girmez.
- Her değişiklik denetim kaydına yazılır (kim, kimi, ne).
"""

import secrets
from typing import Annotated

from fastapi import APIRouter, Query, Response
from sqlalchemy import delete, func, or_, select
from sqlalchemy.orm import Session

from api import kullanici as kullanici_servisi
from api import oturum as oturum_servisi
from api import sifre as sifre_servisi
from api import semalar as sema
from api.bagimliliklar import Veritabani, YoneticiOturum
from api.depolama import Bildirim, DenetimKaydi, Kullanici, Sohbet, denetle, simdi
from api.hatalar import ApiHatasi

yonlendirici = APIRouter(prefix="/yonetim", tags=["yönetim"])

DENETIM_SAYFA_BOYUTU = 20
ADMIN_KORUMALI = "Admin hesabını yalnızca admin değiştirebilir."


def _yanit(k: Kullanici, ben_id: str) -> sema.YonetilenKullanici:
    return sema.YonetilenKullanici(
        id=k.id,
        ad_soyad=k.ad_soyad,
        eposta=k.eposta,
        aktif=k.aktif,
        benim_hesabim=k.id == ben_id,
        yonetici=kullanici_servisi.yonetici_mi(k),
        admin=k.admin,
    )


def _hedef(db: Session, kullanici_id: str, yonetici: Kullanici) -> Kullanici:
    hedef = db.get(Kullanici, kullanici_id)
    if hedef is None or hedef.silindi is not None:
        raise ApiHatasi(404, "Kullanıcı bulunamadı.")
    if hedef.admin and not yonetici.admin:
        raise ApiHatasi(403, ADMIN_KORUMALI)
    return hedef


def _ozet(k: Kullanici) -> str:
    yetki = "yönetici" if kullanici_servisi.yonetici_mi(k) else "kullanıcı"
    return f"{k.ad_soyad}: {yetki}, {'aktif' if k.aktif else 'pasif'}"


@yonlendirici.get("/kullanicilar", response_model=list[sema.YonetilenKullanici])
def kullanicilar(oturum: YoneticiOturum, db: Veritabani):
    liste = db.scalars(
        select(Kullanici).where(Kullanici.silindi.is_(None)).order_by(Kullanici.ad_soyad, Kullanici.eposta)
    )
    return [_yanit(k, oturum.kullanici_id) for k in liste]


@yonlendirici.post("/kullanicilar", response_model=sema.EklenenKullanici)
def kullanici_ekle(istek: sema.YeniKullanici, oturum: YoneticiOturum, db: Veritabani):
    try:
        yeni, gecici = kullanici_servisi.olustur(db, istek.eposta, istek.ad_soyad, istek.yonetici)
    except kullanici_servisi.KullaniciHatasi as hata:
        raise ApiHatasi(400, str(hata)) from None
    denetle(db, oturum.kullanici_id, "yetki", f"{_ozet(yeni)} (eklendi)")
    db.commit()
    return sema.EklenenKullanici(**_yanit(yeni, oturum.kullanici_id).model_dump(), gecici_sifre=gecici)


@yonlendirici.patch("/kullanicilar/{kullanici_id}", response_model=sema.YonetilenKullanici)
def yetki_kaydet(kullanici_id: str, istek: sema.YetkiDegisikligi, oturum: YoneticiOturum, db: Veritabani):
    ben = oturum.kullanici
    hedef = _hedef(db, kullanici_id, ben)
    if hedef.id == ben.id and (not istek.aktif or (kullanici_servisi.yonetici_mi(hedef) and not istek.yonetici)):
        raise ApiHatasi(400, "Kendi durumunuzu ve yöneticiliğinizi değiştiremezsiniz.")
    if hedef.admin and not istek.yonetici:
        raise ApiHatasi(400, "Admin her zaman yöneticidir.")
    eski = (hedef.aktif, hedef.yonetici)
    pasif_oldu = hedef.aktif and not istek.aktif
    hedef.aktif, hedef.yonetici = istek.aktif, istek.yonetici
    aktif_yonetici = db.scalar(
        select(func.count())
        .select_from(Kullanici)
        .where(Kullanici.aktif, Kullanici.silindi.is_(None), or_(Kullanici.admin, Kullanici.yonetici))
    )
    if not aktif_yonetici:
        db.rollback()
        raise ApiHatasi(400, "Sistemde en az bir yönetici kalmalı.")
    if (hedef.aktif, hedef.yonetici) != eski:
        denetle(db, ben.id, "yetki", _ozet(hedef))
    if pasif_oldu:
        oturum_servisi.diger_oturumlari_kapat(db, hedef.id, haric=None)
    db.commit()  # değişiklik, denetim ve oturum kapatma tek işlemde
    return _yanit(hedef, ben.id)


@yonlendirici.post("/kullanicilar/{kullanici_id}/sifre-sifirla", response_model=sema.GeciciSifre)
def sifre_sifirla(kullanici_id: str, oturum: YoneticiOturum, db: Veritabani):
    hedef = _hedef(db, kullanici_id, oturum.kullanici)
    if hedef.id == oturum.kullanici_id:
        raise ApiHatasi(400, "Kendi şifrenizi Hesabım → Güvenlik bölümünden değiştirin.")
    gecici = sifre_servisi.gecici_sifre()
    hedef.sifre_ozeti = sifre_servisi.sifre_ozeti(gecici)
    hedef.sifre_degismeli = True
    denetle(db, oturum.kullanici_id, "yetki", f"{hedef.ad_soyad}: şifre sıfırlandı")
    oturum_servisi.diger_oturumlari_kapat(db, hedef.id, haric=None)
    db.commit()
    return sema.GeciciSifre(gecici_sifre=gecici)


@yonlendirici.delete("/kullanicilar/{kullanici_id}", status_code=204)
def kullanici_sil(kullanici_id: str, oturum: YoneticiOturum, db: Veritabani) -> Response:
    """Yalnızca admin. Listeden kalkar, girişi kapanır, sohbetleri silinir, e-postası serbest kalır."""
    ben = oturum.kullanici
    if not ben.admin:
        raise ApiHatasi(403, "Hesap silme yalnızca admin yetkisindedir.")
    hedef = _hedef(db, kullanici_id, ben)
    if hedef.id == ben.id or hedef.admin:
        raise ApiHatasi(400, "Admin hesabı silinemez.")
    ad = hedef.ad_soyad
    db.execute(delete(Sohbet).where(Sohbet.kullanici_id == hedef.id))
    hedef.silindi = simdi()
    hedef.aktif = hedef.yonetici = False
    hedef.eposta = f"silindi+{hedef.id}@silindi.invalid"
    hedef.sifre_ozeti = sifre_servisi.sifre_ozeti(secrets.token_urlsafe(32))
    denetle(db, ben.id, "yetki", f"{ad}: hesap silindi")
    oturum_servisi.diger_oturumlari_kapat(db, hedef.id, haric=None)
    db.commit()
    return Response(status_code=204)


def _bildirim(b: Bildirim, adlar: dict[str, str]) -> sema.BildirilenCevap:
    return sema.BildirilenCevap(
        id=b.id,
        soru=b.soru,
        tarih=b.olusturma,
        sebep=b.sebep,
        aciklama=b.aciklama,
        kim=adlar.get(b.kullanici_id or ""),
        incelendi=b.incelendi,
    )


def _adlar(db: Session) -> dict[str, str]:
    return dict(db.execute(select(Kullanici.id, Kullanici.ad_soyad)).all())


@yonlendirici.get("/karsilanamayan", response_model=list[sema.BildirilenCevap])
def bildirimler(_: YoneticiOturum, db: Veritabani):
    adlar = _adlar(db)
    return [_bildirim(b, adlar) for b in db.scalars(select(Bildirim).order_by(Bildirim.olusturma.desc()))]


@yonlendirici.patch("/karsilanamayan/{bildirim_id}", response_model=sema.BildirilenCevap)
def incelendi(bildirim_id: str, istek: sema.IncelendiIstegi, _: YoneticiOturum, db: Veritabani):
    b = db.get(Bildirim, bildirim_id)
    if b is None:
        raise ApiHatasi(404, "Kayıt bulunamadı.")
    b.incelendi = istek.incelendi
    db.commit()
    return _bildirim(b, _adlar(db))


@yonlendirici.get("/denetim", response_model=sema.DenetimSayfasi)
def denetim(
    _: YoneticiOturum,
    db: Veritabani,
    sayfa: Annotated[int, Query(ge=1, le=100_000)] = 1,
    ara: Annotated[str, Query(max_length=200)] = "",
    islem: Annotated[str, Query(max_length=20)] = "",
):
    sorgu = select(DenetimKaydi, Kullanici.ad_soyad).outerjoin(Kullanici, Kullanici.id == DenetimKaydi.kullanici_id)
    if islem:
        sorgu = sorgu.where(DenetimKaydi.islem == islem)
    if ara.strip():
        kalip = f"%{ara.strip()}%"
        sorgu = sorgu.where(or_(Kullanici.ad_soyad.ilike(kalip), DenetimKaydi.ayrinti.ilike(kalip)))
    toplam = db.scalar(select(func.count()).select_from(sorgu.subquery())) or 0
    satirlar = db.execute(
        sorgu.order_by(DenetimKaydi.zaman.desc(), DenetimKaydi.id)
        .limit(DENETIM_SAYFA_BOYUTU)
        .offset((sayfa - 1) * DENETIM_SAYFA_BOYUTU)
    ).all()
    kayitlar = [
        sema.DenetimKaydi(id=d.id, kim=ad or "-", zaman=d.zaman, islem=d.islem, ayrinti=d.ayrinti)
        for d, ad in satirlar
    ]
    return sema.DenetimSayfasi(kayitlar=kayitlar, toplam=toplam, sayfa=sayfa, boyut=DENETIM_SAYFA_BOYUTU)
