from api.bagimliliklar import CEREZ_ADI
from api.tests.conftest import SIFRE, giris
from api.uclar.giris import HATALI_GIRIS


def test_giris_cerezi_httponly_ve_kullanici_bilgisi(istemci, kullanici_ac):
    kullanici_ac()
    yanit = istemci.post("/api/giris", json={"eposta": " ALI@ornek.com ", "sifre": SIFRE})
    assert yanit.status_code == 200
    cerez = yanit.headers["set-cookie"]
    assert CEREZ_ADI in cerez and "HttpOnly" in cerez and "SameSite=strict" in cerez
    assert "Secure" not in cerez  # http üzerinden; https'te Secure olur
    assert yanit.json() == {
        "adSoyad": "Ali Veli",
        "eposta": "ali@ornek.com",
        "rol": "Kullanıcı",
        "yonetici": False,
        "admin": False,
        "sifreDegismeli": False,
    }
    assert istemci.get("/api/ben").json()["eposta"] == "ali@ornek.com"


def test_https_arkasinda_cerez_secure(istemci, kullanici_ac):
    kullanici_ac()
    yanit = istemci.post(
        "/api/giris", json={"eposta": "ali@ornek.com", "sifre": SIFRE}, headers={"X-Forwarded-Proto": "https"}
    )
    assert "Secure" in yanit.headers["set-cookie"]


def test_yanlis_sifre_ve_olmayan_kullanici_ayni_mesaj_ve_deneme_siniri(istemci, kullanici_ac):
    kullanici_ac()
    for eposta in ("ali@ornek.com", "yok@ornek.com"):
        yanit = istemci.post("/api/giris", json={"eposta": eposta, "sifre": "yanlis"})
        assert (yanit.status_code, yanit.json()) == (401, {"mesaj": HATALI_GIRIS})
    for _ in range(4):
        istemci.post("/api/giris", json={"eposta": "ali@ornek.com", "sifre": "yanlis"})
    assert istemci.post("/api/giris", json={"eposta": "ali@ornek.com", "sifre": SIFRE}).status_code == 429


def test_girissiz_istekler_401(istemci):
    for yol in ("/api/ben", "/api/sohbetler", "/api/hesap/tercihler", "/api/yonetim/kullanicilar"):
        yanit = istemci.get(yol)
        assert yanit.status_code == 401 and "mesaj" in yanit.json()


def test_gecici_sifreli_kullanici_once_sifre_degistirir(istemci, uygulama):
    from api.komutlar.kullanici import calistir, _argumanlar
    from sqlalchemy.orm import Session

    cikti = []
    with Session(uygulama.state.motor) as db:
        assert calistir(db, _argumanlar(["admin", "--eposta", "admin@ornek.com", "--ad", "Admin"]), cikti.append) == 0
    gecici = next(s for s in cikti if s.startswith("Geçici şifre")).split(": ", 1)[1]

    k = giris(istemci, "admin@ornek.com", gecici)
    assert k["sifreDegismeli"] and k["admin"] and k["yonetici"] and k["rol"] == "Yönetici"
    assert istemci.get("/api/sohbetler").status_code == 403
    zayif = istemci.put("/api/hesap/sifre", json={"eski": gecici, "yeni": "kisa"})
    assert zayif.status_code == 400
    assert istemci.put("/api/hesap/sifre", json={"eski": gecici, "yeni": SIFRE}).status_code == 204
    assert istemci.get("/api/sohbetler").json() == []
    assert not istemci.get("/api/ben").json()["sifreDegismeli"]


def test_tercih_yalniz_tema_saklar_ve_cikis(istemci, kullanici_ac):
    kullanici_ac()
    giris(istemci, "ali@ornek.com")
    assert istemci.get("/api/hesap/tercihler").json() == {"tema": "acik"}
    tum = {"tema": "koyu", "bicim": "xlsx", "sayi": "tr", "tarih": "gun.ay.yil", "ayrac": ";"}
    assert istemci.put("/api/hesap/tercihler", json=tum).status_code == 204
    assert istemci.get("/api/hesap/tercihler").json() == {"tema": "koyu"}
    assert istemci.patch("/api/ben", json={"adSoyad": " Ali Can "}).json()["adSoyad"] == "Ali Can"
    oturumlar = istemci.get("/api/hesap/oturumlar").json()
    assert len(oturumlar) == 1 and oturumlar[0]["buCihaz"]
    assert istemci.post("/api/cikis").status_code == 204
    assert istemci.get("/api/ben").status_code == 401
