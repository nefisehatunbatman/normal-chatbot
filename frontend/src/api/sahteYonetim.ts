import type { DenetimKaydi, KarsilanamayanSoru, Rol, YonetilenKullanici, YonetimApi } from './yonetimTipleri'

const uuid = () => crypto.randomUUID()
const HEPSI = ['Satış', 'Satın alma', 'Stok', 'Finans', 'Üretim']
// Departmanın hangi verilere karşılık geldiğini canlıda arka uç belirler; burası yalnız örnek.
// Adlar belgedeki Departman eşlemesi tablosundan; alan etiketleri örnek modun kendi adları.
const DEPARTMANLAR: [string, string[]][] = [
  ['Genel yönetici', HEPSI],
  ['Satış yöneticisi', ['Satış', 'Stok']],
  ['Satın alma yöneticisi', ['Satın alma', 'Stok', 'Satış']],
  ['Depo sorumlusu', ['Stok', 'Satış', 'Satın alma']],
  ['Finans yöneticisi', ['Satış', 'Satın alma']],
]
export const alanlariBul = (departman: string) => DEPARTMANLAR.find(([d]) => d === departman)?.[1] ?? []

const yoneticiMi = (departman: string, isaret: boolean) => departman === 'Genel yönetici' || isaret
const kisi = (n: number, departman: string, rol: Rol, aktif = true, benimHesabim = false): YonetilenKullanici => ({
  id: uuid(),
  adSoyad: `Kullanıcı ${n}`,
  eposta: `kullanici${n}@sirket.test`,
  departman,
  rol,
  alanlar: alanlariBul(departman),
  aktif,
  benimHesabim,
  yonetici: yoneticiMi(departman, benimHesabim),
  yoneticiSabit: departman === 'Genel yönetici',
})
const geciciUret = () =>
  Array.from(
    crypto.getRandomValues(new Uint8Array(12)),
    (b) => 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 55],
  ).join('')
let liste: YonetilenKullanici[] = [
  { ...kisi(1, 'Satış yöneticisi', 'Müdür', true, true), adSoyad: 'Örnek Kullanıcı', eposta: 'ornek@sirket.test' },
  kisi(2, 'Genel yönetici', 'Müdür'),
  kisi(3, 'Satın alma yöneticisi', 'Müdür'),
  kisi(4, 'Depo sorumlusu', 'Müdür'),
  kisi(5, 'Finans yöneticisi', 'Müdür', false),
]

const ORNEK_ISLER: [DenetimKaydi['islem'], string][] = [
  ['soru', 'Geçen ay en çok satılan 5 ürün hangileri?'],
  ['indirme', 'Stok · Eldeki stok, CSV'],
  ['giris', 'Giriş yapıldı'],
  ['soru', 'Bu yıl iade oranı nedir?'],
  ['bildirim', 'Bir cevap yanlış bildirildi'],
  ['yetki', 'Kullanıcı 5 pasif yapıldı'],
]
let denetim: DenetimKaydi[] = Array.from({ length: 57 }, (_, i) => {
  const [islem, ayrinti] = ORNEK_ISLER[i % ORNEK_ISLER.length]
  return {
    id: uuid(),
    kim: `Kullanıcı ${(i % 5) + 2}`,
    zaman: new Date(Date.UTC(2026, 10, 24, 15) - i * 3.7 * 36e5).toISOString(),
    islem,
    ayrinti,
  }
})
export const denetimeYaz = (islem: DenetimKaydi['islem'], ayrinti: string) => {
  denetim = [{ id: uuid(), kim: 'Örnek Kullanıcı', zaman: new Date().toISOString(), islem, ayrinti }, ...denetim]
}

