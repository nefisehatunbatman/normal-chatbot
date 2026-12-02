import { describe, expect, it } from 'vitest'
import { hazirSorular } from './BosEkran'

describe('hazır sorular', () => {
  it('yalnız görebildiği alanların sorularını gösterir', () => {
    const gruplar = hazirSorular(['Stok'], false)
    expect(gruplar.map((g) => g.baslik)).toEqual(['Tablo ve yazı'])
    expect(gruplar[0].sorular.every(([, alan]) => alan === 'Stok')).toBe(true)
  })
  it('uyarı soruları yalnız tanıtımda çıkar', () => {
    expect(hazirSorular(['Satış', 'Stok'], false).some((g) => g.baslik === 'Uyarılar')).toBe(false)
    expect(hazirSorular(['Satış', 'Stok'], true).some((g) => g.baslik === 'Uyarılar')).toBe(true)
  })
})
