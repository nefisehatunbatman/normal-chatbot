import { describe, expect, it } from 'vitest'
import type { KarsilanamayanSoru, YonetilenKullanici } from '../../api/yonetimTipleri'
import { sayfaSayisi } from './Denetim'
import { soruSuz } from './Sorular'
import { ayniMi, kullaniciSuz, silinebilir, taslakYap, yetkiAdi } from './yetki'

const kisi = (o: Partial<YonetilenKullanici> = {}): YonetilenKullanici => ({
  id: 'k1',
  adSoyad: 'Deneme Kişi',
  eposta: 'deneme@ornek.test',
  aktif: true,
  benimHesabim: false,
  yonetici: false,
  admin: false,
  ...o,
})

const soru = (id: string, incelendi: boolean): KarsilanamayanSoru => ({
  id,
  tur: 'yanlis',
  soru: 'Soru ' + id,
  tarih: '2026-01-01T00:00:00Z',
  sebep: 'Bilgi yanlış',
  incelendi,
})

describe('yetki kuralları', () => {
  it('taslak yalnız durum ve yöneticiliği taşır; değişiklik doğru algılanır', () => {
    const t = taslakYap(kisi({ yonetici: true }))
    expect(t).toEqual({ aktif: true, yonetici: true })
    expect(ayniMi(t, { aktif: true, yonetici: true })).toBe(true)
    expect(ayniMi(t, { aktif: false, yonetici: true })).toBe(false)
  })
  it('yetki adı: Admin, Yönetici ya da Kullanıcı (rol yok)', () => {
    expect(yetkiAdi(kisi({ admin: true, yonetici: true }))).toBe('Admin')
    expect(yetkiAdi(kisi({ yonetici: true }))).toBe('Yönetici')
    expect(yetkiAdi(kisi())).toBe('Kullanıcı')
  })
  it('silme yalnız admin içindir; admin hesabı ve kendi hesabı silinemez', () => {
    expect(silinebilir({ admin: true }, kisi())).toBe(true)
    expect(silinebilir({ admin: false }, kisi())).toBe(false)
    expect(silinebilir({ admin: true }, kisi({ admin: true }))).toBe(false)
    expect(silinebilir({ admin: true }, kisi({ benimHesabim: true }))).toBe(false)
  })
})

describe('süzgeçler', () => {
  it('kullanıcı aramasında Türkçe büyük-küçük harf doğru eşleşir; yetkiye göre süzülür', () => {
    const l = [kisi({ id: '1', adSoyad: 'İsmail Işık', yonetici: true }), kisi({ id: '2', adSoyad: 'Ayşe Kaya' })]
    expect(kullaniciSuz(l, 'ismail ışık', '').map((k) => k.id)).toEqual(['1'])
    expect(kullaniciSuz(l, '', 'yonetici').map((k) => k.id)).toEqual(['1'])
    expect(kullaniciSuz(l, '', 'kullanici').map((k) => k.id)).toEqual(['2'])
    expect(kullaniciSuz(l, '', '')).toHaveLength(2)
  })
  it('bildirimler inceleme durumuna göre süzülür', () => {
    const l = [soru('a', false), soru('b', true)]
    expect(soruSuz(l, 'bekleyen').map((x) => x.id)).toEqual(['a'])
    expect(soruSuz(l, 'incelendi').map((x) => x.id)).toEqual(['b'])
    expect(soruSuz(l, 'hepsi')).toHaveLength(2)
  })
  it('denetim sayfa sayısı en az 1', () => {
    expect(sayfaSayisi({ toplam: 0, boyut: 20 })).toBe(1)
    expect(sayfaSayisi({ toplam: 57, boyut: 20 })).toBe(3)
    expect(sayfaSayisi({ toplam: 60, boyut: 20 })).toBe(3)
  })
})
