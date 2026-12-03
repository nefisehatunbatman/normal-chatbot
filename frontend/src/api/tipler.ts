import type { VeriApi } from './veriTipleri'
import type { YonetimApi } from './yonetimTipleri'

export type Deger = string | number | null
export type Bicim = 'xlsx' | 'csv' | 'pdf' | 'docx' | 'png'

/** Sayı kolonunun ölçü türü (sozlesme/README.md): oran kesirli gelir (0.1234 = %12,34), tutar TL'dir. */
export type SayiBicimi = 'tutar' | 'oran' | 'miktar' | 'sayi'

export interface Tablo {
  baslik: string
  aciklama: string
  kolonlar: { ad: string; tur: 'metin' | 'sayi' | 'tarih'; bicim?: SayiBicimi }[]
  satirlar: Deger[][]
  not: string
}

/**
 * Arka ucun cevaba eklediği çizim işareti. Gelmezse arayüz yalnız yazı ve tablo gösterir.
 * İşaret modelden değil, sorunun analiz kalıbından (KPI kataloğu) gelir; tablo her zaman yanında durur.
 * - sayi: tek rakamlı cevap (deger, donem_karsilastir); büyük rakam ve önceki dönemle fark.
 * - zaman: ilk sütun dönem, sonraki her sayı sütunu bir seri. Tek seri ve en fazla 12 dönem sütun
 *   grafikle, daha uzun seri ya da birden çok seri (örnek: bu yıl ve geçen yıl) çizgiyle çizilir.
 * - dagilim: ilk sütun ad, değer sütunu (kolon ya da son sayı sütunu); büyükten küçüğe yatay çubuk.
 * - pay: ilk N kaydın bütün içindeki payı (ilk_n_payi). toplam bütünün değeridir; en fazla 5 parça
 *   ve kalan "Diğer" halka grafikte (ya da kullanıcı seçerse tek parça çubukta) gösterilir.
 */
export type Gorunum =
  | {
      tur: 'sayi'
      etiket: string
      deger: number
      bicim?: SayiBicimi
      birim?: string
      onceki?: { etiket: string; deger: number }
    }
  | { tur: 'zaman' }
  | { tur: 'dagilim'; kolon?: string }
  | { tur: 'pay'; toplam: number; kolon?: string; birim?: string }

/** Netleştirme seçeneği (sozlesme/cevap_sema.json): etiket ekranda görünür, deger geri gönderilir. */
export interface Secenek {
  etiket: string
  deger: string
}

export interface Cevap {
  mesajId: string
  durum: 'tamam' | 'netlestir' | 'yetki_yok' | 'cevaplanamaz' | 'veri_yok' | 'bulunamadi' | 'hata'
  metin: string
  tablo?: Tablo
  /** Yalnız isim netleştirmesinde gelir; boş olabilir (o zaman yalnız secenek_mesaji). */
  secenekler?: Secenek[]
  /** Seçim dönüşünde secilenler'in anahtarı (ör. "musteri"). */
  netlestir_alani?: string
  /** "12 kayıt uyuyor, daha ayrıntılı yazın." gibi ek bilgi. */
  secenek_mesaji?: string
  /** Hesabın neye dayandığı (ör. dönem veri dışına taşıdı, kırpıldı); metni arka uç yazar. */
  uyarilar?: { kod: string; metin: string }[]
  hesap?: { maddeler: [string, string][]; sorgu?: string }
  bildirildi?: boolean
  gorunum?: Gorunum
}

export interface Tur {
  id: string
  soru: string
  cevap: Cevap
}
export interface SohbetOzeti {
  id: string
  baslik: string
  guncelleme: string
}
export interface Kullanici {
  adSoyad: string
  eposta: string
  /** Yalnızca gösterim ("Yönetici" ya da "Kullanıcı"); cevaplar role göre değişmez. */
  rol: string
  /** Yönetim Paneli'ne girer. */
  yonetici: boolean
  /** Hesap silme yalnızca admin'de; admin hesabını yalnızca admin değiştirir. */
  admin?: boolean
  /** İlk girişte ya da şifre sıfırlandıktan sonra true; değiştirilene kadar uygulama açılmaz. */
  sifreDegismeli?: boolean
}
export interface Tercihler {
  tema: 'koyu' | 'acik' | 'sistem'
  bicim: Bicim
  sayi: 'tr' | 'en'
  tarih: 'gun.ay.yil' | 'gun/ay/yil' | 'yil-ay-gun'
  ayrac: ';' | ','
}
export const SATIR_SINIRI = 2000
export const SINIRLI_BICIMLER: Bicim[] = ['pdf', 'docx']

export interface Oturum {
  id: string
  cihaz: string
  sonGiris: string
  buCihaz: boolean
}

export interface Api extends VeriApi, YonetimApi {
  giris(eposta: string, sifre: string, hatirla: boolean): Promise<Kullanici>
  cikis(): Promise<void>
  ben(): Promise<Kullanici>
  sohbetler(): Promise<SohbetOzeti[]>
  sohbet(id: string): Promise<Tur[]>
  /**
   * istekId arayüzün ürettiği UUID'dir; sıra sorgusu ve durdurma bu kimlikle yapılır.
   * secilenler netleştirme dönüşüdür: aynı soru, { [netlestir_alani]: deger } ile yeniden gönderilir.
   */
  sor(
    sohbetId: string | null,
    soru: string,
    istekId: string,
    sinyal?: AbortSignal,
    secilenler?: Record<string, string>,
    parcada?: (metin: string) => void,
  ): Promise<{ sohbet: SohbetOzeti; tur: Tur }>
  /** Bekleyen sorunun sıradaki yeri; 0 ise çalışıyor. Uç yoksa null. */
  sira(istekId: string): Promise<number | null>
  durdur(istekId: string): Promise<void>
  yanlisBildir(mesajId: string, sebep: string, aciklama: string): Promise<void>
  indir(mesajId: string, bicim: Bicim): Promise<Blob>
  adDegistir(adSoyad: string): Promise<Kullanici>
  sifreDegistir(eski: string, yeni: string): Promise<void>
  oturumlar(): Promise<Oturum[]>
  oturumKapat(id: string): Promise<void>
  tercihler(): Promise<Tercihler>
  tercihKaydet(t: Tercihler): Promise<void>
  gecmisSil(): Promise<void>
}
