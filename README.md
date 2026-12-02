# Çiz-Bil — Gerçek Zamanlı Çizim ve Tahmin Oyunu

Tarayıcıda çalışan, Türkçe kelimelerle sırayla çizim yapıp kelime tahmin etmeye dayalı küçük bir çok oyunculu oyun demosu. İstemci ve Node.js sunucusu WebSocket üzerinden oda durumunu ve turları senkronize eder.

> **Durum:** Prototip/demo. Hesap sistemi, kalıcı kayıt, moderasyon ve üretim ortamı güvenlik katmanları bulunmaz. Yalnızca yerel geliştirme için çalıştırın.

## Özellikler

- Oda tabanlı gerçek zamanlı oyun
- Çizim sırası, süreli tur ve puanlama
- Türkçe kelime havuzu
- Deneme için bot oyuncular
- Tek Node.js bağımlılığı: `ws`

## Gereksinimler

- Node.js 18 veya üzeri
- npm

## Başlatma

```bash
npm install
npm start
```

Ardından `http://localhost:3000` adresini açın. Sunucu portu `PORT` ortam değişkeniyle değiştirilebilir.

## Teknoloji

- Node.js ve yerleşik HTTP sunucusu
- WebSocket (`ws`)
- HTML, CSS ve tarayıcı JavaScript'i

## Sınırlar

Bu demo kimlik doğrulama veya kötüye kullanım önleme içermez. İnternete açık dağıtım için oda erişimi, giriş doğrulaması, oran sınırlama, içerik moderasyonu ve sunucu güvenliği eklenmelidir.
