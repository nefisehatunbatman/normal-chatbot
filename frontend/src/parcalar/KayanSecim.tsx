import { useLayoutEffect, useRef } from 'react'

/** Seçili satırın zemini eski satırdan yenisine kayar. */
export function KayanSecim() {
  const el = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const s = el.current!
    const hedef = s.parentElement!.querySelector<HTMLElement>('[aria-current]')
    if (!hedef) {
      s.style.opacity = '0'
      s.dataset.hazir = ''
      return
    }
    const ilk = !s.dataset.hazir
    if (ilk) s.style.transition = 'none'
    s.style.opacity = '1'
    s.style.height = hedef.offsetHeight + 'px'
    s.style.transform = `translateY(${hedef.offsetTop}px)`
    if (ilk) {
      void s.offsetHeight
      s.style.transition = ''
      s.dataset.hazir = '1'
    }
  })
  return <span className="kayan" ref={el} aria-hidden="true" />
}
