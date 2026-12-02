import { defineConfig } from '@playwright/test'

// Uçtan uca testler örnek veriyle (sahte API) çalışır; gerçek sunucuya ve veriye dokunmaz.
// Tarayıcı: bilgisayarda kurulu Edge. Başka tarayıcı için PW_TARAYICI=chrome verilebilir.
const PORT = 8530
const channel = process.env.PW_TARAYICI ?? 'msedge'

export default defineConfig({
  testDir: 'e2e',
  timeout: 30_000,
  expect: { timeout: 8_000 },
  retries: 0,
  reporter: [['list']],
  use: { baseURL: `http://127.0.0.1:${PORT}`, channel, locale: 'tr-TR', trace: 'retain-on-failure' },
  projects: [
    { name: 'masaustu', use: { viewport: { width: 1440, height: 900 } }, testIgnore: /mobil/ },
    { name: 'telefon', use: { viewport: { width: 390, height: 844 }, hasTouch: true }, testMatch: /mobil/ },
  ],
  webServer: {
    command: `npx vite --port ${PORT} --strictPort --host 127.0.0.1`,
    url: `http://127.0.0.1:${PORT}`,
    env: { VITE_API: 'sahte' },
    reuseExistingServer: false,
    timeout: 60_000,
  },
})
