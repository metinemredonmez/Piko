# Piko — Onayını bekleyen kararlar

**Tarih:** 27 Aralık 2026 · **Sürüm:** `6182afe`

Bu dosyadaki kararların **hiçbiri verilmedi**. Her birinde seçenekler, önerim ve gerekçem var; seçim senin. Kanıtlar [ANALIZ.md](ANALIZ.md) içinde.

Kimlikler: buradaki `K-01` … `K-13` karar numarasıdır. ANALIZ'deki `K1` … `K5` ise kritik bulgu numarasıdır; ikisi ayrı şeylerdir.

## Özet

| No | Karar | Önerim | Neyi bekletiyor |
|---|---|---|---|
| K-01 | Pilot yeri | İstanbul, tek mahalle; para birimi ve saat dilimi koddan veriye taşınsın | Şema, eşleştirme, mobil metinler |
| K-02 | Backend yığını | Node ile devam, veritabanı PostgreSQL; Rust kararı pilot sonunda ölçümle | Bütün backend aşaması |
| K-03 | Fiyat kaynağı | Kendi veri girişimizle başla; TÜBİTAK'a ve 1–2 markete paralel yazılı başvuru | Pilotun kendisi |
| K-04 | Alarm kuralı | İki ayrı tür: "hedefin altına inince" ve "gerçek indirim olunca" | Kural birleştirme |
| K-05 | Yaklaşma uyarısı | Pilotta yok; önce fiyat alarmı bildirimi | Mobil kapsamı, mağaza onayı |
| K-06 | Tüketici kimliği | Kayıt gerektirmeyen cihaz kimliği | Alarm sahipliği |
| K-07 – K-13 | Küçük kararlar | Aşağıda | İlgili adımlar |

---

## K-01 — Pilot yeri: İstanbul mu, Berlin mi?

**Bugünkü durum (doğrulandı):** Kod Berlin'e göre yazılmış. `€` ve `Europe/Berlin` koda gömülü, ekranlarda "Berlin · Mitte" yazıyor, ürün takma adları Almanca (`filterkaffee`), `docs/Canliya-Gecis.md` Berlin'i varsayıyor. Arayüz metinleri ise Türkçe. Para küçük birimde tam sayı tutulduğu için kuruşa geçiş veri tipini değiştirmez.

