# Piko — Derin inceleme raporu

**Tarih:** 27 Aralık 2026 · **İncelenen sürüm:** `6182afe` (Piko: ilk şablon) · **Kapsam:** backend, admin, ai-service, mobile, fixtures, testler, belgeler

Bu turda kaynak kod değiştirilmedi. Yalnız `docs/` altına beş rapor yazıldı; sahibin tur içinde verdiği talimatla yalnız bu raporlar ayrı bir dalda commit edilip gönderildi.

## Bu rapor nasıl okunur

Her bulgunun yanında kanıt türü yazar:

| Etiket | Anlamı |
|---|---|
| **Doğrulandı** | Bu oturumda çalıştırıldı ya da ekranda görüldü. |
| **Koddan** | Koddan okundu, çalıştırılarak denenmedi. |
| **Kaynak** | Resmî ya da üretici sayfasından okundu; bağlantısı verildi. Uygulamalar kurulmadı, ekranları görülmedi. |
| **Tahmin** | Ölçülmedi; gerekçesiyle birlikte yazıldı. |
| **Öneri** | Benim önerim; onaylanmış kapsam değildir. |

Süreler tek geliştirici için iş günüdür ve tahmindir.

Önem sırası: **Kritik** (pilot bu olmadan açılamaz), **Yüksek** (pilot öncesi kapanmalı), **Orta**, **Düşük**.

---

## 1. Özet

Piko, şu haliyle tek bilgisayarda çalışan, kurgusal Berlin verisiyle dolu bir tanıtım sürümü. Kod küçük ve düzenli (backend 426 satır, hiç npm bağımlılığı yok), 46 testin hepsi geçiyor. Ama ürünün adındaki iki şey, **yakınlık** ve **bildirim**, kodda yok: mobil uygulamada konum, bildirim ve arka plan görevi kütüphanesi bulunmuyor, şube mesafesi veritabanında sabit bir sayı.

Verdiğin yedi bulgunun **yedisi de doğrulandı**. (a) bulgusu bir hata değil, sözleşmeye yazılmış bir tasarım kararı; yine de hedef fiyat alarmı için yanlış sonuç veriyor.

Gerçek pilota giden yolda en büyük beş engel:

1. Kullanıcı yok. Alarmlar herkese ortak ve kimliksiz değiştirilebiliyor (K1).
2. Hatalı fiyat uyarısız yayımlanıyor, geri alınamıyor (K2).
3. Ürün ve şube eklenemiyor (K3).
4. Her fiyat 24 saatte kayboluyor, yeniden doğrulama yok (K4).
5. Konum ve bildirim hiç yazılmamış (K5).

---

## 2. Çalıştırılanlar ve çalıştırılamayanlar

Ortam: macOS, Node 24.22.3 (nvm), Python 3.15.2, Xcode 27.2.

| Ne | Sonuç | Kanıt |
|---|---|---|
| `npm test` | 21 testin 21'i geçti (13 backend, 8 admin) | Doğrulandı |
| `python3 -B -m unittest discover -s ai-service/tests` | 15 test geçti | Doğrulandı |
| `python3 -B ai-service/evaluate.py` | 28 örnek, kesinlik 1,0, duyarlılık 1,0, 13 çekimser, yanlış kabul 0 | Doğrulandı |
| `cd mobile && npm ci && npm run verify` | 485 paket kuruldu, 10 test geçti, `tsc --noEmit` temiz | Doğrulandı |
| `PIKO_DB=:memory: npm start` | Sunucu açıldı (4100 API ve panel, 8100 Python) | Doğrulandı |
| API | 11 işlemin hepsi denendi | Doğrulandı |
| Panel (tarayıcı) | 7 menü sayfası, rehber, hata ekranı gezildi; teklif ve alarm formları dolduruldu | Doğrulandı, ayrıntı §9 |
| `Piko-Onizleme.html` | Açıldı, yalnız ilk ekranı görüldü | Kısmen |
| Ağa açma modu (`PIKO_HOST=0.0.0.0`) | Birkaç saniye açıldı, denendi, kapatıldı | Doğrulandı |
| Güvenlik taraması (`semgrep`, red-team kuralları, `ai-service`) | 6 kural, 5 dosya, 0 bulgu | Doğrulandı |
| `npm audit` | mobil 7 (5 orta, 2 yüksek), admin 0, backend bağımlılıksız | Doğrulandı |
| **iOS Simülatörü** | **Çalıştırılamadı.** Xcode kurulu ama simülatör çalışma zamanı yok (`xcrun simctl list runtimes` boş). Kurulum çok GB'lık indirme gerektirdiği için sormadan yapmadım. | — |
| **Android** | **Çalıştırılamadı.** `adb` var, emülatör ve bağlı cihaz yok. | — |

Sonuç: **mobil uygulamanın hiçbir ekranını görmedim.** Mobille ilgili her şey koddan ve Node'da çalıştırdığım `mobile/src/domain.ts` ile `mobile/src/api.ts` üzerinden yazıldı. Bu rapordaki hiçbir mobil ekran yorumu "test edildi" sayılmamalı.

İki yan not:

- Makinedeki varsayılan Node 20.20.2 ile `npm test` 10 testten 2'sinde düşüyor (backend dosyaları `node:sqlite` yükleyemiyor). README "Node 24.3 veya üzeri" diyor (`README.md:9`), kök `package.json` ise `>=22.13.0`. İkisi uyuşmuyor.
- Brifte geçen `docs/Market-Indirim-MVP-Plani.pdf` depoda **yok**. Onun yerine `docs/Dunyada-Market-Indirim-Uygulamalari.pdf` (12 sayfa, 44 kaynak) var; okudum. Aynı metnin farklı boyutlu bir kopyası depo kökünde de duruyor.

---

## 3. Kritik bulgular

### K1 — Kullanıcı yok; alarmlar ortak ve kimliksiz (senin bulgun d) · Doğrulandı

**Yer:** `backend/app.mjs:114-122` (alarm uçlarında yetki yok), `backend/schema.sql:46-52` (`alerts.productId UNIQUE`, `userId` yok), `backend/repository.mjs:106-114` (`ON CONFLICT(productId)`).

**Nasıl tekrarlandı:** Çalışan sunucuda kimlik göndermeden:

- Aynı `productId` için ikinci `POST /api/alerts` ilkinin üstüne yazdı (aynı `id` döndü).
- `GET /api/alerts` bütün alarmları verdi.
- `DELETE /api/alerts/a1` örnek alarmı sildi (204).
- Ağa açık modda aynı üç işlem bilgisayarın yerel ağ adresinden de kimliksiz çalıştı.

**Etki:** Herkes herkesin alarmını görür, değiştirir, siler. Sistemde ürün başına tek alarm olabilir; ikinci kullanıcı birincinin hedefini ezer. Kime bildirim gideceği bilinemez. Kişiye ait veri ayrılamadığı için silme ve dışa aktarma talebi de karşılanamaz.

**Öneri:** Pilot için kayıt gerektirmeyen cihaz kimliği (cihaz kaydı, erişim ve yenileme belirteci). `alerts.userId`, `UNIQUE(userId, productId, type)`. Bütün alarm uçları sahiplik denetimiyle. Kontroller: AZ-01, AZ-04, SES-05, API-02. Hazır kod: H-01 (kayıtsız cihaz girişi), H-02 (yenileme belirteci rotasyonu); bkz. §11.

**Süre:** 3–5 gün.

