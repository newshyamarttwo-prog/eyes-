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
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Slider
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.eyecarepro.app.model.EyeCareSettings
import com.eyecarepro.app.model.FilterPreset
import com.eyecarepro.app.utils.ScheduleEvaluator
import com.eyecarepro.app.utils.XiaomiPermissionHelper
import kotlin.math.roundToInt

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ComfortShieldScreen(
    settings: EyeCareSettings,
    timerSecondsLeft: Int,
    timerRunning: Boolean,
    restCountdownSeconds: Int?,
    syncMessage: String,
    onToggleFilter: (Boolean) -> Unit,
    onSelectPreset: (FilterPreset) -> Unit,
    onChangeKelvin: (Int) -> Unit,
    onChangeDimness: (Int) -> Unit,
    onChangeBreakInterval: (Int) -> Unit,
    onChangeBreakDuration: (Int) -> Unit,
    onToggleTimer: () -> Unit,
    onResetTimer: () -> Unit,
    onStartRestModal: () -> Unit,
    onCompleteRestModal: () -> Unit,
    onSkipRestModal: () -> Unit
) {
    val context = LocalContext.current
    val hasOverlayPermission = XiaomiPermissionHelper.hasOverlayPermission(context)
    val nightActiveNow = ScheduleEvaluator.isNightScheduleActiveNow(settings)

    var sliderKelvin by remember(settings.colorTempKelvin) {
        mutableFloatStateOf(settings.colorTempKelvin.toFloat())
    }
    var sliderDimness by remember(settings.dimnessPercent) {
        mutableFloatStateOf(settings.dimnessPercent.toFloat())
    }

    if (restCountdownSeconds != null) {
        AlertDialog(
            onDismissRequest = onSkipRestModal,
            title = { Text("20-20-20 Eye Rest") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(
                        "Look at an object at least 20 feet (6 meters) away and blink slowly.",
                        style = MaterialTheme.typography.bodyMedium
                    )
                    Text(
                        "${restCountdownSeconds}s remaining",
                        style = MaterialTheme.typography.headlineMedium,
                        fontWeight = FontWeight.Bold,
                        color = MaterialTheme.colorScheme.primary
                    )
                }
            },
            confirmButton = {
                Button(onClick = onCompleteRestModal) {
                    Text("Complete Rest")
                }
            },
            dismissButton = {
                TextButton(onClick = onSkipRestModal) {
                    Text("Skip")
                }
            }
        )
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(syncMessage, style = MaterialTheme.typography.bodySmall)
            if (nightActiveNow) {
                Text(
                    "Night Window Active",
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.primary,
                    fontWeight = FontWeight.SemiBold
                )
            }
        }

        if (!hasOverlayPermission) {
            Card(modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Overlay Permission Needed", fontWeight = FontWeight.SemiBold)
                    Text(
                        "Grant Display Over Other Apps so EyeCare Pro can protect all screens.",
                        style = MaterialTheme.typography.bodySmall
                    )
                    Button(onClick = { XiaomiPermissionHelper.openOverlayPermissionSettings(context) }) {
                        Text("Grant Overlay Permission")
                    }
                }
            }
        }

        Card(modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column {
                        Text("Screen Comfort Shield", style = MaterialTheme.typography.titleMedium)
                        Text(
                            "${sliderKelvin.roundToInt()}K · ${sliderDimness.roundToInt()}% Dim",
                            style = MaterialTheme.typography.bodySmall
                        )
                    }
                    Switch(checked = settings.filterEnabled, onCheckedChange = onToggleFilter)
                }

                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf(
                        FilterPreset.DAYLIGHT,
                        FilterPreset.READING,
                        FilterPreset.NIGHT,
                        FilterPreset.SLEEP
                    ).forEach { preset ->
                        FilterChip(
                            selected = settings.preset == preset.id && settings.filterEnabled,
                            onClick = { onSelectPreset(preset) },
                            label = { Text(preset.label) }
                        )
                    }
                }

                Text("Color Temperature: ${sliderKelvin.roundToInt()}K")
                Slider(
                    value = sliderKelvin,
                    onValueChange = { sliderKelvin = it },
                    onValueChangeFinished = { onChangeKelvin(sliderKelvin.roundToInt()) },
                    valueRange = 1800f..6500f
                )

                Text("Extra Dimming: ${sliderDimness.roundToInt()}%")
                Slider(
                    value = sliderDimness,
                    onValueChange = { sliderDimness = it },
                    onValueChangeFinished = { onChangeDimness(sliderDimness.roundToInt()) },
                    valueRange = 0f..75f
                )
            }
        }

        Card(modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Text("20-20-20 Break Timer", style = MaterialTheme.typography.titleMedium)
                val mins = timerSecondsLeft / 60
                val secs = timerSecondsLeft % 60
                Text(
                    text = "%02d:%02d".format(mins, secs),
                    style = MaterialTheme.typography.displaySmall,
                    fontWeight = FontWeight.Bold
                )

                Text("Reminder Interval", style = MaterialTheme.typography.labelMedium)
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf(15, 20, 30, 45, 60).forEach { m ->
                        FilterChip(
                            selected = settings.breakIntervalMinutes == m,
                            onClick = { onChangeBreakInterval(m) },
                            label = { Text("${m}m") }
                        )
                    }
                }

                Text("Rest Duration", style = MaterialTheme.typography.labelMedium)
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf(10, 20, 30, 45).forEach { s ->
                        FilterChip(
                            selected = settings.breakDurationSeconds == s,
                            onClick = { onChangeBreakDuration(s) },
                            label = { Text("${s}s") }
                        )
                    }
                }

                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Button(onClick = onToggleTimer) {
                        Text(if (timerRunning) "Pause" else "Start")
                    }
                    OutlinedButton(onClick = onResetTimer) {
                        Text("Reset")
                    }
                }
                OutlinedButton(onClick = onStartRestModal, modifier = Modifier.fillMaxWidth()) {
                    Text("Take ${settings.breakDurationSeconds}s Break Now")
                }
            }
        }
    }
}
