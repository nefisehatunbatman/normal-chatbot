"""Ollama ile konuşma ve NDJSON akışı (eski app.py'deki akış mantığı buraya taşındı).

- Sistem talimatı ve istek gövdesi eski app.py ile aynı (think kapalı, options yok).
- model_akisi yalnızca metin parçaları verir; Ollama hatası, bozuk satır, boş ya da yarım akış
  ModelHatasi olur. İç ayrıntı (hata metni, adres) dışarı verilmez.
- AkisYaniti: istemci koparsa (Durdur, sekme kapandı) bir sonraki token beklenirken de fark eder,
  akışı ve Ollama bağlantısını kapatır.
"""

import json
from collections.abc import AsyncIterator

import anyio
import httpx
from fastapi.responses import StreamingResponse
from starlette.types import Receive, Scope, Send

SISTEM_TALIMATI = (
    "Yardımsever bir yapay zekâ asistanısın. "
    "Varsayılan olarak kısa, net ve doğrudan yanıt ver. "
    "Basit soruları 1-3 cümleyle yanıtla. "
    "Gereksiz giriş, tekrar, özet, sonuç ve takip sorularından kaçın. "
    "Kullanıcı ayrıntı istediğinde gerektiği kadar kapsamlı yanıt ver. "
    "Doğal ve profesyonel Türkçe kullan, yazım ve noktalama kurallarına uy. "
    "Kullanıcı başka bir dil isterse o dili kullan. Emoji kullanma. "
    "Gerektiğinde başlıklar, listeler, tablolar ve kod blokları için Markdown kullan."
)
ZAMAN_ASIMI = 300.0
GECMIS_SINIRI = 29  # modele giden en fazla mesaj (eski arayüzdeki sınırla aynı)


class ModelHatasi(Exception):
    """Model yanıtı tamamlanamadı; mesaj kullanıcıya gösterilebilir."""


def istek_govdesi(model: str, mesajlar: list[dict[str, str]]) -> dict:
    return {
        "model": model,
        "messages": [{"role": "system", "content": SISTEM_TALIMATI}, *mesajlar[-GECMIS_SINIRI:]],
        "stream": True,
        "think": False,
    }


async def model_akisi(url: str, model: str, mesajlar: list[dict[str, str]]) -> AsyncIterator[str]:
    """Boş olmayan metin parçaları. Tamamlanmazsa ModelHatasi."""
    ilk = False
    try:
        async with httpx.AsyncClient(timeout=ZAMAN_ASIMI) as istemci:
            async with istemci.stream("POST", url, json=istek_govdesi(model, mesajlar)) as yanit:
                yanit.raise_for_status()
                async for satir in yanit.aiter_lines():
                    if not satir:
                        continue
                    oge = json.loads(satir)
                    if not isinstance(oge, dict) or oge.get("error"):
                        raise ValueError("Ollama hata satırı")
                    mesaj = oge.get("message", {})
                    metin = mesaj.get("content", "") if isinstance(mesaj, dict) else None
                    if not isinstance(metin, str):
                        raise ValueError("Geçersiz içerik")
                    if metin:
                        ilk = True
                        yield metin
                    if oge.get("done") is True:
                        if not ilk:
                            raise ValueError("Boş akış")
                        return
        raise ValueError("Akış tamamlanmadan bitti")
    except httpx.TimeoutException:
        raise ModelHatasi("Model zaman aşımına uğradı.") from None
    except (httpx.HTTPError, ValueError):
        raise ModelHatasi("Model yanıtı tamamlanamadı.") from None


def olay(_tip: str, /, **alanlar) -> str:
    return json.dumps({"type": _tip, **alanlar}, ensure_ascii=False, default=str) + "\n"


class AkisYaniti(StreamingResponse):
    def __init__(self, icerik: AsyncIterator[str], bitince=None):
        super().__init__(
            icerik,
            media_type="application/x-ndjson",
            headers={"Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no"},
        )
        # Akış hiç başlamadan kopsa da çalışır (başlamamış üretecin finally'si çalışmaz).
        self.bitince = bitince

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        # Bir sonraki token beklenirken de istemci kopmasını dinle.
        async with anyio.create_task_group() as grup:

            async def kopmayi_izle():
                await self.listen_for_disconnect(receive)
                grup.cancel_scope.cancel()

            grup.start_soon(kopmayi_izle)
            try:
                await self.stream_response(send)
            except OSError:
                pass  # sunucu kopmayı send üzerinden de bildirebilir
            finally:
                grup.cancel_scope.cancel()
                with anyio.CancelScope(shield=True):
                    await self.body_iterator.aclose()
                if self.bitince is not None:
                    self.bitince()
