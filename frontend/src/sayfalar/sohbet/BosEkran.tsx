import type { Kullanici } from '../../api/tipler'

/** Boş sohbette tek tıkla sorulabilen örnekler: [soru, ne gösterdiği]. */
export const ORNEKLER: [soru: string, tur: string][] = [
  ['Yapay zekâ nedir? Kısaca açıkla.', 'Yazı'],
  ['Python’da bir listeyi sıralayan örnek kod yaz.', 'Kod'],
  ['En kalabalık 5 Türk şehrini nüfuslarıyla tablo hâlinde ver.', 'Tablo'],
  ['Pisagor teoremini formülüyle açıkla.', 'Formül'],
  ['Bir web sitesini yayına almak için yapılacaklar listesi hazırla.', 'Liste'],
]

/** Selamlamada yalnızca ilk ad kullanılır. */
export const ilkAd = (adSoyad?: string) => adSoyad?.trim().split(/\s+/)[0] ?? ''

interface Ozellik {
  kullanici: Kullanici | null
  gonder: (soru: string) => void
}

export function BosEkran({ kullanici, gonder }: Ozellik) {
  const ad = ilkAd(kullanici?.adSoyad)
  return (
    <div className="bos">
      <h1>{ad ? `Merhaba ${ad}, nasıl yardımcı olabilirim?` : 'Nasıl yardımcı olabilirim?'}</h1>
      <p>Sorunuzu aşağıya yazın ya da bir örnekle başlayın.</p>
      <section className="hazir">
        <h2>Örnekler</h2>
        <ul>
          {ORNEKLER.map(([s, tur]) => (
            <li key={s}>
              <button onClick={() => gonder(s)}>
                {s}
                <small>{tur}</small>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
