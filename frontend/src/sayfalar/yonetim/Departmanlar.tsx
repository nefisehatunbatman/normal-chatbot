import type { Departman } from '../../api/yonetimTipleri'
import { Etiketler } from './Etiketler'

export function Departmanlar({ liste, hepsi }: { liste: Departman[]; hepsi: string[] }) {
  return (
    <>
      <p className="acik-metin">Departmanlar, kişi sayıları ve ilgili oldukları ERP alanları.</p>
      <div className="sar">
        <table>
          <thead>
            <tr>
              <th scope="col">Departman</th>
              <th scope="col" className="sayi">
                Kişi
              </th>
              <th scope="col">ERP alanları</th>
            </tr>
          </thead>
          <tbody>
            {liste.map((d) => (
              <tr key={d.id}>
                <td>{d.ad}</td>
                <td className="sayi">{d.kisi}</td>
                <td>
                  <Etiketler alanlar={d.alanlar} hepsi={hepsi} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
