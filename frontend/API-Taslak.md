# ERP AI Asistan: API taslağı

Arayüzün beklediği biçim. Kesin tipler `src/api/tipler.ts` dosyasında. Taslaktır, birlikte netleşecek.

| İstek | Gövde | Cevap |
|---|---|---|
| `GET /api/ben` | | `Kullanici` |
| `GET /api/sohbetler` | | `SohbetOzeti[]` |
| `GET /api/sohbetler/{id}` | | `Tur[]` |
| `POST /api/sor` | `{ sohbetId: string \| null, soru, istekId, secilenler? }` | `{ sohbet: SohbetOzeti, tur: Tur }` |
| `GET /api/sor/{istekId}/sira` | | `{ sira: number }` (0: çalışıyor) |
| `DELETE /api/sor/{istekId}` | | boş, soruyu durdurur |
| `POST /api/indir` | `{ mesajId, bicim }` (`xlsx`, `csv`, `pdf`, `docx`, `png`) | dosya |
| `PATCH /api/ben` | `{ adSoyad }` | `Kullanici` |
| `PUT /api/hesap/sifre` | `{ eski, yeni }` | boş |
| `GET /api/hesap/oturumlar` | | `Oturum[]` |
| `DELETE /api/hesap/oturumlar/{id}` | | boş |
| `GET /api/hesap/tercihler` | | `Tercihler` |
| `PUT /api/hesap/tercihler` | `Tercihler` | boş |
| `DELETE /api/sohbetler` | | boş (denetim kaydı silinmez) |

- Bütün kimlikler UUID metindir (`"3f2a…"`). Arayüz kimliği yorumlamaz, yalnız geri gönderir.
- `sohbetId` boşsa yeni sohbet açılır.
- `cevap.durum`: `tamam`, `netlestir`, `yetki_yok`, `cevaplanamaz`, `veri_yok`, `bulunamadi`, `hata` (cevabın biçiminin tek kaynağı `sozlesme/cevap_sema.json`).
- Netleştirme: `secenekler: [{ etiket, deger }]` (yalnız isim netleştirmesinde; boş olabilir), `netlestir_alani` ve isteğe bağlı `secenek_mesaji`. Kullanıcı seçince aynı soru `secilenler: { [netlestir_alani]: deger }` ile yeniden gönderilir.
- `uyarilar: [{ kod, metin }]` her durumda gelebilir (boş olabilir); arayüz metnin altında listeler. Sayı kolonlarında ve sayı kartında `bicim` (`tutar`, `oran`, `miktar`, `sayi`): oran kesirlidir (0.1234 → %12,34), tutar TL.
- Tablodaki sayılar biçimsiz sayı olarak gelir (`412500`), boş hücre `null` olur.
- Bütün tarihler ISO 8601 gelir (tablo hücreleri dahil); kullanıcının biçimini arayüz uygular.
- Dosyalarda tarih biçimi ve CSV ayracı kullanıcının kayıtlı tercihine göre üretilir.
- Şifre kuralı (en az 12 karakter) sunucuda da denetlenir.
- Hata: uygun HTTP kodu ve `{ "mesaj": "Kullanıcıya gösterilecek metin" }`.
- `/indir` modele yeniden sormaz, kayıtlı cevaptan dosya üretir.
- Yetki her istekte sunucuda denetlenir.

## Örnek `POST /api/sor` cevabı
```json
{
  "sohbet": { "id": "s1", "baslik": "Geçen ay en çok satılan 5 ürün", "guncelleme": "2026-11-25T12:00:00Z" },
  "tur": {
    "id": "t1",
    "soru": "Geçen ay en çok satılan 5 ürün hangileri?",
    "cevap": {
      "mesajId": "m1",
      "durum": "tamam",
      "metin": "Ekim 2026’da net satışa göre ilk 5 ürün şunlar:",
      "tablo": {
        "baslik": "En çok satan 5 ürün",
        "aciklama": "Ekim 2026, net satışa göre",
        "kolonlar": [{ "ad": "Ürün", "tur": "metin" }, { "ad": "Net satış (TL)", "tur": "sayi" }],
        "satirlar": [["Toner", 264900]],
        "not": "Verinin son tarihi 24.11.2026."
      }
    }
  }
}
```

## Sıra ve durdurma (karar 6)
- `istekId` arayüzün ürettiği UUID'dir. Soru beklerken arayüz 1,5 saniyede bir `/sira` sorar ve "Sıradasınız: önünüzde N soru var" yazar. Uç yoksa ya da hata verirse yalnız "Cevap hazırlanıyor" görünür.
- "Durdur" düğmesi isteği tarayıcıda keser ve `DELETE /api/sor/{istekId}` gönderir. Sunucu soru kuyruktaysa çıkarır; çalışıyorsa kesip kesmemek arka ucun kararı. Durdurulan soru için kayıt ve cevap yazılmaz.
- Kuyruk doluysa `503` döner; arayüz "Sistem şu an yoğun. Birkaç dakika sonra yeniden deneyin." yazar (gövdede `mesaj` varsa onu). Soru "Yeniden dene" ile tekrar gönderilebilir.

