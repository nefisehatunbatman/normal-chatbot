import type { CSSProperties } from 'react'
import type { Tablo } from '../../api/tipler'
import { degerYaz, useTercih } from '../../tercih'
import { degerBicimi, siraliNoktalar } from './grafik'

/**
 * Dağılım: büyükten küçüğe yatay çubuk. Uzun ürün ve müşteri adları solda tam okunur,
 * değer çubuğun ucunda yazar. Tek renk; en büyük çubuk koyu.
 */
export function CubukGrafigi({ tablo, kolon, oyna = false }: { tablo: Tablo; kolon?: string; oyna?: boolean }) {
  const tercih = useTercih()
  const noktalar = siraliNoktalar(tablo, kolon)
  const bicim = degerBicimi(tablo, kolon)
  if (noktalar.length < 2) return null
  const ust = Math.max(...noktalar.map((n) => n.v), 0) || 1
  const ozet = noktalar.map((n) => `${n.ad} ${degerYaz(n.v, 'sayi', tercih, bicim)}`).join(', ')
  return (
    <figure className={`cubuk-grafik${oyna ? ' oyna' : ''}`} role="img" aria-label={`${tablo.baslik}: ${ozet}`}>
      <ol aria-hidden="true">
        {noktalar.map((n, i) => {
          const oran = Math.max(0, n.v) / ust
          return (
            <li
              key={n.ad + i}
              className={i === 0 ? 'tepe' : undefined}
              title={`${n.ad}: ${degerYaz(n.v, 'sayi', tercih, bicim)}`}
              style={{ '--sira': i, '--oran': oran } as CSSProperties}
            >
              <span className="ad">{n.ad}</span>
              <span className="iz">
                <i />
                <b>{degerYaz(n.v, 'sayi', tercih, bicim)}</b>
              </span>
            </li>
          )
        })}
      </ol>
    </figure>
  )
}
