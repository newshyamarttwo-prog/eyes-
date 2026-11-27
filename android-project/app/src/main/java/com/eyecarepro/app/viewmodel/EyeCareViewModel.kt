package com.eyecarepro.app.viewmodel

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.eyecarepro.app.EyeCareApplication
import com.eyecarepro.app.data.local.ActivityLogEntity
import com.eyecarepro.app.model.EyeCareSettings
import com.eyecarepro.app.model.FilterPreset
import com.eyecarepro.app.service.ScreenFilterOverlayService
import com.eyecarepro.app.utils.ScheduleEvaluator
import com.eyecarepro.app.worker.BreakTimerWorker
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import java.util.UUID

data class CloudAccountUiState(
    val signedIn: Boolean = false,
    val displayName: String? = null,
    val email: String? = null,
    val busy: Boolean = false,
    val statusMessage: String = "Offline local storage"
)

class EyeCareViewModel(application: Application) : AndroidViewModel(application) {
    private val app = application as EyeCareApplication
    private val dao = app.database.eyeCareDao()
    private val prefs = app.preferencesRepository
    private val remote = app.firebaseRepository

    val settings: StateFlow<EyeCareSettings> = prefs.settingsFlow.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5000),
        initialValue = EyeCareSettings()
    )

    val logs: StateFlow<List<ActivityLogEntity>> = dao.observeLogs().stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5000),
        initialValue = emptyList()
    )

    private val _timerSecondsLeft = MutableStateFlow(20 * 60)
    val timerSecondsLeft: StateFlow<Int> = _timerSecondsLeft.asStateFlow()

    private val _timerRunning = MutableStateFlow(false)
    val timerRunning: StateFlow<Boolean> = _timerRunning.asStateFlow()

    private val _restCountdownSeconds = MutableStateFlow<Int?>(null)
    val restCountdownSeconds: StateFlow<Int?> = _restCountdownSeconds.asStateFlow()

    private val _cloudState = MutableStateFlow(CloudAccountUiState())
    val cloudState: StateFlow<CloudAccountUiState> = _cloudState.asStateFlow()

    private var timerJob: Job? = null
    private var restJob: Job? = null

    init {
        viewModelScope.launch {
            val saved = prefs.settingsFlow.first()
            _timerSecondsLeft.value = saved.breakIntervalMinutes * 60
            ScreenFilterOverlayService.syncOverlay(
                context = app,
                enabled = saved.filterEnabled,
                kelvin = saved.colorTempKelvin,
                dimness = saved.dimnessPercent
            )
            BreakTimerWorker.schedule(app, saved.breakIntervalMinutes)
            refreshFromCloudIfSignedIn()
        }
    }

    private suspend fun refreshFromCloudIfSignedIn() {
        val user = remote.currentUser() ?: return
        _cloudState.value = CloudAccountUiState(
            signedIn = true,
            displayName = user.displayName,
            email = user.email,
            busy = true,
            statusMessage = "Syncing with Firebase..."
        )
        runCatching {
            val remoteProfile = remote.fetchProfile()
            if (remoteProfile != null) {
                prefs.saveSettings(remoteProfile)
                if (!_timerRunning.value) {
                    _timerSecondsLeft.value = remoteProfile.breakIntervalMinutes * 60
                }
            } else {
                remote.syncProfileUp(prefs.settingsFlow.first())
            }
            val cloudLogs = remote.fetchRecentLogs()
            if (cloudLogs.isNotEmpty()) {
                dao.insertAll(cloudLogs)
            }
        }.onSuccess {
            _cloudState.value = CloudAccountUiState(
                signedIn = true,
                displayName = user.displayName,
                email = user.email,
                busy = false,
                statusMessage = "Synced with Firebase (${user.email ?: "Signed in"})"
            )
        }.onFailure { err ->
            _cloudState.value = CloudAccountUiState(
                signedIn = true,
                displayName = user.displayName,
                email = user.email,
                busy = false,
                statusMessage = "Saved offline (${err.localizedMessage ?: "cloud unreachable"})"
            )
        }
    }

    fun signInWithGoogleToken(idToken: String) {
        viewModelScope.launch {
            _cloudState.value = _cloudState.value.copy(busy = true, statusMessage = "Signing in to Firebase...")
            runCatching {
                remote.signInWithGoogleIdToken(idToken)
            }.onSuccess {
                refreshFromCloudIfSignedIn()
            }.onFailure { err ->
                _cloudState.value = CloudAccountUiState(
                    signedIn = false,
                    busy = false,
                    statusMessage = "Sign-in failed: ${err.localizedMessage ?: "Check Firebase configuration"}"
                )
            }
        }
    }

    fun reportSignInError(message: String) {
        _cloudState.value = _cloudState.value.copy(busy = false, statusMessage = message)
    }

    fun syncNow() {
        viewModelScope.launch {
            if (remote.currentUser() == null) {
                _cloudState.value = _cloudState.value.copy(statusMessage = "Sign in to sync with Firebase.")
                return@launch
            }
            _cloudState.value = _cloudState.value.copy(busy = true, statusMessage = "Syncing with Firebase...")
            runCatching {
                remote.syncProfileUp(settings.value)
                logs.value.take(20).forEach { log ->
                    remote.pushLog(log, settings.value)
                }
                val cloudLogs = remote.fetchRecentLogs()
                if (cloudLogs.isNotEmpty()) dao.insertAll(cloudLogs)
            }.onSuccess {
                val user = remote.currentUser()
                _cloudState.value = _cloudState.value.copy(
                    busy = false,
                    statusMessage = "Synced with Firebase (${user?.email ?: "Account"})"
                )
            }.onFailure { err ->
                _cloudState.value = _cloudState.value.copy(
                    busy = false,
                    statusMessage = "Sync failed: ${err.localizedMessage ?: "Try again"}"
                )
            }
        }
    }

    fun signOut() {
        remote.signOut()
        _cloudState.value = CloudAccountUiState(
            signedIn = false,
            displayName = null,
            email = null,
            busy = false,
            statusMessage = "Signed out · Offline local storage active"
        )
    }

    fun updateSettings(transform: (EyeCareSettings) -> EyeCareSettings) {
        viewModelScope.launch {
            val prev = settings.value
            val next = ScheduleEvaluator.sanitizeSettings(transform(prev))
            prefs.saveSettings(next)
            if (!_timerRunning.value && prev.breakIntervalMinutes != next.breakIntervalMinutes) {
                _timerSecondsLeft.value = next.breakIntervalMinutes * 60
            }
            ScreenFilterOverlayService.syncOverlay(
                context = app,
                enabled = next.filterEnabled,
                kelvin = next.colorTempKelvin,
                dimness = next.dimnessPercent
            )
            BreakTimerWorker.schedule(app, next.breakIntervalMinutes)
            if (remote.currentUser() != null) {
                runCatching { remote.syncProfileUp(next) }
                    .onSuccess {
                        _cloudState.value = _cloudState.value.copy(
                            statusMessage = "Synced with Firebase (${remote.currentUser()?.email ?: "Account"})"
                        )
                    }
                    .onFailure {
                        _cloudState.value = _cloudState.value.copy(
                            statusMessage = "Saved offline (cloud sync pending)"
                        )
                    }
            }
        }
    }

    fun selectPreset(preset: FilterPreset) {
        updateSettings {
            it.copy(
                preset = preset.id,
                colorTempKelvin = preset.kelvin,
                dimnessPercent = preset.dimnessPercent,
                filterEnabled = true
            )
        }
    }

    fun toggleTimer() {
        if (_timerRunning.value) {
            timerJob?.cancel()
            _timerRunning.value = false
        } else {
            _timerRunning.value = true
            timerJob = viewModelScope.launch {
                while (_timerSecondsLeft.value > 0) {
                    delay(1000)
                    _timerSecondsLeft.value = _timerSecondsLeft.value - 1
                }
                _timerRunning.value = false
                _timerSecondsLeft.value = settings.value.breakIntervalMinutes * 60
                startRestModal()
            }
        }
    }

    fun resetTimer() {
        timerJob?.cancel()
        _timerRunning.value = false
        _timerSecondsLeft.value = settings.value.breakIntervalMinutes * 60
    }

    fun startRestModal() {
        restJob?.cancel()
        val totalRest = settings.value.breakDurationSeconds.coerceIn(10, 120)
        _restCountdownSeconds.value = totalRest
        restJob = viewModelScope.launch {
            while ((_restCountdownSeconds.value ?: 0) > 0) {
                delay(1000)
                val current = _restCountdownSeconds.value ?: break
                if (current <= 1) {
                    completeRestModal()
                    break
                } else {
                    _restCountdownSeconds.value = current - 1
                }
            }
        }
    }

    fun completeRestModal() {
        restJob?.cancel()
        _restCountdownSeconds.value = null
        logActivity(
            type = "break_completed",
            title = "20-20-20 Distance Rest",
            durationSeconds = settings.value.breakDurationSeconds,
            notes = "Completed 20-20-20 distance eye rest."
        )
    }

    fun skipRestModal() {
        restJob?.cancel()
        _restCountdownSeconds.value = null
        logActivity(
            type = "break_skipped",
            title = "20-20-20 Break Skipped",
            durationSeconds = 0,
            notes = "Skipped scheduled 20-20-20 break."
        )
    }

    fun logActivity(
        type: String,
        title: String,
        durationSeconds: Int,
        notes: String
    ) {
        viewModelScope.launch {
            val uid = remote.currentUser()?.uid ?: "local-guest"
            val entry = ActivityLogEntity(
                id = "log_${UUID.randomUUID().toString().replace("-", "").take(16)}",
                userId = uid,
                type = type,
                title = title.trim().ifBlank { "EyeCare Entry" }.take(100),
                durationSeconds = durationSeconds.coerceIn(0, 7200),
                kelvinAtTime = settings.value.colorTempKelvin,
                notes = notes.trim().take(280),
                createdAtMs = System.currentTimeMillis()
            )
            dao.insertLog(entry)
            if (remote.currentUser() != null) {
                runCatching { remote.pushLog(entry, settings.value) }
            }
        }
    }

    fun deleteLog(logId: String) {
        viewModelScope.launch {
            dao.deleteLogById(logId)
            if (remote.currentUser() != null) {
                runCatching { remote.deleteRemoteLog(logId) }
            }
        }
    }
}
