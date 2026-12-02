import type { Kullanici } from '../../api/tipler'

// Hazır sorular: [soru, gereken alan, gelen görünüm]. Alan boşsa herkese gösterilir.
type Ornek = [soru: string, alan: string, gorunum: string]
interface Grup {
  baslik: string
  sorular: Ornek[]
  /** Yalnız örnek veriyle (tanıtımda) gösterilir */
  tanitim?: boolean
}

export const GRUPLAR: Grup[] = [
  {
    baslik: 'Grafikli cevaplar',
    sorular: [
      ['Geçen ay en çok satan ürünler', 'Satış', 'Çubuk'],
      ['Tutara göre ilk 5 müşteri', 'Satış', 'Çubuk'],
      ['Geçen ay ilk 5 müşterinin payı', 'Satış', 'Halka'],
      ['Bu yıl aylık satış', 'Satış', 'Sütun'],
      ['Bu yıl ile geçen yılı aylara göre karşılaştır', 'Satış', 'Çizgi'],
      ['Son 24 ay satış', 'Satış', 'Çizgi'],
      ['Bu ay net satış ne kadar?', 'Satış', 'Sayı kartı'],
    ],
  },
  {
    baslik: 'Tablo ve yazı',
    sorular: [
      ['Hareketsiz stoklar hangileri?', 'Stok', 'Tablo'],
      ['Stok durumu nedir?', 'Stok', 'Tablo'],
      ['Bu yıl iade oranı nedir?', 'Satış', 'Yazı'],
      ['En çok satan müşteri kim?', 'Satış', 'Seçenekler'],
    ],
  },
  {
    baslik: 'Uyarılar',
    tanitim: true,
    sorular: [
      ['Finans bakiyeleri', '', 'Yetki yok'],
      ['Maaş bordrosu', '', 'Yanıtlanmaz'],
      ['Hava nasıl?', '', 'Cevap yok'],
      ['Yoğun saatte satış', '', 'Sistem yoğun'],
    ],
  },
]

/** Kullanıcının görebildiği alanlara göre gruplar; boş kalan grup çıkmaz. */
export function hazirSorular(alanlar: string[], tanitim: boolean) {
  return GRUPLAR.filter((g) => tanitim || !g.tanitim)
    .map((g) => ({ ...g, sorular: g.sorular.filter(([, alan]) => !alan || alanlar.includes(alan)) }))
    .filter((g) => g.sorular.length > 0)
}

interface Ozellik {
  kullanici: Kullanici
  gonder: (soru: string) => void
  tanitim: boolean
}

export function BosEkran({ kullanici, gonder, tanitim }: Ozellik) {
  return (
    <div className="bos">
      <h1>Hangi veriye bakalım?</h1>
      <p>
        {kullanici.alanlar.length
          ? `Görebildiğiniz alanlar: ${kullanici.alanlar.join(', ')}.`
          : 'Görebildiğiniz bir ERP alanı yok. Yetki için sistem yöneticinize başvurun.'}
      </p>
      {hazirSorular(kullanici.alanlar, tanitim).map((g) => (
        <section key={g.baslik} className="hazir">
          <h2>{g.baslik}</h2>
          <ul>
            {g.sorular.map(([s, , gorunum]) => (
              <li key={s}>
                <button onClick={() => gonder(s)}>
                  {s}
                  <small>{gorunum}</small>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
