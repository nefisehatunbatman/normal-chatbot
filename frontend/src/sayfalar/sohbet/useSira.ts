import { useEffect, useState } from 'react'
import { api } from '../../api'

const ARALIK = 1500

/**
 * Bekleyen sorunun kuyruktaki yerini 1,5 saniyede bir sorar.
 * null: bilinmiyor ya da bekleyen soru yok; 0: soru çalışıyor.
 */
export function useSira(istekId: string | null) {
  const [sonuc, setSonuc] = useState<{ id: string; sira: number | null } | null>(null)
  useEffect(() => {
    if (!istekId) return
    let bitti = false
    const sor = () =>
      api
        .sira(istekId)
        .then((s) => {
          if (!bitti) setSonuc({ id: istekId, sira: s })
        })
        .catch(() => {
          /* sıra alınamazsa "Cevap hazırlanıyor" yazar */
        })
    sor()
    const z = setInterval(sor, ARALIK)
    return () => {
      bitti = true
      clearInterval(z)
    }
  }, [istekId])
  // Eski sorunun sırası yeni soruda görünmez.
  return sonuc && sonuc.id === istekId ? sonuc.sira : null
}
