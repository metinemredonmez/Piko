# Piko yönetim paneli

React bileşenleri ve CSS aynı derlemeden iki çıktı üretir. Yerel sunucu `index.html` üzerinden REST servisine bağlanır. `Piko-Onizleme.html` betikleri, stilleri, yazı tiplerini ve sabit örnek veriyi tek dosyada taşır.

## Dosya haritası

| Dosya | Düzenlenecek yer |
| --- | --- |
| `src/index.jsx` | App ve usePiko ortak durumu tutar. Home, Offers, Stores, Alerts, Studio, Preview ve Audit ana ekranlardır. Modal karar ve veri girişini yönetir |
| `src/visuals.jsx` | Özgün logo, ürün çizimleri, şematik harita |
| `src/domain.mjs` | Geçerlilik, uygunluk, sepet hesabı, tarayıcıdaki durum geçişleri ve çevrimdışı analiz örneği |
| `style.css` | Renk değişkenleri, ölçüler, dar ekran ve telefon görünümü |
| `build.mjs` | esbuild paketi, tek dosya önizleme ve lisans metinleri |
| `test/domain.test.mjs` | Sepet, fiyat değişimi, stok, üyelik, mesafe, alarm ve eşleştirme örnekleri |

## Düzenleme

Proje kökünde `npm --prefix admin ci` ile bağımlılıkları kur. Değişikliklerden sonra `npm run build:admin` ve `npm test` çalıştır. Sunucu açıksa paneli yenile. Derlenmiş `app.js` ve HTML önizlemenin üzerindeki elle düzenlemeler sonraki derlemede kaybolur. Tek dosya için `index.html` içindeki CSS ve betik etiketlerini değiştirirsen `build.mjs` içindeki yerleştirme adımını da güncelle.

## İşletim

Panel tek örnek operatör içindir. API modunda sunucudan son durumu almak için yenile düğmesini kullan. Kullanıcı tercihleri tarayıcıya, fiyatlar ve alarmlar SQLite’a yazılır. Çevrimdışı dosyada örnek zamanı sabittir. Dosya modunda kayıt sıfırlama yalnızca tarayıcıdaki demoyu etkiler.

Yayın gerekçesi işlem geçmişinde görünür. Stok tükendiğinde yeni gözlemi stok alanıyla yayımla. Yanlış fiyatı hemen kapatmak için yayındaki teklifi inceleyip gerekçeyle geri çek. Eski fiyat kendiliğinden geri gelmez.

Inter yazı tipi için `assets/Inter-OFL.txt`, React ve Lucide bileşenleri için `THIRD-PARTY.txt` dosyalarına bak.
