package de.nordlicht.os

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.os.Handler
import android.os.Looper
import android.view.GestureDetector
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.ViewConfiguration
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.HorizontalScrollView
import android.widget.LinearLayout
import android.widget.OverScroller
import android.widget.ScrollView
import java.util.concurrent.Executors
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt
import kotlin.math.sin
import kotlin.math.sqrt

/** Startbildschirm-Anordnungen: Schnellfach (Raster), Ring, Blasen, Bogen */
object HomeStyles {
    val ALL = listOf("fach" to "Schnellfach", "ring" to "Ring", "blasen" to "Blasen", "bogen" to "Bogen")
    fun name(id: String) = ALL.firstOrNull { it.first == id }?.second ?: "Schnellfach"
}

/** Symbole für selbst gezeichnete Ansichten: im Hintergrund laden, dann neu zeichnen */
class IconStore(private val view: View, private val apps: Apps) {
    private val pool = Executors.newSingleThreadExecutor()
    private val main = Handler(Looper.getMainLooper())
    private val map = HashMap<String, Bitmap>()
    private val pending = HashSet<String>()
    fun get(a: AppEntry, size: Int, t: NordTheme): Bitmap? {
        val k = a.key + "|" + size + "|" + t.id
        map[k]?.let { return it }
        if (pending.add(k)) pool.execute {
            val b = try { synchronized(apps) { apps.icon(a, size, t) } } catch (_: Exception) { null }
            main.post { pending.remove(k); if (b != null) { map[k] = b; view.invalidate() } }
        }
        return null
    }
    fun clear() { map.clear() }
}

// ======================================================================
// Schnellfach: eigener, fester Bereich mit Seiten, „+“ und Bearbeiten
// ======================================================================

@SuppressLint("ViewConstructor")
class QuickPanel(private val act: HomeActivity) : LinearLayout(act) {
    private val ctx: Context = act
    private val pager = object : HorizontalScrollView(ctx) {
        override fun onTouchEvent(e: MotionEvent): Boolean {
            if (e.actionMasked == MotionEvent.ACTION_MOVE) parent?.requestDisallowInterceptTouchEvent(true)
            val r = super.onTouchEvent(e)
            if (e.actionMasked == MotionEvent.ACTION_UP || e.actionMasked == MotionEvent.ACTION_CANCEL) snap()
            return r
        }
        override fun onScrollChanged(l: Int, t: Int, ol: Int, ot: Int) { super.onScrollChanged(l, t, ol, ot); dots() }
    }
    private val pages = ctx.hbox()
    private val dotRow = ctx.hbox().apply { gravity = Gravity.CENTER }
    private val head = ctx.hbox().apply { gravity = Gravity.CENTER_VERTICAL }
    private var editing = false
    private var selected: String? = null
    private var page = 0

    init {
        orientation = VERTICAL
        background = Nord.glass(ctx, 30f, 1)
        setPadding(dpi(10), dpi(8), dpi(10), dpi(8))
        addView(head, lp().apply { marginStart = dpi(8); marginEnd = dpi(2) })
        pager.isHorizontalScrollBarEnabled = false
        pager.overScrollMode = View.OVER_SCROLL_NEVER
        pager.addView(pages)
        addView(pager, lp())
        addView(dotRow, lp(MATCH, dpi(12)).apply { topMargin = dpi(2) })
    }

    private fun snap() {
        val w = pager.width.takeIf { it > 0 } ?: return
        page = ((pager.scrollX + w / 2) / w).coerceIn(0, max(0, pages.childCount - 1))
        pager.smoothScrollTo(page * w, 0)
    }

    private fun dots() {
        val w = pager.width.takeIf { it > 0 } ?: return
        val cur = ((pager.scrollX + w / 2) / w)
        for (i in 0 until dotRow.childCount) dotRow.getChildAt(i).alpha = if (i == cur) 1f else 0.3f
    }

