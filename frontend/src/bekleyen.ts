import { useEffect, useState } from 'react'
import { api } from './api'

// İncelenmeyi bekleyen karşılanamayan soru ve yanlış bildirimi sayısı; yalnız sistem yöneticisi için.
export const BEKLEYEN_DEGISTI = 'bekleyen-degisti'

export function useBekleyen(yonetici: boolean) {
  const [sayi, setSayi] = useState(0)
  useEffect(() => {
    if (!yonetici) return
    let iptal = false
    const getir = () =>
      api
        .karsilanamayanlar()
        .then((l) => {
          if (!iptal) setSayi(l.filter((s) => !s.incelendi).length)
        })
        .catch(() => {
          /* sayı gösterilemezse rozet boş kalır */
        })
    getir()
    const z = setInterval(getir, 60_000)
    addEventListener(BEKLEYEN_DEGISTI, getir)
    addEventListener('hashchange', getir)
    return () => {
      iptal = true
      clearInterval(z)
      removeEventListener(BEKLEYEN_DEGISTI, getir)
      removeEventListener('hashchange', getir)
    }
  }, [yonetici])
  return yonetici ? sayi : 0
}

export const rozetMetni = (n: number) => `${n} incelenmeyi bekliyor`
