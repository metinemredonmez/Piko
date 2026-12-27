# Piko’yu gerçek bir mahallede denemek

## 1. Bugünkü sınır ve ilk yayın kararı

**İlk hedef, kullanıcıya gösterilen fiyatın seçtiği şubede aynı ürün ve aynı koşullarla kasada geçmesini ölçmek.** Pilot için Berlin’de tek bölge, birkaç anlaşmalı şube ve sık alınan paketli ürünlerle başlanabilir. İlk aşamada gerçek kişilere bildirim göndermeden, hangi mesajların üretileceği incelenmeli.

| Konu | Yerel demoda çalışan bölüm | Pilot için eklenecek bölüm |
|---|---|---|
| Veri | Temsili şube, sabit mesafe, örnek fiyat ve stok | Şubenin izin verdiği veri akışı, değişiklik ve geri çekme kayıtları, saat ve stok kontrolleri |
| Hesaplar | Ortak demo alarmları, yerel tercihler | Ayrı kullanıcı hesapları, cihaz kaydı, kullanıcıya ait alarm ve üyelikler |
| Karar | Python’da katalog eşleştirme, uygun teklif sıralama, metin taslağı | Tek yetkili karar servisi, sürümlenen politika, karşılaştırmalı değerlendirme |
| Yönetim | Teklif inceleme, yayımlama, ret ve işlem geçmişi | Rol ayrımı, kaynak yetkilendirmesi, hatalı yayını durdurma ve geri alma |
| Telefon ve saat | Liste, sepet kıyası ve saat görünümlü önizleme | Gerçek izinler, teslim altyapısı, fiziksel cihaz testleri ve gerekirse ayrı saat uygulaması |

Aşağıdaki mimari, tablolar, örnek olaylar, süreler ve kabul hedefleri **öneridir**. Çalışan API [ortak sözleşmede](../contract.md), yerel eşleştiricinin ölçümleri [servis kılavuzunda](../ai-service/README.md) yer alıyor. Bu belge yeni bir sunucu veya hazır bir bildirim bağlantısı sağlamaz.

## 2. Şube ve fiyat verisi için anlaşma

Bir zincirden önce iki örnek dosya isteyin. Birinde aynı ürünün iki şubedeki farklı fiyatları, diğerinde bir kampanyanın iptal kaydı bulunsun. Mağaza satış kanalı, bölge, kullanım kapsamı, yenileme sıklığı ve arıza irtibatı yazılı hale gelsin. Ortak anahtar bulunmuyorsa şube adını benzerlik yoluyla eşleştirip yayına almayın.

| Kayıt | Önerilen alanlar | Karar |
|---|---|---|
| Şube | `sourceId`, `externalStoreId`, `storeId`, `channel`, `timeZone`, `coordinates`, `hours`, `exceptions`, `active` | Kaynağın şube kodunu kalıcı iç kimliğe bağlayın. Fiziksel raf, internet ve teslimat kanallarını ayrı tutun. Geçici kapalı şubeyi alarmlardan çıkarın. |
| Ürün | `externalSku`, `gtin`, `brand`, `variant`, `packCount`, `quantityPerPack`, `unit`, `productId` | Barkodu metin olarak alın. 2 × 250 g ile 1 × 500 g ayrı ürünlerdir. Birim fiyat karşılaştırılabilir, kullanıcının seçtiği paket otomatik değiştirilemez. |
| Fiyat | `externalOfferId`, `priceMinor`, `currency`, `referenceMinor`, `referenceType`, `taxIncluded`, `depositMinor`, `conditions` | Parayı küçük birimde tam sayı tutun. Kasa ödemesine dahil depozitoyu ayırın. Referansın kaynağı belirsizse indirim yüzdesi üretmeyin. |
| Geçerlilik | `startsAt`, `endsAt`, `observedAt`, `receivedAt`, `revision`, `action` | Başlangıç dahil, bitiş hariç. Kaynaktaki gözlem anı ile sisteme geliş anını ayırın. Aynı dosyanın tekrar yüklenmesi fiyatı tazelemesin. |
| Stok | `stockStatus`, `stockObservedAt`, `quantityAvailable`, `sourceType` | Bilinen, tükenmiş ve bilinmeyen stokları ayırın. Süresi geçmiş stok bilgisi bilinmeyen duruma düşsün. Adet bilinmiyorsa çoklu satın alımı garantilemeyin. |
| İz | `eventId`, `batchId`, `schemaVersion`, `payloadDigest`, `sourceRef` | Aynı olay kimliği farklı içerikle gelirse karantinaya alın. Yönetici, hassas veri içermeyen kanıt kaydına ulaşabilsin. |

