from api.tests.conftest import SIFRE, giris, sor


def test_yonetim_yalniz_yoneticiye(istemci, kullanici_ac):
    kullanici_ac()
    giris(istemci, "ali@ornek.com")
    assert istemci.get("/api/yonetim/kullanicilar").status_code == 403


def test_kullanici_ekle_gecici_sifreyle_girer_ve_denetime_yazilir(istemci, kullanici_ac):
    kullanici_ac("yon@ornek.com", "Yönetici Kişi", yonetici=True)
    giris(istemci, "yon@ornek.com")
    yanit = istemci.post("/api/yonetim/kullanicilar", json={"adSoyad": "Yeni Kişi", "eposta": "Yeni@Ornek.com"})
    assert yanit.status_code == 200
    yeni = yanit.json()
    assert yeni["eposta"] == "yeni@ornek.com" and not yeni["yonetici"] and yeni["aktif"]
    gecici = yeni["geciciSifre"]
    tekrar = istemci.post("/api/yonetim/kullanicilar", json={"adSoyad": "X", "eposta": "yeni@ornek.com"})
    assert tekrar.status_code == 400

    kayitlar = istemci.get("/api/yonetim/denetim").json()["kayitlar"]
    assert any("Yeni Kişi" in k["ayrinti"] and k["islem"] == "yetki" for k in kayitlar)
    assert all(gecici not in k["ayrinti"] for k in kayitlar)

    istemci.post("/api/cikis")
    assert giris(istemci, "yeni@ornek.com", gecici)["sifreDegismeli"] is True


def test_pasif_yapma_oturumu_kapatir_kendini_degistiremez(istemci, kullanici_ac, uygulama):
    from fastapi.testclient import TestClient

    yon_id, _ = kullanici_ac("yon@ornek.com", "Yön", yonetici=True)
    ali_id, _ = kullanici_ac()
    with TestClient(uygulama, base_url="http://test") as ali:
        giris(ali, "ali@ornek.com")
        giris(istemci, "yon@ornek.com")
        yanit = istemci.patch(f"/api/yonetim/kullanicilar/{ali_id}", json={"aktif": False, "yonetici": False})
        assert yanit.status_code == 200 and yanit.json()["aktif"] is False
        assert ali.get("/api/ben").status_code == 401
    assert istemci.post("/api/giris", json={"eposta": "ali@ornek.com", "sifre": SIFRE}).status_code == 401
    kendim = istemci.patch(f"/api/yonetim/kullanicilar/{yon_id}", json={"aktif": True, "yonetici": False})
    assert kendim.status_code == 400


def test_yonetici_yapma_ve_sifre_sifirlama(istemci, kullanici_ac):
    kullanici_ac("yon@ornek.com", "Yön", yonetici=True)
    ali_id, _ = kullanici_ac()
    giris(istemci, "yon@ornek.com")
    yanit = istemci.patch(f"/api/yonetim/kullanicilar/{ali_id}", json={"aktif": True, "yonetici": True})
    assert yanit.json()["yonetici"] is True
    gecici = istemci.post(f"/api/yonetim/kullanicilar/{ali_id}/sifre-sifirla").json()["geciciSifre"]
    istemci.post("/api/cikis")
    k = giris(istemci, "ali@ornek.com", gecici)
    assert k["sifreDegismeli"] and k["rol"] == "Yönetici"


def test_silme_yalniz_admin_admin_korunur(istemci, kullanici_ac):
    admin_id, _ = kullanici_ac("admin@ornek.com", "Admin", admin=True)
    kullanici_ac("yon@ornek.com", "Yön", yonetici=True)
    ali_id, _ = kullanici_ac()

    giris(istemci, "ali@ornek.com")
    sor(istemci)
    istemci.post("/api/cikis")

    giris(istemci, "yon@ornek.com")
    assert istemci.delete(f"/api/yonetim/kullanicilar/{ali_id}").status_code == 403
    admin_degis = istemci.patch(f"/api/yonetim/kullanicilar/{admin_id}", json={"aktif": False, "yonetici": True})
    assert admin_degis.status_code == 403
    istemci.post("/api/cikis")

    giris(istemci, "admin@ornek.com")
    assert istemci.delete(f"/api/yonetim/kullanicilar/{admin_id}").status_code == 400
    assert istemci.delete(f"/api/yonetim/kullanicilar/{ali_id}").status_code == 204
    epostalar = [k["eposta"] for k in istemci.get("/api/yonetim/kullanicilar").json()]
    assert "ali@ornek.com" not in epostalar
    # E-posta serbest kalır.
    assert istemci.post("/api/yonetim/kullanicilar", json={"adSoyad": "Ali", "eposta": "ali@ornek.com"}).status_code == 200


def test_bildirilen_cevaplar_listesi_ve_incelendi(istemci, kullanici_ac):
    kullanici_ac("yon@ornek.com", "Yön", yonetici=True)
    giris(istemci, "yon@ornek.com")
    _, olaylar = sor(istemci, "Başkent neresi?")
    mesaj_id = olaylar[-1]["tur"]["cevap"]["mesajId"]
    istemci.post("/api/yanlis", json={"mesajId": mesaj_id, "sebep": "Bilgi yanlış"})
    liste = istemci.get("/api/yonetim/karsilanamayan").json()
    assert [(b["soru"], b["sebep"], b["kim"], b["incelendi"]) for b in liste] == [
        ("Başkent neresi?", "Bilgi yanlış", "Yön", False)
    ]
    b = istemci.patch(f"/api/yonetim/karsilanamayan/{liste[0]['id']}", json={"incelendi": True}).json()
    assert b["incelendi"] is True
    islemler = {k["islem"] for k in istemci.get("/api/yonetim/denetim").json()["kayitlar"]}
    assert {"giris", "soru", "bildirim"} <= islemler
    assert istemci.get("/api/yonetim/denetim", params={"islem": "soru"}).json()["toplam"] == 1
