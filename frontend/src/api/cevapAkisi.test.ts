import { afterEach, describe, expect, it, vi } from 'vitest'
import { Durduruldu } from '../hata'
import { api } from './index'

const kodlayici = new TextEncoder()
const delta = (text: string) => JSON.stringify({ type: 'delta', text }) + '\n'
const sohbet = { id: 's1', baslik: 'Yeni?', tarih: '2026-01-01T00:00:00Z' }
const tur = (metin: string) => ({ id: 'm1', soru: 'Yeni?', cevap: { mesajId: 'm1', durum: 'tamam', metin } })
const bitti = (metin: string) => JSON.stringify({ type: 'done', sohbet, tur: tur(metin) }) + '\n'

function akisiKur(durum = 200, govde?: string) {
  let denetleyici!: ReadableStreamDefaultController<Uint8Array>
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      denetleyici = controller
    },
  })
  const getir = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(async (_url, init) => {
    init.signal?.addEventListener('abort', () => denetleyici.error(init.signal?.reason), { once: true })
    return new Response(govde ?? body, { status: durum })
  })
  vi.stubGlobal('fetch', getir)
  return { denetleyici, getir }
}

afterEach(() => vi.unstubAllGlobals())

describe('cevap akışı', () => {
  it('parçalı JSON ve UTF-8 çözer; sunucunun kaydettiği turu döndürür', async () => {
    const { denetleyici, getir } = akisiKur()
    const parca = vi.fn<(metin: string) => void>()
    const sonuc = api.sor('s1', 'Yeni?', 'istek-1', undefined, undefined, parca)
    const baytlar = kodlayici.encode(delta('**Türkçe**'))
    const bolum = baytlar.indexOf(0xc3) + 1
    denetleyici.enqueue(baytlar.slice(0, bolum))
    denetleyici.enqueue(baytlar.slice(bolum))
    await vi.waitFor(() => expect(parca).toHaveBeenCalledWith('**Türkçe**'))

    denetleyici.enqueue(kodlayici.encode(delta('\nİkinci satır.') + bitti('**Türkçe**\nİkinci satır.')))
    const s = await sonuc
    expect(s.sohbet.id).toBe('s1')
    expect(s.tur.cevap.metin).toBe('**Türkçe**\nİkinci satır.')
    const [url, init] = getir.mock.calls[0]
    expect(url).toBe('/api/sor/akis')
    expect(init.credentials).toBe('same-origin')
    // Geçmiş istemciden gitmez; sunucu veritabanından okur.
    expect(JSON.parse(String(init.body))).toEqual({ sohbetId: 's1', soru: 'Yeni?', istekId: 'istek-1' })
  })

  it('oturum yoksa sunucunun mesajıyla hata verir ve oturum-bitti olayı yayar', async () => {
    akisiKur(401, JSON.stringify({ mesaj: 'Oturum yok.' }))
    const dinle = vi.fn<() => void>()
    addEventListener('oturum-bitti', dinle)
    await expect(api.sor(null, 'Soru?', 'istek')).rejects.toThrow('Oturum yok.')
    removeEventListener('oturum-bitti', dinle)
    expect(dinle).toHaveBeenCalled()
  })

  it.each(['eof', 'network', 'error', 'invalid', 'abort'])(
    '%s olursa kısmi yanıt tamamlanmış sayılmaz',
    async (durum) => {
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
    },
  )
})
