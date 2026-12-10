package de.nordlicht.os

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Rect
import android.graphics.Shader
import android.os.Handler
import android.os.Looper
import android.view.Gravity
import android.view.View
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale
import java.util.concurrent.Executors
import kotlin.math.cos
import kotlin.math.min
import kotlin.math.sin

/** Symbole werden im Hintergrund gezeichnet, damit nichts ruckelt */
object IconLoader {
    private val pool = Executors.newFixedThreadPool(2)
    private val main = Handler(Looper.getMainLooper())
    fun load(apps: Apps, app: AppEntry, size: Int, theme: NordTheme, into: ImageView) {
        into.tag = app.key
        pool.execute {
            val b: Bitmap = try { synchronized(apps) { apps.icon(app, size, theme) } } catch (_: Exception) { return@execute }
            main.post { if (into.tag == app.key) { into.setImageBitmap(b); into.alpha = 0f; into.animate().alpha(1f).setDuration(150).start() } }
        }
    }
}

/** Eine App als Symbol mit Namen */
@SuppressLint("ViewConstructor")
class AppCell(ctx: Context, val app: AppEntry, apps: Apps, theme: NordTheme, sizeDp: Int, label: Boolean, labelColor: Int = Nord.TEXT) : LinearLayout(ctx) {
    val icon = ImageView(ctx)
    init {
        orientation = VERTICAL; gravity = Gravity.CENTER_HORIZONTAL
        val s = Nord.dpi(ctx, sizeDp)
        addView(icon, LayoutParams(s, s))
        if (label) addView(ctx.text(app.label, 12f, labelColor, Nord.regular).oneLine().apply {
            gravity = Gravity.CENTER
            setShadowLayer(dp(4f), 0f, dp(1f), 0xAA000000.toInt())
        }, lp(MATCH, WRAP).apply { topMargin = Nord.dpi(ctx, 6) })
        if (app.work) icon.foreground = android.graphics.drawable.GradientDrawable().apply {
            shape = android.graphics.drawable.GradientDrawable.OVAL; setStroke(Nord.dpi(ctx, 2), 0xFFFFB020.toInt())
        }
        IconLoader.load(apps, app, s, theme, icon)
        pressable()
    }
    fun bounds(): Rect { val l = IntArray(2); icon.getLocationOnScreen(l); return Rect(l[0], l[1], l[0] + icon.width, l[1] + icon.height) }
}

/** Die große Uhr – dünn, kräftig oder analog */
class ClockView(ctx: Context) : View(ctx) {
    var theme = NordTheme.current(ctx)
        set(v) { field = v; shader = null; invalidate() }
    var style = Prefs(ctx).clockStyle
        set(v) { field = v; requestLayout(); invalidate() }
    private val p = Paint(Paint.ANTI_ALIAS_FLAG)
    private var shader: Shader? = null
    private val hm = SimpleDateFormat("HH:mm", Locale.GERMAN)

    override fun onMeasure(w: Int, h: Int) {
        val width = MeasureSpec.getSize(w)
        setMeasuredDimension(width, if (style == "analog") dpi(210) else dpi(118))
    }

    override fun onSizeChanged(w: Int, h: Int, ow: Int, oh: Int) { shader = null }

    override fun onDraw(c: Canvas) {
        if (style == "analog") { analog(c); return }
        val s = hm.format(Date())
        p.typeface = if (style == "kraeftig") Nord.medium else Nord.thin
        p.textSize = dp(if (style == "kraeftig") 92f else 108f)
        p.textAlign = Paint.Align.CENTER
        p.letterSpacing = if (style == "kraeftig") -0.02f else 0.02f
        if (shader == null) shader = LinearGradient(0f, 0f, width.toFloat(), height.toFloat(),
            intArrayOf(0xFFFFFFFF.toInt(), Nord.mix(0xFFFFFFFF.toInt(), theme.accent, 0.55f), Nord.mix(0xFFFFFFFF.toInt(), theme.accent2, 0.55f)),
            null, Shader.TileMode.CLAMP)
        p.shader = shader
        p.setShadowLayer(dp(22f), 0f, 0f, Nord.alpha(theme.accent, 0x90))
        val y = height / 2f - (p.descent() + p.ascent()) / 2f
        c.drawText(s, width / 2f, y, p)
        p.shader = null; p.clearShadowLayer()
    }

