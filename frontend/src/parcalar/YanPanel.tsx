import { useEffect } from 'react'
import type { Kullanici } from '../api/tipler'
import { marka } from '../marka'
import { KayanSecim } from './KayanSecim'
import { KisiMenusu } from './KisiMenusu'
import { Logo } from './Logo'

/** Bölüm listesinin sonunda başka bir sayfaya giden bağlantı (ör. Hesabım'da Yönetim Paneli). */
export interface Baglanti {
  ad: string
  adres: string
  rozet?: number
}

interface Ozellik {
  kok: string
  bolumler: [string, string][]
  acik: string
  kullanici: Kullanici
  etiket: string
  kapat: () => void
  rozet?: Record<string, number>
  baglantilar?: Baglanti[]
  /** "Sohbete dön"ün altında ikinci dönüş düğmesi (ör. Yönetim Paneli'nde Hesabıma dön). */
  geri?: Baglanti
  /** Alttaki kişi menüsünden seçilen sayfa ("Hesabım") ya da "Çıkış". */
  sayfa: (ad: string) => void
}

export function YanPanel({ kok, bolumler, acik, kullanici, etiket, kapat, rozet, baglantilar, geri, sayfa }: Ozellik) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') kapat()
    }
    document.addEventListener('keydown', esc)
    return () => document.removeEventListener('keydown', esc)
  }, [kapat])
  return (
    <aside className="sol" aria-label={etiket}>
      <div className="marka">
        <a href="#sohbet">
          <Logo />
          <span>{marka.urun}</span>
        </a>
      </div>
      <a className="yeni" href="#sohbet">
        Sohbete dön
      </a>
      {/* Sohbet ekranındaki "Yeni sohbet" + "Veri indir" düzeniyle aynı: ikinci düğme çerçeveli. */}
      {geri && (
        <a className="veri-dugme" href={`#${geri.adres}`}>
          {geri.ad}
        </a>
      )}
      <nav className="gecmis">
        <KayanSecim />
        {bolumler.map(([k, b]) => (
          <a key={k} href={`#${kok}-${k}`} aria-current={k === acik ? 'page' : undefined} onClick={kapat}>
            {b}
            {!!rozet?.[k] && (
              <span className="rozet" title={`${rozet[k]} incelenmeyi bekliyor`}>
                {rozet[k]}
              </span>
            )}
          </a>
        ))}
        {baglantilar?.map((b) => (
          <a key={b.adres} href={`#${b.adres}`} onClick={kapat}>
            {b.ad}
            {!!b.rozet && (
              <span className="rozet" title={`${b.rozet} incelenmeyi bekliyor`}>
                {b.rozet}
              </span>
            )}
          </a>
        ))}
      </nav>
      <KisiMenusu kullanici={kullanici} sayfa={sayfa} />
    </aside>
  )
}
