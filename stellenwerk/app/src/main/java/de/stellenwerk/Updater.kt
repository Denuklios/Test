package de.stellenwerk

import android.app.Notification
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
 * Automatische Updates wie beim Familienkalender: Auf dem Server liegen
 * kalender/stellenwerk/version.json und die APK. Die App prüft bei jedem Öffnen
 * und einmal am Tag im Hintergrund.
 */
object Updater {
    const val BASE = "https://www.wunsch-fabrik.dk/kalender/stellenwerk/"
    const val APK = "stellenwerk.apk"

    data class Info(val code: Long, val name: String, val url: String, val notes: String)

    fun currentCode(ctx: Context): Long {
        val pi = ctx.packageManager.getPackageInfo(ctx.packageName, 0)
        return if (Build.VERSION.SDK_INT >= 28) pi.longVersionCode else @Suppress("DEPRECATION") pi.versionCode.toLong()
    }

    fun currentName(ctx: Context): String = ctx.packageManager.getPackageInfo(ctx.packageName, 0).versionName ?: "?"

    fun status(ctx: Context): String? = Prefs(ctx).sp.getString("updStatus", null)
    fun setStatus(ctx: Context, s: String?) = Prefs(ctx).sp.edit().putString("updStatus", s).apply()

    /** Neuere Version auf dem Server? Nicht im Haupt-Thread aufrufen. */
    fun check(ctx: Context): Info? {
        return try {
            val c = (URL(BASE + "version.json?t=" + System.currentTimeMillis()).openConnection() as HttpURLConnection)
                .apply { connectTimeout = 15000; readTimeout = 15000; useCaches = false }
            if (c.responseCode != 200) { setStatus(ctx, "Update-Server antwortet mit HTTP ${c.responseCode}"); c.disconnect(); return null }
            val j = JSONObject(c.inputStream.bufferedReader().readText()); c.disconnect()
            val code = j.optLong("versionCode", 0)
            if (code <= currentCode(ctx)) { setStatus(ctx, null); return null }
            Info(code, j.optString("version"), BASE + j.optString("file", APK) + "?v=$code", j.optString("notes"))
        } catch (e: Exception) { setStatus(ctx, "Update-Prüfung fehlgeschlagen: ${e.message ?: e}"); null }
    }

    fun canInstall(ctx: Context) = ctx.packageManager.canRequestPackageInstalls()

    /** Lädt die APK und installiert sie. Bei der ersten Aktualisierung fragt Android einmal nach. */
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
                s.openWrite(APK, 0, f.length()).use { out -> f.inputStream().use { it.copyTo(out) }; s.fsync(out) }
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
                Notif.channels(ctx)
                val tap = PendingIntent.getActivity(ctx, 10, confirm, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
                Notif.zeigen(ctx, Notif.ID_UPDATE, Notification.Builder(ctx, Notif.CH_INFO)
                    .setSmallIcon(R.drawable.ic_notif).setContentTitle("Stellenwerk-Update bereit")
                    .setContentText("Tippen, um das Update zu installieren").setContentIntent(tap).setAutoCancel(true).build())
            }
            PackageInstaller.STATUS_SUCCESS -> {
                Updater.setStatus(ctx, null)
                Notif.weg(ctx, Notif.ID_UPDATE)
            }
            else -> {
                val msg = i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE) ?: "unbekannter Fehler"
                Updater.setStatus(ctx, "Android hat das Update abgelehnt: $msg")
                Notif.info(ctx, 6, "Update nicht installiert", "$msg – App öffnen, dort gibt es „Über Browser installieren“.")
            }
        }
    }
}
