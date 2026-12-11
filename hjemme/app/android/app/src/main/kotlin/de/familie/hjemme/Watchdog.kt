package de.familie.hjemme

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.Worker
import androidx.work.WorkerParameters
import java.util.concurrent.TimeUnit

/**
 * Wächter: prüft alle 15 Minuten, ob der Standortdienst läuft, und startet ihn neu.
 * Fehlt eine Erlaubnis, bekommt die Person auf diesem Handy eine Meldung zum Beheben.
 */
class WatchdogWorker(ctx: Context, params: WorkerParameters) : Worker(ctx, params) {
    override fun doWork(): Result {
        Watchdog.check(applicationContext)
        return Result.success()
    }
}

object Watchdog {
    private const val CHANNEL = "waechter"
    private const val NOTIF_ID = 4712

    fun schedule(ctx: Context) {
        try {
            val req = PeriodicWorkRequestBuilder<WatchdogWorker>(15, TimeUnit.MINUTES).build()
            WorkManager.getInstance(ctx).enqueueUniquePeriodicWork("hjemme-waechter", ExistingPeriodicWorkPolicy.KEEP, req)
        } catch (_: Exception) {}
    }

    fun check(ctx: Context) {
        if (!LocationService.loggedIn(ctx)) return
        val problem = when {
            !LocationService.hasLocation(ctx) -> "Hjemme darf deinen Standort nicht mehr sehen."
            !LocationService.hasBackground(ctx) -> "Standort ist nicht auf „Immer“ – im Hintergrund kommt nichts an."
            else -> null
        }
        if (problem != null) {
            warn(ctx, problem)
            return
        }
        if (!LocationService.running) {
            LocationService.start(ctx)
            // kurz warten, ob er wirklich läuft
            Thread.sleep(3000)
            if (!LocationService.running) {
                warn(ctx, "Android hat Hjemme gestoppt. Tippen, um es wieder zu starten.")
                return
            }
        }
        clear(ctx)
    }

    private fun warn(ctx: Context, text: String) {
        val nm = ctx.getSystemService(NotificationManager::class.java)
        if (Build.VERSION.SDK_INT >= 26) {
            nm.createNotificationChannel(NotificationChannel(CHANNEL, "Hjemme-Wächter", NotificationManager.IMPORTANCE_HIGH))
        }
        val open = ctx.packageManager.getLaunchIntentForPackage(ctx.packageName)?.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        val pi = PendingIntent.getActivity(ctx, NOTIF_ID, open, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        val b = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(ctx, CHANNEL) else @Suppress("DEPRECATION") Notification.Builder(ctx)
        nm.notify(NOTIF_ID, b.setSmallIcon(R.drawable.ic_notification)
            .setContentTitle("Hjemme teilt deinen Standort nicht")
            .setContentText(text)
            .setStyle(Notification.BigTextStyle().bigText(text))
            .setAutoCancel(true)
            .setContentIntent(pi)
            .build())
    }

    fun clear(ctx: Context) {
        ctx.getSystemService(NotificationManager::class.java).cancel(NOTIF_ID)
    }
}