    fun rebuild() {
        val t = NordTheme.current(ctx)
        val p = Prefs(ctx)
        head.removeAllViews()
        head.addView(ctx.text(if (editing) "Tippe zwei Apps zum Tauschen" else "Schnellwahl", 12f, if (editing) t.accent else Nord.TEXT_FAINT, Nord.medium).apply { letterSpacing = 0.08f }, lp(0, WRAP, 1f))
        head.addView(GlyphView(ctx, "plus", Nord.TEXT_DIM).apply {
            setPadding(dpi(8), dpi(8), dpi(8), dpi(8)); setOnClickListener { haptic(); AppPicker(act) { rebuild(); act.home.rebuildApps() }.show() }
        }, lp(dpi(36), dpi(36)))
        head.addView(ctx.text(if (editing) "Fertig" else "Bearbeiten", 13f, if (editing) t.accent else Nord.TEXT_DIM, Nord.medium).apply {
            setPadding(dpi(10), dpi(8), dpi(6), dpi(8))
            setOnClickListener { haptic(); editing = !editing; selected = null; rebuild() }
        }, lp(WRAP, WRAP))

        pages.removeAllViews(); dotRow.removeAllViews()
        val cols = p.columns
        val rows = p.panelRows
        val per = cols * rows
        val favs = p.favorites.mapNotNull { act.apps.byKey(it) }
        val slots: List<AppEntry?> = favs + listOf(null) // letzter Platz: „+“
        val nPages = max(1, (slots.size + per - 1) / per)
        val w = (pager.width.takeIf { it > 0 } ?: (resources.displayMetrics.widthPixels - dpi(48)))
        val cellH = dpi(if (p.showLabels) 86 else 66)
        for (pi in 0 until nPages) {
            val pg = ctx.vbox()
            for (r in 0 until rows) {
                val row = ctx.hbox()
                for (c in 0 until cols) {
                    val i = pi * per + r * cols + c
                    val a = slots.getOrNull(i)
                    row.addView(when {
                        i >= slots.size -> View(ctx)
                        a == null -> addSlot(t)
                        else -> cell(a, t, p.showLabels)
                    }, lp(0, cellH, 1f))
                }
                pg.addView(row, lp())
            }
            pages.addView(pg, LayoutParams(w, WRAP))
            if (nPages > 1) dotRow.addView(View(ctx).apply { background = Nord.pill(ctx, Nord.TEXT) }, lp(dpi(6), dpi(6)).apply { marginStart = dpi(3); marginEnd = dpi(3) })
        }
        dotRow.visibility = if (nPages > 1) VISIBLE else GONE
        page = page.coerceAtMost(nPages - 1)
        post { pager.scrollTo(page * pager.width, 0); dots() }
    }

    override fun onSizeChanged(w: Int, h: Int, ow: Int, oh: Int) {
        super.onSizeChanged(w, h, ow, oh)
        if (w != ow) post { rebuild() }
    }

    private fun addSlot(t: NordTheme) = ctx.vbox().apply {
        gravity = Gravity.CENTER_HORIZONTAL
        addView(GlyphView(ctx, "plus", Nord.TEXT_DIM).apply {
            background = Nord.glass(ctx, 100f, 0); setPadding(dpi(15), dpi(15), dpi(15), dpi(15))
        }, lp(dpi(54), dpi(54)))
        if (Prefs(ctx).showLabels) addView(ctx.text("Hinzufügen", 11f, Nord.TEXT_FAINT).oneLine().apply { gravity = Gravity.CENTER }, lp().apply { topMargin = dpi(6) })
        setOnClickListener { haptic(); AppPicker(act) { rebuild(); act.home.rebuildApps() }.show() }
        pressable()
    }

    private fun cell(a: AppEntry, t: NordTheme, labels: Boolean): View {
        val wrap = FrameLayout(ctx)
        val c = AppCell(ctx, a, act.apps, t, 54, labels)
        wrap.addView(c, FrameLayout.LayoutParams(MATCH, WRAP))
        if (!editing) {
            c.setOnClickListener { it.haptic(); act.launch(a, c.bounds()) }
            c.setOnLongClickListener { it.haptic(); editing = true; selected = a.key; rebuild(); true }
            return wrap
        }
        // Bearbeiten: wackeln, ✕ zum Entfernen, antippen zum Tauschen
        if (selected == a.key) c.icon.background = Nord.pill(ctx, Nord.alpha(t.accent, 0x70))
        c.icon.animate().rotation(if (a.key.hashCode() % 2 == 0) 3f else -3f).setDuration(120).withEndAction { c.icon.animate().rotation(0f).setDuration(120).start() }.start()
        c.setOnClickListener {
            it.haptic()
            val s = selected
            if (s == null || s == a.key) { selected = if (s == a.key) null else a.key; rebuild(); return@setOnClickListener }
            val p = Prefs(ctx); val l = p.favorites
            val i = l.indexOf(s); val j = l.indexOf(a.key)
            if (i >= 0 && j >= 0) { l[i] = a.key; l[j] = s; p.favorites = l }
            selected = null; rebuild(); act.home.rebuildApps()
        }
        wrap.addView(ctx.text("✕", 12f, 0xFF05060F.toInt(), Nord.medium).apply {
            gravity = Gravity.CENTER; background = Nord.pill(ctx, 0xFFFF5A72.toInt())
            setOnClickListener { haptic(); val p = Prefs(ctx); p.favorites = p.favorites.apply { remove(a.key) }; rebuild(); act.home.rebuildApps() }
        }, FrameLayout.LayoutParams(dpi(22), dpi(22), Gravity.TOP or Gravity.END).apply { marginEnd = dpi(6) })
        return wrap
    }
}

