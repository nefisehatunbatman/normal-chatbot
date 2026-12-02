import { useCallback, useState, type ReactNode } from 'react'
import type { Kullanici } from '../api/tipler'
import { useIlk } from '../hareket'
import { YanPanel, type Baglanti } from './YanPanel'

interface Ozellik {
  /** Adres öneki: "raporlar" → #raporlar-veri */
  kok: string
  /** Üst şeritteki sayfa adı */
  baslik: string
  bolumler: [string, string][]
  acik: string
  kullanici: Kullanici
  /** Sol menünün ekran okuyucu adı */
  etiket: string
  /** Telefonda menüyü açan düğmenin içi ve adı */
  acDugmesi?: ReactNode
  acEtiket: string
  /** app öğesine eklenecek sınıflar */
  sinif: string
  rozet?: Record<string, number>
  /** Bölüm listesinin sonunda başka sayfalara bağlantılar */
  baglantilar?: Baglanti[]
  /** Sol üstteki dönüş düğmesi; verilmezse "Sohbete dön" */
  geri?: Baglanti
  /** Sol alttaki kişi menüsünden seçilen sayfa ("Hesabım") ya da "Çıkış" */
  sayfa: (ad: string) => void
  /** Sağdaki bölme; yoksa sayfa tek sütun */
  yan?: ReactNode
  yanEtiket?: string
  children: ReactNode
}

/** Hesabım, Raporlar ve Yönetim Paneli için ortak iskelet: sol bölüm menüsü, orta içerik, isteğe bağlı sağ bölme. */
export function BolumSayfasi(o: Ozellik) {
  const [panel, setPanel] = useState(false)
  const kapat = useCallback(() => setPanel(false), [])
  const ilk = useIlk(`${o.kok}-${o.acik}`)
  const ad = o.bolumler.find(([k]) => k === o.acik)?.[1]
  return (
    <div className={`app ${o.sinif}${o.yan ? '' : ' raporsuz'}${panel ? ' acik' : ''}`}>
      <YanPanel
        kok={o.kok}
        bolumler={o.bolumler}
        acik={o.acik}
        kullanici={o.kullanici}
        etiket={o.etiket}
        kapat={kapat}
        rozet={o.rozet}
        baglantilar={o.baglantilar}
        geri={o.geri}
        sayfa={o.sayfa}
      />
      {/* Telefonda menü açıkken boş alana dokunmak menüyü kapatır; klavyede aynı işi Escape görür (YanPanel). */}
      {/* oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions */}
      <main className="orta" onClick={kapat}>
        <div className="ust">
          <button
            aria-label={o.acEtiket}
            onClick={(e) => {
              e.stopPropagation()
              setPanel(true)
            }}
          >
            {o.acDugmesi ?? 'Bölümler'}
          </button>
          {o.baslik}
        </div>
        <div className="akis">
          <div className={`ic${ilk}`} key={o.acik}>
            <h1>{ad}</h1>
            {o.children}
            {o.yan && <div className="alt-ozet">{o.yan}</div>}
          </div>
        </div>
      </main>
      {o.yan && (
        <section className="rapor" aria-label={o.yanEtiket}>
          {o.yan}
        </section>
      )}
    </div>
  )
}
