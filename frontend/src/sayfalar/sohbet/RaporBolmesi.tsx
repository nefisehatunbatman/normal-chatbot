import type { Bicim, Cevap, Tablo as TabloTipi } from '../../api/tipler'
import { Indir } from '../../parcalar/Indir'
import { CevapGorseli } from '../../parcalar/grafik/CevapGorseli'

interface Ozellik {
  /** Seçili turun kimliği; değişince kâğıt yeniden açılır (hareket) */
  kimlik: string
  cevap: Cevap & { tablo: TabloTipi }
  taze: boolean
  indir: (c: Cevap, b: Bicim) => void
}

/** Sağdaki rapor bölmesi: seçili cevabın tablosu ve varsa grafiği. */
export function RaporBolmesi({ kimlik, cevap, taze, indir }: Ozellik) {
  const t = cevap.tablo
  return (
    <section className="rapor" aria-label="Rapor">
      <div className={`kagit${taze ? ' taze' : ''}`} key={kimlik}>
        <header>
          <h2>{t.baslik}</h2>
          <p>{t.aciklama}</p>
        </header>
        <CevapGorseli tablo={t} gorunum={cevap.gorunum} oyna={taze} />
        <footer>
          <p className="not">{t.not}</p>
          <Indir satir={t.satirlar.length} indir={(b) => indir(cevap, b)} />
        </footer>
      </div>
    </section>
  )
}
