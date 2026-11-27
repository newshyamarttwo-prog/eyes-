package com.eyecarepro.app.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Card
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Slider
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.eyecarepro.app.model.EyeCareSettings
import com.eyecarepro.app.utils.ScheduleEvaluator
import kotlin.math.roundToInt

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun NightScheduleScreen(
    settings: EyeCareSettings,
    onUpdateSettings: ((EyeCareSettings) -> EyeCareSettings) -> Unit
) {
    val weekdays = listOf("Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun")
    val quickBedtimes = listOf("20:30", "21:30", "22:30", "23:00")
    val isActiveNow = ScheduleEvaluator.isNightScheduleActiveNow(settings)

    var startDraft by remember(settings.nightStartTime) { mutableStateOf(settings.nightStartTime) }
    var endDraft by remember(settings.nightEndTime) { mutableStateOf(settings.nightEndTime) }
    var fadeDraft by remember(settings.fadeMinutes) { mutableFloatStateOf(settings.fadeMinutes.toFloat()) }

    val startValid = ScheduleEvaluator.isValidTimeString(startDraft)
    val endValid = ScheduleEvaluator.isValidTimeString(endDraft)

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Text("Automatic Night Schedule", style = MaterialTheme.typography.headlineSmall)

        Card(modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text(
                    if (isActiveNow) "Night Window Active Now" else "Standby Until Scheduled Window",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.SemiBold,
                    color = if (isActiveNow) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurface
                )
                Text(
                    "Schedule: ${settings.nightStartTime} -> ${settings.nightEndTime} (${settings.activeDays.size} days/week)",
                    style = MaterialTheme.typography.bodySmall
                )
            }
        }

        Card(modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("Enable Night Shift")
                    Switch(
                        checked = settings.nightScheduleEnabled,
                        onCheckedChange = { enabled ->
                            onUpdateSettings { it.copy(nightScheduleEnabled = enabled) }
                        }
                    )
                }

                Text("Quick Bedtime", style = MaterialTheme.typography.labelMedium)
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    quickBedtimes.forEach { presetTime ->
                        FilterChip(
                            selected = settings.nightStartTime == presetTime,
                            onClick = {
                                startDraft = presetTime
                                onUpdateSettings { it.copy(nightStartTime = presetTime) }
                            },
                            label = { Text(presetTime) }
                        )
                    }
                }

                OutlinedTextField(
                    value = startDraft,
                    onValueChange = { next ->
                        startDraft = next.take(5)
                        if (ScheduleEvaluator.isValidTimeString(next)) {
                            onUpdateSettings { it.copy(nightStartTime = next.trim()) }
                        }
                    },
                    isError = !startValid,
                    supportingText = if (!startValid) {
                        { Text("Use 24h format HH:MM (e.g. 21:30)") }
                    } else null,
                    label = { Text("Bedtime Start (HH:MM)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )

                OutlinedTextField(
                    value = endDraft,
                    onValueChange = { next ->
                        endDraft = next.take(5)
                        if (ScheduleEvaluator.isValidTimeString(next)) {
                            onUpdateSettings { it.copy(nightEndTime = next.trim()) }
                        }
                    },
                    isError = !endValid,
                    supportingText = if (!endValid) {
                        { Text("Use 24h format HH:MM (e.g. 07:00)") }
                    } else null,
                    label = { Text("Wake Up End (HH:MM)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )

                Text("Sunset Fade: ${fadeDraft.roundToInt()} min")
                Slider(
                    value = fadeDraft,
                    onValueChange = { fadeDraft = it },
                    onValueChangeFinished = {
                        onUpdateSettings { it.copy(fadeMinutes = fadeDraft.roundToInt()) }
                    },
                    valueRange = 0f..90f
                )

                Text("Active Days", style = MaterialTheme.typography.titleSmall)
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    weekdays.forEach { day ->
                        val selected = day in settings.activeDays
                        FilterChip(
                            selected = selected,
                            onClick = {
                                onUpdateSettings { current ->
                                    val updated = if (selected) current.activeDays - day else current.activeDays + day
                                    current.copy(activeDays = updated)
                                }
                            },
                            label = { Text(day) }
                        )
                    }
                }
            }
        }
    }
}
