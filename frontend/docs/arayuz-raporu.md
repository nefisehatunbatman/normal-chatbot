# ERP AI Asistan – Arayüz Uygulama Raporu

Sümeyra Mert · 25 Kasım 2026

## Amaç ve kapsam

Bu rapor, "ERP AI Asistan – Arayüz Tasarım Raporu"na göre yazılan arayüzün son hâlini ve arka uçtan beklediklerini anlatır. Arka ucu yazacak geliştirici için hazırlandı.

**Öncelik:** Arayüze sonradan iki düğme eklendi: **Nasıl hesaplandı?** ve **Bu cevap yanlış**. Tasarım raporunda yoktular; arka uçta karşılıkları bölüm 2 ve 3'te ayrıntılı yazıldı.

**Durum:** Giriş, Sohbet, Raporlar ve Veri İndirme, Yönetim, Hesabım çalışıyor. Arayüz React + TypeScript. Ekranlardaki bütün kişi, firma ve rakamlar uydurmadır. Şu an yalnız denemek için yazılmış yerel bir sunucuya bağlı; asıl arka uç ve yapay zekâ modeli bağlı değil. Adresler ve alan adları öneridir, birlikte kesinleştireceğiz.

## 1. Sohbet cevabının altındaki yeni alan

Tamamlanan her cevabın altında iki küçük düğme durur. Aynı anda yalnız biri açılır, aynı düğmeye yeniden basınca kapanır.

| `cevap.durum` | Nasıl hesaplandı? | Bu cevap yanlış |
|---|---|---|
| `tamam` | `hesap` geldiyse görünür | Görünür |
| `netlestir` | Yok | Yok |
| `yetki_yok` | Yok | Yok |
| `cevaplanamaz` | Yok | Yok |

## 2. Nasıl hesaplandı?

**Neden:** Rakamı veritabanı hesapladığı için asıl risk sorunun yanlış anlaşılması. Kullanıcı hangi dönemin, hangi ölçünün kullanıldığını görürse yanlış anlaşılmayı kendisi fark eder.

### Arka uçtan beklenen

Ayrı bir istek yoktur. Bilgi, cevabın içinde isteğe bağlı `hesap` alanıyla gelir. Hem `POST /api/sor` hem `GET /api/sohbetler/{id}` cevabında bulunmalıdır; yoksa eski sohbet açılınca düğme görünmez.

```json
{
  "mesajId": "128",
  "durum": "tamam",
  "metin": "2026 yılı iade oranı yüzde 2,14. ...",
  "hesap": {
    "maddeler": [
      ["Ne hesaplandı", "İade tutarı bölü iade öncesi satış tutarı"],
      ["Dönem", "2026 yılı"],
      ["Veri", "Satış ve iade faturaları"],
      ["Son tarih", "24.11.2026"],
      ["Dikkat", "Tutara göre, KDV hariç"]
    ],
    "sorgu": "SELECT ... FROM ... WHERE tarih LIKE '2026%'"
  },
  "bildirildi": false
}
```

| Alan | Tür | Kural |
|---|---|---|
| `hesap` | nesne, isteğe bağlı | Gelmezse düğme gizlenir |
| `hesap.maddeler` | `[ad, değer]` çiftleri | Gelen sırayla gösterilir; adları arka uç belirler |
| `hesap.sorgu` | metin, isteğe bağlı | Gelmezse "Sorguyu göster" gizlenir |

### Kurallar

1. **Maddeler çalışan sorgudan üretilmeli**, modele serbestçe yazdırılmamalı. Model yanlış sorguyu doğruymuş gibi açıklayabilir.
2. Cevapla birlikte kaydedilmeli; sonradan yeniden üretilmemeli.
3. "Son tarih" verinin son tarihidir, bugünün tarihi değil.
4. Sonucu değiştiren seçimler "Dikkat" maddesinde yazılmalı: iadeler düşüldü mü, KDV dahil mi, dönem nereden sayıldı.
5. `sorgu` tablo adlarını gösterir. Kimin göreceği kararlaştırılınca, yetkisiz kullanıcıya alan **hiç gönderilmemeli**; arayüzde gizlemek yetmez.

