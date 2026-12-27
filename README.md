# Piko · Yakındaki market indirimleri

Bir şubenin bildirdiği fiyatı inceleyip yayımla. Ardından aynı ürünün sepeti ve akıllı saat önizlemesini nasıl değiştirdiğini gör. Örnekte Berlin’de dört kurgusal şube, 12 ürün, 47 fiyat kaydı ve dört alarm var. Piko çalışma adıdır.

## GitHub'dan kurulum

Depoyu çek ve klasöre gir. Aşağıdaki bölümlerde `piko` klasörü denen yer burasıdır.

```sh
gh repo clone metinemredonmez/Piko
cd Piko
node -v
python3 --version
```

Node.js 24.3 veya üzeri bir 24.x sürümü ve Python 3.11+ gerekir. Node 20 ile `npm test` kalır, çünkü `node:sqlite` o sürümde yok. nvm kullanıyorsan `nvm install 24 && nvm use 24` yeterli.

| Ne için | Komut | Ek kurulum |
| --- | --- | --- |
| Servisleri açmak | `npm start` | Yok |
| Backend ve panel testleri | `npm test` | Yok |
| AI servisi testleri | `python3 -B -m unittest discover -s ai-service/tests` | Yok |
| Mobil testler ve tip kontrolü | `npm --prefix mobile ci && npm --prefix mobile run verify` | İnternet |
| Paneli yeniden derlemek | `npm --prefix admin ci && npm run build:admin` | İnternet |

Çalışmak için `.env` dosyası gerekmez; her ayarın varsayılanı vardır. Ayar adları [`.env.example`](.env.example) ve [`mobile/.env.example`](mobile/.env.example) dosyalarında durur. Kökteki değişkenleri sunucu bir dosyadan okumaz; komutun önüne yazılır ya da kabukta `export` edilir.

Depoda durmayan ve yeniden üretilen klasörler: `mobile/node_modules`, `admin/node_modules`, `mobile/dist` ve ilk `npm start` ile oluşan yerel veritabanı `backend/data`.

## Hemen dene

**Kurulumsuz** — `Piko-Onizleme.html` dosyasını tarayıcıda aç. Yönetim, telefon ve saat akışları aynı sekmede çalışır. Dosya sabit bir örnek zamanı kullanır. Tarayıcı izin verirse değişiklikleri yerel bellekte tutar. Eşleştirme JavaScript ile sadeleştirilmiştir. Bu dosya kendi verisini kullanır.

**Birbirine bağlı servisler** — Node.js 24.3 veya üzeri bir 24.x sürümü, npm ve Python 3.11+ ile ZIP’ten çıkan `piko` klasöründe Terminal aç.

```sh
npm start
```

