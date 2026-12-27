# Piko — Proje planı

**Tarih:** 27 Aralık 2026 · **Sürüm:** `6182afe` · **Durum:** öneri, onay bekliyor

Bu plan [ANALIZ.md](ANALIZ.md) bulgularına ve [KARARLAR.md](KARARLAR.md) içindeki önerilere göre yazıldı. Kararlar değişirse ilgili adımlar değişir. `docs/Canliya-Gecis.md` içindeki pilot mimarisi de öneridir; çelişmediği yerde ona uydum.

## Sıra

**Backend → AI servisi → Web (yönetim paneli) → Mobil.** Mobil en sonda ve doğrudan API'yi kullanır; kendi kural kopyasını taşımaz. Aceleye getirilmez, aşama aşama ilerler.

Bu sıra, tur içinde yazdığın kısa mesajdan benim çıkardığım sıradır. Yanlış okuduysam düzelt.

Bu sıranın bir sonucu var: kalıcı kuralına göre bir özellik API ucu, panel ekranı, örnek veri, metin ve test birlikte olmadan bitmiş sayılmaz. Backend adımları bu yüzden "Backend tamamlandı, panel ekranı F3'te" diye kapanır; özellik ancak panel karşılığı bitince "bitti" olur. Eşleme en altta.

## Adımların ortak kuralları

- Her adım tek başına test edilebilir ve kendi kabul ölçütüyle kapanır.
- Her adım testleriyle gelir: olumlu, olumsuz ve yetkisiz deneme.
- Süreler tek geliştirici için iş günü tahminidir, ölçüm değildir.
- "Hazır kod" sütunundaki H-xx kimlikleri ANALIZ §11'dedir. Alınan kod güvenlik kontrolünden ve testten geçer; kaynağı karar kaydına yazılır.
- Her aşama sonunda: envanter güncellenir, 15 soruluk rapor verilir, yapılan ekranlar gerçekten açılıp gezilir.

## Özet

| Aşama | İçerik | Tahmini süre |
|---|---|---|
| F0 | Kararlar ve güvenlik ağı | 6 gün ve senin kararların |
| F1 | Backend | 40–50 gün |
| F2 | AI servisi | 9–11 gün |
| F3 | Web: yönetim paneli | 27–32 gün |
| F4 | Mobil | 19–23 gün (yaklaşma uyarısı hariç) |
| F5 | Pilot | Saha takvimine bağlı |
| **Toplam** | | **yaklaşık 100–125 iş günü** |

**Ara hedef — sessiz pilot:** F1 ve F3'ün çekirdeği bitince (aşağıda ◆ ile işaretli adımlar), mobil olmadan başlayabilir. Operatör panelden gerçek fiyat girer, ertesi gün rafta ve kasada doğrular. Kimseye bildirim gitmez. Pilotun asıl sorusu ("gösterdiğimiz fiyat tutuyor mu?") böylece mobil beklenmeden ölçülür.

---

## F0 — Kararlar ve güvenlik ağı

Amaç: kod değişmeden önce, değişikliklerin neyi bozduğunu gösterecek testler yerinde olsun.

