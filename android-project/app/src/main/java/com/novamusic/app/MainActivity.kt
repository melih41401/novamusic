package com.novamusic.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.lifecycle.viewmodel.compose.viewModel
import com.novamusic.app.ui.navigation.NovaNavHost
import com.novamusic.app.ui.theme.NovaMusicTheme
import com.novamusic.app.ui.viewmodel.NovaViewModel

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()

        val app = application as NovaMusicApplication
        setContent {
            val viewModel: NovaViewModel = viewModel(
                factory = NovaViewModel.factory(
                    context = applicationContext,
                    repository = app.musicRepository,
                    preferencesRepository = app.preferencesRepository
                )
            )
            val prefs by viewModel.preferences.collectAsState()

            NovaMusicTheme(darkTheme = prefs.darkTheme) {
                NovaNavHost(viewModel = viewModel)
            }
        }
    }
}
