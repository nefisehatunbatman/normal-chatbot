import { useState, type KeyboardEvent, type PointerEvent } from 'react'
import type { Tablo } from '../../api/tipler'
import { degerYaz, useTercih } from '../../tercih'
import { degerBicimi, donemKisalt, eksen, kisaSayi, zamanSerileri } from './grafik'
import { useGenislik } from './useGenislik'

const BOY = 240
const SOL = 52
const SAG = 16
const UST = 12
const ALT = 26
const sonNokta = (d: (number | null)[]) => d.findLastIndex((v) => v != null)

/**
 * Uzun zaman serisi ya da birden çok seri (bu yıl ve geçen yıl). 2px çizgi, uçta nokta,
 * imleçle ya da ok tuşlarıyla dönem seçilince o dönemdeki bütün serilerin değeri görünür.
 */
export function CizgiGrafigi({ tablo }: { tablo: Tablo }) {
  const tercih = useTercih()
  const [kutu, EN] = useGenislik<HTMLElement>()
  const [secili, setSecili] = useState<number | null>(null)
  const { donemler, seriler } = zamanSerileri(tablo)
  const n = donemler.length
  if (n < 2 || !seriler.length) return null

  const hepsi = seriler.flatMap((s) => s.degerler.filter((v): v is number => v != null))
  const { ust, adimlar } = eksen(Math.max(0, ...hepsi))
  const x = (i: number) => SOL + (i * (EN - SOL - SAG)) / (n - 1)
  const y = (v: number) => UST + (1 - v / ust) * (BOY - UST - ALT)
  const kisa = kisaSayi(tercih.sayi === 'tr')
  const yaz = (v: number | null) => (v == null ? '—' : degerYaz(v, 'sayi', tercih, degerBicimi(tablo)))
  const etiketAdim = Math.ceil(n / Math.max(3, Math.floor((EN - SOL) / 52)))
  const kisalt = donemler.some((d) => d.length > 4)
  const tek = seriler.length === 1
  // Son dönem her zaman yazılır; bir önceki yazıya çok yakınsa o yazı atlanır, üst üste binmez.
  const etiketVar = (i: number) =>
    i === n - 1 || (i % etiketAdim === 0 && (n - 1 - i >= Math.ceil(etiketAdim / 2) || etiketAdim === 1))

  // Boş hücrede çizgi kopar; değer uydurulup birleştirilmez.
  const yol = (d: (number | null)[]) =>
    d.map((v, i) => (v == null ? '' : `${i && d[i - 1] != null ? 'L' : 'M'}${x(i)},${y(v)}`)).join('')

  const sec = (e: PointerEvent<HTMLDivElement>) => {
    const k = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - k.left) / k.width) * EN
    setSecili(Math.min(n - 1, Math.max(0, Math.round(((px - SOL) / (EN - SOL - SAG)) * (n - 1)))))
  }
  const tus = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.preventDefault()
    const yon = e.key === 'ArrowLeft' ? -1 : 1
    setSecili((s) => Math.min(n - 1, Math.max(0, (s ?? n - 1) + yon)))
  }
  const ozet = seriler.map((s) => `${s.ad}: ${s.degerler.map((v, i) => `${donemler[i]} ${yaz(v)}`).join(', ')}`)

  return (
    <figure ref={kutu} className={`cizgi-grafik${tek ? ' tek' : ''}`}>
      {!tek && (
        <ul className="gosterge">
          {seriler.map((s, i) => (
            <li key={s.ad}>
              <i className={`s${i + 1}`} />
              {s.ad}
            </li>
          ))}
        </ul>
      )}
      <div className="cizim">
        <svg viewBox={`0 0 ${EN} ${BOY}`} role="img" aria-label={`${tablo.baslik}. ${ozet.join('. ')}`}>
          {adimlar.map((v) => (
            <g key={v} className="eksen">
              <line x1={SOL} x2={EN - SAG} y1={y(v)} y2={y(v)} />
              <text x={SOL - 8} y={y(v) + 4} textAnchor="end">
                {kisa.format(v)}
              </text>
            </g>
          ))}
          {donemler.map((d, i) =>
            etiketVar(i) ? (
              <text key={d + i} className="x" x={x(i)} y={BOY - 8} textAnchor={i === n - 1 ? 'end' : 'middle'}>
                {donemKisalt(d, kisalt)}
              </text>
            ) : null,
          )}
          {secili != null && <line className="imlec" x1={x(secili)} x2={x(secili)} y1={UST} y2={BOY - ALT} />}
          {seriler.map((s, i) => {
            const son = sonNokta(s.degerler)
            return (
              <g key={s.ad} className={`seri s${i + 1}`}>
                <path d={yol(s.degerler)} />
                {son >= 0 && <circle cx={x(son)} cy={y(s.degerler[son] as number)} r={4} />}
                {secili != null && s.degerler[secili] != null && (
                  <circle className="secili" cx={x(secili)} cy={y(s.degerler[secili] as number)} r={4} />
                )}
              </g>
            )
          })}
        </svg>
        {/* Dönem seçici: imleçle ya da ok tuşlarıyla dönem seçilir, değerler aşağıdaki kutuda okunur. */}
        <div
          className="dokunma"
          role="slider"
          tabIndex={0}
          aria-label="Dönem seçin"
          aria-valuemin={0}
          aria-valuemax={n - 1}
          aria-valuenow={secili ?? n - 1}
          aria-valuetext={donemler[secili ?? n - 1]}
          onPointerMove={sec}
          onPointerLeave={() => setSecili(null)}
          onFocus={() => setSecili(n - 1)}
          onBlur={() => setSecili(null)}
          onKeyDown={tus}
        />
      </div>
      {secili != null && (
        <div
          className="ipucu"
          role="status"
          style={{ left: `${(x(secili) / EN) * 100}%`, ['--yon' as string]: secili > n / 2 ? '-100%' : '0%' }}
        >
          <small>{donemler[secili]}</small>
          {seriler.map((s, i) => (
            <p key={s.ad}>
              {!tek && <i className={`s${i + 1}`} />}
              <b>{yaz(s.degerler[secili])}</b>
              {!tek && <span>{s.ad}</span>}
            </p>
          ))}
        </div>
      )}
    </figure>
  )
}
