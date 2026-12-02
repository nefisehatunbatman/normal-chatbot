import { expect, test } from '@playwright/test'
import { ac } from './yardimci'

test('incelendi işaretlenince bekleyen sayısı bir azalır', async ({ page }) => {
  await ac(page, '/#yonetim-sorular')
  const menu = page.getByRole('complementary', { name: 'Yönetim Paneli bölümleri' })
  const rozet = menu.getByRole('link', { name: /Karşılanamayan sorular/ }).locator('.rozet')
  await expect(rozet).toHaveText(/^\d+$/)
  const once = Number(await rozet.textContent())
  await page.getByRole('button', { name: 'İncelendi', exact: true }).first().click()
  await expect(rozet).toHaveText(String(once - 1))
})

test('denetim kaydı sayfalı gelir', async ({ page }) => {
  await ac(page, '/#yonetim-denetim')
  const sayfalar = page.getByRole('navigation', { name: 'Sayfalar' })
  await expect(sayfalar).toContainText(/1 \/ \d+ · \d+ kayıt/)
  await expect(sayfalar.getByRole('button', { name: 'Önceki' })).toBeDisabled()
  await sayfalar.getByRole('button', { name: 'Sonraki' }).click()
  await expect(sayfalar).toContainText(/2 \/ \d+/)
  await expect(sayfalar.getByRole('button', { name: 'Önceki' })).toBeEnabled()
})

test('departman değişince görebildiği veriler değişir ve kaydedilebilir', async ({ page }) => {
  await ac(page, '/#yonetim-kullanicilar')
  await page.getByRole('button', { name: /Kullanıcı 4/ }).click()
  const panel = page.getByRole('region', { name: 'Kullanıcı ayrıntısı' })
  await panel.getByRole('combobox', { name: 'Departman' }).selectOption('Finans yöneticisi')
  await expect(panel.locator('.etiketler')).toContainText('Satın alma')
  await panel.getByRole('button', { name: 'Kaydet' }).click()
  await expect(page.getByText('Yetki kaydedildi.')).toBeVisible()
})

test('kullanıcı eklenince geçici şifre bir kez görünür', async ({ page }) => {
  await ac(page, '/#yonetim-kullanicilar')
  await page.getByRole('button', { name: 'Kullanıcı ekle' }).click()
  const form = page.getByRole('region', { name: 'Kullanıcı ayrıntısı' }).locator('form')
  await form.getByLabel('Ad soyad').fill('Yeni Deneme')
  await form.getByLabel('E-posta').fill('yeni.deneme@sirket.test')
  await form.getByRole('button', { name: 'Ekle' }).click()
  const kutu = page.getByRole('region', { name: 'Kullanıcı ayrıntısı' }).getByRole('status', { name: 'Geçici şifre' })
  await expect(kutu).toContainText('Yeni Deneme için geçici şifre')
  await expect(kutu.locator('code')).toHaveText(/^\S{12,}$/)
  await kutu.getByRole('button', { name: 'Tamam, ilettim' }).click()
  await expect(kutu).toHaveCount(0)
})

test('şifre sıfırlama onay ister ve geçici şifre verir', async ({ page }) => {
  await ac(page, '/#yonetim-kullanicilar')
  await page.getByRole('button', { name: /Kullanıcı 4/ }).click()
  const panel = page.getByRole('region', { name: 'Kullanıcı ayrıntısı' })
  await panel.getByRole('button', { name: 'Şifre sıfırla' }).click()
  await expect(panel.getByRole('status', { name: 'Geçici şifre' })).toHaveCount(0) // henüz sıfırlanmadı
  await panel.getByRole('button', { name: 'Şifreyi sıfırla' }).click()
  await expect(panel.getByRole('status', { name: 'Geçici şifre' })).toContainText('Kullanıcı 4 için geçici şifre')
})

test('yönetici yetkisi verilir; Genel yönetici departmanında kutu kilitli', async ({ page }) => {
  await ac(page, '/#yonetim-kullanicilar')
  await page.getByRole('button', { name: /Kullanıcı 4/ }).click()
  const panel = page.getByRole('region', { name: 'Kullanıcı ayrıntısı' })
  const kutu = panel.getByRole('checkbox', { name: 'Yönetim Paneli’ne girebilir' })
  await expect(kutu).not.toBeChecked()
  await kutu.check()
  await panel.getByRole('button', { name: 'Kaydet' }).click()
  await expect(page.getByText('Yetki kaydedildi.')).toBeVisible()
  await panel.getByRole('combobox', { name: 'Departman' }).selectOption('Genel yönetici')
  await expect(kutu).toBeChecked()
  await expect(kutu).toBeDisabled()
})
