package de.nordlicht.os.apps

import android.Manifest
import android.content.ContentValues
import android.graphics.Canvas
import android.graphics.Paint
import android.os.Handler
import android.os.Looper
import android.provider.CalendarContract
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.widget.LinearLayout
import android.widget.ScrollView
import de.nordlicht.os.*
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale
import java.util.TimeZone

/** Monatsansicht mit Familienkalender, Schichten und Handy-Kalender */
class CalendarActivity : NordActivity() {
    override val appTitle = "Kalender"
    private val main = Handler(Looper.getMainLooper())
    private val month = Calendar.getInstance().apply { set(Calendar.DAY_OF_MONTH, 1) }
    private var selected = Agenda.startOfDay(System.currentTimeMillis())
    private var items: List<Agenda.Item> = emptyList()
    private lateinit var grid: MonthGrid
    private lateinit var dayList: LinearLayout
    private lateinit var monthTitle: android.widget.TextView

    override fun build() {
        action("plus") { addEvent() }
        val sv = ScrollView(this).apply { isVerticalScrollBarEnabled = false; clipToPadding = false }
        val col = vbox().apply { setPadding(dpi(14), 0, dpi(14), dpi(20)) }
        sv.addView(col)
        val head = hbox()
        head.addView(GlyphView(this, "pfeil", Nord.TEXT).apply { rotation = 180f; setPadding(dpi(12), dpi(12), dpi(12), dpi(12)); setOnClickListener { haptic(); shift(-1) } }, lp(dpi(44), dpi(44)))
        monthTitle = text("", 22f, Nord.TEXT, Nord.light).apply { gravity = Gravity.CENTER; setOnClickListener { today() } }
        head.addView(monthTitle, lp(0, WRAP, 1f))
        head.addView(GlyphView(this, "pfeil", Nord.TEXT).apply { setPadding(dpi(12), dpi(12), dpi(12), dpi(12)); setOnClickListener { haptic(); shift(1) } }, lp(dpi(44), dpi(44)))
        col.addView(head)
        grid = MonthGrid(this, nt) { d -> selected = d; grid.selected = d; grid.invalidate(); renderDay() }
        grid.onSwipe = { shift(it) }
        col.addView(grid, lp(MATCH, dpi(330)).apply { topMargin = dpi(6) })
        dayList = vbox()
        col.addView(dayList, lp().apply { topMargin = dpi(14) })
        body.addView(sv)
        sv.tag = "sv"
    }

    override fun onInsets(top: Int, bottom: Int) { body.findViewWithTag<View>("sv")?.setPadding(0, 0, 0, bottom) }

    override fun onResume() {
        super.onResume()
        render(); load()
        if (Prefs(this).useDeviceCalendar && checkSelfPermission(Manifest.permission.READ_CALENDAR) != android.content.pm.PackageManager.PERMISSION_GRANTED)
            needPermission(arrayOf(Manifest.permission.READ_CALENDAR, Manifest.permission.WRITE_CALENDAR), "Damit auch die Termine vom Handy-Kalender erscheinen.") { if (it) load() }
    }

    private fun today() { month.timeInMillis = System.currentTimeMillis(); month.set(Calendar.DAY_OF_MONTH, 1); selected = Agenda.startOfDay(System.currentTimeMillis()); render(); load() }
    private fun shift(d: Int) { month.add(Calendar.MONTH, d); render(); load() }

    private fun range(): Pair<Long, Long> {
        val c = month.clone() as Calendar
        val from = Agenda.startOfDay(c.timeInMillis) - 7 * 86_400_000L
        c.add(Calendar.MONTH, 1)
        return from to c.timeInMillis + 7 * 86_400_000L
    }

