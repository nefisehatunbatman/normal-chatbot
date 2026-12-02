import { SATIR_SINIRI } from '../../api/tipler'
import type { Kaynak, Onizleme } from '../../api/veriTipleri'
import { SINIR_METNI, sinirli } from '../../parcalar/Indir'
import { tarihYaz, useTercih } from '../../tercih'
import { DonemSecimi } from './DonemSecimi'
import { Filtreler } from './Filtreler'
import { BICIMLER, type Form } from './form'

export interface FormOzellik {
  kaynak: Kaynak
  form: Form
  degis: (p: Partial<Form>) => void
}

interface Ozellik extends FormOzellik {
  kaynaklar: Kaynak[]
  onizleme: Onizleme | null
  kaynakSec: (id: string) => void
}

export function VeriFormu({ kaynaklar, kaynak, form, onizleme, degis, kaynakSec }: Ozellik) {
  const tercih = useTercih()
  return (
    <>
      <p className="acik-metin">ERP verisini süzün, sütunları seçin ve dosya olarak indirin.</p>
      <section className="blok">
        <h2>Veri kaynağı</h2>
        <label className="alan">
          <span className="gizli-metin">Veri kaynağı</span>
          <select id="kaynak" value={kaynak.id} onChange={(e) => kaynakSec(e.target.value)}>
            {kaynaklar.map((k) => (
              <option key={k.id} value={k.id}>
                {k.alan} · {k.ad}
              </option>
            ))}
          </select>
        </label>
        <p className="not">
          {kaynak.aciklama}. Verinin son tarihi: {tarihYaz(kaynak.sonTarih, tercih.tarih)}
        </p>
      </section>
      <DonemSecimi kaynak={kaynak} form={form} degis={degis} />
      <Filtreler kaynak={kaynak} form={form} degis={degis} />
      <Sutunlar kaynak={kaynak} form={form} degis={degis} />
      <Bicimler form={form} degis={degis} onizleme={onizleme} />
    </>
  )
}

function Sutunlar({ kaynak, form, degis }: FormOzellik) {
  const hepsi = kaynak.sutunlar.map((s) => s.id)
  // Seçim sırası değil, kaynaktaki sütun sırası korunur.
  const sec = (id: string, acik: boolean) => {
    const secili = acik ? [...form.sutunlar, id] : form.sutunlar.filter((x) => x !== id)
    degis({ sutunlar: hepsi.filter((x) => secili.includes(x)) })
  }
  return (
    <section className="blok">
      <h2>
        Sütunlar{' '}
        <span>
          {form.sutunlar.length}/{kaynak.sutunlar.length} seçili
        </span>
      </h2>
      <div className="sutunlar">
        {kaynak.sutunlar.map((s) => (
          <label key={s.id}>
            <input
              type="checkbox"
              checked={form.sutunlar.includes(s.id)}
              onChange={(e) => sec(s.id, e.target.checked)}
            />
            {s.ad}
          </label>
        ))}
      </div>
      <div className="dugmeler">
        <button className="dugme" onClick={() => degis({ sutunlar: hepsi })}>
          Tümünü seç
        </button>
        <button className="dugme sade" onClick={() => degis({ sutunlar: [] })}>
          Seçimi kaldır
        </button>
      </div>
    </section>
  )
}

function Bicimler({ form, degis, onizleme }: Omit<FormOzellik, 'kaynak'> & { onizleme: Onizleme | null }) {
  return (
    <section className="blok">
      <h2>Dosya formatı</h2>
      <fieldset className="bicimler">
        <legend className="gizli-metin">Dosya formatı</legend>
        {BICIMLER.map(([b, ad, acik]) => {
          const kapali = !!onizleme && sinirli(b, onizleme.toplam)
          return (
            <label key={b} className={kapali ? 'pasif' : undefined} title={kapali ? SINIR_METNI : undefined}>
              <input
                type="radio"
                name="bicim"
                disabled={kapali}
                checked={form.bicim === b}
                onChange={() => degis({ bicim: b })}
              />
              <b>{ad}</b>
              <small>.{b}</small>
              <small>{kapali ? `En fazla ${SATIR_SINIRI.toLocaleString('tr-TR')} satır` : acik}</small>
            </label>
          )
        })}
      </fieldset>
    </section>
  )
}
