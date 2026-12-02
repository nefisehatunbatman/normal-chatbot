import type { Kullanici, Tercihler } from '../../api/tipler'
import { useBekleyen } from '../../bekleyen'
import { BolumSayfasi } from '../../parcalar/BolumSayfasi'
import { Ikon } from '../../parcalar/Ikon'
import { Guvenlik } from './Guvenlik'
import { Profil } from './Profil'
import { Tercih } from './Tercih'
import { Veri } from './Veri'
import { Yetkiler } from './Yetkiler'
import { ADRESLER } from '../../yol'

const BOLUMLER: [string, string][] = [
  ['profil', 'Profil'],
  ['guvenlik', 'Güvenlik'],
  ['tercihler', 'Tercihler'],
  ['yetkilerim', 'Yetkilerim'],
  ['veri', 'Veri ve geçmiş'],
]

export interface HesapOzellik {
  bolum: string
  kullanici: Kullanici
  setKullanici: (k: Kullanici) => void
  tercihKaydet: (t: Tercihler) => Promise<void>
  bildir: (m: string) => void
  sayfa: (ad: string) => void
  gecmisSilindi: () => void
}

export function Hesabim({ bolum, kullanici, setKullanici, tercihKaydet, bildir, sayfa, gecmisSilindi }: HesapOzellik) {
  const acik = (BOLUMLER.find(([k]) => k === bolum) ?? BOLUMLER[0])[0]
  // Yönetim Paneli yalnızca yöneticiye (arka uçta Genel yönetici rolü) ve listenin en sonunda görünür:
  // öteki kullanıcılarda öğe hiç çizilmez, üstteki bölümler yer değiştirmez.
  const bekleyen = useBekleyen(kullanici.yonetici)
  const baglantilar = kullanici.yonetici
    ? [{ ad: 'Yönetim Paneli', adres: ADRESLER['Yönetim Paneli'], rozet: bekleyen }]
    : []
  return (
    <BolumSayfasi
      kok="hesabim"
      baslik="Hesabım"
      bolumler={BOLUMLER}
      acik={acik}
      kullanici={kullanici}
      etiket="Hesap bölümleri"
      acEtiket="Hesap bölümlerini aç"
      acDugmesi={<Ikon ad="liste" />}
      sinif="hesap"
      baglantilar={baglantilar}
      sayfa={sayfa}
    >
      {acik === 'profil' && <Profil kullanici={kullanici} setKullanici={setKullanici} bildir={bildir} />}
      {acik === 'guvenlik' && <Guvenlik bildir={bildir} />}
      {acik === 'tercihler' && <Tercih kaydet={tercihKaydet} />}
      {acik === 'yetkilerim' && <Yetkiler kullanici={kullanici} />}
      {acik === 'veri' && <Veri bildir={bildir} sayfa={sayfa} gecmisSilindi={gecmisSilindi} />}
    </BolumSayfasi>
  )
}
