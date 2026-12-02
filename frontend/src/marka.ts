/** Firma adı ve logosu public/marka klasöründen gelir; renkler logodan çıkarılır. */
export interface Marka {
  firma: string
  urun: string
  logo: string
  oran: number
}
interface Ayar {
  firma?: string
  urun?: string
  logo?: string
  renk?: string
  vurgu?: string
}
type Lch = [l: number, c: number, h: number]

export const marka: Marka = { firma: 'Firma', urun: 'ERP AI Asistan', logo: '', oran: 3 }

const dogrusal = (x: number) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)
const egri = (x: number) => (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055)

function rgbdenLch(r: number, g: number, b: number): Lch {
  const [R, G, B] = [r, g, b].map((x) => dogrusal(x / 255))
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B)
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B)
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B)
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    Math.hypot(a, bb),
    ((Math.atan2(bb, a) * 180) / Math.PI + 360) % 360,
  ]
}

function lchdenDogrusal([L, c, h]: Lch): number[] {
  const a = c * Math.cos((h * Math.PI) / 180),
    b = c * Math.sin((h * Math.PI) / 180)
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ]
}

function sigdir(x: Lch): Lch {
  let c = x[1]
  while (c > 0 && lchdenDogrusal([x[0], c, x[2]]).some((v) => v < -0.001 || v > 1.001)) c -= 0.004
  return [x[0], Math.max(0, c), x[2]]
}
const parlaklik = (x: Lch) => {
  const [r, g, b] = lchdenDogrusal(sigdir(x)).map((v) => Math.min(1, Math.max(0, v)))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const hex = (x: Lch) =>
  '#' +
  lchdenDogrusal(sigdir(x))
    .map((v) =>
      Math.round(egri(Math.min(1, Math.max(0, v))) * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')
export const karsitlik = (a: Lch, b: Lch) => {
  const [x, y] = [parlaklik(a), parlaklik(b)].toSorted((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}
const BEYAZ: Lch = [1, 0, 0]
function ayarla(x: Lch, zemin: Lch, hedef: number, yon: -1 | 1): Lch {
  let r = x
  while (karsitlik(r, zemin) < hedef && r[0] > 0.05 && r[0] < 0.98) r = [r[0] + yon * 0.01, r[1], r[2]]
  return r
}

/** Logodaki renkli alanları tona göre toplar; en baskın iki tonu verir. */
function renkBul(resim: HTMLImageElement) {
  const t = document.createElement('canvas')
  const k = Math.min(1, 160 / Math.max(resim.naturalWidth, resim.naturalHeight, 1))
  t.width = Math.max(1, Math.round((resim.naturalWidth || 160) * k))
  t.height = Math.max(1, Math.round((resim.naturalHeight || 60) * k))
  const c = t.getContext('2d', { willReadFrequently: true })!
  c.drawImage(resim, 0, 0, t.width, t.height)
  const d = c.getImageData(0, 0, t.width, t.height).data
  const kova = Array.from({ length: 24 }, () => ({ n: 0, l: 0, c: 0, x: 0, y: 0 }))
  let koyu = 0,
    gorunen = 0,
    acik = 0
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 160) continue
    const [L, C, H] = rgbdenLch(d[i], d[i + 1], d[i + 2])
    gorunen++
    if (L < 0.45) koyu++
    if (L > 0.88) acik++
    if (C < 0.05 || L > 0.96) continue
    const v = kova[Math.floor(H / 15) % 24]
    v.n++
    v.l += L
    v.c += C
    v.x += Math.cos((H * Math.PI) / 180)
    v.y += Math.sin((H * Math.PI) / 180)
  }
  const ton = (i: number): Lch => {
    const v = kova[i]
    return [v.l / v.n, v.c / v.n, ((Math.atan2(v.y, v.x) * 180) / Math.PI + 360) % 360]
  }
  const sira = kova.map((v, i) => [v.n * (v.n ? v.c / v.n : 0), i]).toSorted((a, b) => b[0] - a[0])
  const renkli = kova.reduce((s, v) => s + v.n, 0)
  const ana = renkli > gorunen * 0.03 && kova[sira[0][1]].n ? ton(sira[0][1]) : null
  const uzak = (i: number) => {
    const f = Math.abs(i - sira[0][1])
    return Math.min(f, 24 - f) >= 3
  }
  const ikinci = ana && sira.find(([, i]) => uzak(i) && kova[i].n > renkli * 0.06)
  // Kendi zemini olan (ör. beyaz dikdörtgen) logoda ek zemin gerekmez.
  const kose = d[3] > 160
  return {
    ana,
    vurgu: ikinci ? ton(ikinci[1]) : null,
    koyuLogo: !kose && koyu > gorunen * 0.4,
    acikLogo: !kose && acik > gorunen * 0.7,
    siyah: !ana && koyu > gorunen * 0.5,
  }
}

const hexten = (s?: string): Lch | null => {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(s ?? '')
  return m ? rgbdenLch(parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)) : null
}

function renkleriYaz(ana: Lch, vurgu: Lch | null) {
  const [, c, h] = ana
  const n = (l: number, k: number): Lch => [l, Math.min(k, c * 0.5), h]
  const panel = n(0.97, 0.012),
    zemin = n(0.225, 0.03),
    panelK = n(0.185, 0.028),
    yuzeyK = n(0.275, 0.034)
  const dolgu = ayarla(ana, BEYAZ, 5, -1)
  const v = vurgu ?? ana
  const acikT = {
    zemin: BEYAZ,
    panel,
    yuzey: BEYAZ,
    yuzey2: n(0.937, 0.02),
    cizgi: n(0.89, 0.02),
    yazi: n(0.27, 0.035),
    soluk: ayarla(n(0.5, 0.03), n(0.93, 0.02), 4.6, -1),
    mavi: ayarla(ana, n(0.93, 0.025), 4.6, -1),
    'mavi-dolgu': dolgu,
    turuncu: ayarla(v, BEYAZ, 4.5, -1),
    vurgu: ayarla(v, panel, 3, -1),
    cubugu: n(0.905, 0.045),
    secili: n(0.915, 0.03),
  }
  const koyuT = {
    zemin,
    panel: panelK,
    yuzey: yuzeyK,
    yuzey2: n(0.335, 0.04),
    cizgi: n(0.39, 0.04),
    yazi: n(0.955, 0.01),
    soluk: n(0.77, 0.025),
    mavi: ayarla([Math.max(ana[0], 0.7), Math.min(c, 0.14), h], n(0.335, 0.04), 4.6, 1),
    'mavi-dolgu': dolgu,
    turuncu: ayarla([Math.max(v[0], 0.7), v[1], v[2]], zemin, 4.5, 1),
    vurgu: ayarla(v, panelK, 3, 1),
    cubugu: n(0.42, 0.075),
    secili: n(0.31, 0.045),
  }
  const yaz = (t: Record<string, Lch>) =>
    Object.entries(t)
      .map(([k, x]) => `--${k}:${hex(x)}`)
      .join(';')
  const s = document.createElement('style')
  s.textContent = `:root{${yaz(acikT)}}:root[data-tema="koyu"]{${yaz(koyuT)}}`
  document.head.append(s)
}

const KLASOR = import.meta.env.BASE_URL + 'marka/'

export async function markaYukle() {
  try {
    const yanit = await fetch(KLASOR + 'marka.json', { cache: 'no-cache' })
    const a = (await yanit.json()) as Ayar
    if (a.firma) marka.firma = a.firma
    if (a.urun) marka.urun = a.urun
    document.title = marka.urun
    const dosya = /^[\w.-]+$/.test(a.logo ?? '') ? a.logo! : 'logo.svg'
    const resim = new Image()
    resim.src = KLASOR + dosya
    let bulunan: ReturnType<typeof renkBul> | null = null
    try {
      await resim.decode()
      marka.logo = resim.src
      if (resim.naturalWidth && resim.naturalHeight) marka.oran = resim.naturalWidth / resim.naturalHeight
      bulunan = renkBul(resim)
      const kok = document.documentElement
      kok.style.setProperty('--logo-oran', String(marka.oran))
      if (bulunan.koyuLogo) kok.dataset.logo = 'koyu'
      else if (bulunan.acikLogo) kok.dataset.logo = 'acik'
      const ikon = document.createElement('link')
      ikon.rel = 'icon'
      ikon.href = resim.src
      document.head.append(ikon)
    } catch {
      /* logo yoksa firma adı yazıyla görünür */
    }
    const ana = hexten(a.renk) ?? bulunan?.ana ?? (bulunan?.siyah ? ([0.32, 0.01, 260] as Lch) : null)
    if (ana) renkleriYaz(ana, hexten(a.vurgu) ?? bulunan?.vurgu ?? null)
  } catch {
    /* marka ayarı yoksa varsayılan görünüm */
  }
}
