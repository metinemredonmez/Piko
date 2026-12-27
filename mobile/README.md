# Piko mobil

React Native ve Expo SDK 58 ile iOS ve Android için hazırlanmış Türkçe bir örnek uygulama. Berlin Mitte çevresindeki şubeler, uzaklıklar, ürünler ve fiyatlar kurgusaldır. Varsayılan modda hesap, sunucu, konum izni ve bildirim izni gerekmez. İşletim sistemine bildirim gönderilmez. Saat görünümü telefonun içindeki etkileşimli bir önizlemedir.

## Başlatma

Node.js 24.3+ (24 serisi) veya Node.js 22.13+ (22 serisi) ve npm kullan. Paket kökünde aşağıdakileri çalıştır.

```sh
cd mobile
npm ci
npm run verify
npm start
```

Expo Go’nun SDK 58 ile uyumlu bir sürümünde QR kodunu aç. Mac üzerinde Xcode ve iOS Simulator kuruluysa `npm run ios`, Android Studio emülatörü hazırsa `npm run android` kullanılabilir. Bağımlılıkların kurulumunda internet gerekir. Çevrimdışı demo, Piko veri servisine gereksinim duymaz. Geliştirme sırasında cihaz Metro sunucusuna erişebilmelidir.

`npm start` öncesinde `scripts/sync-fixture.mjs`, ortak `../fixtures/seed.json` içindeki yayındaki ve süresi geçmemiş teklifleri `src/demo.json` dosyasına taşır. Mobil klasörü ayrı taşınırsa mevcut gömülü kopyayı kullanır. Çevrimdışı örnek zaman 27 Aralık 2026, Berlin saatiyle 13.00 olarak sabittir.

## Yerel API ile deneme

Proje kökünde ayrı bir terminal aç ve `node backend/server.mjs` çalıştır. Mobil uygulama için ikinci terminalde aşağıdaki örneklerden cihazına uygun olanı seç. Komutları `mobile` klasöründen çalıştır.

```sh
# iOS Simulator
EXPO_PUBLIC_API_URL=http://127.0.0.1:4100 npm run ios

# Android Studio emülatörü
EXPO_PUBLIC_API_URL=http://10.0.2.2:4100 npm run android
```

Alternatif olarak `.env.example` dosyasını `.env.local` adıyla kopyala ve tek satıra sunucu kök adresini yaz. Adrese `/api` ekleme. Değeri değiştirdikten sonra Metro’yu yeniden başlat. Boş bırakırsan çevrimdışı veriye dönersin. Bu alan istemci paketinde okunabilir. Yönetim anahtarını buraya yazma.

Fiziksel cihazda USB hata ayıklama açıksa Android için `adb reverse tcp:4100 tcp:4100` ile ana makineye bağlanıp `http://127.0.0.1:4100` kullanabilirsin. Yerel ağ üzerinden test gerekiyorsa backend belgelerindeki LAN ayarlarını izle ve telefonda bilgisayarın yerel IP adresini kullan. Telefonun kendi `localhost` adresi bilgisayarı göstermez. Sürüm paketleri için TLS destekli bir API kullan. Yerel HTTP’yi engelleyen cihazlarda platform güvenliğini düşürme.

Katalog ve alarmlar açılışta veya sayfayı aşağı çektiğinde yenilenir. Ağ hatasında mevcut görüntü uyarıyla korunur. İlk yükleme başarısızsa yeniden deneme görünür. API modunda sunucu saatine göre süresi geçen teklifler 30 saniyelik aralıklarla elenir. Sunucu paylaşılan tek bir demo kullanıcısına aittir. Alarm düzenlemeleri aynı sunucuya bağlı tüm istemcileri etkiler. Alışveriş listesi, üyelik ve saat tercihleri cihazda AsyncStorage ile saklanır. Çevrimdışı alarmlar ve sunucu alarmları birbiriyle eşitlenmez.

## Üç dakikalık kontrol

1. **Yakınımda** ekranında `Hafermilch` yazarak yulaf sütünü bul. Sütü aç, şube fiyatlarıyla birim fiyatı incele. Kayıtlı alarmı 1,49 € ve 1 km yap. İndirimli fiyat hedefe eşitse de eşleşir. Normal fiyat hedeften düşük olsa bile alarm oluşturmaz. Sepet kıyasına normal fiyatlar da katılır.
2. **Listem** ekranında başlangıç listesi kahve, yulaf sütü ve yoğurt içerir. 1,5 km sınırında Linden Markt 8,94 €, Nordkorb 9,07 € gösterir. Kiez Frisch eksik ürünler nedeniyle toplam alamaz. Adedi artırıp geri azalt. Son adedi azalttığında ürün listeden kalkar.
3. Sağ üstteki filtrelerden **Kiez Frisch** üyeliğini aç. 9,50 € hedefli zeytinyağı alarmı artık 8,95 € tutarındaki üye fiyatıyla eşleşir. Üyeliği kapattığında eşleşme kalkar.
4. **Alarmlar** sekmesinde bir alarmı duraklat, tekrar aç, ardından adına dokunarak güncelle veya sil. Saatte gösterilen örnek özet zamanını değiştir. Bu seçenek gerçek zamanlama veya watchOS/Wear OS uygulaması değildir.
5. API modunda yönetim panelinde onayladığın yeni teklifi mobilde ekranı aşağı çekerek kontrol et.

Ürün karşılaştırması birebir ürün koduyla ve euro cent cinsinden tam sayılarla yapılır. Kilo, litre veya adet fiyatı yalnızca gösterim için yuvarlanır. Bilinmeyen veya tükenmiş stoklar, üye olunmayan şubelerin üye fiyatları, onay bekleyen, süresi dolan veya en az 24 saatlik kayıtlar alarm ve sepet hesabından elenir. Her alarmın kendi yarıçapı vardır. Ana filtre değiştirilince kayıtlı alarmlar değişmez. Sepetler aynı listedeki tüm adetlerle ve tek şubede kıyaslanır. Yol maliyeti hesaba katılmaz.

## Testler

- `npm test` temel kuralları denetler ve kardeş `backend` klasörü varsa bellekte ayrı bir SQLite sunucusu başlatıp gerçek HTTP üzerinden alarm ekleme, güncelleme, listeleme ve silmeyi sınar. Kullanıcı veritabanına dokunmaz.
- `npm run verify` örnek veriyi eşitler, testleri ve TypeScript denetimini çalıştırır.
- `npm run bundle` iOS ve Android için Metro üretim çıktısını `dist/` altına alır. Bu işlem imzalı IPA veya APK üretmez.
- Bu şablon telefon veya saat üzerinde ölçülmedi. Yayına geçmeden önce gerçek cihaz, büyük yazı, bağlantı kopması ve erişilebilirlik senaryolarını test et. Uygulama kimliklerini kendi kullanımına göre değiştir.