/** Apps zum Schnellfach hinzufügen: Liste mit Suche, mehrere nacheinander antippen */
class AppPicker(private val act: HomeActivity, private val done: () -> Unit) {
    private val ctx: Context = act
    fun show() {
        val t = NordTheme.current(ctx)
        val root = ctx.vbox().apply { setPadding(Nord.dpi(ctx, 16), act.insetTop + Nord.dpi(ctx, 14), Nord.dpi(ctx, 16), 0) }
        val head = ctx.hbox()
        head.addView(ctx.text("Apps hinzufügen", 28f, Nord.TEXT, Nord.thin), lp(0, WRAP, 1f))
        head.addView(ctx.text("Fertig", 15f, t.accent, Nord.medium).apply {
            setPadding(Nord.dpi(ctx, 12), Nord.dpi(ctx, 10), Nord.dpi(ctx, 4), Nord.dpi(ctx, 10)); setOnClickListener { act.overlay.back() }
        }, lp(WRAP, WRAP))
        root.addView(head, lp())
        val search = EditText(ctx).apply {
            hint = "App suchen"; setTextColor(Nord.TEXT); setHintTextColor(Nord.TEXT_FAINT); textSize = 16f; background = Nord.glass(ctx, 100f, 1)
            setPadding(Nord.dpi(ctx, 18), Nord.dpi(ctx, 12), Nord.dpi(ctx, 18), Nord.dpi(ctx, 12)); isSingleLine = true
        }
        root.addView(search, lp().apply { topMargin = Nord.dpi(ctx, 10); bottomMargin = Nord.dpi(ctx, 8) })
        val list = ctx.vbox()
        val sv = ScrollView(ctx).apply { isVerticalScrollBarEnabled = false; clipToPadding = false; setPadding(0, 0, 0, act.insetBottom + Nord.dpi(ctx, 20)) }
        sv.addView(list)
        root.addView(sv, lp(MATCH, 0, 1f))
        fun render(q: String) {
            list.removeAllViews()
            val p = Prefs(ctx)
            val favs = p.favorites.toSet()
            act.apps.visible().filter { q.isBlank() || it.label.contains(q, true) }.sortedBy { it.label.lowercase() }.forEach { a ->
                val r = ctx.hbox().apply { gravity = Gravity.CENTER_VERTICAL; setPadding(Nord.dpi(ctx, 6), Nord.dpi(ctx, 8), Nord.dpi(ctx, 6), Nord.dpi(ctx, 8)) }
                r.addView(AppCell(ctx, a, act.apps, t, 42, false), lp(WRAP, WRAP))
                r.addView(ctx.text(a.label, 16f, Nord.TEXT, Nord.light).oneLine(), lp(0, WRAP, 1f).apply { marginStart = Nord.dpi(ctx, 14) })
                val on = a.key in favs
                r.addView(ctx.text(if (on) "✓" else "+", 20f, if (on) t.accent else Nord.TEXT_DIM, Nord.medium).apply { gravity = Gravity.CENTER }, lp(Nord.dpi(ctx, 40), Nord.dpi(ctx, 40)))
                r.setOnClickListener {
                    it.haptic()
                    val l = Prefs(ctx).favorites
                    if (a.key in l) l.remove(a.key) else { l.add(a.key); Prefs(ctx).dock = Prefs(ctx).dock.apply { remove(a.key) } }
                    Prefs(ctx).favorites = l
                    render(search.text.toString())
                }
                list.addView(r, lp())
            }
        }
        search.addTextChangedListener(object : android.text.TextWatcher {
            override fun afterTextChanged(s: android.text.Editable?) { render(s.toString()) }
            override fun beforeTextChanged(s: CharSequence?, a: Int, b: Int, c: Int) {}
            override fun onTextChanged(s: CharSequence?, a: Int, b: Int, c: Int) {}
        })
        render("")
        act.overlay.page(root) { done() }
    }
}

// ======================================================================
// Ring: Apps kreisen um die Mitte, mit dem Finger drehen
// ======================================================================

@SuppressLint("ViewConstructor")
class RingView(private val act: HomeActivity) : View(act) {
    private val icons = IconStore(this, act.apps)
    private var apps: List<AppEntry> = emptyList()
    private var rot = 0f
    private var theme = NordTheme.current(act)
    private val p = Paint(Paint.ANTI_ALIAS_FLAG)
    private var lastAngle = 0f
    private var dragging = false
    private var downX = 0f; private var downY = 0f
    private var vel = 0f
    private val main = Handler(Looper.getMainLooper())
    private val slop = ViewConfiguration.get(act).scaledTouchSlop
    private var longPress: Runnable? = null

    fun set(list: List<AppEntry>, t: NordTheme) { apps = list; theme = t; icons.clear(); Notifs.listen(this) { invalidate() }; invalidate() }

