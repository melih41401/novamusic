# NOVA MUSIC — Modern Açık Kaynak Android Müzik Uygulaması

**NOVA MUSIC**, YouTube Data API v3 keşif motorunu resmi YouTube oynatıcısıyla birleştiren ve cihazınızdaki yerel ses dosyaları için tam **Android Media3 (ExoPlayer + MediaSession + Foreground Service)** arka plan oynatma desteği sunan, Kotlin ve Jetpack Compose ile geliştirilmiş modern bir Android müzik uygulamasıdır.

---

## Temel Özellikler

- **YouTube Müzik Keşfi (Resmi API):** Şarkı, sanatçı, albüm ve müzik videosu arama; trend müzikler, kategoriler, arama geçmişi ve detaylı süre/kanal bilgileri.
- **Resmi YouTube Oynatıcı Entegrasyonu:** YouTube marka ve kullanım şartlarına %100 uyumlu resmi IFrame oynatıcı. İzinsiz ses çıkarma, indirme veya reklam engelleme yöntemleri içermez.
- **Gerçek Arka Plan Oynatma (Yerel Müzikler — Android Media3):** MP3, FLAC, WAV, AAC, OGG ve M4A formatlarında ekran kapalıyken kesintisiz oynatma, kilit ekranı ve bildirim kontrolleri, kulaklık/Bluetooth medya tuşu desteği ve otomatik ses odağı (telefon araması geldiğinde duraklatma) yönetimi.
- **Room Database ile Kalıcı Kütüphane:** Favoriler, özel çalma listeleri, son dinlenenler ve arama geçmişi cihazda yerel olarak güvenle saklanır.
- **Modern Tasarım Sistemi:** Koyu ve açık tema desteği (DataStore ile kalıcı), Türkçe ve İngilizce dil seçenekleri, akıcı Jetpack Compose geçişleri ve tüm ekran boyutlarına uyumlu arayüz.
- **Otomatik APK Derleme (GitHub Actions):** Her push işleminde kurulabilir Debug APK üretilir; `v*` sürüm etiketi atıldığında otomatik GitHub Release oluşturulur.

---

## Mimari ve Teknoloji Yığını

| Katman | Teknoloji |
| :--- | :--- |
| Dil & UI | Kotlin 2.0, Jetpack Compose, Material 3 |
| Mimari | MVVM, Unidirectional Data Flow (`StateFlow`), Coroutines & Flow |
| Medya Motoru (Yerel) | AndroidX Media3 (`ExoPlayer`, `MediaSessionService`, `DefaultMediaNotificationProvider`) |
| YouTube Oynatma | Resmi YouTube IFrame Player API (`android-youtube-player`) |
| Ağ Katmanı | Retrofit 2, OkHttp, Gson (YouTube Data API v3) |
| Yerel Veritabanı | Room Database (SQLite) + Jetpack Preferences DataStore |
| Görsel Yükleme | Coil Compose |
| SDK Hedefleri | `minSdk = 26` (Android 8.0+), `targetSdk = 35` (Android 15) |

---

## Kurulum ve APK İndirme

### 1. Hazır APK İndirme (GitHub Releases / Actions)
1. Bu depoyu GitHub hesabınıza yükleyin.
2. **Settings > Secrets and variables > Actions** bölümünden `YOUTUBE_API_KEY` gizli anahtarınızı ekleyin.
3. **Actions** sekmesinde `Android CI — Build APK` iş akışını çalıştırın (veya yeni bir commit gönderin).
4. İş akışı tamamlandığında **Artifacts** bölümünden `nova-music-debug-apk` dosyasını indirip Android cihazınıza kurabilirsiniz.
5. Yeni bir sürüm etiketi (`git tag v1.0.0 && git push origin v1.0.0`) gönderdiğinizde APK otomatik olarak **Releases** sayfasında yayınlanır.

### 2. Android Studio ile Derleme
1. **Android Studio Ladybug (2024.2+)** ve **JDK 17** kurulu olduğundan emin olun.
2. Projeyi Android Studio ile açın (`File > Open > nova-music-android`).
3. Proje kök dizinindeki `local.properties.example` dosyasını kopyalayıp `local.properties` olarak adlandırın ve YouTube Data API v3 anahtarınızı girin:
   ```properties
   sdk.dir=/path/to/Android/Sdk
   YOUTUBE_API_KEY=YOUR_YOUTUBE_DATA_API_V3_KEY
   ```
