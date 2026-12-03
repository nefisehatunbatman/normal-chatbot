"""Uygulama veritabanı (SQLite): tablolar, bağlantı ve oturum.

İlkeler (erp-asistan'dan):
- Kimlikler UUID metindir; zamanlar UTC'dir.
- Şifre ve oturum anahtarı açık saklanmaz, yalnızca özetleri.
- Rol yok: kullanıcı ya "Kullanıcı" ya "Yönetici"dir (yonetici işareti). Admin her zaman yöneticidir.
- Silinen kullanıcı listeden kalkar, sohbetleri silinir; denetim kaydı adıyla kalır.
- Tablolar açılışta yoksa oluşturulur (create_all); var olan tablo değiştirilmez.
"""

import uuid
from collections.abc import Iterator
from datetime import UTC, datetime
from pathlib import Path

from sqlalchemy import (
    JSON,
    Boolean,
    DateTime,
    Engine,
    ForeignKey,
    Index,
    String,
    Text,
    TypeDecorator,
    create_engine,
    event,
)
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column, relationship, sessionmaker

BEKLEME_MS = 5000


def yeni_kimlik() -> str:
    return str(uuid.uuid4())


def simdi() -> datetime:
    return datetime.now(UTC)


class Taban(DeclarativeBase):
    pass


class UtcZaman(TypeDecorator):
    """SQLite saat dilimini saklamaz: UTC'ye çevrilip yazılır, okununca UTC olarak işaretlenir."""

    impl = DateTime(timezone=True)
    cache_ok = True

    def process_bind_param(self, deger: datetime | None, _):
        if deger is None:
            return None
        if deger.tzinfo is None:
            raise ValueError("saat dilimsiz zaman yazılamaz")
        return deger.astimezone(UTC).replace(tzinfo=None)

    def process_result_value(self, deger: datetime | None, _):
        return None if deger is None else deger.replace(tzinfo=UTC)


Kimlik = String(36)
Zaman = UtcZaman()


class Kullanici(Taban):
    __tablename__ = "kullanicilar"

    id: Mapped[str] = mapped_column(Kimlik, primary_key=True, default=yeni_kimlik)
    eposta: Mapped[str] = mapped_column(String(254), unique=True)  # küçük harfle
    ad_soyad: Mapped[str] = mapped_column(String(200))
    sifre_ozeti: Mapped[str] = mapped_column(String(255))
    yonetici: Mapped[bool] = mapped_column(Boolean, default=False)
    admin: Mapped[bool] = mapped_column(Boolean, default=False)
    aktif: Mapped[bool] = mapped_column(Boolean, default=True)
    silindi: Mapped[datetime | None] = mapped_column(Zaman)
    sifre_degismeli: Mapped[bool] = mapped_column(Boolean, default=True)
    tercihler: Mapped[dict | None] = mapped_column(JSON)
    olusturma: Mapped[datetime] = mapped_column(Zaman, default=simdi)

    oturumlar: Mapped[list["Oturum"]] = relationship(back_populates="kullanici", cascade="all, delete-orphan")


class Oturum(Taban):
    __tablename__ = "oturumlar"

    id: Mapped[str] = mapped_column(Kimlik, primary_key=True, default=yeni_kimlik)
    kullanici_id: Mapped[str] = mapped_column(ForeignKey("kullanicilar.id", ondelete="CASCADE"))
    jeton_ozeti: Mapped[str] = mapped_column(String(64), unique=True)  # SHA-256
    cihaz: Mapped[str] = mapped_column(String(200))
    olusturma: Mapped[datetime] = mapped_column(Zaman, default=simdi)
    son_kullanim: Mapped[datetime] = mapped_column(Zaman, default=simdi)
    bitis: Mapped[datetime] = mapped_column(Zaman)

    kullanici: Mapped[Kullanici] = relationship(back_populates="oturumlar")


class GirisDenemesi(Taban):
    """Hatalı giriş denemeleri (deneme sınırı için); e-posta özetiyle."""

    __tablename__ = "giris_denemeleri"

    id: Mapped[str] = mapped_column(Kimlik, primary_key=True, default=yeni_kimlik)
    eposta_ozeti: Mapped[str] = mapped_column(String(64), index=True)
    zaman: Mapped[datetime] = mapped_column(Zaman, default=simdi)


