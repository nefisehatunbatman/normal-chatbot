import { useEffect, useRef, useState } from 'react'
import { api, SAHTE } from '../../api'
import type { Bicim, Cevap, Kullanici, SohbetOzeti, Tablo } from '../../api/tipler'
import { Durduruldu, hataMetni, SistemYogun } from '../../hata'
import { SolPanel } from '../../parcalar/SolPanel'
import { YazmaKutusu } from '../../parcalar/YazmaKutusu'
import { BosEkran } from './BosEkran'
import { RaporBolmesi } from './RaporBolmesi'
import { bekleyeniEkle, sohbetAnahtari, turuYerlestir, type BekleyenSoru } from './bekleyen'
import { cevapIndir } from './indir'
import { TurKarti, type EkranTuru } from './TurKarti'
import { UstSerit } from './UstSerit'
import { useAkisKaydirma } from './useAkisKaydirma'
import { useSira } from './useSira'

interface Ozellik {
  gizli: boolean
  kullanici: Kullanici | null
  sayfa: (ad: string) => void
  bildir: (m: string) => void
}

const tablolu = (c?: Cevap): c is Cevap & { tablo: Tablo } => !!c?.tablo

export function Sohbet({ gizli, kullanici, sayfa, bildir }: Ozellik) {
  const [sohbetler, setSohbetler] = useState<SohbetOzeti[]>([])
  const [acikId, setAcikId] = useState<string | null>(null)
  const [turlar, setTurlar] = useState<EkranTuru[]>([])
  const [raporId, setRaporId] = useState<string | null>(null)
  // Son sorulan tur; yalnız o hareketli gelir.
  const [tazeId, setTazeId] = useState<string | null>(null)
  const [mesgul, setMesgul] = useState(false)
  const [panel, setPanel] = useState(false)
  const istek = useRef<{ id: string; kes: AbortController } | null>(null)
  // Kuyrukta yeri sorulan soru; ekranda sıra bilgisi için.
  const [bekleyenId, setBekleyenId] = useState<string | null>(null)
  const sira = useSira(mesgul ? bekleyenId : null)
  const { akis, kaydirildi, altaDon } = useAkisKaydirma(turlar)
  // Sohbet değişince artar; geç gelen cevap yanlış sohbete yazılmaz.
  const ekran = useRef(0)
  // Cevabı beklenen sorular, ait oldukları sohbetle: o sohbete dönülünce yeniden görünür.
  const bekleyenler = useRef(new Map<string, BekleyenSoru>())
  // Açık sohbet; geç gelen cevap kullanıcı o sohbete geri döndüyse yine yazılır.
  const acikRef = useRef<string | null>(null)
  const acikYap = (id: string | null) => {
    acikRef.current = id
    setAcikId(id)
  }
  /** Bu sohbetin bekleyen sorusu varsa Durdur ve sıra bilgisi ona bağlanır. */
  const bekleyeneBaglan = (b: BekleyenSoru | undefined) => {
    istek.current = b ? { id: b.istekId, kes: b.kes } : null
    setBekleyenId(b?.istekId ?? null)
    setMesgul(!!b)
  }

  const goster = (t: EkranTuru[]) => {
    altaDon()
    setTurlar(t)
    setTazeId(null)
    setRaporId(t.findLast((x) => x.cevap?.tablo)?.id ?? null)
  }
  const ac = async (id: string) => {
    const no = ++ekran.current
    const b = bekleyenler.current.get(id)
    acikYap(id)
    setPanel(false)
    bekleyeneBaglan(b)
    try {
      const t = await api.sohbet(id)
      if (no === ekran.current) goster(bekleyeniEkle(t, bekleyenler.current.get(id)))
    } catch (e) {
      if (no === ekran.current) {
        goster([])
        bildir(hataMetni(e))
      }
    }
  }
  const yeni = () => {
    ekran.current++
    acikYap(null)
    goster([])
    bekleyeneBaglan(undefined)
    setPanel(false)
  }

  // Yalnız ilk açılışta: sohbet listesi gelir, örnek sürümde ilk sohbet açılır.
  useEffect(() => {
    let iptal = false
    api
      .sohbetler()
      .then((s) => {
        if (iptal) return
        setSohbetler(s)
        if (SAHTE && s[0]) ac(s[0].id)
      })
      .catch((e) => bildir(hataMetni(e)))
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPanel(false)
    }
    document.addEventListener('keydown', esc)
    const istekler = bekleyenler.current
    return () => {
      iptal = true
      document.removeEventListener('keydown', esc)
      for (const b of istekler.values()) b.kes.abort()
    }
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- ac her çizimde yeniden tanımlanır; yeniden çalışırsa sohbet baştan açılır.
  }, [])
  const durdur = () => {
    const i = istek.current
    if (!i) return
    i.kes.abort()
    api.durdur(i.id)
  }

  /**
   * Soruyu gönderir; yerine verilirse o hatalı tur yeni soruyla değişir.
   * secilenler netleştirme seçimidir: aynı soru seçilen değerle yeniden sorulur.
   */
  const gonder = async (soru: string, yerine?: string, secilenler?: Record<string, string>) => {
    const no = ekran.current
    const anahtar = sohbetAnahtari(acikId, no)
    if (bekleyenler.current.has(anahtar)) return
    const b: BekleyenSoru = {
      istekId: crypto.randomUUID(),
      kes: new AbortController(),
      soru,
      gecici: 'gecici-' + performance.now(),
    }
    bekleyenler.current.set(anahtar, b)
    bekleyeneBaglan(b)
    altaDon()
    setTurlar((t) => [...t.filter((x) => x.id !== yerine), { id: b.gecici, soru }])
    // Cevap aynı ekranda ya da kullanıcı bu soruyu sorduğu sohbete geri döndüyse gösterilir.
    let sohbetId = acikId
    const burada = () => no === ekran.current || (sohbetId !== null && acikRef.current === sohbetId)
    try {
      const { sohbet, tur } = await api.sor(acikId, soru, b.istekId, b.kes.signal, secilenler, (akisMetni) => {
        b.akisMetni = akisMetni
        if (burada()) setTurlar((t) => turuYerlestir(t, b.gecici, { id: b.gecici, soru, akisMetni }))
      })
      sohbetId = sohbet.id
      setSohbetler((l) => [sohbet, ...l.filter((s) => s.id !== sohbet.id)])
      bekleyenler.current.delete(anahtar) // turlar yeniden yüklenirse bekleyen olarak eklenmesin
      if (!burada()) return
      acikYap(sohbet.id)
      setTurlar((t) => turuYerlestir(t, b.gecici, tur))
      setTazeId(tur.id)
      if (tur.cevap.tablo) setRaporId(tur.id)
    } catch (e) {
      const hataTuru = e instanceof Durduruldu ? 'durdu' : e instanceof SistemYogun ? 'yogun' : undefined
      if (burada()) {
        setTurlar((t) =>
          turuYerlestir(t, b.gecici, { id: b.gecici, soru, akisMetni: b.akisMetni, hata: hataMetni(e), hataTuru }),
        )
      }
    } finally {
      bekleyenler.current.delete(anahtar)
      if (istek.current?.id === b.istekId) bekleyeneBaglan(undefined)
    }
  }

  const indir = (c: Cevap, bicim: Bicim) => cevapIndir(c, bicim, bildir)

  const rapor = turlar.find((t) => t.id === raporId)?.cevap
  return (
    <div hidden={gizli} className={`app${tablolu(rapor) ? '' : ' raporsuz'}${panel ? ' acik' : ''}`}>
      <SolPanel
        kullanici={kullanici}
        sohbetler={sohbetler}
        acikId={acikId}
        sec={ac}
        yeni={yeni}
        sayfa={(ad) => {
          setPanel(false)
          sayfa(ad)
        }}
      />
      {/* Telefonda menü açıkken boş alana dokunmak menüyü kapatır; klavyede Escape aynı işi görür. */}
      {/* oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions */}
      <main className="orta" onClick={() => setPanel(false)}>
        <UstSerit panelAc={() => setPanel(true)} />
        <div className="akis" ref={akis} onScroll={kaydirildi}>
          <div className="ic" aria-live="polite">
            {turlar.length === 0 && !acikId && kullanici && (
              <BosEkran kullanici={kullanici} gonder={gonder} tanitim={SAHTE} />
            )}
            {turlar.map((t, i) => (
              <TurKarti
                key={t.id}
                t={t}
                son={i === turlar.length - 1}
                taze={t.id === tazeId}
                raporda={raporId === t.id}
                mesgul={mesgul}
                sira={sira}
                gonder={gonder}
                raporAc={() => {
                  setTazeId(null)
                  setRaporId(t.id)
                }}
                indir={indir}
                bildir={bildir}
              />
            ))}
          </div>
        </div>
        <div className="kutu">
          <div className="ic">
            <YazmaKutusu kilitli={mesgul} gonder={gonder} durdur={durdur} />
            <p className="dip">Verileriniz şirket sunucusunda kalır. Yalnızca yetkili olduğunuz alanlar yanıtlanır.</p>
          </div>
        </div>
      </main>
      {tablolu(rapor) && raporId && (
        <RaporBolmesi kimlik={raporId} cevap={rapor} taze={raporId === tazeId} indir={indir} />
      )}
    </div>
  )
}