### K2 — Hatalı fiyat uyarısız yayımlanıyor, geri çekince eski fiyat dönmüyor (bulgun b) · Doğrulandı

**Yer:** `backend/validation.mjs:50-64` (tek denetim `priceCents <= regularCents`), `backend/repository.mjs:143` (`rejected` son durum), `backend/repository.mjs:158-161` (yenisi yayımlanınca eskisi `rejected` olur), `admin/src/index.jsx:771` (panelde de tek denetim), `admin/src/index.jsx:844-894` (inceleme penceresi).

**Nasıl tekrarlandı:** Hem API'den hem panelden, Linden Markt / Filtre kahve 250 g için:

1. Normal fiyat 999,99, teklif 0,01 girdim. Uyarı çıkmadı, kayıt onay kuyruğuna düştü.
2. İnceleme penceresi "999,99 € / 0,01 €" gösterdi. Yayındaki 4,80 €'yu ve onun yerine geçeceğini göstermedi. Gerekçe yazıp yayımladım.
3. Katalogda fiyat 0,01 € oldu. Eski 4,80 € kaydı "Kapalı"ya döndü.
4. 0,01 €'yu yayından kaldırdım. Katalogda bu şube ve ürün için **hiç teklif kalmadı**.
5. Eski kaydı açtım: pencerede hiçbir işlem düğmesi yok. API'den yeniden yayımlamak 409 verdi.

Yan etkileri de ekranda gördüm: Linden Markt sepeti "8,94 €"dan "2/3 ürün"e düştü, en uygun sepet Nordkorb'a (9,07 €) geçti, Filtre kahve alarmı "Uygun fiyat bekleniyor"a döndü.

**Ek gözlemler (Doğrulandı):**

- Yeni teklif formundaki 6,40 / 4,50 varsayılanı yalnız ilk ürüne ait. Başka ürün seçince iki alan boşalıyor; ürünün bilinen normal fiyatı gösterilmiyor.
- Kaydı giren kişi kendi kaydını yayımlayabiliyor; ikinci göz yok.
- İşlem geçmişinde "Yayımlandı · Filtre kahve / Linden Markt" yazıyor. Fiyat ve işlemi yapan kişi yok, yani 0,01 €'nun yayımlandığı kayıttan anlaşılmıyor.

**Etki:** Tek tuş hatası (virgül kayması) bütün kullanıcılara "1 sente kahve" bildirimi olarak gider. Düzeltmenin tek yolu fiyatı baştan girip yeniden onaylamak; o arada ürün o şubede görünmez.

**Öneri:**

- Şube ve ürün için son yayımlanan fiyatı referans al. Sapma eşiği: örneğin %50'den büyük indirimde uyarı, %80'den büyükte ikinci kişinin onayı.
- Yerine geçen kaydı `rejected` yerine ayrı bir `superseded` durumuna al. Yayından kaldırınca, hâlâ geçerliyse önceki kayıt geri gelsin.
- İnceleme penceresi "şu an yayında → yeni" karşılaştırmasını göstersin.
- Fiyat geçmişi tablosu (K4 ve Y1 de buna dayanır).
- Kontroller: BUS-01 (görevler ayrılığı), INP-01, LOG-01.

**Süre:** 3–4 gün.

### K3 — Ürün ve şube eklenemiyor (bulgun c) · Doğrulandı

**Yer:** `backend/app.mjs:123-133` (yönetim uçları yalnız `state`, `offers`, `review`, `match`, `rank`, `draft`), `admin/src/index.jsx:50` ve devamı (menüde ürün sayfası yok), `backend/repository.mjs:38-66` (veri yalnız ilk açılışta `fixtures/seed.json`'dan yüklenir), `ai-service/engine.py:50-54` (AI servisi kataloğu ayrıca `seed.json`'dan okur).

**Nasıl tekrarlandı:** `/api/admin/products`, `/api/admin/stores`, `/api/products`, `/api/stores` ve `/api/admin/offers/o2` üzerinde POST, PUT, PATCH, DELETE: hepsi 404. Paneldeki Şubeler sayfasında dört kart ve yalnız "Teklifler" bağlantısı var; sayfa kendisi de "Kurgusal şubeler" diyor.

**Etki:** Gerçek bir market ya da ürün eklemenin tek yolu `seed.json`'ı elle düzenleyip veritabanını silmek. Üstelik veritabanına bir yolla ürün eklense bile AI servisi onu tanımıyor ("Ürün veya şube katalogda yok.", bkz. Y2).

**Öneri:** Zincir, şube ve ürün için API ve panel sayfaları; önizlemeli CSV/Excel içe aktarma; AI servisi kataloğu veritabanından alsın. Hazır kod: H-11 (önizlemeli içe aktarma; ikinci örnekte satır bazlı hata ve TL ayrıştırma).

**Süre:** 5–7 gün (uçlar ve sayfalar 3, içe aktarma 2–3, AI kataloğu 1).

### K4 — Teklifler 24 saatte kayboluyor, yeniden doğrulama yok (bulgun g) · Doğrulandı

**Yer:** `backend/repository.mjs:10` (`maxAgeMs`), `backend/repository.mjs:94-97` (katalog sorgusu), `mobile/src/domain.ts:86`, `ai-service/engine.py:89`.

**Nasıl tekrarlandı:** Sunucuyu sahte saatle çalıştırdım. İlk yüklemeden sonra görünen teklif sayısı:

| Geçen süre | 0 sa | 5 sa | 6 sa | 12 sa | 18 sa | 23,99 sa | 24 sa |
|---|---|---|---|---|---|---|---|
| Görünen teklif | 39 | 38 | 37 | 30 | 14 | 0 | 0 |

- Yönetim görünümünde aynı anda 39 kayıt hâlâ "yayında" duruyor.
- Dosya veritabanını 25 saat sonra yeniden açınca katalog boş geldi; örnek veri yeniden yüklenmedi.
- Bitişi 72 saat sonra olan yeni bir teklif de 24. saatte kayboldu.

**Etki:** Bir haftalık kampanya için her fiyat her gün yeniden girilip yeniden onaylanmalı. Kurulumdan bir gün sonra uygulama boş açılır. "Hâlâ geçerli" demenin bir yolu yok.

**Öneri:** Gözlem zamanını (`observedAt`) kayıt zamanından ayır. Tek tek ve toplu "yeniden doğrula" işlemi, yeni kayıt açmadan gözlem zamanını yenilesin. Tazelik süresi kaynağa göre değişsin (raf etiketi kısa, zincir kampanyası bitiş tarihine kadar). Eskiyen fiyatı gizlemek yerine "son doğrulama" bilgisiyle göster; yalnız üst sınırı aşanı gizle.

**Süre:** 2–3 gün.

### K5 — Konum, yaklaşma uyarısı ve bildirim yok; mesafe sabit (bulgun e) · Doğrulandı

**Yer:** `backend/schema.sql:10-13` (`distanceM` ve `walkMin` sabit sütun; `lat` ve `lng` sütunları var ve `SELECT *` ile katalogda dönüyor, `backend/repository.mjs:91`, ama hiçbir hesapta kullanılmıyor), `mobile/src/domain.ts:18-19` (alanlar tipte tanımlı, kullanılmıyor), `backend/app.mjs:113` (sorgu parametreleri okunmaz), `mobile/package.json` (`expo-location`, `expo-notifications`, `expo-task-manager` yok), `mobile/app.json:13-16` (Android konum izinleri bilerek engelli), `mobile/App.tsx:241` ("Berlin · Mitte" sabit metin).

