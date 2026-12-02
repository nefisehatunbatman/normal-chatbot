import type { Bicim, Tablo } from './tipler'

export type Kosul = 'icerir' | 'baslar' | 'esittir' | 'esit_degil' | 'buyuk' | 'kucuk' | 'arasinda'
export interface FiltreAlani {
  id: string
  ad: string
  tur: 'metin' | 'liste' | 'sayi'
  ipucu: string
  ornek?: string
  birim?: string
  secenekler?: string[]
}
export interface Kaynak {
  id: string
  alan: string
  ad: string
  aciklama: string
  sonTarih: string
  donemli: boolean
  filtreAlanlari: FiltreAlani[]
  sutunlar: { id: string; ad: string }[]
}
export type Donem =
  | { tur: 'son'; sayi: number; birim: 'gun' | 'hafta' | 'ay' | 'yil' }
  | { tur: 'aralik'; baslangic: string; bitis: string }
export interface Filtre {
  alan: string
  kosul: Kosul
  deger: string
  deger2?: string
}
export interface VeriIstegi {
  kaynakId: string
  donem: Donem | null
  filtreler: Filtre[]
  sutunlar: string[]
  bicim: Bicim
}
export interface Onizleme {
  toplam: number
  tablo: Tablo
}
export interface KayitliRapor {
  id: string
  ad: string
  kaynakAdi: string
  istek: VeriIstegi
}
export interface Indirme {
  id: string
  tarih: string
  kaynakAdi: string
  bicim: Bicim
  satir: number
}

export interface VeriApi {
  kaynaklar(): Promise<Kaynak[]>
  onizle(i: VeriIstegi): Promise<Onizleme>
  veriIndir(i: VeriIstegi): Promise<Blob>
  raporlar(): Promise<KayitliRapor[]>
  raporKaydet(ad: string, istek: VeriIstegi): Promise<KayitliRapor>
  raporSil(id: string): Promise<void>
  indirmeler(): Promise<Indirme[]>
}

export const KOSULLAR: Record<FiltreAlani['tur'], [Kosul, string][]> = {
  metin: [
    ['icerir', 'İçerir'],
    ['baslar', 'Bununla başlar'],
    ['esittir', 'Eşittir'],
  ],
  liste: [
    ['esittir', 'Eşittir'],
    ['esit_degil', 'Eşit değil'],
  ],
  sayi: [
    ['esittir', 'Eşittir'],
    ['buyuk', 'Büyüktür'],
    ['kucuk', 'Küçüktür'],
    ['arasinda', 'Arasında'],
  ],
}
