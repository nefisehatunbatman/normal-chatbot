import { ornekVeri, type Satir } from './ornekVeri'
import { benimAlanlarim } from './sahteYonetim'
import type { Cevap, Deger, Tablo } from './tipler'

// Örnek (sahte) cevapların ortak parçaları: dönem çözümü, tablo kurucu, toplama araçları.

export type Taslak = Omit<Cevap, 'mesajId'>
export const AY = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
]
export const yuvarla = (n: number) => Math.round(n * 100) / 100
export const topla = (l: Satir[], c: string) => yuvarla(l.reduce((t, s) => t + Number(s[c] ?? 0), 0))
export const sayiYaz = (n: number) => n.toLocaleString('tr-TR', { maximumFractionDigits: 2 })

export function grupla(l: Satir[], c: string) {
  const g = new Map<string, Satir[]>()
  for (const s of l) {
    const k = String(s[c])
    g.set(k, [...(g.get(k) ?? []), s])
  }
  return [...g.entries()]
}

export type Baglam = Awaited<ReturnType<typeof baglamKur>>

/** Soruyu küçük harfe çevirir, dönemi (bu ay, bu yıl, geçen ay) çözer, yetki ve tablo araçlarını hazırlar. */
export async function baglamKur(soru: string) {
  const t = soru.toLocaleLowerCase('tr')
  const { sonTarih, veri } = await ornekVeri()
  const alanlar = benimAlanlarim()
  const yetkisiz = (a: string): Taslak => ({
    durum: 'yetki_yok',
    metin: `${a} alanı için yetkiniz yok. ${alanlar.length ? alanlar.join(', ') + ' hakkında soru sorabilirsiniz; ek' : 'Ek'} yetki için sistem yöneticinize başvurun.`,
  })
  const not = `Deneme verisi. Verinin son tarihi ${sonTarih.split('-').toReversed().join('.')}.`
  const tablo = (baslik: string, aciklama: string, kolonlar: string[], satirlar: Deger[][], ek = ''): Tablo => ({
    baslik,
    aciklama,
    satirlar,
    not: not + ek,
    kolonlar: kolonlar.map((ad, i) => ({
      ad,
      tur: satirlar.some((s) => typeof s[i] === 'number')
        ? 'sayi'
        : satirlar.some((s) => /^\d{4}-\d\d-\d\d$/.test(String(s[i])))
          ? 'tarih'
          : 'metin',
    })),
  })
  // "Nasıl hesaplandı?" maddeleri; gerçek sistemde çalışan sorgudan üretilir. Örnek sürümde sorgu gösterilmez.
  const hesap = (ne: string, donem: string, kaynak: string, dikkat?: string): NonNullable<Taslak['hesap']> => ({
    maddeler: [
      ['Ne hesaplandı', ne],
      ['Dönem', donem],
      ['Veri', kaynak],
      ['Son tarih', sonTarih.split('-').toReversed().join('.')],
      ...(dikkat ? [['Dikkat', dikkat] as [string, string]] : []),
    ],
  })
  const [yil, ay] = sonTarih.split('-').map(Number)
  const gecen = new Date(Date.UTC(yil, ay - 2, 1))
  const buAy = /bu ay/.test(t)
  const buYil = /bu yıl/.test(t)
  const on = buYil ? String(yil) : buAy ? sonTarih.slice(0, 7) : gecen.toISOString().slice(0, 7)
  const donemAdi = buYil ? `${yil} yılı` : `${AY[Number(on.slice(5)) - 1]} ${on.slice(0, 4)}`
  const donem = (k: string) => veri[k].filter((s) => String(s.tarih).startsWith(on))
  return { t, sonTarih, veri, alanlar, yetkisiz, tablo, hesap, yil, ay, gecen, buAy, buYil, donemAdi, donem }
}
