// Rol herkes için Müdür; görülen veriyi departman belirler (belgedeki Departman eşlemesi tablosu).
export const ROLLER = ['Müdür'] as const
export type Rol = (typeof ROLLER)[number]

/** Kimlikler UUID metindir. Görülebilen alanlar departmandan ve rolden arka uçta türetilir. */
export interface YonetilenKullanici {
  id: string
  adSoyad: string
  eposta: string
  departman: string
  rol: Rol
  alanlar: string[]
  aktif: boolean
  benimHesabim: boolean
  /** Yönetim Paneli'ne girer: Genel yönetici departmanı ya da yönetici yetkisi atanmış. */
  yonetici: boolean
  /** Departmanı gereği yönetici (Genel yönetici); yetki ekrandan kaldırılamaz. */
  yoneticiSabit: boolean
}
export type YeniKullanici = Pick<YonetilenKullanici, 'adSoyad' | 'eposta' | 'departman' | 'rol' | 'yonetici'>
export type YetkiDegisikligi = Pick<YonetilenKullanici, 'rol' | 'departman' | 'aktif' | 'yonetici'>
/** Ekleme yanıtı: geçici şifre yalnız burada, bir kez gelir; hiçbir yerde saklanmaz. */
export interface EklenenKullanici extends YonetilenKullanici {
  geciciSifre: string
}
export interface Departman {
  id: string
  ad: string
  kisi: number
  alanlar: string[]
}
export interface KarsilanamayanSoru {
  id: string
  tur: 'cevaplanamadi' | 'yanlis'
  soru: string
  tarih: string
  sebep: string
  aciklama?: string
  kim?: string
  incelendi: boolean
}
export interface DenetimKaydi {
  id: string
  kim: string
  zaman: string
  islem: 'soru' | 'indirme' | 'yetki' | 'giris' | 'bildirim'
  ayrinti: string
}
export interface DenetimSayfasi {
  kayitlar: DenetimKaydi[]
  toplam: number
  sayfa: number
  boyut: number
}
export interface DenetimSuzgeci {
  sayfa: number
  ara: string
  islem: string
}

export interface YonetimApi {
  kullanicilar(): Promise<YonetilenKullanici[]>
  kullaniciEkle(k: YeniKullanici): Promise<EklenenKullanici>
  /** Yeni geçici şifre (bir kez gelir); kullanıcının açık oturumları kapanır. */
  sifreSifirla(id: string): Promise<{ geciciSifre: string }>
  yetkiKaydet(id: string, y: YetkiDegisikligi): Promise<YonetilenKullanici>
  departmanlar(): Promise<Departman[]>
  karsilanamayanlar(): Promise<KarsilanamayanSoru[]>
  incelendi(id: string, incelendi: boolean): Promise<KarsilanamayanSoru>
  denetim(s: DenetimSuzgeci): Promise<DenetimSayfasi>
}
