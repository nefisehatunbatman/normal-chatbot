import type { Departman, YetkiDegisikligi, YonetilenKullanici } from '../../api/yonetimTipleri'

// Yetki ekranının saf kuralları. Asıl yetki arka uçta hesaplanır; buradakiler yalnız ekranda ön gösterimdir.

export const kucult = (s: string) => s.toLocaleLowerCase('tr')

export const taslakYap = (k: YonetilenKullanici): YetkiDegisikligi => ({
  rol: k.rol,
  departman: k.departman,
  aktif: k.aktif,
  yonetici: k.yonetici,
})

export const ayniMi = (a: YetkiDegisikligi, b: YetkiDegisikligi) =>
  a.rol === b.rol && a.aktif === b.aktif && a.departman === b.departman && a.yonetici === b.yonetici

/** Departmanı Genel yönetici olan her zaman yöneticidir (arka uçtaki kuralın ekrandaki tahmini). */
export const GENEL_YONETICI = 'Genel yönetici'
export const yoneticiTahmini = (y: YetkiDegisikligi) => y.departman === GENEL_YONETICI || y.yonetici

/** Departmana göre görülecek alanların tahmini; kesin liste kaydettikten sonra arka uçtan gelir. */
export function tahminAlan(y: YetkiDegisikligi, departmanlar: Departman[]) {
  return departmanlar.find((d) => d.ad === y.departman)?.alanlar ?? []
}

/** Etiket listesinde ne yazacağı: hepsi varsa tek etiket. */
export function etiketMetinleri(alanlar: string[], hepsi: string[]) {
  if (hepsi.length > 0 && hepsi.every((a) => alanlar.includes(a))) return ['Tüm alanlar']
  return alanlar.length ? alanlar : ['Alan yok']
}

export function rolNotu() {
  return 'Departmandan gelir. Departmanın hangi verilere karşılık geldiğini sistem belirler.'
}

/** Ad, e-posta ve role göre kullanıcı süzgeci. */
export function kullaniciSuz(liste: YonetilenKullanici[], ara: string, rol: string) {
  const q = kucult(ara.trim())
  return liste.filter((k) => (!rol || k.rol === rol) && kucult(`${k.adSoyad} ${k.eposta}`).includes(q))
}