    /** Symbole immer so groß wie auf der Startseite (54 dp) – egal wie viele Apps im Kreis sind */
    private fun iconSize() = dp(54f)
    private fun gap() = if (Prefs(context).showLabels) 1.55f else 1.25f
    private fun fits(rad: Float) = max(3, (2 * PI * rad / (iconSize() * gap())).toInt())
    /** ein Ring, so weit außen, dass Symbol und Name ganz zu sehen sind */
    private fun radius(rr: Float) = rr - iconSize() / 2f - dp(if (Prefs(context).showLabels) 22f else 6f)

    /** Passen nicht alle Apps in den Ring, gibt es Seiten: der Ring ist immer voll, Weiterdrehen blättert zur nächsten Seite */
    private class Slot(val app: AppEntry, val deg: Float, val alpha: Float)
    private var page = 0
    private var prevPage = -1
    private var dir = 1
    private var fade = 1f
    private var turned = 0f
    private var anim: android.animation.ValueAnimator? = null
    private fun cap() = fits(radius(geo()[2]))
    private fun pages() = if (apps.isEmpty()) 1 else (apps.size + cap() - 1) / cap()
    private fun pageSlots(pg: Int, alpha: Float, spin: Float): List<Slot> {
        val c = cap()
        val list = apps.drop(pg * c).take(c)
        return list.mapIndexed { i, a -> Slot(a, rot + spin + i * 360f / list.size, alpha) }
    }
    private fun slots(): List<Slot> {
        if (apps.isEmpty()) return emptyList()
        val n = pages(); page = Math.floorMod(page, n)
        if (n == 1) return pageSlots(0, 1f, 0f)
        if (fade < 1f && prevPage in 0 until n)
            return pageSlots(prevPage, 1f - fade, dir * fade * 60f) + pageSlots(page, fade, -dir * (1f - fade) * 60f)
        return pageSlots(page, 1f, 0f)
    }
    private fun turnPage(d: Int) {
        val n = pages(); if (n < 2) return
        prevPage = page; dir = d; page = Math.floorMod(page + d, n)
        anim?.cancel()
        anim = android.animation.ValueAnimator.ofFloat(0f, 1f).apply {
            duration = 380; interpolator = android.view.animation.DecelerateInterpolator()
            addUpdateListener { fade = it.animatedValue as Float; invalidate() }
            start()
        }
    }
    fun turnPageForTest(d: Int) { turnPage(d); anim?.end() }

    private fun geo(): FloatArray {
        val cx = width / 2f; val cy = height / 2f
        val r = min(width, height) / 2f
        return floatArrayOf(cx, cy, r)
    }

    override fun onDraw(c: Canvas) {
        val (cx, cy, rr) = geo().let { Triple(it[0], it[1], it[2]) }
        val rIn = radius(rr)
        if (abs(rot) > 3600f) rot %= 360f
        // Ringe
        p.style = Paint.Style.STROKE
        for ((rad, a) in listOf(rIn to 0x90, min(rr * 0.25f, rIn - iconSize() * 0.6f).coerceAtLeast(dp(20f)) to 0xA0, rr * 0.97f to 0x30)) {
            p.strokeWidth = dp(1.5f); p.color = Nord.alpha(theme.accent, a)
            p.setShadowLayer(dp(10f), 0f, 0f, Nord.alpha(theme.accent, 0xA0))
            c.drawCircle(cx, cy, rad, p)
        }
        p.clearShadowLayer()
        // Skala
        p.strokeWidth = dp(1f)
        for (i in 0 until 72) {
            val a = (i * 5f + rot * 0.3f) * PI / 180
            val l = if (i % 6 == 0) dp(10f) else dp(5f)
            p.color = Nord.alpha(theme.accent2, if (i % 6 == 0) 0xB0 else 0x50)
            c.drawLine(cx + ((rr * 0.97f) * cos(a)).toFloat(), cy + ((rr * 0.97f) * sin(a)).toFloat(), cx + ((rr * 0.97f - l) * cos(a)).toFloat(), cy + ((rr * 0.97f - l) * sin(a)).toFloat(), p)
        }
        // Mitte
        p.style = Paint.Style.FILL
        p.shader = android.graphics.RadialGradient(cx, cy, rr * 0.25f, Nord.alpha(theme.accent, 0x90), Nord.alpha(theme.skyBottom, 0x40), android.graphics.Shader.TileMode.CLAMP)
        val core = min(rr * 0.22f, rIn - iconSize() * 0.75f).coerceAtLeast(dp(18f))
        c.drawCircle(cx, cy, core, p); p.shader = null
        p.color = 0xFFFFFFFF.toInt()
        val np = pages()
        drawGlyph(c, "stern", cx, if (np > 1) cy - core * 0.12f else cy, core * 0.4f, p)
        // Seitenpunkte: zeigen, dass weitere Apps da sind
        if (np > 1) {
            val y = cy + core * 0.55f
            if (np <= 5) {
                val sp = dp(9f)
                for (i in 0 until np) {
                    p.color = if (i == page) 0xFFFFFFFF.toInt() else 0x66FFFFFF
                    c.drawCircle(cx + (i - (np - 1) / 2f) * sp, y, dp(if (i == page) 3f else 2.4f), p)
                }
            } else {
                p.textSize = dp(10f); p.textAlign = Paint.Align.CENTER
                c.drawText("${page + 1} / $np", cx, y + dp(3.5f), p)
            }
        }
        // Symbole
        val s = iconSize().toInt()
        val names = Prefs(context).showLabels
        p.style = Paint.Style.FILL
        val ip = Paint(Paint.FILTER_BITMAP_FLAG)
        for (sl in slots()) {
                val a = sl.app
                if (sl.alpha <= 0.02f) continue
                val ang = (sl.deg - 90f) * PI / 180
                val x = cx + (rIn * cos(ang)).toFloat(); val y = cy + (rIn * sin(ang)).toFloat()
                val b = icons.get(a, s, theme)
                ip.alpha = (255 * sl.alpha).toInt()
                c.saveLayerAlpha(x - s, y - s, x + s, y + s * 1.2f + dp(16f), ip.alpha)
                if (b != null) c.drawBitmap(b, x - s / 2f, y - s / 2f, null)
                else { p.color = 0x30FFFFFF; c.drawCircle(x, y, s / 2.2f, p) }
                if (a.info != null) Notifs.drawDot(c, x + s * 0.36f, y - s * 0.36f, s * 0.13f, Notifs.count(a.pkg), theme.accent)
                if (names) label(c, a.label, x, y + s / 2f + dp(12f), s * 1.5f, dp(11.5f))
                c.restore()
        }
        if (!dragging && abs(vel) > 0.05f) { rot += vel; vel *= 0.94f; postInvalidateOnAnimation() }
        else if (!dragging && Prefs(context).animations && isShown) {
            // ganz langsam von selbst kreisen
            rot += 0.06f; postInvalidateDelayed(33)
        }
    }

