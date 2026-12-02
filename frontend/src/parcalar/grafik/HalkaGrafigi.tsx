import type { Tablo } from '../../api/tipler'
import { degerYaz, useTercih } from '../../tercih'
import { degerBicimi, kisaSayi, payParcalari, yuzdeYaz } from './grafik'

const R = 70
const KALINLIK = 22
// Dilimler arasında yüzey renginde ince boşluk (yüzde olarak, çevrenin 100 birimi üzerinden).
const BOSLUK = 0.6

/**
 * Pay için halka (daire) grafik: en fazla 5 dilim ve "Diğer", saat 12'den saat yönünde, büyükten küçüğe.
 * Ortada ilk parçaların toplam payı. Yüzdeler göstergede yazar; dilim üzerinde sayı yoktur.
 */
export function HalkaGrafigi({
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
  const adli = parcalar.filter((p) => !p.diger)
  const diger = parcalar.length > adli.length
  const adliPay = adli.reduce((t, p) => t + p.pay, 0)
  const butun = parcalar.reduce((t, p) => t + p.v, 0)
  const ozet = parcalar.map((p) => `${p.ad} ${yuzdeYaz(p.pay, tr)}`).join(', ')
  // Her dilimin başladığı nokta: kendinden önceki dilimlerin payları toplamı.
  const baslar = parcalar.map((_, i) => parcalar.slice(0, i).reduce((t, p) => t + p.pay, 0))
  return (
    <figure className="halka" role="img" aria-label={`${tablo.baslik}: ${ozet}`}>
      <svg viewBox="0 0 180 180" aria-hidden="true">
        <g transform="rotate(-90 90 90)">
          {parcalar.map((p, i) => {
            const uzunluk = Math.max(0.4, p.pay - (parcalar.length > 1 ? BOSLUK : 0))
            return (
              <circle
                key={p.ad + i}
                className={p.diger ? 'diger' : `r${i + 1}`}
                cx={90}
                cy={90}
                r={R}
                pathLength={100}
                strokeWidth={KALINLIK}
                strokeDasharray={`${uzunluk} ${100 - uzunluk}`}
                strokeDashoffset={-baslar[i]}
              >
                <title>{`${p.ad}: ${tutar(p.v)}, ${yuzdeYaz(p.pay, tr)}`}</title>
              </circle>
            )
          })}
        </g>
        <text className="orta-deger" x={90} y={diger ? 92 : 96} textAnchor="middle">
          {diger ? yuzdeYaz(adliPay, tr) : `${kisaSayi(tr).format(butun)}${birim ? ` ${birim}` : ''}`}
        </text>
        <text className="orta-etiket" x={90} y={diger ? 112 : 116} textAnchor="middle">
          {diger ? `ilk ${adli.length} kaydın payı` : 'toplam'}
        </text>
      </svg>
      <ul className="gosterge" aria-hidden="true">
        {parcalar.map((p, i) => (
          <li key={p.ad + i}>
            <i className={p.diger ? 'diger' : `r${i + 1}`} />
            <span>{p.ad}</span>
            <small>
              <b>{yuzdeYaz(p.pay, tr)}</b> {tutar(p.v)}
            </small>
          </li>
        ))}
      </ul>
    </figure>
  )
}
