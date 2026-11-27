package com.eyecarepro.app.service

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.graphics.PixelFormat
import android.os.Build
import android.os.IBinder
import android.provider.Settings
import android.view.View
import android.view.WindowManager
import androidx.core.app.NotificationCompat
import com.eyecarepro.app.MainActivity
import com.eyecarepro.app.R
import com.eyecarepro.app.data.preferences.UserPreferencesRepository
import com.eyecarepro.app.utils.ScheduleEvaluator
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch

class ScreenFilterOverlayService : Service() {

    private var windowManager: WindowManager? = null
    private var overlayView: View? = null
    private val serviceScope = CoroutineScope(SupervisorJob() + Dispatchers.Main)

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        createNotificationChannel()
        startForeground(NOTIFICATION_ID, buildNotification(3400, 20))
        windowManager = getSystemService(WINDOW_SERVICE) as WindowManager
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_STOP -> {
                removeOverlay()
                stopForeground(STOP_FOREGROUND_REMOVE)
                stopSelf()
                return START_NOT_STICKY
            }
            else -> {
                val kelvin = intent?.getIntExtra(EXTRA_KELVIN, 3400) ?: 3400
                val dimness = intent?.getIntExtra(EXTRA_DIMNESS, 20) ?: 20
                applyOverlay(kelvin, dimness)
                val nm = getSystemService(NOTIFICATION_SERVICE) as NotificationManager
                nm.notify(NOTIFICATION_ID, buildNotification(kelvin, dimness))
            }
        }
        return START_STICKY
    }

    private fun applyOverlay(kelvin: Int, dimness: Int) {
        if (!Settings.canDrawOverlays(this)) return
        val argb = ScheduleEvaluator.kelvinToOverlayArgb(kelvin, dimness, true)

        if (overlayView == null) {
            val view = View(this).apply {
                setBackgroundColor(argb)
            }
            val type = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
            } else {
                @Suppress("DEPRECATION")
                WindowManager.LayoutParams.TYPE_SYSTEM_OVERLAY
            }
            val params = WindowManager.LayoutParams(
                WindowManager.LayoutParams.MATCH_PARENT,
                WindowManager.LayoutParams.MATCH_PARENT,
                type,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                    WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE or
                    WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or
                    WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
                PixelFormat.TRANSLUCENT
            )
            windowManager?.addView(view, params)
            overlayView = view
        } else {
            overlayView?.setBackgroundColor(argb)
        }
    }

    private fun removeOverlay() {
        overlayView?.let { view ->
            runCatching { windowManager?.removeView(view) }
        }
        overlayView = null
    }

    override fun onDestroy() {
        removeOverlay()
        serviceScope.cancel()
        super.onDestroy()
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                getString(R.string.overlay_channel_name),
                NotificationManager.IMPORTANCE_LOW
            )
            val nm = getSystemService(NOTIFICATION_SERVICE) as NotificationManager
            nm.createNotificationChannel(channel)
        }
    }

    private fun buildNotification(kelvin: Int, dimness: Int): Notification {
        val openIntent = PendingIntent.getActivity(
            this,
            0,
            Intent(this, MainActivity::class.java),
            PendingIntent.FLAG_IMMUTABLE
        )
        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_menu_view)
            .setContentTitle("EyeCare Pro Shield Active")
            .setContentText("Warmth ${kelvin}K · ${dimness}% dimming")
            .setContentIntent(openIntent)
            .setOngoing(true)
            .build()
    }

    companion object {
        const val CHANNEL_ID = "eyecare_overlay_channel"
        const val NOTIFICATION_ID = 1001
        const val ACTION_START_OR_UPDATE = "com.eyecarepro.app.ACTION_UPDATE_OVERLAY"
        const val ACTION_STOP = "com.eyecarepro.app.ACTION_STOP_OVERLAY"
        const val EXTRA_KELVIN = "extra_kelvin"
        const val EXTRA_DIMNESS = "extra_dimness"

        fun syncOverlay(context: Context, enabled: Boolean, kelvin: Int, dimness: Int) {
            if (!enabled) {
                val stopIntent = Intent(context, ScreenFilterOverlayService::class.java).apply {
                    action = ACTION_STOP
                }
                runCatching { context.startService(stopIntent) }
                return
            }
            if (!Settings.canDrawOverlays(context)) return
            val intent = Intent(context, ScreenFilterOverlayService::class.java).apply {
                action = ACTION_START_OR_UPDATE
                putExtra(EXTRA_KELVIN, kelvin)
                putExtra(EXTRA_DIMNESS, dimness)
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                runCatching { context.startForegroundService(intent) }
            } else {
                runCatching { context.startService(intent) }
            }
        }
    }
}

class BootScheduleReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != Intent.ACTION_BOOT_COMPLETED) return
        val pendingResult = goAsync()
        CoroutineScope(Dispatchers.IO).launch {
            try {
                val prefs = UserPreferencesRepository(context).settingsFlow.first()
                if (prefs.filterEnabled) {
                    ScreenFilterOverlayService.syncOverlay(
                        context = context,
                        enabled = true,
                        kelvin = prefs.colorTempKelvin,
                        dimness = prefs.dimnessPercent
                    )
                }
            } finally {
                pendingResult.finish()
            }
        }
    }
}
