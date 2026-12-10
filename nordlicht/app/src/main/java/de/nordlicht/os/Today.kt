package de.nordlicht.os

import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ScrollView
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale

/**
 * „Heute“-Seite links vom Startbildschirm: Wetter mit Vorschau,
 * Schichtwoche, alle Termine der nächsten Tage und Notizen.
 */
@SuppressLint("ViewConstructor")
class Today(private val act: HomeActivity) : FrameLayout(act) {
    private val ctx: Context = act
    private val col = ctx.vbox()
    var isOpen = false
        private set

    private val scroll = object : ScrollView(ctx) {
        private var x0 = 0f; private var y0 = 0f
        override fun onInterceptTouchEvent(e: MotionEvent): Boolean {
            if (e.actionMasked == MotionEvent.ACTION_DOWN) { x0 = e.x; y0 = e.y }
            if (e.actionMasked == MotionEvent.ACTION_MOVE && x0 - e.x > dp(80f) && Math.abs(e.y - y0) < dp(60f)) { act.closeToday(); return true }
            return super.onInterceptTouchEvent(e)
        }
    }

    init {
        scroll.isVerticalScrollBarEnabled = false
        scroll.addView(col, LayoutParams(MATCH, WRAP))
        scroll.clipToPadding = false
        addView(scroll, flp())
        setBackgroundColor(0x99020410.toInt())
        visibility = GONE
    }

    fun applyInsets(top: Int, bottom: Int) {
        scroll.setPadding(dpi(16), top + dpi(20), dpi(16), bottom + dpi(30))
    }

    fun open() {
        isOpen = true
        visibility = VISIBLE
        render()
        translationX = -width.toFloat().coerceAtLeast(dp(300f)); alpha = 0f
        animate().translationX(0f).alpha(1f).setDuration(300).setInterpolator(android.view.animation.DecelerateInterpolator(2.2f)).start()
    }

    fun close() {
        if (!isOpen) return
        isOpen = false
        animate().translationX(-width.toFloat()).alpha(0f).setDuration(220).withEndAction { visibility = GONE }.start()
    }