## 3. Bu cevap yanlış

**Neden:** Karşılanamayan sorular listesine yalnız cevaplanamayanlar düşüyordu. Cevaplanmış ama yanlış olanlar da haftalık incelemeye girsin.

Kullanıcı bir sebep seçer, isterse açıklama yazar. Sebep seçmeden Bildir düğmesi açılmaz. Gönderildikten sonra düğmenin yerine "Yanlış olarak bildirildi" yazar ve bu yazı sayfa yenilenince de durur.

### İstek

`POST /api/yanlis`

```json
{
  "mesajId": "128",
  "sebep": "Soruyu yanlış anladı",
  "aciklama": "Geçen yılı da istemiştim."
}
```

| Alan | Kural |
|---|---|
| `mesajId` | Zorunlu. Kullanıcının kendi mesajı olmalı |
| `sebep` | Zorunlu. Şu dördünden biri: `Soruyu yanlış anladı`, `Rakam yanlış`, `Eksik bilgi var`, `Diğer` |
| `aciklama` | Boş olabilir, en fazla 300 karakter |

Soru metni istekte **gönderilmez**; sunucu mesaj kaydından alır. Kullanıcı kimliği de oturumdan gelir.

### Cevap

| Kod | Ne zaman | Arayüz ne yapar |
|---|---|---|
| `200` (`null`) | Kaydedildi ya da daha önce bildirilmişti | "Yanlış olarak bildirildi" yazar |
| `400` | Sebep ya da açıklama geçersiz | `mesaj` metnini gösterir |
| `401` | Oturum yok | Giriş ekranına döner |
| `404` | Mesaj yok ya da başkasının | `mesaj` metnini gösterir |

Hata gövdesi her yerde aynı: `{ "mesaj": "Kullanıcıya gösterilecek metin" }`. Form açık kalır, kullanıcı yeniden deneyebilir.

### Kayıt önerisi

```sql
CREATE TABLE yanlis_bildirimler (
  id           INTEGER PRIMARY KEY,
  mesaj_id     INTEGER UNIQUE REFERENCES mesajlar(id) ON DELETE SET NULL,
  kullanici_id INTEGER NOT NULL REFERENCES kullanicilar(id),
  soru         TEXT NOT NULL,
  sebep        TEXT NOT NULL,
  aciklama     TEXT NOT NULL,
  tarih        TEXT NOT NULL
);
```

### Kurallar

1. Bir mesaj bir kez bildirilir. İkinci istek hata vermez, yeni kayıt da açmaz.
2. Soru metni kopyalanır. Kullanıcı sohbetini silince bildirim kalır, `mesaj_id` boşalır.
3. Mesaj numaraları silme sonrası yeniden kullanılmamalı; yoksa eski bildirim yeni cevaba yapışır. Denemede bu durumu fark ettik.
4. Bildirim denetim kaydına düşer: `islem` değeri `bildirim`.
5. Cevap metni, tablo ve sorgu yöneticiye gönderilmez; sistem yöneticisi veri görmez. Kullanıcı açıklamaya kendisi veri yazabilir, bunu engellemiyoruz.
6. `bildirildi` alanı sohbet açılırken cevapla birlikte gelir.

### Yönetimde görünümü

Yönetim'deki Karşılanamayan sorular sekmesi iki kaynağı birlikte, yeniden eskiye listeler.

`GET /api/yonetim/karsilanamayan` cevabı:

```json
[
  { "id": "b7", "soru": "Bu yıl iade oranı nedir?", "tarih": "2026-11-25",
    "sebep": "Yanlış bildirildi: Soruyu yanlış anladı. Geçen yılı da istemiştim." },
  { "id": "s3", "soru": "Müşteri memnuniyet puanı kaç?", "tarih": "2026-11-24",
    "sebep": "Veride karşılığı yok" }
]
```

