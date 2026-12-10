package de.nordlicht.os

import android.Manifest
import android.content.ContentUris
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.provider.CalendarContract
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale

/** Termine aus dem Familienkalender und dem Handy-Kalender in einer Liste */
object Agenda {

    data class Item(
        val title: String,
        val start: Long,
        val end: Long,
        val allDay: Boolean,
        val source: String,       // "familie" oder "handy"
        val color: Int,
        val deviceId: Long = -1,
        val shift: String? = null, // „Früh“, „Spät“, „Nacht“ …
    )

    @Volatile private var cache: List<Item> = emptyList()
    @Volatile private var lastFetch = 0L

    fun cached() = cache

    /** Schichtart aus dem Titel („Früh“, „F“, „Frühdienst“ …) */
    fun shiftOf(title: String): String? {
        val t = Search.norm(title.trim())
        return when {
            t.startsWith("frueh") || t == "f" -> "Früh"
            t.startsWith("spaet") || t == "s" -> "Spät"
            t.startsWith("nacht") || t == "n" -> "Nacht"
            t.startsWith("frei") -> "Frei"
            t.startsWith("urlaub") -> "Urlaub"
            else -> null
        }
    }

    /** Lädt neu (nicht im Haupt-Thread). Familienkalender höchstens alle 10 Minuten vom Server. */
    fun load(ctx: Context, force: Boolean = false): List<Item> {
        if (force || System.currentTimeMillis() - lastFetch > 10 * 60_000) {
            Familienkalender.fetch(ctx)
            lastFetch = System.currentTimeMillis()
        }
        val now = System.currentTimeMillis()
        val from = startOfDay(now)
        val to = from + 8 * 86_400_000L
        val out = ArrayList<Item>()
        val times = try { Familienkalender.templateTimes(ctx) } catch (_: Exception) { emptyMap() }
        for (o in Familienkalender.occurrences(ctx, from, to)) {
            val sh = shiftOf(o.title)
            var s = o.start; var e = o.end; var ad = o.allDay
            // ganztägige Schicht mit bekannter Uhrzeit aus dem Schicht-Pinsel
            if (ad) times[Search.norm(o.title)]?.let { (a, b) ->
                s = o.start + a * 60_000L; e = o.start + (if (b <= a) b + 1440 else b) * 60_000L; ad = false
            }
            out += Item(o.title, s, e, ad, "familie", 0xFF6EF2C6.toInt(), shift = sh)
        }
        if (Prefs(ctx).useDeviceCalendar && ctx.checkSelfPermission(Manifest.permission.READ_CALENDAR) == PackageManager.PERMISSION_GRANTED) {
            out += device(ctx, from, to)
        }
        val list = out.filter { it.end > now || (it.allDay && it.end > from) }
            .distinctBy { it.title.lowercase() + "|" + it.start }
            .sortedWith(compareBy({ it.start }, { !it.allDay }))
        cache = list
        return list
    }

    private fun device(ctx: Context, from: Long, to: Long): List<Item> {
        val out = ArrayList<Item>()
        val uri = CalendarContract.Instances.CONTENT_URI.buildUpon().also {
            ContentUris.appendId(it, from); ContentUris.appendId(it, to)
        }.build()
        val proj = arrayOf(
            CalendarContract.Instances.TITLE, CalendarContract.Instances.BEGIN, CalendarContract.Instances.END,
            CalendarContract.Instances.ALL_DAY, CalendarContract.Instances.DISPLAY_COLOR, CalendarContract.Instances.EVENT_ID,
            CalendarContract.Instances.VISIBLE,
        )
        try {
            ctx.contentResolver.query(uri, proj, null, null, CalendarContract.Instances.BEGIN + " ASC")?.use { c ->
                while (c.moveToNext()) {
                    if (c.getInt(6) == 0) continue
                    val allDay = c.getInt(3) == 1
                    var s = c.getLong(1); var e = c.getLong(2)
                    if (allDay) { // ganztägig ist in UTC gespeichert
                        val tz = java.util.TimeZone.getDefault()
                        s -= tz.getOffset(s); e -= tz.getOffset(e)
                    }
                    val title = c.getString(0) ?: "(ohne Titel)"
                    out += Item(title, s, e, allDay, "handy", c.getInt(4), c.getLong(5), shiftOf(title))
                }
            }
        } catch (_: Exception) {}
        return out
    }

    fun open(ctx: Context, item: Item) {
        try {
            val i = if (item.source == "handy" && item.deviceId >= 0)
                Intent(Intent.ACTION_VIEW, ContentUris.withAppendedId(CalendarContract.Events.CONTENT_URI, item.deviceId))
            else ctx.packageManager.getLaunchIntentForPackage("de.familie.familienkalender")
                ?: Intent(Intent.ACTION_VIEW, android.net.Uri.parse("https://www.wunsch-fabrik.dk/kalender/"))
            ctx.startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        } catch (_: Exception) {}
    }

    fun startOfDay(t: Long): Long = Calendar.getInstance().apply {
        timeInMillis = t; set(Calendar.HOUR_OF_DAY, 0); set(Calendar.MINUTE, 0); set(Calendar.SECOND, 0); set(Calendar.MILLISECOND, 0)
    }.timeInMillis

    private val hm = SimpleDateFormat("HH:mm", Locale.GERMAN)
    private val wd = SimpleDateFormat("EEEE", Locale.GERMAN)

    fun dayLabel(t: Long): String {
        val d0 = startOfDay(System.currentTimeMillis())
        val d = startOfDay(t)
        return when (((d - d0) / 86_400_000L).toInt()) {
            0 -> "Heute"; 1 -> "Morgen"; 2 -> "Übermorgen"
            else -> wd.format(Date(t))
        }
    }

    fun timeLabel(i: Item): String =
        if (i.allDay) "ganztägig" else hm.format(Date(i.start)) + "–" + hm.format(Date(i.end))

    /** „in 25 Min“, „läuft“, „um 14:00“ */
    fun relative(i: Item, now: Long = System.currentTimeMillis()): String {
        if (i.allDay) return dayLabel(i.start)
        if (i.start <= now && i.end > now) return "läuft gerade"
        val m = (i.start - now) / 60_000
        return when {
            m < 1 -> "jetzt"
            m < 60 -> "in $m Min"
            startOfDay(i.start) == startOfDay(now) -> "um " + hm.format(Date(i.start))
            else -> dayLabel(i.start) + " " + hm.format(Date(i.start))
        }
    }

    /** Heutige (oder nächste laufende) Schicht */
    fun shiftToday(items: List<Item>, now: Long = System.currentTimeMillis()): Item? {
        val d0 = startOfDay(now)
        return items.firstOrNull { it.shift != null && it.start < d0 + 86_400_000L && it.end > now }
            ?: items.firstOrNull { it.shift != null && startOfDay(it.start) == d0 }
    }
}
