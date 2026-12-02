import { useState, type FormEvent } from 'react'
import { api } from '../api'
import type { Kullanici } from '../api/tipler'
import { hataMetni } from '../hata'
import { Logo } from '../parcalar/Logo'
import { SifreSartlari } from '../parcalar/SifreSartlari'
import { sifreUygun } from '../sifreKurali'
import { marka } from '../marka'

// İlk girişte ya da şifre sıfırlandıktan sonra açılır; değiştirmeden uygulamaya geçilmez.
export function SifreYenile({
  kullanici,
  bitti,
  cik,
}: {
  kullanici: Kullanici
  bitti: (k: Kullanici) => void
  cik: () => void
}) {
  const [eski, setEski] = useState('')
  const [yeni, setYeni] = useState('')
  const [tekrar, setTekrar] = useState('')
  const [hata, setHata] = useState('')
  const [bekliyor, setBekliyor] = useState(false)
  const ayni = yeni.length > 0 && yeni === eski
  const uymuyor = tekrar.length > 0 && tekrar !== yeni
  const gonder = async (e: FormEvent) => {
    e.preventDefault()
    setHata('')
    setBekliyor(true)
    try {
      await api.sifreDegistir(eski, yeni)
      bitti(await api.ben())
    } catch (h) {
      setHata(hataMetni(h))
      setBekliyor(false)
    }
  }
  return (
    <div className="giris tek">
      <main>
        <form onSubmit={gonder}>
          <Logo />
          <h1>Yeni şifrenizi belirleyin</h1>
          <p className="not">
            Merhaba {kullanici.adSoyad}. {marka.urun} ilk kez açılıyor; devam etmeden önce size verilen geçici şifreyi
            değiştirin.
          </p>
          <label className="alan">
            Geçici şifre
            <input
              type="password"
              required
              autoFocus
              autoComplete="current-password"
              value={eski}
              onChange={(e) => setEski(e.target.value)}
            />
          </label>
          <label className="alan">
            Yeni şifre
            <input
              type="password"
              required
              autoComplete="new-password"
              value={yeni}
              onChange={(e) => setYeni(e.target.value)}
            />
            {yeni.length > 0 && <SifreSartlari sifre={yeni} />}
            {ayni && <small className="uyari">Yeni şifre geçici şifreyle aynı olamaz.</small>}
          </label>
          <label className="alan">
            Yeni şifre tekrar
            <input
              type="password"
              required
              autoComplete="new-password"
              value={tekrar}
              onChange={(e) => setTekrar(e.target.value)}
            />
            {uymuyor && <small className="uyari">Şifreler aynı değil.</small>}
          </label>
          <p className="uyari" role="alert">
            {hata}
          </p>
          <button className="dugme ana" disabled={bekliyor || !eski || !sifreUygun(yeni) || ayni || tekrar !== yeni}>
            {bekliyor ? 'Kaydediliyor' : 'Şifreyi kaydet ve devam et'}
          </button>
          <button type="button" className="dugme sade" onClick={cik}>
            Çıkış yap
          </button>
          <p className="not">
            Yeni şifre en az 6 karakter olmalı; büyük harf, küçük harf, rakam ve noktalama işareti içermeli.
          </p>
        </form>
      </main>
    </div>
  )
}