`id` iki kaynak arasında çakışmamalı; örnekte `b` ve `s` ön eki bunun için.

### İki düğme için kontrol listesi

- [ ] `hesap` yeni cevapta ve eski sohbet açılınca geliyor
- [ ] `hesap` gelmeyince düğme görünmüyor
- [ ] Yetkisiz kullanıcının cevabında `sorgu` alanı yok
- [ ] Geçersiz sebep ve 300 karakteri aşan açıklama `400` dönüyor
- [ ] Başkasının mesajı `404` dönüyor
- [ ] Aynı mesaj iki kez bildirilince tek kayıt var
- [ ] Yenileyince `bildirildi` doğru geliyor
- [ ] Sohbet silinince bildirim listede kalıyor
- [ ] Yönetici listesinde cevap verisi yok

## 4. Sayfalar

### Giriş

E-posta, şifre, oturumu açık tutma seçeneği. Şirket hesabı (Active Directory) seçilirse ekran kalır, şifre bölümleri değişir. Oturum yoksa her istek `401` döner ve arayüz bu ekrana geçer.

### Sohbet

Tablolu cevap sağdaki rapor bölmesinde açılır; tablo yoksa bölme hiç görünmez. Dar ekranda tablo cevabın altına iner. Cevap beklenirken yazma kutusu kilitlenir. Seçeneğe tıklamak o metni soru olarak gönderir. İndirme soruyu yeniden sormaz, `mesajId` gönderir.

### Raporlar ve Veri İndirme

Seçimler ortada, özet sağda sabit. Kaynaklar, filtre alanları, ipuçları ve sütunlar arka uçtan gelir. Satır sayısı ön izlemeyle öğrenilir. Boş filtre gönderilmez, filtreler VE ile bağlanır. Raporlarım kayıtlı seçimler olarak yorumlandı.

### Yönetim

Kullanıcılar, Departmanlar, Karşılanamayan sorular, Denetim kaydı. Yalnız sistem yöneticisi girer. Kişi kendi rolünü ve durumunu değiştiremez. Yetki her istekte sunucuda denetlenmelidir; menüyü gizlemek güvenlik sağlamaz.

### Hesabım

Profil, Güvenlik, Tercihler, Yetkilerim, Veri ve geçmiş. Koyu, açık ve sistem teması var. Tarih ve sayı biçimini ekranda arayüz, inen dosyada sunucu uygular.

### Firma logosu ve renkler

Logo ve firma adı koda yazılmaz. Sunucudaki `marka/` klasörüne logo konur, `marka.json` içine firma adı yazılır. Arayüz ana rengi ve varsa ikinci rengi logodan çıkarır, açık ve koyu temayı ona göre kurar. Logo girişte, açılış hareketinde, menüde ve sekme ikonunda aynıdır. Arka uçta iş gerektirmez. Görsellerdeki logo örnektir.

## 5. Tasarım raporundan farklar

| Tasarım raporu | Arayüz | Neden |
|---|---|---|
| Sohbet sayfasında yalnız sohbet | Tablo varsa sağda rapor bölmesi | Konuşma uzayınca rapor kaybolmasın |
| Siyah ve turkuaz | Açık zemin; renkler firma logosundan, koyu tema seçilebilir | Her firmada elle renk girilmesin |
| İndir açılır menüsü | Formatlar yan yana, varsayılan başta | Tek tıkla indirme |
| Diğer sayfalarda üst çubuk ve bildirim zili | Sol panelde bölümler, zil yok | Bütün sayfalar aynı düzende |
| Cevapta yalnız metin, tablo, not | İki yeni düğme | Bölüm 2 ve 3 |
| Tek sütunlu veri indirme | Özet sağda sabit | Seçerken görünsün |
| Yönetimde belirtilmeyen | Kullanıcıyı pasif yapma, Çalışan rolü | Öneri |

## 6. Bütün istekler

**Yeni** işaretliler tasarım raporunda yoktu.

