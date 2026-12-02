import { useState } from 'react'
import {
  ROLLER,
  type Departman,
  type Rol,
  type YetkiDegisikligi,
  type YonetilenKullanici,
} from '../../api/yonetimTipleri'
import { Etiketler } from './Etiketler'
import { GeciciSifre } from './GeciciSifre'
import { GENEL_YONETICI, rolNotu, tahminAlan, yoneticiTahmini } from './yetki'

interface Ozellik {
  secili: YonetilenKullanici
  taslak: YetkiDegisikligi
  setTaslak: (t: YetkiDegisikligi) => void
  departmanlar: Departman[]
  hepsi: string[]
  degisti: boolean
  bekliyor: boolean
  kaydet: () => void
  kapat: () => void
  /** Bu kullanıcı için yeni verilen geçici şifre (bir kez gösterilir). */
  gecici: string | null
  geciciKapat: () => void
  sifreSifirla: () => void
}

/** Sağ bölmede seçili kullanıcının rolü, departmanı, durumu, yöneticiliği ve şifre sıfırlama. */
export function KullaniciPaneli(o: Ozellik) {
  const { secili, taslak, setTaslak, departmanlar, hepsi, degisti, bekliyor } = o
  const [sifirlaOnay, setSifirlaOnay] = useState(false)
  const sabit = taslak.departman === GENEL_YONETICI
  return (
    <div className="kagit yan-gelir">
      <header>
        <h2>{secili.adSoyad}</h2>
        <p>
          {secili.eposta}, {secili.departman}
        </p>
      </header>
      <div className="govde">
        {o.gecici && <GeciciSifre kisi={secili.adSoyad} sifre={o.gecici} kapat={o.geciciKapat} />}
        <label className="alan">
          Rol
          <select
            value={taslak.rol}
            disabled={secili.benimHesabim}
            onChange={(e) => setTaslak({ ...taslak, rol: e.target.value as Rol })}
          >
            {ROLLER.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </label>
        <label className="alan">
          Departman
          <select
            value={taslak.departman}
            disabled={secili.benimHesabim}
            onChange={(e) => setTaslak({ ...taslak, departman: e.target.value })}
          >
            {departmanlar.map((d) => (
              <option key={d.id}>{d.ad}</option>
            ))}
          </select>
        </label>
        <div className="alan">
          <span>Görebildiği veriler</span>
          <Etiketler alanlar={tahminAlan(taslak, departmanlar)} hepsi={hepsi} />
          <small className="not">{rolNotu()}</small>
        </div>
        <fieldset className="yetkiler" disabled={secili.benimHesabim}>
          <legend>Durum</legend>
          <label>
            <input
              type="checkbox"
              checked={taslak.aktif}
              onChange={(e) => setTaslak({ ...taslak, aktif: e.target.checked })}
            />
            Hesap aktif
          </label>
          <label>
            <input
              type="checkbox"
              checked={yoneticiTahmini(taslak)}
              disabled={sabit}
              onChange={(e) => setTaslak({ ...taslak, yonetici: e.target.checked })}
            />
            Yönetim Paneli’ne girebilir
          </label>
        </fieldset>
        <p className="not">
          {secili.benimHesabim
            ? 'Kendi departmanınızı, durumunuzu ve yöneticiliğinizi değiştiremezsiniz.'
            : sabit
              ? 'Genel yönetici her zaman Yönetim Paneli’ne girer. Görebildiği veriyi departman belirler.'
              : 'Yetki her soruda ve her indirmede yeniden kontrol edilir.'}
        </p>
        {!secili.benimHesabim &&
          (sifirlaOnay ? (
            <div className="sifirla-onay">
              <p className="not">Açık oturumları kapanacak ve yeni bir geçici şifre verilecek.</p>
              <div className="dugmeler">
                <button
                  type="button"
                  className="dugme ana"
                  disabled={bekliyor}
                  onClick={() => {
                    setSifirlaOnay(false)
                    o.sifreSifirla()
                  }}
                >
                  Şifreyi sıfırla
                </button>
                <button type="button" className="dugme" onClick={() => setSifirlaOnay(false)}>
                  Vazgeç
                </button>
              </div>
            </div>
          ) : (
            <button type="button" className="dugme" disabled={bekliyor} onClick={() => setSifirlaOnay(true)}>
              Şifre sıfırla
            </button>
          ))}
      </div>
      <footer>
        <div className="dugmeler">
          <button className="dugme ana" disabled={!degisti || bekliyor} onClick={o.kaydet}>
            Kaydet
          </button>
          <button className="dugme" disabled={bekliyor} onClick={o.kapat}>
            {degisti ? 'Vazgeç' : 'Kapat'}
          </button>
        </div>
      </footer>
    </div>
  )
}