Aşağıdaki örnek gelecekteki **veri alım biçimini** gösterir. Bugünkü `/api/admin/offers` isteğiyle aynı alanları taşımaz.

```json
{
  "schemaVersion": 2,
  "eventId": "pilot-4027",
  "sourceId": "demo-partner",
  "batchId": "b-17",
  "action": "upsert",
  "externalStoreId": "M-01",
  "channel": "in_store",
  "externalOfferId": "spring-42",
  "revision": 7,
  "product": {
    "externalSku": "kora-250",
    "gtin": "2090000100013",
    "brand": "Kora",
    "variant": "Filterkaffee",
    "packCount": 1,
    "quantityPerPack": 250,
    "unit": "g"
  },
  "price": {
    "currency": "EUR",
    "priceMinor": 480,
    "referenceMinor": 640,
    "referenceType": "store_regular",
    "taxIncluded": true,
    "depositMinor": 0
  },
  "conditions": {"membershipProgramId": null, "minQuantity": 1, "couponId": null},
  "observedAt": "2027-02-10T16:42:00Z",
  "startsAt": "2027-02-10T09:00:00Z",
  "endsAt": "2027-02-10T19:00:00Z",
  "stockStatus": "yes",
  "stockObservedAt": "2027-02-10T16:44:00Z"
}
```

**İşleme sırası**

1. Bağlantıyı kaynağa özgü kimlikle doğrulayın. Hangi şubeler ve kanallar için kayıt yazabildiğini sınırlandırın. `receivedAt` değerini sunucu üretsin.
2. Şema, saat, fiyat, ürün ve geçerlilik kontrollerini geçici bir alanda çalıştırın. Kimliği belirsiz satırları gerekçeli incelemeye ayırın. Hatalı satır yüzdesi birden artarsa tüm grubu durdurun.
3. Tekrarlı `eventId` ve aynı içeriği yok sayın. Kaynak, şube ve dış teklif kimliği için yalnız daha yeni `revision` kabul edin. `withdraw` kayıtlarını saklayın ki eski bir veri paketi iptal edilmiş teklifi geri açmasın.
4. Tam katalog dosyasıyla değişiklik dosyasını ayırın. Eksik bir dosyada görünmeyen ürünlerin tamamını silmeyin. Tam aktarımda beklenen satır sayısını ve dosya sonu işaretini doğrulayın.
5. Aynı kaynağa ait sürüm ve dönemleri saklayın. Birbiriyle çelişen güncel iki fiyat için şube teyidi alın. Kaynak önceliğini önceden belirleyin. Bölgesel broşürden şube stoku çıkarmayın.
6. Yayın durumu ile değişiklik olayını aynı veritabanı işlemi içinde yazın. Böylece kayıt güncellenip bildirim adayının kaybolması veya iptal sonrası eski fiyatın gönderilmesi riski azalır.

## 3. Üyelik, kişiselleştirme ve sepet

**Yetki modeli.** Kullanıcı kimliğini doğrulanmış oturumdan alın. İstemcinin gönderdiği bir kullanıcı kimliğiyle başkasının alarmlarının okunmasına izin vermeyin. Kullanıcı ve mağaza hesabını ayırın. İçerik operatörü teklif girebilir, inceleyen kişi yayımlayabilir, destek ekibi yalnızca ilgili olayın maskelenmiş izini görebilir. Her değişimde aktör, zaman, gerekçe ve eski/yeni sürüm kaydedilsin.

