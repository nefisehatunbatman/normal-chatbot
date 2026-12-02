import { api } from '../../api'
import type { Bicim, Cevap } from '../../api/tipler'
import { dosyaIndir } from '../../dosya'
import { onayHazirla } from '../../hareket'
import { hataMetni } from '../../hata'

/** Cevabın tablosunu seçilen biçimde indirir; sonucu kullanıcıya bildirir. */
export async function cevapIndir(c: Cevap, bicim: Bicim, bildir: (m: string) => void) {
  const onay = onayHazirla()
  try {
    dosyaIndir(await api.indir(c.mesajId, bicim), `${c.tablo?.baslik ?? 'rapor'}.${bicim}`)
    onay()
    bildir('Dosya indirildi.')
  } catch (e) {
    bildir(hataMetni(e))
  }
}
