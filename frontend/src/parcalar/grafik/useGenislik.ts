import { useEffect, useRef, useState } from 'react'

/**
 * Öğenin gerçek genişliği. SVG çizim alanı bu genişlikte tutulur;
 * böylece telefonda yazılar küçülmez, geniş ekranda grafik bulanıklaşmaz.
 */
export function useGenislik<T extends HTMLElement>(enAz = 280, baslangic = 640) {
  const kutu = useRef<T>(null)
  const [en, setEn] = useState(baslangic)
  useEffect(() => {
    const k = kutu.current
    if (!k) return
    const g = new ResizeObserver(([e]) => setEn(Math.max(enAz, Math.round(e.contentRect.width))))
    g.observe(k)
    return () => g.disconnect()
  }, [enAz])
  return [kutu, en] as const
}
