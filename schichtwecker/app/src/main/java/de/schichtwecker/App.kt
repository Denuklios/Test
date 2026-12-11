package de.schichtwecker

import android.app.Application
import android.content.Context
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class App : Application() {
    override fun onCreate() {
        super.onCreate()
        val prev = Thread.getDefaultUncaughtExceptionHandler()
        Thread.setDefaultUncaughtExceptionHandler { t, e ->
            try { Protokoll.add(this, "ABSTURZ: ${e.javaClass.simpleName}: ${e.message} @ ${e.stackTrace.take(3).joinToString(" < ")}") } catch (_: Throwable) {}
            prev?.uncaughtException(t, e)
        }
    }
}

/** Kurzes Ereignis-Protokoll (letzte 80 Einträge) zur Fehlersuche */
object Protokoll {
    fun add(ctx: Context, msg: String) {
        val sp = ctx.getSharedPreferences("protokoll", Context.MODE_PRIVATE)
        val line = SimpleDateFormat("dd.MM. HH:mm:ss", Locale.GERMANY).format(Date()) + "  " + msg
        val lines = (sp.getString("log", "") ?: "").lines().filter { it.isNotBlank() }.takeLast(79) + line
        sp.edit().putString("log", lines.joinToString("\n")).commit()
    }
    fun text(ctx: Context) = ctx.getSharedPreferences("protokoll", Context.MODE_PRIVATE).getString("log", "") ?: ""
}
