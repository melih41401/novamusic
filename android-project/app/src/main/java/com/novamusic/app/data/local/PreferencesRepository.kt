package com.novamusic.app.data.local

import android.content.Context
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.dataStore by preferencesDataStore(name = "nova_music_prefs")

data class UserPreferences(
    val darkTheme: Boolean = true,
    val languageCode: String = "tr",
    val mediaNotificationsEnabled: Boolean = true,
    val audioNormalization: Boolean = true
)

class PreferencesRepository(private val context: Context) {
    private object Keys {
        val DARK_THEME = booleanPreferencesKey("dark_theme")
        val LANGUAGE = stringPreferencesKey("language_code")
        val NOTIFICATIONS = booleanPreferencesKey("media_notifications")
        val NORMALIZATION = booleanPreferencesKey("audio_normalization")
    }

    val preferencesFlow: Flow<UserPreferences> = context.dataStore.data.map { prefs ->
        UserPreferences(
            darkTheme = prefs[Keys.DARK_THEME] ?: true,
            languageCode = prefs[Keys.LANGUAGE] ?: "tr",
            mediaNotificationsEnabled = prefs[Keys.NOTIFICATIONS] ?: true,
            audioNormalization = prefs[Keys.NORMALIZATION] ?: true
        )
    }

    suspend fun setDarkTheme(enabled: Boolean) {
        context.dataStore.edit { it[Keys.DARK_THEME] = enabled }
    }

    suspend fun setLanguage(code: String) {
        context.dataStore.edit { it[Keys.LANGUAGE] = code }
    }

    suspend fun setMediaNotifications(enabled: Boolean) {
        context.dataStore.edit { it[Keys.NOTIFICATIONS] = enabled }
    }

    suspend fun setAudioNormalization(enabled: Boolean) {
        context.dataStore.edit { it[Keys.NORMALIZATION] = enabled }
    }
}
