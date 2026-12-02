# Arayüz (frontend/) çalışma kuralları

Bu klasör ERP AI Asistan'ın arayüzüdür. Depo kökündeki `CLAUDE.md` kuralları burada da geçerlidir
(gizli dosya okunmaz, gerçek veri ve şirket adı repoya girmez, otomatik push/merge yok).

## Kapsam

- Yalnız `frontend/` değişir. Arka uç (`src/`, `katalog/`, `veritabani/`) okunur, değiştirilmez.
- Arayüz arka ucun adlarına uyar: yetki alanları, analiz kalıpları ve uyarı kodları `katalog/kpi.yaml`
  ile arka ucun veri sınıflarından gelir. Yeni bir ad uydurulmaz; gerekiyorsa önce sorulur.
- API sözleşmesinin tek kaynağı `src/api/tipler.ts`, `src/api/veriTipleri.ts`, `src/api/yonetimTipleri.ts`
  ve onların açıklaması `API-Taslak.md`. Sözleşme değişirse ikisi aynı işte güncellenir.

## Komutlar

```
npm run dev        # http://localhost:8520 (VITE_API yoksa örnek veriyle)
npm run kontrol    # tip + lint + biçim + birim testi; birleştirmeden önce geçmeli
npm run test:e2e   # Playwright, örnek veriyle 8530 portunda; Edge kullanır (PW_TARAYICI=chrome)
npm run bicim      # Prettier ile biçimler
```

## Klasörler

- `src/api/` istemci: `gercek.ts` (HTTP), `sahte*.ts` (örnek veri, yalnız deneme), tip dosyaları.
- `src/sayfalar/<sayfa>/` her sayfa kendi klasöründe; saf kurallar `.ts` dosyasında (`form.ts`, `yetki.ts`).
- `src/parcalar/` ortak bileşenler (`BolumSayfasi`, `Tablo`, `SayiKarti`, `ZamanGrafigi`, `HataSiniri`…).
- `e2e/` uçtan uca testler. Birim testleri test ettikleri dosyanın yanında: `*.test.ts(x)`.

## Kod kuralları

- Dosya en fazla 200 satır (lint denetler). Büyüyen bileşen bölünür; mantık saf fonksiyona çıkar.
- Her özellik testiyle biter: kural birim testiyle, kullanıcı akışı `e2e/` testiyle.
- Model ve veri metni düz metindir. `dangerouslySetInnerHTML` yasak (lint hata verir); güvenlik testi var.
- Rakamlar ve sorgu sonuçları tarayıcıda saklanmaz. `localStorage` yalnız tema ve görünüm tercihi içindir.
- Grafik rengi `src/grafik.css` içindeki doğrulanmış sıradan gelir; yeni renk eklenmez, sıra değişmez. Yazı seri renginde olmaz, her grafiğin altında tablo kalır, iki y ekseni kullanılmaz.
- Hata ekrana teknik ayrıntıyla yazılmaz; kullanıcıya ne yapacağı söylenir (`hata.ts`, `HataSiniri`).
- Metinler Türkçe, kısa ve kullanıcının diliyle. Kod adları Türkçe (`kaydet`, `bildir`, `sira`).

## Lint istisnaları (bilinçli)

- `jsx-a11y/no-autofocus` kapalı: odak yalnız kullanıcının açtığı onay düğmesine ve ad kutusuna gider.
- `jsx-a11y/prefer-tag-over-role` kapalı: `role="status"` geçerli ARIA, görünümü bozmaz.
- `main` üzerindeki tıklama (telefonda menüyü kapatır) satır içinde gerekçeyle izinli; klavyede Escape aynı işi yapar.
- Bir kural satır içinde kapatılırsa yanına nedeni yazılır.

## İş akışı

- Her iş ayrı dal (`frontend/<konu>`) ve ayrı PR. Ana dala birleştirmeyi arka uç sorumlusu yapar.
- Push ve PR yalnız arayüz sorumlusu onay verince. Commit mesajları Türkçe, ne ve neden.
- Görsel bir değişiklikten sonra tarayıcıda masaüstü ve telefon genişliğinde bakılır.