| İstek | Gövde | Cevap |
|---|---|---|
| `POST /api/giris` | `{ eposta, sifre, hatirla }` | Kullanici + çerez |
| `POST /api/cikis` | | boş |
| `GET /api/ben` | | Kullanici |
| `PATCH /api/ben` | `{ adSoyad }` | Kullanici |
| `GET /api/sohbetler` | | SohbetOzeti[] |
| `GET /api/sohbetler/{id}` | | Tur[] |
| `DELETE /api/sohbetler` | | boş |
| `POST /api/sor` | `{ sohbetId, soru }` | `{ sohbet, tur }` |
| `POST /api/yanlis` **Yeni** | `{ mesajId, sebep, aciklama }` | boş |
| `POST /api/indir` | `{ mesajId, bicim }` | dosya |
| `GET /api/veri/kaynaklar` | | Kaynak[] |
| `POST /api/veri/onizle` | VeriIstegi | `{ toplam, tablo }` |
| `POST /api/veri/indir` | VeriIstegi | dosya |
| `GET /api/raporlar` | | KayitliRapor[] |
| `POST /api/raporlar` | `{ ad, istek }` | KayitliRapor |
| `DELETE /api/raporlar/{id}` | | boş |
| `GET /api/indirmeler` | | Indirme[] |
| `PUT /api/hesap/sifre` | `{ eski, yeni }` | boş |
| `GET /api/hesap/oturumlar` | | Oturum[] |
| `DELETE /api/hesap/oturumlar/{id}` | | boş |
| `GET /api/hesap/tercihler` | | Tercihler |
| `PUT /api/hesap/tercihler` | Tercihler | boş |
| `GET /api/yonetim/kullanicilar` | | YonetilenKullanici[] |
| `POST /api/yonetim/kullanicilar` | YeniKullanici | YonetilenKullanici |
| `PATCH /api/yonetim/kullanicilar/{id}` | `{ rol, alanlar, aktif }` | YonetilenKullanici |
| `GET /api/yonetim/departmanlar` | | Departman[] |
| `GET /api/yonetim/karsilanamayan` | | KarsilanamayanSoru[] |
| `GET /api/yonetim/denetim` | | DenetimKaydi[] |

"Boş" cevapta gövde okunmaz. Tiplerin tam hâli kodda: `src/api/tipler.ts`, `veriTipleri.ts`, `yonetimTipleri.ts`.

### Sohbet cevabının tipi

```ts
interface Tablo {
  baslik: string
  aciklama: string
  kolonlar: { ad: string; tur: 'metin' | 'sayi' | 'tarih' }[]
  satirlar: (string | number | null)[][]
  not: string
}
interface Cevap {
  mesajId: string
  durum: 'tamam' | 'netlestir' | 'yetki_yok' | 'cevaplanamaz'
  metin: string
  tablo?: Tablo
  secenekler?: string[]
  hesap?: { maddeler: [string, string][]; sorgu?: string }  // yeni
  bildirildi?: boolean                                        // yeni
}
interface Tur { id: string; soru: string; cevap: Cevap }
interface SohbetOzeti { id: string; baslik: string; guncelleme: string }
```

Sayılar biçimsiz (`412500.5`), boş hücre `null`, tarihler ISO 8601 (`2026-11-24`) gelir. Bütün kimlikler metindir.

## 6a. Arka uç kararlarının arayüze yansıması (26.11.2026)

