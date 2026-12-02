import { createContext, useContext } from 'react'
import { daireyle } from './hareket'
import type { Deger, SayiBicimi, Tercihler } from './api/tipler'

export const VARSAYILAN: Tercihler = { tema: 'acik', bicim: 'xlsx', sayi: 'tr', tarih: 'gun.ay.yil', ayrac: ';' }
export const TercihBaglami = createContext<Tercihler>(VARSAYILAN)
export const useTercih = () => useContext(TercihBaglami)

export function tarihYaz(iso: string, bicim: Tercihler['tarih']) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso)
  if (!m) return iso
  const [, y, a, g] = m
  return bicim === 'yil-ay-gun' ? `${y}-${a}-${g}` : bicim === 'gun/ay/yil' ? `${g}/${a}/${y}` : `${g}.${a}.${y}`
}

/** Ondalık basamak: çekirdek tutarı 2, miktarı 3 basamağa yuvarlar; sayım tam sayıdır. */
const BASAMAK: Record<SayiBicimi, [en_az: number, en_cok: number]> = {
  tutar: [2, 2],
  oran: [0, 2],
  miktar: [0, 3],
  sayi: [0, 0],
}

/**
 * Hücre ve kart değeri. bicim yoksa (örnek veri, eski cevap) en çok 2 ondalık.
 * oran kesirlidir: 0.1234 → %12,34 (İngilizce biçimde 12.34%); tutar → 1.234,50 TL.
 */
export function degerYaz(v: Deger, tur: 'metin' | 'sayi' | 'tarih', t: Tercihler, bicim?: SayiBicimi) {
  if (v == null) return '—'
  if (typeof v !== 'number') return tur === 'tarih' ? tarihYaz(v, t.tarih) : v
  const tr = t.sayi === 'tr'
  const yaz = (n: number) => {
    const [enAz, enCok] = bicim ? BASAMAK[bicim] : [0, 2]
    return n.toLocaleString(tr ? 'tr-TR' : 'en-US', { minimumFractionDigits: enAz, maximumFractionDigits: enCok })
  }
  if (bicim === 'oran') {
    const yuzde = yaz(Math.abs(v * 100))
    return `${v < 0 ? '-' : ''}${tr ? `%${yuzde}` : `${yuzde}%`}`
  }
  return bicim === 'tutar' ? `${yaz(v)} TL` : yaz(v)
}

const ANAHTAR = 'erp-asistan-tema'
const sistem = matchMedia('(prefers-color-scheme: dark)')
let secili: Tercihler['tema'] = 'acik'
function boya() {
  document.documentElement.dataset.tema = secili === 'koyu' || (secili === 'sistem' && sistem.matches) ? 'koyu' : 'acik'
}
sistem.addEventListener('change', boya)

export function temaUygula(tema: Tercihler['tema'], hareketli = false) {
  secili = tema
  if (hareketli) daireyle(boya)
  else boya()
  try {
    localStorage.setItem(ANAHTAR, tema)
  } catch {
    /* depolama kapalı olabilir */
  }
}

export function kayitliTema() {
  try {
    const t = localStorage.getItem(ANAHTAR)
    if (t === 'koyu' || t === 'sistem') secili = t
  } catch {
    /* depolama kapalı olabilir */
  }
  boya()
}