    fun render() {
        val t = NordTheme.current(ctx)
        col.removeAllViews()
        col.addView(ctx.text("Heute", 34f, Nord.TEXT, Nord.thin), lp())
        col.addView(ctx.text(SimpleDateFormat("EEEE, d. MMMM yyyy · 'KW' w", Locale.GERMAN).format(Date()), 14f, Nord.TEXT_DIM, Nord.light), lp().apply { topMargin = dpi(4) })

        // Schnellaktionen
        val quick = ctx.hbox()
        for ((g, label, go) in listOf<Triple<String, String, () -> Unit>>(
            Triple("glocke", "Wecker") { act.openClockApp() },
            Triple("update", "Timer") { act.overlay.input("Timer", "Minuten", "10") { s -> s.trim().toIntOrNull()?.let { act.startTimer(it) } } },
            Triple("notiz", "Notiz") { addNote() },
            Triple("kalender", "Kalender") { Agenda.open(ctx, Agenda.Item("", 0, 0, false, "familie", 0)) },
        )) {
            val b = ctx.vbox().apply {
                gravity = Gravity.CENTER; background = Nord.glass(ctx, 22f, 0); setPadding(0, dpi(14), 0, dpi(12))
                addView(GlyphView(ctx, g, t.accent), lp(dpi(24), dpi(24)))
                addView(ctx.text(label, 12f, Nord.TEXT_DIM).apply { gravity = Gravity.CENTER }, lp().apply { topMargin = dpi(8) })
                setOnClickListener { haptic(); go() }
                pressable()
            }
            quick.addView(b, lp(0, WRAP, 1f).apply { marginEnd = dpi(8) })
        }
        col.addView(quick, lp().apply { topMargin = dpi(20) })

        // Wetter
        Weather.cached(ctx)?.let { w ->
            val card = card()
            val top = ctx.hbox()
            val h = Calendar.getInstance().get(Calendar.HOUR_OF_DAY)
            top.addView(WeatherGlyph(ctx).apply { code = w.code; night = h < 7 || h >= 19 }, lp(dpi(64), dpi(64)))
            val c2 = ctx.vbox()
            c2.addView(ctx.text("${Math.round(w.temp)}°", 40f, Nord.TEXT, Nord.thin), lp())
            c2.addView(ctx.text(Weather.describe(w.code).first + " · gefühlt ${Math.round(w.feels)}° · Wind ${Math.round(w.wind)} km/h", 13f, Nord.TEXT_DIM), lp())
            top.addView(c2, lp(0, WRAP, 1f).apply { marginStart = dpi(16) })
            card.addView(top, lp())
            card.addView(ctx.text((if (w.place.isNotEmpty()) w.place + " · " else "") + "Sonne ${w.sunrise} – ${w.sunset}", 12f, Nord.TEXT_FAINT), lp().apply { topMargin = dpi(8) })
            val days = ctx.hbox().apply { setPadding(0, dpi(14), 0, 0) }
            val df = SimpleDateFormat("yyyy-MM-dd", Locale.GERMAN); val wd = SimpleDateFormat("EE", Locale.GERMAN)
            for (d in w.days.drop(1).take(5)) {
                val dc = ctx.vbox().apply { gravity = Gravity.CENTER_HORIZONTAL }
                val name = try { wd.format(df.parse(d.date)!!).trimEnd('.') } catch (_: Exception) { d.date.takeLast(2) }
                dc.addView(ctx.text(name, 12f, Nord.TEXT_DIM), lp(WRAP, WRAP))
                dc.addView(WeatherGlyph(ctx).apply { code = d.code }, lp(dpi(30), dpi(30)).apply { topMargin = dpi(6) })
                dc.addView(ctx.text("${Math.round(d.max)}° ${Math.round(d.min)}°", 12f, Nord.TEXT), lp(WRAP, WRAP).apply { topMargin = dpi(6) })
                days.addView(dc, lp(0, WRAP, 1f))
            }
            card.addView(days, lp())
            card.setOnClickListener { act.overlay.input("Wetter-Ort", "leer = Standort des Handys", Prefs(ctx).weatherPlace) { s -> Prefs(ctx).weatherPlace = s.trim(); act.refreshData(true) } }
            col.addView(card, cardLp())
        } ?: col.addView(card().apply {
            addView(ctx.text("Wetter einrichten", 16f, Nord.TEXT), lp())
            addView(ctx.text("Antippen: Standort erlauben oder einen Ort eintragen.", 13f, Nord.TEXT_DIM), lp().apply { topMargin = dpi(4) })
            setOnClickListener { act.weatherSetup() }
        }, cardLp())

        // Schichtwoche
        val items = Agenda.cached()
        val shifts = items.filter { it.shift != null }
        if (shifts.isNotEmpty()) {
            val card = card()
            card.addView(title("Schichten"), lp())
            val strip = ctx.hbox().apply { setPadding(0, dpi(10), 0, 0) }
            val d0 = Agenda.startOfDay(System.currentTimeMillis())
            val wd = SimpleDateFormat("EE", Locale.GERMAN)
            for (i in 0 until 7) {
                val day = d0 + i * 86_400_000L
                val s = shifts.firstOrNull { Agenda.startOfDay(it.start) == day }
                val c = ctx.vbox().apply { gravity = Gravity.CENTER_HORIZONTAL }
                c.addView(ctx.text(wd.format(Date(day)).trimEnd('.'), 12f, if (i == 0) t.accent else Nord.TEXT_DIM), lp(WRAP, WRAP))
                val badge = ctx.text(s?.shift?.take(1) ?: "·", 15f, if (s != null) 0xFF05060F.toInt() else Nord.TEXT_FAINT, Nord.medium).apply {
                    gravity = Gravity.CENTER
                    background = if (s != null) Nord.pill(ctx, when (s.shift) { "Früh" -> 0xFFFFD36A.toInt(); "Spät" -> t.accent2; "Nacht" -> 0xFF7C8CFF.toInt(); else -> t.accent }) else null
                }
                c.addView(badge, lp(dpi(32), dpi(32)).apply { topMargin = dpi(6) })
                strip.addView(c, lp(0, WRAP, 1f))
            }
            card.addView(strip, lp())
            col.addView(card, cardLp())
        }

        // Termine
        val agenda = card()
        agenda.addView(title("Termine"), lp())
        val normal = items.filter { it.shift == null }
        if (normal.isEmpty()) agenda.addView(ctx.text(if (Familienkalender.connected(ctx)) "Keine Termine in den nächsten Tagen." else "Kein Kalender verbunden.", 14f, Nord.TEXT_DIM), lp().apply { topMargin = dpi(8) })
        var lastDay = ""
        for (it in normal.take(25)) {
            val day = Agenda.dayLabel(it.start)
            if (day != lastDay) {
                agenda.addView(ctx.text(day, 12f, t.accent, Nord.medium).apply { letterSpacing = 0.08f }, lp().apply { topMargin = dpi(14) })
                lastDay = day
            }
            val r = ctx.hbox().apply { setPadding(0, dpi(8), 0, 0) }
            r.addView(ctx.text(if (it.allDay) "ganzt." else SimpleDateFormat("HH:mm", Locale.GERMAN).format(Date(it.start)), 14f, Nord.TEXT_DIM, Nord.mono), lp(dpi(64), WRAP))
            r.addView(View(ctx).apply { background = Nord.pill(ctx, if (it.source == "familie") t.accent else (it.color or 0xFF000000.toInt())) }, lp(dpi(3), dpi(22)))
            r.addView(ctx.text(it.title, 15f, Nord.TEXT).oneLine(), lp(0, WRAP, 1f).apply { marginStart = dpi(10) })
            r.setOnClickListener { _ -> Agenda.open(ctx, it) }
            agenda.addView(r, lp())
        }
        col.addView(agenda, cardLp())

        // Notizen
        val notes = card()
        val nh = ctx.hbox()
        nh.addView(title("Notizen"), lp(0, WRAP, 1f))
        nh.addView(GlyphView(ctx, "plus", t.accent).apply { setOnClickListener { haptic(); addNote() } }, lp(dpi(32), dpi(32)))
        notes.addView(nh, lp())
        val list = Prefs(ctx).notes
        if (list.isEmpty()) notes.addView(ctx.text("Tipp: In der Suche etwas eintippen → „Als Notiz merken“.", 13f, Nord.TEXT_FAINT), lp().apply { topMargin = dpi(6) })
        list.forEachIndexed { i, n ->
            val tv = ctx.text(n, 15f, Nord.TEXT).apply {
                setPadding(0, dpi(10), 0, dpi(10)); setLineSpacing(0f, 1.15f)
                setOnClickListener { haptic(); noteMenu(i, n) }
            }
            notes.addView(tv, lp())
            if (i < list.size - 1) notes.addView(View(ctx).apply { setBackgroundColor(0x14FFFFFF) }, lp(MATCH, 1))
        }
        col.addView(notes, cardLp())
    }

