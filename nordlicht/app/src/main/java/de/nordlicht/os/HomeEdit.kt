package de.nordlicht.os

import android.annotation.SuppressLint
import android.appwidget.AppWidgetHost
import android.appwidget.AppWidgetHostView
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProviderInfo
import android.content.Context
import android.graphics.Canvas
import android.graphics.DashPathEffect
import android.graphics.Outline
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.drawable.Drawable
import android.os.Handler
import android.os.Looper
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.ViewConfiguration
import android.view.ViewGroup
import android.view.ViewOutlineProvider
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ScrollView
import kotlin.concurrent.thread
import kotlin.math.abs

object AppWidgetManagerCompat {
    fun info(ctx: Context, id: Int): AppWidgetProviderInfo? = AppWidgetManager.getInstance(ctx).getAppWidgetInfo(id)
}

/** Die Bausteine des Startbildschirms */
object HomeBlocks {
    val DEFAULT = listOf("uhr", "datum", "gruss", "infos", "termine", "apps", "suche")
    val NAMES = mapOf(
        "uhr" to "Uhr", "datum" to "Datum", "gruss" to "Begrüßung", "infos" to "Wetter & Schicht",
        "termine" to "Nächste Termine", "apps" to "Apps", "suche" to "Suche",
    )
    fun name(ctx: Context, id: String): String {
        if (id.startsWith("w")) {
            val wid = id.drop(1).toIntOrNull() ?: return "Widget"
            return try { AppWidgetManager.getInstance(ctx).getAppWidgetInfo(wid)?.loadLabel(ctx.packageManager) ?: "Widget" } catch (_: Exception) { "Widget" }
        }
        return NAMES[id] ?: id
    }
}

/**
 * Rahmen um jeden Baustein. Im Bearbeiten-Modus: gestrichelter Rand,
 * Name oben links, ✕ oben rechts; ziehen verschiebt, antippen öffnet das Menü.
 */
@SuppressLint("ViewConstructor")
class BlockFrame(ctx: Context, val id: String, private val home: HomeView) : FrameLayout(ctx) {
    var editing = false
        set(v) { field = v; minimumHeight = if (v) dpi(46) else 0; setWillNotDraw(false); invalidate() }
    private val dash = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; strokeWidth = Nord.dp(ctx, 1.5f); color = 0x99FFFFFF.toInt(); pathEffect = DashPathEffect(floatArrayOf(Nord.dp(ctx, 7f), Nord.dp(ctx, 5f)), 0f) }
    private val fill = Paint(Paint.ANTI_ALIAS_FLAG)
    private val label = Paint(Paint.ANTI_ALIAS_FLAG).apply { textSize = Nord.dp(ctx, 11.5f); typeface = Nord.medium; color = 0xFFFFFFFF.toInt() }
    private val removable get() = id != "apps"
    private var x0 = 0f; private var y0 = 0f; var dragging = false; private var downTime = 0L

    init { clipChildren = false }

    override fun dispatchDraw(c: Canvas) {
        super.dispatchDraw(c)
        if (!editing) return
        val t = NordTheme.current(context)
        val r = RectF(dp(2f), dp(2f), width - dp(2f), height - dp(2f))
        fill.style = Paint.Style.FILL; fill.color = if (dragging) Nord.alpha(t.accent, 0x40) else 0x1AFFFFFF
        c.drawRoundRect(r, dp(18f), dp(18f), fill)
        dash.color = if (dragging) t.accent else 0x99FFFFFF.toInt()
        c.drawRoundRect(r, dp(18f), dp(18f), dash)
        // Name
        val name = HomeBlocks.name(context, id)
        val tw = label.measureText(name)
        fill.color = Nord.alpha(t.accent, 0xE6)
        val lr = RectF(dp(10f), -dp(9f), dp(10f) + tw + dp(18f), dp(13f))
        c.drawRoundRect(lr, dp(11f), dp(11f), fill)
        c.drawText(name, lr.left + dp(9f), dp(6.5f), label)
        // Verschiebe-Griff
        fill.color = 0xCCFFFFFF.toInt()
        c.drawRoundRect(RectF(width / 2f - dp(14f), height - dp(9f), width / 2f + dp(14f), height - dp(5.5f)), dp(2f), dp(2f), fill)
        // ✕
        if (removable) {
            val cx = width - dp(14f); val cy = dp(2f)
            fill.color = 0xFFE5484D.toInt(); c.drawCircle(cx, cy, dp(12f), fill)
            fill.color = 0xFFFFFFFF.toInt(); fill.strokeWidth = dp(2f); fill.style = Paint.Style.STROKE
            c.drawLine(cx - dp(4.5f), cy - dp(4.5f), cx + dp(4.5f), cy + dp(4.5f), fill)
            c.drawLine(cx + dp(4.5f), cy - dp(4.5f), cx - dp(4.5f), cy + dp(4.5f), fill)
            fill.style = Paint.Style.FILL
        }
    }

    override fun onInterceptTouchEvent(e: MotionEvent) = editing || super.onInterceptTouchEvent(e)

    @SuppressLint("ClickableViewAccessibility")
    override fun onTouchEvent(e: MotionEvent): Boolean {
        if (!editing) return super.onTouchEvent(e)
        when (e.actionMasked) {
            MotionEvent.ACTION_DOWN -> {
                x0 = e.rawX; y0 = e.rawY; dragging = false; downTime = e.eventTime
                parent.requestDisallowInterceptTouchEvent(true)
            }
            MotionEvent.ACTION_MOVE -> {
                if (!dragging && abs(e.rawY - y0) > ViewConfiguration.get(context).scaledTouchSlop) {
                    dragging = true; haptic(); home.dragStart(this, e.rawY); invalidate()
                }
                if (dragging) home.dragMove(this, e.rawY)
            }
            MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
                // beim Ziehen beendet der Startbildschirm selbst (Abbruch kommt nur vom Umhängen)
                if (dragging) Unit
                else if (e.actionMasked == MotionEvent.ACTION_UP) {
                    if (removable && e.x > width - dp(40f) && e.y < dp(30f)) { haptic(); home.removeBlock(id) }
                    else { haptic(); home.blockMenu(id) }
                }
            }
        }
        return true
    }
}

