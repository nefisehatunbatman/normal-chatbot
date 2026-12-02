import json
import unittest
from unittest.mock import patch

import anyio
import httpx

import app

DELTA = '{"message":{"content":"Türkçe yanıt"},"done":false}\n'.encode()
DONE = b'{"done":true}\n'
REQUEST = {"messages": [{"role": "user", "content": "Yanıt ver."}]}


class OllamaBody(httpx.AsyncByteStream):
    def __init__(self, tail=DONE, *, wait=False):
        self.tail = tail
        self.wait = wait
        self.closed = False

    async def __aiter__(self):
        # UTF-8 karakteri iki ayrı ağ parçasına böl.
        split = DELTA.index(b"\xc3") + 1
        yield DELTA[:split]
        yield DELTA[split:]
        if self.wait:
            await anyio.sleep_forever()
        yield self.tail

    async def aclose(self):
        self.closed = True


class ChatStreamTest(unittest.IsolatedAsyncioTestCase):
    def setup_ollama(self, handler):
        original = httpx.AsyncClient
        factory = patch.object(
            app.httpx,
            "AsyncClient",
            side_effect=lambda **kwargs: original(
                transport=httpx.MockTransport(handler), **kwargs
            ),
        )
        factory.start()
        self.addCleanup(factory.stop)

    async def test_stream_and_legacy_contract(self):
        body = OllamaBody()

        def handler(request):
            payload = json.loads(request.content)
            self.assertEqual(str(request.url), app.OLLAMA_URL)
            self.assertEqual(payload["model"], app.MODEL)
            self.assertFalse(payload["think"])
            self.assertEqual(payload["messages"][1:], REQUEST["messages"])
            prompt = payload["messages"][0]["content"]
            for instruction in ("1-3 cümle", "profesyonel Türkçe", "Emoji kullanma"):
                self.assertIn(instruction, prompt)
            self.assertNotIn("options", payload)
            if payload["stream"]:
                return httpx.Response(200, stream=body)
            return httpx.Response(200, json={"message": {"content": "Eski yanıt"}})

        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app.app), base_url="http://test"
        ) as client:
            self.setup_ollama(handler)
            with self.assertLogs("chatbot", level="INFO") as logs:
                response = await client.post("/api/chat/stream", json=REQUEST)
            self.assertEqual(response.status_code, 200)
            self.assertTrue(response.headers["content-type"].startswith("application/x-ndjson"))
            self.assertEqual(response.headers["x-accel-buffering"], "no")
            self.assertEqual(
                [json.loads(line) for line in response.text.splitlines()],
                [{"type": "delta", "text": "Türkçe yanıt"}, {"type": "done"}],
            )
            self.assertTrue(body.closed)
            self.assertRegex(logs.output[-1], r"ilk_token_s=\d+\.\d+ toplam_s=\d+\.\d+")
            legacy = (await client.post("/api/chat", json=REQUEST)).json()
            self.assertEqual(set(legacy), {"answer", "model", "duration"})
            self.assertEqual(legacy["answer"], "Eski yanıt")

    async def test_upstream_errors_never_send_done(self):
        for tail in (b"", b"{invalid}\n", b'{"error":"internal detail"}\n', None):
            with self.subTest(tail=tail):
                body = OllamaBody(tail)

                def handler(_request):
                    if tail is None:
                        raise httpx.ReadTimeout("timed out")
                    return httpx.Response(200, stream=body)

                original = httpx.AsyncClient
                async with original(
                    transport=httpx.ASGITransport(app=app.app), base_url="http://test"
                ) as client:
                    with patch.object(
                        app.httpx,
                        "AsyncClient",
                        side_effect=lambda **kwargs: original(
                            transport=httpx.MockTransport(handler), **kwargs
                        ),
                    ):
                        response = await client.post("/api/chat/stream", json=REQUEST)
                events = [json.loads(line) for line in response.text.splitlines()]
                expected = ["error"] if tail is None else ["delta", "error"]
                self.assertEqual([event["type"] for event in events], expected)
                self.assertNotIn("internal detail", response.text)
                if tail is not None:
                    self.assertTrue(body.closed)

    async def test_client_disconnect_closes_ollama_while_waiting_for_next_token(self):
        body = OllamaBody(wait=True)
        self.setup_ollama(lambda _request: httpx.Response(200, stream=body))
        received = anyio.Event()
        response = await app.chat_stream(app.ChatRequest.model_validate(REQUEST))

        async def receive():
            await received.wait()
            return {"type": "http.disconnect"}

        async def send(event):
            if event["type"] == "http.response.body":
                self.assertEqual(json.loads(event["body"]), {
                    "type": "delta", "text": "Türkçe yanıt",
                })
                received.set()

        with anyio.fail_after(2):
            await response({"type": "http", "asgi": {"spec_version": "2.4"}}, receive, send)
        self.assertTrue(received.is_set())
        self.assertTrue(body.closed)
