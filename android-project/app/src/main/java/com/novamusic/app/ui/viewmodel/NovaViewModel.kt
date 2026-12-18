package com.novamusic.app.ui.viewmodel

import android.content.Context
import android.net.Uri
import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.novamusic.app.data.local.PlaylistWithTracks
import com.novamusic.app.data.local.PreferencesRepository
import com.novamusic.app.data.local.SearchHistoryEntity
import com.novamusic.app.data.local.TrackEntity
import com.novamusic.app.data.local.TrackSource
import com.novamusic.app.data.local.UserPreferences
import com.novamusic.app.data.repository.MusicRepository
import com.novamusic.app.player.LocalPlaybackState
import com.novamusic.app.player.PlayerController
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

data class SearchUiState(
    val query: String = "",
    val isLoading: Boolean = false,
    val results: List<TrackEntity> = emptyList(),
    val errorMessage: String? = null
)

class NovaViewModel(
    context: Context,
    private val repository: MusicRepository,
    private val preferencesRepository: PreferencesRepository
) : ViewModel() {

    val playerController = PlayerController(context.applicationContext, viewModelScope)

    val preferences: StateFlow<UserPreferences> = preferencesRepository.preferencesFlow
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), UserPreferences())

    val favorites: StateFlow<List<TrackEntity>> = repository.favorites
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())

    val localTracks: StateFlow<List<TrackEntity>> = repository.localTracks
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())

    val recentTracks: StateFlow<List<TrackEntity>> = repository.recentTracks
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())

    val playlists: StateFlow<List<PlaylistWithTracks>> = repository.playlists
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())

    val searchHistory: StateFlow<List<SearchHistoryEntity>> = repository.searchHistory
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())

    val localPlaybackState: StateFlow<LocalPlaybackState> = playerController.state

    private val _trendingTracks = MutableStateFlow<List<TrackEntity>>(emptyList())
    val trendingTracks: StateFlow<List<TrackEntity>> = _trendingTracks.asStateFlow()

    private val _searchState = MutableStateFlow(SearchUiState())
    val searchState: StateFlow<SearchUiState> = _searchState.asStateFlow()

    private val _currentTrack = MutableStateFlow<TrackEntity?>(null)
    val currentTrack: StateFlow<TrackEntity?> = _currentTrack.asStateFlow()

    private val _queue = MutableStateFlow<List<TrackEntity>>(emptyList())
    val queue: StateFlow<List<TrackEntity>> = _queue.asStateFlow()

    private val _showPlayerSheet = MutableStateFlow(false)
    val showPlayerSheet: StateFlow<Boolean> = _showPlayerSheet.asStateFlow()

    init {
        playerController.connect()
        loadTrending()
    }

    fun loadTrending() {
        viewModelScope.launch {
            repository.fetchTrendingMusic("TR").onSuccess { items ->
                _trendingTracks.value = items
            }
        }
    }

    fun updateSearchQuery(q: String) {
        _searchState.value = _searchState.value.copy(query = q)
    }

    fun performSearch(query: String = _searchState.value.query) {
        val cleaned = query.trim()
        if (cleaned.isEmpty()) return
        viewModelScope.launch {
            _searchState.value = _searchState.value.copy(query = cleaned, isLoading = true, errorMessage = null)
            repository.searchYouTube(cleaned)
                .onSuccess { list ->
                    _searchState.value = _searchState.value.copy(isLoading = false, results = list)
                }
                .onFailure { err ->
                    _searchState.value = _searchState.value.copy(
                        isLoading = false,
                        errorMessage = err.message ?: "Arama sırasında bir hata oluştu."
                    )
                }
        }
    }

    fun playTrack(track: TrackEntity, queueContext: List<TrackEntity> = listOf(track)) {
        _currentTrack.value = track
        _queue.value = queueContext.ifEmpty { listOf(track) }
        _showPlayerSheet.value = true

        viewModelScope.launch {
            repository.recordRecentPlay(track)
        }

        if (track.source == TrackSource.LOCAL.name) {
            val localOnly = queueContext.filter { it.source == TrackSource.LOCAL.name }.ifEmpty { listOf(track) }
            val index = localOnly.indexOfFirst { it.id == track.id }.coerceAtLeast(0)
            playerController.playLocalQueue(localOnly, index)
        } else {
            // Pause local Media3 playback before switching to official YouTube player
            playerController.pause()
        }
    }

    fun playNextInQueue() {
        val current = _currentTrack.value ?: return
        val list = _queue.value
        val idx = list.indexOfFirst { it.id == current.id }
        if (idx in 0 until list.lastIndex) {
            playTrack(list[idx + 1], list)
        }
    }

    fun playPreviousInQueue() {
        val current = _currentTrack.value ?: return
        val list = _queue.value
        val idx = list.indexOfFirst { it.id == current.id }
        if (idx > 0) {
            playTrack(list[idx - 1], list)
        }
    }

    fun setPlayerSheetVisible(visible: Boolean) {
        _showPlayerSheet.value = visible
    }

    fun toggleFavorite(track: TrackEntity) {
        viewModelScope.launch {
            repository.toggleFavorite(track)
            if (_currentTrack.value?.id == track.id) {
                _currentTrack.value = _currentTrack.value?.copy(isFavorite = !track.isFavorite)
            }
        }
    }

    fun importLocalFiles(uris: List<Uri>) {
        viewModelScope.launch {
            uris.forEach { uri -> repository.importLocalAudioUri(uri) }
        }
    }

    fun createPlaylist(name: String) {
        if (name.isBlank()) return
        viewModelScope.launch { repository.createPlaylist(name) }
    }

    fun renamePlaylist(id: Long, newName: String) {
        if (newName.isBlank()) return
        viewModelScope.launch { repository.renamePlaylist(id, newName) }
    }

    fun deletePlaylist(id: Long) {
        viewModelScope.launch { repository.deletePlaylist(id) }
    }

    fun addTrackToPlaylist(playlistId: Long, track: TrackEntity) {
        viewModelScope.launch { repository.addTrackToPlaylist(playlistId, track) }
    }

    fun removeTrackFromPlaylist(playlistId: Long, trackId: String) {
        viewModelScope.launch { repository.removeTrackFromPlaylist(playlistId, trackId) }
    }

    fun clearSearchHistory() {
        viewModelScope.launch { repository.clearSearchHistory() }
    }

    fun setDarkTheme(enabled: Boolean) {
        viewModelScope.launch { preferencesRepository.setDarkTheme(enabled) }
    }

    fun setLanguage(code: String) {
        viewModelScope.launch { preferencesRepository.setLanguage(code) }
    }

    fun setMediaNotifications(enabled: Boolean) {
        viewModelScope.launch { preferencesRepository.setMediaNotifications(enabled) }
    }

    fun setAudioNormalization(enabled: Boolean) {
        viewModelScope.launch { preferencesRepository.setAudioNormalization(enabled) }
    }

    companion object {
        fun factory(
            context: Context,
            repository: MusicRepository,
            preferencesRepository: PreferencesRepository
        ): ViewModelProvider.Factory = object : ViewModelProvider.Factory {
            @Suppress("UNCHECKED_CAST")
            override fun <T : ViewModel> create(modelClass: Class<T>): T {
                return NovaViewModel(context, repository, preferencesRepository) as T
            }
        }
    }
}
