import { useId, useState, type FormEvent } from 'react'
import { api } from '../api'
import type { Cevap } from '../api/tipler'
import { hataMetni } from '../hata'

// Arka uçtaki listeyle aynı (api/uclar/sohbet.py, SEBEPLER).
const SEBEPLER = [
  'Soruyu yanlış anladı',
  'Bilgi yanlış',
  'Eksik ya da yarım cevap',
  'Görünüm bozuk (biçim, tablo, formül)',
  'Diğer',
]

export function CevapAlti({ cevap, bildir }: { cevap: Cevap; bildir: (m: string) => void }) {
  const [acik, setAcik] = useState<'hesap' | 'yanlis' | null>(null)
  const [sebep, setSebep] = useState('')
  const [not, setNot] = useState('')
  const [bildirildi, setBildirildi] = useState(!!cevap.bildirildi)
  const [bekliyor, setBekliyor] = useState(false)
  const id = useId()
  const gonder = async (e: FormEvent) => {
    e.preventDefault()
    setBekliyor(true)
    try {
      await api.yanlisBildir(cevap.mesajId, sebep, not.trim())
      setBildirildi(true)
      setAcik(null)
      bildir('Bildiriminiz sistem yöneticisine iletildi.')
    } catch (h) {
      bildir(hataMetni(h))
    } finally {
      setBekliyor(false)
    }
  }
  const cevir = (k: 'hesap' | 'yanlis') => setAcik(acik === k ? null : k)
  return (
    <div className="cevap-alti">
      <div className="cevap-dugme">
        {cevap.hesap && (
          <button aria-expanded={acik === 'hesap'} aria-controls={id} onClick={() => cevir('hesap')}>
            Nasıl hesaplandı?
          </button>
        )}
        {bildirildi ? (
          <span>Yanlış olarak bildirildi</span>
        ) : (
          <button aria-expanded={acik === 'yanlis'} aria-controls={id} onClick={() => cevir('yanlis')}>
            Bu cevap yanlış
          </button>
        )}
      </div>
      {acik && (
        <div className="cevap-kutu" id={id} key={acik}>
          {acik === 'hesap' && cevap.hesap ? (
            <>
              <dl>
                {cevap.hesap.maddeler.map(([ad, deger]) => (
                  <div key={ad}>
                    <dt>{ad}</dt>
                    <dd>{deger}</dd>
                  </div>
                ))}
              </dl>
              {cevap.hesap.sorgu && (
                <details>
                  <summary>Sorguyu göster</summary>
                  <pre>{cevap.hesap.sorgu}</pre>
                </details>
              )}
            </>
          ) : (
            <form onSubmit={gonder}>
              <fieldset>
                <legend>Ne yanlış?</legend>
                {SEBEPLER.map((s) => (
                  <label key={s}>
                    <input type="radio" name={id} checked={sebep === s} onChange={() => setSebep(s)} />
                    {s}
                  </label>
                ))}
              </fieldset>
              <input
                aria-label="Açıklama, isteğe bağlı"
                placeholder="Açıklama (isteğe bağlı)"
                maxLength={300}
                value={not}
                onChange={(e) => setNot(e.target.value)}
              />
              <p className="not">Sorunuz ve açıklamanız yöneticiye iletilir.</p>
              <div className="dugmeler">
                <button className="dugme ana" disabled={!sebep || bekliyor}>
                  Bildir
                </button>
                <button type="button" className="dugme" onClick={() => setAcik(null)}>
                  Vazgeç
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  )
}
