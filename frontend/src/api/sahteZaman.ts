import { AY, grupla, topla, type Baglam, type Taslak } from './sahteBaglam'
import type { Satir } from './ornekVeri'

const ayOf = (s: Satir) => String(s.tarih).slice(0, 7)
const aylara = (l: Satir[]) =>
  new Map(
    grupla(
      l.map((s) => ({ ...s, ay: ayOf(s) })),
      'ay',
    ).map(([a, s]) => [a, topla(s, 'tutar')]),
  )

/**
 * Aylık satış soruları. Tek yıl → sütun grafik; geçen yılla karşılaştırma → iki çizgi;
 * bütün aylar (son 24 ay) → uzun tek çizgi. Verisi olmayan ay boş kalır, sıfır yazılmaz.
 */
export function zamanCevabi(bag: Baglam): Taslak | null {
  const { t, veri, tablo, hesap, yil } = bag
  if (!/aylık|aylara|son 24 ay|son iki yıl|son 2 yıl/.test(t)) return null
  const aylar = aylara(veri.satis)

  if (/geçen yıl|karşılaştır|kıyasla/.test(t)) {
    const satirlar = AY.map((ad, i) => {
      const a = String(i + 1).padStart(2, '0')
      return [ad, aylar.get(`${yil}-${a}`) ?? null, aylar.get(`${yil - 1}-${a}`) ?? null]
    })
    return {
      durum: 'tamam',
      gorunum: { tur: 'zaman' },
      hesap: hesap(
        'Her ayın net satış toplamı, iki yıl yan yana',
        `${yil - 1} ve ${yil}`,
        'Satış faturaları',
        'Verisi olmayan ay boş bırakıldı, sıfır yazılmadı',
      ),
      metin: `${yil} ile ${yil - 1} yılının aylık net satışı:`,
      tablo: tablo('Aylık net satış, iki yıl', 'İadeler düşülmüş', ['Ay', String(yil), String(yil - 1)], satirlar),
    }
  }

  if (/son 24 ay|son iki yıl|son 2 yıl/.test(t)) {
    const sirali = [...aylar.entries()].toSorted(([a], [b]) => a.localeCompare(b)).slice(-24)
    return {
      durum: 'tamam',
      gorunum: { tur: 'zaman' },
      hesap: hesap(
        'Her ayın net satış toplamı',
        `Son ${sirali.length} ay`,
        'Satış faturaları',
        'İadeler düşüldü, KDV hariç',
      ),
      metin: `Son ${sirali.length} ayın net satışı:`,
      tablo: tablo(
        'Aylık net satış',
        `Son ${sirali.length} ay, iadeler düşülmüş`,
        ['Ay', 'Net satış (TL)'],
        sirali.map(([a, v]) => [`${AY[Number(a.slice(5)) - 1]} ${a.slice(0, 4)}`, v]),
      ),
    }
  }

  const buYil = [...aylar.entries()]
    .filter(([a]) => a.startsWith(String(yil)))
    .toSorted(([a], [b]) => a.localeCompare(b))
  return {
    durum: 'tamam',
    gorunum: { tur: 'zaman' },
    hesap: hesap(
      'Her ayın net satış toplamı',
      `${yil} yılı`,
      'Satış faturaları',
      'İadeler düşüldü, KDV hariç. Son ay tamamlanmamış olabilir',
    ),
    metin: `${yil} yılının aylık net satışı:`,
    tablo: tablo(
      'Aylık net satış',
      `${yil}, iadeler düşülmüş`,
      ['Ay', 'Net satış (TL)'],
      buYil.map(([a, v]) => [AY[Number(a.slice(5)) - 1], v]),
    ),
  }
}
