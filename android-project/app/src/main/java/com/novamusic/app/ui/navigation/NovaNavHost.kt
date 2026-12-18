package com.novamusic.app.ui.navigation

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Explore
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.LibraryMusic
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.novamusic.app.data.local.TrackSource
import com.novamusic.app.ui.screens.ExploreScreen
import com.novamusic.app.ui.screens.FavoritesScreen
import com.novamusic.app.ui.screens.HomeScreen
import com.novamusic.app.ui.screens.LibraryScreen
import com.novamusic.app.ui.screens.NowPlayingScreen
import com.novamusic.app.ui.screens.SettingsScreen
import com.novamusic.app.ui.viewmodel.NovaViewModel

@Composable
fun NovaNavHost(viewModel: NovaViewModel) {
    var selectedTab by rememberSaveable { mutableIntStateOf(0) }
    val currentTrack by viewModel.currentTrack.collectAsState()
    val showPlayer by viewModel.showPlayerSheet.collectAsState()
    val localState by viewModel.localPlaybackState.collectAsState()

    val tabs = listOf(
        "Ana Sayfa" to Icons.Default.Home,
        "Keşfet" to Icons.Default.Explore,
        "Kütüphane" to Icons.Default.LibraryMusic,
        "Favoriler" to Icons.Default.Favorite,
        "Ayarlar" to Icons.Default.Settings
    )

    if (showPlayer && currentTrack != null) {
        NowPlayingScreen(
            viewModel = viewModel,
            track = currentTrack!!,
            onCollapse = { viewModel.setPlayerSheetVisible(false) }
        )
        return
    }

    Scaffold(
        bottomBar = {
            Column {
                currentTrack?.let { active ->
                    Surface(
                        color = MaterialTheme.colorScheme.surfaceVariant,
                        tonalElevation = 4.dp,
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable { viewModel.setPlayerSheetVisible(true) }
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 16.dp, vertical = 10.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = active.title,
                                    style = MaterialTheme.typography.titleMedium,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                                Text(
                                    text = "${active.artist} · ${active.contentType}",
                                    style = MaterialTheme.typography.labelMedium,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                            Spacer(modifier = Modifier.width(8.dp))
                            if (active.source == TrackSource.LOCAL.name) {
                                IconButton(onClick = { viewModel.playerController.togglePlayPause() }) {
                                    Icon(
                                        imageVector = if (localState.isPlaying) Icons.Default.Pause else Icons.Default.PlayArrow,
                                        contentDescription = "Oynat / Duraklat"
                                    )
                                }
                            }
                        }
                    }
                }

                NavigationBar(containerColor = MaterialTheme.colorScheme.surface) {
                    tabs.forEachIndexed { index, (label, icon) ->
                        NavigationBarItem(
                            selected = selectedTab == index,
                            onClick = { selectedTab = index },
                            icon = { Icon(icon, contentDescription = label) },
                            label = { Text(label, maxLines = 1, overflow = TextOverflow.Ellipsis) }
                        )
                    }
                }
            }
        }
    ) { innerPadding ->
        Surface(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding),
            color = MaterialTheme.colorScheme.background
        ) {
            when (selectedTab) {
                0 -> HomeScreen(viewModel = viewModel, onOpenExplore = { selectedTab = 1 })
                1 -> ExploreScreen(viewModel = viewModel)
                2 -> LibraryScreen(viewModel = viewModel)
                3 -> FavoritesScreen(viewModel = viewModel)
                else -> SettingsScreen(viewModel = viewModel)
            }
        }
    }
}