**Üyelik modeli.** Mevcut `membership` alanı yalnız iki durumu temsil eder. Pilot için üyelik programını şubelerle çoktan çoğa eşleyin. Kullanıcı başına `programId`, `state`, `validUntil` ve `updatedAt` saklayın. Kullanıcının beyanı ile mağazadan doğrulanmış üyeliği ayırın. Beyan yeterli sayılıyorsa ekranda “Üyelikle” yazsın. Kart numarası, ödeme bilgisi veya parola gerekmez. Üyelik geri alındığında sıradaki kararları iptal edin.

**Fiyatın uygulanabilirliği.** “İkinci ürüne %50”, “iki tane al”, “uygulamada kupon etkinleştir” ve “20 € üzeri sepette” gibi mekanikleri ayrı kurallarla çözün. İki ürün toplamı 6 € ise tek adet isteyen kullanıcıya 3 € teklif göstermeyin. Kuponun gerçekten kullanılabildiği saptanamıyorsa koşullu fiyatı yalnız bilgi olarak gösterin. Tek ürün alarmı ve en ucuz sepet hesabı için koşulsuz fiyatı kullanın.

**Karar birliği.** Uygulamalar farklı ekranlarda farklı amaçlarla sıralama yapabilir. Örneğin ürün araması fiyat, mağaza önerisi ise zaman ve tasarruf öncelikli olabilir. Uygunluk denetimini sunucuda ortaklaştırın. Fiyat hedefi ile indirim bildirimi ayrı kurallardır. Hedef tutmuş olması, geçmişe göre indirim olduğu anlamına gelmez. Demo AI servisi her iki uçta da normal fiyatın altında olmayı arar. Canlıya geçerken hangi kararın hangi kullanıcı tercihine bağlandığını açıkça sürümleyin.

**Tam sepet.** Hesapta aynı para birimi ve satış kanalı kullanılsın. Eksik ürünün tutarını sıfır kabul etmeyin. Üç üründen ikisini karşılayan mağaza “2/3 ürün mevcut” olarak gösterilsin. İki şubeye bölme önerisinde aynı ürünleri içeren en ucuz tek şubeyi baz alın. 3,50 € ürün avantajı ve 2,20 € ek yol gideri varsa net avantaj 1,30 € olur. Ek süreyi ayrıca gösterin. Kullanıcı bir saat değeri girmediyse zamanına parasal karşılık atamayın.

## 4. Yapay zekâ için kalite sınırı

- **Katalog eşleştirme.** Önce barkod, paket ve ürün çeşidini kontrol edin. Başka bir gramajı ya da farklı bir süt çeşidini dil benzerliğiyle otomatik kabul etmeyin. Geçerli barkod mevcut ürünle çelişiyorsa kaydı durdurun. İnceleme ekranında ham satış satırı, aday adları, ambalajlar, kaynak ve ret sebebi birlikte görünsün.
- **Ölçüm.** İnsanların doğruladığı ürün çiftlerini şube, dil ve tarihe göre ayırın. Aynı broşürün kopyaları hem geliştirme hem sınama grubuna girmesin. Barkodlu ve barkodsuz doğruluğu ayrı ölçün. Yanlış otomatik eşleşme, eksik eşleşme ve inceleme yükünü birlikte izleyin. Demodaki 28 örnek bu denetimin başlangıcıdır.
- **Kademeli geçiş.** Yeni eşleştiriciyi önce mevcut kararın yanında, sonucu kullanıcıya göstermeden çalıştırın. Aday kimliğini, model sürümünü, kural sürümünü ve operatör düzeltmesini ilişkilendirin. Yeterli gözlem yoksa isim benzerliği taşıyan ürünler incelemede kalsın.
- **Sıralama.** Liste, yürünebilir mesafe, açıkça seçilmiş üyelik ve güncel fiyat ilk girdiler olsun. Yeterli ve izinli geri bildirim birikirse model, yalnızca uygun teklifler arasında sıralama yapabilsin. Kullanıcı tasarrufunu, yanlış fiyat bildirimlerini ve sessize alma oranını birlikte izleyin.
- **Taslak.** Para, gramaj, mesafe ve koşullar doğrulanmış alanlardan gelsin. Metni yeniden üreten bir modele fiyat veya stok belirleme yetkisi vermeyin. Model erişilemiyorsa güvenilir yapılandırılmış verisi bulunan kayıtları sabit kurallarla değerlendirin. Belirsiz teklif için bildirim üretmeyin.

