import { afterEach, describe, expect, it, vi } from 'vitest'
import { Durduruldu, OturumYok, SistemYogun } from '../hata'
import { gercekApi } from './gercek'

const yanit = (status: number, govde: unknown = {}) =>
  new Response(JSON.stringify(govde), { status, headers: { 'Content-Type': 'application/json' } })

afterEach(() => vi.unstubAllGlobals())

describe('gerçek API hata eşlemesi', () => {
  it('503 "sistem yoğun" olur, sunucunun mesajı korunur', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => yanit(503, { mesaj: 'Kuyruk dolu' })),
    )
    await expect(gercekApi.sor(null, 'soru', 'id-1')).rejects.toThrow(SistemYogun)
    await expect(gercekApi.sor(null, 'soru', 'id-1')).rejects.toThrow('Kuyruk dolu')
  })
  it('401 oturumu kapatır ve olay yayar', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => yanit(401)),
    )
    const dinle = vi.fn<() => void>()
    addEventListener('oturum-bitti', dinle)
    await expect(gercekApi.ben()).rejects.toThrow(OturumYok)
    expect(dinle).toHaveBeenCalledOnce()
    removeEventListener('oturum-bitti', dinle)
  })
  it('kullanıcı durdurunca "durduruldu" olur', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new DOMException('kesildi', 'AbortError')
      }),
    )
    await expect(gercekApi.sor(null, 'soru', 'id-2', new AbortController().signal)).rejects.toThrow(Durduruldu)
  })
  it('ağ hatasında genel ve anlaşılır mesaj verir', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('Failed to fetch')
      }),
    )
    await expect(gercekApi.sohbetler()).rejects.toThrow('Sunucuya ulaşılamadı')
  })
  it('soru isteği kimliği gövdede gider, kimlik adreste kodlanır', async () => {
    const f = vi.fn<(adres: string, secenek?: RequestInit) => Promise<Response>>(async () =>
      yanit(200, { sohbet: {}, tur: {} }),
    )
    vi.stubGlobal('fetch', f)
    await gercekApi.sor('s/1', 'soru', 'id-3')
    const [, secenek] = f.mock.calls[0]
    expect(JSON.parse(String(secenek?.body))).toEqual({ sohbetId: 's/1', soru: 'soru', istekId: 'id-3' })
    await gercekApi.sohbet('a/b')
    expect(f.mock.calls[1][0]).toBe('/api/sohbetler/a%2Fb')
  })
  it('netleştirme dönüşünde secilenler gövdede gider', async () => {
    const f = vi.fn<(adres: string, secenek?: RequestInit) => Promise<Response>>(async () =>
      yanit(200, { sohbet: {}, tur: {} }),
    )
    vi.stubGlobal('fetch', f)
    await gercekApi.sor(null, 'soru', 'id-4', undefined, { musteri: 'M-001' })
    expect(JSON.parse(String(f.mock.calls[0][1]?.body))).toEqual({
      sohbetId: null,
      soru: 'soru',
      istekId: 'id-4',
      secilenler: { musteri: 'M-001' },
    })
  })
})
