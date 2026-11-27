package com.eyecarepro.app

import android.app.Application
import com.eyecarepro.app.data.local.EyeCareDatabase
import com.eyecarepro.app.data.preferences.UserPreferencesRepository
import com.eyecarepro.app.data.remote.FirebaseSyncRepository
import com.google.firebase.FirebaseApp
import com.google.firebase.FirebaseOptions

class EyeCareApplication : Application() {
    val database by lazy { EyeCareDatabase.getInstance(this) }
    val preferencesRepository by lazy { UserPreferencesRepository(this) }
    val firebaseRepository by lazy { FirebaseSyncRepository(this) }

    override fun onCreate() {
        super.onCreate()
        if (FirebaseApp.getApps(this).isEmpty()) {
            val fallbackOptions = FirebaseOptions.Builder()
                .setProjectId("maximal-lodge-q0z9n")
                .setApplicationId("1:28931691912:web:35b9f23f01c34ef090d63d")
                .setApiKey("AIzaSyAglVPQKHCL2KL4030mSMaMCKWBkXKwYe8")
                .setStorageBucket("maximal-lodge-q0z9n.firebasestorage.app")
                .setGcmSenderId("28931691912")
                .build()
            runCatching { FirebaseApp.initializeApp(this, fallbackOptions) }
        }
    }
}