    private fun analog(c: Canvas) {
        val cal = Calendar.getInstance()
        val cx = width / 2f; val cy = height / 2f; val r = min(width, height) / 2f - dp(6f)
        p.style = Paint.Style.FILL; p.shader = null
        p.color = 0x14FFFFFF; c.drawCircle(cx, cy, r, p)
        p.style = Paint.Style.STROKE; p.strokeWidth = dp(1f); p.color = 0x40FFFFFF; c.drawCircle(cx, cy, r, p)
        for (i in 0 until 60) {
            val a = Math.PI * 2 * i / 60
            val inner = if (i % 5 == 0) r * 0.86f else r * 0.93f
            p.strokeWidth = if (i % 5 == 0) dp(2.5f) else dp(1f)
            p.color = if (i % 15 == 0) theme.accent else 0x80FFFFFF.toInt()
            c.drawLine(cx + (inner * sin(a)).toFloat(), cy - (inner * cos(a)).toFloat(), cx + (r * 0.97f * sin(a)).toFloat(), cy - (r * 0.97f * cos(a)).toFloat(), p)
        }
        val h = (cal.get(Calendar.HOUR) + cal.get(Calendar.MINUTE) / 60f) / 12f
        val m = (cal.get(Calendar.MINUTE) + cal.get(Calendar.SECOND) / 60f) / 60f
        val s = cal.get(Calendar.SECOND) / 60f
        p.strokeCap = Paint.Cap.ROUND
        fun hand(f: Float, len: Float, w: Float, col: Int) {
            val a = Math.PI * 2 * f
            p.strokeWidth = w; p.color = col
            p.setShadowLayer(dp(8f), 0f, 0f, Nord.alpha(theme.accent, 0x80))
            c.drawLine(cx, cy, cx + (len * sin(a)).toFloat(), cy - (len * cos(a)).toFloat(), p)
            p.clearShadowLayer()
        }
        hand(h, r * 0.5f, dp(6f), 0xFFFFFFFF.toInt())
        hand(m, r * 0.75f, dp(4f), 0xFFE8ECFF.toInt())
        hand(s, r * 0.82f, dp(1.5f), theme.accent)
        p.style = Paint.Style.FILL; p.color = theme.accent; c.drawCircle(cx, cy, dp(5f), p)
        if (isShown) postInvalidateDelayed(1000)
    }
}

/**
 * Der Startbildschirm: Uhr, Begrüßung, Wetter, Schicht, nächster Termin,
 * Lieblings-Apps und die schwebende Leiste.
 */
@SuppressLint("ViewConstructor")
class HomeView(private val act: HomeActivity) : FrameLayout(act) {
    private val ctx: Context = act
    val clock = ClockView(ctx)
    private val date = ctx.text("", 17f, Nord.TEXT_DIM, Nord.light)
    private val greeting = ctx.text("", 15f, Nord.TEXT_FAINT, Nord.light)
    private val chips = ctx.hbox().apply { gravity = Gravity.CENTER }
    private val agendaBox = ctx.vbox()
    private val favGrid = ctx.vbox()
    private val dock = ctx.hbox().apply { gravity = Gravity.CENTER }
    private val searchPill = ctx.hbox()
    val content = ctx.vbox()
    private val df = SimpleDateFormat("EEEE, d. MMMM", Locale.GERMAN)

