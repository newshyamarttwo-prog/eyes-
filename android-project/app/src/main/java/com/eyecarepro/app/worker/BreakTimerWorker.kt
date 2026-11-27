package com.eyecarepro.app.worker

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import com.eyecarepro.app.MainActivity
import com.eyecarepro.app.R
import java.util.concurrent.TimeUnit

class BreakTimerWorker(
    private val appContext: Context,
    params: WorkerParameters
) : CoroutineWorker(appContext, params) {

    override suspend fun doWork(): Result {
        showBreakNotification()
        return Result.success()
    }

    private fun showBreakNotification() {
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
            .setContentText("Look 20 feet away for 20 seconds to relax your eye focus.")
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