    private fun load() {
        val (from, to) = range()
        Thread {
            try { Agenda.load(this) } catch (_: Exception) {} // holt den Familienkalender (gedrosselt)
            val out = ArrayList<Agenda.Item>()
            val times = try { Familienkalender.templateTimes(this) } catch (_: Exception) { emptyMap() }
            try {
                for (o in Familienkalender.occurrences(this, from, to)) {
                    var s = o.start; var e = o.end; var ad = o.allDay
                    if (ad) times[Search.norm(o.title)]?.let { (a, b) -> s = o.start + a * 60_000L; e = o.start + (if (b <= a) b + 1440 else b) * 60_000L; ad = false }
                    out += Agenda.Item(o.title, s, e, ad, "familie", 0xFF6EF2C6.toInt(), shift = Agenda.shiftOf(o.title))
                }
            } catch (_: Exception) {}
            if (Prefs(this).useDeviceCalendar && checkSelfPermission(Manifest.permission.READ_CALENDAR) == android.content.pm.PackageManager.PERMISSION_GRANTED)
                out += Agenda.device(this, from, to)
            val list = out.distinctBy { it.title.lowercase() + "|" + it.start }.sortedWith(compareBy({ it.start }, { !it.allDay }))
            main.post { items = list; render() }
        }.start()
    }

    private fun render() {
        monthTitle.text = SimpleDateFormat("MMMM yyyy", Locale.GERMAN).format(month.time)
        grid.month = month.clone() as Calendar; grid.selected = selected; grid.items = items; grid.invalidate()
        renderDay()
    }

    private fun renderDay() {
        dayList.removeAllViews()
        val d0 = selected; val d1 = d0 + 86_400_000L
        val day = items.filter { it.start < d1 && it.end > d0 }
        dayList.addView(text(SimpleDateFormat("EEEE, d. MMMM", Locale.GERMAN).format(Date(d0)), 15f, nt.accent, Nord.medium), lp().apply { bottomMargin = dpi(8); marginStart = dpi(6) })
        if (day.isEmpty()) { dayList.addView(text("Keine Termine – tipp auf + für einen neuen.", 15f, Nord.TEXT_DIM, Nord.light).apply { setPadding(dpi(6), dpi(6), 0, 0) }); return }
        for (i in day) {
            val c = card(20f)
            val r = hbox()
            r.addView(View(this).apply { background = Nord.pill(this@CalendarActivity, i.color) }, lp(dpi(4), dpi(38)))
            val t = vbox()
            t.addView(text(i.title, 16f, Nord.TEXT, Nord.regular).oneLine())
            t.addView(text(Agenda.timeLabel(i) + if (i.source == "familie") "  ·  Familienkalender" else "", 13f, Nord.TEXT_DIM, Nord.light))
            r.addView(t, lp(0, WRAP, 1f).apply { marginStart = dpi(12) })
            c.addView(r)
            c.setOnClickListener { Agenda.open(this, i) }
            dayList.addView(c, lp().apply { bottomMargin = dpi(8) })
        }
    }

    /** Neuer Termin – im Familienkalender (App) oder im Handy-Kalender */
    private fun addEvent() {
        val fk = packageManager.getLaunchIntentForPackage("de.familie.familienkalender")
        val items = mutableListOf<Pair<String, () -> Unit>>()
        if (fk != null) items += "Im Familienkalender" to { startSafe(fk) }
        items += "Im Handy-Kalender" to { quickAdd() }
        if (items.size == 1) quickAdd() else overlay.menu("Neuer Termin am " + SimpleDateFormat("d. MMMM", Locale.GERMAN).format(Date(selected)), items)
    }

