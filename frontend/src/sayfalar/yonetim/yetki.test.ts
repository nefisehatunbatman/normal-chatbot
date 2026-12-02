import { describe, expect, it } from 'vitest'
import type { Departman, YonetilenKullanici } from '../../api/yonetimTipleri'
import { soruSuz } from './Sorular'
import { sayfaSayisi } from './Denetim'
import { ayniMi, etiketMetinleri, kullaniciSuz, tahminAlan, taslakYap, yoneticiTahmini } from './yetki'

const HEPSI = ['Satış', 'Satın alma', 'Stok', 'Finans', 'Üretim']
const departmanlar: Departman[] = [
  { id: 'd0', ad: 'Genel yönetici', kisi: 1, alanlar: HEPSI },
  { id: 'd1', ad: 'Satış yöneticisi', kisi: 3, alanlar: ['Satış', 'Stok'] },
  { id: 'd2', ad: 'Finans yöneticisi', kisi: 1, alanlar: ['Satış', 'Satın alma'] },
]
const kisi = (p: Partial<YonetilenKullanici>): YonetilenKullanici => ({
  id: 'k',
  adSoyad: 'Kullanıcı',
  eposta: 'k@sirket.test',
  departman: 'Satış yöneticisi',
  rol: 'Müdür',
  alanlar: [],
  aktif: true,
  benimHesabim: false,
  yonetici: false,
  yoneticiSabit: false,
  ...p,
})

const soru = (id: string, tur: 'yanlis' | 'cevaplanamadi', incelendi: boolean) => ({
  id,
  tur,
  incelendi,
  soru: '',
  tarih: '',
  sebep: '',
})

describe('görülecek alan tahmini', () => {
  it('görülen veriyi yalnız departman belirler (rol herkes için Müdür)', () => {
    expect(
      tahminAlan({ rol: 'Müdür', departman: 'Satış yöneticisi', aktif: true, yonetici: false }, departmanlar),
    ).toEqual(['Satış', 'Stok'])
    expect(
      tahminAlan({ rol: 'Müdür', departman: 'Genel yönetici', aktif: true, yonetici: false }, departmanlar),
    ).toEqual(HEPSI)
  })
  it('bilinmeyen departman boş liste verir, uydurmaz', () => {
    expect(tahminAlan({ rol: 'Müdür', departman: 'Yok', aktif: true, yonetici: false }, departmanlar)).toEqual([])
  })
})

describe('etiketler', () => {
  it('hepsi için tek etiket, boşsa "Alan yok"', () => {
    expect(etiketMetinleri(HEPSI, HEPSI)).toEqual(['Tüm alanlar'])
    expect(etiketMetinleri([], HEPSI)).toEqual(['Alan yok'])
    expect(etiketMetinleri(['Stok'], HEPSI)).toEqual(['Stok'])
  })
})

describe('taslak', () => {
  it('yalnız rol, departman ve durum karşılaştırılır', () => {
    const k = kisi({ alanlar: ['Satış'] })
    expect(ayniMi(taslakYap(k), taslakYap({ ...k, alanlar: [] }))).toBe(true)
    expect(ayniMi(taslakYap(k), { ...taslakYap(k), aktif: false })).toBe(false)
    expect(ayniMi(taslakYap(k), { ...taslakYap(k), yonetici: true })).toBe(false)
  })
})

describe('yönetici', () => {
  it('Genel yönetici departmanı her zaman yönetici; ötekiler yalnız işaretle', () => {
    expect(yoneticiTahmini({ rol: 'Müdür', departman: 'Genel yönetici', aktif: true, yonetici: false })).toBe(true)
    expect(yoneticiTahmini({ rol: 'Müdür', departman: 'Satış yöneticisi', aktif: true, yonetici: false })).toBe(false)
    expect(yoneticiTahmini({ rol: 'Müdür', departman: 'Satış yöneticisi', aktif: true, yonetici: true })).toBe(true)
  })
})

describe('süzgeçler', () => {
  it('kullanıcı aramasında Türkçe büyük-küçük harf doğru eşleşir', () => {
    const l = [kisi({ id: '1', adSoyad: 'İsmail Işık' }), kisi({ id: '2', adSoyad: 'Ayşe Kaya' })]
    expect(kullaniciSuz(l, 'ismail ışık', '').map((k) => k.id)).toEqual(['1'])
    expect(kullaniciSuz(l, '', 'Müdür').map((k) => k.id)).toEqual(['1', '2'])
  })
  it('sorular türe ve inceleme durumuna göre süzülür', () => {
    const l = [soru('a', 'yanlis', false), soru('b', 'cevaplanamadi', true), soru('c', 'yanlis', true)]
    expect(soruSuz(l, '', 'bekleyen').map((x) => x.id)).toEqual(['a'])
    expect(soruSuz(l, 'yanlis', 'incelendi').map((x) => x.id)).toEqual(['c'])
    expect(soruSuz(l, '', 'hepsi')).toHaveLength(3)
  })
  it('denetim sayfa sayısı en az 1', () => {
    expect(sayfaSayisi({ toplam: 0, boyut: 20 })).toBe(1)
    expect(sayfaSayisi({ toplam: 57, boyut: 20 })).toBe(3)
    expect(sayfaSayisi({ toplam: 60, boyut: 20 })).toBe(3)
  })
})