| | A. İstanbul | B. Berlin |
|---|---|---|
| Hazır olan | Türkçe arayüz. Türkiye mevzuatı bu turda okundu (indirimde 10 gün kuralı, KVKK'nın bildirim duyurusu, İYS). | Örnek veri, para birimi, saat dilimi, pilot belgesi. |
| Yapılacak iş | TRY ve `Europe/Istanbul`. Türkçe ürün adı eşleştirme ve yeni ölçüm kümesi. Zincir kartı modeli. | Almanca arayüz. Almanya mevzuatı ve rakipleri (bu turda araştırılmadı). |
| Saha kontrolü | Fiyatın rafta ve kasada tutup tutmadığına bakacak kişi İstanbul'da olmalı. | Aynı iş için Berlin'de biri gerekir. |
| Rakip | Güçlü ve ücretsiz bir kamu ürünü var: Market Fiyatı (7 zincir, şube bazında fiyat, sepet, favori takibi). Okunan sayfaların hiçbiri yaklaşma uyarısı anlatmıyor. | Bu turda bakılmadı. |
| Risk | Fiyatlar hızlı değişirse tazelik daha kritik olur (tahmin). | İki dilli ürün ve uzaktan saha işi. |

**Önerim: A, İstanbul.** Senin önerinle aynı. Gerekçe: arayüz zaten Türkçe, mevzuat tarafını okuduk, saha kontrolü yerinde yapılabilir. Bir şartla: para birimi ve saat dilimi koda yeniden gömülmesin, şube ve bölge verisinden gelsin. Böylece Berlin sonradan ikinci bölge olarak açılabilir.

**Alt karar:** Hangi mahalle, hangi 3–5 şube? Önerim, saha kontrolünü yapacak kişinin yürüyerek gidebildiği bir yer.

**Etkilediği adımlar:** F1-2, F2-3, F4-7, F5.

---

## K-02 — Backend: Rust, Axum ve PostgreSQL'e geçiş mi, Node ile devam mı?

**Bugünkü durum (doğrulandı):** Backend 426 satır Node.js, hiç npm bağımlılığı yok, SQLite kullanıyor, 13 testi var. Diğer projelerinde Node ile yazılmış 10, Rust/Axum ile yazılmış 1 arka uç var (o projenin README'si "iskelet aşaması" diyor). Pilot için gereken parçaların (cihaz girişi, yönetici girişi, bildirim, hız sınırı, göç, içe aktarma) hazır örnekleri Node/TypeScript ile yazılmış (ANALIZ §11, H-01 … H-12).

İki ayrı soru var ve birbirinden bağımsızlar: **dil** (Node mu Rust mı) ve **veritabanı** (SQLite mı PostgreSQL mi).

### Seçenekler

| | A. Node + SQLite | B. Node + PostgreSQL | C. Şimdi Rust/Axum + PostgreSQL |
|---|---|---|---|
| Bugünkü kod | Kalır | HTTP ve doğrulama kalır; veri katmanı yeniden yazılır | Tamamı yeniden yazılır |
| Hazır kodu alma | Kolay | En kolay (örneklerin çoğu PostgreSQL ile) | Uyarlanamaz; mantığı elle çevrilir |
| Bildirim işleyicisi, eş zamanlı yazma | Tek süreçte idare eder | Satır kilidi ve işlem içi kuyrukla rahat | Rahat |
| Yedek, yönetilen servis | Dosya kopyası | Hazır | Hazır |
| İleride Rust'a geçiş | Şema da taşınır | Şema ve göçler aynen kalır | — |
| Öğrenme ve bakım | Tek dil ailesi (mobil ve panelle aynı) | Aynı | İki dil ailesi artı Python |

### Taşıma maliyeti (tahmin, tek geliştirici, iş günü)

| İş | B. Node + PostgreSQL | C. Rust/Axum + PostgreSQL |
|---|---|---|
| Bugünkü 426 satırın ve 13 testin karşılığı | 2–3 (yalnız veri katmanı) | 5–8 |
| PostgreSQL şeması ve göç düzeni | 2–3 | 2–3 |
| AI servisine aracı uç, derleme ve dağıtım düzeni | 0–1 | 2–3 |
| Pilot özelliklerinin geri kalanı (PROJE_PLANI F1) | 35–45, hazır kodla | 55–85, hazır kod olmadan |
| **Backend toplamı** | **yaklaşık 40–50** | **yaklaşık 65–100** |

Bu sayılar ölçüm değil, tahmindir. Rust sütunundaki fark "hazır kod yok" varsayımına dayanır. Rust projende alınabilecek kod olup olmadığına bakmadım; varsa fark küçülür.

### Rust'a ne zaman geçilir?

Önerim, geçişi bir takvime değil ölçülebilir bir tetikleyiciye bağlamak:

- Ölçülen yanıt süresi hedefi aşıyor ve profil darboğazı veritabanında değil işlemcide gösteriyor.
- Tek süreç yetmiyor ve yatay ölçeklemenin maliyeti anlamlı hale geliyor.
- Eşleştirme ve sıralama ağırlaşıyor, Python servisini ayrı tutmak yük oluyor.
- Rust tarafında bakımı üstlenecek en az iki kişi var.

Geçiş yolu: API sözleşmesi (OpenAPI) sabit kalır, sözleşme testleri iki uygulamayı da sınar, uçlar tek tek taşınır. İlk aday okuma ağırlıklı katalog ucudur. PostgreSQL'e şimdi geçmek bu yolu ucuzlatır, çünkü şema ve göçler dilden bağımsızdır.

### Rust'ın lehine olanlar

Derleme zamanı güvenliği, tek dosyalık dağıtım, düşük bellek, eşleştirme işini Python'dan içeri alabilme. Bir projende Rust'ı bilerek seçmişsin.

### Önerim: B

**Node ile devam, veritabanını şema değişikliğiyle birlikte bir kerede PostgreSQL'e taşı, Rust kararını pilot sonunda ölçümle ver.** Gerekçe: pilot ölçeğinde (tek mahalle, tahminen yüzlerce kullanıcı) başarım gerekçesi görünmüyor; bu ölçülmedi. Asıl iş yeni özellik yazmak ve o özelliklerin hazır örnekleri Node'da. Şema zaten baştan yazılacağı için (ANALIZ O1) veritabanını aynı anda değiştirmek ikinci bir taşımayı önler.

**Alt karar — Node'da çatı:** çatısız devam (bugünkü), Fastify ya da NestJS. Eğilimim NestJS: hazır örneklerin çoğu onunla yazılmış ve yetki, rol, modül düzeni pilotun ihtiyacı. Bedeli "sıfır bağımlılık" özelliğinin gitmesi. Hazır kodu açıp okumadım; bu alt karar F1-1'in ilk yarım gününde bir denemeyle doğrulanmalı.

**Etkilediği adımlar:** F1'in tamamı.

---

## K-03 — Fiyat kaynağı

**İzinsiz veri çekme hiçbir seçenekte yok.**

**TÜBİTAK Market Fiyatı (kaynaktan okundu, 27 Aralık 2026):**

- Kullanım koşulları, içeriğin BİLGEM'in yazılı izni olmadan kopyalanmasını, işlenmesini ve herhangi bir amaçla kullanılmasını yasaklıyor. "Yazılı izin gerekiyor gibi" tespitin doğru.
- Yayımlanmış bir API, veri indirme sayfası ya da başvuru süreci bulunamadı.
- TÜBİTAK'ın kendi haberine göre veri iki uygulamayla paylaşılıyor (CimriMarkette, MarketTamam); koşulları yayımlanmamış.
- `robots.txt` dosyasının izin vermesi lisans değildir.

Bağlantılar ANALIZ §8'de.

### Seçenekler

| | Nasıl çalışır | İzin | Emek | Ölçek |
|---|---|---|---|---|
| A. Kendi veri girişimiz | Operatör rafta fiyatı görür, fotoğrafıyla girer, panelde onaylanır. Bugünkü akışın devamı. | Üçüncü tarafın yazılı izni gerekmiyor (benim çıkarımım; avukatla teyit edilmeli) | Günlük saha işi | 3–5 şube, 50–100 ürün |
| B. Anlaşmalı market kendi girer | Markete hesap açılır, fiyatını kendisi girer (Tokubai'nin yolu). | Marketle yazılı anlaşma | Anlaşma ve mağaza ekranı | Market sayısı kadar |
| C. TÜBİTAK Market Fiyatı verisi | Yazılı izinle veri alınır. | BİLGEM'in yazılı izni; süreç belirsiz | Başvuru, bekleme, entegrasyon | 7 zincir |
| D. Kullanıcı katkısı | Kullanıcı mağazadayken fotoğrafla girer (SpotWorth'ün yolu). | Kendi kullanım koşullarımız | Denetim yükü | Kullanıcı sayısına bağlı |
| E. Zincirle doğrudan veri anlaşması | Zincir dosya ya da API verir. | Zincirle sözleşme | Uzun görüşme | Büyük |

### Önerim: A ile başla, C ve B için paralel yazışma

- **Pilot A ile açılır.** Kimseye bağımlı değil ve pilotun asıl sorusunu ("gösterdiğimiz fiyat kasada tutuyor mu?") ölçmeye yeter. Koşulu: fotoğraf kanıtı, gözlem zamanı ve akıl denetimi (ANALIZ K2, K4) önce bitmiş olmalı.
- **C için hemen yazılı başvuru.** Sonucu ve süresi belirsiz; plan buna bağlanmamalı. İzin gelene kadar o veriden hiçbir şey kullanılmaz.
- **B için bir iki bağımsız marketle görüşme.** Olumlu olursa mağaza hesabı pilot sonrası işidir (EKSIKLER S-08).
- D ve E pilot sonrası.

**Doğrulanacak:** broşür ve ürün görseli kullanma hakkı; üçüncü taraf bir uygulamanın "indirim" derken girdiği yükümlülükler.

**Etkilediği adımlar:** F0-7, F1-8, F5.

---

## K-04 — Alarm ne zaman çalsın?

**Bugünkü durum (doğrulandı):** Alarm, fiyat hem hedefin altında hem de operatörün yazdığı "normal fiyat"ın altındaysa çalıyor. 4,50 €'ya satılan ve normal fiyatı da 4,50 € olan ürün, hedef 5,00 € olsa bile alarm vermiyor. Bu sözleşmede yazılı bir tasarım kararı (`contract.md:40`) ve üç test takımı onu koruyor.

| Seçenek | Davranış | Sonuç |
|---|---|---|
| A. İki ayrı alarm türü | "Hedefin altına inince": yalnız hedefe bakar. "Gerçek indirim olunca": fiyat, bizim kayıtlarımızdaki son 10 günün en düşüğünün altındaysa çalar. | Kullanıcının sözüyle davranış örtüşür. Fiyat geçmişi tablosu gerekir. |
| B. Bugünkü gibi kalsın | İki şart birlikte aranır. | Sürekli ucuz satan şube hiç alarm vermez. Operatör normal fiyata bir sent ekleyince sonuç değişir. |
| C. Yalnız hedef | İndirim hiç aranmaz. | En yalın. "İndirim" etiketi yalnız görsel kalır. |

**Önerim: A**, varsayılan tür "hedefin altına inince". Operatörün elle yazdığı normal fiyat alarm kararına girmesin; "indirim" sözü kendi fiyat geçmişimize dayansın. 10 gün, Fiyat Etiketi Yönetmeliği'nin 11 Ekim 2025'ten beri geçerli ölçüsü (ANALIZ §8); çabuk bozulan ürünlerde bir önceki fiyat.

**Etkilediği adımlar:** F1-2, F1-12.

---

## K-05 — Yaklaşma uyarısı pilotta olsun mu?

**Kaynaktan okunanlar (ANALIZ §7):** iOS'ta en fazla 20 bölge. Android'de 100 bölge, ama arka plan konum izni Google Play'de ayrı onaya bağlı ve Google "yakındaki teklifleri bildirmek"i zayıf gerekçe örneği olarak veriyor. Expo belgesine göre kapatılan Android uygulaması bölge olayında kendiliğinden açılmıyor. Diğer projelerinde hazır bir örneği yok.

| Seçenek | Kapsam | Ek süre (tahmin) | Risk |
|---|---|---|---|
| A. Pilotta yok | Fiyat alarmı bildirimi (konum gerektirmez) ve uygulama açıkken gerçek mesafe. | 0 | Düşük |
| B. Yalnız iOS | "Her Zaman" konum izniyle, en yakın uygun şubeler için. | 5–8 gün | Orta: mağaza incelemesi, pil, izin reddi |
| C. iOS ve Android | İkisi birden. | 8–12 gün | Yüksek: Google Play onayı, kapatılan uygulama |

**Önerim: A.** Önce yaklaşma olmadan pilotun asıl sorusunu ölç. Sonra B'yi küçük, gönüllü bir grupla ayrı bir deney olarak aç (`docs/Canliya-Gecis.md` de aynı sırayı öneriyor). Hiçbir rakip sayfasında tüketicinin ayarlayabildiği bir yaklaşma uyarısı belgelenmedi; bu bir fark yaratma fırsatı, ama ilk sürüme koymak pilotu en riskli parçaya bağlar.

**Etkilediği adımlar:** F4-5, F4-10.

---

## K-06 — Tüketici kimliği

| Seçenek | Kullanıcı ne yapar | Artı | Eksi |
|---|---|---|---|
| A. Kayıt gerektirmeyen cihaz kimliği | Hiçbir şey; uygulama ilk açılışta kendini kaydeder. | Sürtünme yok. En az kişisel veri. Hazır örneği var (H-01). | Telefon değişince alarmlar taşınmaz. |
| B. E-posta ve tek kullanımlık kod | E-posta girer, kodu yazar. | Cihazlar arası taşınır. Hazır örneği var (H-02). | E-posta altyapısı; daha çok kişisel veri. |
| C. Telefon numarası ve SMS | Numara girer, kodu yazar. | Türkiye'de alışılmış. | SMS maliyeti; İYS ve ön onay; en çok kişisel veri. |

**Önerim: A**, sonradan isteyene B ile hesabını bağlama yolu açık kalsın.

**Etkilediği adımlar:** F1-5, F1-6, F4-3.

---

## Küçük kararlar

| No | Karar | Seçenekler | Önerim |
|---|---|---|---|
| K-07 | Bildirim sağlayıcısı | (a) Expo bildirim servisi, (b) doğrudan FCM ve APNs (hazır örnek H-05) | (a) ile başla; kod bir sağlayıcı arayüzünün arkasında dursun. İki seçenekte de yurt dışına veri aktarımı doğrulanacak. |
| K-08 | Giren kişi kendi kaydını yayımlayabilsin mi? | (a) yalnız eşik üstü sapmada ikinci kişi şart, (b) her kayıtta ikinci kişi, (c) serbest | (a). Tek kişilik ekipte (b) işlemez. |
| K-09 | Arayüz dili | (a) TR ve EN baştan (kalıcı kuralın), (b) metin altyapısı baştan, EN çeviri pilot sonrası | İstanbul pilotu için (b). Kuralından sapma olduğu için açık onayın gerekir. |
| K-10 | Hedef kapsam belgesi | Brifte geçen `docs/Market-Indirim-MVP-Plani.pdf` depoda yok. (a) dosyayı eklersin, (b) `docs/Canliya-Gecis.md` ve bu raporlar esas alınır | Dosya varsa (a); yoksa (b). |
| K-11 | Mobil ekranları görmek | (a) iOS simülatör çalışma zamanını kurarım (çok GB'lık indirme), (b) kendi telefonunda geliştirme derlemesiyle bakarız, (c) mobil aşamasına kadar bekler | (a) ya da (b), mobil aşamasından önce. |
| K-12 | Tazelik süresi | (a) herkese 24 saat (bugünkü), (b) kaynağa göre: raf etiketi kısa, kampanya bitiş tarihine kadar; eskiyen fiyat "son doğrulama" bilgisiyle görünür | (b). Süreleri pilot verisiyle ayarlarız. |
| K-13 | Deponun görünürlüğü | Depo şu an GitHub'da herkese açık. (a) özel yap, (b) açık kalsın | (a), gerçek pilot çalışması başlamadan. Güvenlik bulguları, anlaşma bilgileri ve dağıtım ayarları buraya yazılacak. Bu ayarı yalnız sen değiştirebilirsin. |

---

## Karar kaydı

Onayladıkça buraya işlenir.

| Tarih | No | Seçilen | Not |
|---|---|---|---|
| — | — | — | Henüz karar yok. |
