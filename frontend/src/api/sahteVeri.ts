import { csvYap } from './csv'
import { ornekVeri } from './ornekVeri'
import { benimAlanlarim } from './sahteYonetim'
import type { Tablo } from './tipler'
import type { Indirme, KayitliRapor, VeriApi, VeriIstegi } from './veriTipleri'

const yetkili = async () => (await ornekVeri()).kaynaklar.filter((k) => benimAlanlarim().includes(k.alan))

function aralik(i: VeriIstegi, SON: string): [string, string] | null {
  if (!i.donem) return null
  if (i.donem.tur === 'aralik') return [i.donem.baslangic, i.donem.bitis]
  const { sayi, birim } = i.donem
  const d = new Date(SON + 'T00:00:00Z')
  if (birim === 'gun') d.setUTCDate(d.getUTCDate() - sayi)
  else if (birim === 'hafta') d.setUTCDate(d.getUTCDate() - sayi * 7)
  else {
    const gun = d.getUTCDate()
    d.setUTCDate(1)
    d.setUTCMonth(d.getUTCMonth() - sayi * (birim === 'yil' ? 12 : 1))
    d.setUTCDate(Math.min(gun, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()))
  }
  d.setUTCDate(d.getUTCDate() + 1)
  return [d.toISOString().slice(0, 10), SON]
}

const kucult = (v: unknown) => String(v ?? '').toLocaleLowerCase('tr')
async function sorgula(i: VeriIstegi) {
  const { veri } = await ornekVeri()
  const k = (await yetkili()).find((x) => x.id === i.kaynakId)
  if (!k) throw new Error('Bu veri kaynağına yetkiniz yok.')
  const a = aralik(i, k.sonTarih)
  const satirlar = veri[k.id].filter((s) => {
    if (a && (String(s.tarih) < a[0] || String(s.tarih) > a[1])) return false
    return i.filtreler.every((f) => {
      const v = s[f.alan]
      const q = kucult(f.deger.trim())
      const sayi = Number(f.deger)
      const metinler = ['musteri', 'tedarikci', 'cariAd'].includes(f.alan) ? [kucult(v), kucult(s.cari)] : [kucult(v)]
      switch (f.kosul) {
        case 'icerir':
          return metinler.some((m) => m.includes(q))
        case 'baslar':
          return metinler.some((m) => m.startsWith(q))
        case 'esit_degil':
          return !metinler.includes(q)
        case 'buyuk':
          return Number(v) > sayi
        case 'kucuk':
          return Number(v) < sayi
        case 'arasinda':
          return Number(v) >= sayi && Number(v) <= Number(f.deger2)
        case 'esittir':
          return typeof v === 'number' ? v === sayi : metinler.includes(q)
      }
    })
  })
  const sutunlar = k.sutunlar.filter((s) => i.sutunlar.includes(s.id))
  const tablo: Tablo = {
    baslik: k.ad,
    aciklama: k.aciklama,
    not: 'Deneme verisi.',
    kolonlar: sutunlar.map((s) => ({
      ad: s.ad,
      tur: ['tarih', 'sonHareket', 'termin', 'bitis'].includes(s.id)
        ? 'tarih'
        : ['miktar', 'tutar', 'borc', 'alacak', 'bakiye'].includes(s.id)
          ? 'sayi'
          : 'metin',
    })),
    satirlar: satirlar.map((s) => sutunlar.map((c) => s[c.id])),
  }
  return { k, tablo }
}

const bekle = (ms: number) => new Promise((r) => setTimeout(r, ms))
let no = 0
let raporListesi: KayitliRapor[] = [
  {
    id: 'r0',
    ad: 'Son 3 ay mobilya satışları',
    kaynakAdi: 'Satış · Satış satırları',
    istek: {
      kaynakId: 'satis',
      donem: { tur: 'son', sayi: 3, birim: 'ay' },
      filtreler: [{ alan: 'tur', kosul: 'esittir', deger: 'Mobilya' }],
      sutunlar: ['tarih', 'musteri', 'urun', 'miktar', 'tutar'],
      bicim: 'csv',
    },
  },
]
let indirmeListesi: Indirme[] = [
  { id: 'i0', tarih: '2026-11-23T09:20:00Z', kaynakAdi: 'Stok · Eldeki stok', bicim: 'csv', satir: 6 },
]

export const sahteVeriApi: VeriApi = {
  kaynaklar: yetkili,
  onizle: async (i) => {
    await bekle(600)
    const { tablo } = await sorgula(i)
    return { toplam: tablo.satirlar.length, tablo: { ...tablo, satirlar: tablo.satirlar.slice(0, 5) } }
  },
  veriIndir: async (i) => {
    if (i.bicim !== 'csv') throw new Error('Örnek sürümde yalnız CSV iner. Bu format sunucu bağlanınca açılacak.')
    const { k, tablo } = await sorgula(i)
    indirmeListesi = [
      {
        id: 'i' + ++no,
        tarih: new Date().toISOString(),
        kaynakAdi: `${k.alan} · ${k.ad}`,
        bicim: i.bicim,
        satir: tablo.satirlar.length,
      },
      ...indirmeListesi,
    ]
    return csvYap(tablo)
  },
  raporlar: async () => raporListesi,
  raporKaydet: async (ad, istek) => {
    const k = (await yetkili()).find((x) => x.id === istek.kaynakId)!
    const r = { id: 'r' + ++no, ad, istek, kaynakAdi: `${k.alan} · ${k.ad}` }
    raporListesi = [r, ...raporListesi]
    return r
  },
  raporSil: async (id) => {
    raporListesi = raporListesi.filter((r) => r.id !== id)
  },
  indirmeler: async () => indirmeListesi,
}