## 5. Konum, izin ve saat deneyimi

1. Konumsuz kullanımda kullanıcı bölgesini veya sevdiği şubeleri elle seçebilsin. Bölgesel yakınlık ile kapıdan yürüyüş süresini farklı etiketleyin. Sabit demo mesafelerini gerçek rota olarak sunmayın.
2. Kullanıcı ilk fiyat alarmını kurduğunda bildirim örneğini, nedenini ve sıklığını gösterin. İşletim sistemi iznini bu noktada isteyin. İzin verilmezse uygulama içi liste çalışsın.
3. “Mağazanın yakınından geçince” seçeneğini ayrıca etkinleştirin. Yakınlık denetimini mümkün olduğunca cihazda yapın. Ham hareket rotasını kaydetmeyin. Sunucuya fiyat kontrolü için şube ve kural kimliği yeterli olabilir.
4. Sessiz saatleri kullanıcının zaman diliminde, mağazanın açık olup olmadığını şubenin zaman diliminde çözün. Yaz saati geçişinde günlük özetin tekrarlanmasını önlemek için kullanıcı ve yerel takvim günü başına tek kayıt tutun.
5. İlk sürümde telefondan eşleşen saate yansıtmayı fiziksel cihazda sınayın. Telefon açık, kilitli, bağlantısız ve odak modundayken sonucu ayrı kaydedin. Aynı kişiye telefon ve saat için iki bildirim işi oluşturmayın. Bağımsız saat uygulamasını, kullanıcıların listeden işaretleme veya telefonsuz çalışma talebi doğrulanırsa planlayın.
6. Saatte fiyat, şube, mesafe ve zorunlu koşul ilk bakışta okunmalı. Üyelik bilgisi metinden taşıyorsa fiyatı koşulsuzmuş gibi göstermeyin. “Aldım” ve “Bugün sustur” eylemleri tekrarlandığında aynı sonuca ulaşmalı.

| İzin veya durum | Uygulamanın beklenen davranışı |
|---|---|
| Bildirim kapalı | Yalnız uygulama içi fırsat. Bekleyen teslim görevleri iptal edilir. |
| Konum kapalı | Elle seçilen şubeler izlenebilir. Yaklaşma bildirimi üretilmez. |
| Arka plan kapalı | Kullanıcının seçtiği saatte sabit bölge özeti mümkün. Mağaza önünden geçiş algılanacağı söylenmez. |
| Saat bağlantısı kesik | Telefon kanalı kullanılabilir. Saat yeniden bağlandığında süresi geçmiş fırsat gönderilmez. |
| Kullanıcı çıkış yaptı | Cihaz ile hesap bağı kaldırılır. Eski kullanıcının bildirimi yeni oturuma taşınmaz. |

## 6. Tekrarlanan bildirimleri engelleme

**Bir alarm için tek fırsat dönemi** tanımlayın. Fiyat hedefin altına ilk kez indiğinde dönem açılır. Aynı fiyatın yeni dosyayla gelmesi, uygulamanın yeniden başlaması veya yakınlık olayının tekrarlanması yeni dönem başlatmasın. Fiyat yeniden hedefin üzerine çıktığında veya teklif kesin olarak bittiğinde dönem kapanır. Kaynağın geçici olarak kesilmesi dönem sayacını artırmasın.

