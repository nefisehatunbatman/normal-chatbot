"""Sohbet uçları.

- POST /api/sor/akis: soruyu modele sorar, cevabı NDJSON olarak akıtır. Olaylar:
  {"type":"delta","text":...} parçalar, en sonda {"type":"done","sohbet":{...},"tur":{...}} (cevap
  kaydedildikten sonra) ya da {"type":"error","message":...}. Durdurulan ya da hatalı cevap kaydedilmez.
- Modelin gördüğü geçmiş arayüzden değil veritabanından gelir (kullanıcının kendi sohbeti).
- GET /api/sohbetler, GET /api/sohbetler/{id}, DELETE /api/sohbetler, POST /api/yanlis.
- Hepsi giriş ve değiştirilmiş şifre ister. Başkasının sohbeti yokmuş gibi 404.
"""

import logging
import re
import time

import anyio
from fastapi import APIRouter, Request, Response
from sqlalchemy import delete, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from api.bagimliliklar import AktifOturum, Veritabani
from api.depolama import Bildirim, Mesaj, Sohbet, denetle, simdi
from api.hatalar import ApiHatasi
from api.model import AkisYaniti, ModelHatasi, olay
from api.semalar import Cevap, SohbetOzeti, SorIstegi, Tur, YanlisIstegi

yonlendirici = APIRouter(tags=["sohbet"])
logger = logging.getLogger("chatbot")

SOHBET_YOK = "Sohbet bulunamadı."
ISTEK_TEKRAR = "Bu soru zaten gönderildi."
BASLIK_UZUNLUGU = 60
SEBEPLER = (
    "Soruyu yanlış anladı",
    "Bilgi yanlış",
    "Eksik ya da yarım cevap",
    "Görünüm bozuk (biçim, tablo, formül)",
    "Diğer",
)


def baslik(soru: str) -> str:
    tek = re.sub(r"\s+", " ", soru).strip()
    return tek if len(tek) <= BASLIK_UZUNLUGU else tek[: BASLIK_UZUNLUGU - 1].rstrip() + "…"


def _ozet(sohbet: Sohbet) -> SohbetOzeti:
    return SohbetOzeti(id=sohbet.id, baslik=sohbet.baslik, guncelleme=sohbet.guncelleme)


def _tur(mesaj: Mesaj, bildirildi: bool = False) -> Tur:
    return Tur(id=mesaj.id, soru=mesaj.soru, cevap=Cevap(mesaj_id=mesaj.id, metin=mesaj.cevap, bildirildi=bildirildi))


def _sohbet_bul(db: Session, kullanici_id: str, sohbet_id: str) -> Sohbet | None:
    sohbet = db.get(Sohbet, sohbet_id)
    return sohbet if sohbet is not None and sohbet.kullanici_id == kullanici_id else None


def _istek_kullanildi_mi(db: Session, istek_id: str) -> bool:
    return db.scalar(select(Mesaj.id).where(Mesaj.istek_id == istek_id)) is not None


def _kaydet(uretici, kullanici_id: str, sohbet_id: str | None, istek: SorIstegi, cevap: str, model: str):
    """Sohbet, mesaj ve denetim kaydı tek işlemde. Sohbet bu arada silinmişse yenisi açılır."""
    with uretici() as db:
        zaman = simdi()
        sohbet = _sohbet_bul(db, kullanici_id, sohbet_id) if sohbet_id else None
        if sohbet is None:
            sohbet = Sohbet(kullanici_id=kullanici_id, baslik=baslik(istek.soru), olusturma=zaman)
            db.add(sohbet)
        sohbet.guncelleme = zaman
        mesaj = Mesaj(sohbet=sohbet, istek_id=istek.istek_id, soru=istek.soru, cevap=cevap, model=model, olusturma=zaman)
        db.add(mesaj)
        denetle(db, kullanici_id, "soru", "Soru soruldu")  # soru metni denetime yazılmaz
        db.commit()
        return _ozet(sohbet), _tur(mesaj)


