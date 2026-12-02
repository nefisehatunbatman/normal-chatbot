# ERP AI Asistan arayüzü

React + TypeScript + Vite. Yazı tipi ve bütün dosyalar projenin içinde, internet gerekmez.

## Çalıştırma

```
npm ci
npm run dev      # http://localhost:8520, uydurma veriyle
npm run build    # dist/ klasörü: düz dosyalar, sunucuda Node gerekmez
```

Uydurma veride giriş sorulmadan açılır; giriş ekranı çıkıştan sonra görülebilir. Bu mod yalnız denemek içindir. `public/ornek-veri.json` üretilmiş veridir, gerçek kayıt içermez.

## Kalite denetimi

```
npm run kontrol    # tip denetimi, lint (oxlint), biçim (Prettier), birim testleri (Vitest)
npm run test:e2e   # uçtan uca testler (Playwright), örnek veriyle; Edge kullanır
```

İkisi de geçmeden birleştirme yapılmaz. Çalışma kuralları: [CLAUDE.md](CLAUDE.md).

## Arka uca bağlama

Proje klasörüne `.env.local` dosyası konur (repoya girmez):

```
VITE_API=gercek
VITE_API_KOK=/api
```

Geliştirmede `/api` istekleri `http://127.0.0.1:8521` adresine yönlenir (`vite.config.ts`). Beklenen istekler: [API-Taslak.md](API-Taslak.md). Ekranlar ve kararlar: [docs/arayuz-raporu.md](docs/arayuz-raporu.md).

Canlı derlemede `dist/ornek-veri.json` silinir.

## Firma logosu ve renkler

Kod değişmez, renk girilmez. Derlemeden sonra sunucudaki `marka/` klasörüne logo konur ve `marka.json` düzenlenir:

```json
{ "firma": "Firma adı", "urun": "ERP AI Asistan", "logo": "logo.png" }
```

- Ana renk logonun baskın renginden, ikinci renk varsa diğer renginden alınır; açık ve koyu tema ona göre üretilir.
- Yazıların okunması için renk gerekirse koyulaştırılır.
- Logo giriş ekranında, girişteki açılışta, menüde ve sekme ikonunda kullanılır. SVG ya da saydam zeminli PNG önerilir.
- Otomatik renk beğenilmezse isteğe bağlı `"renk": "#0f6fa3"` ve `"vurgu": "#f08a24"` eklenir.
- Logo yoksa firma adı yazıyla görünür.

Repodaki logo örnektir. Gerçek firma logosu ve adı repoya eklenmez.
