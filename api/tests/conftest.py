"""Test düzeni: her test geçici SQLite ve sahte model kullanır; gerçek model çağrılmaz."""

import json
import uuid

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from api import kullanici as kullanici_servisi
from api.ayarlar import Ayarlar
from api.depolama import Kullanici
from api.model import ModelHatasi
from api.uygulama import uygulama_olustur

SIFRE = "Yeni.Sifre1"


class SahteModel:
    """Verilen parçaları akıtır; hata verilirse sonunda ModelHatasi. Gelen mesajları saklar."""

    def __init__(self):
        self.parcalar = ["Merhaba", " dünya"]
        self.hata: str | None = None
        self.cagrilar: list[list[dict]] = []

    async def __call__(self, url, model, mesajlar):
        self.cagrilar.append(mesajlar)
        for p in self.parcalar:
            yield p
        if self.hata:
            raise ModelHatasi(self.hata)


@pytest.fixture(autouse=True)
def hafif_scrypt(monkeypatch):
    """Canlıdaki scrypt (~32 MiB, yavaş) testleri uzatır; özet kendi parametresini taşıdığı için
    testte düşük N ile üretilen özet de aynı kodla doğrulanır."""
    from api import sifre

    monkeypatch.setattr(sifre, "N", 2**4)


@pytest.fixture
def model():
    return SahteModel()


@pytest.fixture
def uygulama(tmp_path, model):
    return uygulama_olustur(Ayarlar(veritabani=tmp_path / "test.sqlite"), model_akisi_=model, arayuz=None)


@pytest.fixture
def istemci(uygulama):
    with TestClient(uygulama, base_url="http://test") as c:
        yield c


@pytest.fixture
def kullanici_ac(uygulama):
    """Şifresi değiştirilmiş kullanıcı açar: (kimlik, e-posta)."""

    def ac(eposta="ali@ornek.com", ad="Ali Veli", yonetici=False, admin=False, sifre=SIFRE):
        with Session(uygulama.state.motor) as db:
            k, _ = kullanici_servisi.olustur(db, eposta, ad, yonetici)
            k.admin = admin
            k.sifre_ozeti = kullanici_servisi.sifre_servisi.sifre_ozeti(sifre)
            k.sifre_degismeli = False
            db.commit()
            return k.id, eposta

    return ac


def giris(istemci, eposta, sifre=SIFRE):
    yanit = istemci.post("/api/giris", json={"eposta": eposta, "sifre": sifre})
    assert yanit.status_code == 200, yanit.text
    return yanit.json()


def sor(istemci, soru="Selam?", sohbet_id=None, istek_id=None):
    govde = {"soru": soru, "istekId": istek_id or str(uuid.uuid4()), "sohbetId": sohbet_id}
    yanit = istemci.post("/api/sor/akis", json=govde)
    return yanit, [json.loads(s) for s in yanit.text.splitlines() if s.strip()]


def kullanici(uygulama, kimlik) -> Kullanici:
    with Session(uygulama.state.motor) as db:
        return db.get(Kullanici, kimlik)
