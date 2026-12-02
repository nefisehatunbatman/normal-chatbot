import { useEffect, useRef } from 'react'
import { yavas } from '../hareket'
import { Logo } from './Logo'

/** Yalnız şifreyle girişten sonra: logo ortadan menüdeki yerine uçar, sayfa oradan daire şeklinde açılır. */
export function GirisSahnesi({ bitti }: { bitti: () => void }) {
  const perde = useRef<HTMLDivElement>(null)
  const resim = useRef<HTMLElement>(null)
  // Sahne bir kez oynar; bitti değişse de baştan başlamaz, en günceli çağrılır.
  const son = useRef(bitti)
  useEffect(() => {
    son.current = bitti
  })
  useEffect(() => {
    const p = perde.current!,
      r = resim.current!
    const hiz = yavas()
    let iptal = false
    const kapat = () => {
      if (!iptal) {
        iptal = true
        son.current()
      }
    }
    const emniyet = setTimeout(kapat, 4500)
    const oyna = async () => {
      await r.animate(
        [
          { opacity: 0, transform: 'scale(.94)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 350 * hiz, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' },
      ).finished
      await new Promise((f) => setTimeout(f, 450 * hiz))
      if (iptal) return
      const hedef = [...document.querySelectorAll<HTMLElement>('.sol .marka .logo')]
        .find((x) => {
          const k = x.getBoundingClientRect()
          return k.width > 0 && k.left >= 0
        })
        ?.getBoundingClientRect()
      const k = r.getBoundingClientRect()
      let x = innerWidth / 2,
        y = innerHeight / 2
      if (hedef) {
        x = hedef.left + hedef.width / 2
        y = hedef.top + hedef.height / 2
        await r.animate(
          [
            { transform: 'none' },
            {
              transform: `translate(${x - k.left - k.width / 2}px, ${y - k.top - k.height / 2}px) scale(${hedef.width / k.width})`,
            },
          ],
          { duration: 820 * hiz, easing: 'cubic-bezier(.65,0,.2,1)', fill: 'forwards' },
        ).finished
      }
      if (iptal) return
      p.style.setProperty('--dx', x + 'px')
      p.style.setProperty('--dy', y + 'px')
      p.classList.add('acil')
      await p.animate(
        [{ '--delik': '0px' }, { '--delik': Math.hypot(innerWidth, innerHeight) + 'px' }] as unknown as Keyframe[],
        { duration: 800 * hiz, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' },
      ).finished
      kapat()
    }
    oyna().catch(kapat)
    addEventListener('keydown', kapat)
    return () => {
      iptal = true
      clearTimeout(emniyet)
      removeEventListener('keydown', kapat)
    }
  }, [])
  return (
    <div className="giris-sahnesi" ref={perde} onClick={bitti} aria-hidden="true">
      <Logo ref={resim} />
    </div>
  )
}
