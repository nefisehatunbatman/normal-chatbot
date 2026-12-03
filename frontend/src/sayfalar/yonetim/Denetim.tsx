import { useEffect, useState } from 'react'
import { api } from '../../api'
import type { DenetimSayfasi } from '../../api/yonetimTipleri'
import { hataMetni } from '../../hata'
import { tarihYaz, useTercih } from '../../tercih'

const ISLEM = { soru: 'Soru', yetki: 'Yönetim', giris: 'Giriş', bildirim: 'Bildirim' }
const saat = (z: string) => new Date(z).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
export const sayfaSayisi = (v: Pick<DenetimSayfasi, 'toplam' | 'boyut'>) => Math.max(1, Math.ceil(v.toplam / v.boyut))

export function Denetim({ bildir }: { bildir: (m: string) => void }) {
  const tercih = useTercih()
  const [veri, setVeri] = useState<DenetimSayfasi | null>(null)
  const [ara, setAra] = useState('')
  const [islem, setIslem] = useState('')
  const [sayfa, setSayfa] = useState(1)
  // Arama yazılırken her tuşta istek gitmez; 300 ms durunca gider. Geç gelen eski sonuç yazılmaz.
  useEffect(() => {
    let iptal = false
    const z = setTimeout(
      () => {
        api
          .denetim({ sayfa, ara: ara.trim(), islem })
          .then((v) => {
            if (!iptal) setVeri(v)
          })
          .catch((e) => bildir(hataMetni(e)))
      },
      ara ? 300 : 0,
    )
    return () => {
      iptal = true
      clearTimeout(z)
    }
  }, [bildir, sayfa, ara, islem])
  const son = veri ? sayfaSayisi(veri) : 1
  return (
    <>
      <p className="acik-metin">
        Kim, ne zaman ne yaptı: giriş, soru (metni yazılmaz), yönetim işlemleri ve bildirimler. Kayıtlar değiştirilemez.
      </p>
      <div className="suzgec">
        <input
          type="search"
          aria-label="Kayıtlarda ara"
          placeholder="Kişi ya da ayrıntı ara"
          value={ara}
          onChange={(e) => {
            setAra(e.target.value)
            setSayfa(1)
          }}
        />
        <select
          aria-label="İşlem"
          value={islem}
          onChange={(e) => {
            setIslem(e.target.value)
            setSayfa(1)
          }}
        >
          <option value="">Tüm işlemler</option>
          {Object.entries(ISLEM).map(([k, ad]) => (
            <option key={k} value={k}>
              {ad}
            </option>
          ))}
        </select>
      </div>
      <div className="sar">
        <table>
          <thead>
            <tr>
              <th scope="col">Zaman</th>
              <th scope="col">Kişi</th>
              <th scope="col">İşlem</th>
              <th scope="col">Ayrıntı</th>
            </tr>
          </thead>
          <tbody>
            {veri?.kayitlar.map((d) => (
              <tr key={d.id}>
                <td className="tek">
                  {tarihYaz(d.zaman, tercih.tarih)} {saat(d.zaman)}
                </td>
                <td className="tek">{d.kim}</td>
                <td>{ISLEM[d.islem]}</td>
                <td>{d.ayrinti}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {veri?.toplam === 0 && <p className="not">Eşleşen kayıt yok.</p>}
      {veri && veri.toplam > 0 && (
        <nav className="sayfalama" aria-label="Sayfalar">
          <button className="dugme" disabled={sayfa <= 1} onClick={() => setSayfa(sayfa - 1)}>
            Önceki
          </button>
          <span>
            {sayfa} / {son} · {veri.toplam.toLocaleString('tr-TR')} kayıt
          </span>
          <button className="dugme" disabled={sayfa >= son} onClick={() => setSayfa(sayfa + 1)}>
            Sonraki
          </button>
        </nav>
      )}
    </>
  )
}
