import { useEffect, useMemo, useState } from 'react'

export const hareketAz = () => document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches
export const yavas = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--yavas')) || 1

let sonDugme: HTMLButtonElement | null = null
let nokta = { x: innerWidth / 2, y: innerHeight / 2 }
document.addEventListener(
  'click',
  (e) => {
    const hedef = e.target as Element
    sonDugme = hedef.closest('button')
    const k = (hedef.closest('label, button') ?? hedef).getBoundingClientRect()
    nokta = { x: k.left + k.width / 2, y: k.top + k.height / 2 }
  },
  true,
)

/** Basılan düğmeyi bekleyip onay işaretine çevirir. İstekten önce çağrılır, iş bitince dönen fonksiyon çalıştırılır. */
export function onayHazirla() {
  const d = sonDugme
  return () => {
    if (!d?.isConnected) return
    d.classList.add('onaylandi')
    setTimeout(() => d.classList.remove('onaylandi'), 1300)
  }
}

/** Tema basılan yerden daire şeklinde açılır. */
export function daireyle(degistir: () => void) {
  if (hareketAz() || !document.startViewTransition) return degistir()
  const kok = document.documentElement
  kok.style.setProperty('--dx', nokta.x + 'px')
  kok.style.setProperty('--dy', nokta.y + 'px')
  kok.classList.add('tema-gecis')
  document
    .startViewTransition(degistir)
    .finished.catch(() => {})
    .finally(() => kok.classList.remove('tema-gecis'))
}

const gorulen = new Set<string>()
export const hareketSifirla = () => gorulen.clear()
/** Bölüm girişten sonra ilk kez açılıyorsa sırayla gelir, sonra doğrudan görünür. */
export function useIlk(ad: string) {
  return useMemo(() => {
    if (gorulen.has(ad)) return ''
    gorulen.add(ad)
    return ' ilk'
  }, [ad])
}

/** 0'dan hedefe sayar. Son değer her durumda hedefin kendisidir. */
export function useSayan(hedef: number, oyna: boolean) {
  // Hareket yoksa ya da kapandıysa sayaç beklemeden hedefi gösterir.
  const canli = oyna && !hareketAz()
  const [v, setV] = useState(() => (canli ? 0 : hedef))
  useEffect(() => {
    if (!canli) return
    const sure = 600 * yavas()
    const bas = performance.now()
    let kare = 0
    const adim = (t: number) => {
      const o = Math.min(1, Math.max(0, (t - bas) / sure))
      setV(o === 1 ? hedef : Math.round(hedef * (1 - (1 - o) ** 3)))
      if (o < 1) kare = requestAnimationFrame(adim)
    }
    kare = requestAnimationFrame(adim)
    const son = setTimeout(() => {
      cancelAnimationFrame(kare)
      setV(hedef)
    }, sure + 200)
    return () => {
      cancelAnimationFrame(kare)
      clearTimeout(son)
    }
  }, [hedef, canli])
  return canli ? v : hedef
}