    private fun hit(x: Float, y: Float): AppEntry? {
        val g = geo(); val rad = radius(g[2]); val s = iconSize()
        return slots().filter { it.alpha > 0.5f }.minByOrNull {
            val ang = (it.deg - 90f) * PI / 180
            hypot(x - (g[0] + rad * cos(ang)).toFloat(), y - (g[1] + rad * sin(ang)).toFloat())
        }?.takeIf {
            val ang = (it.deg - 90f) * PI / 180
            hypot(x - (g[0] + rad * cos(ang)).toFloat(), y - (g[1] + rad * sin(ang)).toFloat()) < s * 0.65f
        }?.app
    }

    @SuppressLint("ClickableViewAccessibility")
    override fun onTouchEvent(e: MotionEvent): Boolean {
        val g = geo()
        val ang = (atan2(e.y - g[1], e.x - g[0]) * 180 / PI).toFloat()
        when (e.actionMasked) {
            MotionEvent.ACTION_DOWN -> {
                if (hypot(e.x - g[0], e.y - g[1]) > g[2] * 1.02f) return false
                downX = e.x; downY = e.y; lastAngle = ang; dragging = false; vel = 0f; turned = 0f
                hit(e.x, e.y)?.let { a -> longPress = Runnable { if (!dragging) { haptic(); act.appMenu(a) } }.also { main.postDelayed(it, 450) } }
                return true
            }
            MotionEvent.ACTION_MOVE -> {
                if (!dragging && hypot(e.x - downX, e.y - downY) > slop) { dragging = true; parent?.requestDisallowInterceptTouchEvent(true); longPress?.let { main.removeCallbacks(it) } }
                if (dragging) {
                    var d = ang - lastAngle; if (d > 180) d -= 360; if (d < -180) d += 360
                    rot += d; turned += d
                    vel = d; lastAngle = ang; invalidate()
                }
            }
            MotionEvent.ACTION_UP -> {
                longPress?.let { main.removeCallbacks(it) }
                if (!dragging) {
                    if (hypot(e.x - g[0], e.y - g[1]) < g[2] * 0.22f) { haptic(); act.openUniverse() }
                    else hit(e.x, e.y)?.let { haptic(); act.launch(it, null) }
                } else if (pages() > 1 && (abs(turned) > 35f || abs(vel) > 5f)) {
                    // weitergedreht: nächste Seite (im Uhrzeigersinn vor, dagegen zurück)
                    haptic(); turnPage(if ((if (abs(turned) > 35f) turned else vel) > 0) 1 else -1); vel *= 0.3f
                }
                dragging = false; invalidate()
            }
            MotionEvent.ACTION_CANCEL -> { longPress?.let { main.removeCallbacks(it) }; dragging = false }
        }
        return true
    }
}

