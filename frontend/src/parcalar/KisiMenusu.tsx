import { useEffect, useRef, useState } from 'react'
import type { Kullanici } from '../api/tipler'
import { rozetMetni, useBekleyen } from '../bekleyen'
import { Ikon } from './Ikon'

interface Ozellik {
  kullanici: Kullanici | null
  /** Menüden seçilen sayfa ("Hesabım") ya da "Çıkış". */
  sayfa: (ad: string) => void
}

/** Sol menünün altındaki kullanıcı bilgisi ve açılır menü: Hesabım, yalnızca yöneticiye Yönetim Paneli,
 * Çıkış. Sohbet, Hesabım ve Yönetim Paneli'nde aynı bileşen; dışarı tıklayınca ya da Escape ile kapanır. */
export function KisiMenusu({ kullanici, sayfa }: Ozellik) {
  const [menu, setMenu] = useState(false)
  const bekleyen = useBekleyen(!!kullanici?.yonetici)
  const kisi = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menu) return
    const disari = (e: MouseEvent) => {
      if (!kisi.current?.contains(e.target as Node)) setMenu(false)
    }
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenu(false)
    }
    document.addEventListener('click', disari)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('click', disari)
      document.removeEventListener('keydown', esc)
    }
  }, [menu])

  const git = (ad: string) => {
    setMenu(false)
    sayfa(ad)
  }

  return (
    <div className="kisi" ref={kisi}>
      {menu && (
        <div className="menu">
          <button onClick={() => git('Hesabım')}>Hesabım</button>
          {kullanici?.yonetici && (
            <button onClick={() => git('Yönetim Paneli')}>
              Yönetim Paneli
              {bekleyen > 0 && (
                <span className="rozet" title={rozetMetni(bekleyen)}>
                  {bekleyen}
                </span>
              )}
            </button>
          )}
          <hr />
          <button onClick={() => git('Çıkış')}>Çıkış</button>
        </div>
      )}
      <button aria-expanded={menu} onClick={() => setMenu(!menu)}>
        <span className="harf">
          {kullanici?.adSoyad
            .split(/\s+/)
            .map((k) => k[0])
            .join('')
            .slice(0, 2)}
        </span>
        <span className="ad">
          {kullanici?.adSoyad}
          <small>{kullanici?.rol}</small>
        </span>
        {bekleyen > 0 && (
          <span className="rozet" title={rozetMetni(bekleyen)} aria-label={rozetMetni(bekleyen)}>
            {bekleyen}
          </span>
        )}
        <Ikon ad="yukari" />
      </button>
    </div>
  )
}