    init {
        clipChildren = false
        content.gravity = Gravity.CENTER_HORIZONTAL
        content.addView(View(ctx), lp(MATCH, dpi(64)))
        content.addView(clock.apply { setOnClickListener { act.openClockApp() } }, lp())
        content.addView(date.apply { gravity = Gravity.CENTER; setOnClickListener { act.openToday() } }, lp().apply { topMargin = dpi(2) })
        content.addView(greeting.apply { gravity = Gravity.CENTER }, lp().apply { topMargin = dpi(6) })
        content.addView(chips, lp().apply { topMargin = dpi(18) })
        content.addView(agendaBox, lp().apply { topMargin = dpi(14); marginStart = dpi(20); marginEnd = dpi(20) })
        content.addView(View(ctx), lp(MATCH, 0, 1f))
        content.addView(favGrid, lp().apply { marginStart = dpi(12); marginEnd = dpi(12); bottomMargin = dpi(12) })

        // Suche
        searchPill.background = Nord.glass(ctx, 100f, 1)
        searchPill.setPadding(dpi(18), dpi(12), dpi(18), dpi(12))
        searchPill.addView(GlyphView(ctx, "suche", Nord.TEXT_DIM), lp(dpi(20), dpi(20)))
        searchPill.addView(ctx.text("Nordlicht durchsuchen", 15f, Nord.TEXT_DIM, Nord.light), lp(0, WRAP, 1f).apply { marginStart = dpi(12) })
        searchPill.setOnClickListener { it.haptic(); act.openUniverse(search = true) }
        searchPill.pressable()
        content.addView(searchPill, lp().apply { marginStart = dpi(28); marginEnd = dpi(28); bottomMargin = dpi(14) })

        dock.background = Nord.glass(ctx, 34f, 1)
        dock.setPadding(dpi(10), dpi(12), dpi(10), dpi(12))
        content.addView(dock, lp().apply { marginStart = dpi(14); marginEnd = dpi(14); bottomMargin = dpi(28) })
        addView(content, flp())
        tick()
    }

    fun applyInsets(top: Int, bottom: Int) {
        (content.getChildAt(0).layoutParams as LinearLayout.LayoutParams).height = top + dpi(36)
        (dock.layoutParams as LinearLayout.LayoutParams).bottomMargin = bottom + dpi(18)
        content.requestLayout()
    }

    fun applyTheme(t: NordTheme) {
        clock.theme = t
        clock.style = Prefs(ctx).clockStyle
        rebuildApps()
        refreshInfo()
    }

    /** jede Minute */
    fun tick() {
        clock.invalidate()
        date.text = df.format(Date())
        val h = Calendar.getInstance().get(Calendar.HOUR_OF_DAY)
        val name = Prefs(ctx).greetingName.trim()
        val g = when (h) { in 5..10 -> "Guten Morgen"; in 11..13 -> "Mahlzeit"; in 14..17 -> "Guten Tag"; in 18..22 -> "Guten Abend"; else -> "Gute Nacht" }
        greeting.text = if (name.isEmpty()) g else "$g, $name"
    }

    fun rebuildApps() {
        val t = NordTheme.current(ctx)
        val prefs = Prefs(ctx)
        val showLabels = prefs.showLabels
        dock.removeAllViews()
        val dockApps = prefs.dock.mapNotNull { act.apps.byKey(it) }
        if (dockApps.isEmpty()) {
            dock.addView(ctx.text("Lange auf eine App tippen → „In die Leiste“", 13f, Nord.TEXT_FAINT).apply { gravity = Gravity.CENTER }, lp(MATCH, dpi(54)))
        }
        for (a in dockApps) {
            val cell = AppCell(ctx, a, act.apps, t, 54, false)
            cell.setOnClickListener { it.haptic(); act.launch(a, cell.bounds()) }
            cell.setOnLongClickListener { it.haptic(); act.appMenu(a); true }
            dock.addView(cell, lp(0, WRAP, 1f))
        }
        favGrid.removeAllViews()
        val favs = prefs.favorites.mapNotNull { act.apps.byKey(it) }
        val cols = prefs.columns
        var row: LinearLayout? = null
        favs.forEachIndexed { i, a ->
            if (i % cols == 0) { row = ctx.hbox(); favGrid.addView(row, lp().apply { topMargin = dpi(14) }) }
            val cell = AppCell(ctx, a, act.apps, t, 54, showLabels)
            cell.setOnClickListener { it.haptic(); act.launch(a, cell.bounds()) }
            cell.setOnLongClickListener { it.haptic(); act.appMenu(a); true }
            row!!.addView(cell, lp(0, WRAP, 1f))
        }
        val rest = favs.size % cols
        if (rest != 0) repeat(cols - rest) { row?.addView(View(ctx), lp(0, 1, 1f)) }
    }

