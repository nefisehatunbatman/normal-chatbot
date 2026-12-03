import { Durduruldu, OturumYok, SistemYogun } from '../hata'
import type { SohbetOzeti, Tur } from './tipler'

const KOK = import.meta.env.VITE_API_KOK ?? '/api'
const akisHatasi = (cause?: Error) => new Error('Model yanıtı tamamlanamadı.', { cause })

/**
 * POST /api/sor/akis: cevap NDJSON olarak parça parça gelir ({type:'delta'}); sunucu cevabı kaydedince
 * {type:'done', sohbet, tur} gelir. Durdurulan ya da hatalı cevap sunucuda kaydedilmez.
 */
export async function cevapAkisiniOku(
  govde: { sohbetId: string | null; soru: string; istekId: string },
  sinyal?: AbortSignal,
  parcada?: (metin: string) => void,
): Promise<{ sohbet: SohbetOzeti; tur: Tur }> {
  try {
    const response = await fetch(KOK + '/sor/akis', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(govde),
      signal: sinyal,
    })
    if (!response.ok) {
      const veri = await response.json().catch(() => null)
      const mesaj = typeof veri?.mesaj === 'string' ? veri.mesaj : null
      if (response.status === 401) {
        dispatchEvent(new Event('oturum-bitti'))
        throw new OturumYok(mesaj ?? 'Oturumunuz kapandı. Yeniden giriş yapın.')
      }
      if (response.status === 503)
        throw new SistemYogun(mesaj ?? 'Sistem şu an yoğun. Birkaç dakika sonra yeniden deneyin.')
      throw new Error(mesaj ?? 'Model bağlantı hatası.')
    }
    if (!response.body) throw akisHatasi()

    const okuyucu = response.body.getReader()
    const cozucu = new TextDecoder('utf-8', { fatal: true })
    let tampon = ''
    let metin = ''
    try {
      for (;;) {
        const { done, value } = await okuyucu.read()
        sinyal?.throwIfAborted()
        tampon += done ? cozucu.decode() : cozucu.decode(value, { stream: true })
        const satirlar = tampon.split('\n')
        tampon = satirlar.pop() ?? ''
        if (done && tampon) satirlar.push(tampon)
        for (const satir of satirlar) {
          if (!satir.trim()) continue
          const olay = JSON.parse(satir)
          if (olay?.type === 'done' && metin && olay.sohbet && olay.tur) return { sohbet: olay.sohbet, tur: olay.tur }
          if (olay?.type === 'error' && typeof olay.message === 'string') throw new Error(olay.message)
          if (olay?.type !== 'delta' || typeof olay.text !== 'string') throw akisHatasi()
          metin += olay.text
          if (olay.text) parcada?.(metin)
        }
        if (done) throw akisHatasi()
      }
    } catch (e) {
      if (e instanceof SyntaxError || e instanceof TypeError) throw akisHatasi(e)
      throw e
    } finally {
      void okuyucu.cancel().catch(() => {})
      okuyucu.releaseLock()
    }
  } catch (e) {
    if (sinyal?.aborted || (e instanceof Error && e.name === 'AbortError')) {
      throw new Durduruldu('Soru durduruldu.')
    }
    if (e instanceof TypeError) throw new Error('Model bağlantı hatası.', { cause: e })
    throw e
  }
}
