import { tarihYaz, VARSAYILAN } from '../tercih'
import type { Deger, Tablo, Tercihler } from './tipler'

export const TERCIH = 'erp-asistan-sahte-tercih'
export function tercihOku(): Tercihler {
  try {
    return { ...VARSAYILAN, ...JSON.parse(localStorage.getItem(TERCIH) ?? '{}') }
  } catch {
    return VARSAYILAN
  }
}

const hucre = (v: Deger, ayrac: string, ondalik: string) => {
  let s = v == null ? '' : typeof v === 'number' ? String(v).replace('.', ondalik) : v
  if (typeof v === 'string' && /^[=+\-@]/.test(s)) s = "'" + s
  return s.includes(ayrac) || /["\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s
}

export function csvYap(t: Tablo) {
  const ter = tercihOku()
  const govde = t.satirlar.map((s) =>
    s.map((v, i) => (t.kolonlar[i].tur === 'tarih' && typeof v === 'string' ? tarihYaz(v, ter.tarih) : v)),
  )
  const satirlar = [t.kolonlar.map((k) => k.ad), ...govde].map((s) =>
    s.map((v) => hucre(v, ter.ayrac, ter.sayi === 'tr' ? ',' : '.')).join(ter.ayrac),
  )
  return new Blob(['\ufeff' + satirlar.join('\r\n')], { type: 'text/csv;charset=utf-8' })
}
