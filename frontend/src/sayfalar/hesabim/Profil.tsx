import { useState, type FormEvent } from 'react'
import { api } from '../../api'
import { onayHazirla } from '../../hareket'
import { hataMetni } from '../../hata'
import type { HesapOzellik } from './Hesabim'

export function Profil({
  kullanici,
  setKullanici,
  bildir,
}: Pick<HesapOzellik, 'kullanici' | 'setKullanici' | 'bildir'>) {
  const [ad, setAd] = useState(kullanici.adSoyad)
  const [bekliyor, setBekliyor] = useState(false)
  const temiz = ad.trim()
  const kaydet = async (e: FormEvent) => {
    e.preventDefault()
    const onay = onayHazirla()
    setBekliyor(true)
    try {
      setKullanici(await api.adDegistir(temiz))
      setAd(temiz)
      onay()
      bildir('Ad soyad kaydedildi.')
    } catch (h) {
      bildir(hataMetni(h))
    } finally {
      setBekliyor(false)
    }
  }
  return (
    <>
      <p className="acik-metin">E-posta, departman ve rolü yalnızca sistem yöneticisi değiştirebilir.</p>
      <form className="form" onSubmit={kaydet}>
        <label className="alan">
          Ad soyad
          <input id="ad" value={ad} maxLength={80} autoComplete="name" onChange={(e) => setAd(e.target.value)} />
        </label>
        <label className="alan">
          E-posta
          <input value={kullanici.eposta} readOnly />
        </label>
        <label className="alan">
          Departman
          <input value={kullanici.departman} readOnly />
        </label>
        <label className="alan">
          Rol
          <input value={kullanici.rol} readOnly />
        </label>
        <div className="tam dugmeler">
          <button className="dugme ana" disabled={bekliyor || !temiz || temiz === kullanici.adSoyad}>
            Kaydet
          </button>
        </div>
      </form>
    </>
  )
}
