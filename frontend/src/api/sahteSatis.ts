import { AY, grupla, sayiYaz, topla, type Baglam, type Taslak } from './sahteBaglam'
import type { Satir } from './ornekVeri'
import type { Deger } from './tipler'
import { zamanCevabi } from './sahteZaman'

/** İlk 5 müşterinin dönem net satışındaki payı; bütün, dönemin toplam net satışıdır. */
function payCevabi(satis: Satir[], donemAdi: string, bag: Baglam): Taslak {
  const { tablo } = bag
  const toplam = topla(satis, 'tutar')
  const l = grupla(satis, 'musteri')
    .map(([ad, s]) => [ad, topla(s, 'tutar')] as [string, number])
    .toSorted((a, b) => b[1] - a[1])
    .slice(0, 5)
  const ilk = l.reduce((t, [, v]) => t + v, 0)
  const yuzde = (v: number) => Math.round((v / (toplam || 1)) * 1000) / 10
  return {
    durum: 'tamam',
    gorunum: { tur: 'pay', toplam, kolon: 'Net satış (TL)', birim: 'TL' },
    hesap: bag.hesap(
      'İlk 5 müşterinin net satışı bölü dönemin toplam net satışı',
      donemAdi,
      'Satış faturaları',
      'İadeler düşüldü, KDV hariç',
    ),
    metin: `${donemAdi} döneminde ilk 5 müşteri net satışın yüzde ${sayiYaz(yuzde(ilk))} kadarını yaptı.`,
    tablo: tablo(
      'İlk 5 müşterinin payı',
      `${donemAdi}, toplam ${sayiYaz(toplam)} TL`,
      ['Müşteri', 'Net satış (TL)', 'Pay (%)'],
      l.map(([ad, v]) => [ad, v, yuzde(v)]),
    ),
  }
}