    private fun quickAdd() {
        needPermission(arrayOf(Manifest.permission.READ_CALENDAR, Manifest.permission.WRITE_CALENDAR), "Zum Speichern im Handy-Kalender.") { ok ->
            if (!ok) return@needPermission
            overlay.input("Neuer Termin", "Titel, z. B. „Zahnarzt 14:30“") { s ->
                if (s.isBlank()) return@input
                val m = Regex("(\\d{1,2})[:.](\\d{2})").find(s)
                val title = s.replace(Regex("\\s*(um\\s*)?\\d{1,2}[:.]\\d{2}\\s*(uhr)?", RegexOption.IGNORE_CASE), "").trim().ifEmpty { s }
                val cal = contentResolver.query(CalendarContract.Calendars.CONTENT_URI, arrayOf(CalendarContract.Calendars._ID),
                    CalendarContract.Calendars.CALENDAR_ACCESS_LEVEL + ">=" + CalendarContract.Calendars.CAL_ACCESS_CONTRIBUTOR + " AND " + CalendarContract.Calendars.VISIBLE + "=1",
                    null, CalendarContract.Calendars.IS_PRIMARY + " DESC")?.use { if (it.moveToFirst()) it.getLong(0) else null }
                if (cal == null) { overlay.toast("Kein Handy-Kalender gefunden"); return@input }
                val v = ContentValues().apply {
                    put(CalendarContract.Events.CALENDAR_ID, cal); put(CalendarContract.Events.TITLE, title)
                    if (m != null) {
                        val st = selected + (m.groupValues[1].toInt() * 60 + m.groupValues[2].toInt()) * 60_000L
                        put(CalendarContract.Events.DTSTART, st); put(CalendarContract.Events.DTEND, st + 3_600_000L)
                        put(CalendarContract.Events.EVENT_TIMEZONE, TimeZone.getDefault().id)
                    } else {
                        val utc = Calendar.getInstance(TimeZone.getTimeZone("UTC")).apply { timeInMillis = 0; val l = Calendar.getInstance().apply { timeInMillis = selected }
                            set(l.get(Calendar.YEAR), l.get(Calendar.MONTH), l.get(Calendar.DAY_OF_MONTH)) }.timeInMillis
                        put(CalendarContract.Events.DTSTART, utc); put(CalendarContract.Events.DTEND, utc + 86_400_000L)
                        put(CalendarContract.Events.ALL_DAY, 1); put(CalendarContract.Events.EVENT_TIMEZONE, "UTC")
                    }
                }
                try { contentResolver.insert(CalendarContract.Events.CONTENT_URI, v); Prefs(this).useDeviceCalendar = true; overlay.toast("Termin gespeichert"); load() }
                catch (e: Exception) { overlay.toast("Speichern ging nicht") }
            }
        }
    }
}

class MonthGrid(ctx: android.content.Context, private val nt: NordTheme, private val onPick: (Long) -> Unit) : View(ctx) {
    var month: Calendar = Calendar.getInstance()
    var selected = 0L
    var items: List<Agenda.Item> = emptyList()
    var onSwipe: (Int) -> Unit = {}
    private val p = Paint(Paint.ANTI_ALIAS_FLAG)
    private var downX = 0f
    private val names = listOf("Mo", "Di", "Mi", "Do", "Fr", "Sa", "So")

    private fun firstCell(): Long {
        val c = month.clone() as Calendar
        c.set(Calendar.DAY_OF_MONTH, 1)
        val dow = (c.get(Calendar.DAY_OF_WEEK) + 5) % 7 // Mo = 0
        c.add(Calendar.DAY_OF_MONTH, -dow)
        return Agenda.startOfDay(c.timeInMillis)
    }

    private fun dayAt(i: Int): Long { val c = Calendar.getInstance().apply { timeInMillis = firstCell(); add(Calendar.DAY_OF_MONTH, i) }; return Agenda.startOfDay(c.timeInMillis) }

    override fun onDraw(c: Canvas) {
        val cw = width / 7f; val head = dp(26f); val ch = (height - head) / 6f
        p.textAlign = Paint.Align.CENTER; p.typeface = Nord.medium; p.textSize = dp(12f)
        names.forEachIndexed { i, n -> p.color = if (i >= 5) Nord.alpha(nt.accent, 200) else Nord.TEXT_FAINT; c.drawText(n, cw * i + cw / 2, dp(16f), p) }
        val today = Agenda.startOfDay(System.currentTimeMillis())
        val m = month.get(Calendar.MONTH)
        for (i in 0 until 42) {
            val d = dayAt(i)
            val cal = Calendar.getInstance().apply { timeInMillis = d }
            val x = cw * (i % 7) + cw / 2; val y = head + ch * (i / 7) + ch / 2
            val inMonth = cal.get(Calendar.MONTH) == m
            if (d == selected) { p.color = Nord.alpha(nt.accent, 60); c.drawCircle(x, y - dp(3f), minOf(cw, ch) * 0.42f, p) }
            if (d == today) { p.style = Paint.Style.STROKE; p.strokeWidth = dp(1.5f); p.color = nt.accent; c.drawCircle(x, y - dp(3f), minOf(cw, ch) * 0.42f, p); p.style = Paint.Style.FILL }
            p.typeface = if (d == today) Nord.medium else Nord.light; p.textSize = dp(17f)
            p.color = if (inMonth) Nord.TEXT else Nord.alpha(Nord.TEXT, 70)
            c.drawText(cal.get(Calendar.DAY_OF_MONTH).toString(), x, y + dp(3f), p)
            // Punkte / Schichtkürzel
            val day = items.filter { it.start < d + 86_400_000L && it.end > d }
            val shift = day.firstOrNull { it.shift != null }?.shift
            if (shift != null) {
                p.textSize = dp(9f); p.typeface = Nord.medium
                p.color = when (shift) { "Früh" -> 0xFFFFD36A.toInt(); "Spät" -> 0xFF8FB8FF.toInt(); "Nacht" -> 0xFFB58CFF.toInt(); else -> 0xFF6EF2C6.toInt() }
                c.drawText(shift.uppercase().take(4), x, y + dp(17f), p)
            } else if (day.isNotEmpty()) {
                val n = minOf(day.size, 3)
                for (k in 0 until n) { p.color = day[k].color; c.drawCircle(x + (k - (n - 1) / 2f) * dp(7f), y + dp(14f), dp(2.5f), p) }
            }
        }
    }

