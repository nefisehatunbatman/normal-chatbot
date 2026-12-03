"""Uygulamanın ayarları: ortam değişkenlerinden okunur, yoksa varsayılan kullanılır.

- CHATBOT_VERITABANI: SQLite dosyası (varsayılan kayitlar/chatbot.sqlite; repoya girmez).
- CHATBOT_OTURUM_SAAT / CHATBOT_HATIRLA_GUN: oturum süreleri.
- OLLAMA_URL / OLLAMA_MODEL: model adresi ve adı (varsayılanlar eski app.py ile aynı).
"""

import os
import re
from dataclasses import dataclass
from pathlib import Path

PROJE_KOKU = Path(__file__).resolve().parent.parent
VARSAYILAN_VERITABANI = PROJE_KOKU / "kayitlar" / "chatbot.sqlite"
VARSAYILAN_OLLAMA_URL = "http://127.0.0.1:11434/api/chat"
VARSAYILAN_MODEL = "gemma4:31b-it-q4_K_M"


class AyarHatasi(ValueError):
    """Ayar geçersiz; mesajda değer geçmez."""


@dataclass(frozen=True)
class Ayarlar:
    veritabani: Path
    oturum_saat: int = 12  # "Beni hatırla" işaretsiz oturum
    hatirla_gun: int = 30  # "Beni hatırla" işaretli oturum
    ollama_url: str = VARSAYILAN_OLLAMA_URL
    model: str = VARSAYILAN_MODEL


def _sayi(ad: str, varsayilan: int, en_fazla: int) -> int:
    deger = os.environ.get(ad, "").strip()
    if not deger:
        return varsayilan
    if not re.fullmatch(r"[0-9]{1,4}", deger) or not 1 <= int(deger) <= en_fazla:
        raise AyarHatasi(f"{ad} 1 ile {en_fazla} arasında bir tam sayı olmalı.")
    return int(deger)


def _veritabani() -> Path:
    deger = os.environ.get("CHATBOT_VERITABANI", "").strip()
    if not deger:
        return VARSAYILAN_VERITABANI
    yol = Path(deger)
    if yol.suffix.lower() not in (".sqlite", ".sqlite3", ".db"):
        # .gitignore'daki kalıplarla aynı: dosya yanlışlıkla repoya girmesin.
        raise AyarHatasi("CHATBOT_VERITABANI .sqlite, .sqlite3 ya da .db uzantılı olmalı.")
    return yol if yol.is_absolute() else PROJE_KOKU / yol


def ayarlari_yukle() -> Ayarlar:
    return Ayarlar(
        veritabani=_veritabani(),
        oturum_saat=_sayi("CHATBOT_OTURUM_SAAT", 12, 24 * 7),
        hatirla_gun=_sayi("CHATBOT_HATIRLA_GUN", 30, 365),
        ollama_url=os.environ.get("OLLAMA_URL", "").strip() or VARSAYILAN_OLLAMA_URL,
        model=os.environ.get("OLLAMA_MODEL", "").strip() or VARSAYILAN_MODEL,
    )
