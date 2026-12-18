# Release APK İmzalama Rehberi (NOVA MUSIC)

Android cihazlara güvenli sürüm dağıtımı veya Google Play yayını için imzalı Release APK / AAB oluşturma adımları:

## 1. Keystore Oluşturma (Yerel Bilgisayarınızda)

```bash
keytool -genkey -v \
  -keystore nova-release.jks \
  -alias nova_release_key \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000
```

> **Önemli:** `nova-release.jks` dosyasını ve şifrelerini asla GitHub'a yüklemeyin. `.gitignore` bu dosyaları otomatik olarak engeller.

## 2. GitHub Actions ile Otomatik İmzalı Release

1. Keystore dosyasını Base64 formatına çevirin:
   ```bash
   base64 -w 0 nova-release.jks
   ```
2. GitHub deponuzda **Settings > Secrets and variables > Actions** altına şu gizli anahtarları ekleyin:
   - `YOUTUBE_API_KEY`
   - `RELEASE_KEYSTORE_BASE64`
   - `KEYSTORE_PASSWORD`
   - `KEY_ALIAS` (örn. `nova_release_key`)
   - `KEY_PASSWORD`
3. Yeni bir sürüm etiketi gönderin:
   ```bash
   git tag v1.0.0
   git push origin v1.0.0
   ```
4. GitHub Actions imzalı APK dosyasını derleyip otomatik olarak **Releases** sayfasında yayınlayacaktır.

## 3. Android Studio ile Manuel İmzalama

1. `Build > Generate Signed App Bundle or APK...` menüsünü açın.
2. `APK` seçeneğini seçin ve `nova-release.jks` dosyanızı gösterin.
3. `release` varyantını seçip derlemeyi başlatın.
