import { useEffect, useState } from 'react'
import { api } from '../../api'
import type { Kullanici } from '../../api/tipler'
import type { Departman, EklenenKullanici, YetkiDegisikligi, YonetilenKullanici } from '../../api/yonetimTipleri'
import { useBekleyen } from '../../bekleyen'
import { onayHazirla } from '../../hareket'
import { hataMetni } from '../../hata'
import { BolumSayfasi } from '../../parcalar/BolumSayfasi'
import { Denetim } from './Denetim'
import { Departmanlar } from './Departmanlar'
import { Ekle } from './Ekle'
import { KullaniciPaneli } from './KullaniciPaneli'
import { Kullanicilar } from './Kullanicilar'
import { Sorular } from './Sorular'
import { ayniMi, taslakYap } from './yetki'
import { ADRESLER } from '../../yol'

const BOLUMLER: [string, string][] = [
  ['kullanicilar', 'Kullanıcılar'],
  ['departmanlar', 'Departmanlar'],
  ['sorular', 'Karşılanamayan sorular'],
  ['denetim', 'Denetim kaydı'],
]
const ONCE_KAYDET = 'Önce değişikliği kaydedin ya da vazgeçin.'
// Yönetim Paneli, Hesabım'ın bölüm listesinden açılır; geri dönüş de oraya.
const HESABIMA = { ad: 'Hesabıma dön', adres: ADRESLER['Hesabım'] }

interface Ozellik {
  bolum: string
  kullanici: Kullanici
  bildir: (m: string) => void
  sayfa: (ad: string) => void
}

export function Yonetim({ bolum, kullanici, bildir, sayfa }: Ozellik) {
  const bekleyen = useBekleyen(true)
  const [liste, setListe] = useState<YonetilenKullanici[] | null>(null)
  const [departmanlar, setDepartmanlar] = useState<Departman[]>([])
  const [seciliId, setSeciliId] = useState('')
  const [taslak, setTaslak] = useState<YetkiDegisikligi | null>(null)
  const [ekle, setEkle] = useState(false)
  const [bekliyor, setBekliyor] = useState(false)
  // Yeni verilen geçici şifre: yalnız ilgili kullanıcının panelinde, bir kez gösterilir.
  const [gecici, setGecici] = useState<{ id: string; sifre: string } | null>(null)
  const acik = (BOLUMLER.find(([b]) => b === bolum) ?? BOLUMLER[0])[0]
  const hepsi = kullanici.tumAlanlar
  const secili = liste?.find((k) => k.id === seciliId)
  const degisti = !!secili && !!taslak && !ayniMi(taslak, taslakYap(secili))
  const kullanicilarda = acik === 'kullanicilar'

  useEffect(() => {
    api
      .kullanicilar()
      .then(setListe)
      .catch((e) => bildir(hataMetni(e)))
  }, [bildir])
  // Kullanıcı listesi değişince departmanlardaki kişi sayıları da tazelenir.
  useEffect(() => {
    api
      .departmanlar()
      .then(setDepartmanlar)
      .catch((e) => bildir(hataMetni(e)))
  }, [bildir, liste])

  const sec = (k: YonetilenKullanici) => {
    if (degisti && k.id !== seciliId) return bildir(ONCE_KAYDET)
    if (k.id === seciliId && degisti) return
    if (k.id !== seciliId) setGecici(null)
    setSeciliId(k.id)
    setTaslak(taslakYap(k))
    setEkle(false)
  }
  const ekleAc = () => {
    if (degisti) return bildir(ONCE_KAYDET)
    setSeciliId('')
    setTaslak(null)
    setEkle(true)
  }
  const eklendi = ({ geciciSifre, ...k }: EklenenKullanici) => {
    setListe((l) => [...(l ?? []), k])
    setEkle(false)
    setSeciliId(k.id)
    setTaslak(taslakYap(k))
    setGecici({ id: k.id, sifre: geciciSifre })
    bildir('Kullanıcı eklendi. Geçici şifresini kişiye iletin.')
  }
  const sifreSifirla = async () => {
    setBekliyor(true)
    try {
      const { geciciSifre } = await api.sifreSifirla(seciliId)
      setGecici({ id: seciliId, sifre: geciciSifre })
      bildir('Şifre sıfırlandı. Açık oturumları kapatıldı.')
    } catch (e) {
      bildir(hataMetni(e))
    } finally {
      setBekliyor(false)
    }
  }
  const kaydet = async () => {
    if (!taslak) return
    const onay = onayHazirla()
    setBekliyor(true)
    try {
      const y = await api.yetkiKaydet(seciliId, taslak)
      setListe((l) => l?.map((k) => (k.id === y.id ? y : k)) ?? null)
      setTaslak(taslakYap(y))
      onay()
      bildir('Yetki kaydedildi.')
    } catch (e) {
      bildir(hataMetni(e))
    } finally {
      setBekliyor(false)
    }
  }
  const kapat = () => {
    if (degisti && secili) setTaslak(taslakYap(secili))
    else {
      setSeciliId('')
      setGecici(null)
    }
  }

  let yan = null
  if (kullanicilarda && ekle)
    yan = <Ekle departmanlar={departmanlar} kapat={() => setEkle(false)} bildir={bildir} eklendi={eklendi} />
  else if (kullanicilarda && secili && taslak)
    yan = (
      <KullaniciPaneli
        key={secili.id}
        secili={secili}
        taslak={taslak}
        setTaslak={setTaslak}
        departmanlar={departmanlar}
        hepsi={hepsi}
        degisti={degisti}
        bekliyor={bekliyor}
        kaydet={kaydet}
        kapat={kapat}
        gecici={gecici?.id === secili.id ? gecici.sifre : null}
        geciciKapat={() => setGecici(null)}
        sifreSifirla={sifreSifirla}
      />
    )

  return (
    <BolumSayfasi
      kok="yonetim"
      baslik="Yönetim Paneli"
      bolumler={BOLUMLER}
      acik={acik}
      kullanici={kullanici}
      etiket="Yönetim Paneli bölümleri"
      acEtiket="Yönetim Paneli bölümlerini aç"
      sinif="hesap veri yonetim"
      rozet={{ sorular: bekleyen }}
      geri={HESABIMA}
      sayfa={sayfa}
      yan={yan}
      yanEtiket="Kullanıcı ayrıntısı"
    >
      {kullanicilarda && (
        <Kullanicilar
          departmanlar={departmanlar}
          liste={liste}
          taslak={taslak}
          seciliId={seciliId}
          hepsi={hepsi}
          sec={sec}
          ekle={ekleAc}
        />
      )}
      {acik === 'departmanlar' && <Departmanlar liste={departmanlar} hepsi={hepsi} />}
      {acik === 'sorular' && <Sorular bildir={bildir} />}
      {acik === 'denetim' && <Denetim bildir={bildir} />}
    </BolumSayfasi>
  )
}
