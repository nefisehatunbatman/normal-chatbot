import { describe, expect, it } from 'vitest'
import { matematigiHazirla } from './matematik'

describe('matematigiHazirla', () => {
  it('\\( \\) ve \\[ \\] ayraçlarını dolar ayraçlarına çevirir', () => {
    expect(matematigiHazirla('A \\(\\rightarrow\\) B')).toBe('A $\\rightarrow$ B')
    expect(matematigiHazirla('\\[x^2 + 1\\]')).toBe('\n$$\nx^2 + 1\n$$\n')
  })

  it('tek satırdaki $$ ifadesini blok olarak ayırır', () => {
    expect(matematigiHazirla('Sonuç: $$\\frac{1}{3}$$')).toBe('Sonuç: \n$$\n\\frac{1}{3}\n$$\n')
    expect(matematigiHazirla('$$\nx\n$$')).toBe('\n$$\nx\n$$\n')
  })

  it('dolar ayraçlı metne dokunmaz', () => {
    expect(matematigiHazirla('A $\\rightarrow$ B')).toBe('A $\\rightarrow$ B')
  })

  it('kod bloklarını ve satır içi kodu değiştirmez', () => {
    const kod = '```\n\\(x\\)\n```\n`\\[y\\]` ve \\(z\\)'
    expect(matematigiHazirla(kod)).toBe('```\n\\(x\\)\n```\n`\\[y\\]` ve $z$')
  })
})