let sorular: KarsilanamayanSoru[] = [
  {
    id: uuid(),
    tur: 'cevaplanamadi',
    soru: 'Müşteri memnuniyet puanı kaç?',
    tarih: '2026-11-24',
    sebep: 'Veride karşılığı yok',
    incelendi: false,
  },
  {
    id: uuid(),
    tur: 'yanlis',
    soru: 'Geçen ay en çok satılan ürün?',
    tarih: '2026-11-24',
    sebep: 'Yanlış ürün/müşteri/tedarikçi',
    aciklama: 'Toner değil, kâğıt olmalı',
    kim: 'Kullanıcı 4',
    incelendi: false,
  },
  {
    id: uuid(),
    tur: 'cevaplanamadi',
    soru: 'Gelecek ay ne kadar satarız?',
    tarih: '2026-11-23',
    sebep: 'Tahmin desteklenmiyor',
    incelendi: false,
  },
  {
    id: uuid(),
    tur: 'cevaplanamadi',
    soru: 'Kampanyalı ürünlerin kârı nedir?',
    tarih: '2026-11-20',
    sebep: 'Kampanya bilgisi tanımlı değil',
    incelendi: true,
  },
]
export const yanlisEkle = (soru: string, sebep: string, aciklama: string) => {
  sorular = [
    {
      id: uuid(),
      tur: 'yanlis',
      soru,
      tarih: new Date().toISOString().slice(0, 10),
      sebep,
      aciklama: aciklama || undefined,
      kim: 'Örnek Kullanıcı',
      incelendi: false,
    },
    ...sorular,
  ]
  denetimeYaz('bildirim', 'Bir cevap yanlış bildirildi')
}

export const benimAlanlarim = () => liste.find((k) => k.benimHesabim)!.alanlar
const kucult = (s: string) => s.toLocaleLowerCase('tr')

export const sahteYonetimApi: YonetimApi = {
  kullanicilar: async () => liste,
  kullaniciEkle: async (k) => {
    if (liste.some((x) => x.eposta.toLowerCase() === k.eposta.toLowerCase()))
      throw new Error('Bu e-posta ile bir kullanıcı zaten var.')
    const y: YonetilenKullanici = {
      ...k,
      id: uuid(),
      alanlar: alanlariBul(k.departman),
      aktif: true,
      benimHesabim: false,
      yonetici: yoneticiMi(k.departman, k.yonetici),
      yoneticiSabit: k.departman === 'Genel yönetici',
    }
    liste = [...liste, y]
    denetimeYaz('yetki', `${y.adSoyad} eklendi`)
    return { ...y, geciciSifre: geciciUret() }
  },
  sifreSifirla: async (id) => {
    const k = liste.find((x) => x.id === id)!
    if (k.benimHesabim) throw new Error('Kendi şifrenizi Hesabım → Güvenlik bölümünden değiştirin.')
    denetimeYaz('yetki', `${k.adSoyad}: şifre sıfırlandı`)
    return { geciciSifre: geciciUret() }
  },
  yetkiKaydet: async (id, y) => {
    const eski = liste.find((k) => k.id === id)!
    if (eski.benimHesabim && (y.departman !== eski.departman || y.aktif !== eski.aktif || y.yonetici !== eski.yonetici))
      throw new Error('Kendi departmanınızı, durumunuzu ve yöneticiliğinizi değiştiremezsiniz.')
    const yeni = {
      ...eski,
      ...y,
      alanlar: alanlariBul(y.departman),
      yonetici: yoneticiMi(y.departman, y.yonetici),
      yoneticiSabit: y.departman === 'Genel yönetici',
    }
    liste = liste.map((k) => (k.id === id ? yeni : k))
    denetimeYaz('yetki', `${yeni.adSoyad}: ${yeni.departman}, ${yeni.rol}, ${yeni.aktif ? 'aktif' : 'pasif'}`)
    return yeni
  },
  departmanlar: async () =>
    DEPARTMANLAR.map(([ad, alanlar]) => ({
      id: ad,
      ad,
      alanlar,
      kisi: liste.filter((k) => k.departman === ad).length,
    })),
  karsilanamayanlar: async () => sorular,
  incelendi: async (id, incelendi) => {
    sorular = sorular.map((s) => (s.id === id ? { ...s, incelendi } : s))
    return sorular.find((s) => s.id === id)!
  },
  denetim: async ({ sayfa, ara, islem }) => {
    const q = kucult(ara.trim())
    const uyan = denetim.filter((d) => (!islem || d.islem === islem) && kucult(`${d.kim} ${d.ayrinti}`).includes(q))
    const boyut = 20
    return { kayitlar: uyan.slice((sayfa - 1) * boyut, sayfa * boyut), toplam: uyan.length, sayfa, boyut }
  },
}