## Karar bekleyenler
Cevap akarak mı gelecek, büyük tablolar sayfalanacak mı.

## Gerçek API'ye geçiş
`.env.local` dosyasına `VITE_API=gercek` yazılır. Adres `/api` değilse `VITE_API_KOK` eklenir.

## Raporlar ve Veri İndirme
Tipler `src/api/veriTipleri.ts` dosyasında.

| İstek | Gövde | Cevap |
|---|---|---|
| `GET /api/veri/kaynaklar` | | `Kaynak[]` (yalnız yetkili olunanlar) |
| `POST /api/veri/onizle` | `VeriIstegi` | `Onizleme` (toplam satır + ilk 5 satır) |
| `POST /api/veri/indir` | `VeriIstegi` | dosya |
| `GET /api/raporlar` | | `KayitliRapor[]` |
| `POST /api/raporlar` | `{ ad, istek: VeriIstegi }` | `KayitliRapor` |
| `DELETE /api/raporlar/{id}` | | boş |
| `GET /api/indirmeler` | | `Indirme[]` |

- Koşullar: metin `icerir`, `baslar`, `esittir`; liste `esittir`, `esit_degil`; sayı `esittir`, `buyuk`, `kucuk`, `arasinda`. Arayüzün önerisidir.
- "Son N ay" verinin son tarihine göre sunucuda hesaplanır. Dönemsiz kaynakta `donem` `null` gelir.
- Boş filtre gönderilmez. Filtreler VE ile bağlanır.
- PDF ve Word en fazla 2.000 satır (karar 8). Ön izleme bu sınırı aşarsa iki kart pasif olur; sohbetteki tabloda da PDF ve Word düğmeleri pasiftir. Sunucu da denetlemeli.
- Karar bekleyen: Raporlarım'ın anlamı (arayüz: kayıtlı seçimler), geçmişten yeniden indirme, sohbetten inen dosyaların geçmişte görünmesi.

## Yönetim
Tipler `src/api/yonetimTipleri.ts` dosyasında. Bütün uçlar yalnız sistem yöneticisine açıktır (karar 4).

| İstek | Gövde | Cevap |
|---|---|---|
| `GET /api/yonetim/kullanicilar` | | `YonetilenKullanici[]` |
| `POST /api/yonetim/kullanicilar` | `YeniKullanici` | `YonetilenKullanici` |
| `PATCH /api/yonetim/kullanicilar/{id}` | `{ rol, departman, aktif }` | `YonetilenKullanici` |
| `GET /api/yonetim/departmanlar` | | `Departman[]` |
| `GET /api/yonetim/karsilanamayan` | | `KarsilanamayanSoru[]` |
| `PATCH /api/yonetim/karsilanamayan/{id}` | `{ incelendi: boolean }` | `KarsilanamayanSoru` |
| `GET /api/yonetim/denetim?sayfa=1&ara=&islem=` | | `{ kayitlar: DenetimKaydi[], toplam, sayfa, boyut }` |

- Yetki departman bazlıdır (karar 5). Yönetici yalnız departmanı, rolü ve durumu seçer; `alanlar` her zaman arka uçtan türetilir: genel müdür hepsi, sistem yöneticisi hiçbiri, diğerleri departmanınki. Departmanın hangi verilere karşılık geldiğini arka uç belirler; `GET /departmanlar` içindeki `alanlar` bu eşlemeyi gösterir.
- Kişi kendi rolünü ve durumunu değiştiremez.
- `KarsilanamayanSoru`: `{ id, tur: "cevaplanamadi" | "yanlis", soru, tarih, sebep, aciklama?, kim?, incelendi }`. Ekranda tür ve "incelenmeyi bekleyen / incelendi" süzgeci var.
- Sistem yöneticisinin menüsünde ve Yönetim'de incelenmeyi bekleyen kayıt sayısı rozet olarak görünür. Arayüz bunu `GET /karsilanamayan` listesinden sayar, dakikada bir ve sayfa değişince yeniler. Liste büyürse yalnız sayıyı dönen hafif bir uç (`GET /api/yonetim/karsilanamayan/sayi` → `{ bekleyen }`) yeterli olur.
- Denetim kaydı sayfalıdır (karar 8). Arama ve işlem süzgeci sunucuda uygulanır; arayüz 20'lik sayfa bekler ama `boyut` ne gelirse ona uyar.
- Karar bekleyen: yeni kullanıcının geçici şifresinin ona nasıl iletileceği, departman düzenleme ekranı.

## Giriş
| İstek | Gövde | Cevap |
|---|---|---|
| `POST /api/giris` | `{ eposta, sifre, hatirla }` | `Kullanici` + HttpOnly, SameSite=Strict oturum çerezi |
| `POST /api/cikis` | | boş, oturum sunucuda da silinir |

