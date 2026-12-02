import { describe, expect, it } from 'vitest'
import { bekleyeniEkle, sohbetAnahtari, turuYerlestir, type BekleyenSoru } from './bekleyen'
import type { EkranTuru } from './TurKarti'

const b: BekleyenSoru = { istekId: 'i1', kes: new AbortController(), soru: 'Soru?', gecici: 'gecici-1' }
const eski: EkranTuru = { id: 't1', soru: 'Eski?' }
const cevapli: EkranTuru = { id: 't2', soru: 'Soru?', cevap: { mesajId: 'm2', durum: 'tamam', metin: 'Cevap.' } }

describe('bekleyen soru ait olduğu sohbetle', () => {
  it('anahtar açık sohbetin kimliği; yeni sohbette ekrana özgü', () => {
    expect(sohbetAnahtari('s1', 3)).toBe('s1')
    expect(sohbetAnahtari(null, 3)).toBe('yeni-3')
    expect(sohbetAnahtari(null, 4)).not.toBe(sohbetAnahtari(null, 3))
  })
  it('geri dönülen sohbete bekleyen soru eklenir, iki kez eklenmez', () => {
    const t = bekleyeniEkle([eski], b)
    expect(t).toEqual([eski, { id: 'gecici-1', soru: 'Soru?' }])
    expect(bekleyeniEkle(t, b)).toBe(t)
    expect(bekleyeniEkle([eski], undefined)).toEqual([eski])
  })
  it('cevap geçici turun yerine yazılır; sohbet yeniden yüklendiyse sona eklenir', () => {
    expect(turuYerlestir([eski, { id: 'gecici-1', soru: 'Soru?' }], 'gecici-1', cevapli)).toEqual([eski, cevapli])
    expect(turuYerlestir([eski], 'gecici-1', cevapli)).toEqual([eski, cevapli])
  })
})
