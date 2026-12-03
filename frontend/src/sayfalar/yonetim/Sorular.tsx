import { useEffect, useState } from 'react'
import { api } from '../../api'
import type { KarsilanamayanSoru } from '../../api/yonetimTipleri'
import { BEKLEYEN_DEGISTI } from '../../bekleyen'
import { hataMetni } from '../../hata'
import { tarihYaz, useTercih } from '../../tercih'

export const soruSuz = (liste: KarsilanamayanSoru[], durum: string) =>
  liste.filter((s) => durum === 'hepsi' || (durum === 'incelendi') === s.incelendi)

export function Sorular({ bildir }: { bildir: (m: string) => void }) {
  const tercih = useTercih()
  const [liste, setListe] = useState<KarsilanamayanSoru[] | null>(null)
  const [durum, setDurum] = useState('bekleyen')
  useEffect(() => {
    api
      .karsilanamayanlar()
      .then(setListe)
      .catch((e) => bildir(hataMetni(e)))
  }, [bildir])
  const isaretle = async (s: KarsilanamayanSoru) => {
    try {
      const y = await api.incelendi(s.id, !s.incelendi)
      setListe((l) => l?.map((x) => (x.id === y.id ? y : x)) ?? null)
      // Menüdeki bekleyen sayısı rozeti tazelensin.
      dispatchEvent(new Event(BEKLEYEN_DEGISTI))
    } catch (e) {
      bildir(hataMetni(e))
    }
  }
  const gorunen = liste && soruSuz(liste, durum)
  return (
    <>
      <p className="acik-metin">
        Kullanıcıların “Bu cevap yanlış” diye bildirdiği cevaplar. İncelediklerinizi işaretleyin.
      </p>
      <div className="suzgec">
        <select aria-label="Durum" value={durum} onChange={(e) => setDurum(e.target.value)}>
          <option value="bekleyen">İncelenmeyi bekleyen</option>
          <option value="incelendi">İncelendi</option>
          <option value="hepsi">Hepsi</option>
        </select>
      </div>
      {gorunen?.length === 0 && <p className="not">Bu süzgeçle eşleşen bildirim yok.</p>}
      <ul className="satirlar">
        {gorunen?.map((s) => (
          <li key={s.id} className={s.incelendi ? 'incelendi' : undefined}>
            <span>
              {s.soru}
              <small>
                {s.sebep}
                {s.kim ? ` · ${s.kim}` : ''}
              </small>
              {s.aciklama && <small>“{s.aciklama}”</small>}
            </span>
            <span className="sag">
              <small>{tarihYaz(s.tarih, tercih.tarih)}</small>
              <button className="dugme" aria-pressed={s.incelendi} onClick={() => isaretle(s)}>
                {s.incelendi ? 'İncelendi, geri al' : 'İncelendi'}
              </button>
            </span>
          </li>
        ))}
      </ul>
    </>
  )
}