Örnek politika olarak aynı alarm için 24 saat bekleme ve kullanıcı başına günde en çok iki anlık bildirimle başlayın. Birden fazla şube uygunsa tek mesajda en iyi seçeneği gösterin. Kullanıcının seçtiği özet saatine yakın yeni bir teklif varsa ikinci mesajın yerine özete ekleyin. Bu sayılar saha verisine göre ayarlanacak deneme değerleridir.

| Saklama noktası | Benzersiz anahtar | Görevi |
|---|---|---|
| Kaynak olayları | `sourceId + eventId` | Aynı fiyat dosyasını yeniden işlemeyi önler. |
| Alarm durumu | `accountId + alertId` | Son eşik durumu, açık dönem ve son başarılı gönderim zamanını tutar. |
| Bildirim işi | `accountId + alertId + episodeId` | Yaklaşma ve fiyat olayının aynı uyarıyı iki kez sıraya koymasını engeller. |
| Günlük özet | `accountId + localDate + digestSlot` | Saat değişikliği veya işlemci yeniden başlatmasıyla ikinci özet oluşmasını önler. |
| Cihaz teslimi | `notificationId + installationId` | Tekrar denemeleri ve geçersiz uç kayıtlarını birbirinden ayırır. |

**İşleyici adımları**

1. Alarm kaydını işlem içinde kilitleyin. Eşik durumu ve günlük sınırı kontrol edin. Uygun iş satırını benzersiz anahtarla ekleyin. Aynı anahtar varsa mevcut işi kullanın.
2. Aynı işlemde teslim kuyruğuna aktarılacak olayı kaydedin. İşleyici, görevi süreli sahiplenerek alsın. Başka bir işleyici aynı kaydı eşzamanlı göndermesin.
3. Gönderimden hemen önce güncel teklif sürümünü, zamanı, stok yaşını, üyeliği, izni ve alarmın hâlâ açık olduğunu doğrulayın. Şube kapanmadan önce yetişmek mümkün görünmüyorsa yaklaşma mesajını bastırın. Sürüm değiştiyse taslağı yeniden hesaplayın.
4. Gönderimin son geçerlilik anını teklif bitişi, fiyat tazelik sınırı ve stok tazelik sınırının en erken olanıyla belirleyin. Bu an geçtikten sonra yeniden denemeyin.
5. Kesin geçici hatalarda gecikmeyi artırarak sınırlı sayıda yeniden deneyin. Kalıcı geçersiz cihaz kaydını kapatın. Yanıt kaybolduysa durumu `unknown` yapın. Sağlayıcının eşleme anahtarı ve istemcinin gördüğü son bildirim kimlikleriyle uzlaştırmadan ikinci bir mesaj üretmeyin.
6. Mesaj sağlayıcıya kabul edildiğinde `accepted`, desteklenen durumda cihazda gösterildiği doğrulandığında `displayed` yazın. Ağın her koşulunda tek teslim garantisi vermeyin.

## 7. Uçtan uca izleme ve müdahale

Örnek bir uyarı için şu zincir tek ekrandan izlenebilmeli.

| Aşama | Saklanacak işaret | Operasyon sorusu |
|---|---|---|
| Veri alımı | `traceId`, kaynak, aktarım ve sürüm, gözlem ile alım zamanı | Veri geç mi geldi, aynı kayıt mı tekrarlandı? |
| Eşleştirme | Ürün, karar, aday farkı, model sürümü | Yanlış gramajı hangi adım kabul etti? |
| Yayın | Teklif sürümü, işlem kimliği, şube, onay zamanı | Bu fiyatın bu şube için geçerliliğini kim onayladı? |
| Uygunluk | Karar sürümü, kısa gerekçe kodu ve kural sürümü | Stok, hedef fiyat, izin veya üyelik nedeniyle mi elendi? |
| İletim | Bildirim kimliği, deneme sayısı, sağlayıcı sonucu, süre | Aynı mesaj iki kez mi sıraya girdi? |
| Sonuç | Açılma, reddetme, hata bildirimi ve mümkünse gönüllü kasa teyidi | Kullanıcı gerçekten bu fiyattan alabildi mi? |

