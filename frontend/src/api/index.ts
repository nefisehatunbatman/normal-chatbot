import { cevapAkisiniOku } from './cevapAkisi'
import { gercekApi } from './gercek'
import type { Api } from './tipler'

export const SAHTE = false

/**
 * Bütün istekler arka uca gider (giriş, sohbet geçmişi, Hesabım, Yönetim Paneli; veriler SQLite'ta).
 * Soru, cevabın parça parça gelmesi için akış ucuyla sorulur. Sıra (kuyruk) ucu yok; Durdur isteği
 * keser, sunucu kopmayı görüp modeli durdurur ve yarım cevabı kaydetmez.
 */
export const api: Api = {
  ...gercekApi,
  sor: (sohbetId, soru, istekId, sinyal, _secilenler, parcada) =>
    cevapAkisiniOku({ sohbetId, soru, istekId }, sinyal, parcada),
  sira: async () => null,
  durdur: async () => {},
}
