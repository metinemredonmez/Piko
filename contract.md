# Ortak sözleşme

Tam istek ve cevap tipleri, hata kodları ve sınırlamalar [OpenAPI 3.1](backend/openapi.json) içinde. Verinin ilk hali [seed.json](fixtures/seed.json) içinde. Tüm tutarlar euro cent cinsinden tam sayıdır. `480` değeri 4,80 € olarak gösterilir. Zamanlar UTC, mesafeler metre, yürüyüş süreleri dakika birimindedir.

## Veri modelleri

| Varlık | Alanlar | İş kuralı |
| --- | --- | --- |
| Şube | id, name, area, distanceM, walkMin, lat, lng | Uzaklık ve yürüyüş önceden tanımlı |
| Ürün | id, name, brand, size, unit, barcode, aliases, category, icon | Her paket ayrı kimlik taşır. Birimler g, ml veya adet |
| Teklif | id, storeId, productId, priceCents, regularCents, source, membership, stock, status, updatedAt, endsAt | Aynı ürün ve şubede en fazla bir yayın |
| Alarm | id, productId, targetCents, radiusM, enabled | Örnek kullanıcı için ürün başına tek kural |
| İşlem | id, offerId, at, action, reason | Oluşturma, yayımlama, kapatma ve yerini yeni fiyatın alması izlenir |

## İstekler

JSON yanıtları doğrudan gelir. Hata gövdesinde `error` alanı bulunur. İstemci `GET /health` ile çalışırlığı kontrol edebilir.

| Yöntem ve yol | Kullanım |
| --- | --- |
| GET `/api/catalog` | Sunucu zamanı, şube, ürün ve güncel yayımlanmış fiyatlar |
| GET ve POST `/api/alerts` | Kuralları oku veya productId ile oluştur ve güncelle |
| DELETE `/api/alerts/{id}` | Alarmı sil. Başarı halinde HTTP 204 |
| GET `/api/admin/state` | Yayın dışındaki kayıtlar ve işlem geçmişi dahil panel durumu |
| POST `/api/admin/offers` | Yeni kaydı incelemeye al. Kimlik ve kayıt zamanını sunucu ekler |
| POST `/api/admin/offers/{id}/review` | `status` ve `reason` ile karar ver. Çakışmada 409 döner |
| POST `/api/admin/match` | Metin ve isteğe bağlı barkoddan ürün adayları, karar ve gerekçeler |
| POST `/api/admin/rank` | Ürünler, uzaklık, üyelikler, zaman ve tekliflerden sıralanmış sonuçlar ile elenme nedenleri |
| POST `/api/admin/draft` | Teklif, alarm, zaman ve üyeliklere göre uygunluk ve bildirim taslağı |

AI isteklerinin son üç yolu Python servisinin `/match`, `/rank` ve `/draft` yollarına iletilir. Servis kapanırsa API analize 503 döndürür. Teklif onayı ve katalog kullanımı devam edebilir.

## Karar sırası

1. Teklif `pending` olarak açılır. İnceleme sonucu `published` veya `rejected` olur. Yayımdan çekilen ya da yeni yayınla değiştirilen kayıt `rejected` durumuna geçer.
2. Gelecekteki, 24 saat veya daha eski, geçerlilik süresi geçmiş ya da mevcut yayından daha önce gözlenmiş bir teklif yayına alınamaz. İstemci zamanı eskiyse tekrar veri iste. Süre dolması arayüzde hesaplanır.
3. Bir yayın stok veya normal fiyat güncellemesi de taşıyabilir. `stock` değeri `yes` değilse veya üyelik gerektiği halde yoksa sepet ve alarm dışında bırak. Uzaklık sınırı dahildir.
4. Sepette ücreti tüm adetlerle çarp. Aynı şubede karşılanamayan satır varsa o şube tam sepet yarışına katılmaz. Farklı gramajları otomatik ikame etme.
5. Alarm için ayrıca `enabled`, doğru ürün, `priceCents <= targetCents` ve `priceCents < regularCents` aranır. Sıralama puanı bu kontrolleri geçersiz kılamaz.

## API’yi dene

```sh
curl -s http://127.0.0.1:4100/api/catalog
curl -s http://127.0.0.1:4100/api/admin/match \
  -H 'Content-Type: application/json' \
  -d '{"text":"Kora Filterkaffee 250 g"}'
```

Ayarlandıysa yönetim isteklerine `Authorization: Bearer` başlığında geçici yönetim anahtarını ekle. Anahtarı mobil ortama taşıma. Çok kullanıcılı ortam için [pilot planına](docs/Canliya-Gecis.md) bak.
