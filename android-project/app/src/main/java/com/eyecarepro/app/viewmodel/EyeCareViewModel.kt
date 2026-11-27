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
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import java.util.UUID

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

    private val _syncMessage = MutableStateFlow("Offline local storage")
    val syncMessage: StateFlow<String> = _syncMessage.asStateFlow()

    private var timerJob: Job? = null

    init {
        viewModelScope.launch {
            if (remote.currentUser() != null) {
                _syncMessage.value = "Synced with Firebase"
                runCatching {
                    val cloudLogs = remote.fetchRecentLogs()
                    if (cloudLogs.isNotEmpty()) dao.insertAll(cloudLogs)
                }
            }
        }
    }

    fun updateSettings(transform: (EyeCareSettings) -> EyeCareSettings) {
        viewModelScope.launch {
            val next = ScheduleEvaluator.sanitizeSettings(transform(settings.value))
            prefs.saveSettings(next)
            ScreenFilterOverlayService.syncOverlay(
                context = app,
                enabled = next.filterEnabled,
                kelvin = next.colorTempKelvin,
                dimness = next.dimnessPercent
            )
            BreakTimerWorker.schedule(app, next.breakIntervalMinutes)
            if (remote.currentUser() != null) {
                runCatching { remote.syncProfileUp(next) }
                    .onSuccess { _syncMessage.value = "Synced with Firebase" }
                    .onFailure { _syncMessage.value = "Saved offline (sync pending)" }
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
                logActivity(
                    type = "break_completed",
                    title = "20-20-20 Distance Rest",
                    durationSeconds = settings.value.breakDurationSeconds,
                    notes = "Completed scheduled 20-20-20 rest."
                )
                _timerSecondsLeft.value = settings.value.breakIntervalMinutes * 60
            }
        }
    }

    fun resetTimer() {
        timerJob?.cancel()
        _timerRunning.value = false
        _timerSecondsLeft.value = settings.value.breakIntervalMinutes * 60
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
                runCatching { remote.pushLog(entry) }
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
