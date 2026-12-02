import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { Tablo } from '../api/tipler'
import { TurKarti } from '../sayfalar/sohbet/TurKarti'
import { SayiKarti } from './SayiKarti'
import { ZamanGrafigi } from './grafik/ZamanGrafigi'

const bos = () => {}

describe('güvenlik: model metni düz metin olarak çizilir', () => {
  it('cevaptaki HTML çalışmaz, yazı olarak görünür', () => {
    const tehlikeli = '<img src=x onerror="alert(1)"><b>kalın</b>'
    const { container } = render(
      <TurKarti
        t={{ id: 't1', soru: '<script>x</script>', cevap: { mesajId: 'm1', durum: 'cevaplanamaz', metin: tehlikeli } }}
        son
        taze={false}
        raporda={false}
        mesgul={false}
        sira={null}
        gonder={bos}
        raporAc={bos}
        indir={bos}
        bildir={bos}
      />,
    )
    expect(container.querySelector('img, script, b')).toBeNull()
    expect(screen.getByText(tehlikeli)).toBeTruthy()
  })
})

describe('sayı kartı', () => {
  it('önceki döneme göre artışı yüzdeyle gösterir', () => {
    render(
      <SayiKarti
        g={{ tur: 'sayi', etiket: 'Kasım net satış', deger: 150, birim: 'TL', onceki: { etiket: 'Ekim', deger: 100 } }}
      />,
    )
    expect(screen.getByText('▲ %50')).toBeTruthy()
    expect(screen.getByText('Ekim: 100 TL')).toBeTruthy()
  })
  it('önceki değer sıfırsa yüzde uydurmaz', () => {
    const { container } = render(
      <SayiKarti g={{ tur: 'sayi', etiket: 'Satış', deger: 10, onceki: { etiket: 'Önceki', deger: 0 } }} />,
    )
    expect(container.querySelector('em')).toBeNull()
  })
})

const tablo = (satirlar: Tablo['satirlar']): Tablo => ({
  baslik: 'Aylık net satış',
  aciklama: '',
  not: '',
  kolonlar: [
    { ad: 'Ay', tur: 'metin' },
    { ad: 'Net satış (TL)', tur: 'sayi' },
  ],
  satirlar,
})

describe('zaman grafiği', () => {
  it('tek noktada grafik çizmez', () => {
    const { container } = render(<ZamanGrafigi tablo={tablo([['Ocak', 5]])} />)
    expect(container.querySelector('svg')).toBeNull()
  })
  it('her dönem için bir sütun çizer, ekran okuyucuya değerleri söyler', () => {
    render(
      <ZamanGrafigi
        tablo={tablo([
          ['Ocak', 5],
          ['Şubat', 7],
          ['Mart', 3],
        ])}
      />,
    )
    const resim = screen.getByRole('img', { name: /Aylık net satış/ })
    expect(resim.querySelectorAll('rect')).toHaveLength(3)
    expect(resim.getAttribute('aria-label')).toContain('Şubat 7')
  })
})
