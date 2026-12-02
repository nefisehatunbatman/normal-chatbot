import { expect, test } from '@playwright/test'
import { ac } from './yardimci'

test('tema seçildiği anda uygulanır', async ({ page }) => {
  await ac(page, '/#hesabim-tercihler')
  // Radyo düğmesi görsel olarak etiketin içinde gizli; kullanıcı etikete tıklar.
  await page.locator('label', { hasText: 'Koyu' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'koyu')
})

test('kurala uymayan şifreye izin verilmez, eksik şartlar gösterilir', async ({ page }) => {
  await ac(page, '/#hesabim-guvenlik')
  const dugme = page.getByRole('button', { name: 'Şifreyi değiştir' })
  const sartlar = page.getByRole('list', { name: 'Şifre şartları' })
  await page.locator('#eski').fill('Eski-Sifre-1')
  await page.locator('#yeni').fill('kisa')
  await page.locator('#tekrar').fill('kisa')
  await expect(sartlar.locator('li.eksik')).toHaveCount(4) // uzunluk, büyük harf, rakam, noktalama
  await expect(dugme).toBeDisabled()
  await page.locator('#yeni').fill('Ab1.cd')
  await page.locator('#tekrar').fill('Ab1.cd')
  await expect(sartlar.locator('li.eksik')).toHaveCount(0)
  await expect(dugme).toBeEnabled()
})
