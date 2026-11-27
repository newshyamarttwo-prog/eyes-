package com.eyecarepro.app.data.preferences

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.core.stringSetPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.eyecarepro.app.model.EyeCareSettings
import com.eyecarepro.app.utils.ScheduleEvaluator
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.dataStore: DataStore<Preferences> by preferencesDataStore(name = "eyecare_prefs")

class UserPreferencesRepository(private val context: Context) {

    private object Keys {
        val DISPLAY_NAME = stringPreferencesKey("display_name")
        val FILTER_ENABLED = booleanPreferencesKey("filter_enabled")
        val KELVIN = intPreferencesKey("color_temp_kelvin")
        val DIMNESS = intPreferencesKey("dimness_percent")
        val PRESET = stringPreferencesKey("preset")
        val BREAK_INTERVAL = intPreferencesKey("break_interval_minutes")
        val BREAK_DURATION = intPreferencesKey("break_duration_seconds")
        val NIGHT_ENABLED = booleanPreferencesKey("night_schedule_enabled")
        val NIGHT_START = stringPreferencesKey("night_start_time")
        val NIGHT_END = stringPreferencesKey("night_end_time")
        val FADE_MINUTES = intPreferencesKey("fade_minutes")
        val ACTIVE_DAYS = stringSetPreferencesKey("active_days")
        val XIAOMI_CHECKLIST = stringSetPreferencesKey("xiaomi_checklist")
    }

    val settingsFlow: Flow<EyeCareSettings> = context.dataStore.data.map { prefs ->
        val defaults = EyeCareSettings()
        ScheduleEvaluator.sanitizeSettings(
            EyeCareSettings(
                displayName = prefs[Keys.DISPLAY_NAME] ?: defaults.displayName,
                filterEnabled = prefs[Keys.FILTER_ENABLED] ?: defaults.filterEnabled,
                colorTempKelvin = prefs[Keys.KELVIN] ?: defaults.colorTempKelvin,
                dimnessPercent = prefs[Keys.DIMNESS] ?: defaults.dimnessPercent,
                preset = prefs[Keys.PRESET] ?: defaults.preset,
                breakIntervalMinutes = prefs[Keys.BREAK_INTERVAL] ?: defaults.breakIntervalMinutes,
                breakDurationSeconds = prefs[Keys.BREAK_DURATION] ?: defaults.breakDurationSeconds,
                nightScheduleEnabled = prefs[Keys.NIGHT_ENABLED] ?: defaults.nightScheduleEnabled,
                nightStartTime = prefs[Keys.NIGHT_START] ?: defaults.nightStartTime,
                nightEndTime = prefs[Keys.NIGHT_END] ?: defaults.nightEndTime,
                fadeMinutes = prefs[Keys.FADE_MINUTES] ?: defaults.fadeMinutes,
                activeDays = prefs[Keys.ACTIVE_DAYS]?.toList() ?: defaults.activeDays,
                xiaomiChecklist = prefs[Keys.XIAOMI_CHECKLIST]?.toList() ?: defaults.xiaomiChecklist
            )
        )
    }

    suspend fun saveSettings(settings: EyeCareSettings) {
        val clean = ScheduleEvaluator.sanitizeSettings(settings)
        context.dataStore.edit { prefs ->
            prefs[Keys.DISPLAY_NAME] = clean.displayName
            prefs[Keys.FILTER_ENABLED] = clean.filterEnabled
            prefs[Keys.KELVIN] = clean.colorTempKelvin
            prefs[Keys.DIMNESS] = clean.dimnessPercent
            prefs[Keys.PRESET] = clean.preset
            prefs[Keys.BREAK_INTERVAL] = clean.breakIntervalMinutes
            prefs[Keys.BREAK_DURATION] = clean.breakDurationSeconds
            prefs[Keys.NIGHT_ENABLED] = clean.nightScheduleEnabled
            prefs[Keys.NIGHT_START] = clean.nightStartTime
            prefs[Keys.NIGHT_END] = clean.nightEndTime
            prefs[Keys.FADE_MINUTES] = clean.fadeMinutes
            prefs[Keys.ACTIVE_DAYS] = clean.activeDays.toSet()
            prefs[Keys.XIAOMI_CHECKLIST] = clean.xiaomiChecklist.toSet()
        }
    }
}
