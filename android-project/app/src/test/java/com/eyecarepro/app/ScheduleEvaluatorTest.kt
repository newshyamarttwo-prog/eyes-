package com.eyecarepro.app

import com.eyecarepro.app.model.EyeCareSettings
import com.eyecarepro.app.utils.ScheduleEvaluator
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class ScheduleEvaluatorTest {

    @Test
    fun sanitizeSettingsClampsOutOfRangeValues() {
        val raw = EyeCareSettings(
            colorTempKelvin = 9000,
            dimnessPercent = 99,
            breakIntervalMinutes = 1,
            nightStartTime = "bad"
        )
        val clean = ScheduleEvaluator.sanitizeSettings(raw)
        assertEquals(6500, clean.colorTempKelvin)
        assertEquals(75, clean.dimnessPercent)
        assertEquals(5, clean.breakIntervalMinutes)
        assertEquals("21:30", clean.nightStartTime)
    }

    @Test
    fun overnightScheduleHandlesMidnightRollover() {
        val activeDays = listOf("Mon", "Tue", "Wed", "Thu", "Fri")
        assertTrue(
            ScheduleEvaluator.isWithinNightSchedule(
                hourOfDay = 22,
                minute = 15,
                todayCode = "Tue",
                yesterdayCode = "Mon",
                startTime = "21:30",
                endTime = "07:00",
                activeDays = activeDays,
                enabled = true
            )
        )
        assertTrue(
            ScheduleEvaluator.isWithinNightSchedule(
                hourOfDay = 6,
                minute = 30,
                todayCode = "Sat",
                yesterdayCode = "Fri",
                startTime = "21:30",
                endTime = "07:00",
                activeDays = activeDays,
                enabled = true
            )
        )
        assertFalse(
            ScheduleEvaluator.isWithinNightSchedule(
                hourOfDay = 6,
                minute = 30,
                todayCode = "Sun",
                yesterdayCode = "Sat",
                startTime = "21:30",
                endTime = "07:00",
                activeDays = activeDays,
                enabled = true
            )
        )
    }

    @Test
    fun overlayArgbProducesTransparentWhenDisabledAndWarmAlphaWhenEnabled() {
        assertEquals(0, ScheduleEvaluator.kelvinToOverlayArgb(2700, 35, enabled = false))
        val warmArgb = ScheduleEvaluator.kelvinToOverlayArgb(2700, 35, enabled = true)
        val alpha = (warmArgb ushr 24) and 0xFF
        val red = (warmArgb ushr 16) and 0xFF
        assertTrue(alpha in 100..225)
        assertEquals(255, red)
    }
}
