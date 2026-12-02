import { describe, expect, it } from 'vitest'
import { hataMetni, SistemYogun } from './hata'
import { sinirli } from './parcalar/Indir'
import { degerYaz, tarihYaz, VARSAYILAN } from './tercih'
import { ADRESLER, bolumAl } from './yol'

describe('tarih ve sayı yazımı', () => {
  it('tarihi tercih edilen biçimde yazar', () => {
    expect(tarihYaz('2026-11-24', 'gun.ay.yil')).toBe('24.11.2026')
    expect(tarihYaz('2026-11-24T10:00:00Z', 'gun/ay/yil')).toBe('24/11/2026')
    expect(tarihYaz('2026-11-24', 'yil-ay-gun')).toBe('2026-11-24')
    expect(tarihYaz('tarih değil', 'gun.ay.yil')).toBe('tarih değil')
  })
  it('boş değer tire, sayı Türkçe biçimde yazılır', () => {
    expect(degerYaz(null, 'sayi', VARSAYILAN)).toBe('—')
    expect(degerYaz(1234.567, 'sayi', VARSAYILAN)).toBe('1.234,57')
    expect(degerYaz(1234.5, 'sayi', { ...VARSAYILAN, sayi: 'en' })).toBe('1,234.5')
  })
  it('ölçü türüne göre: oran yüzde, tutar TL ve 2 ondalık, miktar 3 ondalık, sayım tam sayı', () => {
    const tr = VARSAYILAN
    const en = { ...VARSAYILAN, sayi: 'en' as const }
    expect(degerYaz(0.1234, 'sayi', tr, 'oran')).toBe('%12,34')
    expect(degerYaz(0.1234, 'sayi', en, 'oran')).toBe('12.34%')
    expect(degerYaz(-0.05, 'sayi', tr, 'oran')).toBe('-%5')
    expect(degerYaz(1, 'sayi', tr, 'oran')).toBe('%100')
    expect(degerYaz(264900, 'sayi', tr, 'tutar')).toBe('264.900,00 TL')
    expect(degerYaz(1204330.75, 'sayi', en, 'tutar')).toBe('1,204,330.75 TL')
    expect(degerYaz(125.5, 'sayi', tr, 'miktar')).toBe('125,5')
    expect(degerYaz(0.125, 'sayi', tr, 'miktar')).toBe('0,125')
    expect(degerYaz(42, 'sayi', tr, 'sayi')).toBe('42')
    expect(degerYaz(0, 'sayi', tr, 'tutar')).toBe('0,00 TL') // hareket yok = 0, tire değil
    expect(degerYaz(null, 'sayi', tr, 'oran')).toBe('—') // bölen yok
  })
})

describe('indirme sınırı', () => {
  it('PDF ve Word 2000 satırı aşınca kapanır; Excel ve CSV açık kalır', () => {
    expect(sinirli('pdf', 2000)).toBe(false)
    expect(sinirli('pdf', 2001)).toBe(true)
    expect(sinirli('docx', 5000)).toBe(true)
    expect(sinirli('xlsx', 5000)).toBe(false)
    expect(sinirli('csv', 5000)).toBe(false)
  })
})

describe('hata metni', () => {
  it('bilinen hatanın mesajını, bilinmeyende genel metni verir', () => {
    expect(hataMetni(new SistemYogun('Sistem yoğun'))).toBe('Sistem yoğun')
    expect(hataMetni('düz metin')).toMatch(/Beklenmeyen bir hata/)
  })
})

describe('adresler', () => {
  it('menü adları adrese, adres bölüme çevrilir', () => {
    expect(ADRESLER['Raporlar ve Veri İndirme']).toBe('raporlar-veri')
    expect(bolumAl('raporlar-gecmis')).toBe('gecmis')
    expect(bolumAl('sohbet')).toBe('')
  })
})
