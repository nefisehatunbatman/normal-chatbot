import { useState, type ReactNode } from 'react'
import type { Gorunum, Tablo as TabloTipi } from '../../api/tipler'
import { Tablo } from '../Tablo'
import { CizgiGrafigi } from './CizgiGrafigi'
import { CubukGrafigi } from './CubukGrafigi'
import { payParcalari, siraliNoktalar, zamanBicimi, zamanSerileri } from './grafik'
import { HalkaGrafigi } from './HalkaGrafigi'
import { PayCubugu } from './PayCubugu'
import { ZamanGrafigi } from './ZamanGrafigi'

type Secenek = [ad: string, cizim: ReactNode]

/**
 * Görünüm işaretine göre seçilebilecek grafikler; ilk seçenek varsayılandır.
 * Çizilecek en az iki nokta yoksa boş döner: grafik de seçim düğmeleri de çıkmaz.
 */
function secenekler(g: Gorunum | undefined, t: TabloTipi, oyna: boolean): Secenek[] {
  if (g?.tur === 'zaman' && zamanSerileri(t).seriler.length && t.satirlar.length > 1)
    return [
      [
        'Grafik',
        zamanBicimi(t) === 'sutun' ? (
          <ZamanGrafigi key="sutun" tablo={t} oyna={oyna} />
        ) : (
          <CizgiGrafigi key="cizgi" tablo={t} />
        ),
      ],
    ]
  if (g?.tur === 'dagilim' && siraliNoktalar(t, g.kolon).length > 1)
    return [['Grafik', <CubukGrafigi key="cubuk" tablo={t} kolon={g.kolon} oyna={oyna} />]]
  if (g?.tur === 'pay' && payParcalari(t, g.toplam, g.kolon).length > 1) {
    const o = { tablo: t, toplam: g.toplam, kolon: g.kolon, birim: g.birim }
    return [
      ['Halka', <HalkaGrafigi key="halka" {...o} />],
      ['Çubuk', <PayCubugu key="pay" {...o} />],
    ]
  }
  return []
}

/**
 * Cevabın tablosu ve varsa grafiği. Grafik her zaman tablonun üstünde, tablo hiç kaybolmaz;
 * grafik varken tablo çubuksuz, sade rakamdır.
 * Kullanıcı grafik biçimini (pay için Halka ya da Çubuk) seçebilir; "Tablo" grafiği gizler.
 */
export function CevapGorseli({
  tablo,
  gorunum,
  oyna = false,
}: {
  tablo: TabloTipi
  gorunum?: Gorunum
  oyna?: boolean
}) {
  const [secili, setSecili] = useState(0)
  const liste = secenekler(gorunum, tablo, oyna)
  const yalnizTablo = secili >= liste.length
  return (
    <>
      {liste.length > 0 && (
        <div className="gorunum-sec" role="group" aria-label="Görünüm">
          {[...liste.map(([ad]) => ad), 'Tablo'].map((ad, i) => (
            <button key={ad} type="button" aria-pressed={secili === i} onClick={() => setSecili(i)}>
              {ad}
            </button>
          ))}
        </div>
      )}
      {!yalnizTablo && liste[secili][1]}
      {/* Grafik görünürken tablo sade kalır; grafik gizlenince tablodaki çubuklar geri gelir. */}
      <Tablo tablo={tablo} oyna={oyna} cubuksuz={!yalnizTablo} />
    </>
  )
}
