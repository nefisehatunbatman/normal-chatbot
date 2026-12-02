import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { SifreSartlari } from './parcalar/SifreSartlari'
import { sifreUygun } from './sifreKurali'

// Arka uçtaki api/tests/test_sifre.py ile aynı örnekler: iki taraf aynı şifreyi kabul eder.
describe('yeni şifre kuralı', () => {
  it.each(['Ab1.cd', 'Şifre-2026', 'İzmir#35', 'aB3?xyz', 'Çğ.5Üa'])('%s uygun', (s) => {
    expect(sifreUygun(s)).toBe(true)
  })
  it.each([
    ['Ab1.c', 'kısa'],
    ['ab1.cd', 'büyük harf yok'],
    ['AB1.CD', 'küçük harf yok'],
    ['Abc.de', 'rakam yok'],
    ['Abc1de', 'noktalama yok'],
    ['Abc 1de', 'boşluk noktalama sayılmaz'],
  ])('%s uygun değil (%s)', (s) => {
    expect(sifreUygun(s)).toBe(false)
  })
})

const durum = (ad: RegExp) => screen.getByText(ad).closest('li')?.className

describe('şifre şartları listesi', () => {
  it('karşılanan şartlar tamam, eksikler eksik işaretlenir', () => {
    render(<SifreSartlari sifre="abc1" />)
    expect(durum(/En az 6 karakter/)).toBe('eksik')
    expect(durum(/Büyük harf/)).toBe('eksik')
    expect(durum(/Küçük harf/)).toBe('tamam')
    expect(durum(/Rakam/)).toBe('tamam')
    expect(durum(/Noktalama/)).toBe('eksik')
  })
})
