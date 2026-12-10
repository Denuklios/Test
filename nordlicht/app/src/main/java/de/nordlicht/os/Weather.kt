package de.nordlicht.os

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.location.LocationManager
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder

/** Wetter von Open-Meteo (ohne Konto, ohne Schlüssel) */
object Weather {

    data class Day(val date: String, val code: Int, val max: Double, val min: Double)
    data class Now(
        val place: String, val temp: Double, val code: Int, val wind: Double, val feels: Double,
        val sunrise: String, val sunset: String, val days: List<Day>, val time: Long,
    )

    private fun file(ctx: Context) = File(ctx.filesDir, "wetter.json")

    fun cached(ctx: Context): Now? = try { parse(JSONObject(file(ctx).readText())) } catch (_: Exception) { null }

    /** Nicht im Haupt-Thread. Höchstens alle 30 Minuten neu. */
    fun load(ctx: Context, force: Boolean = false): Now? {
        val old = cached(ctx)
        if (!force && old != null && System.currentTimeMillis() - old.time < 30 * 60_000) return old
        return try {
            val (lat, lon, place) = where(ctx) ?: return old
            val u = "https://api.open-meteo.com/v1/forecast?latitude=$lat&longitude=$lon" +
                "&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m" +
                "&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset&timezone=auto&forecast_days=6"
            val j = JSONObject(get(u))
            j.put("_place", place).put("_time", System.currentTimeMillis())
            file(ctx).writeText(j.toString())
            parse(j)
        } catch (_: Exception) { old }
    }

    private fun where(ctx: Context): Triple<Double, Double, String>? {
        val fixed = Prefs(ctx).weatherPlace.trim()
        if (fixed.isNotEmpty()) {
            val g = JSONObject(get("https://geocoding-api.open-meteo.com/v1/search?count=1&language=de&name=" + URLEncoder.encode(fixed, "UTF-8")))
            val r = g.optJSONArray("results")?.optJSONObject(0) ?: return null
            return Triple(r.optDouble("latitude"), r.optDouble("longitude"), r.optString("name", fixed))
        }
        if (ctx.checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) != PackageManager.PERMISSION_GRANTED) return null
        val lm = ctx.getSystemService(LocationManager::class.java)
        val loc = listOf(LocationManager.NETWORK_PROVIDER, LocationManager.PASSIVE_PROVIDER, LocationManager.GPS_PROVIDER)
            .mapNotNull { try { lm.getLastKnownLocation(it) } catch (_: SecurityException) { null } }
            .maxByOrNull { it.time } ?: return null
        var name = ""
        try {
            @Suppress("DEPRECATION")
            name = android.location.Geocoder(ctx, java.util.Locale.GERMAN).getFromLocation(loc.latitude, loc.longitude, 1)
                ?.firstOrNull()?.locality ?: ""
        } catch (_: Exception) {}
        return Triple(loc.latitude, loc.longitude, name)
    }

    private fun get(u: String): String {
        val c = (URL(u).openConnection() as HttpURLConnection).apply { connectTimeout = 12000; readTimeout = 15000 }
        try {
            if (c.responseCode != 200) throw IllegalStateException("HTTP ${c.responseCode}")
            return c.inputStream.bufferedReader().readText()
        } finally { c.disconnect() }
    }

    fun parse(j: JSONObject): Now {
        val cur = j.getJSONObject("current")
        val d = j.getJSONObject("daily")
        val days = (0 until d.getJSONArray("time").length()).map {
            Day(d.getJSONArray("time").getString(it), d.getJSONArray("weather_code").getInt(it),
                d.getJSONArray("temperature_2m_max").getDouble(it), d.getJSONArray("temperature_2m_min").getDouble(it))
        }
        return Now(
            j.optString("_place", ""), cur.getDouble("temperature_2m"), cur.getInt("weather_code"),
            cur.optDouble("wind_speed_10m", 0.0), cur.optDouble("apparent_temperature", cur.getDouble("temperature_2m")),
            d.getJSONArray("sunrise").optString(0).takeLast(5), d.getJSONArray("sunset").optString(0).takeLast(5),
            days, j.optLong("_time", 0),
        )
    }

    /** WMO-Wettercode → Text und Zeichen */
    fun describe(code: Int): Pair<String, String> = when (code) {
        0 -> "Klar" to "☀"
        1 -> "Überwiegend klar" to "🌤"
        2 -> "Teils bewölkt" to "⛅"
        3 -> "Bedeckt" to "☁"
        45, 48 -> "Nebel" to "🌫"
        51, 53, 55, 56, 57 -> "Nieselregen" to "🌦"
        61, 63, 66 -> "Regen" to "🌧"
        65, 67 -> "Starker Regen" to "🌧"
        71, 73, 75, 77 -> "Schnee" to "🌨"
        80, 81, 82 -> "Schauer" to "🌦"
        85, 86 -> "Schneeschauer" to "🌨"
        95, 96, 99 -> "Gewitter" to "⛈"
        else -> "—" to "·"
    }
}
