import type { Gorunum } from '../api/tipler'
import { useSayan } from '../hareket'
import { degerYaz, useTercih } from '../tercih'

type SayiGorunumu = Extract<Gorunum, { tur: 'sayi' }>

// Tek rakamlı cevap: büyük rakam, altında önceki dönemle fark.
export function SayiKarti({ g, oyna = false }: { g: SayiGorunumu; oyna?: boolean }) {
  const tercih = useTercih()
  const v = useSayan(g.deger, oyna)
  const o = g.onceki
  const fark = o && o.deger ? ((g.deger - o.deger) / Math.abs(o.deger)) * 100 : null
  const yon = fark == null ? '' : fark > 0.05 ? 'artti' : fark < -0.05 ? 'azaldi' : 'ayni'
  const yuzde =
    fark == null
      ? ''
      : Math.abs(fark).toLocaleString(tercih.sayi === 'tr' ? 'tr-TR' : 'en-US', { maximumFractionDigits: 1 })
  return (
    <div className="sayi-karti">
      <small>{g.etiket}</small>
      <b>
        {degerYaz(v, 'sayi', tercih, g.bicim)}
        {g.birim && <span> {g.birim}</span>}
      </b>
      {o && (
        <p className={yon}>
          {fark != null && (
            <em>
              {yon === 'artti' ? '▲' : yon === 'azaldi' ? '▼' : '='} %{yuzde}
            </em>
          )}
          <span>
            {o.etiket}: {degerYaz(o.deger, 'sayi', tercih, g.bicim)}
            {g.birim ? ` ${g.birim}` : ''}
          </span>
        </p>
      )}
    </div>
  )
}