    @android.annotation.SuppressLint("ClickableViewAccessibility")
    override fun onTouchEvent(e: MotionEvent): Boolean {
        when (e.action) {
            MotionEvent.ACTION_DOWN -> downX = e.x
            MotionEvent.ACTION_UP -> {
                val dx = e.x - downX
                if (kotlin.math.abs(dx) > dp(60f)) { onSwipe(if (dx < 0) 1 else -1); return true }
                val head = dp(26f); if (e.y < head) return true
                val cw = width / 7f; val ch = (height - head) / 6f
                val i = ((e.y - head) / ch).toInt().coerceIn(0, 5) * 7 + (e.x / cw).toInt().coerceIn(0, 6)
                haptic(); onPick(dayAt(i))
            }
        }
        return true
    }
}

/** Wetter mit großer Anzeige, Stundenverlauf-Ersatz (Tage) und Sonnenzeiten */
class WeatherActivity : NordActivity() {
    override val appTitle = "Wetter"
    override val skyDim = 0.3f
    private val main = Handler(Looper.getMainLooper())

    override fun build() {
        action("drehen") { load(true) }
        action("ort") {
            overlay.input("Ort", "z. B. Hamburg (leer = Standort)", Prefs(this).weatherPlace) { Prefs(this).weatherPlace = it.trim(); load(true) }
        }
        Weather.cached(this)?.let { show(it) }
    }

