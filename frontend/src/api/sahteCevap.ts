import { baglamKur, grupla, topla, type Taslak } from './sahteBaglam'
import { satisCevabi } from './sahteSatis'

export type { Taslak } from './sahteBaglam'

/** Örnek sürümün soru cevaplayıcısı: anahtar kelimeye göre alan seçer, yetkiyi denetler. */
export async function cevapla(soru: string): Promise<Taslak> {
  if (soru.toLocaleLowerCase('tr') === 'hata') throw new Error('Sunucuya ulaşılamadı. Biraz sonra yeniden deneyin.')
  const bag = await baglamKur(soru)
  const { t, sonTarih, veri, alanlar, yetkisiz, tablo, hesap, donemAdi, donem } = bag
  // Örnek veri iki yılı kapsar; daha eski bir yıl sorulursa "veri yok" (sıfır değil, tablo da yok).
  const eskiYil = Number(/\b(20\d\d)\b/.exec(t)?.[1] ?? 0)
  if (eskiYil && eskiYil < Number(sonTarih.slice(0, 4)) - 1)
    return { durum: 'veri_yok', metin: `${eskiYil} için veri yok. Örnek veri son iki yılı kapsıyor.` }
  if (/maaş|bordro/.test(t)) return { durum: 'yetki_yok', metin: 'Maaş ve bordro bilgisi bu sistemde yanıtlanmaz.' }
  if (/bakiye|borç|borc|alacak|finans/.test(t)) {
    if (!alanlar.includes('Finans')) return yetkisiz('Finans')
    const l = veri.bakiye
      .filter((s) => s.cariTur === 'Müşteri')
      .toSorted((a, b) => Number(b.bakiye) - Number(a.bakiye))
      .slice(0, 10)
    return {
      durum: 'tamam',
      hesap: hesap(
        'Borç eksi alacak, en yüksek 10 müşteri',
        'Güncel durum',
        'Cari hareketler, yalnız müşteriler',
        'Artı bakiye müşterinin bize borcudur',
      ),
      metin: 'Bakiyesi en yüksek 10 müşteri:',
      tablo: tablo(
        'En yüksek müşteri bakiyeleri',
        'Güncel durum',
        ['Müşteri', 'Cari kodu', 'Bakiye (TL)'],
        l.map((s) => [s.cariAd, s.cari, s.bakiye]),
      ),
    }
  }
  if (/tedarikçi|satın al|alış/.test(t)) {
    if (!alanlar.includes('Satın alma')) return yetkisiz('Satın alma')
    const l = grupla(donem('alis'), 'tedarikci')
      .map(([ad, s]) => [ad, topla(s, 'tutar')] as [string, number])
      .toSorted((a, b) => b[1] - a[1])
      .slice(0, 5)
    if (!l.length) return { durum: 'tamam', metin: `${donemAdi} için alış kaydı yok.` }
    return {
      durum: 'tamam',
      gorunum: { tur: 'dagilim' },
      hesap: hesap('Net alış tutarı, en yüksek 5 tedarikçi', donemAdi, 'Alış faturaları'),
      metin: `${donemAdi} alış tutarına göre ilk tedarikçiler:`,
      tablo: tablo('En çok alış yapılan tedarikçiler', donemAdi, ['Tedarikçi', 'Alış tutarı (TL)'], l),
    }
  }
  if (/üretim/.test(t)) {
    if (!alanlar.includes('Üretim')) return yetkisiz('Üretim')
    const l = veri.uretim.filter((s) => s.durum === 'Üretimde')
    if (!l.length) return { durum: 'tamam', metin: 'Devam eden üretim emri yok.' }
    return {
      durum: 'tamam',
      hesap: hesap('Durumu Üretimde olan emirler', 'Güncel durum', 'Üretim emirleri'),
      metin: `Devam eden ${l.length} üretim emri var:`,
      tablo: tablo(
        'Devam eden üretim emirleri',
        'Güncel durum',
        ['Emir no', 'Ürün', 'Termin', 'Miktar'],
        l.map((s) => [s.no, s.urun, s.termin, s.miktar]),
      ),
    }
  }
  if (/stok|hareketsiz/.test(t)) {
    if (!alanlar.includes('Stok')) return yetkisiz('Stok')
    if (/hareketsiz|hareket görmeyen/.test(t)) {
      const sinir = new Date(Date.parse(sonTarih) - 90 * 864e5).toISOString().slice(0, 10)
      const l = veri.stok
        .filter((s) => String(s.sonHareket) <= sinir)
        .toSorted((a, b) => Number(b.miktar) - Number(a.miktar))
      return {
        durum: 'tamam',
        hesap: hesap(
          'Son giriş ya da çıkışı 90 günden eski ürünler',
          'Son 90 gün',
          'Stok hareketleri',
          '90 gün bugünden değil, verinin son tarihinden sayıldı',
        ),
        metin: `Son 90 günde hareket görmeyen ${l.length} ürün var:`,
        tablo: tablo(
          'Hareketsiz stoklar',
          'Son 90 gün, eldeki miktara göre',
          ['Ürün', 'Son hareket', 'Eldeki miktar'],
          l.map((s) => [s.urun, s.sonHareket, s.miktar]),
        ),
      }
    }
    const l = veri.stok.toSorted((a, b) => Number(a.miktar) - Number(b.miktar)).slice(0, 10)
    return {
      durum: 'tamam',
      hesap: hesap('Girişler eksi çıkışlar, en düşük 10 ürün', 'Güncel durum', 'Stok hareketleri'),
      metin: 'Eldeki miktarı en düşük 10 ürün:',
      tablo: tablo(
        'En düşük stoklar',
        'Güncel durum',
        ['Ürün', 'Depo', 'Miktar'],
        l.map((s) => [s.urun, s.depo, s.miktar]),
      ),
    }
  }
  return satisCevabi(bag)
}
