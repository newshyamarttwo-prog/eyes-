package com.eyecarepro.app

import android.app.Application
import com.eyecarepro.app.data.local.EyeCareDatabase
import com.eyecarepro.app.data.preferences.UserPreferencesRepository
import com.eyecarepro.app.data.remote.FirebaseSyncRepository

class EyeCareApplication : Application() {
    val database by lazy { EyeCareDatabase.getInstance(this) }
    val preferencesRepository by lazy { UserPreferencesRepository(this) }
    val firebaseRepository by lazy { FirebaseSyncRepository() }
}