| No | Karar | Arayüzde |
|---|---|---|
| 2 | Yeni sebep, "incelendi" işareti | Sebep listesine "Yanlış ürün/müşteri/tedarikçi" eklendi. Yönetim > Karşılanamayan sorular: tür ve durum süzgeci, her satırda "İncelendi" düğmesi (geri alınabilir). |
| 3 | Kimlikler UUID metin | Arayüz kimlikleri yorumlamıyor; örnek veride de UUID kullanılıyor. |
| 4 | Sistem yöneticisi görür | Değişiklik yok, Yönetim yalnız sistem yöneticisine açık. |
| 5 | Departman bazlı yetki | Yetki panelinde alan kutuları kalktı; departman, rol, durum seçiliyor. "Görebildiği veriler" departmandan önizlenir, kaydedince arka uçtan gelen liste gösterilir. Kullanıcı tablosuna Departman sütunu eklendi. |
| 6 | Sıra, Durdur, 503 | Bekleyen soruda "Sıradasınız: önünüzde N soru var", gönder düğmesi yerine "Durdur". Durdurulan soru "Soru durduruldu." yazar, yeniden denenebilir. 503 gelince "Sistem şu an yoğun…" |
| 7 | İlk girişte şifre değiştirme | `sifreDegismeli: true` ise yalnız "Yeni şifrenizi belirleyin" ekranı açılır; çıkış yapılabilir, başka bir yere geçilemez. |
| 8 | 2.000 satır, sayfalı denetim | Sınırı aşan tabloda PDF ve Word düğmeleri/kartları pasif, nedeni yazılı. Denetim kaydı 20'lik sayfalarla, arama ve süzgeç sunucuda. |

İstek ve cevap biçimleri `API-Taslak.md` içinde. Deneme sunucusunda hepsi denendi (23 sunucu denetimi + tarayıcıda akışlar).

## 7. Birlikte karar verilecekler

**Yeni düğmeler**

1. Hesap maddeleri çalışan sorgudan üretilebiliyor mu?
2. SQL sorgusunu herkes mi, yalnız yetkililer mi görsün? Önerim: yalnız yetkililer.

**Depodaki kurallarla uyum**

1. "En çok satan" depoda varsayılan adete göre; arayüzdeki örnek seçenek soruyor. Arka uç `netlestir` göndermezse seçenek çıkmaz.
2. Farklı birimlerin miktarı toplanmıyor. Deneme verisindeki "Adede göre" örneği bu kurala uymuyor, yalnız ekranı göstermek içindir.
3. Yetki alanları `satis_tutar`, `satis_adet` gibi ayrılıyor. Arayüz alan adlarını arka uçtan aldığı için liste değişebilir; ekranda görünecek Türkçe adlar gerekecek.
4. Model SQL yazmayıp katalogdan seçtiği için `hesap.maddeler` katalog seçiminden, dönemden ve koddaki uyarılardan üretilebilir.
5. Satış ve alışın son tarihi ayrı. "Son tarih" maddesi cevapta kullanılan kaynağınkini yazmalı.

**Genel**

1. Cevap tek seferde mi gelecek, akarak mı? Arayüz şu an tek seferde bekliyor.
2. Durdur'a basılınca çalışan sorgu da kesilecek mi, yalnız kuyruktaki mi?
3. Yeni kullanıcının geçici şifresi ona nasıl iletilecek? Şifre sıfırlama nasıl olacak?
4. Rol listesi ve sistem yöneticisinin tanımı.
5. Filtre koşulları uygun mu: metin (içerir, başlar, eşittir), liste (eşittir, eşit değil), sayı (eşittir, büyük, küçük, arasında)?
6. Raporlarım kayıtlı seçimler mi? Sohbetten inen dosyalar geçmişte görünsün mü?
7. Sohbetteki büyük tablolar sayfalanacak mı?

## 8. Bağlama

1. `npm install`, sonra `npm run build`. Çıkan `dist` klasörü düz dosyadır; sunucuda Node gerekmez, internet gerekmez.
2. Derlemeden önce `.env.local` dosyasına `VITE_API=gercek` yazılır. Yazılmazsa arayüz uydurma veriyle çalışır.
3. Arayüz `/api` adresine istek atar; farklıysa `VITE_API_KOK` ile verilir. Aynı adresten sunulması önerilir, çerez için gereklidir.
4. Canlıda HTTPS, `Secure` + `HttpOnly` çerez kullanılır. `ornek-veri.json` kopyalanmaz.
5. Giriş ve yetki denetimi tamamlanmadan gerçek ERP verisi bağlanmaz.
