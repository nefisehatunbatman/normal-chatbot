import type { Cevap } from '../../api/tipler'

/**
 * Cevap durumunun ekrandaki kısa etiketi (sozlesme/README.md: yedi durum). tamam ve netlestir etiketsiz.
 * "Veri yok" sıfır değildir: dönem verinin dışındadır; tablo gelmez, etiket bunu açıkça söyler.
 */
export const DURUM_ETIKETI: Partial<Record<Cevap['durum'], string>> = {
  veri_yok: 'Veri yok',
  bulunamadi: 'Bulunamadı',
  yetki_yok: 'Yetki yok',
  cevaplanamaz: 'Cevaplanamadı',
  hata: 'Hata',
}

/** Kırmızı (uyarı) yazılan durumlar. veri_yok bilgi verir, hata değildir. */
const UYARI_DURUMLARI: Cevap['durum'][] = ['yetki_yok', 'cevaplanamaz', 'bulunamadi', 'hata']
export const uyariDurumu = (d: Cevap['durum']) => UYARI_DURUMLARI.includes(d)