@yonlendirici.post("/sor/akis")
def sor_akis(istek: SorIstegi, http: Request, oturum: AktifOturum, db: Veritabani):
    kullanici_id = oturum.kullanici_id
    gecmis: list[dict[str, str]] = []
    if istek.sohbet_id is not None:
        sohbet = _sohbet_bul(db, kullanici_id, istek.sohbet_id)
        if sohbet is None:
            raise ApiHatasi(404, SOHBET_YOK)
        for m in sohbet.mesajlar:
            gecmis += [{"role": "user", "content": m.soru}, {"role": "assistant", "content": m.cevap}]
    if _istek_kullanildi_mi(db, istek.istek_id):
        raise ApiHatasi(409, ISTEK_TEKRAR)
    islenenler: set[str] = http.app.state.islenen_istekler
    if istek.istek_id in islenenler:  # aynı istek modele iki kez gitmesin
        raise ApiHatasi(409, ISTEK_TEKRAR)
    islenenler.add(istek.istek_id)

    durum = http.app.state
    ayarlar, uretici, akis = durum.ayarlar, durum.oturum_uretici, durum.model_akisi
    mesajlar = [*gecmis, {"role": "user", "content": istek.soru}]

    async def olaylar():
        baslangic, ilk_token, sonuc = time.monotonic(), None, "koptu"
        parcalar: list[str] = []
        try:
            async for parca in akis(ayarlar.ollama_url, ayarlar.model, mesajlar):
                if ilk_token is None:
                    ilk_token = time.monotonic() - baslangic
                parcalar.append(parca)
                yield olay("delta", text=parca)
            ozet, tur = await anyio.to_thread.run_sync(
                _kaydet, uretici, kullanici_id, istek.sohbet_id, istek, "".join(parcalar), ayarlar.model
            )
            sonuc = "tamam"
            yield olay("done", sohbet=ozet.model_dump(by_alias=True, mode="json"), tur=tur.model_dump(by_alias=True, mode="json"))
        except ModelHatasi as hata:
            sonuc = "model_hatasi"
            yield olay("error", message=str(hata))
        except IntegrityError:
            sonuc = "tekrar"
            yield olay("error", message=ISTEK_TEKRAR)
        finally:
            logger.info(
                "Model akışı: durum=%s ilk_token_s=%s toplam_s=%.3f",
                sonuc,
                f"{ilk_token:.3f}" if ilk_token is not None else "yok",
                time.monotonic() - baslangic,
            )

    return AkisYaniti(olaylar(), bitince=lambda: islenenler.discard(istek.istek_id))


@yonlendirici.get("/sohbetler", response_model=list[SohbetOzeti])
def sohbetler(oturum: AktifOturum, db: Veritabani):
    liste = db.scalars(
        select(Sohbet).where(Sohbet.kullanici_id == oturum.kullanici_id).order_by(Sohbet.guncelleme.desc())
    )
    return [_ozet(s) for s in liste]


@yonlendirici.get("/sohbetler/{sohbet_id}", response_model=list[Tur])
def sohbet(sohbet_id: str, oturum: AktifOturum, db: Veritabani):
    bulunan = _sohbet_bul(db, oturum.kullanici_id, sohbet_id)
    if bulunan is None:
        raise ApiHatasi(404, SOHBET_YOK)
    kimlikler = [m.id for m in bulunan.mesajlar]
    bildirilen = set(db.scalars(select(Bildirim.mesaj_id).where(Bildirim.mesaj_id.in_(kimlikler)))) if kimlikler else set()
    return [_tur(m, m.id in bildirilen) for m in bulunan.mesajlar]


@yonlendirici.delete("/sohbetler", status_code=204)
def sohbetleri_sil(oturum: AktifOturum, db: Veritabani) -> Response:
    """Bütün sohbetler ve mesajlar; denetim kaydı ve bildirimler (soru metniyle) kalır."""
    db.execute(delete(Sohbet).where(Sohbet.kullanici_id == oturum.kullanici_id))
    db.commit()
    return Response(status_code=204)


@yonlendirici.post("/yanlis", status_code=204)
def yanlis(istek: YanlisIstegi, oturum: AktifOturum, db: Veritabani) -> Response:
    """"Bu cevap yanlış": yalnızca kendi mesajı, bir kez. Yönetim Paneli'ne düşer."""
    mesaj = db.scalar(
        select(Mesaj).join(Sohbet).where(Mesaj.id == istek.mesaj_id, Sohbet.kullanici_id == oturum.kullanici_id)
    )
    if mesaj is None:
        raise ApiHatasi(404, "Mesaj bulunamadı.")
    if istek.sebep not in SEBEPLER:
        raise ApiHatasi(400, "Bildirim sebebi tanınmıyor.")
    if db.scalar(select(Bildirim.id).where(Bildirim.mesaj_id == mesaj.id)) is not None:
        raise ApiHatasi(409, "Bu cevap zaten bildirildi.")
    db.add(
        Bildirim(
            kullanici_id=oturum.kullanici_id,
            mesaj_id=mesaj.id,
            soru=mesaj.soru,
            sebep=istek.sebep,
            aciklama=istek.aciklama.strip() or None,
        )
    )
    denetle(db, oturum.kullanici_id, "bildirim", f"Bir cevap yanlış bildirildi: {istek.sebep}")
    db.commit()
    return Response(status_code=204)