    private fun addNote() = act.overlay.input("Neue Notiz", "Was willst du dir merken?", multiLine = true) { s ->
        if (s.isNotBlank()) { val n = Prefs(ctx).notes; n.add(0, s.trim()); Prefs(ctx).notes = n; render() }
    }

    private fun noteMenu(i: Int, n: String) = act.overlay.menu(null, listOf(
        "Bearbeiten" to { act.overlay.input("Notiz", "", n, multiLine = true) { s -> val l = Prefs(ctx).notes; if (i < l.size) { if (s.isBlank()) l.removeAt(i) else l[i] = s.trim() }; Prefs(ctx).notes = l; render() } },
        "Teilen" to { act.startSafe(Intent.createChooser(Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, n), "Notiz teilen")) },
        "Löschen" to { val l = Prefs(ctx).notes; if (i < l.size) l.removeAt(i); Prefs(ctx).notes = l; render() },
    ), header = ctx.text(n, 14f, Nord.TEXT_DIM).apply { maxLines = 4 })

    private fun card(): LinearLayout = ctx.vbox().apply { background = Nord.glass(ctx, 26f, 1); setPadding(dpi(18), dpi(16), dpi(18), dpi(16)) }
    private fun cardLp() = lp().apply { topMargin = dpi(14) }
    private fun title(s: String) = ctx.text(s.uppercase(), 12f, Nord.TEXT_DIM, Nord.medium).apply { letterSpacing = 0.14f }
}
