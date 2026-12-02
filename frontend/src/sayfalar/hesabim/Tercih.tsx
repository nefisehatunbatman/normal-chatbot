import { useState } from 'react'
import type { Tercihler } from '../../api/tipler'
import { useTercih } from '../../tercih'

const TEMALAR = [
  ['koyu', 'Koyu'],
  ['acik', 'Açık'],
  ['sistem', 'Sistem'],
] as const

export function Tercih({ kaydet }: { kaydet: (t: Tercihler) => Promise<void> }) {
  const tercih = useTercih()
  const [t, setT] = useState(tercih)
  // Kayıtlı tercih değişince (başka sekmeden ya da kaydedince) form ona döner.
  const [onceki, setOnceki] = useState(tercih)
  if (onceki !== tercih) {
    setOnceki(tercih)
    setT(tercih)
  }
  const degisti = JSON.stringify(t) !== JSON.stringify(tercih)
  const alan = <K extends keyof Tercihler>(k: K) => ({
    id: 'tercih-' + k,
    value: t[k] as string,
    onChange: (e: { target: { value: string } }) => setT({ ...t, [k]: e.target.value }),
  })
  // Tema anında uygulanır; kaydedilmemiş diğer seçimler korunur.
  const temaSec = async (tema: Tercihler['tema']) => {
    const bekleyen = { ...t, tema }
    await kaydet({ ...tercih, tema })
    setT(bekleyen)
  }
  return (
    <>
      <p className="acik-metin">Tema seçildiği anda uygulanır. Diğer seçimler Kaydet ile geçerli olur.</p>
      <fieldset className="tema">
        <legend>Tema</legend>
        <div className="dugmeler">
          {TEMALAR.map(([k, ad]) => (
            <label key={k}>
              <input type="radio" name="tema" checked={tercih.tema === k} onChange={() => temaSec(k)} />
              {ad}
            </label>
          ))}
        </div>
      </fieldset>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault()
          kaydet({ ...t, tema: tercih.tema })
        }}
      >
        <label className="alan">
          Varsayılan indirme formatı
          <select {...alan('bicim')}>
            <option value="xlsx">Excel (.xlsx)</option>
            <option value="csv">CSV (.csv)</option>
            <option value="pdf">PDF (.pdf)</option>
            <option value="docx">Word (.docx)</option>
            <option value="png">PNG (.png)</option>
          </select>
        </label>
        <label className="alan">
          Sayı biçimi
          <select {...alan('sayi')}>
            <option value="tr">1.234,56 (Türkçe)</option>
            <option value="en">1,234.56 (İngilizce)</option>
          </select>
        </label>
        <label className="alan">
          Tarih biçimi
          <select {...alan('tarih')}>
            <option value="gun.ay.yil">24.11.2026</option>
            <option value="gun/ay/yil">24/11/2026</option>
            <option value="yil-ay-gun">2026-11-24</option>
          </select>
        </label>
        <label className="alan">
          CSV ayracı
          <select {...alan('ayrac')}>
            <option value=";">Noktalı virgül ( ; ), Türkçe Excel</option>
            <option value=",">Virgül ( , )</option>
          </select>
        </label>
        <div className="tam dugmeler">
          <button className="dugme ana" disabled={!degisti}>
            Kaydet
          </button>
        </div>
      </form>
    </>
  )
}
