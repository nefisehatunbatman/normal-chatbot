import uuid

from api.tests.conftest import giris, sor


def test_akis_parcalari_kaydeder_ve_gecmisi_modele_verir(istemci, kullanici_ac, model):
    kullanici_ac()
    giris(istemci, "ali@ornek.com")
    yanit, olaylar = sor(istemci, "  İlk soru  ")
    assert yanit.status_code == 200
    assert yanit.headers["content-type"].startswith("application/x-ndjson")
    assert yanit.headers["x-accel-buffering"] == "no"
    assert [o["type"] for o in olaylar] == ["delta", "delta", "done"]
    son = olaylar[-1]
    assert son["sohbet"]["baslik"] == "İlk soru"
    assert son["tur"]["soru"] == "İlk soru"
    assert son["tur"]["cevap"]["metin"] == "Merhaba dünya"
    assert son["tur"]["cevap"]["durum"] == "tamam"
    sohbet_id = son["sohbet"]["id"]

    model.parcalar = ["İkinci"]
    _, olaylar = sor(istemci, "İkinci soru", sohbet_id)
    assert olaylar[-1]["sohbet"]["id"] == sohbet_id
    # Geçmiş arayüzden değil veritabanından gelir.
    assert model.cagrilar[-1] == [
        {"role": "user", "content": "İlk soru"},
        {"role": "assistant", "content": "Merhaba dünya"},
        {"role": "user", "content": "İkinci soru"},
    ]
    assert [s["id"] for s in istemci.get("/api/sohbetler").json()] == [sohbet_id]
    turlar = istemci.get(f"/api/sohbetler/{sohbet_id}").json()
    assert [t["cevap"]["metin"] for t in turlar] == ["Merhaba dünya", "İkinci"]


def test_model_hatasi_kaydedilmez_ve_ic_ayrinti_gitmez(istemci, kullanici_ac, model):
    kullanici_ac()
    giris(istemci, "ali@ornek.com")
    model.hata = "Model yanıtı tamamlanamadı."
    _, olaylar = sor(istemci)
    assert [o["type"] for o in olaylar] == ["delta", "delta", "error"]
    assert olaylar[-1]["message"] == "Model yanıtı tamamlanamadı."
    assert istemci.get("/api/sohbetler").json() == []


def test_baskasinin_sohbeti_yokmus_gibi_ve_ayni_istek_tekrari(istemci, kullanici_ac):
    kullanici_ac()
    kullanici_ac("ayse@ornek.com", "Ayşe")
    giris(istemci, "ali@ornek.com")
    istek_id = str(uuid.uuid4())
    _, olaylar = sor(istemci, istek_id=istek_id)
    sohbet_id = olaylar[-1]["sohbet"]["id"]
    assert sor(istemci, istek_id=istek_id)[0].status_code == 409

    istemci.post("/api/cikis")
    giris(istemci, "ayse@ornek.com")
    assert istemci.get("/api/sohbetler").json() == []
    assert istemci.get(f"/api/sohbetler/{sohbet_id}").status_code == 404
    assert sor(istemci, sohbet_id=sohbet_id)[0].status_code == 404


def test_yanlis_bildirimi_ve_gecmis_silme(istemci, kullanici_ac):
    kullanici_ac()
    giris(istemci, "ali@ornek.com")
    _, olaylar = sor(istemci)
    mesaj_id = olaylar[-1]["tur"]["cevap"]["mesajId"]
    sohbet_id = olaylar[-1]["sohbet"]["id"]
    govde = {"mesajId": mesaj_id, "sebep": "Bilgi yanlış", "aciklama": "  tarih hatalı "}
    assert istemci.post("/api/yanlis", json={**govde, "sebep": "Rakam yanlış"}).status_code == 400
    assert istemci.post("/api/yanlis", json=govde).status_code == 204
    assert istemci.post("/api/yanlis", json=govde).status_code == 409
    assert istemci.get(f"/api/sohbetler/{sohbet_id}").json()[0]["cevap"]["bildirildi"] is True

    assert istemci.delete("/api/sohbetler").status_code == 204
    assert istemci.get("/api/sohbetler").json() == []


def test_bos_ve_gecersiz_soru_422(istemci, kullanici_ac):
    kullanici_ac()
    giris(istemci, "ali@ornek.com")
    for govde in ({"soru": "   ", "istekId": str(uuid.uuid4())}, {"soru": "x", "istekId": "uuid-degil"}):
        yanit = istemci.post("/api/sor/akis", json=govde)
        assert yanit.status_code == 422 and yanit.json() == {"mesaj": "İstek eksik ya da hatalı."}
