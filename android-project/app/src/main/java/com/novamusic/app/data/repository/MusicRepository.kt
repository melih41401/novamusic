package com.novamusic.app.data.repository

import android.content.Context
import android.media.MediaMetadataRetriever
import android.net.Uri
import android.provider.OpenableColumns
import com.novamusic.app.BuildConfig
import com.novamusic.app.data.local.NovaDao
import com.novamusic.app.data.local.PlaylistEntity
import com.novamusic.app.data.local.PlaylistTrackCrossRef
import com.novamusic.app.data.local.RecentPlayEntity
import com.novamusic.app.data.local.SearchHistoryEntity
import com.novamusic.app.data.local.TrackEntity
import com.novamusic.app.data.local.TrackSource
import com.novamusic.app.data.remote.IsoDurationParser
import com.novamusic.app.data.remote.YouTubeApiService
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File

class MusicRepository(
    private val context: Context,
    private val dao: NovaDao,
    private val youTubeApi: YouTubeApiService
) {
    val favorites = dao.observeFavorites()
    val localTracks = dao.observeLocalTracks()
    val recentTracks = dao.observeRecentTracks()
    val playlists = dao.observePlaylistsWithTracks()
    val searchHistory = dao.observeSearchHistory()

    suspend fun searchYouTube(query: String): Result<List<TrackEntity>> = withContext(Dispatchers.IO) {
        val trimmed = query.trim()
        if (trimmed.isEmpty()) return@withContext Result.success(emptyList())
        dao.upsertSearchQuery(SearchHistoryEntity(query = trimmed))

        val apiKey = BuildConfig.YOUTUBE_API_KEY
        if (apiKey.isBlank()) {
            return@withContext Result.failure(
                IllegalStateException("YOUTUBE_API_KEY tanımlı değil. local.properties dosyasını yapılandırın.")
            )
        }

        runCatching {
            val searchResp = youTubeApi.searchMusicVideos(query = trimmed, apiKey = apiKey)
            val ids = searchResp.items.mapNotNull { it.id.videoId }
            if (ids.isEmpty()) return@runCatching emptyList()

            val detailResp = youTubeApi.getVideoDetails(
                videoIds = ids.joinToString(","),
                apiKey = apiKey
            )
            detailResp.items.map { item ->
                val durationMs = IsoDurationParser.parseToMillis(item.contentDetails.duration)
                val existing = dao.getTrackById("yt_${item.id}")
                TrackEntity(
                    id = "yt_${item.id}",
                    title = item.snippet.title,
                    artist = item.snippet.channelTitle,
                    thumbnailUrl = item.snippet.thumbnails.high?.url
                        ?: item.snippet.thumbnails.medium?.url
                        ?: "https://i.ytimg.com/vi/${item.id}/hqdefault.jpg",
                    durationLabel = IsoDurationParser.formatMillis(durationMs),
                    durationMs = durationMs,
                    source = TrackSource.YOUTUBE.name,
                    contentType = "YouTube Müzik",
                    uriOrVideoId = item.id,
                    isFavorite = existing?.isFavorite ?: false
                )
            }
        }
    }

    suspend fun fetchTrendingMusic(regionCode: String = "TR"): Result<List<TrackEntity>> =
        withContext(Dispatchers.IO) {
            val apiKey = BuildConfig.YOUTUBE_API_KEY
            if (apiKey.isBlank()) {
                return@withContext Result.failure(
                    IllegalStateException("YOUTUBE_API_KEY eksik.")
                )
            }
            runCatching {
                val resp = youTubeApi.getTrendingMusic(regionCode = regionCode, apiKey = apiKey)
                resp.items.map { item ->
                    val durationMs = IsoDurationParser.parseToMillis(item.contentDetails.duration)
                    val existing = dao.getTrackById("yt_${item.id}")
                    TrackEntity(
                        id = "yt_${item.id}",
                        title = item.snippet.title,
                        artist = item.snippet.channelTitle,
                        thumbnailUrl = item.snippet.thumbnails.high?.url
                            ?: "https://i.ytimg.com/vi/${item.id}/hqdefault.jpg",
                        durationLabel = IsoDurationParser.formatMillis(durationMs),
                        durationMs = durationMs,
                        source = TrackSource.YOUTUBE.name,
                        contentType = "Trend Müzik",
                        uriOrVideoId = item.id,
                        isFavorite = existing?.isFavorite ?: false
                    )
                }
            }
        }

    suspend fun importLocalAudioUri(uri: Uri): TrackEntity = withContext(Dispatchers.IO) {
        runCatching {
            context.contentResolver.takePersistableUriPermission(
                uri,
                android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION
            )
        }

        val rawFileName = queryFileName(uri) ?: "Yerel Ses Dosyası.mp3"
        val safeExt = rawFileName.substringAfterLast('.', "mp3")
            .lowercase()
            .replace(Regex("[^a-z0-9]"), "")
            .ifBlank { "mp3" }
        val trackId = "local_${uri.toString().hashCode().toUInt()}"

        // Copy into app-private offline storage so offline playback survives reboots and OEM URI expiry
        val offlineDir = File(context.filesDir, "offline_audio").apply { mkdirs() }
        val offlineFile = File(offlineDir, "$trackId.$safeExt")
        val resolvedUri: Uri = runCatching {
            context.contentResolver.openInputStream(uri)?.use { input ->
                offlineFile.outputStream().use { output -> input.copyTo(output) }
            }
            if (offlineFile.exists() && offlineFile.length() > 0L) Uri.fromFile(offlineFile) else uri
        }.getOrDefault(uri)

        val retriever = MediaMetadataRetriever()
        var title = rawFileName
        var artist = "Bilinmeyen Sanatçı"
        var durationMs = 0L

        try {
            retriever.setDataSource(context, resolvedUri)
            retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_TITLE)?.takeIf { it.isNotBlank() }?.let {
                title = it
            }
            retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_ARTIST)?.takeIf { it.isNotBlank() }?.let {
                artist = it
            }
            durationMs = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION)?.toLongOrNull() ?: 0L
        } catch (_: Throwable) {
            // Keep filename fallback if metadata tags are absent
        } finally {
            retriever.release()
        }

        val extension = safeExt.uppercase()
        val track = TrackEntity(
            id = trackId,
            title = title.substringBeforeLast('.'),
            artist = artist,
            thumbnailUrl = "",
            durationLabel = IsoDurationParser.formatMillis(durationMs),
            durationMs = durationMs,
            source = TrackSource.LOCAL.name,
            contentType = "Yerel $extension",
            uriOrVideoId = resolvedUri.toString(),
            isFavorite = false
        )
        dao.upsertTrack(track)
        track
    }

    private fun queryFileName(uri: Uri): String? {
        context.contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { cursor ->
            if (cursor.moveToFirst()) {
                val idx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                if (idx >= 0) return cursor.getString(idx)
            }
        }
        return null
    }

    suspend fun recordRecentPlay(track: TrackEntity) {
        val existing = dao.getTrackById(track.id)
        dao.upsertTrack(track.copy(isFavorite = existing?.isFavorite ?: track.isFavorite))
        dao.insertRecentPlay(RecentPlayEntity(trackId = track.id))
    }

    suspend fun toggleFavorite(track: TrackEntity) {
        val existing = dao.getTrackById(track.id)
        val nextFav = !(existing?.isFavorite ?: track.isFavorite)
        dao.upsertTrack(track.copy(isFavorite = nextFav))
        dao.setFavorite(track.id, nextFav)
    }

    suspend fun createPlaylist(name: String): Long = dao.createPlaylist(PlaylistEntity(name = name.trim()))
    suspend fun renamePlaylist(id: Long, newName: String) = dao.renamePlaylist(id, newName.trim())
    suspend fun deletePlaylist(id: Long) = dao.deletePlaylist(id)

    suspend fun addTrackToPlaylist(playlistId: Long, track: TrackEntity) {
        val existing = dao.getTrackById(track.id)
        dao.upsertTrack(track.copy(isFavorite = existing?.isFavorite ?: track.isFavorite))
        dao.addTrackToPlaylist(PlaylistTrackCrossRef(playlistId = playlistId, trackId = track.id))
    }

    suspend fun removeTrackFromPlaylist(playlistId: Long, trackId: String) =
        dao.removeTrackFromPlaylist(playlistId, trackId)

    suspend fun clearSearchHistory() = dao.clearSearchHistory()
}
