# Piko · Yerel ürün ve teklif analizi

Python 3.11+ standart kütüphanesi yeterli. Servis, örnek mağazalarla ürünleri açılışta `../fixtures/seed.json` dosyasından okur. Listeler ve üyelikler yalnızca o istekte değerlendirilir. Servis istek gövdesini kaydetmez, dış ağa bağlanmaz, bildirim göndermez. Veriler Berlin için kurgulanmıştır.

## Başlatma ve kontrol

Proje kökünden çalıştırın.

```sh
python3 -B ai-service/server.py
```

Ayrı bir terminalde deneyin.

```sh
curl -s http://127.0.0.1:8100/health
curl -s http://127.0.0.1:8100/match \
  -H 'Content-Type: application/json' \
  -d '{"text":"Kora Filterkaffee 0,25 kg"}'
python3 -B -m unittest discover -s ai-service/tests -v
python3 -B ai-service/evaluate.py
```

Yalnızca bu bilgisayardan erişilebilen servis `127.0.0.1:8100` üzerinde açılır. Portu değiştirirseniz `PIKO_AI_PORT` ve arka uçta `PIKO_AI_URL` değerlerini birlikte güncelleyin. Yönetim paneli, arka uçtaki `/api/admin/match`, `/api/admin/rank` ve `/api/admin/draft` yollarını kullanır. Python sunucusu yerel geliştirmeye yöneliktir. Doğrudan internete açmayın.

## Kararlar nasıl veriliyor?

| Yol | Girdi | Karar |
|---|---|---|
| `POST /match` | `text`, isteğe bağlı `barcode` | Üç adaya kadar benzerlik ve açıklama. Sadece `match` kararı ürün kimliği döndürür. |
| `POST /rank` | `offers`, `productIds`, `radiusM`, `memberStoreIds`, `asOf` | Takip edilen ürünlerden uygun teklifleri puanlar. Diğerlerini gerekçesiyle `excluded` listesine taşır. |
| `POST /draft` | `offer`, `alert`, `memberStoreIds`, `asOf` | Alarm koşulları sağlanırsa saat için kısa başlık ve gövde hazırlar. Aksi durumda metinler boş kalır. |

Tüm zamanlar UTC, fiyatlar tam sayı euro cent, uzaklıklar metredir. İstek başına en fazla 512 KiB ve 1.000 teklif kabul edilir. Gövde UTF-8 JSON olmalı. Katalog güncellenirse servisi yeniden başlatın. Alanların tam listesi [ortak sözleşmede](../contract.md) yer alıyor.

**Ürün arama.** Türkçe, Almanca ve İngilizce için küçük bir sözlük ve katalogdaki adlar kullanılır. Her markalı ve markasız ad, kelime varlığı ve katalogdaki nadirliği ile ağırlıklandırılır. Adaylar TF-IDF kosinüs benzerliğine göre bulunur. Metin puanı en fazla 0,75, doğru paket 0,20, marka 0,05 katkı yapar. Barkodsuz en yüksek sonuç 0,99 ile sınırlıdır. Otomatik kabulde tanınan tam ad, uygun paket, en az 0,94 puan ve ikinci adayla en az 0,08 puan farkı aranır. Bu eşikler deneme amaçlıdır. `confidence` sıralama puanıdır, olasılık tahmini sunmaz. Yüksek puanlı bir aday da incelemeye gidebilir.

**Paket ve barkod.** Miktar ondalıklı hesaplanır. 0,5 kg ile 500 g eşleşir. 2 × 250 g ile 500 g veya 500 ml ile 500 g eşleşmez. GTIN-8/12/13/14 uzunluğu ve kontrol hanesi doğrulanır. Baştaki sıfırlar korunur. Tekil barkodla çelişen isim veya miktar reddedilir. Tam tanımlanamayan bir açıklama incelemeye gider. Katalogda aynı barkod iki üründe bulunuyorsa servis açılmaz.