// ======================================================================
// Blasen: Waben aus allen Apps, in der Mitte groß, zum Rand hin klein
// ======================================================================

@SuppressLint("ViewConstructor")
class BubbleView(private val act: HomeActivity) : View(act) {
    private val icons = IconStore(this, act.apps)
    private var apps: List<AppEntry> = emptyList()
    private var theme = NordTheme.current(act)
    private var ox = 0f; private var oy = 0f
    private val scroller = OverScroller(act)
    private val p = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
    private val pos = ArrayList<FloatArray>()
    private val gd = GestureDetector(act, object : GestureDetector.SimpleOnGestureListener() {
        override fun onDown(e: MotionEvent): Boolean { scroller.forceFinished(true); return true }
        override fun onScroll(e1: MotionEvent?, e2: MotionEvent, dx: Float, dy: Float): Boolean {
            parent?.requestDisallowInterceptTouchEvent(true); ox -= dx; oy -= dy; clamp(); invalidate(); return true
        }
        override fun onFling(e1: MotionEvent?, e2: MotionEvent, vx: Float, vy: Float): Boolean {
            val b = bounds(); scroller.fling(ox.toInt(), oy.toInt(), vx.toInt(), vy.toInt(), b[0].toInt(), b[1].toInt(), b[2].toInt(), b[3].toInt()); postInvalidateOnAnimation(); return true
        }
        override fun onSingleTapUp(e: MotionEvent): Boolean { hit(e.x, e.y)?.let { haptic(); act.launch(it, null) }; return true }
        override fun onLongPress(e: MotionEvent) { hit(e.x, e.y)?.let { haptic(); act.appMenu(it) } }
    })

    fun set(list: List<AppEntry>, t: NordTheme) {
        apps = list; theme = t; icons.clear(); Notifs.listen(this) { invalidate() }
        // Wabenmuster in einer Spirale um die Mitte: die ersten Apps (Schnellwahl) liegen innen
        pos.clear()
        val step = dp(if (Prefs(context).showLabels) 92f else 74f)
        pos.add(floatArrayOf(0f, 0f))
        var ring = 1
        while (pos.size < list.size) {
            // sechseckiger Ring
            val dirs = listOf(0.0, 60.0, 120.0, 180.0, 240.0, 300.0).map { it * PI / 180 }
            var x = (ring * step * cos(dirs[4])).toFloat(); var y = (ring * step * sin(dirs[4])).toFloat()
            for (d in 0 until 6) {
                for (k in 0 until ring) {
                    if (pos.size < list.size) pos.add(floatArrayOf(x, y))
                    x += (step * cos(dirs[d])).toFloat(); y += (step * sin(dirs[d])).toFloat()
                }
            }
            ring++
        }
        ox = 0f; oy = 0f; invalidate()
    }

    private fun bounds(): FloatArray {
        val m = pos.maxOfOrNull { max(abs(it[0]), abs(it[1])) } ?: 0f
        return floatArrayOf(-m, m, -m, m)
    }
    private fun clamp() { val b = bounds(); ox = ox.coerceIn(b[0], b[1]); oy = oy.coerceIn(b[2], b[3]) }

    /** Fischaugen-Verzerrung: nah an der Mitte groß, außen klein und näher zusammen */
    private fun place(i: Int, out: FloatArray): Boolean {
        val cx = width / 2f; val cy = height / 2f
        val x = pos[i][0] + ox; val y = pos[i][1] + oy
        val rx = width / 2f; val ry = height / 2f
        val d = sqrt((x / rx) * (x / rx) + (y / ry) * (y / ry))
        if (d > 1.35f) return false
        val k = 1f / (1f + 0.55f * d * d)
        out[0] = cx + x * (0.75f + 0.25f * k); out[1] = cy + y * (0.75f + 0.25f * k)
        out[2] = (dp(66f) * (0.38f + 0.62f * (1f - min(1f, d)).let { it * it * (3 - 2 * it) } ) * 1.15f)
        return true
    }

    override fun onDraw(c: Canvas) {
        if (scroller.computeScrollOffset()) { ox = scroller.currX.toFloat(); oy = scroller.currY.toFloat(); postInvalidateOnAnimation() }
        val tmp = FloatArray(3)
        val big = dpi(72)
        for (i in apps.indices) {
            if (!place(i, tmp)) continue
            val s = tmp[2]
            val b = icons.get(apps[i], big, theme)
            p.color = 0xFFFFFFFF.toInt()   // volle Deckkraft, sonst wirken die Symbole blass
            if (b != null) c.drawBitmap(b, null, RectF(tmp[0] - s / 2, tmp[1] - s / 2, tmp[0] + s / 2, tmp[1] + s / 2), p)
            else { p.color = 0x30FFFFFF; c.drawCircle(tmp[0], tmp[1], s / 2.3f, p) }
            if (apps[i].info != null && s > dp(30f)) Notifs.drawDot(c, tmp[0] + s * 0.36f, tmp[1] - s * 0.36f, s * 0.13f, Notifs.count(apps[i].pkg), theme.accent)
        }
        // Namen unter den Blasen, die groß genug sind
        if (Prefs(context).showLabels) for (i in apps.indices) {
            if (!place(i, tmp)) continue
            val s = tmp[2]
            if (s < dp(40f)) continue
            label(c, apps[i].label, tmp[0], tmp[1] + s / 2 + dp(11f), s * 1.35f, (s * 0.17f).coerceIn(dp(9.5f), dp(12.5f)))
        }
    }

