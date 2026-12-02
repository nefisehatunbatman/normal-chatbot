import { expect, test } from '@playwright/test'
import { ac } from './yardimci'

test('telefonda Veri indir üst şeritte görünür', async ({ page }) => {
  await ac(page)
  const link = page.locator('.orta .ust').getByRole('link', { name: 'Veri indir' })
  await expect(link).toBeVisible()
  await link.click()
  await expect(page).toHaveURL(/#raporlar-veri$/)
})

test('telefonda zaman grafiği yazıları okunur boyutta kalır', async ({ page }) => {
  await ac(page)
  // Örnek sürüm ilk sohbeti kendisi açar ve paneli kapatır; önce onun bitmesi beklenir.
  await expect(page.getByRole('article').first()).toBeVisible()
  await page.getByRole('button', { name: 'Sohbet listesini aç' }).click()
  await page.getByRole('button', { name: 'Yeni sohbet' }).click()
  const kutu = page.getByRole('textbox', { name: 'Soru' })
  await kutu.fill('Bu yıl aylık satış')
  await kutu.press('Enter')
  const yazi = page.locator('.tablo .zaman-grafik text').first()
  await expect(yazi).toBeVisible({ timeout: 10_000 })
  const boy = await yazi.evaluate((e) => e.getBoundingClientRect().height)
  expect(boy).toBeGreaterThanOrEqual(9)
})
