import type { Deger } from './tipler'
import type { Kaynak } from './veriTipleri'

export type Satir = Record<string, Deger>
interface Paket {
  sonTarih: string
  kaynaklar: Kaynak[]
  veri: Record<string, Satir[]>
}

let soz: Promise<Paket> | undefined
export function ornekVeri(): Promise<Paket> {
  return (soz ??= yukle().catch((e) => {
    soz = undefined
    throw e
  }))
}

async function yukle(): Promise<Paket> {
  const yanit = await fetch(import.meta.env.BASE_URL + 'ornek-veri.json')
  if (!yanit.ok) throw new Error('Örnek veri yüklenemedi.')
  const p = (await yanit.json()) as {
    sonTarih: string
    kaynaklar: Kaynak[]
    veri: Record<string, { sutun: string[]; satir: Deger[][] }>
  }
  return {
    ...p,
    veri: Object.fromEntries(
      Object.entries(p.veri).map(([k, t]) => [
        k,
        t.satir.map((s) => Object.fromEntries(t.sutun.map((c, i) => [c, s[i]]))),
      ]),
    ),
  }
}