Olay günlüklerine cihaz anahtarı, tam konum, kart numarası, kişi adı, ham fiş veya alışveriş listesini yazmayın. İz kimliklerini kısa ömürlü ve rastgele üretin. Hata teşhisi için erişimi sınırlandırın. Toplu ölçümlerde kimlikleri boyut olarak kullanmayın.

**Pilot göstergeleri**

- Fiyat doğruluğu, aynı şube ve pakette fiyatı tutan kasa kontrollerinin geçerli kontroller içindeki payıdır. Stok yoksa bunu ayrı sayın. Az sayıda teyit alındığında örnek sayısını oranla birlikte gösterin.
- Kaynak gecikmesini `receivedAt − observedAt`, karar gecikmesini `decisionAt − receivedAt`, kuyruk gecikmesini `submittedAt − queuedAt` ile hesaplayın. Her kaynak için yüzde 95’lik dilimi ve en eski kaydı ayrı izleyin.
- Tekrar oranını aynı dönem ve cihazda birden çok kabul alan iş sayısının kabul edilmiş işlere oranıyla hesaplayın. Kullanıcı şikâyetleriyle karşılaştırın.
- Tıklama ve gerçek alışverişi ayırın. Teyit edilmeyen indirimleri “olası tasarruf” hanesinde tutun. “Gerçekleşen tasarruf” için aynı ürün, miktar, koşul ve açık referans arayın.

### Arıza ve geri alma

| Olay | İlk müdahale | Tekrar açma koşulu |
|---|---|---|
| Şubeden fiyat veya stok akışı kesildi | İlgili kaynaktaki uyarıları durdurun. Son kontrol zamanını gösterin. | Yeni tam veri, güncel stok ve birkaç bağımsız şube kontrolü |
| Bir fiyat yanlış veya ürün karıştı | Yayını geri çekin, kuyruktaki işleri geçersiz kılın, önbelleği temizleyin. | Doğrulanmış düzeltme ve yeni sürüm. Eski fiyat ancak hâlâ geçerliyse yayımlanabilir. |
| Yeni model yanlış kabul üretiyor | Otomatik eşleşmeyi kapatın. Önceki sürüme dönün, etkilenen ürünleri yeniden inceleyin. | Sabit test kümesi ve yeni hata örnekleri geçti, inceleme sorumlusu onayladı. |
| Bildirimler tekrarlandı | Kanalı durdurun. İş sahipliği, dönem sayacı, cihaz eşleşmesi ve belirsiz sağlayıcı yanıtlarını inceleyin. | Tekrar testleri geçti, belirsiz işler ayrıldı, yalnız güncel işler açıldı. |
| Yeni uygulama sürümü veriyle uyumsuz | Yayılımı durdurun, önceki çalışan uygulamaya dönün. Eski ve yeni alanları bir süre birlikte okuyun. | Yedekten dönüş ayrı ortamda denenmiş, yeni veriler kaybolmadan okunabiliyor. |

Sağlayıcıya geçmiş bir bildirimin kullanıcı ekranından geri çekilebileceğini varsaymayın. Kullanıcı geçmiş karta dokunduğunda güncel kayıt yeniden okunmalı ve iptal açıkça gösterilmelidir. Hatalı kuyruğu bir bütün olarak tekrar oynatmayın.

## 8. Üç uçtan uca kabul denemesi

Bu denemeler pilot ortamı için yazılmıştır. Gerçek teslim, cihaz izinleri ve kaynak olayları bugünkü yerel testlerin kapsamı dışındadır.

### Deneme 1 · Aynı fırsat iki kanaldan geliyor