/** Android-Widget mit langem Tippen für das Nordlicht-Menü */
class NordWidgetView(ctx: Context) : AppWidgetHostView(ctx) {
    var onLong: (() -> Unit)? = null
    private val h = Handler(Looper.getMainLooper())
    private var x0 = 0f; private var y0 = 0f
    private var fired = false
    private val long = Runnable { fired = true; haptic(); onLong?.invoke(); cancelChildren() }

    init {
        outlineProvider = object : ViewOutlineProvider() {
            override fun getOutline(v: View, o: Outline) { o.setRoundRect(0, 0, v.width, v.height, Nord.dp(ctx, 22f)) }
        }
        clipToOutline = true
    }

    private fun cancelChildren() {
        val now = android.os.SystemClock.uptimeMillis()
        val c = MotionEvent.obtain(now, now, MotionEvent.ACTION_CANCEL, 0f, 0f, 0)
        super.dispatchTouchEvent(c); c.recycle()
    }

    override fun onInterceptTouchEvent(e: MotionEvent): Boolean {
        when (e.actionMasked) {
            MotionEvent.ACTION_DOWN -> { fired = false; x0 = e.x; y0 = e.y; h.postDelayed(long, ViewConfiguration.getLongPressTimeout().toLong()) }
            MotionEvent.ACTION_MOVE -> if (abs(e.x - x0) > dp(10f) || abs(e.y - y0) > dp(10f)) h.removeCallbacks(long)
            MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> h.removeCallbacks(long)
        }
        return fired
    }

    override fun onTouchEvent(e: MotionEvent): Boolean {
        if (e.actionMasked == MotionEvent.ACTION_UP || e.actionMasked == MotionEvent.ACTION_CANCEL) h.removeCallbacks(long)
        if (fired) return true
        return super.onTouchEvent(e)
    }
}

class NordWidgetHost(ctx: Context) : AppWidgetHost(ctx, 1717) {
    override fun onCreateView(ctx: Context, id: Int, info: AppWidgetProviderInfo?): AppWidgetHostView = NordWidgetView(ctx)
}

/** Widgets aller Apps zum Auswählen – nach App gruppiert, mit Vorschau */
class WidgetPicker(private val act: HomeActivity) {
    private val ctx: Context = act

