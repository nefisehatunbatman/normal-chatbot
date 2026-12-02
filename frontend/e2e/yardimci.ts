import { expect, type Page } from '@playwright/test'

/** Uygulamayı açar ve ilk ekranın yüklenmesini bekler. Hareketler kapalı: testler animasyon beklemez. */
export async function ac(page: Page, yol = '/') {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(yol)
  await expect(page.getByText('Yükleniyor', { exact: true })).toHaveCount(0)
}

/** Yeni sohbette soru sorar. */
export async function sor(page: Page, soru: string) {
  await page.getByRole('button', { name: 'Yeni sohbet' }).click()
  const kutu = page.getByRole('textbox', { name: 'Soru' })
  await kutu.fill(soru)
  await kutu.press('Enter')
}
