import { useState } from 'react'
import { api } from '../../api'
import { hataMetni } from '../../hata'
import type { HesapOzellik } from './Hesabim'

export function Veri({ bildir, sayfa, gecmisSilindi }: Pick<HesapOzellik, 'bildir' | 'sayfa' | 'gecmisSilindi'>) {
  const [onay, setOnay] = useState(false)
  const [bekliyor, setBekliyor] = useState(false)
  const sil = async () => {
    setBekliyor(true)
    try {
      await api.gecmisSil()
      gecmisSilindi()
      bildir('Sohbet geçmişi silindi.')
    } catch (h) {
      bildir(hataMetni(h))
    } finally {
      setOnay(false)
      setBekliyor(false)
    }
  }
  return (
    <>
      <p className="acik-metin">Sohbetlerinizi ve indirme geçmişinizi buradan yönetirsiniz.</p>
      <ul className="satirlar">
        <li>
          <span>
            İndirme geçmişi<small>Daha önce indirdiğiniz dosyalar</small>
          </span>
          <button className="dugme" onClick={() => sayfa('İndirme geçmişi')}>
            Geçmişi aç
          </button>
        </li>
        <li>
          <span>
            Sohbet geçmişi
            <small>
              {onay ? 'Bütün sohbetler kalıcı olarak silinecek. Bu işlem geri alınamaz.' : 'Denetim kaydı silinmez.'}
            </small>
          </span>
          {onay ? (
            <span className="dugmeler">
              <button className="dugme" autoFocus disabled={bekliyor} onClick={() => setOnay(false)}>
                Vazgeç
              </button>
              <button className="dugme sil" disabled={bekliyor} onClick={sil}>
                Evet, hepsini sil
              </button>
            </span>
          ) : (
            <button className="dugme sil" onClick={() => setOnay(true)}>
              Sohbet geçmişini sil
            </button>
          )}
        </li>
      </ul>
    </>
  )
}
