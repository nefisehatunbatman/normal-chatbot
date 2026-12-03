import { useState } from 'react'
import type { YetkiDegisikligi, YonetilenKullanici } from '../../api/yonetimTipleri'
import { kullaniciSuz, yetkiAdi } from './yetki'

interface Ozellik {
  liste: YonetilenKullanici[] | null
  taslak: YetkiDegisikligi | null
  seciliId: string
  sec: (k: YonetilenKullanici) => void
  ekle: () => void
}

export function Kullanicilar({ liste, taslak, seciliId, sec, ekle }: Ozellik) {
  const [ara, setAra] = useState('')
  const [yetki, setYetki] = useState('')
  const gorunen = liste && kullaniciSuz(liste, ara, yetki)
  return (
    <>
      <p className="acik-metin">Kullanıcı ekleyin, pasifleştirin, yönetici yapın ya da şifresini sıfırlayın.</p>
      <div className="suzgec">
        <input
          type="search"
          aria-label="Kullanıcı ara"
          placeholder="Kullanıcı ara"
          value={ara}
          onChange={(e) => setAra(e.target.value)}
        />
        <select aria-label="Yetki" value={yetki} onChange={(e) => setYetki(e.target.value)}>
          <option value="">Herkes</option>
          <option value="yonetici">Yöneticiler</option>
          <option value="kullanici">Kullanıcılar</option>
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
              <th scope="col">Yetki</th>
              <th scope="col">Durum</th>
            </tr>
          </thead>
          <tbody>
            {gorunen?.map((k) => {
              // Seçili satır kaydedilmemiş taslağı gösterir.
              const g = k.id === seciliId && taslak ? { ...k, ...taslak } : k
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
                  <td>{yetkiAdi(g)}</td>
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
