import { useState } from 'react'
import type { Kullanici, SohbetOzeti } from '../api/tipler'
import { marka } from '../marka'
import { Ikon } from './Ikon'
import { KayanSecim } from './KayanSecim'
import { KisiMenusu } from './KisiMenusu'
import { Logo } from './Logo'

function grup(iso: string) {
  const bugun = new Date()
  bugun.setHours(0, 0, 0, 0)
  const pazartesi = new Date(bugun)
  pazartesi.setDate(bugun.getDate() - ((bugun.getDay() + 6) % 7))
  const t = new Date(iso)
  return t >= bugun ? 'Bugün' : t >= pazartesi ? 'Bu hafta' : 'Daha önce'
}

interface Ozellik {
  kullanici: Kullanici | null
  sohbetler: SohbetOzeti[]
  acikId: string | null
  sec: (id: string) => void
  yeni: () => void
  sayfa: (ad: string) => void
}

export function SolPanel({ kullanici, sohbetler, acikId, sec, yeni, sayfa }: Ozellik) {
  const [ara, setAra] = useState('')
  const q = ara.toLocaleLowerCase('tr')
  const bulunan = sohbetler
    .filter((s) => s.baslik.toLocaleLowerCase('tr').includes(q))
    .toSorted((a, b) => b.guncelleme.localeCompare(a.guncelleme))
  // Kişi menüsü (Hesabım, Çıkış) ortak bileşende: KisiMenusu. Yönetim Paneli Hesabım'ın bölüm listesinde.

  return (
    <aside className="sol" aria-label="Sohbetler">
      <div className="marka">
        <Logo />
        <span>{marka.urun}</span>
      </div>
      <button className="yeni" onClick={yeni}>
        <Ikon ad="arti" />
        Yeni sohbet
      </button>
      <button className="veri-dugme" onClick={() => sayfa('Raporlar ve Veri İndirme')}>
        <Ikon ad="indir" />
        Veri indir
      </button>
      <input
        className="ara"
        type="search"
        value={ara}
        onChange={(e) => setAra(e.target.value)}
        placeholder="Sohbetlerde ara"
        aria-label="Sohbetlerde ara"
      />
      <nav className="gecmis">
        <KayanSecim />
        {['Bugün', 'Bu hafta', 'Daha önce'].map((g) => {
          const liste = bulunan.filter((s) => grup(s.guncelleme) === g)
          return (
            liste.length > 0 && (
              <section key={g}>
                <h2>{g}</h2>
                {liste.map((s) => (
                  <button
                    key={s.id}
                    title={s.baslik}
                    aria-current={s.id === acikId || undefined}
                    onClick={() => sec(s.id)}
                  >
                    {s.baslik}
                  </button>
                ))}
              </section>
            )
          )
        })}
        {bulunan.length === 0 && <p>{ara ? 'Bu adla sohbet bulunamadı.' : 'Henüz sohbet yok.'}</p>}
      </nav>
      <KisiMenusu kullanici={kullanici} sayfa={sayfa} />
    </aside>
  )
}