    /** Wetter, Schicht und Termine aus dem Zwischenspeicher anzeigen */
    fun refreshInfo() {
        val prefs = Prefs(ctx)
        val t = NordTheme.current(ctx)
        chips.removeAllViews()
        val w = if (prefs.showWeather) Weather.cached(ctx) else null
        if (w != null) {
            val chip = chip()
            val h = Calendar.getInstance().get(Calendar.HOUR_OF_DAY)
            chip.addView(WeatherGlyph(ctx).apply { code = w.code; night = h < 7 || h >= 19 }, lp(dpi(24), dpi(24)))
            chip.addView(ctx.text("${Math.round(w.temp)}°  " + Weather.describe(w.code).first, 14f, Nord.TEXT, Nord.regular), lp(WRAP, WRAP).apply { marginStart = dpi(8) })
            chip.setOnClickListener { act.openBuiltin("wetter") }
            chips.addView(chip, lp(WRAP, WRAP).apply { marginEnd = dpi(8) })
        }
        val items = Agenda.cached()
        Agenda.shiftToday(items)?.let { s ->
            val chip = chip()
            chip.addView(GlyphView(ctx, if (s.shift == "Nacht") "mond" else if (s.shift == "Frei" || s.shift == "Urlaub") "stern" else "sonne", t.accent), lp(dpi(18), dpi(18)))
            val label = if (s.allDay) s.shift!! else s.shift + " " + Agenda.timeLabel(s)
            chip.addView(ctx.text(label, 14f, Nord.TEXT, Nord.regular), lp(WRAP, WRAP).apply { marginStart = dpi(8) })
            chip.setOnClickListener { Agenda.open(ctx, s) }
            chips.addView(chip, lp(WRAP, WRAP))
        }
        agendaBox.removeAllViews()
        if (!prefs.showAgenda) return
        val next = items.filter { it.shift == null }.take(2)
        if (next.isEmpty()) return
        val card = ctx.vbox().apply { background = Nord.glass(ctx, 24f, 0); setPadding(dpi(18), dpi(12), dpi(18), dpi(12)) }
        for ((i, it) in next.withIndex()) {
            val r = ctx.hbox()
            r.addView(View(ctx).apply { background = Nord.pill(ctx, if (it.source == "familie") t.accent else (it.color or 0xFF000000.toInt())) }, lp(dpi(4), dpi(30)))
            val col = ctx.vbox()
            col.addView(ctx.text(it.title, 15f, Nord.TEXT, Nord.regular).oneLine(), lp())
            col.addView(ctx.text(Agenda.relative(it) + (if (!it.allDay) " · " + Agenda.timeLabel(it) else ""), 12f, Nord.TEXT_FAINT), lp().apply { topMargin = dpi(3) })
            r.addView(col, lp(0, WRAP, 1f).apply { marginStart = dpi(12) })
            r.setOnClickListener { _ -> Agenda.open(ctx, it) }
            card.addView(r, lp().apply { if (i > 0) topMargin = dpi(10) })
        }
        agendaBox.addView(card, lp())
    }

    private fun chip() = ctx.hbox().apply {
        background = Nord.glass(ctx, 100f, 0)
        setPadding(dpi(14), dpi(8), dpi(16), dpi(8))
        pressable()
    }
}
