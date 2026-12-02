import { expect, test } from '@playwright/test'
import { ac, sor } from './yardimci'

test.beforeEach(async ({ page }) => ac(page))

const rapor = (page: import('@playwright/test').Page) => page.getByRole('region', { name: 'Rapor' })

test('ilk sohbet açılır, tablo sağdaki rapor bölmesinde görünür', async ({ page }) => {
  await expect(rapor(page).getByRole('heading', { level: 2 })).toBeVisible()
  await expect(rapor(page).getByRole('table')).toBeVisible()
})

test('soru önce sırayı gösterir, sonra tabloyla cevap gelir', async ({ page }) => {
  await sor(page, 'Geçen ay en çok satılan 5 ürün hangileri?')
  await expect(page.getByText(/Sıradasınız: önünüzde/)).toBeVisible()
  await expect(page.getByText(/net satışına göre ilk 5 ürün/)).toBeVisible({ timeout: 10_000 })
  await expect(rapor(page).getByRole('heading', { name: 'En çok satan 5 ürün' })).toBeVisible()
})

test('Durdur bekleyen soruyu keser, yeniden denenebilir', async ({ page }) => {
  await sor(page, 'Geçen ay en çok satılan 5 ürün hangileri?')
  await page.getByRole('button', { name: 'Durdur' }).click()
  await expect(page.getByText('Soru durduruldu.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Yeniden dene' })).toBeEnabled()
})

test('sistem yoğunsa kullanıcıya açık uyarı çıkar', async ({ page }) => {
  await sor(page, 'yoğun saatte satış')
  await expect(page.getByText(/Sistem şu an yoğun/)).toBeVisible()
})

test('tek rakamlı cevap sayı kartıyla ve önceki dönemle gelir', async ({ page }) => {
  await sor(page, 'Bu ay net satış ne kadar?')
  const kart = page.locator('.sayi-karti')
  await expect(kart).toBeVisible({ timeout: 10_000 })
  await expect(kart).toContainText('TL')
  await expect(kart).toContainText(/[▲▼=] %/)
})

test('aylık soru zaman grafiğiyle gelir', async ({ page }) => {
  await sor(page, 'Bu yıl aylık satış')
  await expect(rapor(page).getByRole('img', { name: /Aylık net satış/ })).toBeVisible({ timeout: 10_000 })
})

test('belirsiz soruda seçenek sunulur, seçince cevap gelir', async ({ page }) => {
  await sor(page, 'En çok satan müşteri kim?')
  await page.getByRole('button', { name: 'Tutara göre' }).click({ timeout: 10_000 })
  await expect(rapor(page).getByRole('heading', { name: 'İlk 5 müşteri' })).toBeVisible({ timeout: 10_000 })
})

test('yetkisi olmayan alan sorulunca veri gelmez, uyarı çıkar', async ({ page }) => {
  await sor(page, 'Finans bakiyeleri')
  await expect(page.getByText('Finans alanı için yetkiniz yok', { exact: false })).toBeVisible({ timeout: 10_000 })
  await expect(rapor(page)).toHaveCount(0)
})

test('cevabın altında "Nasıl hesaplandı?" açılır, dönem ve veri kaynağı yazar', async ({ page }) => {
  await sor(page, 'Bu ay net satış ne kadar?')
  await page.getByRole('button', { name: 'Nasıl hesaplandı?' }).last().click({ timeout: 10_000 })
  await expect(page.getByText('Ne hesaplandı').last()).toBeVisible()
  await expect(page.getByText('Satış faturaları').last()).toBeVisible()
})

test('hesabın dayandığı uyarı cevabın altında görünür', async ({ page }) => {
  await sor(page, 'Bu yıl net satış ne kadar?')
  const uyarilar = page.getByRole('list', { name: 'Uyarılar' }).last()
  await expect(uyarilar).toContainText('verinin dışına taşıyor', { timeout: 10_000 })
})

test('veri dışındaki dönemde "Veri yok" der; sıfır ya da tablo göstermez', async ({ page }) => {
  await sor(page, '2015 yılında net satış ne kadar?')
  const tur = page.locator('article.tur[data-durum="veri_yok"]')
  await expect(tur.getByText('Veri yok', { exact: true })).toBeVisible({ timeout: 10_000 })
  await expect(tur).toContainText('2015 için veri yok')
  await expect(tur.getByRole('table')).toHaveCount(0)
})

test('başka sohbete geçip geri dönünce bekleyen soru ve cevabı o sohbette görünür', async ({ page }) => {
  const liste = page.getByRole('complementary', { name: 'Sohbetler' })
  await liste.getByRole('button', { name: 'Hareketsiz stoklar' }).click()
  const kutu = page.getByRole('textbox', { name: 'Soru' })
  await kutu.fill('Geçen ay en çok satılan 5 ürün hangileri?')
  await kutu.press('Enter')
  await expect(page.getByText(/Sıradasınız|Cevap hazırlanıyor/)).toBeVisible()

  await liste.getByRole('button', { name: 'Bu yıl iade oranı' }).click()
  await expect(page.getByText(/net satışına göre ilk 5 ürün/)).toHaveCount(0) // başka sohbete karışmaz
  await liste.getByRole('button', { name: 'Hareketsiz stoklar' }).click()

  await expect(page.getByRole('button', { name: 'Durdur' })).toBeVisible() // bekleyen soru geri geldi
  await expect(page.getByText(/net satışına göre ilk 5 ürün/)).toBeVisible({ timeout: 10_000 })
})
