# Piko — Eksikler

**Tarih:** 27 Aralık 2026 · **Sürüm:** `6182afe`

Kanıtlar [ANALIZ.md](ANALIZ.md) içinde; burada yalnız liste var. Her madde [PROJE_PLANI.md](PROJE_PLANI.md) içindeki bir adıma bağlı. "Şart" ve "sonra" ayrımı benim önerimdir; son söz senin.

Ölçüt: **Pilot için şart** = gerçek bir mahallede, gerçek kullanıcıya, gerçek fiyatla açmak için gereken. Biri eksikse ya yanlış fiyat yayılır, ya veri korunamaz, ya da ürün asıl işini (yakındaki indirimi bildirmek) yapamaz.

---

## A. Pilot için şart olanlar

| No | Eksik | Neden şart | Bulgu | Plan adımı |
|---|---|---|---|---|
| E-01 | Tüketici kimliği ve kişiye ait alarm | Bugün herkes herkesin alarmını görür, değiştirir, siler. Kime bildirim gideceği bilinemez. | K1 | F1-5, F1-6 |
| E-02 | Fiyat akıl denetimi, ikinci göz, fiyat geçmişi | Tek tuş hatası herkese "1 sente kahve" olarak gider. | K2 | F1-2, F1-9, F3-3 |
| E-03 | Yayından kaldırınca önceki fiyata dönüş | Hata düzeltilirken ürün o şubede kayboluyor. | K2 | F1-10 |
| E-04 | Zincir, şube, ürün yönetimi | Gerçek market ve ürün eklemenin yolu yok. | K3 | F1-7, F3-4 |
| E-05 | Toplu içe aktarma | 50–100 ürünü tek tek girmek pilotu yavaşlatır. Elle girişle de başlanabilir; o zaman "sonra"ya iner. | K3 | F1-8, F3-4 |
| E-06 | Gözlem zamanı ve yeniden doğrulama | Her fiyat 24 saatte kayboluyor; operatör her gün her şeyi baştan girmek zorunda. | K4 | F1-11, F3-3 |
| E-07 | Yönetici hesapları, roller, çok etkenli giriş | Operatör eklenemiyor; kim neyi yayımladı bilinmiyor. | Y3 | F1-3, F3-1, F3-8 |
| E-08 | Kişili denetim kaydı | Yanlış fiyatın kaynağı izlenemiyor. | Y3 | F1-4, F3-7 |
| E-09 | Tek karar noktası (uygunluk sunucuda) | Telefon "alarm" derken sunucu göndermiyor ya da tersi. | Y2 | F0-4, F1-12, F2-2, F4-2 |
| E-10 | Alarm kuralının netleşmesi | Hedefin altındaki fiyat "indirimli" değilse alarm çalmıyor. | Y1 | K-04, F1-12 |
| E-11 | Hız sınırı | İnternete açıldığı gün veritabanı doldurulabilir. | Y4 | F1-14 |
| E-12 | Güvenli dağıtım (TLS, üretim profili) | Vekil arkasında yönetim ya tümüyle açılıyor ya da uygulama çalışmıyor. | Y5 | F1-17 |
| E-13 | Şema v2 ve geri alınabilir göç | Para birimi, saat dilimi, zincir, başlangıç tarihi, barkod tekliği yok. | O1 | F1-1, F1-2 |
| E-14 | Pilot yerine uyarlama | EUR, `Europe/Berlin`, "Berlin · Mitte" ve Almanca ürün takma adları koda gömülü. | O1 | K-01, F1-2, F2-3, F4-7 |
| E-15 | İzinli fiyat kaynağı | Gerçek fiyatın nereden, hangi izinle geleceği belli değil. | §8 | K-03, F0-7 |
| E-16 | Bildirim altyapısı (fiyat alarmı) | Ürün kimseye bildirim gönderemiyor. | K5 | F1-15, F3-6, F4-6 |
| E-17 | Gerçek konumdan mesafe (uygulama açıkken) | "Yakındaki" sözü sabit bir sayıya dayanıyor. | K5 | F1-13, F4-5 |
| E-18 | AI servisi kataloğu veritabanından okusun | Yeni eklenen ürünü AI servisi tanımıyor. | K3, Y2 | F2-1 |
| E-19 | Türkçe ürün eşleştirme ve ölçüm kümesi (pilot İstanbul ise) | Eşleştirici Almanca takma adlarla, 28 örnekle sınanmış. | Y6 | F2-3 |
| E-20 | Kişisel veri: aydınlatma, ayrı bildirim izni, silme, dışa aktarma | Kullanıcı ve bildirim eklendiği anda zorunlu. | O5, §8 | F1-16, F4-6, F5-1 |
| E-21 | Panelde bağlantı hatası ekranı | Ağ sorununda panel gizli anahtar istiyor, yarım form kayboluyor. | O2 | F3-2 |
| E-22 | Panel temel eksikleri: kalıcı adres, sayfalama, alarm silme, arka servis durumu | Yüzlerce kayıtla ve birden çok operatörle kullanılamaz. | O3 | F3-1, F3-3, F3-5, F3-6 |
| E-23 | Mobilin gerçek cihazda görülmesi; çevrimdışı ve hata durumları; erişilebilirlik | Mobil hiçbir cihazda açılmadı. Ağ yokken soğuk açılış hata ekranına düşüyor (koddan). | O4 | F4-1, F4-4, F4-8 |
| E-24 | Güvenlik sınırı testleri, ortak kural örnekleri, panel uçtan uca testleri | 27 bozma denemesinden 8'ini testler yakalamadı; hiçbir ekranın testi yok. | Y6 | F0-3, F0-4, F0-5, F3-11 |
| E-25 | Yedekleme, geri yükleme, hata izleme | Depoda düzen görülmedi (koddan). | — | F1-17, F5-4 |
| E-26 | "Fiyat tutmadı" bildirimi | Pilotun ölçeceği şey fiyatın kasada tutması; ölçecek araç yok. Benim önerim. | §9 | F4-9, F3-3 |
| E-27 | Tam rakip kıyası | Bu turda beş dünya ürünü ve Türkiye'den beş ürün sayfası okundu; kuralın istediği tam kıyas (8 + 4, iki liste) yapılmadı. | §9 | F0-6 |