    private fun hit(x: Float, y: Float): AppEntry? {
        val tmp = FloatArray(3)
        for (i in apps.indices.reversed()) if (place(i, tmp) && hypot(x - tmp[0], y - tmp[1]) < tmp[2] / 2) return apps[i]
        return null
    }

    @SuppressLint("ClickableViewAccessibility")
    override fun onTouchEvent(e: MotionEvent) = gd.onTouchEvent(e) || super.onTouchEvent(e)
}

// ======================================================================
// Bogen: alle Apps als Liste, die einem Bogen folgt; Buchstaben am Rand
// ======================================================================

@SuppressLint("ViewConstructor")
class ArcListView(private val act: HomeActivity) : View(act) {
    private val icons = IconStore(this, act.apps)
    private var rows: List<Any> = emptyList() // Char (Abschnitt) oder AppEntry
    private var letters: List<Char> = emptyList()
    private val letterAt = HashMap<Char, Int>()
    private var theme = NordTheme.current(act)
    private var sy = 0f
    private val scroller = OverScroller(act)
    private val p = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
    private val rowH get() = dp(58f)
    private var activeLetter: Char? = null
    private var onIndex = false
    private val gd = GestureDetector(act, object : GestureDetector.SimpleOnGestureListener() {
        override fun onDown(e: MotionEvent): Boolean { scroller.forceFinished(true); return true }
        override fun onScroll(e1: MotionEvent?, e2: MotionEvent, dx: Float, dy: Float): Boolean {
            parent?.requestDisallowInterceptTouchEvent(true); sy = (sy + dy).coerceIn(0f, maxScroll()); invalidate(); return true
        }
        override fun onFling(e1: MotionEvent?, e2: MotionEvent, vx: Float, vy: Float): Boolean {
            scroller.fling(0, sy.toInt(), 0, -vy.toInt(), 0, 0, 0, maxScroll().toInt()); postInvalidateOnAnimation(); return true
        }
        override fun onSingleTapUp(e: MotionEvent): Boolean { hit(e.y)?.let { haptic(); act.launch(it, null) }; return true }
        override fun onLongPress(e: MotionEvent) { hit(e.y)?.let { haptic(); act.appMenu(it) } }
    })

    fun set(favs: List<AppEntry>, all: List<AppEntry>, t: NordTheme) {
        Notifs.listen(this) { invalidate() }
        theme = t; icons.clear()
        val r = ArrayList<Any>(); letterAt.clear()
        if (favs.isNotEmpty()) { r.add('★'); letterAt['★'] = 0; r.addAll(favs) }
        all.sortedBy { it.label.lowercase() }.groupBy { it.label.firstOrNull()?.uppercaseChar()?.let { c -> if (c.isLetter()) c else '#' } ?: '#' }
            .toSortedMap().forEach { (ch, l) -> letterAt[ch] = r.size; r.add(ch); r.addAll(l) }
        rows = r; letters = letterAt.keys.sortedWith(compareBy({ it != '★' }, { it != '#' }, { it }))
        sy = sy.coerceIn(0f, maxScroll()); invalidate()
    }

    private fun maxScroll() = max(0f, rows.size * rowH - height * 0.5f)
    private val arcR get() = height * 0.9f
    private fun xFor(y: Float): Float {
        // Bogen: in der Mitte am weitesten rechts, oben und unten zurück nach links
        val dy = (y - height / 2f) / (height / 2f)
        return dp(70f) + dp(46f) * (1f - dy * dy)
    }

