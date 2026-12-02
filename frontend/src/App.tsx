import { useEffect, useRef, useState } from 'react'
import { api } from './api'
import type { Kullanici, Tercihler } from './api/tipler'
import { hataMetni, OturumYok } from './hata'
import { hareketAz, hareketSifirla, onayHazirla } from './hareket'
import { Bildirim } from './parcalar/Bildirim'
import { GirisSahnesi } from './parcalar/GirisSahnesi'
import { HataSiniri } from './parcalar/HataSiniri'
import { Giris } from './sayfalar/Giris'
import { Hesabim } from './sayfalar/hesabim/Hesabim'
import { Raporlar } from './sayfalar/raporlar/Raporlar'
import { SifreYenile } from './sayfalar/SifreYenile'
import { Sohbet } from './sayfalar/sohbet/Sohbet'
import { Yonetim } from './sayfalar/yonetim/Yonetim'
import { ADRESLER, bolumAl } from './yol'
import { TercihBaglami, VARSAYILAN, temaUygula } from './tercih'

export function App() {
  const [kullanici, setKullanici] = useState<Kullanici | null>(null)
  const [durum, setDurum] = useState<'yukleniyor' | 'giris' | 'hata' | 'acik'>('yukleniyor')
  const [tercih, setTercih] = useState<Tercihler>(VARSAYILAN)
  const [yol, setYol] = useState(location.hash.slice(1))
  const [bildirim, setBildirim] = useState('')
  const [sohbetNo, setSohbetNo] = useState(0)

  const [sahne, setSahne] = useState(false)
  // Adres değişince kullanıcı bilgisi yalnız girişliyken tazelenir.
  const girisli = useRef(false)
  useEffect(() => {
    girisli.current = durum === 'acik'
  }, [durum])
  const girildi = (k: Kullanici) => {
    setKullanici(k)
    setDurum('acik')
    if (k.sifreDegismeli) return
    api
      .tercihler()
      .then((t) => {
        setTercih(t)
        temaUygula(t.tema)
      })
      .catch((e) => {
        if (!(e instanceof OturumYok)) setBildirim(hataMetni(e))
      })
  }
  const kapandi = () => {
    setKullanici(null)
    setTercih(VARSAYILAN)
    setDurum('giris')
    setSahne(false)
  }
  const yukle = () => {
    api
      .ben()
      .then(girildi)
      .catch((e) => {
        if (e instanceof OturumYok) kapandi()
        else setDurum('hata')
      })
  }
  const basla = () => {
    setDurum('yukleniyor')
    yukle()
  }
  useEffect(() => {
    yukle()
    addEventListener('oturum-bitti', kapandi)
    const degis = () => {
      setYol(location.hash.slice(1))
      if (girisli.current)
        api
          .ben()
          .then((k) => {
            if (girisli.current) setKullanici(k)
          })
          .catch(() => {
            /* eldeki bilgiyle devam */
          })
    }
    addEventListener('hashchange', degis)
    return () => {
      removeEventListener('hashchange', degis)
      removeEventListener('oturum-bitti', kapandi)
    }
  }, [])
  useEffect(() => {
    if (!bildirim) return
    const z = setTimeout(() => setBildirim(''), 4000)
    return () => clearTimeout(z)
  }, [bildirim])

  const tercihKaydet = async (yeni: Tercihler) => {
    const eski = tercih
    setTercih(yeni)
    const onay = yeni.tema === eski.tema ? onayHazirla() : () => {}
    temaUygula(yeni.tema, yeni.tema !== eski.tema)
    try {
      await api.tercihKaydet(yeni)
      onay()
      setBildirim('Tercihler kaydedildi.')
    } catch (e) {
      setTercih(eski)
      temaUygula(eski.tema)
      setBildirim(hataMetni(e))
    }
  }
  const cik = async () => {
    try {
      await api.cikis()
      history.replaceState(null, '', location.pathname)
      setYol('')
      kapandi()
    } catch (e) {
      setBildirim(hataMetni(e))
    }
  }
  const sayfa = (ad: string) => {
    if (ad === 'Çıkış') cik()
    else if (ADRESLER[ad]) location.hash = ADRESLER[ad]
  }
  const hesapta = yol.startsWith('hesabim')
  const yonetimde = yol.startsWith('yonetim') && !!kullanici?.yonetici
  const raporda = yol.startsWith('raporlar')

  if (durum !== 'acik') {
    return (
      <>
        {durum === 'giris' && (
          <Giris
            girildi={(k) => {
              hareketSifirla()
              setSahne(!hareketAz() && !k.sifreDegismeli)
              girildi(k)
            }}
          />
        )}
        {durum === 'yukleniyor' && (
          <p className="bekleme" role="status">
            Yükleniyor
          </p>
        )}
        {durum === 'hata' && (
          <div className="bekleme">
            <p>Sunucuya ulaşılamadı.</p>
            <button className="dugme ana" onClick={basla}>
              Yeniden dene
            </button>
          </div>
        )}
        <Bildirim metin={bildirim} />
      </>
    )
  }
  if (kullanici?.sifreDegismeli) {
    return (
      <>
        <SifreYenile
          kullanici={kullanici}
          bitti={(k) => {
            girildi(k)
            setBildirim('Şifreniz değiştirildi.')
          }}
          cik={cik}
        />
        <Bildirim metin={bildirim} />
      </>
    )
  }
  return (
    <TercihBaglami value={tercih}>
      {/* Bir sayfa çökerse yalnız o ekran mesaja döner; adres değişince yeniden denenir. */}
      <HataSiniri anahtar={yol}>
        <Sohbet
          key={sohbetNo}
          gizli={hesapta || raporda || yonetimde}
          kullanici={kullanici}
          sayfa={sayfa}
          bildir={setBildirim}
        />
        {hesapta && kullanici && (
          <Hesabim
            bolum={bolumAl(yol)}
            kullanici={kullanici}
            setKullanici={setKullanici}
            tercihKaydet={tercihKaydet}
            bildir={setBildirim}
            sayfa={sayfa}
            gecmisSilindi={() => setSohbetNo((n) => n + 1)}
          />
        )}
        {raporda && kullanici && (
          <Raporlar bolum={bolumAl(yol)} kullanici={kullanici} bildir={setBildirim} sayfa={sayfa} />
        )}
        {yonetimde && <Yonetim bolum={bolumAl(yol)} kullanici={kullanici} bildir={setBildirim} sayfa={sayfa} />}
      </HataSiniri>
      <Bildirim metin={bildirim} />
      {sahne && <GirisSahnesi bitti={() => setSahne(false)} />}
    </TercihBaglami>
  )
}
