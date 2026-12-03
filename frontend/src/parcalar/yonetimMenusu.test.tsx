import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { Kullanici } from '../api/tipler'
import { Hesabim } from '../sayfalar/hesabim/Hesabim'
import { Yonetim } from '../sayfalar/yonetim/Yonetim'
import { SolPanel } from './SolPanel'

// Bekleyen sayısı arka uçtan gelir; testte sabit.
vi.mock('../bekleyen', () => ({ useBekleyen: (y: boolean) => (y ? 3 : 0), rozetMetni: (n: number) => `${n}` }))

const kisi = (yonetici: boolean): Kullanici => ({
  adSoyad: 'Deneme Kişi',
  eposta: 'deneme@ornek.test',
  rol: yonetici ? 'Yönetici' : 'Kullanıcı',
  yonetici,
})

function hesabim(k: Kullanici) {
  render(
    <Hesabim
      bolum="profil"
      kullanici={k}
      setKullanici={() => {}}
      tercihKaydet={async () => {}}
      bildir={() => {}}
      sayfa={() => {}}
      gecmisSilindi={() => {}}
    />,
  )
  return within(screen.getByRole('complementary', { name: 'Hesap bölümleri' }))
}

describe('Yönetim Paneli bağlantısı', () => {
  it('profil menüsünde yöneticiye Hesabım, Yönetim Paneli ve Çıkış görünür', () => {
    const sayfa = vi.fn<(ad: string) => void>()
    render(
      <SolPanel kullanici={kisi(true)} sohbetler={[]} acikId={null} sec={() => {}} yeni={() => {}} sayfa={sayfa} />,
    )
    fireEvent.click(screen.getByRole('button', { name: /Deneme Kişi/ }))
    expect(screen.getByRole('button', { name: /Hesabım/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Çıkış' })).toBeTruthy()
    const yonetim = screen.getByRole('button', { name: /Yönetim Paneli/ })
    expect(yonetim.textContent).toContain('3') // bekleyen bildirim rozeti
    fireEvent.click(yonetim)
    expect(sayfa).toHaveBeenCalledWith('Yönetim Paneli')
  })

  it('profil menüsünde yönetici olmayana Yönetim Paneli yok', () => {
    render(
      <SolPanel kullanici={kisi(false)} sohbetler={[]} acikId={null} sec={() => {}} yeni={() => {}} sayfa={() => {}} />,
    )
    fireEvent.click(screen.getByRole('button', { name: /Deneme Kişi/ }))
    expect(screen.getByRole('button', { name: /Hesabım/ })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Yönetim/ })).toBeNull()
  })

  it('yöneticiye Hesabım bölümlerinin sonunda, Yönetim Paneli sayfasına gider', () => {
    const menu = hesabim(kisi(true))
    const baglantilar = menu.getAllByRole('link').map((a) => a.textContent)
    const yonetim = menu.getByRole('link', { name: /^Yönetim Paneli/ })
    expect(yonetim.getAttribute('href')).toBe('#yonetim-kullanicilar')
    // Bölümlerin ardından gelir: üstteki bölümler yer değiştirmez.
    expect(baglantilar.indexOf(yonetim.textContent)).toBeGreaterThan(baglantilar.indexOf('Veri ve geçmiş'))
    expect(yonetim.textContent).toContain('3') // bekleyen rozeti
  })

  it('yönetici olmayana hiç çizilmez', () => {
    const menu = hesabim(kisi(false))
    expect(menu.queryByRole('link', { name: /Yönetim/ })).toBeNull()
    expect(menu.getByRole('link', { name: 'Profil' })).toBeTruthy()
  })
})

describe('dönüş düğmesi', () => {
  it('Hesabım sayfasında sohbete döner', () => {
    const menu = hesabim(kisi(true))
    expect(menu.getByRole('link', { name: 'Sohbete dön' }).getAttribute('href')).toBe('#sohbet')
    expect(menu.queryByRole('link', { name: 'Hesabıma dön' })).toBeNull()
  })

  it('Yönetim Paneli sayfasında hem sohbete hem Hesabım’a dönülür', () => {
    render(<Yonetim bolum="kullanicilar" kullanici={kisi(true)} bildir={() => {}} sayfa={() => {}} />)
    const menu = within(screen.getByRole('complementary', { name: 'Yönetim Paneli bölümleri' }))
    expect(menu.getByRole('link', { name: 'Hesabıma dön' }).getAttribute('href')).toBe('#hesabim-profil')
    expect(menu.getByRole('link', { name: 'Sohbete dön' }).getAttribute('href')).toBe('#sohbet')
  })
})

const menuyuAc = (menu: ReturnType<typeof within>) => {
  fireEvent.click(menu.getByRole('button', { name: /Deneme Kişi/ }))
  return menu
}

describe('kişi menüsü her sayfada', () => {
  it('Hesabım sayfasında: Hesabım ve Çıkış; Çıkış çıkışı başlatır', () => {
    const sayfa = vi.fn<(ad: string) => void>()
    render(
      <Hesabim
        bolum="profil"
        kullanici={kisi(false)}
        setKullanici={() => {}}
        tercihKaydet={async () => {}}
        bildir={() => {}}
        sayfa={sayfa}
        gecmisSilindi={() => {}}
      />,
    )
    const menu = menuyuAc(within(screen.getByRole('complementary', { name: 'Hesap bölümleri' })))
    expect(menu.getByRole('button', { name: /Hesabım/ })).toBeTruthy()
    expect(menu.queryByRole('button', { name: /Yönetim Paneli/ })).toBeNull()
    fireEvent.click(menu.getByRole('button', { name: 'Çıkış' }))
    expect(sayfa).toHaveBeenCalledWith('Çıkış')
  })

  it('Yönetim Paneli sayfasında: Hesabım menüden açılır', () => {
    const sayfa = vi.fn<(ad: string) => void>()
    render(<Yonetim bolum="kullanicilar" kullanici={kisi(true)} bildir={() => {}} sayfa={sayfa} />)
    const menu = menuyuAc(within(screen.getByRole('complementary', { name: 'Yönetim Paneli bölümleri' })))
    fireEvent.click(menu.getByRole('button', { name: /Hesabım/ }))
    expect(sayfa).toHaveBeenCalledWith('Hesabım')
    expect(menu.queryByRole('button', { name: 'Çıkış' })).toBeNull() // menü seçimden sonra kapanır
  })
})