    override fun onResume() {
        super.onResume()
        if (Prefs(this).weatherPlace.isBlank() && checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) != android.content.pm.PackageManager.PERMISSION_GRANTED)
            needPermission(arrayOf(Manifest.permission.ACCESS_COARSE_LOCATION), "Für das Wetter an deinem Ort. Alternativ oben einen Ort eintragen.") { load(true) }
        else load(false)
    }

    private fun load(force: Boolean) = Thread {
        val w = Weather.load(this, force)
        main.post { if (w != null) show(w) else if (body.childCount == 0) body.addView(empty("Kein Wetter verfügbar.\nOben rechts einen Ort eintragen.", "sonne")) }
    }.start()

    private fun show(w: Weather.Now) {
        body.removeAllViews()
        val sv = ScrollView(this).apply { isVerticalScrollBarEnabled = false; clipToPadding = false; setPadding(0, 0, 0, insetBottom) }
        val col = vbox().apply { gravity = Gravity.CENTER_HORIZONTAL; setPadding(dpi(18), dpi(10), dpi(18), dpi(30)) }
        sv.addView(col)
        val (desc, _) = Weather.describe(w.code)
        val hour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY)
        col.addView(text(w.place.ifEmpty { "Hier" }, 20f, Nord.TEXT_DIM, Nord.light).apply { gravity = Gravity.CENTER })
        col.addView(WeatherGlyph(this).apply { code = w.code; night = hour < 6 || hour >= 21 }, lp(dpi(130), dpi(130)).apply { topMargin = dpi(10) })
        col.addView(text("${Math.round(w.temp)}°", 96f, Nord.TEXT, Nord.thin).apply { gravity = Gravity.CENTER; includeFontPadding = false })
        col.addView(text(desc, 22f, Nord.TEXT, Nord.light).apply { gravity = Gravity.CENTER })
        w.days.firstOrNull()?.let { col.addView(text("↑ ${Math.round(it.max)}°   ↓ ${Math.round(it.min)}°", 16f, Nord.TEXT_DIM, Nord.light).apply { gravity = Gravity.CENTER }, lp().apply { topMargin = dpi(4) }) }
        // Werte
        val facts = hbox()
        fun fact(glyph: String, v: String, l: String) = vbox().apply {
            gravity = Gravity.CENTER; background = Nord.glass(this@WeatherActivity, 22f, 1); setPadding(0, dpi(14), 0, dpi(12))
            addView(GlyphView(this@WeatherActivity, glyph, nt.accent), lp(dpi(26), dpi(26)))
            addView(text(v, 17f, Nord.TEXT, Nord.regular).apply { gravity = Gravity.CENTER }, lp().apply { topMargin = dpi(6) })
            addView(text(l, 11f, Nord.TEXT_DIM, Nord.light).apply { gravity = Gravity.CENTER })
        }
        facts.addView(fact("info", "${Math.round(w.feels)}°", "gefühlt"), lp(0, WRAP, 1f).apply { marginEnd = dpi(8) })
        facts.addView(fact("wind", "${Math.round(w.wind)} km/h", "Wind"), lp(0, WRAP, 1f).apply { marginEnd = dpi(8) })
        facts.addView(fact("sonne", w.sunrise, "Aufgang"), lp(0, WRAP, 1f).apply { marginEnd = dpi(8) })
        facts.addView(fact("mond", w.sunset, "Untergang"), lp(0, WRAP, 1f))
        col.addView(facts, lp().apply { topMargin = dpi(28) })
        // Tage
        val days = card()
        days.addView(text("Die nächsten Tage", 13f, nt.accent, Nord.medium), lp().apply { bottomMargin = dpi(6) })
        val fmt = SimpleDateFormat("yyyy-MM-dd", Locale.GERMAN); val wd = SimpleDateFormat("EEEE", Locale.GERMAN)
        val lo = w.days.minOfOrNull { it.min } ?: 0.0; val hi = w.days.maxOfOrNull { it.max } ?: 1.0
        w.days.forEachIndexed { i, d ->
            val r = hbox().apply { setPadding(0, dpi(8), 0, dpi(8)) }
            val name = if (i == 0) "Heute" else try { wd.format(fmt.parse(d.date)!!) } catch (_: Exception) { d.date }
            r.addView(text(name, 15f, Nord.TEXT, Nord.light), lp(dpi(96), WRAP))
            r.addView(WeatherGlyph(this).apply { code = d.code }, lp(dpi(28), dpi(28)))
            r.addView(text("${Math.round(d.min)}°", 14f, Nord.TEXT_DIM, Nord.light).apply { gravity = Gravity.END }, lp(dpi(40), WRAP))
            r.addView(TempBar(this, nt, ((d.min - lo) / (hi - lo)).toFloat(), ((d.max - lo) / (hi - lo)).toFloat()), lp(0, dpi(12), 1f).apply { marginStart = dpi(8); marginEnd = dpi(8) })
            r.addView(text("${Math.round(d.max)}°", 14f, Nord.TEXT, Nord.regular), lp(dpi(36), WRAP))
            days.addView(r)
        }
        col.addView(days, lp().apply { topMargin = dpi(18) })
        col.addView(text("Stand " + SimpleDateFormat("HH:mm", Locale.GERMAN).format(Date(w.time)) + " · Daten: Open-Meteo", 11f, Nord.TEXT_FAINT, Nord.light).apply { gravity = Gravity.CENTER }, lp().apply { topMargin = dpi(14) })
        body.addView(sv)
    }
}

class TempBar(ctx: android.content.Context, private val nt: NordTheme, private val a: Float, private val b: Float) : View(ctx) {
    private val p = Paint(Paint.ANTI_ALIAS_FLAG)
    override fun onDraw(c: Canvas) {
        val h = height.toFloat()
        p.color = 0x22FFFFFF; c.drawRoundRect(0f, 0f, width.toFloat(), h, h, h, p)
        p.shader = android.graphics.LinearGradient(0f, 0f, width.toFloat(), 0f, 0xFF6EC8FF.toInt(), 0xFFFFB36A.toInt(), android.graphics.Shader.TileMode.CLAMP)
        c.drawRoundRect(width * a, 0f, maxOf(width * b, width * a + h), h, h, h, p); p.shader = null
    }
}
