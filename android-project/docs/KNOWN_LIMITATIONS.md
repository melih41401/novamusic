# Bilinen Teknik Sınırlamalar — NOVA MUSIC

NOVA MUSIC şeffaf, yasalara ve platform kurallarına tam uyumlu bir mimari izler. Aşağıdaki teknik sınırlar tasarım gereği bilinçli olarak korunmuştur:

1. **YouTube Arka Plan Oynatma Sınırlaması:**
   YouTube Data API v3 yalnızca arama ve meta veri sağlar; doğrudan ses akışı vermez. Resmi YouTube IFrame oynatıcısı ise YouTube Hizmet Şartları gereği ekran kilitlendiğinde veya uygulama arka plana alındığında oynatmayı duraklatır. NOVA MUSIC izinsiz ses çıkarma veya politika ihlali yapan yöntemler içermez. Ekran kapalıyken arka plan dinleme özelliği, cihazdaki **yerel ses dosyaları** (MP3, FLAC, WAV, AAC, OGG, M4A) için Android Media3 `MediaSessionService` üzerinden tam olarak desteklenir.

2. **Cihaz Tamamen Kapalıyken Oynatma:**
   Android donanım ve işletim sistemi mimarisi gereği telefonun gücü tamamen kapatıldığında ses çıkışı yapılamaz. Arka plan oynatma, cihaz açık ancak ekran kilitliyken veya başka uygulamadayken çalışır.

3. **YouTube Data API v3 Günlük Kota Limiti:**
   Google Cloud ücretsiz API kotası günlük 10.000 birimdir. Her `search.list` isteği 100 birim, her `videos.list` isteği 1 birim tüketir. Yoğun kullanımda Google Cloud Console üzerinden ek kota tanımlanması gerekebilir.

4. **APK Derleme Ortamı:**
   Bu proje tam Android Studio (Gradle 8.9 + JDK 17 + Android SDK 35) uyumludur. APK dosyası, depoyu GitHub'a yüklediğinizde `.github/workflows/android-ci.yml` iş akışı tarafından otomatik olarak veya yerel bilgisayarınızda Android Studio / `./gradlew assembleDebug` komutuyla derlenir.
