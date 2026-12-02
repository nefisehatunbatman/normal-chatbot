import { useState } from 'react'
import { ROLLER, type Departman, type YetkiDegisikligi, type YonetilenKullanici } from '../../api/yonetimTipleri'
import { Etiketler } from './Etiketler'
import { kullaniciSuz, tahminAlan, yoneticiTahmini } from './yetki'

interface Ozellik {
  liste: YonetilenKullanici[] | null
  taslak: YetkiDegisikligi | null
  seciliId: string
  hepsi: string[]
  departmanlar: Departman[]
  sec: (k: YonetilenKullanici) => void
  ekle: () => void
}

export function Kullanicilar({ liste, taslak, seciliId, hepsi, departmanlar, sec, ekle }: Ozellik) {
  const [ara, setAra] = useState('')
  const [rol, setRol] = useState('')
  const gorunen = liste && kullaniciSuz(liste, ara, rol)
  return (
    <>
      <p className="acik-metin">Kullanıcının departmanını ve rolünü belirleyin; görebileceği veri buna göre açılır.</p>
      <div className="suzgec">
        <input
          type="search"
          aria-label="Kullanıcı ara"
          placeholder="Kullanıcı ara"
          value={ara}
          onChange={(e) => setAra(e.target.value)}
        />
        <select aria-label="Rol" value={rol} onChange={(e) => setRol(e.target.value)}>
          <option value="">Tüm roller</option>
          {ROLLER.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
        <button className="dugme ana" onClick={ekle}>
          Kullanıcı ekle
        </button>
      </div>
      <div className="sar">
        <table>
          <thead>
            <tr>
              <th scope="col">Kullanıcı</th>
              <th scope="col">Departman</th>
              <th scope="col">Rol</th>
              <th scope="col">Görebildiği alanlar</th>
              <th scope="col">Durum</th>
            </tr>
          </thead>
          <tbody>
            {gorunen?.map((k) => {
              // Seçili satır kaydedilmemiş taslağı gösterir.
              const g =
                k.id === seciliId && taslak
                  ? { ...k, ...taslak, alanlar: tahminAlan(taslak, departmanlar), yonetici: yoneticiTahmini(taslak) }
                  : k
              return (
                <tr key={k.id} className={k.id === seciliId ? 'secili' : ''} onClick={() => sec(k)}>
                  <td>
                    <button
                      aria-pressed={k.id === seciliId}
                      onClick={(e) => {
                        e.stopPropagation()
                        sec(k)
                      }}
                    >
                      {k.adSoyad}
                      <small>{k.eposta}</small>
                    </button>
                  </td>
                  <td>{g.departman}</td>
                  <td>
                    {g.rol}
                    {g.yonetici && <small>Yönetici</small>}
                  </td>
                  <td>
                    <Etiketler alanlar={g.alanlar} hepsi={hepsi} />
                  </td>
                  <td className={g.aktif ? 'aktif' : 'pasif'}>{g.aktif ? 'Aktif' : 'Pasif'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {gorunen?.length === 0 && <p className="not">Bu aramayla eşleşen kullanıcı yok.</p>}
    </>
  )
}