**Nasıl tekrarlandı:** `/api/catalog?lat=41.0082&lng=28.9784` isteği, parametresiz istekle birebir aynı mesafeleri döndürdü (350, 740, 1150, 2380 m).

**Etki:** Uygulama kullanıcının nerede olduğunu bilmiyor ve kimseye bildirim gönderemiyor. Paneldeki ve mobildeki "bildirim" yalnız bir metin önizlemesi; ekranlar bunu dürüstçe yazıyor ("Gerçek cihaza gönderim yapılmaz").

**Öneri:**

- Şubelerin enlem ve boylamı tabloda zaten var. Mesafeyi bunlardan cihazda hesapla; sabit `distanceM` ve `walkMin` sütunlarını kaldır; kesin konumu sunucuya gönderme.
- Fiyat alarmı bildirimi konum gerektirmez: teklif yayımlanınca sunucu uygun kullanıcıya gönderir. Önce bu yapılır.
- Yaklaşma uyarısı ayrı ve riskli bir iştir; platform sınırları §7'de. Kapsamı senin kararın (KARARLAR K-05).
- Hazır kod: H-05 (FCM, cihaz belirteci, hatalı belirteç temizliği), H-06 (sessiz saat), H-07 (cihazda mesafe). Sahibin hiçbir projesinde hazır geofence kodu bulunmadı; yeni yazılacak.

**Süre:** konum ve mesafe 2–3 gün, bildirim altyapısı 4–6 gün, yaklaşma uyarısı 5–8 gün ve mağaza onayı riski.

---

## 4. Yüksek önemli bulgular

### Y1 — Hedefin altındaki fiyat, "indirimli" değilse alarm vermiyor (bulgun a) · Doğrulandı

**Yer:** `mobile/src/domain.ts:137`, `admin/src/domain.mjs:42`, `ai-service/engine.py:78`. Kural sözleşmede yazılı: `contract.md:40` ("Alarm için ayrıca … `priceCents < regularCents` aranır"). `docs/Canliya-Gecis.md:86` bunu canlıya geçerken karara bağlanacak konu olarak anıyor.

**Nasıl tekrarlandı:** Aynı girdiyi üç uygulamaya verdim.

| Fiyat | Normal fiyat | Hedef | Mobil | Panel | Python |
|---|---|---|---|---|---|
| 4,50 | 4,50 | 5,00 | alarm yok | alarm yok | alarm yok |
| 4,50 | 4,51 | 5,00 | alarm | alarm | alarm |

Bu davranışı testler bilerek koruyor: `mobile/tests/domain.test.mjs:84` ("Hedefin altındaki normal fiyat sepete girer, indirim alarmı vermez"), `admin/test/domain.test.mjs:68`, `ai-service/evaluate.py:59`. Şartı geçici bir kopyada kaldırdığımda üç test takımı da düştü.

**Değerlendirme:** Bulgu doğru. Kodun kazası değil, yazılı karar. Ama kullanıcı "5 €'nun altına inince haber ver" dediğinde, ürünü sürekli 4,50 €'ya satan şube için hiç bildirim almaz. Öte yandan `regularCents` operatörün elle yazdığı bir alan olduğundan bir sent eklemek sonucu tersine çevirir; yani şart bir koruma da sağlamıyor.

**Öneri:** İki ayrı kural türü. `target`: fiyat hedefin altındaysa çalar, indirim aranmaz. `discount`: fiyat, bizim kayıtlarımızdaki son 10 günün en düşük fiyatının altındaysa çalar (10 gün için bkz. §8). Operatörün yazdığı "normal fiyat" alarm kararına girmesin. Karar senin: KARARLAR K-04.

