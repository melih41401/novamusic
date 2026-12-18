package com.novamusic.app.data.remote

import retrofit2.http.GET
import retrofit2.http.Query

data class YouTubeSearchResponse(
    val items: List<YouTubeSearchItem> = emptyList()
)

data class YouTubeSearchItem(
    val id: YouTubeVideoId = YouTubeVideoId(),
    val snippet: YouTubeSnippet = YouTubeSnippet()
)

data class YouTubeVideoId(
    val videoId: String? = null
)

data class YouTubeSnippet(
    val title: String = "",
    val channelTitle: String = "",
    val thumbnails: YouTubeThumbnails = YouTubeThumbnails()
)

data class YouTubeThumbnails(
    val high: YouTubeThumbnail? = null,
    val medium: YouTubeThumbnail? = null
)

data class YouTubeThumbnail(
    val url: String = ""
)

data class YouTubeVideosResponse(
    val items: List<YouTubeVideoDetail> = emptyList()
)

data class YouTubeVideoDetail(
    val id: String = "",
    val snippet: YouTubeSnippet = YouTubeSnippet(),
    val contentDetails: YouTubeContentDetails = YouTubeContentDetails()
)

data class YouTubeContentDetails(
    val duration: String = "PT0S"
)

interface YouTubeApiService {
    @GET("search")
    suspend fun searchMusicVideos(
        @Query("part") part: String = "snippet",
        @Query("type") type: String = "video",
        @Query("videoCategoryId") videoCategoryId: String = "10",
        @Query("maxResults") maxResults: Int = 20,
        @Query("q") query: String,
        @Query("key") apiKey: String
    ): YouTubeSearchResponse

    @GET("videos")
    suspend fun getVideoDetails(
        @Query("part") part: String = "snippet,contentDetails",
        @Query("id") videoIds: String,
        @Query("key") apiKey: String
    ): YouTubeVideosResponse

    @GET("videos")
    suspend fun getTrendingMusic(
        @Query("part") part: String = "snippet,contentDetails",
        @Query("chart") chart: String = "mostPopular",
        @Query("videoCategoryId") videoCategoryId: String = "10",
        @Query("regionCode") regionCode: String = "TR",
        @Query("maxResults") maxResults: Int = 20,
        @Query("key") apiKey: String
    ): YouTubeVideosResponse
}

object IsoDurationParser {
    private val regex = Regex("""PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?""")

    fun parseToMillis(iso: String): Long {
        val match = regex.matchEntire(iso) ?: return 0L
        val hours = match.groupValues[1].toLongOrNull() ?: 0L
        val minutes = match.groupValues[2].toLongOrNull() ?: 0L
        val seconds = match.groupValues[3].toLongOrNull() ?: 0L
        return ((hours * 3600) + (minutes * 60) + seconds) * 1000L
    }

    fun formatMillis(ms: Long): String {
        val totalSeconds = (ms / 1000L).coerceAtLeast(0L)
        val hours = totalSeconds / 3600
        val minutes = (totalSeconds % 3600) / 60
        val seconds = totalSeconds % 60
        return if (hours > 0) {
            "%d:%02d:%02d".format(hours, minutes, seconds)
        } else {
            "%d:%02d".format(minutes, seconds)
        }
    }
}