**Öneri.** `productIds` kişisel takip listesidir. Boşsa sonuç üretilmez. Teklifin ürünü ve şubesi kayıtlı, kaynağı dolu, durumu `published`, stoku `yes` olmalı. Üyelik isteyen şubeyi kullanıcı seçmiş olmalı. Uzaklık yarıçapı aşmamalı. Fiyat pozitif ve referans fiyattan düşük olmalı. Başlangıç verilmişse geçmiş olmalı. Bitiş anı hariç tutulur. Son güncelleme gelecekte veya en az 24 saat önce olamaz. Aynı şube ve ürün için kalan birden çok geçerli teklif inceleme gerektirir ve sıralamaya girmez.

Uygun teklif puanı, indirim oranının %40'ı, 3 € ile sınırlandırılıp 0–1 aralığına çevrilen mutlak avantajın %25'i, yakınlığın %25'i ve güncelliğin %10'udur. Yakınlık `1 − mesafe / yarıçap`, güncellik `1 − geçen süre / 24 saat` olarak hesaplanır. Puan eşitse teklif kimliği belirleyicidir. Ağırlıklar örnek politika değerleridir. En düşük toplam sepet maliyeti ayrı bir hesaplamadır.

**Bildirim.** Aynı uygunluk denetimlerine ek olarak alarm açık, ürün aynı ve fiyat hedefe eşit veya altında olmalı. Taslak için yalnız teklif, ürün ve mağazanın yapılandırılmış alanları kullanılır. Örnek sonuç `Kora Filtre kahve · 250 g` ve `4,80 € · Linden Markt · 350 m`. Bu servis bir dil modeli kullanmaz. Bildirim izni, tekrar engelleme, sessiz saat, gönderim öncesi son fiyat kontrolü ve cihaz teslimi uygulamanın sorumluluğundadır.

## Aynı veriyle iki uç noktayı deneme

Çalışan servise bu isteği proje kökünden iletin. Örnek dosyanın kendi saatini kullanmak denemeyi tekrar edilebilir kılar.

```sh
python3 - <<'PY'
import json
from pathlib import Path
from urllib.request import Request, urlopen

seed = json.loads(Path("fixtures/seed.json").read_text(encoding="utf-8"))
common = {"memberStoreIds": [], "asOf": seed["asOf"]}
for path, extra in [
    ("rank", {"offers": seed["offers"], "productIds": ["p1"], "radiusM": 1500}),
    ("draft", {"offer": seed["offers"][0], "alert": seed["alerts"][0]}),
]:
    req = Request("http://127.0.0.1:8100/" + path, data=json.dumps(common | extra).encode(),
                  headers={"Content-Type": "application/json"})
    with urlopen(req, timeout=3) as r:
        result = json.load(r)
        print(path, result.get("results", result))
PY
```

Bu örnekte ilk sıradaki teklif `o1`, ikinci teklif `o2` olur. `o3` üyelik şartından, `o4` mesafeden elenir. Gerçek entegrasyonda arka uçtaki güncel `asOf` ile aynı yanıttaki teklifleri birlikte kullanın. İstekteki zaman, stok ve kaynak beyanları harici bir sistemle doğrulanmaz.

## Ölçüm ve sınırlar

`evaluate.py` dosyasındaki 28 sentetik ürün denemesinde 15 doğru eşleştirme ve 13 inceleme veya ret beklenir. 11 ayrı uygunsuz teklif hem sıralamadan hem de taslaktan elenir. `precision` doğru otomatik kabul sayısının tüm otomatik kabullere, `recall` doğru otomatik kabul sayısının önceden eşleşebilir olarak etiketlenen örneklere oranıdır.

Bu küçük küme, kod değişikliğinde beklenen davranışı kontrol eder. Sahadaki doğruluk için ayrı bir mağaza ve tarih aralığından insan denetimli ürün örnekleri gerekir. Başlıca riskler yeni ambalajlar, eksik marka, gramaj dışındaki varyantlar, yanlış fiyat kaynağı ve aynı şubenin çelişkili stok bildirimleridir. Her dil ve ürün sınıfında yanlış otomatik kabulü, incelemeye giden oranı ve kasada uyuşmayan teklif sayısını ayrı ölçün.
