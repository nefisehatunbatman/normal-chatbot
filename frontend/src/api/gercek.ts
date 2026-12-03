import { Durduruldu, OturumYok, SistemYogun } from '../hata'
import type { Api } from './tipler'

const KOK = import.meta.env.VITE_API_KOK ?? '/api'

async function iste(yol: string, secenek?: RequestInit) {
  const yanit = await fetch(KOK + yol, { credentials: 'same-origin', ...secenek }).catch((e) => {
    if (e?.name === 'AbortError') throw new Durduruldu('Soru durduruldu.')
    return null
  })
  if (!yanit?.ok) {
    const govde = await yanit?.json().catch(() => null)
    if (yanit?.status === 401) {
      dispatchEvent(new Event('oturum-bitti'))
      throw new OturumYok(govde?.mesaj ?? 'Oturumunuz kapandı. Yeniden giriş yapın.')
    }
    if (yanit?.status === 503)
      throw new SistemYogun(govde?.mesaj ?? 'Sistem şu an yoğun. Birkaç dakika sonra yeniden deneyin.')
    throw new Error(govde?.mesaj ?? 'Sunucuya ulaşılamadı. Biraz sonra yeniden deneyin.')
  }
  return yanit
}

const json = async (yol: string) => (await iste(yol)).json()
const gonder = (yol: string, govde: unknown, method = 'POST', signal?: AbortSignal) =>
  iste(yol, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(govde), signal })

export const gercekApi: Api = {
  giris: async (eposta, sifre, hatirla) => (await gonder('/giris', { eposta, sifre, hatirla })).json(),
  cikis: async () => {
    await gonder('/cikis', {})
  },
  ben: () => json('/ben'),
  sohbetler: () => json('/sohbetler'),
  sohbet: (id) => json('/sohbetler/' + encodeURIComponent(id)),
  sor: async (sohbetId, soru, istekId, sinyal, secilenler) =>
    (await gonder('/sor', { sohbetId, soru, istekId, ...(secilenler && { secilenler }) }, 'POST', sinyal)).json(),
  sira: async (istekId) => {
    const y = await fetch(`${KOK}/sor/${encodeURIComponent(istekId)}/sira`, { credentials: 'same-origin' }).catch(
      () => null,
    )
    if (!y?.ok) return null
    const g = await y.json().catch(() => null)
    return typeof g?.sira === 'number' ? g.sira : null
  },
  durdur: async (istekId) => {
    await iste('/sor/' + encodeURIComponent(istekId), { method: 'DELETE' }).catch(() => {})
  },
  yanlisBildir: async (mesajId, sebep, aciklama) => {
    await gonder('/yanlis', { mesajId, sebep, aciklama })
  },
  indir: async (mesajId, bicim) => (await gonder('/indir', { mesajId, bicim })).blob(),
  kaynaklar: () => json('/veri/kaynaklar'),
  onizle: async (i) => (await gonder('/veri/onizle', i)).json(),
  veriIndir: async (i) => (await gonder('/veri/indir', i)).blob(),
  raporlar: () => json('/raporlar'),
  raporKaydet: async (ad, istek) => (await gonder('/raporlar', { ad, istek })).json(),
  raporSil: async (id) => {
    await iste('/raporlar/' + encodeURIComponent(id), { method: 'DELETE' })
  },
  indirmeler: () => json('/indirmeler'),
  kullanicilar: () => json('/yonetim/kullanicilar'),
  kullaniciEkle: async (k) => (await gonder('/yonetim/kullanicilar', k)).json(),
  yetkiKaydet: async (id, y) => (await gonder('/yonetim/kullanicilar/' + encodeURIComponent(id), y, 'PATCH')).json(),
  sifreSifirla: async (id) =>
    (await gonder('/yonetim/kullanicilar/' + encodeURIComponent(id) + '/sifre-sifirla', {})).json(),
  kullaniciSil: async (id) => {
    await iste('/yonetim/kullanicilar/' + encodeURIComponent(id), { method: 'DELETE' })
  },
  karsilanamayanlar: () => json('/yonetim/karsilanamayan'),
  incelendi: async (id, incelendi) =>
    (await gonder('/yonetim/karsilanamayan/' + encodeURIComponent(id), { incelendi }, 'PATCH')).json(),
  denetim: (s) =>
    json('/yonetim/denetim?' + new URLSearchParams({ sayfa: String(s.sayfa), ara: s.ara, islem: s.islem })),
  adDegistir: async (adSoyad) => (await gonder('/ben', { adSoyad }, 'PATCH')).json(),
  sifreDegistir: async (eski, yeni) => {
    await gonder('/hesap/sifre', { eski, yeni }, 'PUT')
  },
  oturumlar: () => json('/hesap/oturumlar'),
  oturumKapat: async (id) => {
    await iste('/hesap/oturumlar/' + encodeURIComponent(id), { method: 'DELETE' })
  },
  tercihler: () => json('/hesap/tercihler'),
  tercihKaydet: async (t) => {
    await gonder('/hesap/tercihler', t, 'PUT')
  },
  gecmisSil: async () => {
    await iste('/sohbetler', { method: 'DELETE' })
  },
}
