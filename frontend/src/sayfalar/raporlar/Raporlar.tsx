import { useEffect, useRef, useState } from 'react'
import { api } from '../../api'
import type { Kullanici } from '../../api/tipler'
import type { Kaynak, KayitliRapor, Onizleme } from '../../api/veriTipleri'
import { dosyaIndir } from '../../dosya'
import { onayHazirla } from '../../hareket'
import { hataMetni } from '../../hata'
import { BolumSayfasi } from '../../parcalar/BolumSayfasi'
import { useTercih } from '../../tercih'
import { bosForm, istekYap, rapordanForm, type Form } from './form'
import { Gecmis } from './Gecmis'
import { Ozet } from './Ozet'
import { Raporlarim } from './Raporlarim'
import { VeriFormu } from './VeriFormu'

const BOLUMLER: [string, string][] = [
  ['veri', 'Veri indir'],
  ['raporlarim', 'Raporlarım'],
  ['gecmis', 'İndirme geçmişi'],
]

interface Ozellik {
  bolum: string
  kullanici: Kullanici
  bildir: (m: string) => void
  sayfa: (ad: string) => void
}

export function Raporlar({ bolum, kullanici, bildir, sayfa }: Ozellik) {
  const tercih = useTercih()
  const [kaynaklar, setKaynaklar] = useState<Kaynak[] | null>(null)
  const [kaynakId, setKaynakId] = useState('')
  const [form, setForm] = useState<Form | null>(null)
  const [onizleme, setOnizleme] = useState<Onizleme | null>(null)
  const [bekliyor, setBekliyor] = useState(false)
  // Seçim değişince artar; eski ön izleme yeni seçimin altında görünmez.
  const surum = useRef(0)
  const acik = (BOLUMLER.find(([b]) => b === bolum) ?? BOLUMLER[0])[0]
  const kaynak = kaynaklar?.find((k) => k.id === kaynakId)
  // İlk açılıştaki varsayılan biçim; sonradan tercih değişse de dolu form bozulmaz.
  const ilkBicim = useRef(tercih.bicim)

  useEffect(() => {
    api
      .kaynaklar()
      .then((l) => {
        setKaynaklar(l)
        if (l[0]) {
          setKaynakId(l[0].id)
          setForm(bosForm(l[0], ilkBicim.current))
        }
      })
      .catch((e) => bildir(hataMetni(e)))
  }, [bildir])

  const yaz = (f: Form) => {
    surum.current++
    setForm(f)
    setOnizleme(null)
  }
  // Yalnız biçim değişince ön izleme geçerli kalır; satırlar aynıdır.
  const degis = (p: Partial<Form>) => {
    if (!form) return
    if (Object.keys(p).join() === 'bicim') setForm({ ...form, ...p })
    else yaz({ ...form, ...p })
  }
  const kaynakSec = (id: string) => {
    const k = kaynaklar?.find((x) => x.id === id)
    if (!k || !form) return
    setKaynakId(id)
    yaz(bosForm(k, form.bicim))
  }
  const raporAc = (r: KayitliRapor) => {
    const k = kaynaklar?.find((x) => x.id === r.istek.kaynakId)
    if (!k) return bildir('Bu raporun veri kaynağına artık yetkiniz yok.')
    setKaynakId(k.id)
    yaz(rapordanForm(r, k))
    location.hash = 'raporlar-veri'
  }
  const onizle = async (f: Form, k: Kaynak) => {
    const no = surum.current
    setBekliyor(true)
    try {
      const o = await api.onizle(istekYap(f, k))
      if (no === surum.current) setOnizleme(o)
    } catch (e) {
      bildir(hataMetni(e))
    } finally {
      setBekliyor(false)
    }
  }
  const indir = async (f: Form, k: Kaynak) => {
    const onay = onayHazirla()
    setBekliyor(true)
    try {
      dosyaIndir(await api.veriIndir(istekYap(f, k)), `${k.ad}.${f.bicim}`)
      onay()
      bildir('Dosya indirildi.')
    } catch (e) {
      bildir(hataMetni(e))
    } finally {
      setBekliyor(false)
    }
  }
  const kaydet = async (ad: string, f: Form, k: Kaynak) => {
    try {
      await api.raporKaydet(ad, istekYap(f, k))
      bildir('Rapor kaydedildi.')
      return true
    } catch (e) {
      bildir(hataMetni(e))
      return false
    }
  }

  const veride = acik === 'veri'
  const hazir = veride && kaynak && form
  const ozet = hazir && (
    <Ozet
      kaynak={kaynak}
      form={form}
      onizleme={onizleme}
      bekliyor={bekliyor}
      onizle={() => onizle(form, kaynak)}
      indir={() => indir(form, kaynak)}
      kaydet={(ad) => kaydet(ad, form, kaynak)}
    />
  )
  return (
    <BolumSayfasi
      kok="raporlar"
      sayfa={sayfa}
      baslik="Raporlar"
      bolumler={BOLUMLER}
      acik={acik}
      kullanici={kullanici}
      etiket="Rapor bölümleri"
      acEtiket="Rapor bölümlerini aç"
      sinif="hesap veri"
      yan={ozet || null}
      yanEtiket="İndirme özeti"
    >
      {veride && kaynaklar?.length === 0 && (
        <p className="acik-metin">Görebildiğiniz bir veri kaynağı yok. Yetki için sistem yöneticinize başvurun.</p>
      )}
      {hazir && (
        <VeriFormu
          onizleme={onizleme}
          kaynaklar={kaynaklar ?? []}
          kaynak={kaynak}
          form={form}
          degis={degis}
          kaynakSec={kaynakSec}
        />
      )}
      {acik === 'raporlarim' && <Raporlarim ac={raporAc} bildir={bildir} />}
      {acik === 'gecmis' && <Gecmis bildir={bildir} />}
    </BolumSayfasi>
  )
}
