import { csvYap, TERCIH, tercihOku } from './csv'
import { cevapla } from './sahteCevap'
import { sahteVeriApi } from './sahteVeri'
import { Durduruldu, SistemYogun } from '../hata'
import { benimAlanlarim, sahteYonetimApi, yanlisEkle } from './sahteYonetim'
import type { Api, Kullanici, Oturum, SohbetOzeti, Tur } from './tipler'

const bekle = (ms: number) => new Promise((r) => setTimeout(r, ms))
const kimlik = (_on: string) => crypto.randomUUID()
// Örnek kuyruk: her soru önce 2. sırada bekler, sonra çalışır.
const bekleyenler = new Map<string, { sira: number; iptal: () => void }>()
const sirayaGir = (istekId: string, sinyal?: AbortSignal) =>
  new Promise<void>((tamam, red) => {
    const k = {
      sira: 2,
      iptal: () => {
        clearInterval(z)
        bekleyenler.delete(istekId)
        red(new Durduruldu('Soru durduruldu.'))
      },
    }
    bekleyenler.set(istekId, k)
    sinyal?.addEventListener('abort', k.iptal)
    const z = setInterval(() => {
      if (--k.sira >= 0) return
      clearInterval(z)
      bekleyenler.delete(istekId)
      tamam()
    }, 1100)
  })

/** Netleştirme dönüşünde örnek sürüm seçilen değeri soru gibi cevaplar; turun sorusu aynı kalır. */
const turYap = async (soru: string, secilenler?: Record<string, string>): Promise<Tur> => ({
  id: kimlik('tur'),
  soru,
  cevap: { mesajId: kimlik('mesaj'), ...(await cevapla(Object.values(secilenler ?? {})[0] ?? soru)) },
})
interface Kayit {
  ozet: SohbetOzeti
  turlar: Tur[]
}
const kayit = async (baslik: string, gunOnce: number, ...sorular: string[]): Promise<Kayit> => ({
  ozet: { id: kimlik('sohbet'), baslik, guncelleme: new Date(Date.now() - gunOnce * 864e5).toISOString() },
  turlar: await Promise.all(sorular.map((s) => turYap(s))),
})
let depoSozu: Promise<Kayit[]> | undefined
const depoAl = () =>
  (depoSozu ??= Promise.all([
    kayit(
      'Geçen ay en çok satılan 5 ürün',
      0,
      'Geçen ay en çok satılan 5 ürün hangileri?',
      'Peki en çok satan müşteri?',
    ),
    kayit('Bu yıl iade oranı', 0, 'Bu yıl iade oranı nedir?'),
    kayit('Hareketsiz stoklar', 1, 'Hareketsiz stoklar hangileri?'),
    kayit('Müşteri bazında satış dağılımı', 1, 'Tutara göre ilk müşteriler kimler?'),
    kayit('Finans raporu isteği', 20, 'Finans raporunu göster'),
    kayit('En çok faturası olan müşteriler', 30, 'Fatura sayısına göre ilk müşteriler?'),
  ]).catch((e) => {
    depoSozu = undefined
    throw e
  }))

let ben: Kullanici = {
  adSoyad: 'Örnek Kullanıcı',
  eposta: 'ornek@sirket.test',
  departman: 'Satış yöneticisi',
  rol: 'Müdür',
  yonetici: true,
  alanlar: ['Satış', 'Stok'],
  tumAlanlar: ['Satış', 'Satın alma', 'Stok', 'Finans', 'Üretim'],
}
let oturumListesi: Oturum[] = [
  { id: 'o1', cihaz: 'Chrome, Windows', sonGiris: new Date().toISOString(), buCihaz: true },
  { id: 'o2', cihaz: 'Edge, Windows', sonGiris: new Date(Date.now() - 2 * 864e5).toISOString(), buCihaz: false },
]
export const sahteApi: Api = {
  ...sahteVeriApi,
  ...sahteYonetimApi,
  giris: async () => ({ ...ben, alanlar: benimAlanlarim() }),
  cikis: async () => {},
  ben: async () => ({ ...ben, alanlar: benimAlanlarim() }),
  sohbetler: async () => (await depoAl()).map((k) => k.ozet),
  sohbet: async (id) => [...((await depoAl()).find((k) => k.ozet.id === id)?.turlar ?? [])],
  sor: async (sohbetId, soru, istekId, sinyal, secilenler) => {
    if (soru.toLocaleLowerCase('tr').includes('yoğun')) {
      await bekle(500)
      throw new SistemYogun('Sistem şu an yoğun. Birkaç dakika sonra yeniden deneyin.')
    }
    await sirayaGir(istekId, sinyal)
    const depo = await depoAl()
    const tur = await turYap(soru, secilenler)
    let k = depo.find((x) => x.ozet.id === sohbetId)
    if (!k) depo.unshift((k = { ozet: { id: kimlik('sohbet'), baslik: soru, guncelleme: '' }, turlar: [] }))
    k.turlar.push(tur)
    k.ozet = { ...k.ozet, guncelleme: new Date().toISOString() }
    return { sohbet: k.ozet, tur }
  },
  sira: async (istekId) => bekleyenler.get(istekId)?.sira ?? 0,
  durdur: async (istekId) => {
    bekleyenler.get(istekId)?.iptal()
  },
  yanlisBildir: async (mesajId, sebep, aciklama) => {
    const tur = (await depoAl()).flatMap((k) => k.turlar).find((x) => x.cevap.mesajId === mesajId)
    yanlisEkle(tur?.soru ?? '', sebep, aciklama)
  },
  indir: async (mesajId, bicim) => {
    const t = (await depoAl()).flatMap((k) => k.turlar).find((x) => x.cevap.mesajId === mesajId)?.cevap.tablo
    if (!t) throw new Error('Bu cevapta indirilecek tablo yok.')
    if (bicim !== 'csv') throw new Error('Örnek sürümde yalnız CSV iner. Bu format sunucu bağlanınca açılacak.')
    return csvYap(t)
  },
  adDegistir: async (adSoyad) => (ben = { ...ben, adSoyad, alanlar: benimAlanlarim() }),
  sifreDegistir: async () => {
    await bekle(600)
  },
  oturumlar: async () => oturumListesi,
  oturumKapat: async (id) => {
    oturumListesi = oturumListesi.filter((o) => o.id !== id)
  },
  tercihler: async () => tercihOku(),
  tercihKaydet: async (t) => {
    try {
      localStorage.setItem(TERCIH, JSON.stringify(t))
    } catch {
      /* depolama kapalı olabilir */
    }
  },
  gecmisSil: async () => {
    ;(await depoAl()).length = 0
  },
}
