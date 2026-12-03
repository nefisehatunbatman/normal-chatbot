import { describe, expect, it } from 'vitest'
import { ilkAd, ORNEKLER } from './BosEkran'

describe('boş sohbet ekranı', () => {
  it('örnek sorular ERP verisine bağlı değil ve tekrar etmez', () => {
    const sorular = ORNEKLER.map(([s]) => s)
    expect(new Set(sorular).size).toBe(sorular.length)
    expect(sorular.join(' ')).not.toMatch(/stok|müşteri|satış/i)
  })
  it('selamlamada yalnız ilk adı kullanır', () => {
    expect(ilkAd('  Ayşe Nur Kaya ')).toBe('Ayşe')
    expect(ilkAd(undefined)).toBe('')
  })
})