| No | Adım | Kabul ölçütü | Süre | Bulgu |
|---|---|---|---|---|
| F0-1 | Kararlar K-01 … K-06 (senin işin) | KARARLAR.md karar kaydında her biri tarih ve seçimle yazılı. | — | — |
| F0-2 | Node sürümünü sabitle | README, `package.json` ve sürüm dosyası aynı sürümü söyler. Node 20 ile `npm test` anlaşılır bir "Node 24.3 ya da üzeri gerekli" mesajıyla durur. Node 24'te 21 testin 21'i geçer. | 0,5 | ANALIZ §2 |
| F0-3 | Sürekli denetim (CI) | Her itmede dört test takımı ve `evaluate.py` çalışır. Bilerek bozulan bir test hattı kırmızıya çevirir. `evaluate.py` eşik altında sıfırdan farklı kodla çıkar. | 1 | Y6 |
| F0-4 | Ortak kural örnekleri | Bu turdaki 21 girdi ve beklenen sonuçlar tek dosyada. Mobil, panel ve Python aynı dosyayı okur. Ayrışan 8 durum test çıktısında görünür (şimdilik kırmızı; F1-12 ve F2-2'de yeşile döner). | 1 | Y2 |
| F0-5 | Güvenlik sınırı testleri | Testlerin yakalamadığı 8 bozma için test yazılır. Bozma betiği depoya eklenir; 27 bozmanın 27'si yakalanır. | 1,5 | Y6 |
| F0-6 | Tam rakip kıyası | Dünyadan en az 8, Türkiye'den en az 4 ürün. İki liste. Her "onlarda var, bizde yok" maddesi bir adıma bağlı. `PAZAR_ARASTIRMASI.md` yazılır. | 1,5 | E-27 |
| F0-7 | Fiyat kaynağı yazışmaları (senin işin) | TÜBİTAK BİLGEM'e yazılı başvuru gönderildi. Bir iki marketle görüşüldü. Tarihler ve yanıtlar karar kaydında. | — | K-03 |
| F0-8 | Belge temizliği | Çift PDF teke iner. Eksik MVP planı PDF'i için K-10 uygulanır. | 0,25 | ANALIZ §6 |

---

## F1 — Backend

Her adım API testleriyle kapanır. ◆ işaretliler sessiz pilot için gereken çekirdektir.

| No | Adım | Kabul ölçütü | Süre | Bulgu · Hazır kod |
|---|---|---|---|---|
| F1-1 ◆ | Veritabanı ve göç düzeni (K-02'ye göre) | Boş veritabanında ileri göç çalışır, mevcut 21 test geçer. Geri göç şemayı önceki haline döndürür. İkisi de CI'da. | 2–3 | O1 · H-10 |
| F1-2 ◆ | Şema v2 | Para birimi ve saat dilimi veriden gelir. Zincir, üyelik programı, `startsAt`, `observedAt`, `createdBy`, `superseded` durumu ve fiyat geçmişi tablosu var. Aynı barkodla ikinci ürün 409 döner. Göç ileri ve geri veri kaybetmez. | 3–4 | O1, K2, K4 · H-12 |
| F1-3 ◆ | Yönetici hesapları, oturum, TOTP, roller | Oturumsuz her yönetim isteği 401. İzleyici rolü yazamaz (403). Art arda hatalı girişte gecikme ve kilit. TOTP'siz yönetici giremez. Adres denetimi (`localOnly`) kalkar, yerini kimlik alır. `ROL_YETKI_MATRISI.md` yazılır. | 5–7 | Y3 · H-03, H-04 |
| F1-4 ◆ | Kişili denetim kaydı | Her yazma işleminde kişi, önceki ve sonraki değer kayıtlı; alarm değişiklikleri dahil. Kayıt aynı veritabanı işleminde yazılır: işlem geri alınırsa kayıt da oluşmaz. | 1,5 | Y3 · H-04 |
| F1-5 | Tüketici kimliği (K-06'ya göre) | Belirteçsiz alarm isteği 401. Yenileme belirteci ikinci kez kullanılırsa bütün aile iptal olur. | 3–4 | K1 · H-01, H-02 |
| F1-6 | Kişiye ait alarmlar | A kullanıcısı B'nin alarmını okuyamaz, değiştiremez, silemez (404). İki kullanıcı aynı ürüne ayrı hedef koyabilir. Kullanıcı başına alarm üst sınırı var. | 1,5–2 | K1 |
| F1-7 ◆ | Zincir, şube ve ürün uçları | Eklenen şube ve ürün katalogda görünür. Teklifi olan ürün silinmez, arşivlenir. Hatalar alan bazında döner. | 3 | K3 |
| F1-8 | Toplu içe aktarma | 100 satırlık dosyada 3 hatalı satır önizlemede işaretlenir. Onaylanınca 97 kayıt incelemeye düşer. Aynı dosya ikinci kez yüklenince çift kayıt oluşmaz. | 2–3 | K3 · H-11 |
| F1-9 ◆ | Fiyat akıl denetimi ve ikinci göz (K-08'e göre) | 999,99 → 0,01 girişi "ikinci onay gerekli" diye işaretlenir ve giren kişi yayımlayamaz. Eşik üstü sapmada yanıt uyarı alanı taşır. | 2 | K2 |
| F1-10 ◆ | Yerine geçme ve geri alma | Yeni fiyat yayımlanınca eski `superseded` olur. Yenisi yayından kaldırılınca eski, hâlâ geçerliyse kendiliğinden yayına döner; değilse dönmez ve nedeni kayıtta yazar. | 1,5 | K2 |
| F1-11 ◆ | Gözlem zamanı ve yeniden doğrulama (K-12'ye göre) | "Yeniden doğrula" yeni kayıt açmadan gözlem zamanını yeniler ve kişiyi kaydeder. Toplu doğrulama var. Sahte saatle 25. saatte: doğrulanmış teklif görünür, doğrulanmamış "eski" işaretiyle döner. | 2 | K4 |
| F1-12 | Tek karar noktası (K-04'e göre) | Katalog her teklif için `eligible` ve `reasonCode` döndürür. F0-4 dosyasındaki bütün durumlar sunucuda geçer. 4,50 = 4,50, hedef 5,00 → "hedef" alarmı çalar. "İndirim" alarmı 10 günlük geçmişe bakar. | 3 | Y1, Y2 |
| F1-13 | Konum verisi | Sabit `distanceM` ve `walkMin` API'den kalkar; şube koordinatı döner. İstek kayıtlarında kullanıcı konumu yoktur. | 1 | K5 |
| F1-14 ◆ | Hız sınırı ve kota | Sınır aşılınca 429 ve `Retry-After`. Hatalı giriş sayacı ayrıdır. Bu turdaki 300 art arda istek denemesi artık kesilir. | 1–2 | Y4 · H-09 |
| F1-15 | Bildirim altyapısı (K-07'ye göre) | Cihaz belirteci kaydı, bildirim işi tablosu, işleyici. Aynı fırsat iki kez yayımlanınca tek iş oluşur. İzin kapalıysa iş oluşmaz. Teklif geri çekilince bekleyen iş iptal olur. Sessiz saat ve tür bazlı izin var. Sağlayıcı deneme modunda uçtan uca test geçer. | 5–6 | K5 · H-05, H-06 |
| F1-16 | Kişisel veri uçları | "Hesabımı sil" sonrası kullanıcıya ait alarm, cihaz ve iş kalmaz. "Verimi indir" çalışır. İzin kaydı tutulur. | 1,5 | O5 · H-02 |
| F1-17 ◆ | Üretim profili ve dağıtım | Bu turdaki vekil denemesi tekrarlanır: iki ayarda da kimliksiz yönetim isteği 401. HTTPS arkasında tarayıcıdan yazma çalışır. Geliştirme kolaylığı açıkken üretim profili başlamaz. Yedekten geri yükleme bir kez denenir ve yazılır. | 2–3 | Y5 |
| F1-18 ◆ | Sözleşme ve uç envanteri | OpenAPI ve `contract.md` güncel. Bir betik her ucun panelde kullanıldığını ya da "panel dışı" işaretlendiğini denetler; CI'da çalışır. `ADMIN_KAPSAMI.md` yazılır. | 1 | O3 |

---

## F2 — AI servisi

| No | Adım | Kabul ölçütü | Süre | Bulgu |
|---|---|---|---|---|
| F2-1 ◆ | Katalog veritabanından | Panelden eklenen ürün, servis yeniden başlatılmadan eşleştirmede aday olur. `seed.json` okuması kalkar. | 1 | K3 |
| F2-2 | Uygunluk kuralı tek kaynaktan | Sıralama ve taslak, uygunluğu sunucunun kararından alır. F0-4'teki 8 ayrışma kapanır. | 1,5 | Y2 |
| F2-3 | Türkçe eşleştirme ve ölçüm kümesi (K-01 İstanbul ise) | Türkçe harf kuralları (İ, ı), birim yazımları (gr, kg, lt, "6'lı") ve marka sözlüğü. İzinli kaynaktan en az 200 elle etiketli ürün satırı; geliştirme ve sınama kümesi ayrı. Yanlış otomatik kabul 0; çekimserlik oranı raporlanır. | 4–6 | Y6, E-19 |
| F2-4 | Ölçüm kapısı ve sürüm | `evaluate.py` eşik altında sıfırdan farklı çıkar. Her karar kural sürümünü taşır. | 0,5 | Y6 |
| F2-5 | Bildirim metni tek yerde | Panel ve sunucu aynı girdiye aynı metni üretir (bugün farklı). Fiyat, gramaj ve mesafe yalnız doğrulanmış alanlardan gelir. | 1 | Y2 |
| F2-6 | Servis sağlığı | AI servisi kapalıyken teklif onayı ve katalog çalışır; panelde "durdu" görünür. İsteklerde zaman aşımı var. | 1 | O3 |

Dil modeli bu aşamada yok (EKSIKLER S-07). İleride eklenirse AI-01, AI-02, AI-03 kontrolleri baştan uygulanır.

---

## F3 — Web: yönetim paneli

Mevcut 7 menü sayfası korunur; menüden sayfa çıkarılmaz.

| No | Adım | Kabul ölçütü | Süre | Bulgu |
|---|---|---|---|---|
| F3-1 ◆ | Panel kabuğu | Giriş, çıkış, oturum. Her sayfanın kalıcı adresi var; yenileyince aynı sayfa açılır. İzleyici rolünde yazma düğmeleri görünmez ve API de 403 döner. | 3 | O3, Y3 |
| F3-2 ◆ | Bağlantı hatası durumu | Sunucu kapalıyken içerik yerinde kalır, üstte "bağlantı yok, yeniden dene" şeridi çıkar, yarım form kaybolmaz. Yalnız 401'de giriş ekranı açılır. | 0,5 | O2 |
| F3-3 ◆ | Teklifler | Sunucu taraflı sayfalama, sıralama, süzgeç, dışa aktarma. Kalıcı adresli ayrıntı sayfası. İncelemede "şu an yayında → yeni" karşılaştırması ve sapma uyarısı. Yeniden doğrula ve geri al düğmeleri. Bu turdaki 999,99 / 0,01 senaryosu panelden tekrarlanır: uyarı çıkar, giren yayımlayamaz, geri alınca 4,80 döner. | 4 | K2, K4, O3 |
| F3-4 ◆ | Zincirler, Şubeler, Ürünler | Liste, ayrıntı, oluştur, düzenle, arşivle. İçe aktarma ekranı önizlemeyle. Yeni ürün seçilince teklif formu bilinen son fiyatı gösterir. | 4 | K3 |
| F3-5 | Alarmlar ve kullanıcılar | Alarmlar sayfası menüde kalır; kullanıcı bazında (takma kimlikle) alarm sayıları ve durumları görünür. Deneme kullanıcısı için alarm kurma ve silme çalışır. | 1,5 | K1, O3 |
| F3-6 | Bildirimler ve sistem durumu | Bildirim işleri listesi: durum, deneme sayısı, son hata; yeniden dene ve iptal. Sistem durumu: API, AI servisi, işleyici, sağlayıcı (bağlı mı, deneme mi). Anahtarın kendisi gösterilmez. | 3 | O3 |
| F3-7 ◆ | İşlem geçmişi | Kişi, önceki ve sonraki değer görünür. Tarih, kişi ve işlem süzgeci; dışa aktarma. | 1,5 | Y3 |
| F3-8 | Yöneticiler ve hesabım | Yönetici ekleme, rol verme, durdurma. Kendi hesabında TOTP kurulumu. | 2 | Y3 |
| F3-9 | Mobil ve saat önizlemesi | Sayfa kalır ve gerçek API verisini gösterir. "Önizleme" etiketi korunur. | 1 | — |
| F3-10 | Metin altyapısı ve erişilebilirlik (K-09'a göre) | Metinler anahtarlı. Soluk metin karşıtlığı 4,5:1 üstünde. Klavye ile bütün akış tamamlanır. Dar ekranda teklif tablosunda durum sütunu görünür. | 2–3 | ANALIZ §6, O3 |
| F3-11 | Uçtan uca testler | Tarayıcı testleri: giriş, teklif gir–onayla–geri al, ürün ekle, içe aktar, yetkisiz deneme. CI'da çalışır. | 3 | Y6 |
| F3-12 | Örnek veri | Yalnız geliştirme veritabanına yazılır (üç kilit). Her sayfa ve her durum en az bir satırla açılır. | 1,5 | — |
| F3-13 | Sayfa sayfa denetim | Bütün sayfalar açılır, formlar doldurulur, sonuç sayfa bazında raporlanır. | 1,5 | — |

---

## F4 — Mobil

Mobil doğrudan API'yi kullanır. Karar sunucudadır; mobil yalnız gösterir.

| No | Adım | Kabul ölçütü | Süre | Bulgu |
|---|---|---|---|---|
| F4-1 | Uygulamayı gerçekten gör (K-11'e göre) | Simülatörde ya da telefonda açılır. Üç sekmenin ve iki alt pencerenin ekran görüntüsü alınır. ANALIZ O4 maddeleri cihazda yeniden değerlendirilir. Bu adım öne çekilebilir. | 1 | O4 |
| F4-2 | Kural kopyasını kaldır | `mobile/src/domain.ts` uygunluğa karar vermez; sunucunun `eligible` ve `reasonCode` alanlarını gösterir. Gömülü örnek veri yalnız tanıtım modunda kalır. | 2 | Y2 |
| F4-3 | Cihaz kaydı ve oturum | İlk açılışta cihaz kaydolur. Belirteçler güvenli depoda durur. Oturum kendiliğinden yenilenir. | 1,5 | K1 |
| F4-4 | Çevrimdışı ve hata durumları | Ağ yokken soğuk açılışta son katalog "son güncelleme" bilgisiyle görünür. Hata durumunda içerik kaybolmaz. Alarm silme onay ister. | 2 | O4 |
| F4-5 | Konum (uygulama açıkken) | İzin istenmeden önce açıklama ekranı çıkar. Mesafe cihazda hesaplanır; konum sunucuya gitmez. İzin verilmezse bölge ya da şube elle seçilir. | 2,5 | K5 · H-07 |
| F4-6 | Bildirim | İzin ilk alarm kurulurken istenir. Fırsat bildirimi ile işlemsel bildirim ayrı açılıp kapanır. Sessiz saat ayarı var. Bildirime dokununca güncel kayıt açılır; teklif bittiyse bu yazılır. | 3 | K5, §8 |
| F4-7 | Yerelleştirme ve fiyat gösterimi (K-01'e göre) | Para birimi ve saat dilimi veriden gelir. "Berlin · Mitte" sabit metni kalkar. Son doğrulama zamanı ve "mağazadaki fiyat geçerlidir" uyarısı görünür. Birim fiyata göre sıralama var. | 2 | O1, O4 |
| F4-8 | Erişilebilirlik ve küçük ekran | Bütün dokunulabilir öğelerin etiketi ve rolü var. VoiceOver ve TalkBack ile üç ana akış tamamlanır. En küçük desteklenen ekranda taşma yok. | 2 | O4 |
| F4-9 | "Fiyat tutmadı" bildirimi | Kullanıcı bir fiyatı tek dokunuşla bildirir. Bildirim panelde ilgili teklifin yanında görünür. | 1 | E-26 |
| F4-10 | Yaklaşma uyarısı (yalnız K-05 onaylanırsa) | Önce iOS. En yakın uygun şubeler izlenir (20 sınırı). İzin geri alınınca izleme durur. Gerçek cihazda yürüyerek denenir. | 5–8 | K5 |
| F4-11 | Uçtan uca ve dağıtım | Panelde yayımlanan teklif gerçek telefonda bildirim olarak görünür. Kapalı test dağıtımı hazır. | 3 | — |

---

## F5 — Pilot

`docs/Canliya-Gecis.md` §8 ve §9 ile uyumlu.

| No | Adım | Kabul ölçütü |
|---|---|---|
| F5-1 | Hukuk metinleri | Aydınlatma metni, kullanım koşulları, bildirim izinleri. Bir avukat okudu. ANALIZ §8'deki "doğrulanacak" maddeler kapandı. |
| F5-2 | Sessiz pilot | Bir hafta boyunca fiyatlar girilir, rafta ve kasada kontrol edilir; kimseye bildirim gitmez. En az 100 karşılaştırılabilir kontrolün 98'i tutar (belgedeki öneri eşik). |
| F5-3 | Davetli cihaz testi | Belgedeki üç uçtan uca kabul denemesi geçer. İzin geri alındıktan sonra gönderim yok; bilinen tekrar bildirimi yok. |
| F5-4 | İzleme ve geri alma tatbikatı | Hatalı fiyat yayından çekilir, bekleyen bildirimler iptal olur, yedekten dönüş bir kez denenir. |
| F5-5 | Aşama sonu raporu | 15 soruluk rapor, güncel envanter, eksik denetimi. |

## F6 — Pilot sonrası

EKSIKLER bölüm B'deki maddeler (S-01 … S-17). Sıraları pilot sonuçlarına ve F0-6'daki tam kıyasa göre belirlenir.

---

## Backend adımlarının panel karşılığı

Bir özellik, iki sütun da bitince "bitti" sayılır.

| Backend | Panel |
|---|---|
| F1-3 Yönetici hesapları | F3-1, F3-8 |
| F1-4 Denetim kaydı | F3-7 |
| F1-5, F1-6 Kimlik ve alarmlar | F3-5 |
| F1-7, F1-8 Zincir, şube, ürün, içe aktarma | F3-4 |
| F1-9, F1-10, F1-11 Akıl denetimi, geri alma, yeniden doğrulama | F3-3 |
| F1-15 Bildirim | F3-6 |
| F2-6 AI servis sağlığı | F3-6 |
| F1-12 Tek karar noktası | F3-9 (önizleme aynı kararı gösterir) |
| F1-14, F1-17 Hız sınırı, dağıtım | F3-6 (sistem durumu) |

## İlk yapılacak iş

1. **Senin tarafında:** K-01, K-02 ve K-03. Bu üçü bütün backend aşamasını bekletiyor.
2. **Kod tarafında:** F0-3, F0-4 ve F0-5. Üçü de mevcut davranışı değiştirmez; yalnız test ekler. Böylece F1'deki her değişikliğin neyi bozduğu anında görülür. Kararları beklemeden başlanabilir.
3. Ardından F1-1.
