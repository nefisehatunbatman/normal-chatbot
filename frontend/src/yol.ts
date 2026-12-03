// Menüdeki sayfa adlarının adresleri. Adres #kok-bolum biçimindedir (örnek: #hesabim-profil).
export const ADRESLER: Record<string, string> = {
  Hesabım: 'hesabim-profil',
  'Yönetim Paneli': 'yonetim-kullanicilar',
}

/** "hesabim-guvenlik" → "guvenlik" */
export const bolumAl = (yol: string) => yol.split('-')[1] ?? ''
