import { marka } from '../../marka'
import { Ikon } from '../../parcalar/Ikon'

/** Sohbet ekranının üst şeridi: telefonda sohbet listesini açan düğme ve ürün adı. */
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
    </div>
  )
}
