// Menüdeki sayfa adlarının adresleri. Adres #kok-bolum biçimindedir (örnek: #raporlar-veri).
export const ADRESLER: Record<string, string> = {
  Hesabım: 'hesabim-profil',
  'Raporlar ve Veri İndirme': 'raporlar-veri',
  'Yönetim Paneli': 'yonetim-kullanicilar',
  'İndirme geçmişi': 'raporlar-gecmis',
}

/** "raporlar-gecmis" → "gecmis" */
export const bolumAl = (yol: string) => yol.split('-')[1] ?? ''
