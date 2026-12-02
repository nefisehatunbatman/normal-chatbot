import { useLayoutEffect, useRef, type UIEvent } from 'react'

export function useAkisKaydirma(turlar: readonly unknown[]) {
  const akis = useRef<HTMLDivElement>(null)
  const altiIzle = useRef(true)

  useLayoutEffect(() => {
    if (altiIzle.current && akis.current) akis.current.scrollTop = akis.current.scrollHeight
  }, [turlar])

  const kaydirildi = ({ currentTarget: el }: UIEvent<HTMLDivElement>) => {
    altiIzle.current = el.scrollHeight - el.scrollTop - el.clientHeight <= 2
  }
  const altaDon = () => {
    altiIzle.current = true
  }

  return { akis, kaydirildi, altaDon }
}
