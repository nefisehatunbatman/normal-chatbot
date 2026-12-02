import type { SayiBicimi, Tablo as TabloTipi } from '../api/tipler'
import type { CSSProperties } from 'react'
import { useSayan } from '../hareket'
import { degerYaz, useTercih } from '../tercih'

function Sayan({ deger, oyna, bicim }: { deger: number; oyna: boolean; bicim?: SayiBicimi }) {
  const v = useSayan(deger, oyna)
  return degerYaz(v, 'sayi', useTercih(), bicim)
}

/**
 * Cevap tablosu. Son sütun sayıysa hücrede küçük çubuk çizilir.
 * Üstünde grafik varken çubuklar kapatılır (cubuksuz); aynı bilgi iki kez çizilmez.
 */
export function Tablo({
  tablo,
  oyna = false,
  cubuksuz = false,
}: {
  tablo: TabloTipi
  oyna?: boolean
  cubuksuz?: boolean
}) {
  const tercih = useTercih()
  const son = tablo.kolonlar.length - 1
  const degerler = tablo.satirlar.map((s) => s[son])
  const cubuklu = !cubuksuz && tablo.kolonlar[son]?.tur === 'sayi' && degerler.every((v) => v == null || Number(v) >= 0)
  const max = cubuklu ? Math.max(0, ...degerler.map((v) => Number(v ?? 0))) : 0
  const sinif = (i: number) => (tablo.kolonlar[i].tur === 'sayi' ? 'sayi' : '')
  return (
    <div className="sar">
      <table>
        <thead>
          <tr>
            {tablo.kolonlar.map((k, i) => (
              <th key={i} scope="col" className={sinif(i)}>
                {k.ad}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {tablo.satirlar.map((s, n) => (
            <tr key={n} style={{ '--sira': Math.min(n, 14) } as CSSProperties}>
              {s.map((v, i) =>
                i === son && cubuklu ? (
                  <td key={i} className="sayi cubuklu">
                    <i style={{ width: max ? `${(Number(v ?? 0) / max) * 100}%` : 0 }} />
                    <b>
                      {oyna && typeof v === 'number' ? (
                        <Sayan deger={v} oyna bicim={tablo.kolonlar[i].bicim} />
                      ) : (
                        degerYaz(v, 'sayi', tercih, tablo.kolonlar[i].bicim)
                      )}
                    </b>
                  </td>
                ) : (
                  <td key={i} className={sinif(i)}>
                    {degerYaz(v, tablo.kolonlar[i].tur, tercih, tablo.kolonlar[i].bicim)}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
