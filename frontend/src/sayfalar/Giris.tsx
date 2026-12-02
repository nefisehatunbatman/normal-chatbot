import { useState, type FormEvent, type KeyboardEvent } from 'react'
import { api } from '../api'
import type { Kullanici, Tablo as TabloTipi } from '../api/tipler'
import { hataMetni } from '../hata'
import { Logo } from '../parcalar/Logo'
import { Tablo } from '../parcalar/Tablo'
import { marka } from '../marka'

const ORNEK: TabloTipi = {
  baslik: 'En çok satan 5 ürün',
  aciklama: 'Ekim 2026, net satışa göre',
  not: 'Örnek veri.',
  kolonlar: [
    { ad: 'Ürün', tur: 'metin' },
    { ad: 'Net satış (TL)', tur: 'sayi' },
  ],
  satirlar: [
    ['Toplantı Masası', 441500],
    ['Renkli Toner Seti', 193200],
    ['Barkod Okuyucu', 177400],
    ['Çalışma Masası', 175500],
    ['Ofis Koltuğu', 138300],
  ],
}

export function Giris({ girildi }: { girildi: (k: Kullanici) => void }) {
  const [eposta, setEposta] = useState('')
  const [sifre, setSifre] = useState('')
  const [goster, setGoster] = useState(false)
  const [hatirla, setHatirla] = useState(false)
  const [buyukHarf, setBuyukHarf] = useState(false)
  const [hata, setHata] = useState('')
  const [salla, setSalla] = useState(false)
  const [bekliyor, setBekliyor] = useState(false)
  const tus = (e: KeyboardEvent) => setBuyukHarf(e.getModifierState('CapsLock'))
  const gonder = async (e: FormEvent) => {
    e.preventDefault()
    setHata('')
    setBekliyor(true)
    try {
      girildi(await api.giris(eposta.trim(), sifre, hatirla))
    } catch (h) {
      setHata(hataMetni(h))
      setSalla(hataMetni(h).includes('şifre yanlış'))
      setSifre('')
      setBekliyor(false)
    }
  }
  return (
    <div className="giris">
      <main>
        <form onSubmit={gonder} className={salla ? 'salla' : undefined} onAnimationEnd={() => setSalla(false)}>
          <Logo />
          <h1>{marka.urun} girişi</h1>
          <p className="not">Şirket verinize Türkçe soru sorun, cevabı rapor olarak indirin.</p>
          <label className="alan">
            E-posta
            <input
              id="eposta"
              type="email"
              required
              autoFocus
              autoComplete="username"
              value={eposta}
              onChange={(e) => setEposta(e.target.value)}
            />
          </label>
          <div className="alan">
            <label htmlFor="sifre">Şifre</label>
            <div className="sifre">
              <input
                id="sifre"
                type={goster ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={sifre}
                onChange={(e) => setSifre(e.target.value)}
                onKeyUp={tus}
                onKeyDown={tus}
                aria-describedby="giris-hata"
              />
              <button type="button" aria-pressed={goster} onClick={() => setGoster(!goster)}>
                {goster ? 'Gizle' : 'Göster'}
              </button>
            </div>
            {buyukHarf && <small>Büyük harf kilidi açık.</small>}
          </div>
          <label className="hatirla">
            <input type="checkbox" checked={hatirla} onChange={(e) => setHatirla(e.target.checked)} />
            Bu cihazda oturumum açık kalsın
          </label>
          <p id="giris-hata" className="uyari" role="alert">
            {hata}
          </p>
          <button className="dugme ana" disabled={bekliyor || !eposta.trim() || !sifre}>
            {bekliyor ? 'Giriş yapılıyor' : 'Giriş yap'}
          </button>
          <p className="not">
            Şifrenizi unuttuysanız sistem yöneticinize başvurun. Verileriniz şirket sunucusunda kalır.
          </p>
        </form>
      </main>
      <aside aria-hidden="true">
        <div className="sahne">
          <p className="soru">Geçen ay en çok satılan 5 ürün hangileri?</p>
          <div className="kagit">
            <header>
              <h2>{ORNEK.baslik}</h2>
              <p>{ORNEK.aciklama}</p>
            </header>
            <Tablo tablo={ORNEK} />
            <footer>
              <p className="not">{ORNEK.not}</p>
            </footer>
          </div>
        </div>
      </aside>
    </div>
  )
}
