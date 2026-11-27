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
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.eyecarepro.app.model.EyeCareSettings
import kotlin.math.roundToInt

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun NightScheduleScreen(
    settings: EyeCareSettings,
    onUpdateSettings: ((EyeCareSettings) -> EyeCareSettings) -> Unit
) {
    val weekdays = listOf("Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun")

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Text("Automatic Night Schedule", style = MaterialTheme.typography.headlineSmall)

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

                OutlinedTextField(
                    value = settings.nightStartTime,
                    onValueChange = { start ->
                        onUpdateSettings { it.copy(nightStartTime = start) }
                    },
                    label = { Text("Bedtime Start (HH:MM)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )

                OutlinedTextField(
                    value = settings.nightEndTime,
                    onValueChange = { end ->
                        onUpdateSettings { it.copy(nightEndTime = end) }
                    },
                    label = { Text("Wake Up End (HH:MM)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )

                Text("Sunset Fade: ${settings.fadeMinutes} min")
                Slider(
                    value = settings.fadeMinutes.toFloat(),
                    onValueChange = { mins ->
                        onUpdateSettings { it.copy(fadeMinutes = mins.roundToInt()) }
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
