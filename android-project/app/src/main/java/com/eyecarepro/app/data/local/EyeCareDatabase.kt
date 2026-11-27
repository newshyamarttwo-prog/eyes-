package com.eyecarepro.app.data.local

import android.content.Context
import androidx.room.Dao
import androidx.room.Database
import androidx.room.Entity
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.PrimaryKey
import androidx.room.Query
import androidx.room.Room
import androidx.room.RoomDatabase
import kotlinx.coroutines.flow.Flow

@Entity(tableName = "activity_logs")
data class ActivityLogEntity(
    @PrimaryKey val id: String,
    val userId: String,
    val type: String,
    val title: String,
    val durationSeconds: Int,
    val kelvinAtTime: Int,
    val notes: String,
    val createdAtMs: Long
)

@Dao
interface EyeCareDao {
    @Query("SELECT * FROM activity_logs ORDER BY createdAtMs DESC LIMIT 200")
    fun observeLogs(): Flow<List<ActivityLogEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertLog(log: ActivityLogEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertAll(logs: List<ActivityLogEntity>)

    @Query("DELETE FROM activity_logs WHERE id = :id")
    suspend fun deleteLogById(id: String)
}

@Database(entities = [ActivityLogEntity::class], version = 1, exportSchema = false)
abstract class EyeCareDatabase : RoomDatabase() {
    abstract fun eyeCareDao(): EyeCareDao

    companion object {
        @Volatile
        private var INSTANCE: EyeCareDatabase? = null

        fun getInstance(context: Context): EyeCareDatabase {
            return INSTANCE ?: synchronized(this) {
                INSTANCE ?: Room.databaseBuilder(
                    context.applicationContext,
                    EyeCareDatabase::class.java,
                    "eyecare_pro.db"
                ).build().also { INSTANCE = it }
            }
        }
    }
}
