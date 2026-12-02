
import json
import logging
import time
from contextlib import AsyncExitStack
from pathlib import Path
from typing import Literal

import anyio
import httpx
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse, StreamingResponse
from pydantic import BaseModel, Field
from starlette.types import Receive, Scope, Send

app = FastAPI(title="Normal Chatbot")

OLLAMA_URL = "http://127.0.0.1:11434/api/chat"
MODEL = "gemma4:31b-it-q4_K_M"

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("chatbot")


class Message(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(max_length=12000)


class ChatRequest(BaseModel):
    messages: list[Message] = Field(
        min_length=1, max_length=30
    )


@app.get("/")
async def home():
    return FileResponse(
        Path(__file__).parent / "index.html"
    )


def model_payload(request: ChatRequest, *, stream: bool):
    return {
        "model": MODEL,
        "messages": [
            {
                "role": "system",
                "content": (
                    "Yardımsever bir yapay zekâ asistanısın. "
                    "Varsayılan olarak kısa, net ve doğrudan yanıt ver. "
                    "Basit soruları 1-3 cümleyle yanıtla. "
                    "Gereksiz giriş, tekrar, özet, sonuç ve takip sorularından kaçın. "
                    "Kullanıcı ayrıntı istediğinde gerektiği kadar kapsamlı yanıt ver. "
                    "Doğal ve profesyonel Türkçe kullan, yazım ve noktalama kurallarına uy. "
                    "Kullanıcı başka bir dil isterse o dili kullan. Emoji kullanma. "
                    "Gerektiğinde başlıklar, listeler, tablolar ve kod blokları için Markdown kullan."
                ),
            },
            *[message.model_dump() for message in request.messages],
        ],
        "stream": stream,
        "think": False,
    }


@app.post("/api/chat")
async def chat(request: ChatRequest):
    start = time.monotonic()
    payload = model_payload(request, stream=False)

    logger.info("Yeni istek alındı. Model: %s", MODEL)

    try:
        async with httpx.AsyncClient(timeout=300.0) as client:
            response = await client.post(
                OLLAMA_URL, json=payload
            )
            response.raise_for_status()

        result = response.json()
        elapsed = round(time.monotonic() - start, 2)

        logger.info("Cevap üretildi: %s saniye", elapsed)

        return {
            "answer": result["message"]["content"],
            "duration": elapsed,
            "model": MODEL
        }

    except httpx.TimeoutException:
        logger.error("Model zaman aşımına uğradı")
        raise HTTPException(504, "Model cevap veremedi.")

    except httpx.HTTPError as error:
        logger.error("Ollama bağlantı hatası: %s", error)
        raise HTTPException(502, "Model bağlantı hatası.")


class ChatStreamingResponse(StreamingResponse):
    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        # Bir sonraki token beklenirken de istemci kopmasını dinle.
        async with anyio.create_task_group() as group:
            async def watch_disconnect():
                await self.listen_for_disconnect(receive)
                group.cancel_scope.cancel()

            group.start_soon(watch_disconnect)
            try:
                await self.stream_response(send)
            except OSError:
                pass  # ASGI sunucusu kopmayı send üzerinden de bildirebilir.
            finally:
                group.cancel_scope.cancel()
                with anyio.CancelScope(shield=True):
                    await self.body_iterator.aclose()


def stream_event(kind: str, **fields) -> str:
    return json.dumps({"type": kind, **fields}, ensure_ascii=False) + "\n"


async def chat_events(request: ChatRequest, start: float):
    first_token = None
    status = "disconnected"
    stack = AsyncExitStack()
    try:
        client = await stack.enter_async_context(httpx.AsyncClient(timeout=300.0))
        response = await stack.enter_async_context(
            client.stream("POST", OLLAMA_URL, json=model_payload(request, stream=True))
        )
        response.raise_for_status()
        async for line in response.aiter_lines():
            if not line:
                continue
            item = json.loads(line)
            if not isinstance(item, dict) or item.get("error"):
                raise ValueError("Ollama stream error")
            message = item.get("message", {})
            content = message.get("content", "") if isinstance(message, dict) else None
            if not isinstance(content, str):
                raise ValueError("Invalid Ollama stream content")
            if content:
                if first_token is None:
                    first_token = time.monotonic() - start
                yield stream_event("delta", text=content)
            if item.get("done") is True:
                if first_token is None:
                    raise ValueError("Empty Ollama stream")
                status = "completed"
                yield stream_event("done")
                return
        raise ValueError("Ollama stream ended before completion")
    except httpx.TimeoutException:
        status = "timeout"
        yield stream_event("error", message="Model zaman aşımına uğradı.")
    except (httpx.HTTPError, ValueError) as error:
        status = "error"
        logger.warning("Ollama akış hatası: %s", type(error).__name__)
        yield stream_event("error", message="Model yanıtı tamamlanamadı.")
    finally:
        with anyio.CancelScope(shield=True):
            await stack.aclose()
        logger.info(
            "Model akışı: durum=%s ilk_token_s=%s toplam_s=%.3f",
            status,
            f"{first_token:.3f}" if first_token is not None else "yok",
            time.monotonic() - start,
        )


@app.post("/api/chat/stream")
async def chat_stream(request: ChatRequest):
    return ChatStreamingResponse(
        chat_events(request, time.monotonic()),
        media_type="application/x-ndjson",
        headers={"Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no"},
    )
