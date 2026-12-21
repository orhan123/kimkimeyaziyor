# Kim Kime Yazıyor?

WhatsApp'tan dışa aktarılan sohbet dosyasını **tarayıcıda** okuyup paylaşılabilir pixel-art kartlar üreten tek sayfalık site.

- Sohbet dosyası hiçbir sunucuya gönderilmez; tüm analiz cihazda yapılır.
- Sayaç: yalnızca isimsiz olay sayıları (ziyaret, analiz, indir, paylaş) `abacus.jasoncameron.dev` üzerinde tutulur. İçerik, isim, dosya gönderilmez.
- `?ref=kanal` parametresi, hangi kanaldan gelindiğini saymak içindir (ör. `?ref=tiktok`).

Dosyalar: `index.html`, `js/parser.js` (dosya okuma), `js/stats.js` (istatistik), `js/cards.js` (kart çizimi), `js/app.js` (sayfa).
Uygulama (PWA): `manifest.webmanifest` ve `sw.js`. Android'de ana ekrana eklenince WhatsApp "Sohbeti dışa aktar" paylaşım listesinde çıkar; paylaşılan dosya cihazdaki geçici önbellekten okunup hemen silinir, sunucuya gitmez.

WhatsApp veya Meta ile bağlantılı değildir.
