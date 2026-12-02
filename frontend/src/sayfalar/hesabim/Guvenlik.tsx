import { useEffect, useState, type FormEvent } from 'react'
import { api } from '../../api'
import type { Oturum } from '../../api/tipler'
import { onayHazirla } from '../../hareket'
import { hataMetni } from '../../hata'
import { SifreSartlari } from '../../parcalar/SifreSartlari'
import { sifreUygun } from '../../sifreKurali'
import { tarihYaz, useTercih } from '../../tercih'

export function Guvenlik({ bildir }: { bildir: (m: string) => void }) {
  const tercih = useTercih()
  const [eski, setEski] = useState('')
  const [yeni, setYeni] = useState('')
  const [tekrar, setTekrar] = useState('')
  const [bekliyor, setBekliyor] = useState(false)
  const [oturumlar, setOturumlar] = useState<Oturum[]>([])
  useEffect(() => {
    api
      .oturumlar()
      .then(setOturumlar)
      .catch((e) => bildir(hataMetni(e)))
  }, [bildir])

  const uymuyor = yeni.length > 0 && !sifreUygun(yeni)
  const farkli = tekrar.length > 0 && tekrar !== yeni
  const degistir = async (e: FormEvent) => {
    e.preventDefault()
    const onay = onayHazirla()
    setBekliyor(true)
    try {
      await api.sifreDegistir(eski, yeni)
      setEski('')
      setYeni('')
      setTekrar('')
      onay()
      bildir('Şifre değiştirildi.')
    } catch (h) {
      bildir(hataMetni(h))
    } finally {
      setBekliyor(false)
    }
  }
  const kapat = async (o: Oturum) => {
    try {
      await api.oturumKapat(o.id)
      setOturumlar((l) => l.filter((x) => x.id !== o.id))
      bildir('Oturum kapatıldı.')
    } catch (h) {
      bildir(hataMetni(h))
    }
  }
  return (
    <>
      <p className="acik-metin">
        Yeni şifre en az 6 karakter olmalı; büyük harf, küçük harf, rakam ve noktalama işareti içermeli.
      </p>
      <form className="form" onSubmit={degistir}>
        <label className="alan">
          Mevcut şifre
          <input
            id="eski"
            type="password"
            autoComplete="current-password"
            value={eski}
            onChange={(e) => setEski(e.target.value)}
          />
        </label>
        <span />
        <label className="alan">
          Yeni şifre
          <input
            id="yeni"
            type="password"
            autoComplete="new-password"
            value={yeni}
            aria-invalid={uymuyor}
            onChange={(e) => setYeni(e.target.value)}
          />
          {yeni.length > 0 && <SifreSartlari sifre={yeni} />}
        </label>
        <label className="alan">
          Yeni şifre, tekrar
          <input
            id="tekrar"
            type="password"
            autoComplete="new-password"
            value={tekrar}
            aria-invalid={farkli}
            onChange={(e) => setTekrar(e.target.value)}
          />
          {farkli && <small className="uyari">İki şifre aynı değil.</small>}
        </label>
        <div className="tam dugmeler">
          <button className="dugme ana" disabled={bekliyor || !eski || !sifreUygun(yeni) || tekrar !== yeni}>
            Şifreyi değiştir
          </button>
        </div>
      </form>
      <h2>Açık oturumlar</h2>
      <p className="acik-metin">Tanımadığınız bir cihaz varsa oturumunu kapatın ve şifrenizi değiştirin.</p>
      <ul className="satirlar">
        {oturumlar.map((o) => (
          <li key={o.id}>
            <span>
              {o.cihaz}
              <small>Son giriş: {tarihYaz(o.sonGiris, tercih.tarih)}</small>
            </span>
            {o.buCihaz ? (
              <span className="durum">Bu cihaz</span>
            ) : (
              <button className="dugme" onClick={() => kapat(o)}>
                Oturumu kapat
              </button>
            )}
          </li>
        ))}
      </ul>
    </>
  )
}
