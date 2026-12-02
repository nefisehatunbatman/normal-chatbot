import type { CSSProperties } from 'react'
import type { Tablo } from '../../api/tipler'
import { degerYaz, useTercih } from '../../tercih'
import { degerBicimi } from './grafik'
import { useGenislik } from './useGenislik'

const BOY = 220,
  SOL = 52,
  ALT = 26,
  UST = 10

// Zaman serisi tablosunun üstündeki sütun grafiği: ilk sütun dönem, son sayı sütunu değer.
export function ZamanGrafigi({ tablo, oyna = false }: { tablo: Tablo; oyna?: boolean }) {
  const tercih = useTercih()
  const [kutu, EN] = useGenislik<HTMLElement>()
  const yi = tablo.kolonlar.map((k) => k.tur).lastIndexOf('sayi')
  if (yi < 1 || tablo.satirlar.length < 2) return null
  const noktalar = tablo.satirlar.map((s) => ({ ad: String(s[0] ?? ''), v: Number(s[yi] ?? 0) }))
  const ust = Math.max(0, ...noktalar.map((n) => n.v))
  const alt = Math.min(0, ...noktalar.map((n) => n.v))
  const aralik = ust - alt || 1
  const yc = (v: number) => UST + (1 - (v - alt) / aralik) * (BOY - UST - ALT)
  const genis = (EN - SOL) / noktalar.length
  const kisa = new Intl.NumberFormat(tercih.sayi === 'tr' ? 'tr-TR' : 'en-US', {
    notation: 'compact',
    maximumFractionDigits: 1,
  })
  const cizgiler = [ust, (ust + alt) / 2, alt].filter((v, i, l) => l.indexOf(v) === i)
  const etiketAdim = Math.ceil(noktalar.length / Math.max(4, Math.floor((EN - SOL) / 34)))
  // Etiketlerden biri uzunsa hepsi aynı biçimde kısalır (Oca, Şub, Mar…).
  const kisalt = noktalar.some((n) => n.ad.length > 4)
  return (
    <figure ref={kutu} className={`zaman-grafik${oyna ? ' oyna' : ''}`}>
      <svg
        viewBox={`0 0 ${EN} ${BOY}`}
        role="img"
        aria-label={`${tablo.baslik}: ${noktalar.map((n) => `${n.ad} ${degerYaz(n.v, 'sayi', tercih, degerBicimi(tablo))}`).join(', ')}`}
      >
        {cizgiler.map((v) => (
          <g key={v} className="eksen">
            <line x1={SOL} x2={EN} y1={yc(v)} y2={yc(v)} />
            <text x={SOL - 8} y={yc(v) + 4} textAnchor="end">
              {kisa.format(v)}
            </text>
          </g>
        ))}
        {noktalar.map((n, i) => {
          const y = Math.min(yc(n.v), yc(0))
          const h = Math.max(1, Math.abs(yc(n.v) - yc(0)))
          return (
            <g key={i} className={n.v === ust ? 'tepe' : undefined} style={{ '--sira': i } as CSSProperties}>
              <rect x={SOL + i * genis + genis * 0.18} width={genis * 0.64} y={y} height={h} rx={3}>
                <title>{`${n.ad}: ${degerYaz(n.v, 'sayi', tercih, degerBicimi(tablo))}`}</title>
              </rect>
              {i % etiketAdim === 0 && (
                <text className="x" x={SOL + i * genis + genis / 2} y={BOY - 8} textAnchor="middle">
                  {kisalt ? n.ad.slice(0, 3) : n.ad}
                </text>
              )}
            </g>
          )
        })}
      </svg>
    </figure>
  )
}