    fun show() {
        val awm = AppWidgetManager.getInstance(ctx)
        val all = try {
            act.getSystemService(android.os.UserManager::class.java).userProfiles.flatMap { awm.getInstalledProvidersForProfile(it) }
        } catch (_: Exception) { awm.installedProviders }
        val pm = ctx.packageManager
        val groups = all.groupBy { it.provider.packageName }
            .map { (pkg, l) -> Triple(pkg, try { pm.getApplicationLabel(pm.getApplicationInfo(pkg, 0)).toString() } catch (_: Exception) { pkg }, l) }
            .sortedBy { it.second.lowercase() }

        val root = ctx.vbox().apply { setPadding(Nord.dpi(ctx, 16), act.insetTop + Nord.dpi(ctx, 16), Nord.dpi(ctx, 16), 0) }
        val head = ctx.hbox()
        head.addView(ctx.text("Widget hinzufügen", 26f, Nord.TEXT, Nord.light), lp(0, WRAP, 1f))
        head.addView(ctx.glassButton("Schließen") { act.overlay.back() }, lp(WRAP, WRAP))
        root.addView(head, lp())
        val search = EditText(ctx).apply {
            hint = "Widget suchen"; setHintTextColor(Nord.TEXT_FAINT); setTextColor(Nord.TEXT); textSize = 16f
            background = Nord.glass(ctx, 100f, 1); setPadding(Nord.dpi(ctx, 18), Nord.dpi(ctx, 12), Nord.dpi(ctx, 18), Nord.dpi(ctx, 12)); isSingleLine = true
        }
        root.addView(search, lp().apply { topMargin = Nord.dpi(ctx, 14) })
        val list = ctx.vbox()
        val sv = ScrollView(ctx).apply { isVerticalScrollBarEnabled = false; clipToPadding = false; setPadding(0, 0, 0, act.insetBottom + Nord.dpi(ctx, 30)); addView(list) }
        root.addView(sv, lp(MATCH, 0, 1f).apply { topMargin = Nord.dpi(ctx, 10) })

        fun render(q: String) {
            list.removeAllViews()
            if (groups.isEmpty()) list.addView(ctx.text("Keine Widgets gefunden.", 15f, Nord.TEXT_DIM), lp().apply { topMargin = Nord.dpi(ctx, 20) })
            for ((pkg, appName, infos) in groups) {
                val shown = infos.filter { q.isBlank() || appName.contains(q, true) || it.loadLabel(pm).contains(q, true) }
                if (shown.isEmpty()) continue
                val h = ctx.hbox()
                val ic = ImageView(ctx)
                try { ic.setImageDrawable(pm.getApplicationIcon(pkg)) } catch (_: Exception) {}
                h.addView(ic, lp(Nord.dpi(ctx, 26), Nord.dpi(ctx, 26)))
                h.addView(ctx.text(appName, 15f, Nord.TEXT, Nord.medium), lp(0, WRAP, 1f).apply { marginStart = Nord.dpi(ctx, 10) })
                list.addView(h, lp().apply { topMargin = Nord.dpi(ctx, 20); bottomMargin = Nord.dpi(ctx, 8) })
                for (info in shown) list.addView(card(info), lp().apply { bottomMargin = Nord.dpi(ctx, 10) })
            }
        }
        search.addTextChangedListener(object : android.text.TextWatcher {
            override fun beforeTextChanged(s: CharSequence?, a: Int, b: Int, c: Int) {}
            override fun onTextChanged(s: CharSequence?, a: Int, b: Int, c: Int) {}
            override fun afterTextChanged(s: android.text.Editable?) { render(s.toString()) }
        })
        render("")
        act.overlay.page(root)
    }

    private fun card(info: AppWidgetProviderInfo): View {
        val pm = ctx.packageManager
        val c = ctx.hbox().apply { background = Nord.glass(ctx, 22f, 1); setPadding(Nord.dpi(ctx, 12), Nord.dpi(ctx, 12), Nord.dpi(ctx, 16), Nord.dpi(ctx, 12)) }
        val prev = ImageView(ctx).apply { scaleType = ImageView.ScaleType.FIT_CENTER }
        c.addView(prev, lp(Nord.dpi(ctx, 110), Nord.dpi(ctx, 80)))
        thread {
            val d: Drawable? = try { info.loadPreviewImage(ctx, 0) ?: info.loadIcon(ctx, 0) } catch (_: Exception) { null }
            prev.post { prev.setImageDrawable(d) }
        }
        val col = ctx.vbox()
        col.addView(ctx.text(info.loadLabel(pm), 15f, Nord.TEXT, Nord.regular).oneLine(), lp())
        val dm = ctx.resources.displayMetrics.density
        val cw = ((info.minWidth / dm + 30) / 74).toInt().coerceIn(1, 5); val ch = ((info.minHeight / dm + 30) / 74).toInt().coerceIn(1, 5)
        col.addView(ctx.text("$cw × $ch", 12f, Nord.TEXT_FAINT), lp().apply { topMargin = Nord.dpi(ctx, 4) })
        c.addView(col, lp(0, WRAP, 1f).apply { marginStart = Nord.dpi(ctx, 14) })
        c.addView(GlyphView(ctx, "plus", NordTheme.current(ctx).accent), lp(Nord.dpi(ctx, 24), Nord.dpi(ctx, 24)))
        c.setOnClickListener { it.haptic(); act.overlay.back(); act.addWidget(info) }
        c.pressable()
        return c
    }
}
