# Piko — Özellik envanteri

**Tarih:** 27 Aralık 2026 · **Sürüm:** `6182afe` · Kanıt ve ayrıntı: [ANALIZ.md](ANALIZ.md)

## Durumlar

| Durum | Anlamı |
|---|---|
| **Çalışıyor** | Bu turda çalıştırıldı ve sonucu görüldü. |
| **Kodda var** | Kodda (varsa birim testinde) var; bu turda ekranda ya da cihazda denenmedi. |
| **Önizleme** | Yalnız çizim ya da taslak. Gerçek cihaza ya da gerçek kullanıcıya ulaşmıyor. |
| **Eksik** | Yok. |
| — | Bu platformda olması beklenmiyor. Bu benim önerim; onayına bağlı. |

## Platformlar

| Sütun | Bugün ne var |
|---|---|
| Backend | Node.js REST servisi, SQLite. 11 işlem. |
| Admin | Yönetim paneli (React). 7 menü sayfası. |
| Web | Tüketiciye dönük web uygulaması **yok**. Panelin "Mobil ve saat" sayfası ve tek dosyalık `Piko-Onizleme.html` yalnız önizlemedir. |
| Mobil | Expo uygulaması, 3 sekme: Yakınımda, Listem, Alarmlar. **Hiçbir cihazda ya da simülatörde açılamadı.** Bu yüzden bu sütunda "Çalışıyor" yazmıyor. |
| Saat | Ayrı saat uygulaması **yok**. Mobilin ve panelin içinde çizilmiş bir önizleme var. |
| AI | Python servisi: metin benzerliği ve kural motoru. Dil modeli kullanmıyor. |

---

## 1. Katalog ve fiyat

| Özellik | Backend | Admin | Web | Mobil | Saat | AI |
|---|---|---|---|---|---|---|
| Katalog okuma (şube, ürün, yayındaki fiyat) | Çalışıyor | Çalışıyor | Önizleme | Kodda var | — | Çalışıyor; ama kataloğu veritabanından değil `seed.json`'dan okur |
| Ürün arama | Eksik (sunucuda arama ucu yok) | Kodda var (teklif listesinde) | Önizleme | Kodda var | — | Çalışıyor (metinden ürün adayı) |
| Barkodla eşleştirme | — | Kodda var (AI stüdyosu) | — | Eksik (kamera yok) | — | Çalışıyor (testle) |
| Birim fiyat (kg, litre başına) | — | Eksik | Eksik | Kodda var | — | — |
| Fiyat tazeliği kuralı (24 saat) | Çalışıyor | Çalışıyor | Önizleme | Kodda var | — | Çalışıyor |
| Yeniden doğrulama ("hâlâ geçerli") | Eksik | Eksik | — | — | — | — |
| Fiyat geçmişi | Eksik | Eksik | Eksik | Eksik | — | — |
| Para birimi ve saat dilimi ayarı | Eksik (yalnız EUR) | Eksik (EUR sabit) | — | Eksik (`Europe/Berlin` sabit) | — | Eksik (yalnız EUR) |

## 2. Teklif yönetimi

| Özellik | Backend | Admin | Web | Mobil | Saat | AI |
|---|---|---|---|---|---|---|
| Teklif girme (tek tek) | Çalışıyor | Çalışıyor | — | — | — | — |
| İnceleme: yayımla, reddet, yayından kaldır | Çalışıyor | Çalışıyor | — | — | — | — |
| Eş zamanlı onayda tutarlılık | Çalışıyor | — | — | — | — | — |
| Fiyat akıl denetimi (sapma uyarısı) | Eksik | Eksik | — | — | — | — |
| İkinci kişi onayı | Eksik | Eksik | — | — | — | — |
| Yayından kaldırınca önceki fiyata dönüş | Eksik | Eksik | — | — | — | — |
| Teklif düzenleme, silme | Eksik | Eksik | — | — | — | — |
| İleri tarihli kampanya (`startsAt`) | Eksik | Eksik | — | — | — | Kodda var (alanı tanıyor) |
| Koşullu kampanya (2 al 1 öde, kupon) | Eksik | Eksik | — | Eksik | — | Eksik |
| Toplu içe aktarma (CSV, Excel) | Eksik | Eksik | — | — | — | — |
| İşlem geçmişi | Çalışıyor (yalnız teklif işlemleri; kişi ve fiyat yok) | Çalışıyor (okuma; süzgeç yok) | — | — | — | — |

