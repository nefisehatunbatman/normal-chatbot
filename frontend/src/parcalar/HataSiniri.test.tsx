import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { HataSiniri } from './HataSiniri'

let bozuk = true
function Bolum() {
  if (bozuk) throw new Error('gizli ayrıntı: tablo_adi')
  return <p>Bölüm açıldı</p>
}

describe('hata sınırı', () => {
  it('çöken bölümde sade mesaj gösterir, ayrıntıyı yazmaz, yeniden denenebilir', () => {
    // React çöken bileşeni konsola yazar; test çıktısı kirlenmesin.
    vi.spyOn(console, 'error').mockImplementation(() => {})
    bozuk = true
    render(
      <HataSiniri>
        <Bolum />
      </HataSiniri>,
    )
    expect(screen.getByRole('alert').textContent).toContain('Verileriniz etkilenmedi')
    expect(screen.queryByText(/tablo_adi/)).toBeNull()
    bozuk = false
    fireEvent.click(screen.getByRole('button', { name: 'Yeniden dene' }))
    expect(screen.getByText('Bölüm açıldı')).toBeTruthy()
  })

  it('anahtar değişince (başka sayfaya geçince) kendiliğinden sıfırlanır', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    bozuk = true
    const { rerender } = render(
      <HataSiniri anahtar="a">
        <Bolum />
      </HataSiniri>,
    )
    expect(screen.getByRole('alert')).toBeTruthy()
    bozuk = false
    rerender(
      <HataSiniri anahtar="b">
        <Bolum />
      </HataSiniri>,
    )
    expect(screen.getByText('Bölüm açıldı')).toBeTruthy()
  })
})
