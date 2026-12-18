# NOVA MUSIC'e Katkıda Bulunma Rehberi

NOVA MUSIC açık kaynak projesine katkı sağlamayı düşündüğünüz için teşekkür ederiz.

## Geliştirme Kuralları

1. **YouTube Kullanım Şartlarına Uyum:** YouTube'dan izinsiz ses akışı çıkarma, indirme, reklam engelleme veya resmi oynatıcı kısıtlamalarını aşan pull request'ler kabul edilmez.
2. **Gizli Anahtar Güvenliği:** `local.properties`, keystore (`*.jks`, `*.keystore`) veya API anahtarlarını asla commit etmeyin.
3. **Mimari Tutarlılık:** Yeni özellikler MVVM katman yapısına (`data/local`, `data/remote`, `data/repository`, `player`, `ui/viewmodel`, `ui/screens`) uygun yazılmalıdır.
4. **Kod Stili:** Kotlin resmi stil rehberini (`ktlint` / Android Studio Kotlin formatter) takip edin.

## Pull Request Süreci

1. Depoyu fork'layın ve anlamlı bir branch oluşturun (`git checkout -b feat/yeni-ozellik`).
2. Değişikliklerinizi test edin (`./gradlew testDebugUnitTest assembleDebug`).
3. Açıklayıcı bir commit mesajı ile gönderin ve Pull Request açın.