## 3. Şube, ürün, zincir

| Özellik | Backend | Admin | Web | Mobil | Saat | AI |
|---|---|---|---|---|---|---|
| Şube listesi | Çalışıyor | Çalışıyor (salt okunur) | Önizleme | Kodda var | — | Çalışıyor (kendi kopyası) |
| Şube ekleme, düzenleme | Eksik | Eksik | — | — | — | — |
| Ürün ekleme, düzenleme | Eksik | Eksik | — | — | — | — |
| Zincir ve üyelik programı | Eksik (şube başına tek bayrak) | Eksik | — | Kodda var (şube bazında "üyeyim" tercihi) | — | Çalışıyor (üyelik listesini girdi alır) |
| Şube çalışma saatleri | Eksik | Eksik | — | Eksik | — | Eksik |
| Harita | — | Önizleme (çizim) | — | Eksik | — | — |

## 4. Liste ve sepet

| Özellik | Backend | Admin | Web | Mobil | Saat | AI |
|---|---|---|---|---|---|---|
| Alışveriş listesi (adetli) | Eksik (yalnız cihazda tutulur) | Önizleme (adetsiz) | Önizleme | Kodda var | — | — |
| Şube bazında sepet kıyası | — | Önizleme (denendi) | Önizleme | Kodda var | — | Çalışıyor (`/rank`) |
| Mesafe sınırı ve üyelik tercihi | — | Önizleme | Önizleme | Kodda var | — | Çalışıyor (girdi olarak) |
| Ortak (paylaşılan) liste | Eksik | Eksik | Eksik | Eksik | — | — |

## 5. Alarm ve bildirim

| Özellik | Backend | Admin | Web | Mobil | Saat | AI |
|---|---|---|---|---|---|---|
| Hedef fiyat alarmı kurma, durdurma | Çalışıyor (kimliksiz; ürün başına tek) | Çalışıyor | Önizleme | Kodda var | — | — |
| Alarm silme | Çalışıyor | Eksik | — | Kodda var (onay sormadan) | — | — |
| Alarmın çalıp çalmayacağına karar | Eksik (sunucu karar vermiyor) | Çalışıyor (kendi kuralı) | Önizleme | Kodda var (kendi kuralı) | — | Çalışıyor (kendi kuralı) |
| Bildirim metni taslağı | — | Çalışıyor | — | — | Önizleme | Çalışıyor |
| Anlık bildirim gönderme | Eksik | Eksik | — | Eksik | Eksik | — |
| Bildirim tercihleri (tür, sessiz saat, günlük sınır) | Eksik | — | — | Eksik | — | — |
| Aynı fırsat için tekrar bildirimini önleme | Eksik | — | — | Eksik | — | — |
| "Fiyat tutmadı" bildirimi | Eksik | Eksik | — | Eksik | — | — |

"Alarmın çalıp çalmayacağına karar" satırı üç ayrı uygulamadır ve aynı girdide ayrışır (ANALIZ Y2).

## 6. Konum