---

## B. Sonraya kalabilecekler

Hiçbiri düşürülmedi; her biri pilot sonrası aşamaya (F6) ya da bir karara bağlı.

| No | Eksik | Neden bekleyebilir | Bağlı olduğu |
|---|---|---|---|
| S-01 | Yaklaşma uyarısı (geofence) | En riskli parça: iOS'ta 20 bölge sınırı, Android'de mağaza onayı ve kapatılan uygulama sorunu. Fiyat alarmı bildirimi konum gerektirmez. | K-05; onaylanırsa F4-10 |
| S-02 | Bağımsız saat uygulaması | Telefondaki bildirim eşleşmiş saate zaten yansır. Ayrı uygulama ancak talep doğrulanırsa. | F6 |
| S-03 | Ortak (paylaşılan) liste | Pilotun sınadığı şey fiyat doğruluğu ve alarm. Liste bugün yalnız cihazda. | F6 |
| S-04 | Tüketici web uygulaması | Mobil ana ürün. Panel önizlemesi tanıtım için yeter. | F6 |
| S-05 | Barkod okuma (kamera) | Operatör barkodu elle girebilir. | F6 |
| S-06 | Koşullu kampanyalar (2 al 1 öde, kupon, sepet tutarı) | İlk pilotta yalnız koşulsuz fiyat. | F6 |
| S-07 | Dil modeli kullanımı | Kural tabanlı eşleştirici pilot ölçeğinde yeterli (tahmin). | F6 |
| S-08 | Mağazanın kendi fiyat girişi (mağaza hesabı) | Fiyat kaynağı kararına bağlı. | K-03 |
| S-09 | Kullanıcı katkısıyla fiyat (fotoğraflı, konum kapılı) | Moderasyon yükü getirir. | K-03, F6 |
| S-10 | Fiyat geçmişi grafiği | Geçmiş tablosu şart (E-02); grafik bekleyebilir. | F6 |
| S-11 | Birden çok şubeye bölünmüş sepet, yol maliyeti | Tek şubede tam sepet kuralı bugün var. | F6 |
| S-12 | Şube çalışma saatleri, sokak haritası | Pilotta 3–5 şube; elle bilgi yeter. | F6 |
| S-13 | İkinci bölge, ikinci para birimi | Tek mahalleyle başlanıyor. | F6 |
| S-14 | İngilizce arayüz | Kalıcı kuralın TR ve EN istiyor; ertelemek senin kararın. | K-09 |
| S-15 | Koyu tema | Kalıcı kuralında var; pilot için işlevsel etkisi yok. | F3-10 ya da F6 |
| S-16 | Yarıçap sorgusu veritabanında (PostGIS) | Birkaç şubede mesafeyi cihaz hesaplar. | F6 |
| S-17 | Gelir modeli (reklam, mağaza aboneliği) | Pilot ölçüm içindir. | F6 |

---

## C. Kısmi kıyas: iki liste

