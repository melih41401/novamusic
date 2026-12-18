package com.novamusic.app.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.novamusic.app.BuildConfig
import com.novamusic.app.ui.viewmodel.NovaViewModel

@Composable
fun SettingsScreen(viewModel: NovaViewModel) {
    val prefs by viewModel.preferences.collectAsState()

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        item {
            Text(text = "Profil ve Ayarlar", style = MaterialTheme.typography.headlineMedium)
        }

        item {
            SettingToggleRow(
                title = "Koyu Tema",
                subtitle = "Siyah ve antrasit zemin üzerine yüksek kontrastlı görünüm",
                checked = prefs.darkTheme,
                onCheckedChange = { viewModel.setDarkTheme(it) }
            )
        }

        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column {
                    Text("Uygulama Dili", style = MaterialTheme.typography.titleMedium)
                    Text(
                        if (prefs.languageCode == "tr") "Türkçe" else "English",
                        style = MaterialTheme.typography.labelMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
                TextButton(onClick = {
                    viewModel.setLanguage(if (prefs.languageCode == "tr") "en" else "tr")
                }) {
                    Text(if (prefs.languageCode == "tr") "English" else "Türkçe")
                }
            }
        }

        item {
            SettingToggleRow(
                title = "Medya Bildirimleri",
                subtitle = "Yerel müzik oynatılırken bildirim ve kilit ekranı kontrollerini göster",
                checked = prefs.mediaNotificationsEnabled,
                onCheckedChange = { viewModel.setMediaNotifications(it) }
            )
        }

        item {
            SettingToggleRow(
                title = "Ses Normalizasyonu",
                subtitle = "Yerel parçalar arasında dengeli ses seviyesi uygula",
                checked = prefs.audioNormalization,
                onCheckedChange = { viewModel.setAudioNormalization(it) }
            )
        }

        item {
            HorizontalDivider()
            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text("Gizlilik ve Lisans", style = MaterialTheme.typography.titleMedium)
                Text(
                    "NOVA MUSIC kişisel veri toplamaz. Tüm favoriler ve çalma listeleri yalnızca cihazınızda Room veritabanında saklanır. MIT Açık Kaynak Lisansı ile dağıtılır.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Text(
                    "Sürüm: ${BuildConfig.VERSION_NAME}",
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }
    }
}

@Composable
private fun SettingToggleRow(
    title: String,
    subtitle: String,
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit
) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Column(modifier = Modifier.weight(1f)) {
            Text(title, style = MaterialTheme.typography.titleMedium)
            Text(
                subtitle,
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
        Switch(checked = checked, onCheckedChange = onCheckedChange)
    }
}