4. **Gradle Sync** işleminin bitmesini bekleyin.
5. Debug APK üretmek için terminalde çalıştırın:
   ```bash
   ./gradlew assembleDebug
   ```
   Üretilen APK yolu: `app/build/outputs/apk/debug/app-debug.apk`

---

## YouTube Data API v3 Yapılandırması

1. [Google Cloud Console](https://console.cloud.google.com/) üzerinde yeni bir proje oluşturun.
2. **APIs & Services > Library** menüsünden **YouTube Data API v3** servisini etkinleştirin.
3. **Credentials > Create Credentials > API key** adımıyla anahtar oluşturun.
4. Güvenlik için API anahtarınızı **Android apps** (paket adı: `com.novamusic.app` + SHA-1 sertifika parmak izi) ve yalnızca **YouTube Data API v3** ile kısıtlayın.
5. Anahtarı yalnızca yerel `local.properties` dosyanıza veya GitHub Actions Secrets alanına ekleyin. **Asla kaynak koduna veya Git geçmişine yazmayın.**

---

## İzinler ve Gizlilik

NOVA MUSIC yalnızca çalışması için zorunlu olan izinleri ister:
- `INTERNET`: YouTube Data API v3 araması ve resmi oynatıcı içeriği için.
- `READ_MEDIA_AUDIO` (Android 13+) / `READ_EXTERNAL_STORAGE` (Android 12 ve altı): Cihazınızdaki yerel MP3/FLAC/WAV/AAC/OGG/M4A dosyalarını kütüphaneye eklemek için.
- `FOREGROUND_SERVICE` ve `FOREGROUND_SERVICE_MEDIA_PLAYBACK`: Yerel müziklerin ekran kapalıyken kesintisiz çalması için.
- `POST_NOTIFICATIONS` (Android 13+): Bildirim paneli ve kilit ekranında medya oynatma kontrollerini göstermek için.

Uygulama analitik, izleme SDK'sı veya harici kullanıcı veri toplama sistemi içermez. Tüm favoriler ve çalma listeleri yalnızca cihazınızda (Room DB) tutulur.

---

## Bilinen Teknik Sınırlamalar

Detaylı liste için [`docs/KNOWN_LIMITATIONS.md`](docs/KNOWN_LIMITATIONS.md) belgesine bakın:
1. **YouTube Arka Plan Oynatma Kısıtlaması:** YouTube'un resmi kullanım şartları ve IFrame oynatıcı kuralları gereği standart YouTube videoları ekran kilitlendiğinde arka planda ses olarak devam ettirilmez. NOVA MUSIC bu kısıtlamayı aşan izinsiz yöntemler kullanmaz; arka plan ve kilit ekranı oynatma deneyimi desteklenen **yerel müzik dosyalarında** Android Media3 üzerinden tam olarak çalışır.
2. **YouTube API Günlük Kota:** Google Cloud ücretsiz katmanı günlük 10.000 kota birimi sağlar (`search.list` isteği 100 birim tüketir).
3. **Telefon Tamamen Kapalıyken Oynatma:** Android işletim sistemi gereği cihazın gücü tamamen kapatıldığında hiçbir uygulama ses çalamaz; arka plan oynatma yalnızca ekran kilitliyken veya başka uygulamadayken çalışır.

---

## Release APK İmzalama

Mağaza veya imzalı GitHub Release dağıtımı için adım adım rehber: [`docs/RELEASE_SIGNING.md`](docs/RELEASE_SIGNING.md).

## Katkıda Bulunma & Lisans

Katkı kuralları için [`CONTRIBUTING.md`](CONTRIBUTING.md), değişiklik günlüğü için [`CHANGELOG.md`](CHANGELOG.md) dosyalarına bakın. Bu proje **MIT Lisansı** ([`LICENSE`](LICENSE)) ile açık kaynak olarak lisanslanmıştır.
