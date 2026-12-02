import type { CSSProperties } from 'react'
import type { Tablo } from '../../api/tipler'
import { degerYaz, useTercih } from '../../tercih'
import { degerBicimi, payParcalari, yuzdeYaz } from './grafik'

// Yüzde yazısı bu paydan dar bloklara sığmaz; o değer gösterge ve tabloda kalır.
const YAZI_SIGAR = 9

/**
 * Pay: bir bütünün parçaları tek çubukta, en fazla 5 parça ve "Diğer".
 * Daire grafik yerine bu kullanılır: yan yana bloklar daha doğru kıyaslanır, dar ekranda da okunur.
 */
export function PayCubugu({
  tablo,
  toplam,
  kolon,
  birim,
}: {
  tablo: Tablo
  toplam: number
  kolon?: string
  birim?: string
}) {
  const tercih = useTercih()
  const tr = tercih.sayi === 'tr'
  const parcalar = payParcalari(tablo, toplam, kolon)
  const bicim = degerBicimi(tablo, kolon)
  if (parcalar.length < 2) return null
  const tutar = (v: number) => `${degerYaz(v, 'sayi', tercih, bicim)}${birim ? ` ${birim}` : ''}`
  const ozet = parcalar.map((p) => `${p.ad} ${yuzdeYaz(p.pay, tr)}`).join(', ')
  return (
    <figure className="pay-cubugu" role="img" aria-label={`${tablo.baslik}: ${ozet}`}>
      <div className="parcalar" aria-hidden="true">
        {parcalar.map((p, i) => (
          <span
            key={p.ad + i}
            className={`parca${p.diger ? ' diger' : ` r${i + 1}`}`}
            style={{ '--pay': p.pay } as CSSProperties}
            title={`${p.ad}: ${tutar(p.v)}, ${yuzdeYaz(p.pay, tr)}`}
          >
            {p.pay >= YAZI_SIGAR && yuzdeYaz(p.pay, tr)}
          </span>
        ))}
      </div>
      <ul className="gosterge" aria-hidden="true">
        {parcalar.map((p, i) => (
          <li key={p.ad + i}>
            <i className={p.diger ? 'diger' : `r${i + 1}`} />
            <span>{p.ad}</span>
            <small>
              {tutar(p.v)}
              {p.pay < YAZI_SIGAR && `, ${yuzdeYaz(p.pay, tr)}`}
            </small>
          </li>
        ))}
      </ul>
    </figure>
  )
}
