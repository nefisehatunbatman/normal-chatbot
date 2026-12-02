import { useEffect, useRef, useState } from 'react'
import { Ikon } from './Ikon'

export function YazmaKutusu({
  kilitli,
  gonder,
  durdur,
}: {
  kilitli: boolean
  gonder: (s: string) => void
  durdur?: () => void
}) {
  const [metin, setMetin] = useState('')
  const alan = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    const a = alan.current!
    a.style.height = '40px'
    a.style.height = Math.min(a.scrollHeight, 140) + 'px'
  }, [metin])
  const yolla = () => {
    if (kilitli || !metin.trim()) return
    gonder(metin.trim())
    setMetin('')
  }
  return (
    <form
      className={kilitli ? 'yaz kilit' : 'yaz'}
      onSubmit={(e) => {
        e.preventDefault()
        yolla()
      }}
    >
      <textarea
        ref={alan}
        rows={1}
        value={metin}
        disabled={kilitli}
        placeholder="ERP hakkında bir soru sorun"
        aria-label="Soru"
        onChange={(e) => setMetin(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault()
            yolla()
          }
        }}
      />
      {kilitli && durdur ? (
        <button type="button" className="durdur" onClick={durdur}>
          Durdur
        </button>
      ) : (
        <button aria-label="Gönder" disabled={kilitli || !metin.trim()}>
          <Ikon ad="gonder" />
        </button>
      )}
    </form>
  )
}
