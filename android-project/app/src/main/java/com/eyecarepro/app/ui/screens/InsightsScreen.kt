@file:Suppress("DEPRECATION")

package com.eyecarepro.app.ui.screens

import android.app.Activity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.CloudDone
import androidx.compose.material.icons.outlined.CloudOff
import androidx.compose.material.icons.outlined.Delete
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.eyecarepro.app.data.local.ActivityLogEntity
import com.eyecarepro.app.data.remote.FirebaseSyncRepository
import com.eyecarepro.app.viewmodel.CloudAccountUiState
import com.google.android.gms.auth.api.signin.GoogleSignIn
import com.google.android.gms.auth.api.signin.GoogleSignInOptions
import com.google.android.gms.common.api.ApiException

@Composable
fun InsightsScreen(
    logs: List<ActivityLogEntity>,
    cloudState: CloudAccountUiState,
    onGoogleIdToken: (String) -> Unit,
    onSignInError: (String) -> Unit,
    onSyncNow: () -> Unit,
    onSignOut: () -> Unit,
    onAddCheckin: (String, String) -> Unit,
    onDeleteLog: (String) -> Unit
) {
    val context = LocalContext.current
    var title by remember { mutableStateOf("") }
    var notes by remember { mutableStateOf("") }
    var errorMsg by remember { mutableStateOf<String?>(null) }

    val googleSignInLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.StartActivityForResult()
    ) { result ->
        if (result.resultCode != Activity.RESULT_OK) {
            onSignInError("Google sign-in cancelled.")
            return@rememberLauncherForActivityResult
        }
        val task = GoogleSignIn.getSignedInAccountFromIntent(result.data)
        try {
            val account = task.getResult(ApiException::class.java)
            val idToken = account?.idToken
            if (idToken.isNullOrBlank()) {
                onSignInError("No Google ID token returned. Ensure Android app SHA-1 & google-services.json are configured in Firebase Console.")
            } else {
                onGoogleIdToken(idToken)
            }
        } catch (e: ApiException) {
            onSignInError("Google sign-in error (${e.statusCode}): register your Android SHA-1 in Firebase Console to enable cloud login.")
        }
    }

    val breaksCompleted = logs.count { it.type == "break_completed" }
    val exerciseMinutes = logs.filter { it.type == "exercise_completed" }.sumOf { it.durationSeconds } / 60

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Text("Cloud Storage & Insights", style = MaterialTheme.typography.headlineSmall)

        Card(modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Icon(
                        imageVector = if (cloudState.signedIn) Icons.Outlined.CloudDone else Icons.Outlined.CloudOff,
                        contentDescription = null,
                        tint = if (cloudState.signedIn) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Column {
                        Text(
                            if (cloudState.signedIn) (cloudState.displayName ?: "Firebase Account") else "Firebase User Storage",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.SemiBold
                        )
                        Text(cloudState.statusMessage, style = MaterialTheme.typography.bodySmall)
                    }
                }

                if (cloudState.signedIn) {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(onClick = onSyncNow, enabled = !cloudState.busy) {
                            Text(if (cloudState.busy) "Syncing..." else "Sync Now")
                        }
                        OutlinedButton(onClick = onSignOut, enabled = !cloudState.busy) {
                            Text("Sign Out")
                        }
                    }
                } else {
                    Button(
                        onClick = {
                            val gso = GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN)
                                .requestIdToken(FirebaseSyncRepository.WEB_CLIENT_ID)
                                .requestEmail()
                                .build()
                            val client = GoogleSignIn.getClient(context, gso)
                            googleSignInLauncher.launch(client.signInIntent)
                        },
                        enabled = !cloudState.busy,
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text(if (cloudState.busy) "Connecting..." else "Sign in with Google to Sync")
                    }
                }
            }
        }

        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            Card(modifier = Modifier.weight(1f)) {
                Column(modifier = Modifier.padding(14.dp)) {
                    Text("Breaks Completed", style = MaterialTheme.typography.bodySmall)
                    Text("$breaksCompleted", style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold)
                }
            }
            Card(modifier = Modifier.weight(1f)) {
                Column(modifier = Modifier.padding(14.dp)) {
                    Text("Exercise Minutes", style = MaterialTheme.typography.bodySmall)
                    Text("$exerciseMinutes min", style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold)
                }
            }
        }

        Card(modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("Log Comfort Check-In", style = MaterialTheme.typography.titleMedium)
                OutlinedTextField(
                    value = title,
                    onValueChange = {
                        title = it.take(100)
                        errorMsg = null
                    },
                    label = { Text("Title") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = notes,
                    onValueChange = { notes = it.take(280) },
                    label = { Text("Notes (Optional)") },
                    modifier = Modifier.fillMaxWidth()
                )
                if (errorMsg != null) {
                    Text(errorMsg!!, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall)
                }
                Button(
                    onClick = {
                        if (title.trim().isEmpty()) {
                            errorMsg = "Please enter a title."
                        } else {
                            onAddCheckin(title.trim(), notes.trim())
                            title = ""
                            notes = ""
                        }
                    },
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text("Save Check-In")
                }
            }
        }

        if (logs.isEmpty()) {
            Text("No eye care activity logged yet.", style = MaterialTheme.typography.bodyMedium)
        } else {
            logs.forEach { entry ->
                Card(modifier = Modifier.fillMaxWidth()) {
                    Row(
                        modifier = Modifier.padding(14.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(entry.title, fontWeight = FontWeight.SemiBold)
                            Text("${entry.kelvinAtTime}K · ${entry.durationSeconds}s", style = MaterialTheme.typography.bodySmall)
                            if (entry.notes.isNotBlank()) {
                                Text(entry.notes, style = MaterialTheme.typography.bodySmall)
                            }
                        }
                        IconButton(onClick = { onDeleteLog(entry.id) }) {
                            Icon(Icons.Outlined.Delete, contentDescription = "Delete ${entry.title}")
                        }
                    }
                }
            }
        }
    }
}
