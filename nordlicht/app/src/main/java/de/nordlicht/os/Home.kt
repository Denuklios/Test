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
import android.view.ViewGroup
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

/** Reihe, die zentriert umbricht, wenn nicht alles nebeneinander passt */
class FlowRow(ctx: Context) : android.view.ViewGroup(ctx) {
    private val gap get() = Nord.dpi(context, 8)
    override fun onMeasure(ws: Int, hs: Int) {
        val maxW = MeasureSpec.getSize(ws)
        var x = 0; var y = 0; var rowH = 0
        for (i in 0 until childCount) {
            val c = getChildAt(i); if (c.visibility == GONE) continue
            c.measure(MeasureSpec.makeMeasureSpec(maxW, MeasureSpec.AT_MOST), MeasureSpec.makeMeasureSpec(0, MeasureSpec.UNSPECIFIED))
            if (x > 0 && x + c.measuredWidth > maxW) { x = 0; y += rowH + gap; rowH = 0 }
            x += c.measuredWidth + gap; rowH = maxOf(rowH, c.measuredHeight)
        }
        setMeasuredDimension(maxW, y + rowH)
    }
    override fun onLayout(changed: Boolean, l: Int, t: Int, r: Int, b: Int) {
        val maxW = r - l
        val rows = ArrayList<MutableList<View>>(); var cur = ArrayList<View>(); var x = 0
        for (i in 0 until childCount) {
            val c = getChildAt(i); if (c.visibility == GONE) continue
            if (cur.isNotEmpty() && x + c.measuredWidth > maxW) { rows += cur; cur = ArrayList(); x = 0 }
            cur += c; x += c.measuredWidth + gap
        }
        if (cur.isNotEmpty()) rows += cur
        var y = 0
        for (row in rows) {
            val w = row.sumOf { it.measuredWidth } + gap * (row.size - 1)
            var cx = maxOf(0, (maxW - w) / 2); val h = row.maxOf { it.measuredHeight }
            for (c in row) { c.layout(cx, y + (h - c.measuredHeight) / 2, cx + c.measuredWidth, y + (h + c.measuredHeight) / 2); cx += c.measuredWidth + gap }
            y += h + gap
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
        // Mitteilungspunkt (wie Nova/Pixel)
        if (app.info != null) {
            val d = BadgeDrawable(app.pkg, theme.accent)
            icon.addOnLayoutChangeListener { v, _, _, _, _, _, _, _, _ -> d.setBounds(0, 0, v.width, v.height) }
            icon.overlay.add(d)
            Notifs.listen(this) { icon.invalidate() }
        }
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
    /** Wetter- und Schicht-Kärtchen: brechen in die nächste Zeile um, statt seitlich zu scrollen */
    private val chips = FlowRow(ctx)
    private val agendaBox = ctx.vbox()
    /** Mittelbereich: Termine oben, Schnellfach fest unten – oder Ring/Blasen/Bogen */
    private val middle = FrameLayout(ctx)
    private val panel = QuickPanel(act)
    private var styleView: View? = null
    private val dock = ctx.hbox().apply { gravity = Gravity.CENTER }
    private val searchPill = ctx.hbox()
    val content = ctx.vbox()
    private val df = SimpleDateFormat("EEEE, d. MMMM", Locale.GERMAN)

    private val chipScroll = FrameLayout(ctx)
    /** alle Bausteine untereinander – Reihenfolge frei wählbar */
    private val blocks = ctx.vbox()
    private val frames = LinkedHashMap<String, BlockFrame>()
    private val widgetViews = HashMap<Int, View>()
    private val editBar = ctx.hbox().apply { gravity = Gravity.CENTER }
    private var termineAutoHidden = false
    var editing = false
        private set

    init {
        clipChildren = false
        content.gravity = Gravity.CENTER_HORIZONTAL
        content.clipChildren = false
        content.addView(View(ctx), lp(MATCH, dpi(64)))
        clock.setOnClickListener { act.openClockApp() }
        date.apply { gravity = Gravity.CENTER; setOnClickListener { act.openToday() } }
        greeting.gravity = Gravity.CENTER
        greeting.setPadding(0, dpi(6), 0, dpi(6))
        greeting.setOnClickListener { it.haptic(); act.openJarvis() }
        chipScroll.addView(chips, FrameLayout.LayoutParams(MATCH, WRAP))
        // Apps-Bereich: bekommt den Platz, der übrig ist – die anderen Bausteine bleiben immer ganz sichtbar
        middle.clipChildren = true
        middle.addOnLayoutChangeListener { _, _, top, _, bottom, _, _, _, _ -> fitMiddle(bottom - top) }
        panel.addOnLayoutChangeListener { _, _, _, _, _, _, _, _, _ -> fitMiddle(middle.height) }

        // Suche
        searchPill.background = Nord.glass(ctx, 100f, 1)
        searchPill.setPadding(dpi(18), dpi(12), dpi(18), dpi(12))
        searchPill.addView(GlyphView(ctx, "suche", Nord.TEXT_DIM), lp(dpi(20), dpi(20)))
        searchPill.addView(ctx.text("Nordlicht durchsuchen", 15f, Nord.TEXT_DIM, Nord.light), lp(0, WRAP, 1f).apply { marginStart = dpi(12) })
        searchPill.setOnClickListener { it.haptic(); act.openUniverse(search = true) }
        searchPill.pressable()

        blocks.clipChildren = false
        content.addView(blocks, lp(MATCH, 0, 1f))

        dock.background = Nord.glass(ctx, 34f, 1)
        dock.setPadding(dpi(10), dpi(12), dpi(10), dpi(12))
        content.addView(dock, lp().apply { marginStart = dpi(14); marginEnd = dpi(14); bottomMargin = dpi(28) })

        // Leiste im Bearbeiten-Modus (liegt an der Stelle der App-Leiste)
        editBar.background = Nord.darkGlass(ctx, 34f)
        editBar.setPadding(dpi(10), dpi(10), dpi(10), dpi(10))
        fun eb(t: String, accent: Int? = null, go: () -> Unit) = ctx.glassButton(t, accent) { it.haptic(); go() }.apply {
            maxLines = 1; textSize = 14f; gravity = Gravity.CENTER; setPadding(dpi(6), dpi(14), dpi(6), dpi(14))
        }
        editBar.addView(eb("+ Widget") { WidgetPicker(act).show() }, lp(0, WRAP, 1f).apply { marginEnd = dpi(6) })
        editBar.addView(eb("+ Baustein") { addBuiltinMenu() }, lp(0, WRAP, 1.15f).apply { marginEnd = dpi(6) })
        editBar.addView(eb("Fertig", NordTheme.current(ctx).accent) { setEditing(false) }, lp(0, WRAP, 1f))
        editBar.visibility = View.GONE
        content.addView(editBar, lp().apply { marginStart = dpi(14); marginEnd = dpi(14); bottomMargin = dpi(28) })
        addView(content, flp())
        buildBlocks()
        tick()
    }

    // ---------- Bausteine ----------

    private fun viewFor(id: String): View? = when (id) {
        "uhr" -> clock
        "datum" -> date
        "gruss" -> greeting
        "infos" -> chipScroll
        "termine" -> agendaBox
        "apps" -> middle
        "suche" -> searchPill
        else -> id.drop(1).toIntOrNull()?.let { widgetView(it) }
    }

    private fun widgetView(wid: Int): View? {
        widgetViews[wid]?.let { return it }
        val info = try { AppWidgetManagerCompat.info(ctx, wid) } catch (_: Exception) { null } ?: return null
        val v = try { act.widgetHost.createView(act, wid, info) } catch (_: Exception) { null } ?: return null
        (v as? NordWidgetView)?.onLong = { blockMenu("w$wid") }
        widgetViews[wid] = v
        return v
    }

    /** baut die Bausteine in der gespeicherten Reihenfolge auf */
    fun buildBlocks() {
        val prefs = Prefs(ctx)
        for (f in frames.values) f.removeAllViews()
        blocks.removeAllViews(); frames.clear()
        val order = prefs.homeBlocks
        termineAutoHidden = false
        for ((i, id) in order.withIndex()) {
            val v = viewFor(id) ?: continue
            (v.parent as? android.view.ViewGroup)?.removeView(v)
            val f = BlockFrame(ctx, id, this)
            f.editing = editing
            val wid = id.startsWith("w")
            val h = if (wid) dpi(prefs.widgetHeight(id.drop(1).toInt()).takeIf { it > 0 } ?: 160) else LayoutParams.WRAP_CONTENT
            f.addView(v, FrameLayout.LayoutParams(MATCH, if (id == "apps" || wid) MATCH else LayoutParams.WRAP_CONTENT))
            val side = when (id) { "termine" -> 20; "suche" -> 28; "infos" -> 12; "apps" -> 0; else -> if (wid) 14 else 0 }
            val top = if (i == 0) 0 else when (id) { "datum" -> 2; "gruss" -> 6; "infos" -> 18; else -> 14 }
            val l = if (id == "apps") lp(MATCH, 0, 1f) else lp(MATCH, h)
            l.setMargins(dpi(side), dpi(top), dpi(side), if (i == order.lastIndex) dpi(14) else 0)
            blocks.addView(f, l)
            frames[id] = f
            if (wid) f.post { sizeWidget(v, f) }
        }
        if ("apps" !in frames) { val f = BlockFrame(ctx, "apps", this); f.addView(middle); blocks.addView(f, lp(MATCH, 0, 1f)); frames["apps"] = f }
    }

    private fun sizeWidget(v: View, f: View) {
        val hv = v as? android.appwidget.AppWidgetHostView ?: return
        val d = resources.displayMetrics.density
        val w = (f.width / d).toInt(); val h = (f.height / d).toInt()
        if (w > 0 && h > 0) try { @Suppress("DEPRECATION") hv.updateAppWidgetSize(null, w, h, w, h) } catch (_: Exception) {}
    }

    fun setEditing(on: Boolean) {
        if (editing == on) return
        editing = on
        for (f in frames.values) f.editing = on
        dock.visibility = if (on) View.GONE else View.VISIBLE
        editBar.visibility = if (on) View.VISIBLE else View.GONE
        if (on) {
            for (f in frames.values) f.animate().scaleX(0.96f).scaleY(0.96f).setDuration(200).start()
            act.overlay.toast("Ziehen zum Verschieben · antippen für mehr · ✕ entfernt", 3500)
        } else {
            for (f in frames.values) f.animate().scaleX(1f).scaleY(1f).setDuration(200).start()
            saveOrder()
        }
    }

    private fun saveOrder() { Prefs(ctx).homeBlocks = (0 until blocks.childCount).mapNotNull { (blocks.getChildAt(it) as? BlockFrame)?.id }.toMutableList() }

    // Ziehen zum Verschieben
    private var dragOffset = 0f
    private var dragVisualTop = 0f
    private var dragFrame: BlockFrame? = null
    /** während des Ziehens gehen alle Bewegungen direkt hierher – auch wenn der Rahmen umgehängt wird */
    override fun dispatchTouchEvent(e: android.view.MotionEvent): Boolean {
        val f = dragFrame ?: return super.dispatchTouchEvent(e)
        when (e.actionMasked) {
            android.view.MotionEvent.ACTION_MOVE -> dragMove(f, e.rawY)
            android.view.MotionEvent.ACTION_UP, android.view.MotionEvent.ACTION_CANCEL -> dragEnd(f)
        }
        return true
    }
    fun dragStart(f: BlockFrame, rawY: Float) { dragFrame = f; dragOffset = rawY - f.top; f.translationZ = dp(12f); f.animate().scaleX(1.02f).scaleY(1.02f).setDuration(120).start() }
    fun dragMove(f: BlockFrame, rawY: Float) {
        dragVisualTop = rawY - dragOffset
        f.translationY = dragVisualTop - f.top
        if (f.isLayoutRequested || blocks.isLayoutRequested) return
        val i = blocks.indexOfChild(f)
        val center = dragVisualTop + f.height / 2f
        val prev = blocks.getChildAt(i - 1); val next = blocks.getChildAt(i + 1)
        val target = when {
            next != null && center > next.top + next.height / 2f -> i + 1
            prev != null && center < prev.top + prev.height / 2f -> i - 1
            else -> return
        }
        f.haptic()
        blocks.removeViewAt(i); blocks.addView(f, target)
        f.addOnLayoutChangeListener(object : OnLayoutChangeListener {
            override fun onLayoutChange(v: View, l: Int, t: Int, r: Int, b: Int, ol: Int, ot: Int, or: Int, ob: Int) {
                v.removeOnLayoutChangeListener(this); v.translationY = dragVisualTop - t
            }
        })
        fixMargins()
    }
    fun dragEnd(f: BlockFrame) {
        dragFrame = null; f.dragging = false; f.invalidate()
        f.translationZ = 0f
        f.animate().translationY(0f).scaleX(0.96f).scaleY(0.96f).setDuration(160).start()
        saveOrder()
    }

    /** nach dem Verschieben: Abstände passend zur neuen Reihenfolge */
    private fun fixMargins() {
        for (i in 0 until blocks.childCount) {
            val f = blocks.getChildAt(i) as? BlockFrame ?: continue
            val l = f.layoutParams as LinearLayout.LayoutParams
            l.topMargin = if (i == 0) 0 else dpi(if (f.id == "datum") 2 else if (f.id == "gruss") 6 else 14)
            l.bottomMargin = if (i == blocks.childCount - 1) dpi(14) else 0
        }
    }

    fun removeBlock(id: String) {
        val p = Prefs(ctx)
        if (id.startsWith("w")) {
            val wid = id.drop(1).toInt()
            try { act.widgetHost.deleteAppWidgetId(wid) } catch (_: Exception) {}
            widgetViews.remove(wid); p.setWidgetHeight(wid, 0)
        } else p.homeHidden = (p.homeHidden + id).distinct().toMutableList()
        saveOrder()
        p.homeBlocks = p.homeBlocks.filter { it != id }.toMutableList()
        val f = frames[id]
        if (f != null) f.animate().alpha(0f).scaleX(0.8f).scaleY(0.8f).setDuration(160).withEndAction { buildBlocks() }.start() else buildBlocks()
    }

    /** ausgeblendete Bausteine wieder holen */
    private fun addBuiltinMenu() {
        val p = Prefs(ctx)
        val hid = p.homeHidden
        if (hid.isEmpty()) { act.overlay.toast("Alle Bausteine sind schon da – „+ Widget“ für mehr"); return }
        act.overlay.menu("Baustein hinzufügen", hid.map { id ->
            (HomeBlocks.NAMES[id] ?: id) to {
                p.homeHidden = p.homeHidden.filter { it != id }.toMutableList()
                val o = p.homeBlocks.filter { it != id }.toMutableList(); o.add(0, id); p.homeBlocks = o
                buildBlocks()
            }
        })
    }

    /** neues Widget einsetzen – direkt über den Apps */
    fun placeWidget(wid: Int, heightDp: Int) {
        val p = Prefs(ctx)
        p.setWidgetHeight(wid, heightDp)
        val o = p.homeBlocks.filter { it != "w$wid" }.toMutableList()
        o.add(o.indexOf("apps").coerceAtLeast(0), "w$wid")
        p.homeBlocks = o
        buildBlocks()
        if (!editing) setEditing(true)
    }

    fun blockMenu(id: String) {
        val items = ArrayList<Pair<String, () -> Unit>>()
        if (!editing) items += "Startbildschirm anpassen" to { setEditing(true) }
        if (id.startsWith("w")) {
            val wid = id.drop(1).toInt()
            val cur = Prefs(ctx).widgetHeight(wid).takeIf { it > 0 } ?: 160
            items += "Höhe ändern" to {
                act.overlay.menu("Höhe", listOf(100 to "Flach", 160 to "Mittel", 230 to "Groß", 320 to "Sehr groß", 420 to "Riesig").map { (h, n) ->
                    (if (h == cur) "● $n" else n) to { Prefs(ctx).setWidgetHeight(wid, h); buildBlocks() }
                })
            }
            val info = try { AppWidgetManagerCompat.info(ctx, wid) } catch (_: Exception) { null }
            if (info?.configure != null) items += "Widget einstellen" to { act.configureWidget(wid) }
            items += "Entfernen" to { removeBlock(id) }
        } else {
            if (id == "uhr") items += "Uhrstil" to {
                act.overlay.menu("Uhr", listOf("duenn" to "Hauchdünn", "kraeftig" to "Kräftig", "analog" to "Zeiger").map { (s, n) ->
                    n to { Prefs(ctx).clockStyle = s; act.themeChanged() }
                })
            }
            if (id == "apps") items += "Anordnung der Apps" to {
                act.overlay.menu("Anordnung", HomeStyles.ALL.map { (s, n) ->
                    (if (Prefs(ctx).homeStyle == s) "● $n" else n) to { Prefs(ctx).homeStyle = s; act.themeChanged() }
                })
            }
            if (id != "apps") items += "Ausblenden" to { removeBlock(id) }
        }
        items += "Widget hinzufügen" to { WidgetPicker(act).show() }
        if (editing) items += "Fertig" to { setEditing(false) }
        act.overlay.menu(HomeBlocks.name(ctx, id), items)
    }

    fun applyInsets(top: Int, bottom: Int) {
        (content.getChildAt(0).layoutParams as LinearLayout.LayoutParams).height = top + dpi(36)
        (dock.layoutParams as LinearLayout.LayoutParams).bottomMargin = bottom + dpi(18)
        (editBar.layoutParams as LinearLayout.LayoutParams).bottomMargin = bottom + dpi(18)
        content.requestLayout()
    }

    fun applyTheme(t: NordTheme) {
        clock.theme = t
        clock.style = Prefs(ctx).clockStyle
        rebuildApps()
        refreshInfo()
    }

    internal fun performClickOnGreetingForTest() = greeting.performClick()

    /** jede Minute */
    fun tick() {
        clock.invalidate()
        date.text = df.format(Date())
        val h = Calendar.getInstance().get(Calendar.HOUR_OF_DAY)
        val name = Prefs(ctx).greetingName.trim()
        val g = when (h) { in 5..10 -> "Guten Morgen"; in 11..13 -> "Mahlzeit"; in 14..17 -> "Guten Tag"; in 18..22 -> "Guten Abend"; else -> "Gute Nacht" }
        val txt = if (name.isEmpty()) g else "$g, $name"
        // kleiner leuchtender Punkt: hier wohnt Jarvis
        greeting.text = android.text.SpannableString("◉  $txt").apply {
            setSpan(android.text.style.ForegroundColorSpan(NordTheme.current(ctx).accent), 0, 1, android.text.Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
        }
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
            val cell = AppCell(ctx, a, act.apps, t, 54, showLabels)
            cell.setOnClickListener { it.haptic(); act.launch(a, cell.bounds()) }
            cell.setOnLongClickListener { it.haptic(); act.appMenu(a); true }
            dock.addView(cell, lp(0, WRAP, 1f))
        }
        // Mittelbereich je nach Anordnung
        val style = prefs.homeStyle
        middle.removeAllViews(); styleView = null
        val favs = prefs.favorites.mapNotNull { act.apps.byKey(it) }
        when (style) {
            "ring" -> styleView = RingView(act).apply { set(favs.ifEmpty { act.apps.frequent(8).ifEmpty { act.apps.visible().take(8) } }, t) }
            "blasen" -> styleView = BubbleView(act).apply { set((favs + act.apps.visible().sortedBy { it.label.lowercase() }).distinctBy { it.key }, t) }
            "bogen" -> styleView = ArcListView(act).apply { set(favs, act.apps.visible(), t) }
        }
        if (styleView != null) {
            middle.addView(styleView, FrameLayout.LayoutParams(MATCH, MATCH).apply { setMargins(dpi(8), 0, dpi(8), dpi(8)) })
        } else {
            middle.addView(panel, FrameLayout.LayoutParams(MATCH, WRAP, Gravity.BOTTOM).apply { marginStart = dpi(12); marginEnd = dpi(12); bottomMargin = dpi(12) })
            panel.rebuild()
        }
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
            chip.addView(ctx.text("${Math.round(w.temp)}°  " + Weather.describe(w.code).first, 14f, Nord.TEXT, Nord.regular).oneLine(), lp(WRAP, WRAP).apply { marginStart = dpi(8) })
            chip.setOnClickListener { act.openBuiltin("wetter") }
            chips.addView(chip, ViewGroup.MarginLayoutParams(WRAP, WRAP))
        }
        val items = Agenda.cached()
        Agenda.shiftToday(items)?.let { s ->
            val chip = chip()
            chip.addView(GlyphView(ctx, if (s.shift == "Nacht") "mond" else if (s.shift == "Frei" || s.shift == "Urlaub") "stern" else "sonne", t.accent), lp(dpi(18), dpi(18)))
            val label = if (s.allDay) s.shift!! else s.shift + " " + Agenda.timeLabel(s)
            chip.addView(ctx.text(label, 14f, Nord.TEXT, Nord.regular).oneLine(), lp(WRAP, WRAP).apply { marginStart = dpi(8) })
            chip.setOnClickListener { Agenda.open(ctx, s) }
            chips.addView(chip, ViewGroup.MarginLayoutParams(WRAP, WRAP))
        }
        agendaBox.removeAllViews()
        termineAutoHidden = false
        frames["termine"]?.visibility = View.VISIBLE
        post { fitMiddle(middle.height) }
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

    /** Termine nur zeigen, wenn die Apps darunter noch genug Platz haben */
    private fun fitMiddle(h: Int) {
        if (h <= 0 || editing || termineAutoHidden) return
        val need = if (styleView == null) panel.measuredHeight + dpi(12) else dpi(230)
        val f = frames["termine"] ?: return
        if (h < need && f.visibility == View.VISIBLE && agendaBox.childCount > 0) { termineAutoHidden = true; post { f.visibility = View.GONE } }
    }

    private fun chip() = ctx.hbox().apply {
        background = Nord.glass(ctx, 100f, 0)
        setPadding(dpi(14), dpi(8), dpi(16), dpi(8))
        pressable()
    }
}
