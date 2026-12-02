import type { Bicim } from '../../api/tipler'
import {
  KOSULLAR,
  type Filtre,
  type FiltreAlani,
  type Kaynak,
  type KayitliRapor,
  type VeriIstegi,
} from '../../api/veriTipleri'

// Veri indirme formunun saf kuralları: ekrandan bağımsız, birim testleri src/sayfalar/raporlar/form.test.ts içinde.

export const BICIMLER: [Bicim, string, string][] = [
  ['xlsx', 'Excel', 'Düzenlenebilir tablo'],
  ['csv', 'CSV', 'Ham veri'],
  ['pdf', 'PDF', 'Sabit doküman'],
  ['docx', 'Word', 'Düzenlenebilir belge'],
  ['png', 'PNG', 'Görsel paylaşım'],
]
export const bicimAdi = (b: Bicim) => BICIMLER.find(([k]) => k === b)?.[1] ?? b

export type SatirFiltre = Filtre & { no: number }
export interface Form {
  donemTur: 'son' | 'aralik'
  sayi: string
  birim: 'gun' | 'hafta' | 'ay' | 'yil'
  baslangic: string
  bitis: string
  filtreler: SatirFiltre[]
  sutunlar: string[]
  bicim: Bicim
}

let filtreNo = 0
export const yeniFiltre = (a: FiltreAlani): SatirFiltre => ({
  no: ++filtreNo,
  alan: a.id,
  kosul: KOSULLAR[a.tur][0][0],
  deger: '',
  deger2: '',
})

export const bosForm = (k: Kaynak, bicim: Bicim): Form => ({
  donemTur: 'son',
  sayi: '3',
  birim: 'ay',
  baslangic: '',
  bitis: k.sonTarih,
  filtreler: [],
  sutunlar: k.sutunlar.map((s) => s.id),
  bicim,
})

export const bosMu = (f: Filtre) => !f.deger.trim() && !(f.kosul === 'arasinda' && f.deger2?.trim())

export function filtreHatasi(f: Filtre, tur: FiltreAlani['tur']) {
  if (bosMu(f) || tur !== 'sayi') return ''
  const a = Number(f.deger)
  const b = Number(f.deger2)
  if (Number.isNaN(a) || (f.kosul === 'arasinda' && Number.isNaN(b))) return 'Sayı yazın.'
  if (f.kosul !== 'arasinda') return ''
  if (!f.deger.trim() || !f.deger2?.trim()) return 'İki değeri de yazın.'
  return a > b ? 'İlk değer ikinciden büyük olamaz.' : ''
}

const alanTuru = (k: Kaynak, id: string) => k.filtreAlanlari.find((a) => a.id === id)?.tur ?? 'metin'

export function formHatasi(f: Form, k: Kaynak) {
  if (k.donemli && f.donemTur === 'son') {
    const n = Number(f.sayi)
    if (!(Number.isInteger(n) && n >= 1 && n <= 999)) return 'Dönem için 1 ile 999 arasında bir sayı yazın.'
  }
  if (k.donemli && f.donemTur === 'aralik') {
    if (!f.baslangic || !f.bitis) return 'Başlangıç ve bitiş tarihini seçin.'
    if (f.baslangic > f.bitis) return 'Başlangıç tarihi bitişten sonra olamaz.'
  }
  if (f.filtreler.some((x) => filtreHatasi(x, alanTuru(k, x.alan)))) return 'Filtrelerdeki hatayı düzeltin.'
  return f.sutunlar.length ? '' : 'En az bir sütun seçin.'
}

/** Formu arka uca gidecek isteğe çevirir: boş filtreler düşer, değerler kırpılır. */
export function istekYap(f: Form, k: Kaynak): VeriIstegi {
  const donem: VeriIstegi['donem'] = !k.donemli
    ? null
    : f.donemTur === 'son'
      ? { tur: 'son', sayi: Number(f.sayi), birim: f.birim }
      : { tur: 'aralik', baslangic: f.baslangic, bitis: f.bitis }
  return {
    kaynakId: k.id,
    donem,
    filtreler: f.filtreler
      .filter((x) => !bosMu(x))
      .map(({ alan, kosul, deger, deger2 }) => ({
        alan,
        kosul,
        deger: deger.trim(),
        ...(kosul === 'arasinda' ? { deger2: (deger2 ?? '').trim() } : {}),
      })),
    sutunlar: f.sutunlar,
    bicim: f.bicim,
  }
}

/** Kayıtlı raporu forma geri açar. Kaynakta artık olmayan filtre ve sütunlar düşer. */
export function rapordanForm(r: KayitliRapor, k: Kaynak): Form {
  const { donem, filtreler, sutunlar, bicim } = r.istek
  const f: Form = {
    ...bosForm(k, bicim),
    filtreler: filtreler
      .filter((x) => k.filtreAlanlari.some((a) => a.id === x.alan))
      .map((x) => ({ deger2: '', ...x, no: ++filtreNo })),
    sutunlar: sutunlar.filter((s) => k.sutunlar.some((x) => x.id === s)),
  }
  if (donem?.tur === 'son') {
    f.sayi = String(donem.sayi)
    f.birim = donem.birim
  }
  if (donem?.tur === 'aralik') {
    f.donemTur = 'aralik'
    f.baslangic = donem.baslangic
    f.bitis = donem.bitis
  }
  return f
}
