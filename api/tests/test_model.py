"""Ollama akışı: eski test_chat_stream.py'deki senaryolar yeni yapıda (api/model.py)."""

import json

import anyio
import httpx
import pytest

from api import model as model_modulu
from api.model import SISTEM_TALIMATI, AkisYaniti, ModelHatasi, model_akisi, olay

DELTA = '{"message":{"content":"Türkçe yanıt"},"done":false}\n'.encode()
DONE = b'{"done":true}\n'
MESAJLAR = [{"role": "user", "content": "Yanıt ver."}]
URL, MODEL = "http://127.0.0.1:11434/api/chat", "gemma-test"


class OllamaGovdesi(httpx.AsyncByteStream):
    def __init__(self, son=DONE, *, bekle=False):
        self.son, self.bekle, self.kapandi = son, bekle, False

    async def __aiter__(self):
        bol = DELTA.index(b"\xc3") + 1  # UTF-8 karakteri iki ağ parçasına bölünür
        yield DELTA[:bol]
        yield DELTA[bol:]
        if self.bekle:
            await anyio.sleep_forever()
        yield self.son

    async def aclose(self):
        self.kapandi = True


@pytest.fixture
def ollama(monkeypatch):
    def kur(isleyici):
        asil = httpx.AsyncClient
        monkeypatch.setattr(
            model_modulu.httpx,
            "AsyncClient",
            lambda **kw: asil(transport=httpx.MockTransport(isleyici), **kw),
        )

    return kur


async def _topla(mesajlar=MESAJLAR):
    return [p async for p in model_akisi(URL, MODEL, mesajlar)]


@pytest.mark.anyio
async def test_istek_govdesi_ve_parcalar(ollama):
    govde = OllamaGovdesi()

    def isleyici(istek):
        yuk = json.loads(istek.content)
        assert str(istek.url) == URL
        assert (yuk["model"], yuk["stream"], yuk["think"]) == (MODEL, True, False)
        assert yuk["messages"] == [{"role": "system", "content": SISTEM_TALIMATI}, *MESAJLAR]
        assert "options" not in yuk
        for talimat in ("1-3 cümle", "profesyonel Türkçe", "Emoji kullanma", "Markdown"):
            assert talimat in SISTEM_TALIMATI
        return httpx.Response(200, stream=govde)

    ollama(isleyici)
    assert await _topla() == ["Türkçe yanıt"]
    assert govde.kapandi


@pytest.mark.anyio
async def test_gecmis_29_mesajla_sinirli(ollama):
    def isleyici(istek):
        assert len(json.loads(istek.content)["messages"]) == 1 + 29
        return httpx.Response(200, stream=OllamaGovdesi())

    ollama(isleyici)
    await _topla([{"role": "user", "content": str(i)} for i in range(40)])


@pytest.mark.anyio
@pytest.mark.parametrize("son", [b"", b"{bozuk}\n", b'{"error":"ic ayrinti"}\n', None])
async def test_tamamlanmayan_akis_model_hatasi_ic_ayrinti_yok(ollama, son):
    govde = OllamaGovdesi(son if son is not None else DONE)

    def isleyici(_):
        if son is None:
            raise httpx.ReadTimeout("zaman aşımı")
        return httpx.Response(200, stream=govde)

    ollama(isleyici)
    gelen = []
    with pytest.raises(ModelHatasi) as hata:
        async for p in model_akisi(URL, MODEL, MESAJLAR):
            gelen.append(p)
    assert "ic ayrinti" not in str(hata.value)
    assert gelen == ([] if son is None else ["Türkçe yanıt"])
    if son is not None:
        assert govde.kapandi


@pytest.mark.anyio
async def test_istemci_koparsa_sonraki_token_beklenirken_ollama_kapanir(ollama):
    govde = OllamaGovdesi(bekle=True)
    ollama(lambda _: httpx.Response(200, stream=govde))
    bitti = []

    async def olaylar():
        async for p in model_akisi(URL, MODEL, MESAJLAR):
            yield olay("delta", text=p)

    yanit = AkisYaniti(olaylar(), bitince=lambda: bitti.append(True))
    alindi = anyio.Event()

    async def receive():
        await alindi.wait()
        return {"type": "http.disconnect"}

    async def send(e):
        if e["type"] == "http.response.body" and e.get("body"):
            assert json.loads(e["body"]) == {"type": "delta", "text": "Türkçe yanıt"}
            alindi.set()

    with anyio.fail_after(2):
        await yanit({"type": "http", "asgi": {"spec_version": "2.4"}}, receive, send)
    assert govde.kapandi and bitti == [True]


@pytest.fixture
def anyio_backend():
    return "asyncio"