Berlin’de 350 metre uzaktaki örnek şubede 250 g filtre kahve 4,80 €. Alarm 5,00 €, yarıçap 500 m. Stok güncel ve bildirim izni açık. Aynı fiyat olayını iki kez aktarın. Telefonun yaklaşma olayını aynı anda üretin. İki kuyruk işleyicisini birlikte çalıştırın.

**Beklenen sonuç** tek açık dönem, tek bildirim işi ve ana cihaz için bir gönderimdir. Taslakta 250 g, 4,80 €, şube ve 350 m okunmalıdır. Saat yansıtması ikinci bir sunucu işi oluşturmamalıdır. Kayıtlarda yinelenen kaynak olayına ve bastırılan ikinci tetiklemeye ulaşılmalıdır.

### Deneme 2 · Yanlış paket, üyelik ve üyelikten çıkış

250 g kahve alarmına 500 g açıklamasıyla 250 g barkodunu gönderin. Ardından doğru paket için 4,90 € üye fiyatlı yeni kayıt girin. Kullanıcının üyeliğini önce kapalı tutun, ardından açın. Taslak kuyruğa girdikten sonra üyeliği geri alın.

**Beklenen sonuç** ilk kayıt ürün uyuşmazlığıyla durur. Üyelik yokken özel fiyat kullanılmaz. Üyelik varken taslağın metninde koşul görünür. Üyelik kaldırılınca iş, teslimden önce iptal edilir. Ürün için başka uygun teklif yoksa sepet eksik görünür.

### Deneme 3 · İptal, bağlantı kesintisi ve eski olayın tekrarı

Sürüm 7 için uygun bir teklif hazırlayın. Göndermeden önce mağaza bağlantısını kesin ve süreyi stok tazelik sınırının ötesine ilerletin. Bağlantı gelince sürüm 8 iptal kaydını, sonra sürüm 7’nin eski kopyasını aktarın. İşleyiciyi yeniden başlatın.

**Beklenen sonuç** stok belirsizleştiğinde teslim durur. Sürüm 8 geçerliliğini korur. Eski kayıt fiyatı yeniden açmaz. İşleyici yeniden başlatıldıktan sonra bekleyen eski mesaj çıkmaz. Ürün ekranında güncel teklif bulunmadığı görünür.

## 9. Aşamalı gelişim planı

| Aşama | Yapılacak iş | Bir sonraki adıma geçiş |
|---|---|---|
| Veri provası | Şube eşleştirme, ilk dosya, iptal ve sürüm tekrarı, ürün denetimi | Bir şubenin fiyatı diğerine karışmıyor. Hatalı paket otomatik kabul edilmiyor. |
| Sessiz pilot | Bir haftalık örnek akışta önerileri kaydedin. Operatörler kasada ve rafta kontrol etsin. | Öneri olarak en az 100 karşılaştırılabilir kontrolün 98’i tutmalı. Her şubenin örnek sayısı ayrıca görülmeli. |
| Davetli cihaz testi | Önce sabit bölge ve seçilen saat özeti. İzin iptali, telefon ve saat yansıtması, teslim hatası deneyleri | Üç kabul denemesi geçti. İzin iptalinden sonra gönderim veya bilinen tekrar yok. |
| Yaklaşma deneyi | İsteyen küçük gruba konum tetiklemesi açın. Sadece özet alan grupla karşılaştırın. | Teyit edilen fayda artıyor, yanlış şube ve susturma oranları kötüleşmiyor. Sonuç belirsizse deneyi uzatın. |
| Genişleme | İkinci bölgeyi, yeni satıcıları ve gerekirse bağımsız saat istemcisini ayrı ayrı açın. | Yeni bölge için aynı veri kontrolleri geçti. Durdurma ve geri alma tatbikatı tamamlandı. |

**Yayın sahibi** veri, mobil ve operasyon sorumlularıyla birlikte örnek kontrol sonuçlarını, geri alma adımlarını ve hangi koşulun yayını durduracağını kayıt altına almalı. Bir bölgedeki başarıyı başka bir şubeye otomatik taşımayın.
