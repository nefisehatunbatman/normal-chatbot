import { KOSULLAR, type Filtre, type FiltreAlani, type Kosul } from '../../api/veriTipleri'
import { filtreHatasi, yeniFiltre, type SatirFiltre } from './form'
import type { FormOzellik } from './VeriFormu'

export function Filtreler({ kaynak, form, degis }: FormOzellik) {
  const filtreDegis = (no: number, p: Partial<Filtre>) =>
    degis({ filtreler: form.filtreler.map((f) => (f.no === no ? { ...f, ...p } : f)) })
  const alanBul = (id: string) => kaynak.filtreAlanlari.find((a) => a.id === id) ?? kaynak.filtreAlanlari[0]
  return (
    <section className="blok">
      <h2>Filtreler</h2>
      {form.filtreler.length === 0 && <p className="not">Filtre yok, dönemdeki bütün kayıtlar gelir.</p>}
      {form.filtreler.map((f, i) => (
        <div key={f.no}>
          {i > 0 && <p className="ve">VE</p>}
          <FiltreSatiri
            f={f}
            alan={alanBul(f.alan)}
            alanlar={kaynak.filtreAlanlari}
            degis={(p) => filtreDegis(f.no, p)}
            alanSec={(id) => {
              const { alan, kosul } = yeniFiltre(alanBul(id))
              filtreDegis(f.no, { alan, kosul, deger: '', deger2: '' })
            }}
            sil={() => degis({ filtreler: form.filtreler.filter((x) => x.no !== f.no) })}
          />
        </div>
      ))}
      <div className="dugmeler">
        <button
          className="dugme"
          onClick={() => degis({ filtreler: [...form.filtreler, yeniFiltre(kaynak.filtreAlanlari[0])] })}
        >
          Filtre ekle
        </button>
        {form.filtreler.length > 0 && (
          <button className="dugme sade" onClick={() => degis({ filtreler: [] })}>
            Tümünü temizle
          </button>
        )}
      </div>
    </section>
  )
}

interface SatirOzellik {
  f: SatirFiltre
  alan: FiltreAlani
  alanlar: FiltreAlani[]
  degis: (p: Partial<Filtre>) => void
  alanSec: (id: string) => void
  sil: () => void
}

function FiltreSatiri({ f, alan, alanlar, degis, alanSec, sil }: SatirOzellik) {
  const hata = filtreHatasi(f, alan.tur)
  return (
    <div className="filtre yeni-filtre">
      <select aria-label="Alan" value={f.alan} onChange={(e) => alanSec(e.target.value)}>
        {alanlar.map((a) => (
          <option key={a.id} value={a.id}>
            {a.ad}
          </option>
        ))}
      </select>
      <select
        aria-label="Koşul"
        value={f.kosul}
        onChange={(e) => degis({ kosul: e.target.value as Kosul, deger2: '' })}
      >
        {KOSULLAR[alan.tur].map(([k, ad]) => (
          <option key={k} value={k}>
            {ad}
          </option>
        ))}
      </select>
      <div className="deger">
        {alan.tur === 'liste' ? (
          <select aria-label="Değer" value={f.deger} onChange={(e) => degis({ deger: e.target.value })}>
            <option value="">Seçin</option>
            {alan.secenekler?.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        ) : (
          <input
            aria-label="Değer"
            type={alan.tur === 'sayi' ? 'number' : 'text'}
            step="any"
            placeholder={alan.ornek}
            value={f.deger}
            onChange={(e) => degis({ deger: e.target.value })}
          />
        )}
        {f.kosul === 'arasinda' && (
          <>
            ile
            <input
              aria-label="İkinci değer"
              type="number"
              step="any"
              value={f.deger2}
              onChange={(e) => degis({ deger2: e.target.value })}
            />
          </>
        )}
        {alan.birim && <span>{alan.birim}</span>}
      </div>
      <button type="button" className="dugme" onClick={sil}>
        Sil
      </button>
      <small className={hata ? 'uyari' : 'not'}>{hata || alan.ipucu}</small>
    </div>
  )
}
