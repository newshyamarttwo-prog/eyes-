package com.eyecarepro.app.worker

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import com.eyecarepro.app.MainActivity
import com.eyecarepro.app.R
import com.eyecarepro.app.data.preferences.UserPreferencesRepository
import com.eyecarepro.app.service.ScreenFilterOverlayService
import com.eyecarepro.app.utils.ScheduleEvaluator
import kotlinx.coroutines.flow.first
import java.util.concurrent.TimeUnit

class BreakTimerWorker(
    private val appContext: Context,
    params: WorkerParameters
) : CoroutineWorker(appContext, params) {

    override suspend fun doWork(): Result {
        val prefs = UserPreferencesRepository(appContext).settingsFlow.first()
        if (prefs.nightScheduleEnabled && ScheduleEvaluator.isNightScheduleActiveNow(prefs)) {
            ScreenFilterOverlayService.syncOverlay(
                context = appContext,
                enabled = true,
                kelvin = prefs.colorTempKelvin.coerceAtMost(2900),
                dimness = prefs.dimnessPercent.coerceAtLeast(28)
            )
        }
        showBreakNotification(prefs.breakDurationSeconds)
        return Result.success()
    }

    private fun showBreakNotification(durationSeconds: Int) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(
                appContext,
                Manifest.permission.POST_NOTIFICATIONS
            ) != PackageManager.PERMISSION_GRANTED
        ) {
            return
        }

        val nm = appContext.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                BREAK_CHANNEL_ID,
                appContext.getString(R.string.break_channel_name),
                NotificationManager.IMPORTANCE_HIGH
            )
            nm.createNotificationChannel(channel)
        }

        val openIntent = PendingIntent.getActivity(
            appContext,
            1,
            Intent(appContext, MainActivity::class.java),
            PendingIntent.FLAG_IMMUTABLE
        )

        val notification = NotificationCompat.Builder(appContext, BREAK_CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_menu_recent_history)
            .setContentTitle("20-20-20 Eye Break")
            .setContentText("Look 20 feet away for ${durationSeconds}s to relax your eye focus.")
            .setContentIntent(openIntent)
            .setAutoCancel(true)
            .build()

        nm.notify(BREAK_NOTIFICATION_ID, notification)
    }

    companion object {
        private const val WORK_NAME = "eyecare_break_reminder_work"
        private const val BREAK_CHANNEL_ID = "eyecare_break_channel"
        private const val BREAK_NOTIFICATION_ID = 2001

        fun schedule(context: Context, intervalMinutes: Int) {
            val clampedMinutes = intervalMinutes.coerceAtLeast(15).toLong()
            val request = PeriodicWorkRequestBuilder<BreakTimerWorker>(
                clampedMinutes,
                TimeUnit.MINUTES
            ).build()
            WorkManager.getInstance(context).enqueueUniquePeriodicWork(
                WORK_NAME,
                ExistingPeriodicWorkPolicy.UPDATE,
                request
            )
        }
    }
}
