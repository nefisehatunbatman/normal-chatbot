import type { YetkiDegisikligi, YonetilenKullanici } from '../../api/yonetimTipleri'

// Yönetim ekranının saf kuralları. Asıl kurallar arka uçtadır; buradakiler yalnız ekranda ön gösterimdir.

export const kucult = (s: string) => s.toLocaleLowerCase('tr')

export const taslakYap = (k: YonetilenKullanici): YetkiDegisikligi => ({ aktif: k.aktif, yonetici: k.yonetici })

export const ayniMi = (a: YetkiDegisikligi, b: YetkiDegisikligi) => a.aktif === b.aktif && a.yonetici === b.yonetici

export const yetkiAdi = (k: Pick<YonetilenKullanici, 'admin' | 'yonetici'>) =>
  k.admin ? 'Admin' : k.yonetici ? 'Yönetici' : 'Kullanıcı'

/** Silme düğmesi: yalnızca admin görür; admin hesabı ve kişinin kendisi silinemez. */
export const silinebilir = (ben: { admin?: boolean }, k: YonetilenKullanici) =>
  !!ben.admin && !k.admin && !k.benimHesabim

/** Ad ve e-postaya, yetkiye ("yonetici" | "kullanici" | "") göre süzgeç. */
export function kullaniciSuz(liste: YonetilenKullanici[], ara: string, yetki: string) {
  const q = kucult(ara.trim())
  return liste.filter(
    (k) => (!yetki || (yetki === 'yonetici') === k.yonetici) && kucult(`${k.adSoyad} ${k.eposta}`).includes(q),
  )
}
