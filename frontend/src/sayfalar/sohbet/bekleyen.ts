import type { EkranTuru } from './TurKarti'

/** Cevabı beklenen soru. Hangi sohbete ait olduğu anahtarla tutulur (bkz. sohbetAnahtari). */
export interface BekleyenSoru {
  istekId: string
  kes: AbortController
  soru: string
  akisMetni?: string
  /** Ekranda cevap gelene kadar duran geçici turun kimliği */
  gecici: string
}

/**
 * Bekleyen sorunun ait olduğu sohbet: açık sohbetin kimliği; yeni sohbette (henüz kimlik yok)
 * o ekrana özgü bir ad. Kullanıcı başka sohbete geçip geri dönünce bekleyen soru yeniden görünür.
 */
export const sohbetAnahtari = (acikId: string | null, ekran: number) => acikId ?? `yeni-${ekran}`

/** Gelen cevap (ya da hata) geçici turun yerine yazılır; sohbet yeniden yüklendiyse sona eklenir. */
export function turuYerlestir(turlar: EkranTuru[], gecici: string, tur: EkranTuru): EkranTuru[] {
  return turlar.some((x) => x.id === gecici) ? turlar.map((x) => (x.id === gecici ? tur : x)) : [...turlar, tur]
}

/** Sohbete geri dönülünce sunucudan gelen turların sonuna bekleyen soru ("Cevap hazırlanıyor") eklenir. */
export function bekleyeniEkle(turlar: EkranTuru[], b: BekleyenSoru | undefined): EkranTuru[] {
  if (!b || turlar.some((x) => x.id === b.gecici)) return turlar
  return [...turlar, { id: b.gecici, soru: b.soru, ...(b.akisMetni && { akisMetni: b.akisMetni }) }]
}
