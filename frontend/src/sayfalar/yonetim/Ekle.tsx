import { useState, type FormEvent } from 'react'
import { api } from '../../api'
import { ROLLER, type Departman, type EklenenKullanici, type Rol } from '../../api/yonetimTipleri'
import { hataMetni } from '../../hata'

interface Ozellik {
  departmanlar: Departman[]
  kapat: () => void
  bildir: (m: string) => void
  eklendi: (k: EklenenKullanici) => void
}

export function Ekle({ departmanlar, kapat, bildir, eklendi }: Ozellik) {
  const [k, setK] = useState({
    adSoyad: '',
    eposta: '',
    departman: departmanlar[0]?.ad ?? '',
    rol: 'Müdür' as Rol,
    yonetici: false,
  })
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
        <p>Departmanına göre veri görür. Eklenince geçici şifresi bir kez gösterilir; ilk girişte değiştirir.</p>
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
        <label className="alan">
          Departman
          <select value={k.departman} onChange={(e) => setK({ ...k, departman: e.target.value })}>
            {departmanlar.map((d) => (
              <option key={d.id}>{d.ad}</option>
            ))}
          </select>
        </label>
        <label className="alan">
          Rol
          <select value={k.rol} onChange={(e) => setK({ ...k, rol: e.target.value as Rol })}>
            {ROLLER.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </label>
        <fieldset className="yetkiler">
          <legend>Yetki</legend>
          <label>
            <input
              type="checkbox"
              checked={k.yonetici || k.departman === 'Genel yönetici'}
              disabled={k.departman === 'Genel yönetici'}
              onChange={(e) => setK({ ...k, yonetici: e.target.checked })}
            />
            Yönetim Paneli’ne girebilir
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
