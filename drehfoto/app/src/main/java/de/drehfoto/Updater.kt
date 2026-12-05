package de.drehfoto

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.job.JobInfo
import android.app.job.JobParameters
import android.app.job.JobScheduler
import android.app.job.JobService
import android.content.BroadcastReceiver
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageInstaller
import android.os.Build
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL

/**
 * Automatische Updates wie beim SchichtWecker: Auf dem Server liegen
 * kalender/drehfoto/version.json und die APK. Die App prüft bei jedem Öffnen
 * und einmal am Tag im Hintergrund.
 */
object Updater {
    const val BASE = "https://www.wunsch-fabrik.dk/kalender/drehfoto/"
    const val PAGE = BASE

    data class Info(val code: Long, val name: String, val url: String, val notes: String)

    fun currentCode(ctx: Context): Long {
        val pi = ctx.packageManager.getPackageInfo(ctx.packageName, 0)
        return if (Build.VERSION.SDK_INT >= 28) pi.longVersionCode else @Suppress("DEPRECATION") pi.versionCode.toLong()
    }

    fun currentName(ctx: Context): String = ctx.packageManager.getPackageInfo(ctx.packageName, 0).versionName ?: "?"

    fun status(ctx: Context): String? = Prefs(ctx).sp.getString("updStatus", null)
    fun setStatus(ctx: Context, s: String?) = Prefs(ctx).sp.edit().putString("updStatus", s).apply()

    /** Neuere Version auf dem Server? Nicht im Haupt-Thread aufrufen. */
    fun check(ctx: Context): Info? = try {
        val c = (URL(BASE + "version.json?t=" + System.currentTimeMillis()).openConnection() as HttpURLConnection)
            .apply { connectTimeout = 15000; readTimeout = 15000; useCaches = false }
        if (c.responseCode != 200) { setStatus(ctx, "Update-Server antwortet mit HTTP ${c.responseCode}"); c.disconnect(); null }
        else {
            val j = JSONObject(c.inputStream.bufferedReader().readText()); c.disconnect()
            val code = j.optLong("versionCode", 0)
            if (code <= currentCode(ctx)) { setStatus(ctx, null); null }
            else Info(code, j.optString("version"), BASE + j.optString("file", "drehfoto.apk") + "?v=$code", j.optString("notes"))
        }
    } catch (e: Exception) { setStatus(ctx, "Update-Prüfung fehlgeschlagen: ${e.message ?: e}"); null }

    fun canInstall(ctx: Context) = ctx.packageManager.canRequestPackageInstalls()

    /** Lädt die APK und installiert sie. Gibt bei Fehler den Text zurück. */
    fun downloadAndInstall(ctx: Context, info: Info): String? = try {
        val f = File(ctx.cacheDir, "update.apk")
        val c = (URL(info.url).openConnection() as HttpURLConnection).apply { connectTimeout = 15000; readTimeout = 60000 }
        if (c.responseCode != 200) "Download fehlgeschlagen (HTTP ${c.responseCode})".also { setStatus(ctx, it) }
        else {
            c.inputStream.use { inp -> f.outputStream().use { inp.copyTo(it) } }
            c.disconnect()
            val pi = ctx.packageManager.packageInstaller
            val params = PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL)
            params.setAppPackageName(ctx.packageName)
            if (Build.VERSION.SDK_INT >= 31) params.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED)
            val id = pi.createSession(params)
            pi.openSession(id).use { s ->
                s.openWrite("drehfoto.apk", 0, f.length()).use { out -> f.inputStream().use { it.copyTo(out) }; s.fsync(out) }
                val status = PendingIntent.getBroadcast(
                    ctx, 9, Intent(ctx, UpdateReceiver::class.java),
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_MUTABLE,
                )
                s.commit(status.intentSender)
            }
            setStatus(ctx, null)
            null
        }
    } catch (e: Exception) { ("Installation fehlgeschlagen: " + (e.message ?: e.toString())).also { setStatus(ctx, it) } }

    /** Tägliche Prüfung im Hintergrund */
    fun schedule(ctx: Context) {
        val js = ctx.getSystemService(JobScheduler::class.java)
        if (js.getPendingJob(77) != null) return
        js.schedule(
            JobInfo.Builder(77, ComponentName(ctx, UpdateJob::class.java))
                .setPeriodic(24L * 3600 * 1000)
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                .setPersisted(true)
                .build(),
        )
    }

    const val CH = "info"
    fun notify(ctx: Context, id: Int, title: String, text: String, tap: PendingIntent?) {
        val nm = ctx.getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(NotificationChannel(CH, "Hinweise", NotificationManager.IMPORTANCE_DEFAULT))
        val n = Notification.Builder(ctx, CH).setSmallIcon(android.R.drawable.stat_sys_download_done)
            .setContentTitle(title).setContentText(text).setAutoCancel(true)
            .apply { if (tap != null) setContentIntent(tap) }.build()
        try { nm.notify(id, n) } catch (_: SecurityException) {}
    }
}

class UpdateJob : JobService() {
    override fun onStartJob(p: JobParameters): Boolean {
        Thread {
            val u = Updater.check(this)
            if (u != null && Updater.canInstall(this)) Updater.downloadAndInstall(this, u)
            jobFinished(p, false)
        }.start()
        return true
    }
    override fun onStopJob(p: JobParameters) = true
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
                Updater.notify(ctx, 7, "Rundblick-Update bereit", "Tippen, um das Update zu installieren", tap)
            }
            PackageInstaller.STATUS_SUCCESS -> {
                Updater.setStatus(ctx, null)
                ctx.getSystemService(NotificationManager::class.java).cancel(7)
            }
            else -> {
                val msg = i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE) ?: "unbekannter Fehler"
                Updater.setStatus(ctx, "Android hat das Update abgelehnt: $msg")
                Updater.notify(ctx, 6, "Update nicht installiert", "$msg – App öffnen, dort gibt es „Über Browser installieren“.", null)
            }
        }
    }
}
