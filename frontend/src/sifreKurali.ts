/**
 * Yeni şifre kuralı; arka uçtaki api/servisler/sifre.py (SARTLAR, EN_KISA) ile aynı.
 * Türkçe harfler de büyük/küçük harf sayılır. Noktalama: harf, rakam ya da boşluk olmayan her karakter.
 * Son karar sunucunundur; burası kullanıcıya yazarken yol gösterir.
 */
export const EN_KISA_SIFRE = 6

export const SIFRE_SARTLARI: [ad: string, uyar: (s: string) => boolean][] = [
  [`En az ${EN_KISA_SIFRE} karakter`, (s) => [...s].length >= EN_KISA_SIFRE],
  ['Büyük harf', (s) => /\p{Lu}/u.test(s)],
  ['Küçük harf', (s) => /\p{Ll}/u.test(s)],
  ['Rakam', (s) => /\p{Nd}/u.test(s)],
  ['Noktalama işareti (. , ! ? - _ gibi)', (s) => /[^\p{L}\p{N}\s]/u.test(s)],
]

export const sifreUygun = (s: string) => SIFRE_SARTLARI.every(([, uyar]) => uyar(s))
