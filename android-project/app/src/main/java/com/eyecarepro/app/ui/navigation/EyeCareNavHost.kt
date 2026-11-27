package com.eyecarepro.app.ui.navigation

import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Analytics
import androidx.compose.material.icons.outlined.Bedtime
import androidx.compose.material.icons.outlined.FitnessCenter
import androidx.compose.material.icons.outlined.PhonelinkSetup
import androidx.compose.material.icons.outlined.Shield
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.eyecarepro.app.ui.screens.ComfortShieldScreen
import com.eyecarepro.app.ui.screens.ExercisesScreen
import com.eyecarepro.app.ui.screens.InsightsScreen
import com.eyecarepro.app.ui.screens.NightScheduleScreen
import com.eyecarepro.app.ui.screens.XiaomiSetupScreen
import com.eyecarepro.app.viewmodel.EyeCareViewModel

sealed class ScreenRoute(val route: String, val label: String, val icon: ImageVector) {
    data object Shield : ScreenRoute("shield", "Shield", Icons.Outlined.Shield)
    data object Schedule : ScreenRoute("schedule", "Schedule", Icons.Outlined.Bedtime)
    data object Exercises : ScreenRoute("exercises", "Exercises", Icons.Outlined.FitnessCenter)
    data object Insights : ScreenRoute("insights", "Insights", Icons.Outlined.Analytics)
    data object Xiaomi : ScreenRoute("xiaomi", "Device", Icons.Outlined.PhonelinkSetup)
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun EyeCareNavHost(viewModel: EyeCareViewModel) {
    val navController = rememberNavController()
    val backStack by navController.currentBackStackEntryAsState()
    val currentRoute = backStack?.destination?.route ?: ScreenRoute.Shield.route

    val settings by viewModel.settings.collectAsState()
    val logs by viewModel.logs.collectAsState()
    val timerSecondsLeft by viewModel.timerSecondsLeft.collectAsState()
    val timerRunning by viewModel.timerRunning.collectAsState()
    val syncMessage by viewModel.syncMessage.collectAsState()

    val routes = listOf(
        ScreenRoute.Shield,
        ScreenRoute.Schedule,
        ScreenRoute.Exercises,
        ScreenRoute.Insights,
        ScreenRoute.Xiaomi
    )

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("EyeCare Pro") }
            )
        },
        bottomBar = {
            NavigationBar {
                routes.forEach { item ->
                    NavigationBarItem(
                        selected = currentRoute == item.route,
                        onClick = {
                            navController.navigate(item.route) {
                                popUpTo(navController.graph.startDestinationId) { saveState = true }
                                launchSingleTop = true
                                restoreState = true
                            }
                        },
                        icon = { Icon(item.icon, contentDescription = item.label) },
                        label = { Text(item.label) }
                    )
                }
            }
        }
    ) { padding ->
        NavHost(
            navController = navController,
            startDestination = ScreenRoute.Shield.route,
            modifier = Modifier.padding(padding)
        ) {
            composable(ScreenRoute.Shield.route) {
                ComfortShieldScreen(
                    settings = settings,
                    timerSecondsLeft = timerSecondsLeft,
                    timerRunning = timerRunning,
                    syncMessage = syncMessage,
                    onToggleFilter = { enabled ->
                        viewModel.updateSettings { it.copy(filterEnabled = enabled) }
                    },
                    onSelectPreset = viewModel::selectPreset,
                    onChangeKelvin = { k ->
                        viewModel.updateSettings {
                            it.copy(colorTempKelvin = k, preset = "custom", filterEnabled = true)
                        }
                    },
                    onChangeDimness = { dim ->
                        viewModel.updateSettings {
                            it.copy(dimnessPercent = dim, preset = "custom", filterEnabled = true)
                        }
                    },
                    onToggleTimer = viewModel::toggleTimer,
                    onResetTimer = viewModel::resetTimer,
                    onLogBreakNow = {
                        viewModel.logActivity(
                            type = "break_completed",
                            title = "20-20-20 Distance Rest",
                            durationSeconds = settings.breakDurationSeconds,
                            notes = "Manual 20-20-20 rest completed."
                        )
                    }
                )
            }
            composable(ScreenRoute.Schedule.route) {
                NightScheduleScreen(
                    settings = settings,
                    onUpdateSettings = { updater -> viewModel.updateSettings(updater) }
                )
            }
            composable(ScreenRoute.Exercises.route) {
                ExercisesScreen(
                    onCompleteExercise = { exercise ->
                        viewModel.logActivity(
                            type = "exercise_completed",
                            title = exercise.title,
                            durationSeconds = exercise.durationSeconds,
                            notes = "Completed ${exercise.targetFocus}."
                        )
                    }
                )
            }
            composable(ScreenRoute.Insights.route) {
                InsightsScreen(
                    logs = logs,
                    onAddCheckin = { title, notes ->
                        viewModel.logActivity(
                            type = "manual_checkin",
                            title = title,
                            durationSeconds = 0,
                            notes = notes
                        )
                    },
                    onDeleteLog = viewModel::deleteLog
                )
            }
            composable(ScreenRoute.Xiaomi.route) {
                XiaomiSetupScreen(
                    settings = settings,
                    onToggleChecklist = { permId ->
                        viewModel.updateSettings { current ->
                            val next = if (permId in current.xiaomiChecklist) {
                                current.xiaomiChecklist - permId
                            } else {
                                current.xiaomiChecklist + permId
                            }
                            current.copy(xiaomiChecklist = next)
                        }
                    }
                )
            }
        }
    }
}
