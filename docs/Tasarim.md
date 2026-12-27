# Piko tasarım rehberi

**Kullanıcının kararı** — Bugün listemdeki tüm ürünleri yakınımdaki hangi şubeden, hangi koşullarla daha ucuza alabilirim? Bu karar üç bilgiye dayanır. Birincisi doğru paket, ikincisi şubeye özel fiyat, üçüncüsü şubeye gitmeden önce fiyatın ne zaman doğrulandığıdır.

## Dünya örneklerinin tasarıma etkisi

Aşağıdaki ilk iki sütun ürünlerin kendi açıklamalarına dayanır. Son sütun Piko için seçtiğimiz davranışları gösterir. Rakiplerin iç mimarisiyle ilgili varsayım yapılmadı.

| Kaynak | İncelenen özellik | Piko için tercih |
| --- | --- | --- |
| [Moffer · App Store](https://apps.apple.com/ca/app/moffer/id6822931962) | Fiyat eşiği, yakınlık, rota, Apple Watch ve sürüm notları. | Her alarmda kendi mesafesi ve fiyat sınırı. Saatte ürün ve şubeyi tek bakışta göster. |
| [Bring! · Apple Watch kılavuzu](https://www.getbring.com/blog-posts/bring-shopping-list-for-apple-watch) | Saatten ürün ekleme, çıkarma ve listeler arasında geçiş. | Küçük ekranda liste aksiyonuna öncelik ver. Ayrıntıları telefona bırak. |
| [SpotWorth · App Store](https://apps.apple.com/gb/app/spotworth/id6833093256) | Rafta sonradan düşen fiyat, fotoğraflı katkı ve kayıtlı fırsatlar. | Fiyatı kaynak ve şube ile ilişkilendir. İleride fotoğraflı kanıtı aynı karar ekranına ekle. |
| [PricePulse NZ · App Store](https://apps.apple.com/nz/app/pricepulse-nz/id6758609222) | Mesafe, ayarlanabilir zaman, erteleme ve tam sepet kuralı. | Eksik şubeyi ürün sayısıyla göster. Kazananı tam sepetler arasından seç. |
| [Flipp · Watch List](https://help.flipp.com/hc/en-ca/articles/24399372638484-How-to-Use-Watch-List) | Takip listesini düzenleme ve ürün bazında fırsat uyarısı. | Kullanıcıya her ürünün alarmını ayrı kapatma olanağı ver. |
| [WiseList · Liste nasıl okunur?](https://www.wiselist.app/help/grocery-list-feature/) | Bölgesel fiyat ve karşılaştırmaya giren ürün sayısı. | Şube ve kapsama bilgisini toplamla birlikte göster. |
| [kaufDA · Yardım merkezi](https://support.kaufda.de/hc/de/articles/10883898790162-Woran-sehe-ich-ob-ein-Produkt-aktuell-im-Angebot-ist) | Şubeye göre farklı kataloglar ve ürünün özel geçerlilik süresi. | Kampanya bitişini teklif düzeyinde sakla. Tek şubenin koşulunu tüm zincire yayma. |
| [Tokubai · Japonya](https://tokubai.co.jp/app) | Aynı gün mağazadan iletilen fırsat ve kuponlar. | Panelden aynı gün sonuçlanabilen inceleme akışı kur. |
| [Price Kaki · App Store](https://apps.apple.com/sg/app/price-kaki/id1477815678) | Ürün fiyatı, mesafe, topluluk katkıları ve güncellemeler. | Yakınlık ve fiyatı aynı ekranda göster. Topluluk verisi gelirse onay beklet. |
| [PriceCatcher · Malezya açık veri kataloğu](https://data.gov.my/data-catalogue/pricecatcher) | Saha verisi, işyeri ve ürün kodları, lisans ve dosya biçimleri. | Şube ve ürün kimliğini ayrı sakla. Gerçek veri bağlantısı öncesi kaynak izni ve yenileme zamanını kaydet. |
| [Troli · Güney Afrika](https://www.troli.co.za/about) | Listeyi yapıştırma, yakındaki mağazalar ve ikiye bölme. | İlk sürümde tek mağaza kıyası yap. İki şubeli rotayı yol maliyeti doğrulandıktan sonra dene. |

## Yönetim paneli

![Piko yönetim paneli](ekranlar/yonetim.png)

En üstteki sayılar yayımlanan kayıtları, inceleme yükünü, şubeleri ve alarmları özetler. Teklif tablosunda ürün ve paket adı aynı satır grubundadır. Fiyat, kart koşulu ve kaynak inceleme sırasında görünür. Harita şematiktir. [Dar ekran görünümü](ekranlar/dar-ekran.png) tek sütunlu akışı gösterir.

**Onay ekranı** — [Örnek kararı aç](ekranlar/onay.png). Paket, barkod, şube, kaynak, stok ve saatleri kontrol et. Karar için gerekçe iste. İptal edildiğinde fiyat değişmemeli. Süre dolduğunda yeni gözlem gerekli. Bekleyen kaydı önceden sepete taşıma.

## Mobil ve saat

![Yönetim panelindeki telefon ve saat önizlemesi](ekranlar/mobil.png)

| Yüzey | Öncelikli eylem | Sorun olduğunda |
| --- | --- | --- |
| Yakınımda | Ürünü ara, şube fiyatlarına bak, listeye ekle | Sonuç yoksa mesafe ve arama filtresini kontrol et |
| Ürün ayrıntısı | Paket ile fiyatı karşılaştır, alarm oluştur | Üyelik, stok ve geçerlilik koşullarını açıkla |
| Listem | Tüm ürünleri karşılayan şubeleri sırala | Karşılanamayan ürünleri ayrı göster. Eksik kalemleri sıfır fiyat sayma |
| Alarmlar | Hedef fiyatı ve mesafeyi değiştir | Duraklatılan kuralın değerlerini koru |
| Saat | Tek fırsatı oku veya listeye geç | Eşleşme bulunmazsa eski bir fiyatı yeniden gösterme |

[Sepet örneğinde](ekranlar/sepet.png) 8,94 € ve 9,07 € arasındaki fark yalnızca 13 sent. Bu yüzden kullanıcıya her iki şubenin uzaklığı da gösterilmeli. Gerçek yürüyüş ve yol maliyeti eklenene kadar fiyat farkını net tasarruf olarak adlandırma. Web önizlemesi ürün başına bir paket kullanır. Expo sürümü adetleri de hesaplar.

## AI stüdyosu

| Aşama | Operatörün sorusu | Karar |
| --- | --- | --- |
| [Ürün eşleştirme](ekranlar/eslestirme.png) | Bu metin aynı paket mi? | Barkod, ad ve miktarı denetle. Belirsizliği operatöre bırak |
| [Sıralama](ekranlar/siralama.png) | Hangi teklif önce gösterilmeli? | Önce uygunsuzları ele. Yüzde indirim, tutar farkı, mesafe ve güncellikle sırala |
| [Alarm taslağı](ekranlar/taslak.png) | Bu kişi bu fiyatı alabilir mi? | Koşullar uygunsa kısa metin üret. Aksi durumda gerekçeyi göster |

Sıralama puanı sepet toplamının yerine geçmez. Aynı ürün için en yüksek puanlı teklif daha yakın olabilir. Sepetler ise ilgili şubede ödenecek tutara göre karşılaştırılır.

## Görsel dil ve uyarlama

[Tasarım değerleri](design-tokens.json) panel ve mobilde kullanılan renkleri ve temel ölçüleri bir araya getirir. Bu dosya elle düzenlenen bir referanstır. Uygulama renklerini değiştirirken panelde `admin/style.css`, mobilde `mobile/src/Visuals.tsx` dosyasını güncelle.

- Koyu yeşil ana eylem ve metin, açık yeşil seçili öğe ve vurgu için kullanılır. Durumu sözcükle de belirt. Şeftali ürün zeminidir.
- Panelde Inter, mobilde sistem yazı tipi kullanılır. Tutarları aynı hizada tut. Tutar uzağa taşarsa paket ve üyelik etiketlerini bir alt satıra al.
- Uygulamayı başka bir ülkeye taşırken para birimi, ondalık basamaklar, saat dilimi, mesafe birimi, vergi ve kart şartlarını birlikte ele al. Mevcut örnek EUR ve Berlin’e göre hazırlanmıştır.
- Pilot öncesi ekran okuyucu, klavye odağı, büyük sistem yazısı, 320–430 piksel telefonlar ve uzun ürün adlarıyla kontrol yap. Görseller web şablonundan alınmıştır. Cihaz testi ayrıca gereklidir.

