import { SIFRE_SARTLARI } from '../sifreKurali'

/** Yeni şifre yazılırken her şartın karşılanıp karşılanmadığı (✓ / ✗). */
export function SifreSartlari({ sifre }: { sifre: string }) {
  return (
    <ul className="sifre-sartlari" aria-label="Şifre şartları">
      {SIFRE_SARTLARI.map(([ad, uyar]) => {
        const tamam = uyar(sifre)
        return (
          <li key={ad} className={tamam ? 'tamam' : 'eksik'}>
            <span aria-hidden="true">{tamam ? '✓' : '✗'}</span> {ad}
            <span className="gizli-metin">{tamam ? ' (tamam)' : ' (eksik)'}</span>
          </li>
        )
      })}
    </ul>
  )
}
