import type { Form } from './form'
import type { FormOzellik } from './VeriFormu'

export function DonemSecimi({ kaynak, form, degis }: FormOzellik) {
  return (
    <section className="blok">
      <h2>Dönem</h2>
      {!kaynak.donemli ? (
        <p className="not">Bu kaynakta dönem yok, güncel durum indirilir.</p>
      ) : (
        <>
          <fieldset className="tema">
            <legend className="gizli-metin">Dönem türü</legend>
            <div className="dugmeler">
              <label>
                <input
                  type="radio"
                  name="donem"
                  checked={form.donemTur === 'son'}
                  onChange={() => degis({ donemTur: 'son' })}
                />
                Hızlı seçim
              </label>
              <label>
                <input
                  type="radio"
                  name="donem"
                  checked={form.donemTur === 'aralik'}
                  onChange={() => degis({ donemTur: 'aralik' })}
                />
                Özel tarih aralığı
              </label>
            </div>
          </fieldset>
          {form.donemTur === 'son' ? (
            <div className="donem">
              Son
              <input
                id="sayi"
                aria-label="Dönem sayısı"
                type="number"
                min={1}
                max={999}
                value={form.sayi}
                onChange={(e) => degis({ sayi: e.target.value })}
              />
              <select
                id="birim"
                aria-label="Dönem birimi"
                value={form.birim}
                onChange={(e) => degis({ birim: e.target.value as Form['birim'] })}
              >
                <option value="gun">Gün</option>
                <option value="hafta">Hafta</option>
                <option value="ay">Ay</option>
                <option value="yil">Yıl</option>
              </select>
            </div>
          ) : (
            <div className="form">
              <label className="alan">
                Başlangıç
                <input
                  id="baslangic"
                  type="date"
                  max={form.bitis}
                  value={form.baslangic}
                  onChange={(e) => degis({ baslangic: e.target.value })}
                />
              </label>
              <label className="alan">
                Bitiş
                <input
                  id="bitis"
                  type="date"
                  min={form.baslangic}
                  value={form.bitis}
                  onChange={(e) => degis({ bitis: e.target.value })}
                />
              </label>
            </div>
          )}
        </>
      )}
    </section>
  )
}
