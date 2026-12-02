import { useState } from 'react'

interface Ozellik {
  kisi: string
  sifre: string
  kapat: () => void
}

/** Geçici şifreyi bir kez gösterir. Kapatılınca bir daha görünmez; arka uç da saklamaz. */
export function GeciciSifre({ kisi, sifre, kapat }: Ozellik) {
  const [kopyalandi, setKopyalandi] = useState(false)
  const kopyala = async () => {
    try {
      await navigator.clipboard.writeText(sifre)
      setKopyalandi(true)
    } catch {
      setKopyalandi(false) // pano izni yoksa yönetici elle seçip kopyalar
    }
  }
  return (
    <div className="gecici-sifre" role="status" aria-label="Geçici şifre">
      <strong>{kisi} için geçici şifre</strong>
      <code>{sifre}</code>
      <p className="not">
        Bu şifre yalnızca şimdi gösteriliyor. Kişiye yüz yüze ya da şifre yöneticisiyle iletin, e-postayla göndermeyin.
        İlk girişte şifresini değiştirmesi istenecek.
      </p>
      <div className="dugmeler">
        <button type="button" className="dugme" onClick={kopyala}>
          {kopyalandi ? 'Kopyalandı' : 'Kopyala'}
        </button>
        <button type="button" className="dugme ana" onClick={kapat}>
          Tamam, ilettim
        </button>
      </div>
    </div>
  )
}
