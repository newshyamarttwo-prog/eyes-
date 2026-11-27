package com.eyecarepro.app.data.remote

import android.content.Context
import com.eyecarepro.app.data.local.ActivityLogEntity
import com.eyecarepro.app.model.EyeCareSettings
import com.eyecarepro.app.utils.ScheduleEvaluator
import com.google.firebase.FirebaseApp
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.FirebaseUser
import com.google.firebase.auth.GoogleAuthProvider
import com.google.firebase.firestore.FieldValue
import com.google.firebase.firestore.FirebaseFirestore
import kotlinx.coroutines.tasks.await

class FirebaseSyncRepository(private val context: Context) {

    companion object {
        const val FIRESTORE_DATABASE_ID = "ai-studio-607a7582-47a6-4844-be06-89d7466ad81e"
        const val WEB_CLIENT_ID =
            "28931691912-t0u0j5hsbbrvj4pmeeda75cfrbeq76p3.apps.googleusercontent.com"
    }

    fun isFirebaseInitialized(): Boolean = FirebaseApp.getApps(context).isNotEmpty()

    private fun firestore(): FirebaseFirestore =
        FirebaseFirestore.getInstance(FirebaseApp.getInstance(), FIRESTORE_DATABASE_ID)

    fun currentUser(): FirebaseUser? =
        if (isFirebaseInitialized()) FirebaseAuth.getInstance().currentUser else null

    suspend fun signInWithGoogleIdToken(idToken: String): FirebaseUser {
        val credential = GoogleAuthProvider.getCredential(idToken, null)
        val result = FirebaseAuth.getInstance().signInWithCredential(credential).await()
        return result.user ?: error("Google sign-in completed without a Firebase user.")
    }

    fun signOut() {
        if (isFirebaseInitialized()) {
            FirebaseAuth.getInstance().signOut()
        }
    }

    suspend fun fetchProfile(): EyeCareSettings? {
        val user = currentUser() ?: return null
        val snapshot = firestore().collection("users").document(user.uid).get().await()
        if (!snapshot.exists()) return null

        val activeDays = (snapshot.get("activeDays") as? List<*>)
            ?.mapNotNull { it as? String }
            ?: EyeCareSettings().activeDays
        val checklist = (snapshot.get("xiaomiChecklist") as? List<*>)
            ?.mapNotNull { it as? String }
            ?: EyeCareSettings().xiaomiChecklist

        return ScheduleEvaluator.sanitizeSettings(
            EyeCareSettings(
                displayName = snapshot.getString("displayName") ?: (user.displayName ?: "EyeCare User"),
                filterEnabled = snapshot.getBoolean("filterEnabled") ?: true,
                colorTempKelvin = (snapshot.getLong("colorTempKelvin") ?: 3400L).toInt(),
                dimnessPercent = (snapshot.getLong("dimnessPercent") ?: 20L).toInt(),
                preset = snapshot.getString("preset") ?: "reading",
                breakIntervalMinutes = (snapshot.getLong("breakIntervalMinutes") ?: 20L).toInt(),
                breakDurationSeconds = (snapshot.getLong("breakDurationSeconds") ?: 20L).toInt(),
                nightScheduleEnabled = snapshot.getBoolean("nightScheduleEnabled") ?: true,
                nightStartTime = snapshot.getString("nightStartTime") ?: "21:30",
                nightEndTime = snapshot.getString("nightEndTime") ?: "07:00",
                fadeMinutes = (snapshot.getLong("fadeMinutes") ?: 30L).toInt(),
                activeDays = activeDays,
                xiaomiChecklist = checklist
            )
        )
    }

    suspend fun syncProfileUp(settings: EyeCareSettings) {
        val user = currentUser() ?: return
        val db = firestore()
        val clean = ScheduleEvaluator.sanitizeSettings(settings)
        val docRef = db.collection("users").document(user.uid)

        val snapshot = docRef.get().await()
        val basePayload = hashMapOf<String, Any>(
            "uid" to user.uid,
            "displayName" to (clean.displayName.take(80).ifBlank { user.displayName ?: "EyeCare User" }),
            "filterEnabled" to clean.filterEnabled,
            "colorTempKelvin" to clean.colorTempKelvin,
            "dimnessPercent" to clean.dimnessPercent,
            "preset" to clean.preset,
            "breakIntervalMinutes" to clean.breakIntervalMinutes,
            "breakDurationSeconds" to clean.breakDurationSeconds,
            "nightScheduleEnabled" to clean.nightScheduleEnabled,
            "nightStartTime" to clean.nightStartTime,
            "nightEndTime" to clean.nightEndTime,
            "fadeMinutes" to clean.fadeMinutes,
            "activeDays" to clean.activeDays.take(7),
            "xiaomiChecklist" to clean.xiaomiChecklist.take(10),
            "updatedAt" to FieldValue.serverTimestamp()
        )

        if (!snapshot.exists()) {
            basePayload["createdAt"] = FieldValue.serverTimestamp()
            docRef.set(basePayload).await()
        } else {
            docRef.update(basePayload).await()
        }
    }

    suspend fun pushLog(entry: ActivityLogEntity, fallbackSettings: EyeCareSettings) {
        val user = currentUser() ?: return
        val db = firestore()
        val userDocRef = db.collection("users").document(user.uid)
        if (!userDocRef.get().await().exists()) {
            syncProfileUp(fallbackSettings)
        }

        val safeId = entry.id.replace(Regex("[^a-zA-Z0-9_-]"), "").take(128)
        val payload = hashMapOf(
            "id" to safeId,
            "userId" to user.uid,
            "type" to entry.type,
            "title" to entry.title.take(100),
            "durationSeconds" to entry.durationSeconds.coerceIn(0, 7200),
            "kelvinAtTime" to entry.kelvinAtTime.coerceIn(1800, 6500),
            "notes" to entry.notes.take(280),
            "createdAt" to FieldValue.serverTimestamp()
        )
        userDocRef
            .collection("logs")
            .document(safeId)
            .set(payload)
            .await()
    }

    suspend fun deleteRemoteLog(logId: String) {
        val user = currentUser() ?: return
        firestore()
            .collection("users")
            .document(user.uid)
            .collection("logs")
            .document(logId)
            .delete()
            .await()
    }

    suspend fun fetchRecentLogs(): List<ActivityLogEntity> {
        val user = currentUser() ?: return emptyList()
        val snap = firestore()
            .collection("users")
            .document(user.uid)
            .collection("logs")
            .whereEqualTo("userId", user.uid)
            .limit(100)
            .get()
            .await()

        return snap.documents.mapNotNull { doc ->
            val ts = doc.getTimestamp("createdAt")?.toDate()?.time ?: System.currentTimeMillis()
            ActivityLogEntity(
                id = doc.getString("id") ?: doc.id,
                userId = doc.getString("userId") ?: user.uid,
                type = doc.getString("type") ?: "manual_checkin",
                title = doc.getString("title") ?: "EyeCare Entry",
                durationSeconds = (doc.getLong("durationSeconds") ?: 0L).toInt(),
                kelvinAtTime = (doc.getLong("kelvinAtTime") ?: 3400L).toInt(),
                notes = doc.getString("notes") ?: "",
                createdAtMs = ts
            )
        }.sortedByDescending { it.createdAtMs }
    }
}