class Sohbet(Taban):
    __tablename__ = "sohbetler"
    __table_args__ = (Index("ix_sohbet_kullanici", "kullanici_id", "guncelleme"),)

    id: Mapped[str] = mapped_column(Kimlik, primary_key=True, default=yeni_kimlik)
    kullanici_id: Mapped[str] = mapped_column(ForeignKey("kullanicilar.id", ondelete="CASCADE"))
    baslik: Mapped[str] = mapped_column(String(200))
    olusturma: Mapped[datetime] = mapped_column(Zaman, default=simdi)
    guncelleme: Mapped[datetime] = mapped_column(Zaman, default=simdi)

    mesajlar: Mapped[list["Mesaj"]] = relationship(
        back_populates="sohbet", cascade="all, delete-orphan", order_by="Mesaj.olusturma"
    )


class Mesaj(Taban):
    """Bir soru ve modelin tamamlanmış cevabı. Yarım kalan (durdurulan, hatalı) cevap yazılmaz."""

    __tablename__ = "mesajlar"

    id: Mapped[str] = mapped_column(Kimlik, primary_key=True, default=yeni_kimlik)
    sohbet_id: Mapped[str] = mapped_column(ForeignKey("sohbetler.id", ondelete="CASCADE"), index=True)
    istek_id: Mapped[str] = mapped_column(Kimlik, unique=True)  # arayüzün ürettiği UUID
    soru: Mapped[str] = mapped_column(Text)
    cevap: Mapped[str] = mapped_column(Text)
    model: Mapped[str] = mapped_column(String(100))
    olusturma: Mapped[datetime] = mapped_column(Zaman, default=simdi)

    sohbet: Mapped[Sohbet] = relationship(back_populates="mesajlar")


class Bildirim(Taban):
    """"Bu cevap yanlış" bildirimi. Soru metni kopyalanır: sohbet silinse de kayıt anlaşılır kalır."""

    __tablename__ = "bildirimler"

    id: Mapped[str] = mapped_column(Kimlik, primary_key=True, default=yeni_kimlik)
    kullanici_id: Mapped[str | None] = mapped_column(ForeignKey("kullanicilar.id", ondelete="SET NULL"))
    mesaj_id: Mapped[str | None] = mapped_column(ForeignKey("mesajlar.id", ondelete="SET NULL"))
    soru: Mapped[str] = mapped_column(Text)
    sebep: Mapped[str] = mapped_column(String(200))
    aciklama: Mapped[str | None] = mapped_column(Text)
    incelendi: Mapped[bool] = mapped_column(Boolean, default=False)
    olusturma: Mapped[datetime] = mapped_column(Zaman, default=simdi)


class DenetimKaydi(Taban):
    """Kim, ne zaman, ne yaptı. Şifre, soru metni ve cevap yazılmaz."""

    __tablename__ = "denetim_kayitlari"

    id: Mapped[str] = mapped_column(Kimlik, primary_key=True, default=yeni_kimlik)
    zaman: Mapped[datetime] = mapped_column(Zaman, default=simdi, index=True)
    kullanici_id: Mapped[str | None] = mapped_column(ForeignKey("kullanicilar.id", ondelete="SET NULL"))
    islem: Mapped[str] = mapped_column(String(20))  # soru, giris, yetki, bildirim
    ayrinti: Mapped[str] = mapped_column(String(500))


DENETIM_ISLEMLERI = ("soru", "giris", "yetki", "bildirim")


def denetle(db: Session, kullanici_id: str | None, islem: str, ayrinti: str) -> None:
    """Kaydetmez: çağıran, işin kendisiyle aynı işlemde kaydeder."""
    db.add(DenetimKaydi(kullanici_id=kullanici_id, islem=islem, ayrinti=ayrinti[:500]))


def _sqlite_ayarlari(dbapi_baglanti, _) -> None:
    imlec = dbapi_baglanti.cursor()
    imlec.execute("PRAGMA journal_mode=WAL")  # okuyan yazanı beklemez
    imlec.execute("PRAGMA foreign_keys=ON")  # SQLite'ta varsayılan kapalı
    imlec.execute(f"PRAGMA busy_timeout={BEKLEME_MS}")
    imlec.close()


def motor_olustur(yol: Path) -> Engine:
    """Klasör ve dosya yoksa oluşturulur; eksik tablolar açılır."""
    yol.parent.mkdir(parents=True, exist_ok=True)
    motor = create_engine(f"sqlite:///{yol.as_posix()}")
    event.listen(motor, "connect", _sqlite_ayarlari)
    Taban.metadata.create_all(motor)
    return motor


def oturum_uretici(motor: Engine) -> sessionmaker[Session]:
    return sessionmaker(bind=motor, expire_on_commit=False)


def oturumlar(uretici: sessionmaker[Session]) -> Iterator[Session]:
    with uretici() as oturum:
        yield oturum
