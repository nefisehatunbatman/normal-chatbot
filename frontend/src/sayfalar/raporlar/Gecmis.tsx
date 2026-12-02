import { useEffect, useState } from 'react'
import { api } from '../../api'
import type { Indirme } from '../../api/veriTipleri'
import { hataMetni } from '../../hata'
import { tarihYaz, useTercih } from '../../tercih'
import { bicimAdi } from './form'

export function Gecmis({ bildir }: { bildir: (m: string) => void }) {
  const tercih = useTercih()
  const [liste, setListe] = useState<Indirme[] | null>(null)
  useEffect(() => {
    api
      .indirmeler()
      .then(setListe)
      .catch((e) => bildir(hataMetni(e)))
  }, [bildir])
  return (
    <>
      <p className="acik-metin">Bu sayfadan indirdiğiniz dosyalar.</p>
      {liste?.length === 0 && <p>Henüz dosya indirmediniz.</p>}
      <ul className="satirlar">
        {liste?.map((i) => (
          <li key={i.id}>
            <span>
              {i.kaynakAdi}
              <small>{tarihYaz(i.tarih, tercih.tarih)}</small>
            </span>
            <span>
              {bicimAdi(i.bicim)}, {i.satir.toLocaleString('tr-TR')} satır
            </span>
          </li>
        ))}
      </ul>
    </>
  )
}
