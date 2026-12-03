"""Sunucunun giriş noktası; çalıştırma komutu ve portu eskisiyle aynıdır:

    uvicorn app:app --host 127.0.0.1 --port <port>

Uygulamanın kendisi api/ klasöründedir: giriş, sohbet geçmişi (SQLite), Hesabım ve Yönetim Paneli.
İlk admin hesabı: python -m api.komutlar.kullanici admin --eposta ... --ad "..."
"""

import logging

from api.uygulama import uygulama_olustur

logging.basicConfig(level=logging.INFO)

app = uygulama_olustur()
