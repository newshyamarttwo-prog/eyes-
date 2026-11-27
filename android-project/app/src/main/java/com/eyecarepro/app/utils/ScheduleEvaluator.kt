package com.eyecarepro.app.utils

import com.eyecarepro.app.model.EyeCareSettings
import java.util.Calendar

object ScheduleEvaluator {
    private val validTimeRegex = Regex("^([01]\\d|2[0-3]):[0-5]\\d$")
    private val validWeekdays = setOf("Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun")
    private val validPresets = setOf("daylight", "reading", "night", "sleep", "custom")

    fun isValidTimeString(time: String): Boolean = validTimeRegex.matches(time.trim())

    fun sanitizeSettings(raw: EyeCareSettings): EyeCareSettings {
        val cleanStart = raw.nightStartTime.trim()
        val cleanEnd = raw.nightEndTime.trim()
        return raw.copy(
            displayName = raw.displayName.trim().ifBlank { "EyeCare User" }.take(80),
            colorTempKelvin = raw.colorTempKelvin.coerceIn(1800, 6500),
            dimnessPercent = raw.dimnessPercent.coerceIn(0, 75),
            preset = if (raw.preset in validPresets) raw.preset else "custom",
            breakIntervalMinutes = raw.breakIntervalMinutes.coerceIn(5, 120),
            breakDurationSeconds = raw.breakDurationSeconds.coerceIn(10, 120),
            nightStartTime = if (validTimeRegex.matches(cleanStart)) cleanStart else "21:30",
            nightEndTime = if (validTimeRegex.matches(cleanEnd)) cleanEnd else "07:00",
            fadeMinutes = raw.fadeMinutes.coerceIn(0, 90),
            activeDays = raw.activeDays.filter { it in validWeekdays }.distinct().take(7),
            xiaomiChecklist = raw.xiaomiChecklist.distinct().take(10)
        )
    }

    fun kelvinToOverlayArgb(kelvin: Int, dimnessPercent: Int, enabled: Boolean): Int {
        if (!enabled) return 0
        val clampedK = kelvin.coerceIn(1800, 6500)
        val clampedDim = dimnessPercent.coerceIn(0, 75)
        val warmthRatio = (6500f - clampedK) / (6500f - 1800f)

        val red = 255
        val green = (212f - warmthRatio * 102f).toInt().coerceIn(0, 255)
        val blue = (140f - warmthRatio * 124f).toInt().coerceIn(0, 255)
        val tintAlpha = ((0.04f + warmthRatio * 0.40f) * 255f).toInt()
        val dimAlpha = ((clampedDim / 100f) * 0.85f * 255f).toInt()
        val combinedAlpha = (tintAlpha + dimAlpha).coerceIn(0, 225)
        return (combinedAlpha shl 24) or (red shl 16) or (green shl 8) or blue
    }

    fun isWithinNightSchedule(
        hourOfDay: Int,
        minute: Int,
        todayCode: String,
        yesterdayCode: String,
        startTime: String,
        endTime: String,
        activeDays: List<String>,
        enabled: Boolean
    ): Boolean {
        if (!enabled || activeDays.isEmpty()) return false
        val startMin = parseMinutes(startTime)
        val endMin = parseMinutes(endTime)
        val nowMin = hourOfDay * 60 + minute

        return when {
            startMin == endMin -> todayCode in activeDays
            startMin < endMin -> todayCode in activeDays && nowMin in startMin until endMin
            else -> {
                (nowMin >= startMin && todayCode in activeDays) ||
                    (nowMin < endMin && yesterdayCode in activeDays)
            }
        }
    }

    fun isNightScheduleActiveNow(settings: EyeCareSettings, now: Calendar = Calendar.getInstance()): Boolean {
        val yesterday = (now.clone() as Calendar).apply { add(Calendar.DAY_OF_YEAR, -1) }
        return isWithinNightSchedule(
            hourOfDay = now.get(Calendar.HOUR_OF_DAY),
            minute = now.get(Calendar.MINUTE),
            todayCode = dayCodeFromCalendar(now.get(Calendar.DAY_OF_WEEK)),
            yesterdayCode = dayCodeFromCalendar(yesterday.get(Calendar.DAY_OF_WEEK)),
            startTime = settings.nightStartTime,
            endTime = settings.nightEndTime,
            activeDays = settings.activeDays,
            enabled = settings.nightScheduleEnabled
        )
    }

    fun dayCodeFromCalendar(calendarDayOfWeek: Int): String = when (calendarDayOfWeek) {
        Calendar.SUNDAY -> "Sun"
        Calendar.MONDAY -> "Mon"
        Calendar.TUESDAY -> "Tue"
        Calendar.WEDNESDAY -> "Wed"
        Calendar.THURSDAY -> "Thu"
        Calendar.FRIDAY -> "Fri"
        Calendar.SATURDAY -> "Sat"
        else -> "Mon"
    }

    private fun parseMinutes(timeStr: String): Int {
        val parts = timeStr.split(":")
        if (parts.size != 2) return 0
        val h = parts[0].toIntOrNull() ?: 0
        val m = parts[1].toIntOrNull() ?: 0
        return h * 60 + m
    }
}
