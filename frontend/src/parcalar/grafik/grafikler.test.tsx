import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { Tablo } from '../../api/tipler'
import { CevapGorseli } from './CevapGorseli'
import { CizgiGrafigi } from './CizgiGrafigi'
import { CubukGrafigi } from './CubukGrafigi'
import { HalkaGrafigi } from './HalkaGrafigi'
import { PayCubugu } from './PayCubugu'

const tablo = (baslik: string, kolonlar: [string, 'metin' | 'sayi'][], satirlar: Tablo['satirlar']): Tablo => ({
  baslik,
  aciklama: '',
  not: '',
  kolonlar: kolonlar.map(([ad, tur]) => ({ ad, tur })),
  satirlar,
})
const urunler = tablo(
  'En çok satan ürünler',
  [
    ['Ürün', 'metin'],
    ['Net satış', 'sayi'],
  ],
  [
    ['Masa', 200],
    ['Koltuk', 500],
    ['Toner', 100],
  ],
)

describe('yatay çubuk', () => {
  it('büyükten küçüğe sıralar ve en büyüğü işaretler', () => {
    const { container } = render(<CubukGrafigi tablo={urunler} />)
    const adlar = [...container.querySelectorAll('li .ad')].map((e) => e.textContent)
    expect(adlar).toEqual(['Koltuk', 'Masa', 'Toner'])
    expect(container.querySelector('li.tepe .ad')?.textContent).toBe('Koltuk')
    expect(screen.getByRole('img').getAttribute('aria-label')).toContain('Koltuk 500')
  })
})

describe('pay çubuğu', () => {
  it('parçalar ve Diğer göstergede, paylar ekran okuyucuya söylenir', () => {
    render(<PayCubugu tablo={urunler} toplam={1000} birim="TL" />)
    expect(screen.getByText('Diğer')).toBeTruthy()
    expect(screen.getByRole('img').getAttribute('aria-label')).toContain('Koltuk %50')
    expect(screen.getByText('%50')).toBeTruthy()
  })
})

describe('çizgi grafik', () => {
  const ikiYil = tablo(
    'Aylık net satış, iki yıl',
    [
      ['Ay', 'metin'],
      ['2026', 'sayi'],
      ['2025', 'sayi'],
    ],
    [
      ['Ocak', 10, 8],
      ['Şubat', null, 9],
      ['Mart', 12, 11],
    ],
  )
  it('iki seri için gösterge çizer, boş ayda çizgiyi koparır', () => {
    const { container } = render(<CizgiGrafigi tablo={ikiYil} />)
    expect([...container.querySelectorAll('.gosterge li')].map((e) => e.textContent)).toEqual(['2026', '2025'])
    const d = container.querySelector('.s1 path')?.getAttribute('d') ?? ''
    expect(d.match(/M/g)).toHaveLength(2)
    expect(d).not.toContain('L')
  })
  it('klavyeyle dönem seçilince o dönemin bütün değerleri okunur', () => {
    render(<CizgiGrafigi tablo={ikiYil} />)
    const secici = screen.getByRole('slider', { name: 'Dönem seçin' })
    fireEvent.focus(secici)
    fireEvent.keyDown(secici, { key: 'ArrowLeft' })
    const ipucu = screen.getByRole('status')
    expect(ipucu.textContent).toContain('Şubat')
    expect(ipucu.textContent).toContain('—')
    expect(ipucu.textContent).toContain('9')
  })
})

describe('Grafik / Tablo seçimi', () => {
  it('Tablo seçilince grafik gizlenir, tablo hep kalır', () => {
    const { container } = render(<CevapGorseli tablo={urunler} gorunum={{ tur: 'dagilim' }} />)
    expect(container.querySelector('.cubuk-grafik')).not.toBeNull()
    // Grafik varken tablo çubuksuz: aynı bilgi iki kez çizilmez.
    expect(container.querySelector('td.cubuklu')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Tablo' }))
    expect(container.querySelector('.cubuk-grafik')).toBeNull()
    expect(screen.getByRole('table')).toBeTruthy()
    expect(container.querySelector('td.cubuklu')).not.toBeNull()
  })
  it('görünüm işareti yoksa seçim düğmesi de çıkmaz', () => {
    render(<CevapGorseli tablo={urunler} />)
    expect(screen.queryByRole('group', { name: 'Görünüm' })).toBeNull()
  })
})

describe('halka', () => {
  it('her parça bir dilim, ortada ilk parçaların payı, göstergede yüzde', () => {
    const { container } = render(<HalkaGrafigi tablo={urunler} toplam={1000} birim="TL" />)
    expect(container.querySelectorAll('circle')).toHaveLength(4)
    expect(container.querySelector('.orta-deger')?.textContent).toBe('%80')
    expect(screen.getByText('Diğer')).toBeTruthy()
    expect(screen.getByRole('img').getAttribute('aria-label')).toContain('Koltuk %50')
  })
  it('pay sorusunda Halka varsayılan, Çubuk ve Tablo seçilebilir', () => {
    const { container } = render(<CevapGorseli tablo={urunler} gorunum={{ tur: 'pay', toplam: 1000 }} />)
    expect(container.querySelector('.halka')).not.toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Çubuk' }))
    expect(container.querySelector('.halka')).toBeNull()
    expect(container.querySelector('.pay-cubugu')).not.toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Tablo' }))
    expect(container.querySelector('figure')).toBeNull()
    expect(screen.getByRole('table')).toBeTruthy()
  })
})
