import { useState, type FormEvent } from 'react'
import { api } from '../../api'
import type { EklenenKullanici } from '../../api/yonetimTipleri'
import { hataMetni } from '../../hata'

interface Ozellik {
  kapat: () => void
  bildir: (m: string) => void
  eklendi: (k: EklenenKullanici) => void
}

export function Ekle({ kapat, bildir, eklendi }: Ozellik) {
  const [k, setK] = useState({ adSoyad: '', eposta: '', yonetici: false })
  const [bekliyor, setBekliyor] = useState(false)
  const gonder = async (e: FormEvent) => {
    e.preventDefault()
    setBekliyor(true)
    try {
      eklendi(await api.kullaniciEkle({ ...k, adSoyad: k.adSoyad.trim(), eposta: k.eposta.trim() }))
    } catch (h) {
      bildir(hataMetni(h))
      setBekliyor(false)
    }
  }
  return (
    <form className="kagit yan-gelir" onSubmit={gonder}>
      <header>
        <h2>Kullanıcı ekle</h2>
        <p>Eklenince geçici şifresi bir kez gösterilir; kullanıcı ilk girişte değiştirir.</p>
      </header>
      <div className="govde">
        <label className="alan">
          Ad soyad
          <input required maxLength={80} value={k.adSoyad} onChange={(e) => setK({ ...k, adSoyad: e.target.value })} />
        </label>
        <label className="alan">
          E-posta
          <input required type="email" value={k.eposta} onChange={(e) => setK({ ...k, eposta: e.target.value })} />
        </label>
        <fieldset className="yetkiler">
          <legend>Yetki</legend>
          <label>
            <input type="checkbox" checked={k.yonetici} onChange={(e) => setK({ ...k, yonetici: e.target.checked })} />
            Yönetici (Yönetim Paneli’ne girebilir)
          </label>
        </fieldset>
      </div>
      <footer>
        <div className="dugmeler">
          <button className="dugme ana" disabled={bekliyor || !k.adSoyad.trim() || !k.eposta.trim()}>
            Ekle
          </button>
          <button type="button" className="dugme" onClick={kapat}>
            Vazgeç
          </button>
        </div>
      </footer>
    </form>
  )
}
