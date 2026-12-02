import { Durduruldu } from '../hata'

const akisHatasi = (cause?: Error) => new Error('Model yanıtı tamamlanamadı.', { cause })

export async function cevapAkisiniOku(
  messages: { role: string; content: string }[],
  sinyal?: AbortSignal,
  parcada?: (metin: string) => void,
): Promise<string> {
  try {
    const response = await fetch('/api/chat/stream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages }),
      signal: sinyal,
    })
    if (!response.ok) {
      const veri = await response.json().catch(() => null)
      throw new Error(typeof veri?.detail === 'string' ? veri.detail : 'Model bağlantı hatası.')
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
          if (olay?.type === 'done' && metin) return metin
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
