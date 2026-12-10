package de.nordlicht.os

import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageInstaller
import android.os.Build
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import kotlin.concurrent.thread

/**
 * „Nordlicht Telefon“ (Telefon + Nachrichten) ist eine eigene App, weil Android die
 * Rechte für Anrufe und SMS streng prüft. Der Startbildschirm installiert und
 * aktualisiert sie selbst – so gilt sie als sicher installiert.
 */
object TelefonApp {
    const val PKG = "de.nordlicht.telefon"
    const val BASE = "https://www.wunsch-fabrik.dk/kalender/nordlicht/telefon/"
    @Volatile private var busy = false

    fun installed(ctx: Context): Long = try {
        val pi = ctx.packageManager.getPackageInfo(PKG, 0)
        if (Build.VERSION.SDK_INT >= 28) pi.longVersionCode else @Suppress("DEPRECATION") pi.versionCode.toLong()
    } catch (_: Exception) { 0L }

    fun isInstalled(ctx: Context) = installed(ctx) > 0

    /** Installieren (erstes Mal: Android fragt einmal nach) oder still aktualisieren */
    fun installOrUpdate(ctx: Context, force: Boolean, onResult: ((String?) -> Unit)? = null) {
        if (busy) return
        busy = true
        thread {
            try {
                val c = (URL(BASE + "version.json?t=" + System.currentTimeMillis()).openConnection() as HttpURLConnection).apply { connectTimeout = 15000; readTimeout = 15000; useCaches = false }
                if (c.responseCode != 200) { onResult?.invoke("Server antwortet mit HTTP ${c.responseCode}"); return@thread }
                val j = JSONObject(c.inputStream.bufferedReader().readText()); c.disconnect()
                val have = installed(ctx)
                if (have == 0L && !force) { onResult?.invoke(null); return@thread }
                if (have >= j.optLong("versionCode")) { onResult?.invoke(null); return@thread }
                if (!ctx.packageManager.canRequestPackageInstalls()) { onResult?.invoke("Einmal „Installation erlauben“ einschalten"); return@thread }
                val f = File(ctx.cacheDir, "telefon.apk")
                val d = (URL(BASE + j.optString("file", "telefon.apk") + "?v=" + j.optLong("versionCode")).openConnection() as HttpURLConnection).apply { connectTimeout = 15000; readTimeout = 60000 }
                if (d.responseCode != 200) { onResult?.invoke("Download fehlgeschlagen (HTTP ${d.responseCode})"); return@thread }
                d.inputStream.use { inp -> f.outputStream().use { inp.copyTo(it) } }; d.disconnect()
                val pi = ctx.packageManager.packageInstaller
                val params = PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL)
                params.setAppPackageName(PKG)
                if (Build.VERSION.SDK_INT >= 31) params.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED)
                val id = pi.createSession(params)
                pi.openSession(id).use { s ->
                    s.openWrite("telefon.apk", 0, f.length()).use { out -> f.inputStream().use { it.copyTo(out) }; s.fsync(out) }
                    s.commit(PendingIntent.getBroadcast(ctx, 19, Intent(ctx, UpdateReceiver::class.java), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_MUTABLE).intentSender)
                }
                onResult?.invoke(null)
            } catch (e: Exception) { onResult?.invoke("Installation fehlgeschlagen: ${e.message ?: e}") }
            finally { busy = false }
        }
    }
}
