package com.eyecarepro.app.utils

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings

data class XiaomiPermissionSpec(
    val id: String,
    val title: String,
    val pathHint: String,
    val reason: String
)

object XiaomiPermissionHelper {
    val items = listOf(
        XiaomiPermissionSpec(
            id = "overlay",
            title = "Display Over Other Apps",
            pathHint = "Settings > Apps > Manage apps > EyeCare Pro > Other permissions",
            reason = "Required to draw the warm comfort filter above all Android apps."
        ),
        XiaomiPermissionSpec(
            id = "autostart",
            title = "MIUI / HyperOS Autostart",
            pathHint = "Security App > Permissions > Background autostart > EyeCare Pro",
            reason = "Keeps your 20-20-20 break timer and night schedule active after reboot."
        ),
        XiaomiPermissionSpec(
            id = "battery",
            title = "Battery Saver: No Restrictions",
            pathHint = "App Info > Battery saver > No restrictions",
            reason = "Prevents aggressive MIUI battery optimization from pausing the filter."
        ),
        XiaomiPermissionSpec(
            id = "recents",
            title = "Lock in Recent Apps",
            pathHint = "Recent Apps > Long-press EyeCare Pro > Tap Padlock",
            reason = "Keeps the screen shield running when clearing background apps."
        ),
        XiaomiPermissionSpec(
            id = "notifications",
            title = "Allow Break Notifications",
            pathHint = "App Info > Notifications > Enable Floating & Sound alerts",
            reason = "Ensures 20-20-20 rest alerts appear on Android 13+ and HyperOS."
        )
    )

    fun hasOverlayPermission(context: Context): Boolean {
        return Settings.canDrawOverlays(context)
    }

    fun openOverlayPermissionSettings(context: Context) {
        val intent = Intent(
            Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
            Uri.parse("package:${context.packageName}")
        ).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        context.startActivity(intent)
    }

    fun openMiuiAutostartOrAppInfo(context: Context) {
        val miuiIntent = Intent().apply {
            component = ComponentName(
                "com.miui.securitycenter",
                "com.miui.permcenter.autostart.AutoStartManagementActivity"
            )
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        val fallback = Intent(
            Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
            Uri.parse("package:${context.packageName}")
        ).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)

        try {
            context.startActivity(miuiIntent)
        } catch (_: Exception) {
            context.startActivity(fallback)
        }
    }

    fun isXiaomiDevice(): Boolean {
        val m = Build.MANUFACTURER.lowercase()
        return m.contains("xiaomi") || m.contains("redmi") || m.contains("poco")
    }
}
