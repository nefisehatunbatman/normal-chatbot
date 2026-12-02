import { marka } from '../../marka'
import { Ikon } from '../../parcalar/Ikon'

/** Sohbet ekranının üst şeridi: telefonda sohbet listesini açan düğme, ürün adı, Veri indir bağlantısı. */
export function UstSerit({ panelAc }: { panelAc: () => void }) {
  return (
    <div className="ust">
      <button
        aria-label="Sohbet listesini aç"
        onClick={(e) => {
          e.stopPropagation()
          panelAc()
        }}
      >
        <Ikon ad="liste" />
      </button>
      {marka.urun}
      <a className="veri-dugme ust-veri" href="#raporlar-veri" onClick={(e) => e.stopPropagation()}>
        <Ikon ad="indir" />
        Veri indir
      </a>
    </div>
  )
}
