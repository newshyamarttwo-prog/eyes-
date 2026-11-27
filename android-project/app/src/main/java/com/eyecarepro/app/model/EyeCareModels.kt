package com.eyecarepro.app.model

enum class FilterPreset(
    val id: String,
    val label: String,
    val kelvin: Int,
    val dimnessPercent: Int
) {
    DAYLIGHT("daylight", "Daylight Crisp", 5500, 5),
    READING("reading", "Warm Paper", 3800, 16),
    NIGHT("night", "Evening Amber", 2700, 32),
    SLEEP("sleep", "Deep Sleep Shield", 2000, 52),
    CUSTOM("custom", "Custom", 3400, 20);

    companion object {
        fun fromId(id: String): FilterPreset =
            entries.firstOrNull { it.id == id } ?: CUSTOM
    }
}

enum class ActivityLogType(val id: String, val label: String) {
    BREAK_COMPLETED("break_completed", "Break Completed"),
    BREAK_SKIPPED("break_skipped", "Break Skipped"),
    EXERCISE_COMPLETED("exercise_completed", "Eye Exercise"),
    MANUAL_CHECKIN("manual_checkin", "Comfort Check-In");

    companion object {
        fun fromId(id: String): ActivityLogType =
            entries.firstOrNull { it.id == id } ?: MANUAL_CHECKIN
    }
}

data class EyeCareSettings(
    val displayName: String = "EyeCare User",
    val filterEnabled: Boolean = true,
    val colorTempKelvin: Int = 3400,
    val dimnessPercent: Int = 20,
    val preset: String = "reading",
    val breakIntervalMinutes: Int = 20,
    val breakDurationSeconds: Int = 20,
    val nightScheduleEnabled: Boolean = true,
    val nightStartTime: String = "21:30",
    val nightEndTime: String = "07:00",
    val fadeMinutes: Int = 30,
    val activeDays: List<String> = listOf("Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"),
    val xiaomiChecklist: List<String> = listOf("overlay", "notifications")
)

data class EyeExerciseItem(
    val id: String,
    val title: String,
    val durationSeconds: Int,
    val targetFocus: String,
    val description: String,
    val steps: List<String>
)

object EyeExerciseCatalog {
    val items = listOf(
        EyeExerciseItem(
            id = "palming-rest",
            title = "Warm Palming Rest",
            durationSeconds = 45,
            targetFocus = "Optic nerve & eyelid relaxation",
            description = "Cup warm palms gently over closed eyes without pressing on eyeballs.",
            steps = listOf(
                "Rub palms briskly for 5 seconds until warm.",
                "Close eyes softly and cup palms over your eye sockets.",
                "Breathe slowly and let visual after-images fade."
            )
        ),
        EyeExerciseItem(
            id = "figure-eight",
            title = "Figure-8 Smooth Pursuit",
            durationSeconds = 40,
            targetFocus = "Extraocular muscle flexibility",
            description = "Track an imaginary horizontal infinity loop smoothly without moving your head.",
            steps = listOf(
                "Keep your head level and shoulders relaxed.",
                "Trace a wide figure-8 path smoothly with your gaze.",
                "Reverse direction halfway through the timer."
            )
        ),
        EyeExerciseItem(
            id = "near-far-shift",
            title = "Near-Far Focus Shift",
            durationSeconds = 30,
            targetFocus = "Ciliary lens accommodation",
            description = "Alternate focus between your thumb at 25 cm and a distant object 20 feet away.",
            steps = listOf(
                "Focus on your thumb 25 cm in front of you for 5 seconds.",
                "Shift focus smoothly to a distant point 6+ meters away.",
                "Repeat alternating planes until the routine finishes."
            )
        ),
        EyeExerciseItem(
            id = "blink-reset",
            title = "20-Second Blink Reset",
            durationSeconds = 20,
            targetFocus = "Tear film lubrication",
            description = "Deliberate full-closure blinking to restore natural moisture.",
            steps = listOf(
                "Close both eyelids completely without squeezing.",
                "Pause half a second while eyelids rest shut.",
                "Open smoothly and repeat steadily."
            )
        )
    )
}