**Süre:** 1–2 gün (fiyat geçmişi K2'den gelir).

### Y2 — Uygunluk kuralı üç yerde ayrı yazılmış ve aynı girdide ayrışıyor (bulgun f) · Doğrulandı

**Yer:** `mobile/src/domain.ts:83-139`, `admin/src/domain.mjs:36-49`, `ai-service/engine.py:56-91`.

**Nasıl tekrarlandı:** 21 girdiyi üç uygulamaya verdim. 13'ünde sonuç aynı (olağan durum, hedefe eşit ve bir sent üstü, yarıçap sınırı, tam 24 saatlik kayıt, bitiş anı, stok belirsiz, üyelik, kapalı alarm). 8'inde ayrıştı:

| # | Girdi | Mobil ve panel | Python | Bugün gerçekleşebilir mi? |
|---|---|---|---|---|
| 1 | Kaynak metninde bölünmez boşluk (`Raf\u00a0etiketi`) | uygun | uygun değil | **Evet**, backend kabul ediyor |
| 2 | Kaynak metninde sıfır genişlikli boşluk | uygun | uygun değil | Evet |
| 3 | Kaynak metninde U+0085 | uygun | uygun değil | Evet |
| 4 | Şubenin mesafesi veritabanında 2000 m yapıldı | uygun değil | **uygun** | Veritabanı değişirse |
| 5 | Veritabanına yeni ürün (`p13`) eklendi | uygun | "katalogda yok" | Veritabanı değişirse |
| 6 | Teklifte `startsAt` gelecekte | uygun | uygun değil | Hayır, backend bu alanı saklamıyor |
| 7 | Teklifte `currency: 'TRY'` | uygun | uygun değil | Hayır |
| 8 | Zaman damgası `+01:00` ekiyle | uygun | uygun değil | Hayır, backend UTC'ye çeviriyor |

1 numarayı canlı sunucuda uçtan uca gösterdim: bölünmez boşluklu kaynakla girilip yayımlanan teklif için mobil kural "alarm: Linden Markt 9,00 €" dedi; aynı teklif için Python `/draft` "Kaynağı belirtilmiş, yayımlanmış teklif gerekli" diyerek reddetti, `/rank` onu eledi.

4 ve 5'in nedeni: Python servisi şube ve ürünleri açılışta `seed.json`'dan okuyor (`ai-service/engine.py:50-54`), veritabanına bakmıyor.

Bildirim metni de iki yerde ayrı üretiliyor ve farklı çıkıyor. Panel: "Filtre kahve · 4,80 €" / "Linden Markt · 350 m". Python: "Kora Filtre kahve · 250 g" / "4,80 € · Linden Markt · 350 m".

Sıralama puanları ve sepet toplamları ise üç yerde aynı çıktı (Linden Markt 8,94 €, Nordkorb 9,07 €); panelde adet olmaması belgelenmiş bir fark.

**Etki:** Kullanıcı telefonda alarmı görür, sunucu bildirimi göndermez; ya da tersi. Kural her değiştiğinde üç yerde ayrı düzeltilmesi gerekir.

**Öneri:** Kararı yalnız sunucu versin; her teklif için `eligible` ve `reasonCode` dönsün. Mobil ve panel yalnız göstersin. Mobilin doğrudan API kullanması yönündeki isteğinle örtüşür. Geçiş boyunca üç uygulamayı aynı örnek dosyasıyla sınayan bir test dursun.

**Süre:** 3–4 gün (ortak örnek dosyası 1 gün, birleştirme 2–3 gün).

### Y3 — Yönetimde kişi, rol ve çok etkenli giriş yok; işlemi yapan kaydedilmiyor · Doğrulandı

**Yer:** `backend/app.mjs:46-62` (koruma: yerel adres denetimi ve isteğe bağlı tek anahtar), `backend/schema.sql:54-60` ve `backend/repository.mjs:33-36` (denetim kaydında kişi alanı yok).

**Nasıl tekrarlandı:**

- Varsayılan kurulumda anahtar yok; panel kimlik sormadan açılıyor.
- Denetim kaydının alanları yalnız `action, at, id, offerId, reason`. Panelde alarm kurdum ve durdurdum; ikisi de işlem geçmişine düşmedi.
- 200 hatalı anahtar denemesi 200 kez 401 döndü; kilitlenme ya da yavaşlatma yok.
- Ağa açık modda doğru anahtarla bile yönetim uçları 403 veriyor. Yani başka bir cihazdan veri girecek saha operatörü bu sürümle çalışamaz.

**Etki:** Kim hangi fiyatı yayımladı bilinemez. Operatör eklenemez, yetkisi sınırlanamaz.

**Öneri:** Yönetici hesapları (parola ve zorunlu TOTP), oturum, roller (sahip, veri giren, onaylayan, izleyici), denetim kaydında kişi ve önce/sonra değerleri. Kontroller: AUT-01, AUT-02, SES-01, AZ-05, LOG-01. Hazır kod: H-03 (parola, oturum, TOTP), H-04 (yetki ve kişili denetim kaydı).

**Süre:** 5–8 gün.

### Y4 — Hız sınırı ve kota yok · Doğrulandı

**Nasıl tekrarlandı:** Art arda 300 `POST /api/alerts` → 300 kez 200. Art arda 100 `POST /api/admin/offers` → 100 kez 201 (onay kuyruğu 106 kayıt oldu). 200 hatalı anahtar → 200 kez 401.

**Etki:** İnternete açıldığı gün veritabanı doldurulabilir, anahtar denenebilir. Kontroller: RES-01, AUT-02.

**Öneri:** Adres, cihaz ve hesap başına sınır; aşımda 429 ve `Retry-After`. Tek sunuculu pilot için bellek içi sayaç yeter. Hazır kod: H-09 (Valkey ister).

**Süre:** 1–2 gün.

### Y5 — Sunucunun önüne vekil konursa yönetim ya tümüyle açılıyor ya da uygulama çalışmıyor · Doğrulandı

**Yer:** `backend/app.mjs:46-52` (`localOnly` bağlantının adresine ve `Host` başlığına bakar), `backend/app.mjs:109-111` (`Origin`, `'http://' + host` ile karşılaştırılır), `backend/server.mjs:10-15`.

**Nasıl tekrarlandı:** Sunucuyu anahtarsız açıp önüne küçük bir vekil koydum ve yerel ağ adresinden istek attım.

| Vekil ayarı | İstek | Sonuç |
|---|---|---|
| `Host` başlığını hedef adresle değiştirir (nginx `proxy_pass` varsayılanı böyledir) | `GET /api/admin/state` | **200**, bütün yönetim verisi |
| aynı | `GET /` (panel) | **200** |
| aynı | teklif inceleme `POST` | isteği işledi (409, kayıt zaten yayındaydı) |
| Özgün `Host` başlığını aktarır | `GET /api/admin/state` | 403 |
| aynı, tarayıcıdan `Origin: https://…` ile | `POST /api/alerts` | 403 |

**Etki:** İlk durumda yönetim paneli internete kimliksiz açılır. İkinci durumda HTTPS arkasındaki tarayıcının hiçbir yazma isteği geçmez. İkisi de yanlış; güvenli bir dağıtım yolu bugün yok. Ayrıca TLS desteği yok. Kontroller: NET-01, NET-03, OPS-01.

**Öneri:** Yönetimi adres denetimiyle değil kimlikle koru (Y3). Açık bir `PUBLIC_ORIGIN` ve güvenilen vekil ayarı. Üretim profilinde geliştirme kolaylıkları varsa sunucu başlamasın.

**Süre:** 2–3 gün (dağıtım işiyle birlikte).

### Y6 — 46 test güvenlik sınırını ve hiçbir ekranı kapsamıyor · Doğrulandı

**Yöntem:** Deponun geçici bir kopyasında 27 güvenlik ve kural satırını tek tek bozdum, her seferinde ilgili test takımını çalıştırdım. Testler 19'unu yakaladı, **8'ini yakalamadı**:

| Bozulan davranış | Dosya | Testler yakaladı mı? |
|---|---|---|
| `localOnly` tümüyle kapatıldı | `backend/app.mjs:46` | **Hayır** |
| `localOnly` içindeki `Host` denetimi kaldırıldı | `backend/app.mjs:49` | **Hayır** |
| İçerik güvenlik politikası başlığı kaldırıldı | `backend/app.mjs:145` | **Hayır** |
| `X-Frame-Options` kaldırıldı | `backend/app.mjs:142` | **Hayır** |
| Denetim karakteri reddi kaldırıldı | `backend/validation.mjs:14` | **Hayır** |
| Ağa açık modda anahtar zorunluluğu kaldırıldı | `backend/server.mjs:13` | **Hayır** (`server.mjs`'i hiçbir test yüklemiyor) |
| Alarm yarıçapı üst sınırı kaldırıldı | `backend/validation.mjs:45` | **Hayır** |
| Python'da yazdırılabilir kaynak şartı kaldırıldı | `ai-service/engine.py:67` | **Hayır** |

Yakalananlar arasında `Origin` denetimi, anahtar karşılaştırması, 1 MiB sınırı, içerik türü, teklif fiyatı ≤ normal fiyat, 24 saat kuralı, reddedilen teklifin son durum olması ve üç uygulamadaki (a) şartı var.

**Testlerin kapsamadıkları:**

- Hiçbir ekran. Panelin 1.537 satırlık `index.jsx`'i ve mobilin 769 satırlık `App.tsx`'i için bileşen ya da uçtan uca test yok.
- Üç kural uygulamasının birbiriyle tutarlılığı (Y2).
- Fiyat akıl denetimi, hız sınırı (zaten yoklar), göç ve sürüm yükseltme.
- `evaluate.py` her durumda 0 ile çıkıyor (`ai-service/evaluate.py:80-81` yalnız yazdırır). Ölçüm kötüleşse de otomatik kapı düşmez.

**"Yalnız kendi yazdığı davranışı mı doğruluyor?"** Büyük ölçüde evet. Testler bugünkü davranışı sabitliyor: (a) şartını üç yerde, 24 saatte boşalmayı, reddedilenin geri alınamamasını. Bunlar ürün açısından sorun ama test açısından "doğru". `evaluate.py`'nin 28 örneği de aynı yazarın aynı örnek veri üzerinde yazdığı örnekler; ayrı tutulmuş, gerçek hayattan bir sınama kümesi yok.

**Eş zamanlı onay sorunsuz (Doğrulandı):** Aynı şube ve ürün için iki bekleyen teklife dört paralel inceleme isteği attım. Sonuç 200, 200, 409, 409; tam bir kayıt yayında kaldı.

**Öneri:** Yukarıdaki 8 boşluk için test; üç uygulamayı aynı dosyayla sınayan ortak örnekler; panel için uçtan uca testler; `evaluate.py` uyumsuzlukta sıfırdan farklı çıksın.

**Süre:** 3–4 gün.

---

## 5. Orta önemli bulgular

### O1 — Veri modeli pilot için eksik · Koddan (aksi yazılmadıkça)

| Konu | Durum | Yer |
|---|---|---|
| Para birimi | Sütun yok. `€` panelde, mobilde ve Python'da sabit. Sıralama puanındaki tasarruf tavanı 3 € olarak gömülü. | `backend/schema.sql:28-40`, `admin/src/index.jsx:243`, `ai-service/engine.py:78` |
| Saat dilimi | Zamanlar UTC saklanıyor (iyi). Gösterim `Europe/Berlin` olarak sabit. | `mobile/App.tsx:49` |
| Zincir | Zincir kavramı yok; üyelik şube bazında tutuluyor. Türkiye'de kartlar zincir bazında. | `backend/schema.sql:5-12` |
| Teklif başlangıcı | `startsAt` yok. Önceden duyurulan haftalık kampanya girilemiyor. Python bu alanı tanıyor ama backend saklamıyor. | `backend/schema.sql:28-40`, `ai-service/engine.py:83` |
| Gözlem zamanı | `observedAt` yok; `updatedAt` kayıt anı (K4). | `backend/repository.mjs:121-134` |
| İşlemi yapan | Teklifte ve denetim kaydında kişi yok (Y3). | `backend/schema.sql:54-60` |
| Barkod | `UNIQUE` değil; aynı barkodla iki ürün açılabilir. | `backend/schema.sql:23` |
| Alarm | Son bildirim zamanı yok; ileride aynı teklif için tekrar bildirimi önleyemez. | `backend/schema.sql:46-52` |
| Geri alınabilir geçiş | Yalnız `user_version` 0→1. Başka sürümde sunucu hata verip duruyor. Geri alma betiği yok. | `backend/repository.mjs:38-66` |
| Eş zamanlı onay | Sorun yok (Y6'da denendi). | `backend/schema.sql:42-43` |

**Öneri:** Hepsi tek bir "şema v2" göçünde toplanır; ileri ve geri betiğiyle. Hazır örnek: H-10 (97 göç, hepsi ileri ve geri), H-12 (fiyat gözlemi tablosu: geçerlilik aralığı, kaynak, gözleyen, yerine geçme; para birimi sütunu onda da yok).

**Süre:** 3–5 gün.

### O2 — Bağlantı kopunca panel "Yönetim oturumu" ekranına düşüyor · Doğrulandı

**Yer:** `admin/src/index.jsx:169-195`.

**Nasıl tekrarlandı:** Sunucuyu durdurup paneldeki "Yenile"ye bastım. Bütün arayüz kayboldu; yerine "Yönetim oturumu — Failed to fetch — Yönetim anahtarı" formu geldi.

**Etki:** Sorun ağda, ekran anahtar istiyor. Operatör yarım formunu kaybeder ve gereği yokken gizli anahtar yazmaya yönlenir. Hata metni İngilizce ve ham.

**Öneri:** 401 ile bağlantı hatasını ayır; içerik kalsın, üstte "bağlantı yok, yeniden dene" şeridi çıksın.

**Süre:** yarım gün.

### O3 — Panelde yönetim paneli kuralının istediği parçalar eksik · Doğrulandı

- Adres hiç değişmiyor (hep `/`). Sayfayı yenileyince Genel bakışa dönülüyor; bir kaydın bağlantısı paylaşılamıyor.
- Teklifler sayfası 47 kaydı tek listede gösteriyor. Sayfalama, sıralama, dışa aktarma yok. Her işlemden sonra bütün veri (`/api/admin/state`) yeniden çekiliyor.
- Alarm panelden silinemiyor. API'de `DELETE` var ama panelin istemcisi yalnız GET ve POST yapıyor.
- İşlem geçmişinde süzgeç, kişi ve fiyat yok.
- Arka servis ekranı yok. Python servisinin ayakta olup olmadığı panelden görülmüyor.
- Yalnız Türkçe. Koyu tema yok.
- "Geçerlilik sonu" paneldeki eski saatten hesaplanıyor (`admin/src/index.jsx:782`). 12 saat seçtiğim kayıt 13:09'da oluştu, bitişi 01:08 göründü.
- Dar ekranda (375 px) teklif tablosu yatay kayıyor; "Durum" sütunu ilk bakışta görünmüyor. Sayfa taşması yok.

**API ve panel envanteri:** API'de 11 işlem var. Panel 7'sini kullanıyor. Kalan 4'ün üçü bilerek panel dışı (`/health`, `GET /api/catalog`, `GET /api/alerts`; bunlar mobil içindir), biri eksik (`DELETE /api/alerts/{id}`).

**Süre:** 4–6 gün.

### O4 — Mobilde çevrimdışı, hata, izin ve erişilebilirlik durumları · Koddan (cihazda görülmedi)

- API modunda katalog cihazda saklanmıyor. Ağ yokken soğuk açılış hata ekranına düşer (`mobile/App.tsx:133-148`). `AsyncStorage` yalnız tercih ve liste için kullanılıyor (`mobile/App.tsx:103`, `122`).
- API istemcisi iyi yazılmış: 8 saniye zaman aşımı, anlaşılır Türkçe hata metinleri (`mobile/src/api.ts:7-27`).
- İzin akışı hiç yok, çünkü konum ve bildirim yok (K5).
- 13 `Pressable`'ın 8'inde `accessibilityLabel` yok (`mobile/App.tsx` satır 256, 287, 330, 359, 431, 513, 542, 579). Bir kısmının içinde metin var; ekran okuyucu metni okur ama düğme olduğunu söylemeyebilir. VoiceOver ve TalkBack ile denenmedi.
- "Berlin · Mitte" iki yerde sabit metin (`mobile/App.tsx:241`, `620`).
- "Saat" ayrı bir uygulama değil; mobilin ve panelin içinde çizilmiş bir önizleme.
- Küçük ekran davranışı görülmedi.

**Süre:** 3–4 gün (konum ve bildirim hariç).

### O5 — Kişisel veri hazırlığı yok · Koddan

Aydınlatma metni, izin kaydı, veri silme ve dışa aktarma yok. Bugün konum toplanmıyor ve kişi tanımlanmıyor; bu yüzden risk düşük. Kullanıcı ve bildirim eklendiği anda zorunlu olur (§8).

**Süre:** 1,5 gün (uçlar) ve hukuk metinleri.

---

## 6. Düşük önemli bulgular ve temiz çıkanlar

**Düşük:**

- **Bağımlılıklar (Doğrulandı):** Mobildeki 7 uyarının hepsi dolaylı. `react-native-svg → css-select → css-what, domutils` ve `expo → @expo/fingerprint → minimatch`. `npm`'in önerdiği "düzeltme" büyük sürüm düşürmek (expo 52, react-native-svg 10); uygulanabilir değil. Uygulama yalnız kendi sabit çizimlerini işlediği için riskin düşük olduğunu düşünüyorum (Tahmin); üst paketlerin güncellemesi izlenmeli.
- **Renk karşıtlığı (Doğrulandı, hesapla):** Paneldeki soluk metin (`#677871`) açık zeminlerde 4,36:1 ve 4,19:1; küçük yazı için 4,5:1 eşiğinin biraz altında. Mobildeki soluk metin eşiğin üstünde (5,51 ve 4,60).
- **Depo düzeni:** Aynı PDF iki yerde. Node sürümü README ile `package.json` arasında tutarsız.
- **Adlandırma:** "AI stüdyosu" bir dil modeli kullanmıyor; metin benzerliği ve kural motoru. Sayfa alt başlığı bunu doğru yazıyor.

**Denedim, sorun çıkmadı:**

- Güvenlik başlıkları gönderiliyor (içerik güvenlik politikası, `nosniff`, `X-Frame-Options: DENY`, `no-store`, `Referrer-Policy`). Doğrulandı.
- Yabancı `Origin` ile yazma isteği 403. Yabancı `Host` ile yönetim ve panel 403. Doğrulandı.
- Anahtar karşılaştırması sabit zamanlı (`backend/app.mjs:59`). Koddan.
- SQL sorgularının hepsi parametreli; kullanıcı girdisi sorgu metnine eklenmiyor. Koddan (arama ile).
- Panelde ve mobilde `dangerouslySetInnerHTML`, `eval` yok. Koddan (arama ile).
- İzlenen dosyalarda gizli anahtar yok; `.env` yok sayılıyor. Doğrulandı (arama ile).
- Python servisi yalnız `127.0.0.1`'e bağlanıyor, 512 KiB sınırı var. Koddan.
- Eş zamanlı onay tutarlı. Doğrulandı.

---

## 7. Konum ve bildirim: platform sınırları · Kaynak

Resmî sayfalar 27 Aralık 2026'da okundu. Apple Geliştirici Forumları ve Apple'ın arşivlenmiş "Background Execution" kılavuzu açılamadı; onlardan bilgi kullanılmadı.

| Konu | Sonuç | Kaynak |
|---|---|---|
| iOS: en fazla 20 bölge | **Doğru.** Yeni `CLMonitor` ile sınır, türü ne olursa olsun toplam 20 koşul. | [startMonitoring(for:)](https://developer.apple.com/documentation/corelocation/cllocationmanager/startmonitoring(for:)), [Monitoring the user's proximity to geographic regions](https://developer.apple.com/documentation/corelocation/monitoring-the-user-s-proximity-to-geographic-regions) |
| iOS: eski bölge izleme arayüzü | Belge verisinde `startMonitoring(for:)` ve `CLCircularRegion` iOS 27.3'te kullanımdan kalkmış görünüyor; yerine `CLMonitor`. **Yeniden teyit edilmeli.** | [CLCircularRegion](https://developer.apple.com/documentation/corelocation/clcircularregion) |
| iOS: kapalı uygulamanın uyanması | "Her Zaman" izniyle sistem bölge olayında uygulamayı açar. "Kullanırken" izniyle açmaz. Kullanıcının elle kapattığı uygulama için güncel belgede açıklama bulunamadı; cihazda denenmeli. | [Requesting authorization to use location services](https://developer.apple.com/documentation/corelocation/requesting-authorization-to-use-location-services) |
| iOS: gecikme | Güncel belge "ortalama 3–5 dakika içinde" diyor. Asgari yarıçap yazmıyor. "20 saniye, 200 m" kuralı yalnız 2016 tarihli arşiv kılavuzunda. | aynı sayfalar |
| iOS: konuma bağlı yerel bildirim | `UNLocationNotificationTrigger` yalnız "Kullanırken" izni ister. Expo'nun bildirim kütüphanesi bu tetikleyiciyi zamanlamayı sunmuyor; yerel kod gerekir. | [UNLocationNotificationTrigger](https://developer.apple.com/documentation/usernotifications/unlocationnotificationtrigger), [Expo Notifications](https://docs.expo.dev/versions/latest/sdk/notifications/) |
| Android: en fazla 100 bölge | **Doğru.** Uygulama ve cihaz kullanıcısı başına 100. | [Create and monitor geofences](https://developer.android.com/develop/sensors-and-location/location/geofencing) |
| Android: gecikme | Genelde 2 dakikanın altı; arka planda ortalama 2–3 dakika; uzun süre hareketsizse 6 dakikaya kadar. Wi-Fi ve veri kapalıysa uyarı hiç gelmeyebilir. | aynı sayfa, [Background Location Limits](https://developer.android.com/about/versions/oreo/background-location-limits) |
| Android: bölgelerin silinmesi | Yeniden başlatma, uygulama verisinin silinmesi, uygulama güncellemesi ve zorla durdurmada bölgeler düşer; yeniden kaydedilmeli. | [GeofencingClient](https://developers.google.com/android/reference/com/google/android/gms/location/GeofencingClient) |
| Android: yarıçap | En az 100–150 m önerilir. | geofencing sayfası |
| Google Play: arka plan konum izni | Yalnız çekirdek işlev için, beyan formu ve videoyla onaylanır. Google, "yakındaki teklifleri bildirmek"i **zayıf gerekçe örneği** olarak veriyor. | [Understanding location in the background permissions](https://support.google.com/googleplay/android-developer/answer/9799150) |
| Google Play: yaklaşan kural | 27 Ocak 2027'den itibaren, API 37'yi hedefleyen uygulamalarda hassas konum için beyan ve seyrek kullanımda konum düğmesi. **Yeniden teyit edilmeli.** | [Minimum Scope: Foreground Location Access](https://support.google.com/googleplay/android-developer/answer/17033915) |
| Expo: kapatılan Android uygulaması | Expo belgesi, kapatılan uygulamanın konum ya da bölge olayında kendiliğinden yeniden başlamadığını yazıyor. Aynı sayfada bununla çelişen bir cümle de var; cihazda denenmeli. iOS'ta sistem uygulamayı yeniden başlatır. | [Expo Location](https://docs.expo.dev/versions/latest/sdk/location/) |
| Expo Go | Arka plan konumu, arka plan görevi ve uzaktan bildirim Expo Go'da çalışmaz; geliştirme derlemesi gerekir. | aynı sayfa, [TaskManager](https://docs.expo.dev/versions/latest/sdk/task-manager/) |

**Plana etkisi (Öneri):** Yaklaşma uyarısı en riskli parça. Android'de hem mağaza onayı hem kapatılan uygulama sorunu var. Önce konum gerektirmeyen fiyat alarmı bildirimi, sonra iOS'ta yaklaşma uyarısı, en son Android mantıklı sıra. Bölge sayısı 20 ile sınırlı olduğundan cihaz yalnız "kullanıcının alarmına uyan teklifi olan en yakın şubeleri" izlemeli.

---

## 8. Türkiye koşulları ve fiyat kaynağı · Kaynak

Okuma tarihi 27 Aralık 2026. Hukuki yorum değildir; bir avukatla teyit edilmeli.

**TÜBİTAK Market Fiyatı**

- İşleten TÜBİTAK BİLGEM. 7 zincir: ŞOK, Tarım Kredi, CarrefourSA, A101, Migros, BİM, Hakmar. 200'den çok şubesi olan zincirler veriyi zorunlu olarak gönderiyor ([SSS](https://marketfiyati.org.tr/sikca-sorulan-sorular), [Resmî Gazete 7.12.2022-32036](https://www.resmigazete.gov.tr/eskiler/2022/12/20221207-1.htm)).
- **Kullanım koşulları yazılı izni şart koşuyor.** İçeriğin kopyalanması, işlenmesi ve herhangi bir amaçla kullanılması BİLGEM'in yazılı izni olmadan yasak ([Kullanım Koşulları](https://marketfiyati.org.tr/kullanim-kosullari)). Senin "yazılı izin gerekiyor gibi" tespitin doğru.
- Resmî bir API, veri indirme sayfası ya da yayımlanmış başvuru süreci **bulunamadı**. `robots.txt`'in izin vermesi lisans değildir.
- TÜBİTAK'ın kendi haberine göre temizlenmiş veri CimriMarkette ve MarketTamam uygulamalarıyla paylaşılıyor; koşulları yayımlanmamış ([TÜBİTAK haberi](https://tubitak.gov.tr/tr/haber/zincir-market-fiyatlarina-aninda-erisimin-onu-acildi)).
- Başvuru için iletişim sayfasındaki adresler: [Bize ulaşın](https://marketfiyati.org.tr/bize-ulasin).
- Uygulamanın kendisi şube bazında karşılaştırma, sepet, favori fiyat takibi ve liste paylaşımı sunuyor. Yaklaşma uyarısından söz edilmiyor.

**"İndirim" demek için kural: 30 değil 10 gün**

Brifte 30 gün geçiyordu. Fiyat Etiketi Yönetmeliği 11. madde 11 Ekim 2025'te değişti: indirimden önceki fiyat, indirimin başladığı tarihten önceki **10 gün** içinde uygulanan en düşük fiyattır. Meyve, sebze gibi çabuk bozulan mallarda ise bir önceki fiyat esas alınır ([Resmî Gazete 11.10.2025-33044](https://www.resmigazete.gov.tr/eskiler/2025/10/20251011-6.htm)). Bu sayfa iki ayrı okumayla teyit edildi. Bakanlığın 2022–2024 tarihli rehberleri hâlâ 30 gün yazıyor olabilir.

Bu yükümlülük satıcıya ve reklam verene yönelik. Üçüncü taraf bir fırsat uygulamasının "mecra" sayılıp sayılmayacağı **doğrulanacak**.

**Bildirim ve izin**

- İYS'nin kendi SSS'ine göre yalnız mobil anlık bildirim gönderen işletmenin bu alıcıları İYS'ye bildirmesi gerekmiyor ([İYS SSS](https://iys.org.tr/iys/sss)). E-posta ve SMS için İYS ve ön onay gerekir. Ticaret Bakanlığı'nın anlık bildirim konusunda açık bir görüşü bulunamadı.
- KVKK'nın 14 Ocak 2026 tarihli duyurusu: kampanya bildirimi ile işlemsel bildirim tek izinde birleştirilemez; kullanıcı türleri ayrı seçebilmeli ([KVKK duyurusu](https://www.kvkk.gov.tr/Icerik/8578/mobil-uygulamalar-uzerinden-gonderilen-anlik-bildirimlere-iliskin-kamuoyu-duyurusu)).
- Konum, 6698 sayılı Kanun'da özel nitelikli veri sayılmıyor. Yaklaşma uyarısı için hangi hukuki sebebin uygun olduğu **doğrulanacak**.

**Türkiye'deki ürünler (üreticinin mağaza sayfasından)**

| Ürün | Fiyat alarmı | Yaklaşma uyarısı | Ortak liste | Veri kaynağı |
|---|---|---|---|---|
| Market Fiyatı (TÜBİTAK) | Favori fiyat takibi | bulunamadı | Var (paylaşım, PDF) | Zincirlerin zorunlu günlük bildirimi |
| Cimri / Cimri Markette | Var | bulunamadı | bulunamadı | Kendisi belirtmiyor; TÜBİTAK veri paylaştığını yazıyor |
| Market Tamam | Var | bulunamadı | bulunamadı | aynı |
| Akakçe (Market, Aktüel) | Var | bulunamadı | bulunamadı | Belirtilmemiş |
| Zincir uygulamaları (BİM, Migros) | bulunamadı | bulunamadı | bulunamadı | Kendi verisi |

Okunan hiçbir sayfa "indirimi olan markete yaklaştın" türü bir uyarı anlatmıyor. CarrefourSA, A101 ve Şok uygulamalarının sayfaları açılmadı.

---

## 9. Dünya örnekleri · Kaynak

Hiçbir uygulama kurulmadı, hiçbir ekran görülmedi. Aşağıdakiler yalnız üreticilerin kendi sayfalarından (bir yerde bağımsız incelemeden) okundu. Erişim tarihi 27 Aralık 2026. Depodaki `Dunyada-Market-Indirim-Uygulamalari.pdf` daha geniş bir liste (44 kaynak) içeriyor; aşağıdaki tablo onun beş ürününü dört soru için yeniden denetler.

| Ürün | Fiyat alarmı | Yaklaşma uyarısı | Ortak liste | Fiyat kaynağı ve doğrulama |
|---|---|---|---|---|
| **Bring!** | Hedef fiyat yok. Listedeki ürün tercih edilen mağazada indirime girince liste altında bildirim. | bulunamadı | Var. Davetle, anlık eşitleme. Apple Watch ve Wear OS uygulaması. | Perakendecilerin dijital broşürleri. Yanlış fiyat bildirme: bulunamadı. |
| **Flipp** | Takip listesi; ürün başına zil. Azami fiyat süzgeci yalnız 2024 tarihli bağımsız bir incelemede geçiyor. | Tüketici için bulunamadı. Reklam verene satılan konum bazlı bildirim var. | Var. Tek kullanımlık bağlantı, en fazla iki hesap. | Perakendeci broşürleri; geçerlilik tarihi gösterilir. |
| **PricePulse NZ** | Her fiyat düşüşünde. Bildirim saati seçilir, ertelenebilir. Hedef fiyat anılmıyor. | Yok. Konum yalnız uygulama açıkken, yaklaşık 100 m'ye yuvarlanarak. | bulunamadı | Marketlerin herkese açık sitelerinden günlük. 90 günlük geçmişle karşılaştırır; güncellenmediyse son bilinen fiyatı tarihiyle gösterir. |
| **SpotWorth** | Kayıtlı ürünlerde fiyat düşüşü ve sarı etiket bildirimi; varsayılan kapalı. | Yok; sitede planlanan özellik olarak geçiyor. | Yok; tek fırsat bağlantıyla paylaşılır. | Alışveriş yapanlar mağazada girer. Giren kişi mağazaya 250 m içinde olmalı; canlı fotoğraf; günlük teyit; insan denetimi. |
| **Tokubai** | Hedef fiyat yok. Mağaza takibi; aynı gün güncellemeleri için bildirim. | Kısmen: 2023 tarihli basın bültenine göre yakındaki mağazada geçerli kupon bildirimi. Güncel sayfalar anlatmıyor. | bulunamadı | Mağazalar kendi fırsatlarını ücretli bir araçla girer; hata bildirimi mağazaya gider. |

Başlıca kaynaklar: [Bring! özellikler](https://www.getbring.com/en/features), [Flipp Watch List](https://help.flipp.com/hc/en-ca/articles/24399372638484-How-to-Use-Watch-List), [Flipp liste paylaşımı](https://help.flipp.com/hc/en-ca/articles/24395508080532-How-to-Share-My-Shopping-List), [PricePulse SSS](https://www.pricepulse.co.nz/faqs), [PricePulse gizlilik](https://www.pricepulse.co.nz/privacy), [SpotWorth kuralları](https://spotworth.net/legal/guidelines), [SpotWorth gizlilik](https://spotworth.net/legal/privacy), [Tokubai](https://tokubai.co.jp/), [Tokubai mağaza planları](https://biz-lp.tokubai.co.jp/plan), [Tokubai basın bülteni 27.03.2023](https://prtimes.com/main/html/rd/p/000000270.000046400.html).

Açılamayanlar: Flipp'in gizlilik politikası ve SSS sayfası (sunucu hatası).

**Alınabilecek fikirler (Öneri):**

- Bildirim denetimi: saat seçimi, erteleme, türler varsayılan kapalı, eskiyen bildirimi göndermeme (PricePulse, SpotWorth).
- Gerçek indirim sınaması: etiketli "indirim"i fiyat geçmişiyle karşılaştır (PricePulse). Y1 ile doğrudan ilgili.
- Görünür tazelik: son bilinen fiyatı tarihiyle göster (PricePulse, Flipp). K4 ile ilgili.
- Konum kapılı doğrulama: fiyatı giren kişi mağazanın yakınında olmalı, fotoğraf eklemeli (SpotWorth). K2 ile ilgili.
- Mağazanın kendi girişi (Tokubai). Fiyat kaynağı kararıyla ilgili.
- "Mağazadaki fiyat geçerlidir" uyarısı (Tokubai, PricePulse).

**Hiçbirinin belgelemediği şeyler (benim çıkarımım):** kullanıcının belirlediği hedef fiyat alarmı; tüketicinin yarıçap ve sessiz saat ayarlayabildiği yaklaşma uyarısı; kimin ne zaman doğruladığı görünen onaylı fiyat. Piko'nun fark yaratabileceği yer burası.

Tam rakip kıyası (dünyadan en az 8, Türkiye'den en az 4 ürün, iki zorunlu liste) bu turda **yapılmadı**; PROJE_PLANI'nda F0-6 adımıdır.

---

## 10. Panel gezisi: sayfa sayfa · Doğrulandı

Tarayıcıda, yerel sunucuya karşı, 1024×768; iki sayfa ayrıca 375×812. Tarayıcı konsolunda hata yok. Her işlemin gerçek API isteğine gittiğini ağ kayıtlarından gördüm.

| Sayfa | Açıldı | Denenenler | Denenmeyenler | Karar | Puan |
|---|---|---|---|---|---|
| Genel bakış | Evet | Görünüm, sayılar | Dört özet kartı, "Tümü", "Detay", şube satırları | Küçük iyileştirme gerekli | 7/10 |
| Teklifler | Evet | Yeni teklif formu, yayımlama, yayından kaldırma, gerekçesiz gönderme (engellendi) | Arama, şube süzgeci, durum sekmeleri | Fonksiyonel eksikler var (K2) | 5/10 |
| Şubeler | Evet | Görünüm | "Teklifler" bağlantıları | Fonksiyonel eksikler var (K3) | 3/10 |
| Alarmlar | Evet | Alarm kurma, durdurma, API'de kalıcılık | "Düzenle" | Fonksiyonel eksikler var (K1, silme yok) | 4/10 |
| AI stüdyosu | Evet | Üç sekme varsayılan girdiyle | Elle girdi, hazır örnek düğmeleri | Küçük iyileştirme gerekli | 7/10 |
| Mobil ve saat | Evet | "Listemi aç" | Listeye ekleme, süzgeç, alarm sekmesi | Yalnızca önizleme | puan verilmedi |
| İşlem geçmişi | Evet | Okuma | — | Fonksiyonel eksikler var (Y3) | 4/10 |
| Kullanım rehberi | Evet | Okuma | — | Kullanıma hazır | 8/10 |
| Hata ekranı | Evet | Sunucu kapalıyken "Yenile" | Anahtar girişi | Yeniden tasarlanmalı (O2) | 2/10 |
| Çevrimdışı önizleme | Kısmen | İlk ekran | Geri kalanı | Doğrulanamadı | puan verilmedi |
| Mobil uygulama (bütün ekranlar) | **Hayır** | — | Hepsi | Doğrulanamadı | puan verilmedi |

Puanlar genel izlenimdir; on ölçütlü ayrıntılı puanlama yapılmadı.

Görsel olarak panel derli toplu ve tutarlı. Zayıflık görünüşte değil, eksik işlevlerde.

README'deki "İlk kabul denemesi" adımlarını birebir yürütmedim. Sepet toplamlarını (8,94 € ve 9,07 €) betikle doğruladım; "4,50 € yayımlanınca 8,64 €" adımını denemedim.

---

## 11. Sahibin diğer projelerinde hazır kod · Koddan

Bu bölüm dosya adlarına, README girişlerine ve dosya başlıklarına dayanır. Hiçbir kod çalıştırılmadı; "testi var" test dosyası var demektir, geçtiği anlamına gelmez. `.env` dosyaları açılmadı.

Bu depo herkese açık olduğu için diğer projelerin adları ve dosya yolları buraya yazılmadı. Hangi kimliğin hangi projede ve hangi dosyada olduğu yalnız yerelde, depoya eklenmeyen `docs/HAZIR_KOD_YEREL.md` dosyasında duruyor.

| Kimlik | İhtiyaç | Yığın | Not |
|---|---|---|---|
| H-01 | Kayıtsız cihaz girişi, yenileme belirteci | NestJS 12, Drizzle | Pilot için en yalın başlangıç |
| H-02 | E-posta kodu, mobil oturum, hesap silme, veri dışa aktarma | NestJS 12, Kysely | En kapsamlı |
| H-03 | Parola, oturum, TOTP (NestJS'siz) | Express 5, Prisma | Yönetici girişi için |
| H-04 | Yetki ve kişili denetim kaydı | NestJS 11 | |
| H-05 | Anlık bildirim (FCM), cihaz belirteci, teslim sağlığı | NestJS 10, Prisma | Büyük kod tabanı |
| H-06 | Sessiz saat, bildirim zamanlaması | Express 4 | Kolay alınır |
| H-07 | Cihazda mesafe hesabı, konum açıklama ekranı | TypeScript (Expo) | |
| H-08 | Yarıçap sorgusu (PostGIS) | PostgreSQL | |
| H-09 | Hız sınırı, CSRF, tekrar güvenli istek | NestJS, Valkey | |
| H-10 | İleri ve geri göç | PostgreSQL | 97 göç |
| H-11 | Önizlemeli Excel/CSV içe aktarma | Fastify 5; ikinci örnek NestJS 11 | |
| H-12 | Fiyat gözlemi tablosu | PostgreSQL | Para birimi sütunu yok |
| — | Geofence, arka plan konumu | **bulunamadı** | Yeni yazılacak |

Arka uç dağılımı: Node 10 proje (NestJS 6, Express 2, Fastify 2), Rust/Axum 1 proje (yaklaşık 103 bin satır; README'si "iskelet aşaması" diyor), Python 3, Go 1, Java 1, PHP 1. Bu sayım backend kararı için KARARLAR K-02'de kullanıldı.

Ters yön: Piko'daki ürün adı eşleştirici (`ai-service/matcher.py`, `normalize.py`: birim ve paket denetimli, çekimser kalabilen eşleştirme) fiyat ya da katalog verisi işleyen diğer projelere yarayabilir.

---

## 12. Bu turda yapılmayanlar

- Mobil uygulama hiçbir cihazda ya da simülatörde açılmadı.
- Tam rakip kıyası (8 dünya, 4 Türkiye ürünü, iki zorunlu liste) yapılmadı.
- Vekil arkasında TLS'li gerçek bir dağıtım kurulmadı; Y5 küçük bir yerel vekille gösterildi.
- Yük ve başarım ölçümü yapılmadı.
- `admin/src/visuals.jsx` ve `admin/style.css` okunmadı (yalnız görsel).
- Ekran okuyucuyla erişilebilirlik denemesi yapılmadı.
- Hukuki konular bir avukata danışılmadı; §8'deki maddeler kaynak okumasıdır.