| Özellik | Backend | Admin | Web | Mobil | Saat | AI |
|---|---|---|---|---|---|---|
| Şube koordinatı | Kodda var (tabloda ve katalogda; hiçbir hesapta kullanılmıyor) | Eksik | — | Kodda var (tipte; kullanılmıyor) | — | Eksik |
| Gerçek konumdan mesafe | Eksik (mesafe sabit sütun) | — | — | Eksik | — | Eksik (mesafeyi `seed.json`'dan alır) |
| Konum izni akışı | — | — | — | Eksik (Android izinleri bilerek engelli) | — | — |
| Yaklaşma uyarısı (geofence) | Eksik | — | — | Eksik | Eksik | — |

## 7. Hesap, yetki, güvenlik

| Özellik | Backend | Admin | Web | Mobil | Saat | AI |
|---|---|---|---|---|---|---|
| Tüketici hesabı ya da cihaz kimliği | Eksik | Eksik | — | Eksik | — | — |
| Yönetici girişi | Çalışıyor (tek ortak anahtar; varsayılan kapalı; yalnız aynı bilgisayardan) | Kodda var (anahtar formu) | — | — | — | — |
| Yönetici hesapları, roller, çok etkenli giriş | Eksik | Eksik | — | — | — | — |
| Kişi bazlı işlem kaydı | Eksik | Eksik | — | — | — | — |
| Hız sınırı | Eksik | — | — | — | — | Eksik |
| Güvenlik başlıkları ve kaynak (`Origin`) denetimi | Çalışıyor | — | — | — | — | — |
| Kişisel veri: aydınlatma, izin kaydı, silme, dışa aktarma | Eksik | Eksik | — | Eksik | — | — |

## 8. Yapay zekâ

| Özellik | Backend | Admin | Web | Mobil | Saat | AI |
|---|---|---|---|---|---|---|
| Ürün adı eşleştirme (çekimser kalabilir) | Çalışıyor (aracı uç) | Çalışıyor | — | — | — | Çalışıyor |
| Teklif sıralama ve elenme nedeni | Çalışıyor (aracı uç) | Çalışıyor | — | — | — | Çalışıyor |
| Ölçüm (`evaluate.py`) | — | Eksik (panelde görünmüyor) | — | — | — | Çalışıyor (28 örnek; otomatik kapı değil) |
| Dil modeli | — | — | — | — | — | Eksik (belgeler kural tabanlı başlamayı öneriyor) |

## 9. İşletim

| Özellik | Backend | Admin | Web | Mobil | Saat | AI |
|---|---|---|---|---|---|---|
| Sağlık ucu | Çalışıyor (`/health`) | Eksik (servis durumu ekranı yok) | — | — | — | Kodda var (`/health`) |
| Arka plan işleri, kuyruk | Eksik (hiç yok) | Eksik | — | — | — | — |
| Veritabanı göçü (ileri ve geri) | Eksik (yalnız ilk kurulum) | — | — | — | — | — |
| Yedekleme, geri yükleme | Eksik (depoda düzen görülmedi) | — | — | — | — | — |
| Çevrimdışı kullanım | — | Önizleme (`Piko-Onizleme.html`; yalnız ilk ekranı görüldü) | — | Kodda var (gömülü örnek veriyle); API modunda önbellek Eksik | — | — |
| Dil (TR ve EN) | — | Eksik (yalnız TR) | — | Eksik (yalnız TR) | — | Eksik (yalnız TR) |

---

## Sayılar

**API ve panel (yönetim paneli kuralı):** API'de 11 işlem var. Panel 7'sini kullanıyor, 3'ü bilerek panel dışı, 1'i eksik.

| İşlem | Kim kullanıyor | Panelde |
|---|---|---|
| `GET /health` | İzleme | Panel dışı |
| `GET /api/catalog` | Mobil | Panel dışı (panel aynı veriyi `state` ile alır) |
| `GET /api/alerts` | Mobil | Panel dışı (panel alarmları `state` içinde alır) |
| `POST /api/alerts` | Mobil, panel | Kullanılıyor |
| `DELETE /api/alerts/{id}` | Mobil | **Eksik** |
| `GET /api/admin/state` | Panel | Kullanılıyor |
| `POST /api/admin/offers` | Panel | Kullanılıyor |
| `POST /api/admin/offers/{id}/review` | Panel | Kullanılıyor |
| `POST /api/admin/match` | Panel | Kullanılıyor |
| `POST /api/admin/rank` | Panel | Kullanılıyor |
| `POST /api/admin/draft` | Panel | Kullanılıyor |

**Arka servisler:** Tek arka servis Python AI servisi. Durumu panelde görünmüyor. Kuyruk, işleyici ve zamanlanmış görev yok.

**Özet:**

- Bugün uçtan uca çalışan tek akış: panelden teklif gir, onayla, katalogda gör.
- Ürünün adındaki iki şey, yakınlık ve bildirim, hiçbir platformda yok.
- Saat sütununda çalışan hiçbir şey yok; hepsi çizim.
- Mobil sütunundaki her "Kodda var" cihazda görülünce yeniden değerlendirilmeli (PROJE_PLANI F4-1).

Bu envanter her plan adımı kapandığında güncellenir.