- Oturum yoksa her uç `401` döner, arayüz girişe geçer. Yanlış e-posta ve yanlış şifre aynı mesajı verir.
- 10 dakikada 5 hatalı denemeden sonra `429`. Canlıda HTTPS ve `Secure` çerez gerekir.
- Hesap pasif yapılınca oturumları kapanır; şifre değişince diğer oturumlar kapanır.
- Deneme sunucusunda yalnız Sistem Yöneticisi Yönetim'e girer ve veri görmez.
- Giriş e-posta + şifre (karar 7). `Kullanici.sifreDegismeli: true` gelirse arayüz yalnız "Yeni şifrenizi belirleyin" ekranını açar; `PUT /api/hesap/sifre` başarılı olunca `GET /api/ben` ile devam eder. Sunucu da bu durumda `/ben`, `/hesap/sifre` ve `/cikis` dışındaki uçlara `403` dönmeli.
- Yeni şifre en az 12 karakter, geçici şifreyle aynı olamaz.
- Karar bekleyen: şifre sıfırlama.

## Öneri: hesap açıklaması ve yanlış bildirimi
Onaylanırsa kullanılır. `hesap` gelmezse arayüz "Nasıl hesaplandı?" düğmesini göstermez.

- `Cevap.hesap` (isteğe bağlı): `{ maddeler: [["Dönem", "Ekim 2026"], ...], sorgu?: "SELECT ..." }`. Maddeler çalışan sorgudan üretilmelidir, modelin tahmininden değil. `sorgu` gönderilmezse gizlenir.
- `Cevap.bildirildi` (isteğe bağlı): bu cevap daha önce yanlış bildirildi mi.
- `POST /api/yanlis`, gövde `{ mesajId, sebep, aciklama }`, cevap boş. Sebepler: "Soruyu yanlış anladı", "Rakam yanlış", "Yanlış ürün/müşteri/tedarikçi", "Eksik bilgi var", "Diğer" (karar 2). Yalnız kendi mesajı bildirilir; kayıt karşılanamayan sorulara düşer, cevaptaki veri yöneticiye gitmez.
- Karar bekleyen: SQL sorgusunu bütün kullanıcılar mı, yalnız yetkililer mi görsün?

## Öneri: cevabın görünümü (sayı kartı ve grafikler)
Onaylanırsa kullanılır. `gorunum` gelmezse arayüz bugünkü gibi düz yazı ya da tablo gösterir.

- `Cevap.gorunum = { tur: "sayi", etiket, deger, birim?, onceki?: { etiket, deger } }`: tek rakamlı cevaplar ("Bu ay ne kadar sattık?"). Büyük rakam, altında önceki dönemle yüzde fark (artış yeşil, azalış kırmızı). Önceki dönem aynı gün sayısıyla hesaplanmalı; yarım ay tam ayla kıyaslanırsa yanıltır.
- `Cevap.gorunum = { tur: "zaman" }`: tablo bir zaman serisi ("Aylık satış nasıl?"). İlk sütun dönem, sonraki her sayı sütunu bir seri. Tek seri ve en fazla 12 dönem sütun grafikle (en yüksek dönem koyu), daha uzun seri ya da birden çok seri ("bu yıl ile geçen yıl") çizgi grafikle çizilir. Verisi olmayan dönem `null` gönderilir; çizgi orada kopar, sıfır yazılmaz.
- `Cevap.gorunum = { tur: "dagilim", kolon? }`: sıralama ("En çok satan ürünler", "Tutara göre ilk müşteriler"). İlk sütun ad, değer `kolon` adlı sütun (yoksa son sayı sütunu); büyükten küçüğe yatay çubuk.
- `Cevap.gorunum = { tur: "pay", toplam, kolon?, birim? }`: ilk N kaydın bütün içindeki payı ("İlk 5 müşterinin payı"). `toplam` bütünün değeridir (dönemin toplam net satışı gibi), arka uç hesaplar. En fazla 5 parça ve kalan "Diğer"; varsayılan halka (daire) grafik, ortada ilk parçaların toplam payı. Kullanıcı tek parça çubuğa geçebilir; yakın yüzdeleri çubuk daha doğru kıyaslatır.
- Her grafiğin altında tablo durur; kullanıcı "Grafik / Tablo" ile grafiği gizleyebilir. Analiz kalıbı eşlemesi önerisi: `deger` ve `donem_karsilastir` → `sayi`, ay boyutlu sorgu → `zaman`, `dagilim` → `dagilim`, `ilk_n_payi` → `pay`, `hareketsiz`, `ilk_kez`, `satilmayan_stok` → yalnız tablo.
- İşaret KPI kataloğundan üretilebilir: ölçü tek değer mi, döneme göre mi gruplu, katalog bilir. Model tahmin etmemeli.
