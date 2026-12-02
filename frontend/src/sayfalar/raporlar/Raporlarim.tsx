import { useEffect, useState } from 'react'
import { api } from '../../api'
import type { KayitliRapor } from '../../api/veriTipleri'
import { hataMetni } from '../../hata'
import { bicimAdi } from './form'

interface Ozellik {
  ac: (r: KayitliRapor) => void
  bildir: (m: string) => void
}

export function Raporlarim({ ac, bildir }: Ozellik) {
  const [liste, setListe] = useState<KayitliRapor[] | null>(null)
  const [onay, setOnay] = useState('')
  useEffect(() => {
    api
      .raporlar()
      .then(setListe)
      .catch((e) => bildir(hataMetni(e)))
  }, [bildir])
  const sil = async (id: string) => {
    try {
      await api.raporSil(id)
      setListe((l) => l?.filter((r) => r.id !== id) ?? null)
      bildir('Rapor silindi.')
    } catch (e) {
      bildir(hataMetni(e))
    }
  }
  return (
    <>
      <p className="acik-metin">
        Kaydettiğiniz dönem, filtre ve sütun seçimleri. Açınca güncel veriyle indirebilirsiniz.
      </p>
      {liste?.length === 0 && (
        <p>Kayıtlı rapor yok. Veri indir bölümünde seçimlerinizi yapıp Raporlarıma kaydet düğmesine basın.</p>
      )}
      <ul className="satirlar">
        {liste?.map((r) => (
          <li key={r.id}>
            <span>
              {r.ad}
              <small>
                {r.kaynakAdi}, {bicimAdi(r.istek.bicim)}
              </small>
            </span>
            <span className="dugmeler">
              {onay === r.id ? (
                <>
                  <button className="dugme sade" autoFocus onClick={() => setOnay('')}>
                    Vazgeç
                  </button>
                  <button className="dugme sil" onClick={() => sil(r.id)}>
                    Evet, sil
                  </button>
                </>
              ) : (
                <>
                  <button className="dugme" onClick={() => ac(r)}>
                    Aç
                  </button>
                  <button className="dugme sade" onClick={() => setOnay(r.id)}>
                    Sil
                  </button>
                </>
              )}
            </span>
          </li>
        ))}
      </ul>
    </>
  )
}
