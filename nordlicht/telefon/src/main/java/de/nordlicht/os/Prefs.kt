package de.nordlicht.os

import android.content.Context
import android.content.SharedPreferences
import android.net.Uri

/**
 * Einstellungen der Telefon-App. Aussehen (Thema, Animation, Tippen) kommt vom
 * Nordlicht-Startbildschirm, damit beide Apps immer gleich aussehen.
 */
class Prefs(ctx: Context) {
    private val app = ctx.applicationContext
    val sp: SharedPreferences = app.getSharedPreferences("nordlicht", Context.MODE_PRIVATE)

    var theme: String
        get() = sp.getString("theme", "nordlicht")!!
        set(v) = sp.edit().putString("theme", v).apply()
    var animations: Boolean
        get() = sp.getBoolean("animations", true)
        set(v) = sp.edit().putBoolean("animations", v).apply()
    var haptics: Boolean
        get() = sp.getBoolean("haptics", true)
        set(v) = sp.edit().putBoolean("haptics", v).apply()

    /** Anrufer laut ansagen */
    var announce: Boolean
        get() = sp.getBoolean("announce", true)
        set(v) = sp.edit().putBoolean("announce", v).apply()
    /** Anrufer-Foto über das ganze Display */
    var bigPhoto: Boolean
        get() = sp.getBoolean("bigPhoto", true)
        set(v) = sp.edit().putBoolean("bigPhoto", v).apply()
    /** Neue SMS vorlesen */
    var readSms: Boolean
        get() = sp.getBoolean("readSms", false)
        set(v) = sp.edit().putBoolean("readSms", v).apply()

    /** Aussehen vom Startbildschirm übernehmen (schnell, ein kleiner Datensatz) */
    fun syncFromLauncher() {
        try {
            app.contentResolver.query(Uri.parse("content://de.nordlicht.os.thema"), null, null, null, null)?.use { c ->
                if (!c.moveToFirst()) return
                val id = c.getString(0)
                val json = org.json.JSONObject(c.getString(1))
                animations = c.getInt(2) == 1; haptics = c.getInt(3) == 1
                if (NordTheme.ALL.none { it.id == id } && id != "auto") {
                    // Thema aus dem Themen-Laden: Farben und Bild mitnehmen
                    val img = if (json.optBoolean("hasImage")) try {
                        app.contentResolver.openInputStream(Uri.parse("content://de.nordlicht.os.thema/bild"))?.use { it.readBytes() }
                    } catch (_: Exception) { null } else null
                    val old = Themes.installed(app).firstOrNull { it.id == id }
                    if (old == null || old.json().toString() != json.toString() || (img != null && old.image == null)) Themes.save(app, json, img)
                }
                theme = id
            }
        } catch (_: Exception) {}
    }
}