/** Satış soruları: müşteri sıralaması, iade oranı, ürün, aylık seri ve tek rakamlı toplam. */
export function satisCevabi(bag: Baglam): Taslak {
  const { t, sonTarih, veri, alanlar, yetkisiz, tablo, hesap, yil, ay, gecen, buAy, buYil, donemAdi, donem } = bag
  const olcu = t.startsWith('tutara')
    ? 'tutar'
    : t.startsWith('adede')
      ? 'adet'
      : t.startsWith('fatura')
        ? 'fatura'
        : ''
  if (!olcu && !/müşteri|iade|ürün|satış|satıl|sattı|ciro|aylık|aylara|karşılaştır/.test(t))
    return {
      durum: 'cevaplanamaz',
      metin:
        'Bu soruya veride karşılık bulamadım. Satış, müşteri, iade, stok, alış, bakiye ya da üretim hakkında sormayı deneyin.',
    }
  if (!alanlar.includes('Satış')) return yetkisiz('Satış')
  const satis = donem('satis')
  if (/(^| )pay/.test(t)) return payCevabi(satis, donemAdi, bag)
  if (olcu) {
    const deger = (s: Satir[]) =>
      olcu === 'tutar'
        ? topla(s, 'tutar')
        : olcu === 'adet'
          ? topla(s, 'miktar')
          : new Set(s.filter((x) => x.tip === 'Satış').map((x) => x.fatura)).size
    const l = grupla(satis, 'musteri')
      .map(([ad, s]) => [ad, s[0].cari, deger(s)] as Deger[])
      .toSorted((a, b) => Number(b[2]) - Number(a[2]))
      .slice(0, 5)
    const ad = { tutar: 'tutara göre', adet: 'adede göre', fatura: 'fatura sayısına göre' }[olcu]!
    return {
      durum: 'tamam',
      gorunum: { tur: 'dagilim' },
      hesap: hesap(
        {
          tutar: 'Net satış tutarı, en yüksek 5 müşteri',
          adet: 'Satılan miktar, en yüksek 5 müşteri',
          fatura: 'Satış faturası sayısı, en yüksek 5 müşteri',
        }[olcu],
        donemAdi,
        'Satış faturaları',
        olcu === 'fatura' ? 'İade faturaları sayılmadı' : 'İadeler düşüldü, KDV hariç',
      ),
      metin: `${donemAdi} döneminde ${ad} ilk 5 müşteri:`,
      tablo: tablo(
        'İlk 5 müşteri',
        `${donemAdi}, ${ad}`,
        ['Müşteri', 'Cari kodu', { tutar: 'Net satış (TL)', adet: 'Adet', fatura: 'Fatura' }[olcu]!],
        l,
      ),
    }
  }
  if (t.includes('müşteri'))
    return {
      durum: 'netlestir',
      metin: '“En çok” derken hangisini kastediyorsunuz?',
      // Sözleşme biçimi ({etiket, deger}). Gerçek çekirdekte seçenek yalnız isim netleştirmesinde gelir;
      // örnek sürüm seçenekli çizimi göstermek için ölçüyü de seçenekle sorar.
      netlestir_alani: 'olcu',
      secenekler: ['Tutara göre', 'Adede göre', 'Fatura sayısına göre'].map((s) => ({ etiket: s, deger: s })),
    }
  if (t.includes('iade')) {
    const brut = topla(
      satis.filter((s) => s.tip === 'Satış'),
      'tutar',
    )
    const iade = -topla(
      satis.filter((s) => s.tip === 'İade'),
      'tutar',
    )
    return {
      durum: 'tamam',
      hesap: hesap(
        'İade tutarı bölü iade öncesi satış tutarı',
        donemAdi,
        'Satış ve iade faturaları',
        'Tutara göre, KDV hariç',
      ),
      metin: `${donemAdi} iade oranı yüzde ${sayiYaz(brut ? (iade / brut) * 100 : 0)}. ${sayiYaz(brut)} TL satışın ${sayiYaz(iade)} TL’si iade edildi (deneme verisi).`,
    }
  }
  if (/ürün/.test(t)) {
    const l = grupla(satis, 'urun')
      .map(([ad, s]) => [ad, s[0].birim ? topla(s, 'miktar') : null, topla(s, 'tutar')] as Deger[])
      .toSorted((a, b) => Number(b[2]) - Number(a[2]))
      .slice(0, 5)
    return {
      durum: 'tamam',
      gorunum: { tur: 'dagilim', kolon: 'Net satış (TL)' },
      hesap: hesap('Net satış tutarı, en yüksek 5 ürün', donemAdi, 'Satış faturaları', 'İadeler düşüldü, KDV hariç'),
      metin: `${donemAdi} net satışına göre ilk 5 ürün:`,
      tablo: tablo(
        'En çok satan 5 ürün',
        `${donemAdi}, net satışa göre`,
        ['Ürün', 'Miktar', 'Net satış (TL)'],
        l,
        l.some((s) => s[1] == null) ? ' Birimi tanımsız ürünlerin miktarı gösterilmedi.' : '',
      ),
    }
  }
  const zaman = zamanCevabi(bag)
  if (zaman) return zaman
  // Önceki dönem aynı gün sayısıyla karşılaştırılır; yarım ay tam ayla kıyaslanmaz.
  const gun = Number(sonTarih.slice(8))
  const oncekiOn = buYil
    ? String(yil - 1)
    : buAy
      ? gecen.toISOString().slice(0, 7)
      : new Date(Date.UTC(yil, ay - 3, 1)).toISOString().slice(0, 7)
  const kes = buYil ? sonTarih.slice(5) : buAy ? sonTarih.slice(8) : null
  const onceki = veri.satis.filter((s) => {
    const d = String(s.tarih)
    return d.startsWith(oncekiOn) && (!kes || d.slice(buYil ? 5 : 8) <= kes)
  })
  const oncekiAdi = buYil
    ? `${yil - 1} aynı dönem`
    : `${AY[Number(oncekiOn.slice(5)) - 1]} ${oncekiOn.slice(0, 4)}${buAy ? ` (ilk ${gun} gün)` : ''}`
  const n = topla(satis, 'tutar')
  return {
    durum: 'tamam',
    hesap: hesap(
      'Dönemin net satış toplamı, önceki dönem aynı gün sayısıyla',
      donemAdi,
      'Satış faturaları',
      'İadeler düşüldü, KDV hariç',
    ),
    metin: `${donemAdi} net satışı ${sayiYaz(n)} TL. İadeler düşüldü (deneme verisi).`,
    // Yıl bitmeden "bu yıl" sorulunca hesap eldeki veriyle yapılır; çekirdeğin donem_kirpildi uyarısı gibi.
    uyarilar: buYil
      ? [
          {
            kod: 'donem_kirpildi',
            metin: `İstenen dönem (01.01.${yil} – 31.12.${yil}) verinin dışına taşıyor; kullanılan: 01.01.${yil} – ${sonTarih.split('-').toReversed().join('.')}.`,
          },
        ]
      : [],
    gorunum: {
      tur: 'sayi',
      etiket: `${donemAdi} net satış`,
      deger: n,
      birim: 'TL',
      onceki: { etiket: oncekiAdi, deger: topla(onceki, 'tutar') },
    },
  }
}
