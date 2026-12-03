package de.morphing

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageInstaller
import android.os.Build
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL

/**
 * Automatische Updates wie beim Familienkalender und SchichtWecker: Auf dem Server liegen
 * kalender/morphing/version.json und die APK. Die App prüft bei jedem Öffnen und einmal am Tag im Hintergrund.
 */
object Updater {
    const val BASE = "https://www.wunsch-fabrik.dk/kalender/morphing/"
    const val CH_INFO = "info"

    data class Info(val code: Long, val name: String, val url: String, val notes: String)

    private fun sp(ctx: Context) = ctx.getSharedPreferences("updater", Context.MODE_PRIVATE)

    fun currentCode(ctx: Context): Long {
        val pi = ctx.packageManager.getPackageInfo(ctx.packageName, 0)
        return if (Build.VERSION.SDK_INT >= 28) pi.longVersionCode else @Suppress("DEPRECATION") pi.versionCode.toLong()
    }

    fun currentName(ctx: Context): String = ctx.packageManager.getPackageInfo(ctx.packageName, 0).versionName ?: "?"

    fun status(ctx: Context): String? = sp(ctx).getString("status", null)
    fun setStatus(ctx: Context, s: String?) = sp(ctx).edit().putString("status", s).apply()
    fun lastCheck(ctx: Context) = sp(ctx).getLong("lastCheck", 0)

    /** Neuere Version auf dem Server? Nicht im Haupt-Thread aufrufen. */
    fun check(ctx: Context): Info? {
        sp(ctx).edit().putLong("lastCheck", System.currentTimeMillis()).apply()
        return try {
            val c = (URL(BASE + "version.json?t=" + System.currentTimeMillis()).openConnection() as HttpURLConnection)
                .apply { connectTimeout = 15000; readTimeout = 15000; useCaches = false }
            if (c.responseCode != 200) { setStatus(ctx, "Update-Server antwortet mit HTTP ${c.responseCode}"); c.disconnect(); return null }
            val j = JSONObject(c.inputStream.bufferedReader().readText()); c.disconnect()
            val code = j.optLong("versionCode", 0)
            if (code <= currentCode(ctx)) { setStatus(ctx, null); return null }
            Info(code, j.optString("version"), BASE + j.optString("file", "morphing.apk") + "?v=$code", j.optString("notes"))
        } catch (e: Exception) { setStatus(ctx, "Update-Prüfung fehlgeschlagen: ${e.message ?: e}"); null }
    }

    fun canInstall(ctx: Context) = ctx.packageManager.canRequestPackageInstalls()

    /** Lädt die APK und installiert sie. Liefert eine Fehlermeldung oder null. */
    fun downloadAndInstall(ctx: Context, info: Info): String? {
        return try {
            val f = File(ctx.cacheDir, "update.apk")
            val c = (URL(info.url).openConnection() as HttpURLConnection).apply { connectTimeout = 15000; readTimeout = 60000 }
            if (c.responseCode != 200) return "Download fehlgeschlagen (HTTP ${c.responseCode})".also { setStatus(ctx, it) }
            c.inputStream.use { inp -> f.outputStream().use { inp.copyTo(it) } }
            c.disconnect()

            val pi = ctx.packageManager.packageInstaller
            val params = PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL)
            params.setAppPackageName(ctx.packageName)
            if (Build.VERSION.SDK_INT >= 31) params.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED)
            val id = pi.createSession(params)
            pi.openSession(id).use { s ->
                s.openWrite("morphing.apk", 0, f.length()).use { out -> f.inputStream().use { it.copyTo(out) }; s.fsync(out) }
                val status = PendingIntent.getBroadcast(
                    ctx, 9, Intent(ctx, UpdateReceiver::class.java),
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_MUTABLE
                )
                s.commit(status.intentSender)
            }
            setStatus(ctx, null)
            null
        } catch (e: Exception) { ("Installation fehlgeschlagen: " + (e.message ?: e.toString())).also { setStatus(ctx, it) } }
    }

    /** Einmal am Tag im Hintergrund nachsehen */
    fun scheduleDaily(ctx: Context) {
        val am = ctx.getSystemService(AlarmManager::class.java)
        val pi = PendingIntent.getBroadcast(ctx, 1, Intent(ctx, DailyReceiver::class.java),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        am.setInexactRepeating(AlarmManager.RTC, System.currentTimeMillis() + AlarmManager.INTERVAL_HOUR,
            AlarmManager.INTERVAL_DAY, pi)
    }

    fun notify(ctx: Context, id: Int, title: String, body: String, tap: PendingIntent? = null) {
        val nm = ctx.getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(NotificationChannel(CH_INFO, "Updates", NotificationManager.IMPORTANCE_DEFAULT))
        val open = tap ?: PendingIntent.getActivity(ctx, 0, Intent(ctx, MainActivity::class.java),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val n = Notification.Builder(ctx, CH_INFO).setSmallIcon(R.drawable.ic_stat)
            .setContentTitle(title).setContentText(body).setContentIntent(open).setAutoCancel(true).build()
        try { nm.notify(id, n) } catch (_: SecurityException) {}
    }
}

/** Ergebnis der Installation – fragt bei Bedarf den Nutzer */
class UpdateReceiver : BroadcastReceiver() {
    override fun onReceive(ctx: Context, i: Intent) {
        when (i.getIntExtra(PackageInstaller.EXTRA_STATUS, -99)) {
            PackageInstaller.STATUS_PENDING_USER_ACTION -> {
                @Suppress("DEPRECATION")
                val confirm = i.getParcelableExtra<Intent>(Intent.EXTRA_INTENT) ?: return
                confirm.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                try { ctx.startActivity(confirm) } catch (_: Exception) {}
                val tap = PendingIntent.getActivity(ctx, 10, confirm, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
                Updater.notify(ctx, 7, "Morphing-Update bereit", "Tippen, um das Update zu installieren", tap)
            }
            PackageInstaller.STATUS_SUCCESS -> {
                Updater.setStatus(ctx, null)
                ctx.getSystemService(NotificationManager::class.java).cancel(7)
            }
            else -> {
                val msg = i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE) ?: "unbekannter Fehler"
                Updater.setStatus(ctx, "Android hat das Update abgelehnt: $msg")
                Updater.notify(ctx, 6, "Update nicht installiert", "$msg – App öffnen, dort gibt es „Über Browser installieren“.")
            }
        }
    }
}

/** Täglicher Blick auf den Server */
class DailyReceiver : BroadcastReceiver() {
    override fun onReceive(ctx: Context, i: Intent) {
        val pending = goAsync()
        Thread {
            try {
                val u = Updater.check(ctx)
                if (u != null && Updater.canInstall(ctx)) Updater.downloadAndInstall(ctx, u)
                else if (u != null) Updater.notify(ctx, 7, "Morphing ${u.name} ist da", "App öffnen, um das Update zu installieren.")
            } finally { pending.finish() }
        }.start()
    }
}

/** Nach Neustart und nach einem Update den täglichen Blick wieder einplanen */
class SystemReceiver : BroadcastReceiver() {
    override fun onReceive(ctx: Context, i: Intent) {
        Updater.scheduleDaily(ctx)
        if (i.action == Intent.ACTION_MY_PACKAGE_REPLACED) {
            Updater.setStatus(ctx, null)
            Updater.notify(ctx, 8, "Morphing aktualisiert ✓", "Jetzt Version ${Updater.currentName(ctx)}")
        }
    }
}
