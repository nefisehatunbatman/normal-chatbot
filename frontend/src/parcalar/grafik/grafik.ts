import type { Tablo } from '../../api/tipler'

// Grafiklerin saf hesapları: tablodan seri çıkarma, pay, eksen. Ekrandan bağımsız; testleri grafik.test.ts.

export interface Seri {
  ad: string
  degerler: (number | null)[]
}

/** Kolon adı verilirse o, verilmezse son sayı sütunu. Bulunamazsa -1. */
/** Grafikte çizilen değer kolonunun ölçü türü (tablodaki biçimle aynı yazılsın). */
export const degerBicimi = (tablo: Tablo, ad?: string) => tablo.kolonlar[degerKolonu(tablo, ad)]?.bicim

export function degerKolonu(tablo: Tablo, ad?: string) {
  if (ad) return tablo.kolonlar.findIndex((k) => k.ad === ad && k.tur === 'sayi')
  return tablo.kolonlar.map((k) => k.tur).lastIndexOf('sayi')
}

const sayiMi = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

/** Zaman tablosu: ilk sütun dönem, ondan sonraki her sayı sütunu bir seri. Boş hücre boşluk olarak kalır. */
export function zamanSerileri(tablo: Tablo): { donemler: string[]; seriler: Seri[] } {
  const donemler = tablo.satirlar.map((s) => String(s[0] ?? ''))
  const seriler = tablo.kolonlar
    .map((k, i) => ({ k, i }))
    .filter(({ k, i }) => i > 0 && k.tur === 'sayi')
    .map(({ k, i }) => ({ ad: k.ad, degerler: tablo.satirlar.map((s) => (sayiMi(s[i]) ? s[i] : null)) }))
  return { donemler, seriler }
}

/** Tek seri ve en fazla 12 dönem sütunla, değilse çizgiyle okunur. */
export function zamanBicimi(tablo: Tablo): 'sutun' | 'cizgi' {
  const { donemler, seriler } = zamanSerileri(tablo)
  return seriler.length === 1 && donemler.length <= 12 ? 'sutun' : 'cizgi'
}

export interface Nokta {
  ad: string
  v: number
}

/** Dağılım: ad ve değer, büyükten küçüğe. Değeri olmayan satır atlanır. */
export function siraliNoktalar(tablo: Tablo, kolon?: string): Nokta[] {
  const i = degerKolonu(tablo, kolon)
  if (i < 1) return []
  return tablo.satirlar
    .filter((s) => sayiMi(s[i]))
    .map((s) => ({ ad: String(s[0] ?? ''), v: s[i] as number }))
    .toSorted((a, b) => b.v - a.v)
}

export interface Parca extends Nokta {
  /** Bütün içindeki yüzde */
  pay: number
  diger?: boolean
}

export const EN_COK_PARCA = 5

/**
 * Pay: ilk parçalar ve kalanı "Diğer". En fazla 5 adlı parça; fazlası Diğer'e katılır.
 * Toplam parçaların toplamından küçükse (hatalı veri) parçaların toplamı esas alınır, pay uydurulmaz.
 */
export function payParcalari(tablo: Tablo, toplam: number, kolon?: string): Parca[] {
  const noktalar = siraliNoktalar(tablo, kolon).filter((n) => n.v > 0)
  const adli = noktalar.slice(0, EN_COK_PARCA)
  const toplamAdli = noktalar.reduce((t, n) => t + n.v, 0)
  const butun = Math.max(toplam, toplamAdli)
  if (butun <= 0) return []
  const kalan = butun - adli.reduce((t, n) => t + n.v, 0)
  const parcalar: Parca[] = adli.map((n) => ({ ...n, pay: (n.v / butun) * 100 }))
  if (kalan / butun >= 0.0005) parcalar.push({ ad: 'Diğer', v: kalan, pay: (kalan / butun) * 100, diger: true })
  return parcalar
}

/** Eksen için temiz üst sınır ve adımlar: 0, 250 B, 500 B… Negatif değer yoksa 0'dan başlar. */
export function eksen(enBuyuk: number, adimSayisi = 4) {
  if (!(enBuyuk > 0)) return { ust: 1, adimlar: [0, 1] }
  const kaba = enBuyuk / adimSayisi
  const kuvvet = 10 ** Math.floor(Math.log10(kaba))
  const adim = ([1, 2, 2.5, 5, 10].find((c) => c * kuvvet >= kaba) ?? 10) * kuvvet
  const ust = Math.ceil(enBuyuk / adim) * adim
  return { ust, adimlar: Array.from({ length: Math.round(ust / adim) + 1 }, (_, i) => i * adim) }
}

/** Kısa sayı: 1,2 Mn; 350 B (Türkçe) ya da 1.2M; 350K. */
export const kisaSayi = (tr: boolean) =>
  new Intl.NumberFormat(tr ? 'tr-TR' : 'en-US', { notation: 'compact', maximumFractionDigits: 1 })

export const yuzdeYaz = (p: number, tr = true) =>
  `%${p.toLocaleString(tr ? 'tr-TR' : 'en-US', { maximumFractionDigits: p < 10 ? 1 : 0 })}`

/** Eksen yazısı: "Ocak 2026" → "Oca 26", uzun ad → ilk 3 harf. Kısa olanlar olduğu gibi. */
export function donemKisalt(ad: string, kisalt: boolean) {
  const m = /^(\S+) (\d{4})$/.exec(ad)
  if (m) return `${m[1].slice(0, 3)} ${m[2].slice(2)}`
  return kisalt ? ad.slice(0, 3) : ad
}
