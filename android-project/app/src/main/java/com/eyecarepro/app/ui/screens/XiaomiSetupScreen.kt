package com.eyecarepro.app.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.Checkbox
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.eyecarepro.app.model.EyeCareSettings
import com.eyecarepro.app.utils.XiaomiPermissionHelper

@Composable
fun XiaomiSetupScreen(
    settings: EyeCareSettings,
    onToggleChecklist: (String) -> Unit
) {
    val context = LocalContext.current
    val overlayGranted = XiaomiPermissionHelper.hasOverlayPermission(context)
    val isXiaomi = XiaomiPermissionHelper.isXiaomiDevice()

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Text("Xiaomi / Redmi & Device Setup", style = MaterialTheme.typography.headlineSmall)
        Text(
            "Complete these steps on MIUI or HyperOS so the comfort shield and break reminders stay active reliably.",
            style = MaterialTheme.typography.bodySmall
        )

        Card(modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text(
                    if (isXiaomi) "Xiaomi / Redmi / POCO Device Detected" else "Standard Android Device",
                    fontWeight = FontWeight.SemiBold
                )
                Text(
                    "Overlay Permission: ${if (overlayGranted) "Granted" else "Needs Permission"}",
                    style = MaterialTheme.typography.bodySmall,
                    color = if (overlayGranted) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.error
                )
            }
        }

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Button(onClick = { XiaomiPermissionHelper.openOverlayPermissionSettings(context) }) {
                Text("Overlay Settings")
            }
            OutlinedButton(onClick = { XiaomiPermissionHelper.openMiuiAutostartOrAppInfo(context) }) {
                Text("Autostart / App Info")
            }
        }

        XiaomiPermissionHelper.items.forEach { item ->
            val checked = item.id in settings.xiaomiChecklist
            Card(
                onClick = { onToggleChecklist(item.id) },
                modifier = Modifier.fillMaxWidth()
            ) {
                Row(
                    modifier = Modifier.padding(14.dp),
                    verticalAlignment = Alignment.Top,
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Checkbox(checked = checked, onCheckedChange = { onToggleChecklist(item.id) })
                    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text(item.title, fontWeight = FontWeight.SemiBold)
                        Text(item.pathHint, style = MaterialTheme.typography.bodySmall)
                        Text(item.reason, style = MaterialTheme.typography.bodySmall)
                    }
                }
            }
        }
    }
}
