package com.eyecarepro.app.data.remote

import com.eyecarepro.app.data.local.ActivityLogEntity
import com.eyecarepro.app.model.EyeCareSettings
import com.eyecarepro.app.utils.ScheduleEvaluator
import com.google.firebase.FirebaseApp
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.FirebaseUser
import com.google.firebase.firestore.FieldValue
import com.google.firebase.firestore.FirebaseFirestore
import kotlinx.coroutines.tasks.await

class FirebaseSyncRepository {

    private fun isFirebaseInitialized(): Boolean = FirebaseApp.getApps().isNotEmpty()

    fun currentUser(): FirebaseUser? =
        if (isFirebaseInitialized()) FirebaseAuth.getInstance().currentUser else null

    fun signOut() {
        if (isFirebaseInitialized()) {
            FirebaseAuth.getInstance().signOut()
        }
    }

    suspend fun syncProfileUp(settings: EyeCareSettings) {
        val user = currentUser() ?: return
        val db = FirebaseFirestore.getInstance()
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

    suspend fun pushLog(entry: ActivityLogEntity) {
        val user = currentUser() ?: return
        val db = FirebaseFirestore.getInstance()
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
        db.collection("users")
            .document(user.uid)
            .collection("logs")
            .document(safeId)
            .set(payload)
            .await()
    }

    suspend fun deleteRemoteLog(logId: String) {
        val user = currentUser() ?: return
        val db = FirebaseFirestore.getInstance()
        db.collection("users")
            .document(user.uid)
            .collection("logs")
            .document(logId)
            .delete()
            .await()
    }

    suspend fun fetchRecentLogs(): List<ActivityLogEntity> {
        val user = currentUser() ?: return emptyList()
        val db = FirebaseFirestore.getInstance()
        val snap = db.collection("users")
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
