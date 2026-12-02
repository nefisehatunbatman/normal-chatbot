import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { Tablo as TabloTipi } from '../api/tipler'
import { Tablo } from './Tablo'

// Sözleşmedeki kolon biçimleri (sozlesme/README.md); değerler uydurmadır.
const tablo: TabloTipi = {
  baslik: 'İade oranı',
  aciklama: 'Örnek',
  kolonlar: [
    { ad: 'Müşteri adı', tur: 'metin' },
    { ad: 'Fatura', tur: 'sayi', bicim: 'sayi' },
    { ad: 'Adet', tur: 'sayi', bicim: 'miktar' },
    { ad: 'Net satış', tur: 'sayi', bicim: 'tutar' },
    { ad: 'İade oranı', tur: 'sayi', bicim: 'oran' },
  ],
  satirlar: [['Örnek Yapı', 12, 125.5, 264900, 0.1234]],
  not: '',
}

describe('tablo hücreleri kolonun ölçü türüyle yazılır', () => {
  it('sayım, miktar, tutar ve oran ayrı biçimde', () => {
    render(<Tablo tablo={tablo} cubuksuz />)
    for (const metin of ['12', '125,5', '264.900,00 TL', '%12,34']) expect(screen.getByText(metin)).toBeTruthy()
  })
  it('son kolon çubukluyken de biçim korunur', () => {
    render(<Tablo tablo={tablo} />)
    expect(screen.getByText('%12,34')).toBeTruthy()
  })
})
