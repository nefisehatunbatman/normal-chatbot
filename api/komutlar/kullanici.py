"""Kullanıcı komutları. Sunucuda, proje klasöründe elle çalıştırılır:

    .venv/bin/python -m api.komutlar.kullanici admin --eposta admin@ornek.com --ad "Ad Soyad"
    .venv/bin/python -m api.komutlar.kullanici sifirla --eposta ad@ornek.com
    .venv/bin/python -m api.komutlar.kullanici liste

admin: hesap yoksa açılır, varsa ona admin yetkisi verilir. Koda ya da repoya sabit şifre yazılmaz:
geçici şifre yalnızca bu terminale bir kez yazılır (dosyaya, loga yazılmaz); ilk girişte değişir.
Diğer kullanıcılar Yönetim Paneli'nden eklenir.
"""

import argparse
import sys

from sqlalchemy import select
from sqlalchemy.orm import Session

from api import kullanici as kullanici_servisi
from api import oturum as oturum_servisi
from api import sifre as sifre_servisi
from api.ayarlar import ayarlari_yukle
from api.depolama import Kullanici, motor_olustur


def _argumanlar(argv: list[str] | None) -> argparse.Namespace:
    ana = argparse.ArgumentParser(prog="api.komutlar.kullanici", description=__doc__.split("\n")[0])
    alt = ana.add_subparsers(dest="komut", required=True)
    admin = alt.add_parser("admin", help="admin hesabı aç ya da var olana admin yetkisi ver")
    admin.add_argument("--eposta", required=True)
    admin.add_argument("--ad", help="yeni hesapsa ad soyad")
    alt.add_parser("sifirla", help="yeni geçici şifre ver").add_argument("--eposta", required=True)
    alt.add_parser("liste", help="kullanıcıları listele (şifre yazılmaz)")
    return ana.parse_args(argv)


def _gecici_yaz(yaz, gecici: str) -> None:
    yaz(f"Geçici şifre (bir kez gösterilir): {gecici}")
    yaz("İlk girişte yeni şifre istenecek.")


def calistir(db: Session, args: argparse.Namespace, yaz=print) -> int:
    if args.komut == "liste":
        for k in db.scalars(select(Kullanici).where(Kullanici.silindi.is_(None)).order_by(Kullanici.eposta)):
            yetki = "admin" if k.admin else ("yönetici" if k.yonetici else "kullanıcı")
            yaz(f"{k.eposta}\t{yetki}\t{'aktif' if k.aktif else 'pasif'}")
        return 0
    var_olan = kullanici_servisi.bul(db, args.eposta)
    if args.komut == "admin":
        if var_olan is not None:
            var_olan.admin = True
            db.commit()
            yaz("Var olan hesaba admin yetkisi verildi.")
            return 0
        if not args.ad:
            yaz("Hata: yeni admin hesabı için --ad gerekli.")
            return 1
        try:
            yeni, gecici = kullanici_servisi.olustur(db, args.eposta, args.ad)
        except kullanici_servisi.KullaniciHatasi as hata:
            yaz(f"Hata: {hata}")
            return 1
        yeni.admin = True
        db.commit()
        yaz("Admin hesabı açıldı.")
        _gecici_yaz(yaz, gecici)
        return 0
    if var_olan is None:  # sifirla
        yaz("Hata: bu e-postayla kullanıcı yok.")
        return 1
    gecici = sifre_servisi.gecici_sifre()
    var_olan.sifre_ozeti = sifre_servisi.sifre_ozeti(gecici)
    var_olan.sifre_degismeli = True
    var_olan.aktif = True
    oturum_servisi.diger_oturumlari_kapat(db, var_olan.id, haric=None)
    db.commit()
    yaz("Şifre sıfırlandı, açık oturumlar kapatıldı.")
    _gecici_yaz(yaz, gecici)
    return 0


def main(argv: list[str] | None = None) -> int:
    args = _argumanlar(argv)
    motor = motor_olustur(ayarlari_yukle().veritabani)
    try:
        with Session(motor, expire_on_commit=False) as db:
            return calistir(db, args)
    finally:
        motor.dispose()


if __name__ == "__main__":
    sys.exit(main())
