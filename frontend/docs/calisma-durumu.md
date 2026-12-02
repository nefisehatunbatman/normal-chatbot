# Arayüz çalışma durumu

Son güncelleme: 27 Kasım 2026. Dal: `frontend/saglamlik` (içinde `frontend/nefise-kararlari` dalının işleri de var).
Bu belge, arayüz işine herhangi bir bilgisayardan kaldığı yerden devam edebilmek için tutulur.

## Hızlı başlangıç

```
cd frontend
npm ci
npm run dev          # http://localhost:8520, örnek veriyle (sunucu gerekmez, giriş sorulmaz)
npm run kontrol      # tip + lint + biçim + birim testleri (56 test)
npm run test:e2e     # uçtan uca testler (25 test), örnek veriyle; Edge kullanır, yoksa PW_TARAYICI=chrome
```

Arka uca bağlanmak için `frontend/.env.local` dosyasına `VITE_API=gercek` yazılır (repoya girmez); istekler
`/api` üzerinden `127.0.0.1:8521` adresine gider. Deneme sunucusu repo dışındadır; o yoksa örnek veri modu
bütün ekranları gösterir.

## Bu dalda yapılanlar

### Arka uç kararlarının arayüze yansıması (2–8)
- Soru kuyruğu: istek kimliği, "Sıradasınız: önünüzde N soru var", Durdur düğmesi, "Sistem yoğun" uyarısı.
- 2000 satırı aşan indirmede PDF ve Word kapalı; Excel ve CSV açık.
- Yetki departmandan gelir; yönetimde departman seçimi ve "Görebildiği veriler" ön gösterimi.
- Karşılanamayan sorular ve yanlış bildirimleri: tür ve durum süzgeci, "İncelendi" işareti, menüde bekleyen sayısı rozeti.
- Denetim kaydı sayfalı (20'şer), arama ve işlem süzgeci.
- Yeni kullanıcıya ilk girişte şifre değiştirme ekranı.
- "Veri indir" düğmesi açıkta (Yeni sohbet'in altında; telefonda üst şeritte).

### Sağlamlık
- Sayfalar küçük dosyalara bölündü (`src/sayfalar/<sayfa>/`), ortak iskelet `BolumSayfasi`. Hiçbir dosya 200 satırı geçmez (lint denetler).
- oxlint (TypeScript 7 ile uyumlu), Prettier, Vitest birim testleri, Playwright uçtan uca testleri.
- Güvenlik testi: model metnine HTML konsa bile düz yazı olarak çizilir; `dangerouslySetInnerHTML` lint ile yasak.
- `HataSiniri`: bir ekran çökerse beyaz sayfa yerine sade mesaj ve "Yeniden dene".
- Çalışma kuralları: `frontend/CLAUDE.md`.

### Cevap görünümleri (`Cevap.gorunum`)
Arka uç, sorunun analiz kalıbına göre işaret gönderir; model seçmez. Ayrıntı: `API-Taslak.md`.

| İşaret | Görünüm | Örnek soru |
| --- | --- | --- |
| `sayi` | Sayı kartı, önceki dönemle yüzde fark | Bu ay net satış ne kadar? |
| `zaman` | 12 döneme kadar sütun; uzun ya da çok serili ise çizgi | Bu yıl aylık satış · Bu yıl ile geçen yılı aylara göre karşılaştır |
| `dagilim` | Büyükten küçüğe yatay çubuk | Geçen ay en çok satan ürünler |
| `pay` | Halka (varsayılan) ya da tek parça çubuk; 5 parça ve "Diğer" | Geçen ay ilk 5 müşterinin payı |

- Her grafiğin altında tablo durur; grafik görünürken tablo sade rakamdır, "Tablo" seçilince hücre çubukları gelir.
- Kategorik renkler renk körlüğü için doğrulandı (açık ve koyu tema), `src/grafik.css`.
- Boş sohbet ekranında hazır sorular görünüm türüne göre gruplu; "Uyarılar" grubu yalnız örnek veride.
- Örnek veride de "Nasıl hesaplandı?" açıklaması var (ne hesaplandı, dönem, veri, son tarih, dikkat).

## Arka uca bağlama rehberi

Arayüz bütün istekleri `src/api/gercek.ts` üzerinden `/api` adresine gönderir; tam liste `API-Taslak.md`.
Sohbetin modelle çalışması için **ilk aşamada bu beş uç yeterli**:

| Uç | Ne döner |
| --- | --- |
| `POST /api/giris` `{ eposta, sifre, hatirla }` | `Kullanici` ve oturum çerezi |
| `GET /api/ben` | `Kullanici`: `adSoyad, eposta, departman, rol, yonetici, alanlar, tumAlanlar` |
| `GET /api/sohbetler` | `SohbetOzeti[]` (boş liste olabilir) |
| `GET /api/sohbetler/{id}` | `Tur[]` |
| `POST /api/sor` `{ sohbetId, soru, istekId }` | `{ sohbet, tur }`, `tur.cevap` örneği `API-Taslak.md` içinde |

- Diğer uçlar yoksa ilgili sayfa hata mesajı gösterir, sohbet çalışmaya devam eder.
  `GET /api/hesap/tercihler` yoksa girişte bir uyarı çıkar; şimdilik sabit
  `{ "tema": "acik", "bicim": "xlsx", "sayi": "tr", "tarih": "gun.ay.yil", "ayrac": ";" }` dönmesi yeter.
- Hata gövdesi `{ "mesaj": "..." }`; 401 girişe, 503 "Sistem yoğun" uyarısına döner.

**Arka ucun sonucunu cevaba çevirme önerisi** (`Sorgu` çalıştırıldıktan sonra):

| Arka uçta | Cevapta |
| --- | --- |
| Kolon rolü `deger` | `kolonlar[i].tur = "sayi"`, değer biçimsiz sayı (`412500`), boşsa `null` |
| Kolon rolü `anahtar`, `etiket`, `birim` | `"metin"`; tarih sütunu `"tarih"` ve ISO tarih |
| Analiz kalıbı | `gorunum` işareti (`deger` → `sayi`, `dagilim` → `dagilim`, `ilk_n_payi` → `pay`, ay boyutu → `zaman`) |
| Uyarılar, dönem bilgisi, VeriYok, Kirpildi | Şimdilik `metin` ya da `tablo.not` içinde düz yazı; ayrı alanlar Aşama A'da |
| Yetkisiz sonuç / cevaplanamaz konu | `durum: "yetki_yok"` ya da `"cevaplanamaz"`, açıklama `metin` |

Bağlarken arayüz tarafı: `frontend/.env.local` dosyasına `VITE_API=gercek` yazılır, `npm run dev` çalıştırılır.
API başka bir porttaysa `vite.config.ts` içindeki `/api` yönlendirmesi (şu an `127.0.0.1:8521`) değiştirilir.

## Arka uçla netleştirilecekler

1. Cevap sözleşmesi (`Cevap.gorunum`, `hesap`, uyarılar, dönem bilgisi) cevap modülünde üretilebilir mi?
2. API hangi çatıyla ve ne zaman? Arayüz aynı sunucudan mı servis edilecek (giriş, çerez, CORS)?
3. Departman → yetki alanı eşlemesi ve alanların ekran adları (katalogda `satis_tutar`, `stok`…).
4. İndirmede yalnız Excel mi; CSV, PDF, Word, PNG kalsın mı?
5. İsim eşleştirmede aday listesi en fazla kaç kayıt; kod da gösterilsin mi?
6. Yanlış bildirimleri ve karşılanamayan sorular nerede saklanacak?
7. Durdur düğmesi çalışan sorguyu da kesecek mi?
8. Yeni kullanıcının geçici şifresi nasıl iletilecek?

## Sıradaki işler

- **Aşama A, uyum:** cevap sözleşmesini arka ucun veri sınıflarına (Sorgu, Kolon rolleri, uyarı kodları,
  VeriYok, Kirpildi, dönem bilgisi) göre son haline getirmek; uyarı bileşeni, "Veri şu tarihe kadar" satırı,
  yetki alanı adlarını katalogla eşlemek.
- **Aşama C, değer katanlar:** "Anladığım" etiketleri, şablonlu takip soruları, KPI sözlüğü, yönetici eylemleri.
- Bu dal için birleştirme isteği (PR) açılması.
