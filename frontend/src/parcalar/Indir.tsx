import { SATIR_SINIRI, SINIRLI_BICIMLER, type Bicim } from '../api/tipler'
import { useTercih } from '../tercih'

const BICIMLER: [Bicim, string][] = [
  ['xlsx', 'Excel'],
  ['csv', 'CSV'],
  ['pdf', 'PDF'],
  ['docx', 'Word'],
  ['png', 'PNG'],
]
export const sinirli = (b: Bicim, satir: number) => SINIRLI_BICIMLER.includes(b) && satir > SATIR_SINIRI
export const SINIR_METNI = `PDF ve Word en fazla ${SATIR_SINIRI.toLocaleString('tr-TR')} satır alır. Excel ya da CSV seçin.`

export function Indir({ indir, satir }: { indir: (b: Bicim) => void; satir: number }) {
  const { bicim } = useTercih()
  const sirali = BICIMLER.toSorted(
    (a, b) =>
      Number(sinirli(a[0], satir)) - Number(sinirli(b[0], satir)) || Number(b[0] === bicim) - Number(a[0] === bicim),
  )
  return (
    <div className="bicim">
      {sirali.map(([b, ad], i) => {
        const kapali = sinirli(b, satir)
        return (
          <button key={b} disabled={kapali} title={kapali ? SINIR_METNI : undefined} onClick={() => indir(b)}>
            {i ? ad : `${ad} indir`}
          </button>
        )
      })}
    </div>
  )
}