    override fun onDraw(c: Canvas) {
        if (scroller.computeScrollOffset()) { sy = scroller.currY.toFloat(); postInvalidateOnAnimation() }
        // Bogenlinie
        p.style = Paint.Style.STROKE; p.strokeWidth = dp(2f); p.color = Nord.alpha(theme.accent, 0xB0)
        p.setShadowLayer(dp(8f), 0f, 0f, Nord.alpha(theme.accent, 0xA0))
        val path = Path(); var first = true
        var y = 0f; while (y <= height) { val x = xFor(y) - dp(34f); if (first) { path.moveTo(x, y); first = false } else path.lineTo(x, y); y += dp(8f) }
        c.drawPath(path, p); p.clearShadowLayer(); p.style = Paint.Style.FILL
        // Zeilen
        val icon = dpi(44)
        val start = max(0, (sy / rowH).toInt() - 1)
        for (i in start until rows.size) {
            val ry = i * rowH - sy + rowH / 2f + height * 0.25f
            if (ry > height + rowH) break
            if (ry < -rowH) continue
            val center = 1f - min(1f, abs(ry - height / 2f) / (height / 2f))
            val sc = 0.78f + 0.32f * center
            val x = xFor(ry)
            when (val it = rows[i]) {
                is Char -> {
                    p.color = theme.accent; p.textSize = dp(13f) * sc; p.typeface = Nord.medium; p.textAlign = Paint.Align.LEFT
                    c.drawText(it.toString(), x, ry + dp(5f), p)
                }
                is AppEntry -> {
                    val s = icon * sc
                    val b = icons.get(it, icon, theme)
                    p.color = Nord.alpha(0xFFFFFFFF.toInt(), (190 + 65 * center).toInt())
                    if (b != null) c.drawBitmap(b, null, RectF(x, ry - s / 2, x + s, ry + s / 2), p)
                    if (it.info != null) Notifs.drawDot(c, x + s * 0.86f, ry - s * 0.36f, s * 0.13f, Notifs.count(it.pkg), theme.accent)
                    p.color = Nord.alpha(Nord.TEXT, (150 + 105 * center).toInt()); p.textSize = dp(16f) * sc; p.typeface = if (center > 0.8f) Nord.regular else Nord.light
                    p.textAlign = Paint.Align.LEFT; p.setShadowLayer(dp(4f), 0f, dp(1f), 0xAA000000.toInt())
                    c.drawText(ellipsize(it.label, width - x - s - dp(60f)), x + s + dp(14f), ry + p.textSize / 3f, p); p.clearShadowLayer()
                }
            }
        }
        // Buchstaben-Bogen rechts
        if (letters.isNotEmpty()) {
            val top = height * 0.06f; val bottom = height * 0.94f
            val step = (bottom - top) / letters.size
            letters.forEachIndexed { i, ch ->
                val ly = top + step * (i + 0.5f)
                val dy = (ly - height / 2f) / (height / 2f)
                val lx = width - dp(18f) - dp(10f) * (1f - dy * dy)
                val act0 = ch == activeLetter
                p.color = if (act0) theme.accent else Nord.TEXT_FAINT; p.textAlign = Paint.Align.CENTER
                p.textSize = if (act0) dp(20f) else min(step * 0.8f, dp(12f)); p.typeface = Nord.medium
                c.drawText(ch.toString(), if (act0) lx - dp(26f) else lx, ly + p.textSize / 3f, p)
            }
        }
    }

    private fun ellipsize(s: String, w: Float): String {
        if (p.measureText(s) <= w) return s
        var t = s; while (t.length > 1 && p.measureText("$t…") > w) t = t.dropLast(1); return "$t…"
    }

    private fun hit(y: Float): AppEntry? {
        val i = ((y - height * 0.25f + sy) / rowH).toInt()
        return rows.getOrNull(i) as? AppEntry
    }

    @SuppressLint("ClickableViewAccessibility")
    override fun onTouchEvent(e: MotionEvent): Boolean {
        if (e.actionMasked == MotionEvent.ACTION_DOWN) onIndex = e.x > width - dp(44f) && letters.isNotEmpty()
        if (onIndex) {
            parent?.requestDisallowInterceptTouchEvent(true)
            val top = height * 0.06f; val bottom = height * 0.94f
            val i = ((e.y - top) / ((bottom - top) / letters.size)).toInt().coerceIn(0, letters.size - 1)
            val ch = letters[i]
            if (ch != activeLetter) { activeLetter = ch; haptic(); sy = ((letterAt[ch] ?: 0) * rowH).coerceIn(0f, maxScroll()) }
            if (e.actionMasked == MotionEvent.ACTION_UP || e.actionMasked == MotionEvent.ACTION_CANCEL) { activeLetter = null; onIndex = false }
            invalidate(); return true
        }
        return gd.onTouchEvent(e) || super.onTouchEvent(e)
    }
}

/** App-Name unter einem Symbol: hell, mit Schatten, gekürzt auf die Breite */
private val labelPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { textAlign = Paint.Align.CENTER; typeface = Nord.regular; color = Nord.TEXT }
internal fun View.label(c: Canvas, text: String, x: Float, y: Float, maxW: Float, size: Float) {
    val p = labelPaint
    p.textSize = size
    p.setShadowLayer(dp(3f), 0f, dp(1f), 0xCC000000.toInt())
    var t = text
    if (p.measureText(t) > maxW) { while (t.length > 1 && p.measureText("$t…") > maxW) t = t.dropLast(1); t = "$t…" }
    c.drawText(t, x, y, p)
}
