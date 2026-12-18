package com.novamusic.app.ui.screens

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.novamusic.app.ui.viewmodel.NovaViewModel

@Composable
fun LibraryScreen(viewModel: NovaViewModel) {
    val localTracks by viewModel.localTracks.collectAsState()
    val playlists by viewModel.playlists.collectAsState()
    var showCreateDialog by remember { mutableStateOf(false) }
    var newPlaylistName by remember { mutableStateOf("") }

    val audioPicker = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenMultipleDocuments()
    ) { uris ->
        if (uris.isNotEmpty()) {
            viewModel.importLocalFiles(uris)
        }
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        item {
            Text(text = "Kütüphane", style = MaterialTheme.typography.headlineMedium)
            Spacer(modifier = Modifier.height(12.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                Button(onClick = {
                    audioPicker.launch(
                        arrayOf(
                            "audio/mpeg",
                            "audio/flac",
                            "audio/wav",
                            "audio/x-wav",
                            "audio/aac",
                            "audio/ogg",
                            "audio/mp4",
                            "audio/*"
                        )
                    )
                }) {
                    Text("Yerel Müzik Ekle")
                }
                OutlinedButton(onClick = { showCreateDialog = true }) {
                    Text("Yeni Liste")
                }
            }
        }

        item {
            Text(text = "Çalma Listeleri (${playlists.size})", style = MaterialTheme.typography.titleLarge)
        }
        items(playlists, key = { it.playlist.playlistId }) { pl ->
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clickable {
                        pl.tracks.firstOrNull()?.let { viewModel.playTrack(it, pl.tracks) }
                    }
                    .padding(vertical = 8.dp),
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Column {
                    Text(pl.playlist.name, style = MaterialTheme.typography.titleMedium)
                    Text(
                        "${pl.tracks.size} parça",
                        style = MaterialTheme.typography.labelMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
                TextButton(onClick = { viewModel.deletePlaylist(pl.playlist.playlistId) }) {
                    Text("Sil")
                }
            }
        }

        item {
            Text(
                text = "Yerel Ses Dosyaları (${localTracks.size}) — Media3 Arka Plan Destekli",
                style = MaterialTheme.typography.titleLarge
            )
        }
        items(localTracks, key = { it.id }) { track ->
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clickable { viewModel.playTrack(track, localTracks) }
                    .padding(vertical = 8.dp)
            ) {
                Text(track.title, style = MaterialTheme.typography.titleMedium)
                Text(
                    "${track.artist} · ${track.durationLabel} · ${track.contentType}",
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }
    }

    if (showCreateDialog) {
        AlertDialog(
            onDismissRequest = { showCreateDialog = false },
            title = { Text("Yeni Çalma Listesi") },
            text = {
                OutlinedTextField(
                    value = newPlaylistName,
                    onValueChange = { newPlaylistName = it },
                    label = { Text("Liste adı") },
                    singleLine = true
                )
            },
            confirmButton = {
                TextButton(onClick = {
                    viewModel.createPlaylist(newPlaylistName)
                    newPlaylistName = ""
                    showCreateDialog = false
                }) {
                    Text("Oluştur")
                }
            },
            dismissButton = {
                TextButton(onClick = { showCreateDialog = false }) {
                    Text("İptal")
                }
            }
        )
    }
}
