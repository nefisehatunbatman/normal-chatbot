import { gercekApi } from './gercek'
import type { Api, Kullanici, SohbetOzeti, Tur, Tercihler } from './tipler'
import { Durduruldu } from '../hata'
import { cevapAkisiniOku } from './cevapAkisi'
import { VARSAYILAN } from '../tercih'

export const SAHTE = false

const KEY = 'normal-chatbot-conversations'

interface Kayit {
  ozet: SohbetOzeti
  turlar: Tur[]
}

function oku(): Kayit[] {
  return JSON.parse(localStorage.getItem(KEY) || '[]')
}

function kaydet(veri: Kayit[]) {
  localStorage.setItem(KEY, JSON.stringify(veri))
}

const kullanici: Kullanici = {
  adSoyad: 'Kullanıcı',
  eposta: '',
  departman: '',
  rol: 'Kullanıcı',
  yonetici: false,
  alanlar: [],
  tumAlanlar: [],
}

export const api: Api = {
  ...gercekApi,

  ben: async () => kullanici,

  tercihler: async () => JSON.parse(localStorage.getItem('chatbot-tercihler') || JSON.stringify(VARSAYILAN)),

  tercihKaydet: async (t: Tercihler) => {
    localStorage.setItem('chatbot-tercihler', JSON.stringify(t))
  },

  sohbetler: async () => oku().map((k) => k.ozet),

  sohbet: async (id) => oku().find((k) => k.ozet.id === id)?.turlar ?? [],

  sor: async (sohbetId, soru, _istekId, sinyal, _secilenler, parcada) => {
    const eski = oku().find((k) => k.ozet.id === sohbetId)

    const messages = [
      ...(eski?.turlar ?? []).flatMap((t) => [
        {
          role: 'user',
          content: t.soru,
        },
        {
          role: 'assistant',
          content: t.cevap.metin,
        },
      ]),
      {
        role: 'user',
        content: soru,
      },
    ].slice(-29)

    const metin = await cevapAkisiniOku(messages, sinyal, parcada)
    if (sinyal?.aborted) throw new Durduruldu('Soru durduruldu.')

    const tur: Tur = {
      id: crypto.randomUUID(),
      soru,
      cevap: {
        mesajId: crypto.randomUUID(),
        durum: 'tamam',
        metin,
      },
    }

    const sohbet: SohbetOzeti = {
      id: eski?.ozet.id ?? crypto.randomUUID(),
      baslik: eski?.ozet.baslik ?? soru.slice(0, 60),
      guncelleme: new Date().toISOString(),
    }

    const kayitlar = oku()
    const guncel = kayitlar.find((k) => k.ozet.id === sohbet.id)
    const kayit: Kayit = {
      ozet: sohbet,
      turlar: [...(guncel?.turlar ?? []), tur],
    }

    kaydet([kayit, ...kayitlar.filter((k) => k.ozet.id !== sohbet.id)])

    return { sohbet, tur }
  },

  sira: async () => null,

  durdur: async () => {},

  gecmisSil: async () => {
    localStorage.removeItem(KEY)
  },
}
