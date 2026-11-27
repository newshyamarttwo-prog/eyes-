package com.eyecarepro.app.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Slider
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.eyecarepro.app.model.EyeCareSettings
import com.eyecarepro.app.model.FilterPreset
import com.eyecarepro.app.utils.XiaomiPermissionHelper
import kotlin.math.roundToInt

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ComfortShieldScreen(
    settings: EyeCareSettings,
    timerSecondsLeft: Int,
    timerRunning: Boolean,
    syncMessage: String,
    onToggleFilter: (Boolean) -> Unit,
    onSelectPreset: (FilterPreset) -> Unit,
    onChangeKelvin: (Int) -> Unit,
    onChangeDimness: (Int) -> Unit,
    onToggleTimer: () -> Unit,
    onResetTimer: () -> Unit,
    onLogBreakNow: () -> Unit
) {
    val context = LocalContext.current
    val hasOverlayPermission = XiaomiPermissionHelper.hasOverlayPermission(context)

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Text(syncMessage, style = MaterialTheme.typography.bodySmall)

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
                            "${settings.colorTempKelvin}K · ${settings.dimnessPercent}% Dim",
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

                Text("Color Temperature: ${settings.colorTempKelvin}K")
                Slider(
                    value = settings.colorTempKelvin.toFloat(),
                    onValueChange = { onChangeKelvin(it.roundToInt()) },
                    valueRange = 1800f..6500f
                )

                Text("Extra Dimming: ${settings.dimnessPercent}%")
                Slider(
                    value = settings.dimnessPercent.toFloat(),
                    onValueChange = { onChangeDimness(it.roundToInt()) },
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
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Button(onClick = onToggleTimer) {
                        Text(if (timerRunning) "Pause" else "Start")
                    }
                    OutlinedButton(onClick = onResetTimer) {
                        Text("Reset")
                    }
                }
                Spacer(modifier = Modifier.height(4.dp))
                OutlinedButton(onClick = onLogBreakNow, modifier = Modifier.fillMaxWidth()) {
                    Text("Log Completed 20s Break")
                }
            }
        }
    }
}
