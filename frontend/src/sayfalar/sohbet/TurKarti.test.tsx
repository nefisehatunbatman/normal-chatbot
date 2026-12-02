import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { api } from '../../api'
import type { Cevap } from '../../api/tipler'
import { DURUM_ETIKETI, uyariDurumu } from './durum'
import { TurKarti } from './TurKarti'

// Cevap sözleşmesindeki isim netleştirmesi (sozlesme/ornekler/netlestir_isim.json ve netlestir_cok_aday.json).
const netlestir = (o: Partial<Cevap>): Cevap => ({
  mesajId: 'm1',
  durum: 'netlestir',
  metin: 'Bu adla birden çok müşteri var. Hangisini kastettiniz?',
  netlestir_alani: 'musteri',
  ...o,
})

function ciz(cevap: Cevap, son = true) {
  const gonder = vi.fn<(soru: string, yerine?: string, secilenler?: Record<string, string>) => void>()
  const { container } = render(
    <TurKarti
      t={{ id: 't1', soru: 'Örnek Yapı firmasına satışımız ne kadar?', cevap }}
      son={son}
      taze={false}
      raporda={false}
      mesgul={false}
      sira={null}
      gonder={gonder}
      raporAc={() => {}}
      indir={() => {}}
      bildir={() => {}}
    />,
  )
  return { gonder, container }
}

const iki = [
  { etiket: 'Örnek Yapı (M-001)', deger: 'M-001' },
  { etiket: 'Örnek Yapı Malzemeleri (M-002)', deger: 'M-002' },
]

describe('netleştirme seçenekleri', () => {
  it('etiketle çizilir; seçilince aynı soru secilenler ile gider ve düğme işaretlenir', () => {
    const { gonder } = ciz(netlestir({ secenekler: iki }))
    const dugme = screen.getByRole('button', { name: 'Örnek Yapı Malzemeleri (M-002)' })
    fireEvent.click(dugme)
    expect(gonder).toHaveBeenCalledWith('Örnek Yapı firmasına satışımız ne kadar?', undefined, { musteri: 'M-002' })
    expect(dugme.className).toBe('secildi')
  })

  it('seçenek yoksa yalnız mesaj görünür, düğme çizilmez', () => {
    ciz(netlestir({ secenekler: [], secenek_mesaji: '12 kayıt uyuyor, daha ayrıntılı yazın.' }))
    expect(screen.getByText('12 kayıt uyuyor, daha ayrıntılı yazın.')).toBeTruthy()
    expect(screen.queryAllByRole('button')).toHaveLength(0)
  })

  it('son tur değilse seçenekler kilitli', () => {
    ciz(netlestir({ secenekler: iki }), false)
    for (const d of screen.getAllByRole('button')) expect((d as HTMLButtonElement).disabled).toBe(true)
  })
})

const cevap = (o: Partial<Cevap>): Cevap => ({ mesajId: 'm1', durum: 'tamam', metin: 'Metin.', ...o })

describe('durumlar ve uyarılar', () => {
  it('uyarılar metnin altında liste olarak çizilir', () => {
    ciz(cevap({ uyarilar: [{ kod: 'donem_kirpildi', metin: 'Dönem kırpıldı.' }] }))
    expect(screen.getByRole('list', { name: 'Uyarılar' }).textContent).toBe('Dönem kırpıldı.')
  })

  it('uyarı yoksa liste çizilmez', () => {
    ciz(cevap({ uyarilar: [] }))
    expect(screen.queryByRole('list', { name: 'Uyarılar' })).toBeNull()
  })

  it('veri yok: etiketli, kırmızı değil (bilgi); hata: etiketli ve kırmızı', () => {
    ciz(cevap({ durum: 'veri_yok', metin: 'Mart 2025 için veri yok.' }))
    const veriYok = screen.getByText('Mart 2025 için veri yok.').closest('.cevap-markdown')
    expect(veriYok?.textContent).toBe('Veri yokMart 2025 için veri yok.')
    expect(veriYok?.classList.contains('uyari')).toBe(false)
    ciz(cevap({ durum: 'hata', metin: 'Veri şu an okunamadı.' }))
    expect(screen.getByText('Veri şu an okunamadı.').closest('.cevap-markdown')?.classList.contains('uyari')).toBe(true)
  })

  it('yedi durumun etiketi ve rengi', () => {
    expect(Object.keys(DURUM_ETIKETI).toSorted()).toEqual(
      ['bulunamadi', 'cevaplanamaz', 'hata', 'veri_yok', 'yetki_yok'].toSorted(),
    )
    expect(['tamam', 'netlestir', 'veri_yok'].map((d) => uyariDurumu(d as Cevap['durum']))).toEqual([
      false,
      false,
      false,
    ])
  })
})

describe('Markdown yanıtları', () => {
  it('LocalStorage geçmişinden başlıkları, vurguları, satır sonlarını, listeleri, kodu ve tabloyu çizer', async () => {
    const metin = [
      '### Özet',
      '',
      '**Kalın** ve *italik*',
      'Sonraki satır.',
      '',
      'Yeni paragraf.',
      '',
      '* Madde',
      '',
      '3. Adım',
      '',
      '```js',
      '  const x = 1',
      '  const y = 2',
      '```',
      '',
      '| Başlık |',
      '| --- |',
      '| Değer |',
      '',
      '- [x] Bitti',
      '',
      'Ok: $\\rightarrow$ ve \\(x^2\\)',
      '',
      '[Örnek](https://example.com) [Güvensiz](javascript:alert%281%29) ![İzleyici](https://example.com/pixel.png)',
    ].join('\n')
    const anahtar = 'normal-chatbot-conversations'
    const kayit = JSON.stringify([
      {
        ozet: { id: 'eski-sohbet' },
        turlar: [{ id: 'eski-tur', soru: 'Örnek', cevap: cevap({ metin }) }],
      },
    ])
    localStorage.setItem(anahtar, kayit)
    try {
      const [tur] = await api.sohbet('eski-sohbet')
      const { container } = ciz(tur.cevap)
      expect(screen.getByRole('heading', { level: 3, name: 'Özet' })).toBeTruthy()
      expect(container.querySelector('p > strong')?.textContent).toBe('Kalın')
      expect(container.querySelector('p > em + br')?.previousElementSibling?.textContent).toBe('italik')
      expect(screen.getByText('Yeni paragraf.').tagName).toBe('P')
      expect(container.querySelector('ul > li')?.textContent).toBe('Madde')
      expect(container.querySelector('ol[start="3"] > li')?.textContent).toBe('Adım')
      expect(container.querySelector('pre > code')?.textContent).toBe('  const x = 1\n  const y = 2\n')
      expect(screen.getByRole('cell', { name: 'Değer' })).toBeTruthy()
      expect(container.querySelector('.contains-task-list input[type="checkbox"]')).toBeTruthy()
      expect(container.querySelectorAll('.katex')).toHaveLength(2)
      expect(container.textContent).not.toContain('\\rightarrow$')
      const baglanti = screen.getByRole('link', { name: 'Örnek' })
      expect(baglanti.getAttribute('target')).toBe('_blank')
      expect(baglanti.getAttribute('rel')).toBe('noopener noreferrer')
      expect(screen.getByText('Güvensiz').getAttribute('href')).toBeFalsy()
      expect(container.querySelector('img')).toBeNull()
      expect(localStorage.getItem(anahtar)).toBe(kayit)
    } finally {
      localStorage.removeItem(anahtar)
    }
  })
})
