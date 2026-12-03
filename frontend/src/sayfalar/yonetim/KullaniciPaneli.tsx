import { useState } from 'react'
import type { YetkiDegisikligi, YonetilenKullanici } from '../../api/yonetimTipleri'
import { GeciciSifre } from './GeciciSifre'

interface Ozellik {
  secili: YonetilenKullanici
  taslak: YetkiDegisikligi
  setTaslak: (t: YetkiDegisikligi) => void
  degisti: boolean
  bekliyor: boolean
  kaydet: () => void
  kapat: () => void
  /** Bu kullanıcı için yeni verilen geçici şifre (bir kez gösterilir). */
  gecici: string | null
  geciciKapat: () => void
  sifreSifirla: () => void
  /** Yalnızca admin'e ve silinebilir hesapta verilir. */
  sil?: () => void
}

type Onay = 'sifirla' | 'sil' | null
const ONAY_METNI = {
  sifirla: 'Açık oturumları kapanacak ve yeni bir geçici şifre verilecek.',
  sil: 'Hesap ve bütün sohbetleri silinecek; denetim kaydı kalır. Bu işlem geri alınamaz.',
}

/** Sağ bölmede seçili kullanıcının durumu, yöneticiliği, şifre sıfırlama ve silme. */
export function KullaniciPaneli(o: Ozellik) {
  const { secili, taslak, setTaslak, degisti, bekliyor } = o
  const [onay, setOnay] = useState<Onay>(null)
  const kilitli = secili.benimHesabim || secili.admin
  const onayla = () => {
    setOnay(null)
    if (onay === 'sifirla') o.sifreSifirla()
    else o.sil?.()
  }
  return (
    <div className="kagit yan-gelir">
      <header>
        <h2>{secili.adSoyad}</h2>
        <p>{secili.eposta}</p>
      </header>
      <div className="govde">
        {o.gecici && <GeciciSifre kisi={secili.adSoyad} sifre={o.gecici} kapat={o.geciciKapat} />}
        <fieldset className="yetkiler" disabled={secili.benimHesabim}>
          <legend>Durum ve yetki</legend>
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
              checked={taslak.yonetici}
              disabled={kilitli}
              onChange={(e) => setTaslak({ ...taslak, yonetici: e.target.checked })}
            />
            Yönetici (Yönetim Paneli’ne girebilir)
          </label>
        </fieldset>
        <p className="not">
          {secili.benimHesabim
            ? 'Kendi durumunuzu ve yöneticiliğinizi değiştiremezsiniz.'
            : secili.admin
              ? 'Admin her zaman yöneticidir ve silinemez.'
              : 'Pasif yapılan kullanıcının açık oturumları hemen kapanır.'}
        </p>
        {!secili.benimHesabim &&
          (onay ? (
            <div className="sifirla-onay">
              <p className="not">{ONAY_METNI[onay]}</p>
              <div className="dugmeler">
                <button
                  type="button"
                  className={onay === 'sil' ? 'dugme sil' : 'dugme ana'}
                  disabled={bekliyor}
                  onClick={onayla}
                >
                  {onay === 'sil' ? 'Evet, hesabı sil' : 'Şifreyi sıfırla'}
                </button>
                <button type="button" className="dugme" autoFocus onClick={() => setOnay(null)}>
                  Vazgeç
                </button>
              </div>
            </div>
          ) : (
            <div className="dugmeler">
              <button type="button" className="dugme" disabled={bekliyor} onClick={() => setOnay('sifirla')}>
                Şifre sıfırla
              </button>
              {o.sil && (
                <button type="button" className="dugme sil" disabled={bekliyor} onClick={() => setOnay('sil')}>
                  Hesabı sil
                </button>
              )}
            </div>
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
