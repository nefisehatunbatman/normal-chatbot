import { describe, expect, it } from 'vitest'
import type { Tablo } from '../../api/tipler'
import { eksen, payParcalari, siraliNoktalar, zamanBicimi, zamanSerileri } from './grafik'

const tablo = (kolonlar: [string, 'metin' | 'sayi'][], satirlar: Tablo['satirlar']): Tablo => ({
  baslik: 'T',
  aciklama: '',
  not: '',
  kolonlar: kolonlar.map(([ad, tur]) => ({ ad, tur })),
  satirlar,
})

const satir = (n: number) => Array.from({ length: n }, (_, i) => [`D${i}`, i])

describe('zaman serileri', () => {
  it('her sayı sütunu bir seri, boş hücre boşluk kalır', () => {
    const t = tablo(
      [
        ['Ay', 'metin'],
        ['2026', 'sayi'],
        ['2025', 'sayi'],
      ],
      [
        ['Ocak', 10, 8],
        ['Aralık', null, 12],
      ],
    )
    expect(zamanSerileri(t)).toEqual({
      donemler: ['Ocak', 'Aralık'],
      seriler: [
        { ad: '2026', degerler: [10, null] },
        { ad: '2025', degerler: [8, 12] },
      ],
    })
    expect(zamanBicimi(t)).toBe('cizgi')
  })
  it('tek seri 12 döneme kadar sütun, fazlası çizgi', () => {
    const k: [string, 'metin' | 'sayi'][] = [
      ['Ay', 'metin'],
      ['Satış', 'sayi'],
    ]
    expect(zamanBicimi(tablo(k, satir(12)))).toBe('sutun')
    expect(zamanBicimi(tablo(k, satir(13)))).toBe('cizgi')
  })
})

describe('dağılım', () => {
  const t = tablo(
    [
      ['Ürün', 'metin'],
      ['Miktar', 'sayi'],
      ['Net satış', 'sayi'],
    ],
    [
      ['A', 5, 100],
      ['B', 9, 300],
      ['C', 1, null],
    ],
  )
  it('varsayılan son sayı sütunudur ve büyükten küçüğe sıralanır', () => {
    expect(siraliNoktalar(t)).toEqual([
      { ad: 'B', v: 300 },
      { ad: 'A', v: 100 },
    ])
  })
  it('kolon adıyla başka sütun seçilir', () => {
    expect(siraliNoktalar(t, 'Miktar').map((n) => n.v)).toEqual([9, 5, 1])
  })
})

describe('pay', () => {
  const satirlar = [
    ['A', 40],
    ['B', 30],
    ['C', 10],
    ['D', 5],
    ['E', 5],
    ['F', 4],
  ] as Tablo['satirlar']
  const t = tablo(
    [
      ['Müşteri', 'metin'],
      ['Tutar', 'sayi'],
    ],
    satirlar,
  )
  it('en fazla 5 adlı parça, kalan Diğer; paylar 100 eder', () => {
    const p = payParcalari(t, 200)
    expect(p.map((x) => x.ad)).toEqual(['A', 'B', 'C', 'D', 'E', 'Diğer'])
    expect(p.at(-1)).toMatchObject({ v: 110, diger: true })
    expect(p.reduce((s, x) => s + x.pay, 0)).toBeCloseTo(100)
  })
  it('toplam parçalardan küçük gelirse payı şişirmez', () => {
    const p = payParcalari(t, 10)
    expect(p.reduce((s, x) => s + x.pay, 0)).toBeCloseTo(100)
    expect(p[0].pay).toBeCloseTo((40 / 94) * 100)
  })
  it('hepsi sığıyorsa Diğer yok', () => {
    const iki = tablo(
      [
        ['Müşteri', 'metin'],
        ['Tutar', 'sayi'],
      ],
      [
        ['A', 3],
        ['B', 1],
      ],
    )
    expect(payParcalari(iki, 4)).toHaveLength(2)
  })
})

describe('eksen', () => {
  it('temiz adımlar üretir ve en büyük değeri kapsar', () => {
    expect(eksen(1_473_463)).toEqual({ ust: 1_500_000, adimlar: [0, 500_000, 1_000_000, 1_500_000] })
    expect(eksen(87).ust).toBeGreaterThanOrEqual(87)
    expect(eksen(0)).toEqual({ ust: 1, adimlar: [0, 1] })
  })
})
