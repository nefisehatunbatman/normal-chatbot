import { expect, test, type Page } from '@playwright/test'
import { ac, sor } from './yardimci'

test.beforeEach(async ({ page }) => ac(page))
const rapor = (page: Page) => page.getByRole('region', { name: 'Rapor' })

test('sıralama sorusu yatay çubukla gelir; Tablo seçilince grafik gizlenir, tablo kalır', async ({ page }) => {
  await sor(page, 'Geçen ay en çok satan ürünler')
  const grafik = rapor(page).getByRole('img', { name: /En çok satan 5 ürün/ })
  await expect(grafik).toBeVisible({ timeout: 10_000 })
  await rapor(page).getByRole('button', { name: 'Tablo' }).click()
  await expect(grafik).toHaveCount(0)
  await expect(rapor(page).getByRole('table')).toBeVisible()
})

test('pay sorusu halkayla gelir, Çubuk seçilince tek parça çubuk olur', async ({ page }) => {
  await sor(page, 'Geçen ay ilk 5 müşterinin payı')
  const grafik = rapor(page).getByRole('img', { name: /İlk 5 müşterinin payı/ })
  await expect(grafik).toBeVisible({ timeout: 10_000 })
  await expect(rapor(page).locator('.halka circle')).toHaveCount(6)
  await expect(rapor(page).getByText('Diğer', { exact: true })).toBeVisible()
  await rapor(page).getByRole('button', { name: 'Çubuk' }).click()
  await expect(rapor(page).locator('.pay-cubugu .parca')).toHaveCount(6)
})

test('iki yıl karşılaştırması çizgiyle gelir, klavyeyle ay seçilince iki yılın değeri okunur', async ({ page }) => {
  await sor(page, 'Bu yıl ile geçen yılı aylara göre karşılaştır')
  const secici = rapor(page).getByRole('slider', { name: 'Dönem seçin' })
  await expect(secici).toBeVisible({ timeout: 10_000 })
  await expect(rapor(page).locator('.gosterge')).toContainText('2025')
  await secici.focus()
  await secici.press('ArrowLeft')
  const ipucu = rapor(page).locator('.ipucu')
  await expect(ipucu).toContainText('Kasım')
  await expect(ipucu.locator('p')).toHaveCount(2)
})

test('hazır sorudan tıklayınca grafikli cevap gelir', async ({ page }) => {
  await page.getByRole('button', { name: 'Yeni sohbet' }).click()
  await page.getByRole('button', { name: /Geçen ay ilk 5 müşterinin payı/ }).click()
  await expect(rapor(page).locator('.halka')).toBeVisible({ timeout: 10_000 })
})
