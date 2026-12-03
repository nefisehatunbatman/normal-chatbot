// Rol yok: kullanıcı ya Yönetici ya Kullanıcı. Cevaplar role göre değişmez.

/** Kimlikler UUID metindir. */
export interface YonetilenKullanici {
  id: string
  adSoyad: string
  eposta: string
  aktif: boolean
  benimHesabim: boolean
  /** Yönetim Paneli'ne girer. */
  yonetici: boolean
  /** Her zaman yönetici; yalnızca admin değiştirir; silinemez. */
  admin: boolean
}
export type YeniKullanici = Pick<YonetilenKullanici, 'adSoyad' | 'eposta' | 'yonetici'>
export type YetkiDegisikligi = Pick<YonetilenKullanici, 'aktif' | 'yonetici'>
/** Ekleme yanıtı: geçici şifre yalnız burada, bir kez gelir; hiçbir yerde saklanmaz. */
export interface EklenenKullanici extends YonetilenKullanici {
  geciciSifre: string
}
/** "Bu cevap yanlış" bildirimi. */
export interface KarsilanamayanSoru {
  id: string
  tur: 'yanlis'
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
  islem: 'soru' | 'yetki' | 'giris' | 'bildirim'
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
  /** Yalnızca admin; sohbetleri silinir, denetim kaydı kalır. */
  kullaniciSil(id: string): Promise<void>
  karsilanamayanlar(): Promise<KarsilanamayanSoru[]>
  incelendi(id: string, incelendi: boolean): Promise<KarsilanamayanSoru>
  denetim(s: DenetimSuzgeci): Promise<DenetimSayfasi>
}
