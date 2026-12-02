import { useState, type FormEvent } from 'react'
import type { Kaynak, Onizleme } from '../../api/veriTipleri'
import { useSayan } from '../../hareket'
import { SINIR_METNI, sinirli } from '../../parcalar/Indir'
import { Tablo } from '../../parcalar/Tablo'
import { bicimAdi, bosMu, formHatasi, type Form } from './form'

interface Ozellik {
  kaynak: Kaynak
  form: Form
  onizleme: Onizleme | null
  bekliyor: boolean
  onizle: () => void
  indir: () => void
  kaydet: (ad: string) => Promise<boolean>
}

function Toplam({ n }: { n: number }) {
  return useSayan(n, true).toLocaleString('tr-TR')
}

/** Sağ bölmedeki indirme özeti: seçimin sayıları, ön izleme ve düğmeler. */
export function Ozet({ kaynak, form, onizleme, bekliyor, onizle, indir, kaydet }: Ozellik) {
  const [adGir, setAdGir] = useState(false)
  const [ad, setAd] = useState('')
  const hata = formHatasi(form, kaynak) || (onizleme && sinirli(form.bicim, onizleme.toplam) ? SINIR_METNI : '')
  const kapali = bekliyor || !!hata
  const gonder = async (e: FormEvent) => {
    e.preventDefault()
    if (ad.trim() && (await kaydet(ad.trim()))) {
      setAd('')
      setAdGir(false)
    }
  }
  return (
    <div className="kagit">
      <header>
        <h2>İndirme özeti</h2>
        <p>
          {kaynak.alan} · {kaynak.ad}
        </p>
      </header>
      <dl>
        <div>
          <dt>Seçili sütun</dt>
          <dd>{form.sutunlar.length}</dd>
        </div>
        <div>
          <dt>Uygulanan filtre</dt>
          <dd>{form.filtreler.filter((f) => !bosMu(f)).length}</dd>
        </div>
        <div>
          <dt>Satır sayısı</dt>
          <dd>{onizleme ? <Toplam n={onizleme.toplam} /> : 'Ön izleme ile'}</dd>
        </div>
      </dl>
      {onizleme && onizleme.toplam > 0 && (
        <div className="taze onizleme">
          <Tablo tablo={onizleme.tablo} />
          <p className="not onizleme-not">İlk {onizleme.tablo.satirlar.length} satır gösteriliyor.</p>
        </div>
      )}
      {onizleme?.toplam === 0 && (
        <p className="not onizleme-not">Bu seçimle eşleşen kayıt yok. Dönemi genişletin ya da bir filtreyi kaldırın.</p>
      )}
      <footer>
        {hata && (
          <p className="uyari" role="alert">
            {hata}
          </p>
        )}
        <div className="dugmeler">
          <button className="dugme ana" disabled={kapali || onizleme?.toplam === 0} onClick={indir}>
            {bicimAdi(form.bicim)} olarak indir
          </button>
          <button className="dugme" disabled={kapali} onClick={onizle}>
            Ön izleme
          </button>
          {!adGir && (
            <button className="dugme sade" disabled={kapali} onClick={() => setAdGir(true)}>
              Raporlarıma kaydet
            </button>
          )}
        </div>
        {adGir && (
          <form className="ad-gir" onSubmit={gonder}>
            <input
              autoFocus
              aria-label="Rapor adı"
              placeholder="Rapor adı"
              maxLength={80}
              value={ad}
              onChange={(e) => setAd(e.target.value)}
            />
            <button className="dugme" disabled={kapali || !ad.trim()}>
              Kaydet
            </button>
            <button type="button" className="dugme sade" onClick={() => setAdGir(false)}>
              Vazgeç
            </button>
          </form>
        )}
      </footer>
    </div>
  )
}
