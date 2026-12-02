import { afterEach, describe, expect, it, vi } from 'vitest'
import { Durduruldu } from '../hata'
import { api } from './index'

const anahtar = 'normal-chatbot-conversations'
const kodlayici = new TextEncoder()
const delta = (text: string) => JSON.stringify({ type: 'delta', text }) + '\n'
const bitti = '{"type":"done"}\n'

function akisiKur() {
  let denetleyici!: ReadableStreamDefaultController<Uint8Array>
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      denetleyici = controller
    },
  })
  const getir = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(async (_url, init) => {
    init.signal?.addEventListener('abort', () => denetleyici.error(init.signal?.reason), { once: true })
    return new Response(body)
  })
  vi.stubGlobal('fetch', getir)
  return { denetleyici, getir }
}

afterEach(() => {
  vi.unstubAllGlobals()
  localStorage.removeItem(anahtar)
})

describe('sohbet akışı ve geçmiş', () => {
  it('parçalı JSON ve UTF-8 çözer, geçmişi ancak done sonrasında günceller', async () => {
    const kayit = [
      { ozet: { id: 's1', baslik: 'İlk sohbet' }, turlar: [{ soru: 'Eski?', cevap: { metin: 'Eski yanıt.' } }] },
      { ozet: { id: 's2', baslik: 'Başka sohbet' }, turlar: [] },
    ]
    localStorage.setItem(anahtar, JSON.stringify(kayit))
    const { denetleyici, getir } = akisiKur()
    const parca = vi.fn<(metin: string) => void>()
    const sonuc = api.sor('s1', 'Yeni?', 'istek', undefined, undefined, parca)
    const baytlar = kodlayici.encode(delta('**Türkçe**'))
    const bolum = baytlar.indexOf(0xc3) + 1
    denetleyici.enqueue(baytlar.slice(0, bolum))
    denetleyici.enqueue(baytlar.slice(bolum))
    await vi.waitFor(() => expect(parca).toHaveBeenCalledWith('**Türkçe**'))
    expect(localStorage.getItem(anahtar)).toBe(JSON.stringify(kayit))

    denetleyici.enqueue(kodlayici.encode(delta('\nİkinci satır.') + bitti))
    const { tur } = await sonuc
    expect(tur.cevap.metin).toBe('**Türkçe**\nİkinci satır.')
    expect(await api.sohbet('s1')).toEqual([...kayit[0].turlar, tur])
    expect(await api.sohbet('s2')).toEqual([])
    const [url, init] = getir.mock.calls[0]
    expect(url).toBe('/api/chat/stream')
    expect(JSON.parse(String(init.body)).messages).toEqual([
      { role: 'user', content: 'Eski?' },
      { role: 'assistant', content: 'Eski yanıt.' },
      { role: 'user', content: 'Yeni?' },
    ])
  })

  it.each(['eof', 'network', 'error', 'invalid', 'abort'])('%s sonrası kısmi yanıt kaydedilmez', async (durum) => {
    const { denetleyici } = akisiKur()
    const durdur = new AbortController()
    const parca = vi.fn<(metin: string) => void>()
    const sonuc = api.sor(null, 'Soru?', 'istek', durdur.signal, undefined, parca)
    denetleyici.enqueue(kodlayici.encode(delta('Kısmi yanıt')))
    await vi.waitFor(() => expect(parca).toHaveBeenCalledWith('Kısmi yanıt'))
    switch (durum) {
      case 'eof':
        denetleyici.close()
        break
      case 'network':
        denetleyici.error(new TypeError('Connection closed'))
        break
      case 'error':
        denetleyici.enqueue(kodlayici.encode('{"type":"error","message":"Model hatası."}\n'))
        break
      case 'invalid':
        denetleyici.enqueue(kodlayici.encode('{hatalı}\n'))
        break
      case 'abort':
        durdur.abort()
        break
    }
    const hata = durum === 'abort' ? Durduruldu : durum === 'error' ? 'Model hatası.' : 'Model yanıtı tamamlanamadı.'
    await expect(sonuc).rejects.toThrow(hata)
    expect(localStorage.getItem(anahtar)).toBeNull()
  })
})
