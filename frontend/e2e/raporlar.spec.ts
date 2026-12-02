import { expect, test } from '@playwright/test'
import { ac } from './yardimci'

test('Veri indir düğmesi açıkta, veri indirme sayfasını açar', async ({ page }) => {
  await ac(page)
  await page.getByRole('complementary', { name: 'Sohbetler' }).getByRole('button', { name: 'Veri indir' }).click()
  await expect(page).toHaveURL(/#raporlar-veri$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Veri indir' })).toBeVisible()
})

test('ön izleme satır sayısını gösterir; 2000 satırı aşınca PDF ve Word kapanır', async ({ page }) => {
  await ac(page, '/#raporlar-veri')
  await page.getByRole('spinbutton', { name: 'Dönem sayısı' }).fill('3')
  await page.getByRole('combobox', { name: 'Dönem birimi' }).selectOption('yil')
  const ozet = page.getByRole('region', { name: 'İndirme özeti' })
  await ozet.getByRole('button', { name: 'Ön izleme' }).click()
  await expect(ozet.getByText('Ön izleme ile')).toHaveCount(0)
  await expect(page.getByRole('radio', { name: /PDF/ })).toBeDisabled()
  await expect(page.getByRole('radio', { name: /Word/ })).toBeDisabled()
  await expect(page.getByRole('radio', { name: /Excel/ })).toBeEnabled()
})

test('seçim Raporlarım listesine kaydedilir', async ({ page }) => {
  await ac(page, '/#raporlar-veri')
  const ozet = page.getByRole('region', { name: 'İndirme özeti' })
  await ozet.getByRole('button', { name: 'Raporlarıma kaydet' }).click()
  await ozet.getByRole('textbox', { name: 'Rapor adı' }).fill('Test raporu')
  await ozet.getByRole('button', { name: 'Kaydet', exact: true }).click()
  await expect(page.getByText('Rapor kaydedildi.')).toBeVisible()
  await page.goto('/#raporlar-raporlarim')
  await expect(page.getByText('Test raporu')).toBeVisible()
})

test('sayı filtresinde ters aralık uyarı verir ve ön izlemeyi kapatır', async ({ page }) => {
  await ac(page, '/#raporlar-veri')
  await page.getByRole('button', { name: 'Filtre ekle' }).click()
  const alan = page.getByRole('combobox', { name: 'Alan' })
  const kosul = page.getByRole('combobox', { name: 'Koşul' })
  const degerler = await alan.locator('option').evaluateAll((l) => l.map((o) => (o as HTMLOptionElement).value))
  // "arasında" koşulu olan ilk alan sayı alanıdır.
  for (const d of degerler) {
    await alan.selectOption(d)
    if (await kosul.locator('option[value="arasinda"]').count()) break
  }
  await kosul.selectOption('arasinda')
  await page.getByRole('spinbutton', { name: 'Değer', exact: true }).fill('10')
  await page.getByRole('spinbutton', { name: 'İkinci değer' }).fill('5')
  await expect(page.getByText('İlk değer ikinciden büyük olamaz.')).toBeVisible()
  await expect(
    page.getByRole('region', { name: 'İndirme özeti' }).getByRole('button', { name: 'Ön izleme' }),
  ).toBeDisabled()
})
