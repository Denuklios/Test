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

    /** Form der Themen-Symbole: „rund“ oder „eckig“ (abgerundete Ecken) */
    var iconShape: String
        get() = sp.getString("iconShape", "rund")!!
        set(v) = sp.edit().putString("iconShape", v).apply()

    /** „duenn“, „kraeftig“, „analog“ */
    var clockStyle: String
        get() = sp.getString("clockStyle", "duenn")!!
        set(v) = sp.edit().putString("clockStyle", v).apply()

    /** Anordnung auf dem Startbildschirm: fach, ring, blasen, bogen */
    var homeStyle: String
        get() = sp.getString("homeStyle", "fach")!!
        set(v) = sp.edit().putString("homeStyle", v).apply()

    /** Reihenfolge der Bausteine auf dem Startbildschirm (w123 = Android-Widget Nr. 123) */
    var homeBlocks: MutableList<String>
        get() {
            val l = list("homeBlocks")
            if (l.isEmpty()) return HomeBlocks.DEFAULT.toMutableList()
            if ("apps" !in l) l.add("apps")
            val hid = homeHidden
            for (id in HomeBlocks.DEFAULT) if (id !in l && id !in hid) l.add(l.indexOf("apps"), id)
            return l
        }
        set(v) = putList("homeBlocks", v)

    /** ausgeblendete Bausteine (Uhr, Datum …) */
    var homeHidden: MutableList<String>
        get() = list("homeHidden")
        set(v) = putList("homeHidden", v)

    /** Höhe der Widgets in dp */
    fun widgetHeight(id: Int): Int = try { JSONObject(sp.getString("widgetHeights", "{}")!!).optInt(id.toString(), 0) } catch (_: Exception) { 0 }
    fun setWidgetHeight(id: Int, dp: Int) {
        val j = try { JSONObject(sp.getString("widgetHeights", "{}")!!) } catch (_: Exception) { JSONObject() }
        if (dp <= 0) j.remove(id.toString()) else j.put(id.toString(), dp)
        sp.edit().putString("widgetHeights", j.toString()).apply()
    }

    /** Zeilen im Schnellfach */
    var panelRows: Int
        get() = sp.getInt("panelRows", 2)
        set(v) = sp.edit().putInt("panelRows", v).apply()

    var columns: Int
        get() = sp.getInt("columns", 4)
        set(v) = sp.edit().putInt("columns", v).apply()

    var showLabels: Boolean
        get() = sp.getBoolean("showLabels", true)
        set(v) = sp.edit().putBoolean("showLabels", v).apply()

    var animations: Boolean
        get() = sp.getBoolean("animations", true)
        set(v) = sp.edit().putBoolean("animations", v).apply()

    /** Klang zur Startanimation (Weihnachten: Schlittenglöckchen) */
    /** Symbolpaket (Paketname, leer = keins) */
    var iconPack: String
        get() = sp.getString("iconPack", "")!!
        set(v) = sp.edit().putString("iconPack", v).apply()

    /** Vorschläge nach Tageszeit oben in „Alle Apps“ */
    var suggestions: Boolean
        get() = sp.getBoolean("suggestions", true)
        set(v) = sp.edit().putBoolean("suggestions", v).apply()

    /** Jarvis hört auf seinen Namen */
    var jarvisWake: Boolean
        get() = sp.getBoolean("jarvisWake", true)
        set(v) = sp.edit().putBoolean("jarvisWake", v).apply()

    /** Jarvis liest morgens einmal den Überblick vor */
    var jarvisMorning: Boolean
        get() = sp.getBoolean("jarvisMorning", false)
        set(v) = sp.edit().putBoolean("jarvisMorning", v).apply()

    var bootSound: Boolean
        get() = sp.getBoolean("bootSound", true)
        set(v) = sp.edit().putBoolean("bootSound", v).apply()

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
