import { useState } from 'react'
import Markdown, { type Components } from 'react-markdown'
import remarkBreaks from 'remark-breaks'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import 'katex/dist/katex.min.css'
import { matematigiHazirla } from './matematik'
import type { Bicim, Cevap } from '../../api/tipler'
import { CevapAlti } from '../../parcalar/CevapAlti'
import { CevapGorseli } from '../../parcalar/grafik/CevapGorseli'
import { Indir } from '../../parcalar/Indir'
import { SayiKarti } from '../../parcalar/SayiKarti'
import { DURUM_ETIKETI, uyariDurumu } from './durum'

export interface EkranTuru {
  id: string
  soru: string
  cevap?: Cevap
  akisMetni?: string
  hata?: string
  hataTuru?: 'durdu' | 'yogun'
}

interface Ozellik {
  t: EkranTuru
  /** Son tur değilse seçenekler kilitli */
  son: boolean
  taze: boolean
  raporda: boolean
  mesgul: boolean
  /** Bekleyen sorunun sıradaki yeri; null bilinmiyor */
  sira: number | null
  gonder: (soru: string, yerine?: string, secilenler?: Record<string, string>) => void
  raporAc: () => void
  indir: (c: Cevap, b: Bicim) => void
  bildir: (m: string) => void
}

const markdownBilesenleri: Components = {
  // Bağlantı yeni sekmede açılır; aynı sekmede açılırsa süren sohbet ve akış kaybolur.
  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  ),
  table: ({ children }) => (
    <div className="cevap-markdown-tablo">
      <table>{children}</table>
    </div>
  ),
}

/** Sohbetteki bir soru ve cevabı: metin, sayı kartı, grafik, tablo, seçenekler. */
export function TurKarti({ t, son, taze, raporda, mesgul, sira, gonder, raporAc, indir, bildir }: Ozellik) {
  const c = t.cevap
  // Seçilen seçeneğin değeri: aynı soru secilenler ile yeniden gönderilir, düğme işaretli kalır.
  const [secilen, setSecilen] = useState<string | null>(null)
  const sec = (deger: string) => {
    if (!c?.netlestir_alani) return
    setSecilen(deger)
    gonder(t.soru, undefined, { [c.netlestir_alani]: deger })
  }
  const sinif = t.id.startsWith('gecici') ? ' yeni-soru' : taze ? ' yeni-cevap' : ''
  return (
    <article className={`tur${sinif}`} data-durum={c?.durum}>
      <h3 className="soru">{t.soru}</h3>
      {(c || t.akisMetni) && (
        <div className={c && uyariDurumu(c.durum) ? 'cevap-markdown uyari' : 'cevap-markdown'}>
          {c && DURUM_ETIKETI[c.durum] && <span className="durum-etiketi">{DURUM_ETIKETI[c.durum]}</span>}
          <Markdown
            disallowedElements={['img']}
            remarkPlugins={[remarkGfm, remarkMath, remarkBreaks]}
            rehypePlugins={[[rehypeKatex, { throwOnError: false, strict: false }]]}
            components={markdownBilesenleri}
          >
            {matematigiHazirla(c?.metin ?? t.akisMetni ?? '')}
          </Markdown>
        </div>
      )}
      {t.hata && (
        <>
          <p className={t.hataTuru === 'durdu' ? 'not' : 'uyari'}>{t.hata}</p>
          <div className="secenek">
            <button disabled={mesgul} onClick={() => gonder(t.soru, t.id)}>
              Yeniden dene
            </button>
          </div>
        </>
      )}
      {!c && !t.hata && !t.akisMetni && (
        <>
          <p className="not sira-bilgi" role="status">
            {sira ? (
              <>
                Sıradasınız: önünüzde <b>{sira}</b> soru var
              </>
            ) : (
              'Cevap hazırlanıyor'
            )}
          </p>
          <div className="iskelet">
            <i />
            <i />
            <i />
          </div>
        </>
      )}
      {!!c?.uyarilar?.length && (
        <ul className="cevap-uyarilari" aria-label="Uyarılar">
          {c.uyarilar.map((u) => (
            <li key={u.kod}>{u.metin}</li>
          ))}
        </ul>
      )}
      {c?.gorunum?.tur === 'sayi' && <SayiKarti g={c.gorunum} oyna={taze} />}
      {c?.tablo && (
        <>
          <button className="kart" aria-pressed={raporda} onClick={raporAc}>
            <span>
              <b>{c.tablo.baslik}</b>
              <small>{c.tablo.aciklama}</small>
            </span>
            <em>{raporda ? 'Sağda açık' : 'Raporu aç'}</em>
          </button>
          <div className="tablo">
            <CevapGorseli tablo={c.tablo} gorunum={c.gorunum} />
          </div>
          <div className="alt">
            <p className="not">{c.tablo.not}</p>
            <Indir satir={c.tablo.satirlar.length} indir={(b) => indir(c, b)} />
          </div>
        </>
      )}
      {c?.durum === 'tamam' && <CevapAlti key={c.mesajId} cevap={c} bildir={bildir} />}
      {!!c?.secenekler?.length && (
        <div className="secenek">
          {c.secenekler.map((s) => (
            <button
              key={s.deger}
              className={s.deger === secilen ? 'secildi' : ''}
              disabled={mesgul || !son}
              onClick={() => sec(s.deger)}
            >
              {s.etiket}
            </button>
          ))}
        </div>
      )}
      {c?.secenek_mesaji && <p className="not">{c.secenek_mesaji}</p>}
    </article>
  )
}
