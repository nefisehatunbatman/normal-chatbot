import { describe, expect, it } from 'vitest'
import type { Kaynak, KayitliRapor } from '../../api/veriTipleri'
import { bosForm, bosMu, filtreHatasi, formHatasi, istekYap, rapordanForm, type Form } from './form'

const kaynak: Kaynak = {
  id: 'satis',
  alan: 'Satış',
  ad: 'Satış satırları',
  aciklama: 'Fatura satırları',
  sonTarih: '2026-11-24',
  donemli: true,
  filtreAlanlari: [
    { id: 'musteri', ad: 'Müşteri', tur: 'metin', ipucu: '' },
    { id: 'tutar', ad: 'Tutar', tur: 'sayi', ipucu: '' },
  ],
  sutunlar: [
    { id: 'tarih', ad: 'Tarih' },
    { id: 'musteri', ad: 'Müşteri' },
    { id: 'tutar', ad: 'Tutar' },
  ],
}
const form = (p: Partial<Form> = {}): Form => ({ ...bosForm(kaynak, 'xlsx'), ...p })
const filtre = (alan: string, kosul: Form['filtreler'][0]['kosul'], deger: string, deger2 = '') => ({
  no: 1,
  alan,
  kosul,
  deger,
  deger2,
})

describe('filtre doğrulaması', () => {
  it('boş filtre hata vermez ve sayılmaz', () => {
    expect(bosMu(filtre('tutar', 'buyuk', '  '))).toBe(true)
    expect(filtreHatasi(filtre('tutar', 'buyuk', ''), 'sayi')).toBe('')
  })
  it('sayı alanına yazı yazılırsa uyarır', () => {
    expect(filtreHatasi(filtre('tutar', 'buyuk', 'on'), 'sayi')).toBe('Sayı yazın.')
  })
  it('arasında koşulunda iki değer ister ve sırayı denetler', () => {
    expect(filtreHatasi(filtre('tutar', 'arasinda', '10'), 'sayi')).toBe('İki değeri de yazın.')
    expect(filtreHatasi(filtre('tutar', 'arasinda', '10', '5'), 'sayi')).toBe('İlk değer ikinciden büyük olamaz.')
    expect(filtreHatasi(filtre('tutar', 'arasinda', '5', '10'), 'sayi')).toBe('')
  })
  it('metin alanında sayı denetimi yapılmaz', () => {
    expect(filtreHatasi(filtre('musteri', 'icerir', 'abc'), 'metin')).toBe('')
  })
})

describe('form doğrulaması', () => {
  it('varsayılan form geçerlidir', () => {
    expect(formHatasi(form(), kaynak)).toBe('')
  })
  it('dönem sayısı 1 ile 999 arasında tam sayı olmalı', () => {
    for (const sayi of ['0', '1000', '2.5', '']) expect(formHatasi(form({ sayi }), kaynak)).toMatch(/1 ile 999/)
  })
  it('tarih aralığında başlangıç bitişten sonra olamaz', () => {
    const f = form({ donemTur: 'aralik', baslangic: '2026-11-10', bitis: '2026-11-01' })
    expect(formHatasi(f, kaynak)).toBe('Başlangıç tarihi bitişten sonra olamaz.')
  })
  it('en az bir sütun gerekir', () => {
    expect(formHatasi(form({ sutunlar: [] }), kaynak)).toBe('En az bir sütun seçin.')
  })
  it('dönemsiz kaynakta dönem denetlenmez', () => {
    expect(formHatasi(form({ sayi: '0' }), { ...kaynak, donemli: false })).toBe('')
  })
})

describe('istek', () => {
  it('boş filtreleri düşürür, değerleri kırpar', () => {
    const f = form({
      filtreler: [filtre('musteri', 'icerir', '  Kaya  '), { ...filtre('tutar', 'buyuk', ''), no: 2 }],
    })
    const i = istekYap(f, kaynak)
    expect(i.filtreler).toEqual([{ alan: 'musteri', kosul: 'icerir', deger: 'Kaya' }])
    expect(i.donem).toEqual({ tur: 'son', sayi: 3, birim: 'ay' })
  })
  it('ikinci değeri yalnız arasında koşulunda gönderir', () => {
    const i = istekYap(form({ filtreler: [filtre('tutar', 'arasinda', '1', ' 9 ')] }), kaynak)
    expect(i.filtreler[0]).toEqual({ alan: 'tutar', kosul: 'arasinda', deger: '1', deger2: '9' })
  })
  it('dönemsiz kaynakta dönem gönderilmez', () => {
    expect(istekYap(form(), { ...kaynak, donemli: false }).donem).toBeNull()
  })
})

describe('kayıtlı raporu açma', () => {
  it('kaynakta artık olmayan sütun ve filtreleri düşürür, dönemi geri yükler', () => {
    const r: KayitliRapor = {
      id: 'r1',
      ad: 'Aylık',
      kaynakAdi: 'Satış satırları',
      istek: {
        kaynakId: 'satis',
        donem: { tur: 'aralik', baslangic: '2026-01-01', bitis: '2026-03-31' },
        filtreler: [
          { alan: 'musteri', kosul: 'icerir', deger: 'Kaya' },
          { alan: 'silinmis', kosul: 'esittir', deger: 'x' },
        ],
        sutunlar: ['tarih', 'eski_sutun'],
        bicim: 'csv',
      },
    }
    const f = rapordanForm(r, kaynak)
    expect(f.filtreler.map((x) => x.alan)).toEqual(['musteri'])
    expect(f.sutunlar).toEqual(['tarih'])
    expect([f.donemTur, f.baslangic, f.bitis, f.bicim]).toEqual(['aralik', '2026-01-01', '2026-03-31', 'csv'])
  })
})
