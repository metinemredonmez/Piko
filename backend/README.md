# Piko · Yerel fiyat ve alarm API’si

Bu örnek Berlin Mitte’de dört kurgusal marketin tekliflerini tek bir demo kullanıcısı için yönetir. Fiyatlar sentetiktir. Uygulama gerçek mağazalardan veri almaz ve telefona ya da saate bildirim göndermez. Bildirim metni üretmek için yerel Python servisini kullanır.

## İlk çalıştırma

Node.js 22.13 veya daha yeni bir sürüm gerekir. HTTP ve SQLite desteği Node.js ile gelir. Backend için paket kurulumu gerekmez. Bazı sürümlerde `node:sqlite` için deneysel özellik uyarısı görebilirsiniz.

Proje kökünde çalıştırın.

```sh
node backend/server.mjs
```

[Yönetim panelini açın](http://127.0.0.1:4100/). [Kataloğu](http://127.0.0.1:4100/api/catalog) ve [servis durumunu](http://127.0.0.1:4100/health) tarayıcıdan da inceleyebilirsiniz. Backend, paketteki derlenmiş `admin/` dosyalarını sunar.

Eşleştirme, sıralama ve bildirim taslağı için ikinci terminalde çalıştırın.

```sh
python3 ai-service/server.py
```

AI servisi olmadan katalog, alarm ve teklif yönetimi çalışır. Analiz istekleri servis kapalıysa veya 3,5 saniye içinde yanıt vermezse 503 döner. Kullanıcının yönetim anahtarı AI servisine iletilmez.

## Yerel ayarlar

| Değişken | Varsayılan | İşlev |
| --- | --- | --- |
| `PIKO_HOST` | `127.0.0.1` | Yalnızca bu bilgisayardan erişim. Yerel ağ testi için `0.0.0.0` seçilebilir. |
| `PIKO_PORT` | `4100` | API ile panel aynı portu kullanır. |
| `PIKO_ADMIN_TOKEN` | Boş | Doluysa `/api/admin/*` uçları `Authorization: Bearer <anahtar>` bekler. |
| `PIKO_DB` | `backend/data/piko.sqlite` | Özel dosya yolu veya geçici kullanım için `:memory:`. Göreli özel yol komutun çalıştığı klasöre göre çözülür. |
| `PIKO_AI_URL` | `http://127.0.0.1:8100` | Python servisinin adresi. |

Fiziksel telefonla test için yalnızca güvendiğiniz özel ağda aşağıdaki komutu kullanın. Örnekteki değişkene kendi geçici anahtarınızı verin. Aşağıdaki örnek macOS ve Linux içindir.

```sh
export PIKO_ADMIN_TOKEN="$(node -e 'console.log(require("node:crypto").randomUUID())')"
printf '%s\n' "$PIKO_ADMIN_TOKEN"
PIKO_HOST=0.0.0.0 PIKO_DB=:memory: node backend/server.mjs
```

Anahtarı yalnızca bu bilgisayarda açılan panele girin. Telefonda `EXPO_PUBLIC_API_URL` değerini bilgisayarın yerel IP adresine göre örneğin `http://192.168.1.20:4100` yapın. Android emülatöründen ana makineye erişim için çoğunlukla `http://10.0.2.2:4100` kullanılır. Anahtarı mobil pakete eklemeyin.

Yerel ağ modunda anahtar zorunludur. Yönetim paneli ve özel uçlar yine yalnızca aynı bilgisayardaki `127.0.0.1` veya `localhost` adresinden erişilebilir. Aynı ağdaki cihazlar ortak demo alarmlarını okuyabilir, düzenleyebilir ve silebilir. Bu örneği internete açmayın. Test bitince Ctrl+C ile sunucuyu durdurun.

## Teklifin yaşam döngüsü

1. İlk açılışta `fixtures/seed.json` SQLite’a bir kez aktarılır. Örnek zamanlar başlangıç anına kaydırılır. Yeniden başlatmada teklifler otomatik olarak yenilenmez.
2. Yeni teklif `pending` olarak kaydedilir. Fiyatlar tam sayı EUR cent’tir. Örneğin 480, 4,80 € anlamına gelir. Tarihler UTC ve ISO 8601 biçimindedir.
3. Yönetici bir gerekçeyle teklifi yayımlar veya kapatır. Bir şube ve ürün için tek yayın bulunabilir. Yeni teklif onaylanınca önceki yayın aynı veritabanı işlemi içinde kapatılır. `superseded` kaydı bu değişikliği belirtir.
4. Fiyatın gözlem saati `updatedAt`, işlemin saati `audit.at` alanında tutulur. Onay işlemi fiyatı güncel hale getirmez. Gözlem saati gelecekteyse, gözlem en az 24 saatlikse veya aynı şube ve ürün için daha yeni bir fiyat yayındaysa onay 409 döner. Önceki yayın korunur.
5. Katalog süresi dolmamış, yayımlanmış ve son 24 saatte gözlenmiş teklifleri gösterir. Üyelik gerektiren, stokta olmayan ve stoğu bilinmeyen kayıtlar bu bilgilerle döner. Teklif fiyatı ile normal fiyat eşitse şube fiyatı katalogda görülebilir. Analiz servisi indirim sıralaması ve bildirim taslağı için fiyat avantajı, geçerli stok ve kullanıcı koşullarını ayrıca denetler.

Bir gün sonra ilk örnekler katalogdan kalkar. Yeni fiyat girerek devam edebilir veya mevcut veritabanını koruyarak geçici bir oturum başlatabilirsiniz.

```sh
PIKO_DB=:memory: node backend/server.mjs
```

## API denemesi

Aşağıdaki komutlar yerel, anahtarsız çalıştırma içindir. Tam istek ve yanıtlar [OpenAPI 3.1 belgesinde](openapi.json) bulunur.

```sh
curl -sS http://127.0.0.1:4100/api/catalog

curl -sS http://127.0.0.1:4100/api/alerts \
  -H 'Content-Type: application/json' \
  -d '{"productId":"p1","targetCents":500,"radiusM":1500,"enabled":true}'

curl -sS http://127.0.0.1:4100/api/admin/match \
  -H 'Content-Type: application/json' \
  -d '{"text":"Kora Filterkaffee 250 g"}'
```

| Yöntem ve yol | Sonuç |
| --- | --- |
| `GET /health` | API durumunu döndürür. |
| `GET /api/catalog` | Güncel teklifler, ürünler ve mağazalar. |
| `GET /api/alerts` ve `POST /api/alerts` | Alarm listesi ve ürün başına tek kayıt. Yeniden kaydetme alarm kimliğini korur. |
| `DELETE /api/alerts/{id}` | Silmede boş 204 yanıtı. |
| `GET /api/admin/state` | Tüm teklifler, alarmlar ve en yeniden en eskiye işlem geçmişi. |
| `POST /api/admin/offers` | İncelenecek teklif oluşturur ve 201 döner. |
| `POST /api/admin/offers/{id}/review` | `published` veya `rejected` durumu ve zorunlu gerekçe. |
| `POST /api/admin/match` | Barkod veya metinle ürün eşleştirme. |
| `POST /api/admin/rank` | Sıralanmış teklifler ve elenme gerekçeleri. |
| `POST /api/admin/draft` | Bildirim uygunluğu ve metin önizlemesi. |

JSON gövdesi sınırı backend için 1 MiB, Python analiz servisi için 512 KiB’dir. Hatalar `{"error":"Türkçe açıklama"}` biçimindedir. Geçersiz girdide 400, hatalı yönetim anahtarında 401, yetkisiz kaynaktan erişimde 403, eksik kayıtta 404, durum çakışmasında 409, aşırı büyük gövdede 413 ve yanlış içerik türünde 415 döner.

## Testler ve dosyalar

```sh
node --test backend/test/*.test.mjs
```

Testler yerel geçici portları, bellekteki SQLite veritabanlarını ve kendiliğinden temizlenen bir test dosyasını kullanır. Python servisini başlatmak gerekmez. Testler kayıtların kalıcılığını, teklif geçişlerini, hata yanıtlarını, AI aracısını, OpenAPI başvurularını ve örnek istekleri denetler. Gerçek dağıtım için kullanıcı bazlı kimlik doğrulama, veri ayrımı, yetki yönetimi ve güvenli ağ erişimi ayrıca tasarlanmalıdır.

| Dosya | Sorumluluk |
| --- | --- |
| `server.mjs` | Ortam ayarları ve sunucu yaşam döngüsü |
| `app.mjs` | HTTP uçları, yönetim erişimi, statik dosyalar ve AI aracısı |
| `repository.mjs` | SQLite işlemleri ve örnek veri aktarımı |
| `schema.sql` | Tablo kısıtları, ilişkiler ve indeksler |
| `validation.mjs` | Girdi doğrulama ve hata türü |
| `openapi.json` | İstekler, yanıtlar, modeller ve örnek gövdeler |