Bu bölüm **tam rakip kıyası değildir** (bkz. E-27). Yalnız bu turda sayfaları okunan ürünlere dayanır: Bring!, Flipp, PricePulse NZ, SpotWorth, Tokubai, Market Fiyatı, Cimri, Market Tamam, Akakçe, BİM ve Migros uygulamaları. Hiçbiri kurulmadı.

### Onlarda olup bizde olmayanlar

| Özellik | Kimde | Bizde | Bağlı olduğu |
|---|---|---|---|
| Gerçek anlık bildirim | Hepsi | Eksik | E-16 |
| Gerçek konumdan yakın şube | Market Fiyatı, Cimri, Market Tamam, PricePulse | Eksik | E-17 |
| Fiyat geçmişi | PricePulse (90 gün), Market Fiyatı (grafik) | Eksik | E-02, S-10 |
| "İndirim" etiketini geçmişle sınama | PricePulse | Eksik | E-10 |
| Görünür tazelik tarihi | PricePulse, Flipp | Kısmen (panelde saat var; eskiyen fiyat gizleniyor) | E-06 |
| Bildirim saati seçimi, erteleme | PricePulse | Eksik | E-16 |
| Bildirim türlerini ayrı açıp kapama | SpotWorth | Eksik | E-16, E-20 |
| Liste paylaşımı | Bring!, Flipp, Market Fiyatı | Eksik | S-03 |
| Saat uygulaması | Bring!, SpotWorth | Yalnız çizim | S-02 |
| Barkod okuma | Market Fiyatı, Market Tamam | Eksik | S-05 |
| Konum kapılı, fotoğraflı fiyat girişi | SpotWorth | Eksik | E-02, S-09 |
| Mağazanın kendi girişi | Tokubai | Eksik | S-08 |
| Mağaza takibi | Tokubai | Eksik | F0-6'da değerlendirilecek |
| Broşür ve aktüel ürünler | Bring!, Flipp, Cimri, Akakçe, BİM | Eksik | F0-6'da değerlendirilecek; görsel kullanım hakkı doğrulanacak |
| Alternatif ürün önerisi | Market Fiyatı | Eksik (bilerek: farklı gramaj otomatik ikame edilmiyor) | F0-6'da değerlendirilecek |
| Birim fiyata göre sıralama | Market Fiyatı | Mobilde birim fiyat kodda var; sıralama yok | F4-7 |
| Adres girerek mesafe seçme | Market Fiyatı | Eksik | F4-5 |
| Liste dışa aktarma (PDF) | Market Fiyatı | Eksik | S-03 |
| "Mağazadaki fiyat geçerlidir" uyarısı | Tokubai, PricePulse | Eksik | F4-7 |
| Çok zincirli, çok şubeli gerçek veri | Market Fiyatı (7 zincir), Cimri, Market Tamam | Eksik (kurgusal 4 şube) | E-15 |

### Bizde olup onlarda belgelenmeyenler

Okunan sayfalara göre; kesin değil, tam kıyasta yeniden sınanacak.

- **Kullanıcının belirlediği hedef fiyat alarmı.** Okunan sayfalar "fiyat düşünce haber ver"i anlatıyor; kullanıcının eşik koyduğu bir alarmı açıkça anlatan sayfa bulunmadı.
- **Operatör onaylı fiyat ve işlem geçmişi.** Kimin, hangi gerekçeyle yayımladığının izi. Bugün kişi alanı eksik (E-08), ama akış var.
- **Paket ve birim denetimli, çekimser kalabilen eşleştirme.** 250 g ile 500 g'ı karıştırmıyor; emin değilse karar vermiyor. Bu turda 28 örnekte yanlış kabul 0.
- **Tam sepet kuralı.** Eksik ürünü sıfır saymıyor; "2/3 ürün" diye gösteriyor.
- **Tüketicinin ayarlayabildiği yaklaşma uyarısı** hiçbirinde belgelenmedi. Bizde de yok; fark yaratma fırsatı ama en riskli parça (S-01).

---

## D. Bu turda doğrulanamayanlar

Bunlar eksik değil, bilinmeyendir.

- Mobil uygulamanın bütün ekranları (simülatör ve cihaz yoktu).
- `Piko-Onizleme.html` dosyasının ilk ekranı dışındaki bölümleri.
- Kullanıcının elle kapattığı uygulamanın iOS ve Android'de bölge olayında uyanıp uyanmadığı (cihaz testi ister).
- Türkiye'de üçüncü taraf bir fırsat uygulamasının "indirim" derken hangi yükümlülüklere girdiği (avukat ister).
- TÜBİTAK BİLGEM'in veri paylaşımı için hangi koşulları aradığı (yayımlanmış süreç yok; yazılı başvuru ister).
