package de.nordlicht.os

import android.content.Context
import android.content.SharedPreferences
import org.json.JSONArray
import org.json.JSONObject

/** Alle Einstellungen von Nordlicht OS */
class Prefs(ctx: Context) {
    val sp: SharedPreferences = ctx.applicationContext.getSharedPreferences("nordlicht", Context.MODE_PRIVATE)

    private fun list(key: String): MutableList<String> {
        val raw = sp.getString(key, null) ?: return mutableListOf()
        return try { JSONArray(raw).let { a -> MutableList(a.length()) { a.optString(it) } } } catch (_: Exception) { mutableListOf() }
    }
    private fun putList(key: String, v: List<String>) = sp.edit().putString(key, JSONArray(v).toString()).apply()

    /** Apps in der Leiste unten (Schlüssel = Paket/Klasse) */
    var dock: MutableList<String>
        get() = list("dock")
        set(v) = putList("dock", v)
    val dockInitialized get() = sp.contains("dock")

    /** Apps auf der Startseite über der Leiste */
    var favorites: MutableList<String>
        get() = list("favorites")
        set(v) = putList("favorites", v)

    var hidden: MutableList<String>
        get() = list("hidden")
        set(v) = putList("hidden", v)

    fun renames(): JSONObject = try { JSONObject(sp.getString("renames", "{}")!!) } catch (_: Exception) { JSONObject() }
    fun rename(key: String, name: String?) {
        val j = renames()
        if (name.isNullOrBlank()) j.remove(key) else j.put(key, name.trim())
        sp.edit().putString("renames", j.toString()).apply()
    }

    /** Wie oft eine App gestartet wurde – für „Oft benutzt“ und die Suche */
    fun usage(): JSONObject = try { JSONObject(sp.getString("usage", "{}")!!) } catch (_: Exception) { JSONObject() }
    fun countLaunch(key: String) {
        val j = usage(); j.put(key, j.optInt(key) + 1)
        sp.edit().putString("usage", j.toString()).apply()
    }

    var theme: String
        get() = sp.getString("theme", "nordlicht")!!
        set(v) = sp.edit().putString("theme", v).apply()

    /** „glas“ = Originalsymbol in Glaskugel, „einheitlich“ = alle Symbole einfarbig im Thema */
    var iconStyle: String
        get() = sp.getString("iconStyle", "glas")!!
        set(v) = sp.edit().putString("iconStyle", v).apply()

    /** „duenn“, „kraeftig“, „analog“ */
    var clockStyle: String
        get() = sp.getString("clockStyle", "duenn")!!
        set(v) = sp.edit().putString("clockStyle", v).apply()

    var columns: Int
        get() = sp.getInt("columns", 4)
        set(v) = sp.edit().putInt("columns", v).apply()

    var showLabels: Boolean
        get() = sp.getBoolean("showLabels", true)
        set(v) = sp.edit().putBoolean("showLabels", v).apply()

    var animations: Boolean
        get() = sp.getBoolean("animations", true)
        set(v) = sp.edit().putBoolean("animations", v).apply()

    var bootAnimation: Boolean
        get() = sp.getBoolean("bootAnimation", true)
        set(v) = sp.edit().putBoolean("bootAnimation", v).apply()

    var unlockAnimation: Boolean
        get() = sp.getBoolean("unlockAnimation", true)
        set(v) = sp.edit().putBoolean("unlockAnimation", v).apply()

    var stars: Boolean
        get() = sp.getBoolean("stars", true)
        set(v) = sp.edit().putBoolean("stars", v).apply()

    var haptics: Boolean
        get() = sp.getBoolean("haptics", true)
        set(v) = sp.edit().putBoolean("haptics", v).apply()

    var showWeather: Boolean
        get() = sp.getBoolean("showWeather", true)
        set(v) = sp.edit().putBoolean("showWeather", v).apply()

    var showAgenda: Boolean
        get() = sp.getBoolean("showAgenda", true)
        set(v) = sp.edit().putBoolean("showAgenda", v).apply()

    /** Fester Ort fürs Wetter (leer = Standort des Handys) */
    var weatherPlace: String
        get() = sp.getString("weatherPlace", "")!!
        set(v) = sp.edit().putString("weatherPlace", v).apply()

    var greetingName: String
        get() = sp.getString("greetingName", "Robert")!!
        set(v) = sp.edit().putString("greetingName", v).apply()

    var setupDone: Boolean
        get() = sp.getBoolean("setupDone", false)
        set(v) = sp.edit().putBoolean("setupDone", v).apply()

    var notes: MutableList<String>
        get() = list("notes")
        set(v) = putList("notes", v)

    /** Nordlicht-Apps ersetzen die Android-Originale im Universum */
    var replaceSystem: Boolean
        get() = sp.getBoolean("replaceSystem", true)
        set(v) = sp.edit().putBoolean("replaceSystem", v).apply()

    var useDeviceCalendar: Boolean
        get() = sp.getBoolean("useDeviceCalendar", true)
        set(v) = sp.edit().putBoolean("useDeviceCalendar", v).apply()
}