[Paneli aç](http://127.0.0.1:4100/). Python servisi 8100 portunda başlar. API, SQLite ve derlenmiş panel 4100 portunu kullanır. İlk deneme için ek bir paket kurulumu veya AI anahtarı gerekmez. Ctrl+C ile servisleri durdur. macOS’ta `node -v` ve `python3 --version` ile sürümlere bakabilirsin.

Veritabanı ilk çalıştığında örnek fiyatların zamanları bugüne taşınır. Kalıcı verilerin süresi dolduysa veya değişiklikleri saklamayacaksan sunucuyu durdurup `PIKO_DB=:memory: npm start` ile temiz, geçici bir oturum aç. Kalıcı dosya korunur. Başka port gerekirse `PIKO_PORT=4200 PIKO_AI_PORT=8200 npm start` kullan.

## İlk kabul denemesi

1. Yeni oturumda **Mobil ve saat → Listem** ekranına git. 1,5 km sınırı ve üyelik olmadan kahve, yulaf sütü ve yoğurt Linden Markt’ta 8,94 €, Nordkorb’da 9,07 € tutar. Kiez Frisch’te liste eksiktir.
2. **Yönetim → Genel bakış → Yeni teklif** yolunu izle. Kora filtre kahve 250 g, Linden Markt, 4,50 € ve stokta seçeneklerini koru. **İncelemeye ekle** düğmesine bas. Onay öncesinde sepet aynı kalır.
3. Yeni kaydı incele. “Şube etiketini doğruladım” yazıp yayımla. İşlem geçmişinde gerekçeyi ve önceki kaydın kapanışını kontrol et.
4. Telefon önizlemesinde listeyi yeniden aç. Toplam **8,64 €** olmalı. 30 sent, aynı mağazadaki fiyat değişimidir. İkinci tam sepetle arasındaki fark 43 senttir.
5. **AI stüdyosu** içinde `Kora Filterkaffee 250 g` ve `Kora Filterkaffee` metinlerini karşılaştır. Paket belirsizliğini ve alarm taslağının hangi koşullarda engellendiğini incele.

## Mobil uygulamayı çalıştır

İlk terminal açık kalsın. İkinci terminalde `piko` klasöründen başla. Bağımlılıklar için internet gerekir.

```sh
cd mobile
npm ci
npm start
```

Bu komut Expo’yu gömülü örnek veriyle başlatır. iOS Simulator ve Xcode hazırsa aynı panelden yönetilen veriyi görmek için son komut yerine `EXPO_PUBLIC_API_URL=http://127.0.0.1:4100 npm run ios` kullan. Android Studio emülatöründe `EXPO_PUBLIC_API_URL=http://10.0.2.2:4100 npm run android` seç. Mobilde aşağı çekerek fiyatları yenile. Gerçek telefon için [bağlantı yönergelerini](mobile/README.md) izle.

## Dosya rehberi

| Bölüm | İçerik |
| --- | --- |
| [Yönetim paneli](admin/README.md) | React kaynakları, etkileşimli telefon ve saat önizlemesi, bileşenler ve derleme |
| [REST servisi](backend/README.md) | Node.js, [OpenAPI](backend/openapi.json), [SQLite şeması](backend/schema.sql), onay ve denetim kayıtları |
| [AI servisi](ai-service/README.md) | Yerel metin benzerliği, barkod ve gramaj denetimi, teklif sıralaması, şablonla alarm metni |
| [Mobil](mobile/README.md) | Expo, React Native, TypeScript, liste, şube kıyası, fiyat alarmı, saat görünümü |
| [Ortak veri sözleşmesi](contract.md) | İstekler, veri alanları ve karar sınırları |
| [Tasarım rehberi](docs/Tasarim.md) | Uluslararası ürünlerden tasarım kararlarına geçiş, ekran durumları, [tasarım değerleri](docs/design-tokens.json) |
| [Pilot mimarisi](docs/Canliya-Gecis.md) | İzinli veri, rol ve kullanıcı ayrımı, bildirim altyapısı, hata ve geri alma senaryoları |
| [Dünya araştırması](docs/Dunyada-Market-Indirim-Uygulamalari.pdf) | Ürün kıyasları, veri kaynakları, farklılaşma ve kaynak bağlantıları |

## Geliştirme ve test

Aşağıdaki komutlar `piko` kökünden çalışır. İlk üç komut için ek bağımlılık gerekmez. Mobil bağımlılıklarını kurduysan `npm --prefix mobile run verify` ile testleri ve tip kontrolünü çalıştır.

```sh
npm test
python3 -B -m unittest discover -s ai-service/tests
python3 -B ai-service/evaluate.py
```

React kaynaklarını düzenlemek için `npm --prefix admin ci` ve ardından `npm run build:admin` çalıştır. Derleme hem sunucudaki paneli hem tek dosyalık HTML’yi günceller. Örnek verinin kaynağı `fixtures/seed.json` dosyasıdır. Değişiklikten sonra paneli derle, yeni geçici oturum aç ve Expo’yu yeniden başlat.

## Kullanım sınırı

Bu sürüm tek kullanıcı için yerel bir geliştirme şablonudur. Şubeler, konumlar, stoklar ve fiyatlar örnektir. Gerçek market bağlantısı, konum takibi, işletim sistemi bildirimi ve bağımsız saat uygulaması sonraki aşamadadır. Mobil ve panel liste tercihleri cihazda tutulur. API modundaki alarmlar aynı örnek kullanıcıya aittir. Servisleri herkese açık ağa açma. Mobil paketleme kontrolleri fiziksel cihaz testinin yerini tutmaz.
