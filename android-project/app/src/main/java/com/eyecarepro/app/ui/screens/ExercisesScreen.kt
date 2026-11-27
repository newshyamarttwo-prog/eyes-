package com.eyecarepro.app.ui.screens

import androidx.compose.foundation.BorderStroke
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
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.eyecarepro.app.model.EyeExerciseCatalog
import com.eyecarepro.app.model.EyeExerciseItem
import kotlinx.coroutines.delay

@Composable
fun ExercisesScreen(onCompleteExercise: (EyeExerciseItem) -> Unit) {
    var selected by remember { mutableStateOf(EyeExerciseCatalog.items.first()) }
    var secondsLeft by remember(selected) { mutableIntStateOf(selected.durationSeconds) }
    var running by remember(selected) { mutableStateOf(false) }

    LaunchedEffect(running, selected.id) {
        while (running && secondsLeft > 0) {
            delay(1000)
            secondsLeft -= 1
            if (secondsLeft == 0) {
                running = false
                onCompleteExercise(selected)
            }
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Text("Guided Eye Exercises", style = MaterialTheme.typography.headlineSmall)

        Card(modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(selected.title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                Text(selected.description, style = MaterialTheme.typography.bodySmall)
                Text(
                    "%02d:%02d".format(secondsLeft / 60, secondsLeft % 60),
                    style = MaterialTheme.typography.displaySmall,
                    fontWeight = FontWeight.Bold
                )
                selected.steps.forEachIndexed { idx, step ->
                    Text("${idx + 1}. $step", style = MaterialTheme.typography.bodySmall)
                }
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Button(onClick = {
                        if (secondsLeft == 0) secondsLeft = selected.durationSeconds
                        running = !running
                    }) {
                        Text(if (running) "Pause" else "Start Routine")
                    }
                    OutlinedButton(onClick = {
                        running = false
                        secondsLeft = selected.durationSeconds
                        onCompleteExercise(selected)
                    }) {
                        Text("Log Completed")
                    }
                }
            }
        }

        EyeExerciseCatalog.items.forEach { item ->
            val isSelected = item.id == selected.id
            Card(
                onClick = {
                    running = false
                    selected = item
                },
                border = if (isSelected) BorderStroke(1.5.dp, MaterialTheme.colorScheme.primary) else null,
                colors = if (isSelected) {
                    CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.35f))
                } else {
                    CardDefaults.cardColors()
                },
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Text(item.title, fontWeight = FontWeight.SemiBold)
                    Text("${item.durationSeconds}s · ${item.targetFocus}", style = MaterialTheme.typography.bodySmall)
                }
            }
        }
    }
}
