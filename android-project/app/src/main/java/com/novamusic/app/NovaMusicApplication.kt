package com.novamusic.app

import android.app.Application
import com.novamusic.app.data.local.NovaDatabase
import com.novamusic.app.data.local.PreferencesRepository
import com.novamusic.app.data.remote.YouTubeApiService
import com.novamusic.app.data.repository.MusicRepository
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory

class NovaMusicApplication : Application() {
    lateinit var database: NovaDatabase
        private set
    lateinit var preferencesRepository: PreferencesRepository
        private set
    lateinit var musicRepository: MusicRepository
        private set

    override fun onCreate() {
        super.onCreate()
        database = NovaDatabase.getInstance(this)
        preferencesRepository = PreferencesRepository(this)

        val retrofit = Retrofit.Builder()
            .baseUrl("https://www.googleapis.com/youtube/v3/")
            .addConverterFactory(GsonConverterFactory.create())
            .build()

        val youTubeApi = retrofit.create(YouTubeApiService::class.java)
        musicRepository = MusicRepository(
            context = this,
            dao = database.novaDao(),
            youTubeApi = youTubeApi
        )
    }
}
