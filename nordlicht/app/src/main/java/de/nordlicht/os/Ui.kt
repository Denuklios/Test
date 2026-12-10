package de.nordlicht.os

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.text.TextUtils
import android.view.Gravity
import android.view.HapticFeedbackConstants
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import kotlin.math.cos
import kotlin.math.min
import kotlin.math.sin

// ---------- kleine Bauhelfer ----------

fun View.dp(v: Float) = Nord.dp(context, v)
fun View.dpi(v: Int) = Nord.dpi(context, v)

fun Context.text(s: CharSequence, sizeSp: Float = 15f, color: Int = Nord.TEXT, face: android.graphics.Typeface = Nord.regular): TextView =
    TextView(this).apply {
        text = s; textSize = sizeSp; setTextColor(color); typeface = face
        includeFontPadding = false
    }

fun TextView.oneLine(): TextView { maxLines = 1; ellipsize = TextUtils.TruncateAt.END; return this }

fun Context.vbox(): LinearLayout = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
fun Context.hbox(): LinearLayout = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL }

fun lp(w: Int = ViewGroup.LayoutParams.MATCH_PARENT, h: Int = ViewGroup.LayoutParams.WRAP_CONTENT, weight: Float = 0f) =
    LinearLayout.LayoutParams(w, h, weight)

fun flp(w: Int = ViewGroup.LayoutParams.MATCH_PARENT, h: Int = ViewGroup.LayoutParams.MATCH_PARENT, g: Int = Gravity.NO_GRAVITY) =
    FrameLayout.LayoutParams(w, h, g)

const val MATCH = ViewGroup.LayoutParams.MATCH_PARENT
const val WRAP = ViewGroup.LayoutParams.WRAP_CONTENT

fun View.haptic() {
    if (Prefs(context).haptics) performHapticFeedback(HapticFeedbackConstants.CONTEXT_CLICK)
}

/** Weiches Eindrücken beim Antippen */
@SuppressLint("ClickableViewAccessibility")
fun View.pressable(): View {
    setOnTouchListener { v, e ->
        when (e.actionMasked) {
            MotionEvent.ACTION_DOWN -> v.animate().scaleX(0.93f).scaleY(0.93f).setDuration(90).start()
            MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> v.animate().scaleX(1f).scaleY(1f).setDuration(160).start()
        }
        false
    }
    return this
}

/** Glasknopf mit Text */
fun Context.glassButton(label: String, accent: Int? = null, onClick: (View) -> Unit): TextView =
    text(label, 15f, if (accent != null) 0xFF05060F.toInt() else Nord.TEXT, Nord.medium).apply {
        gravity = Gravity.CENTER
        val p = Nord.dpi(context, 14)
        setPadding(p * 2, p, p * 2, p)
        background = if (accent != null) Nord.pill(context, accent) else Nord.glass(context, 100f, 2)
        setOnClickListener { haptic(); onClick(it) }
        pressable()
    }

// ---------- Regler ----------

/** Breiter Glasregler mit Leuchtfüllung (Helligkeit, Lautstärke) */
class NordSlider(ctx: Context, val glyph: String, val accent: Int) : View(ctx) {
    var value = 0.5f
        set(v) { field = v.coerceIn(0f, 1f); invalidate() }
    var onChange: ((Float, Boolean) -> Unit)? = null
    private val p = Paint(Paint.ANTI_ALIAS_FLAG)
    private val r = RectF()

    override fun onMeasure(w: Int, h: Int) = setMeasuredDimension(MeasureSpec.getSize(w), dpi(56))

    override fun onDraw(c: Canvas) {
        val rad = height / 2f
        r.set(0f, 0f, width.toFloat(), height.toFloat())
        p.style = Paint.Style.FILL; p.shader = null; p.color = 0x22FFFFFF
        c.drawRoundRect(r, rad, rad, p)
        val fw = height + (width - height) * value
        r.set(0f, 0f, fw, height.toFloat())
        p.shader = android.graphics.LinearGradient(0f, 0f, fw, 0f, Nord.alpha(accent, 0x70), Nord.alpha(accent, 0xE0), android.graphics.Shader.TileMode.CLAMP)
        c.drawRoundRect(r, rad, rad, p)
        p.shader = null
        p.color = 0xFF05060F.toInt(); p.textSize = dp(20f); p.textAlign = Paint.Align.CENTER
        p.color = if (value > 0.08f) 0xFF05060F.toInt() else Nord.TEXT
        drawGlyph(c, glyph, rad, rad, dp(11f), p)
        p.color = Nord.TEXT_DIM; p.textSize = dp(13f); p.textAlign = Paint.Align.RIGHT
        c.drawText("${(value * 100).toInt()} %", width - dp(18f), rad + dp(5f), p)
    }

    @SuppressLint("ClickableViewAccessibility")
    override fun onTouchEvent(e: MotionEvent): Boolean {
        parent?.requestDisallowInterceptTouchEvent(true)
        val v = ((e.x - height / 2f) / (width - height).toFloat())
        when (e.actionMasked) {
            MotionEvent.ACTION_DOWN, MotionEvent.ACTION_MOVE -> { value = v; onChange?.invoke(value, false) }
            MotionEvent.ACTION_UP -> { value = v; onChange?.invoke(value, true); haptic() }
        }
        return true
    }
}

/** Kachel der Zentrale: rund, leuchtet wenn an */
class Tile(ctx: Context, val glyph: String, val label: String, val accent: Int) : LinearLayout(ctx) {
    var on = false
        set(v) { field = v; ring.invalidate(); state.text = if (v) "An" else "Aus" }
    var stateText: String? = null
        set(v) { field = v; if (v != null) state.text = v }
    private val ring = object : View(ctx) {
        val p = Paint(Paint.ANTI_ALIAS_FLAG)
        override fun onDraw(c: Canvas) {
            val r = min(width, height) / 2f
            p.style = Paint.Style.FILL
            p.shader = if (on) android.graphics.RadialGradient(r, r * 0.7f, r * 1.3f, accent, Nord.alpha(accent, 0x60), android.graphics.Shader.TileMode.CLAMP) else null
            p.color = 0x24FFFFFF
            c.drawCircle(width / 2f, height / 2f, r - dp(1f), p)
            p.shader = null
            p.style = Paint.Style.STROKE; p.strokeWidth = dp(1f); p.color = if (on) 0x80FFFFFF.toInt() else 0x30FFFFFF
            c.drawCircle(width / 2f, height / 2f, r - dp(1f), p)
            p.style = Paint.Style.FILL
            p.color = if (on) 0xFF05060F.toInt() else Nord.TEXT
            drawGlyph(c, glyph, width / 2f, height / 2f, r * 0.42f, p)
        }
    }
    private val state = ctx.text("Aus", 11f, Nord.TEXT_FAINT, Nord.regular)

    init {
        orientation = VERTICAL; gravity = Gravity.CENTER_HORIZONTAL
        addView(ring, LayoutParams(dpi(62), dpi(62)))
        addView(ctx.text(label, 12f, Nord.TEXT, Nord.medium).oneLine().apply { gravity = Gravity.CENTER }, lp(MATCH, WRAP).apply { topMargin = dpi(8) })
        addView(state.apply { gravity = Gravity.CENTER }, lp(MATCH, WRAP).apply { topMargin = dpi(2) })
        pressable()
    }
}

/** Fortschrittsring (Akku, Speicher) */
class Ring(ctx: Context, val accent: Int) : View(ctx) {
    var value = 0f
        set(v) { field = v.coerceIn(0f, 1f); invalidate() }
    var center = ""
    var sub = ""
    private val p = Paint(Paint.ANTI_ALIAS_FLAG)
    private val r = RectF()
    override fun onDraw(c: Canvas) {
        val s = min(width, height).toFloat()
        val sw = dp(6f)
        r.set((width - s) / 2 + sw, (height - s) / 2 + sw, (width + s) / 2 - sw, (height + s) / 2 - sw)
        p.style = Paint.Style.STROKE; p.strokeWidth = sw; p.strokeCap = Paint.Cap.ROUND
        p.color = 0x22FFFFFF; c.drawArc(r, 0f, 360f, false, p)
        p.color = accent; c.drawArc(r, -90f, 360f * value, false, p)
        p.style = Paint.Style.FILL; p.textAlign = Paint.Align.CENTER
        p.color = Nord.TEXT; p.textSize = s * 0.22f; p.typeface = Nord.light
        c.drawText(center, width / 2f, height / 2f + s * 0.06f, p)
        p.color = Nord.TEXT_FAINT; p.textSize = s * 0.11f; p.typeface = Nord.regular
        c.drawText(sub, width / 2f, height / 2f + s * 0.24f, p)
    }
}

/**
 * Eigene, gezeichnete Symbole – damit keine Android-Emoji oder -Icons auftauchen.
 * Namen: wlan, bt, licht, ruhe, drehen, ort, flug, ton, vibr, stumm, sonne, mond, zahnrad, suche,
 * glocke, akku, netz, notiz, kalender, stern, plus, pfeil, update, lampe, info, x
 */
fun drawGlyph(c: Canvas, name: String, cx: Float, cy: Float, r: Float, paint: Paint) {
    val p = Paint(paint).apply { isAntiAlias = true; shader = null; strokeCap = Paint.Cap.ROUND; strokeJoin = Paint.Join.ROUND }
    val sw = r * 0.16f
    fun stroke() { p.style = Paint.Style.STROKE; p.strokeWidth = sw }
    fun fill() { p.style = Paint.Style.FILL }
    val path = Path()
    when (name) {
        "wlan" -> {
            stroke()
            for (i in 1..3) { val rr = r * (0.35f * i); c.drawArc(cx - rr, cy + r * 0.55f - rr, cx + rr, cy + r * 0.55f + rr, 225f, 90f, false, p) }
            fill(); c.drawCircle(cx, cy + r * 0.55f, sw * 0.9f, p)
        }
        "bt" -> {
            stroke()
            path.moveTo(cx - r * 0.45f, cy - r * 0.4f); path.lineTo(cx + r * 0.4f, cy + r * 0.38f); path.lineTo(cx, cy + r * 0.8f)
            path.lineTo(cx, cy - r * 0.8f); path.lineTo(cx + r * 0.4f, cy - r * 0.38f); path.lineTo(cx - r * 0.45f, cy + r * 0.4f)
            c.drawPath(path, p)
        }
        "licht", "lampe" -> {
            stroke()
            path.moveTo(cx - r * 0.35f, cy - r * 0.8f); path.lineTo(cx + r * 0.35f, cy - r * 0.8f); path.lineTo(cx + r * 0.35f, cy - r * 0.35f)
            path.lineTo(cx + r * 0.18f, cy - r * 0.05f); path.lineTo(cx + r * 0.18f, cy + r * 0.85f); path.lineTo(cx - r * 0.18f, cy + r * 0.85f)
            path.lineTo(cx - r * 0.18f, cy - r * 0.05f); path.lineTo(cx - r * 0.35f, cy - r * 0.35f); path.close()
            c.drawPath(path, p)
            c.drawLine(cx, cy + r * 0.15f, cx, cy + r * 0.4f, p)
        }
        "ruhe", "mond" -> {
            fill()
            path.addCircle(cx, cy, r * 0.75f, Path.Direction.CW)
            val cut = Path().apply { addCircle(cx + r * 0.38f, cy - r * 0.3f, r * 0.62f, Path.Direction.CW) }
            path.op(cut, Path.Op.DIFFERENCE); c.drawPath(path, p)
        }
        "sonne" -> {
            fill(); c.drawCircle(cx, cy, r * 0.42f, p); stroke()
            for (i in 0 until 8) {
                val a = Math.PI * i / 4
                c.drawLine(cx + (r * 0.62f * cos(a)).toFloat(), cy + (r * 0.62f * sin(a)).toFloat(),
                    cx + (r * 0.9f * cos(a)).toFloat(), cy + (r * 0.9f * sin(a)).toFloat(), p)
            }
        }
        "drehen", "update" -> {
            stroke()
            c.drawArc(cx - r * 0.7f, cy - r * 0.7f, cx + r * 0.7f, cy + r * 0.7f, -60f, 290f, false, p)
            fill()
            val ax = cx + r * 0.35f; val ay = cy - r * 0.6f
            path.moveTo(ax + r * 0.4f, ay - r * 0.05f); path.lineTo(ax - r * 0.05f, ay - r * 0.35f); path.lineTo(ax - r * 0.02f, ay + r * 0.25f); path.close()
            c.drawPath(path, p)
        }
        "ort" -> {
            fill()
            path.addCircle(cx, cy - r * 0.25f, r * 0.55f, Path.Direction.CW)
            path.moveTo(cx - r * 0.48f, cy - r * 0.0f); path.lineTo(cx, cy + r * 0.9f); path.lineTo(cx + r * 0.48f, cy); path.close()
            val hole = Path().apply { addCircle(cx, cy - r * 0.25f, r * 0.2f, Path.Direction.CW) }
            path.op(hole, Path.Op.DIFFERENCE); c.drawPath(path, p)
        }
        "flug" -> {
            fill()
            path.moveTo(cx, cy - r * 0.9f); path.lineTo(cx + r * 0.12f, cy - r * 0.2f); path.lineTo(cx + r * 0.85f, cy + r * 0.2f)
            path.lineTo(cx + r * 0.12f, cy + r * 0.1f); path.lineTo(cx + r * 0.1f, cy + r * 0.6f); path.lineTo(cx + r * 0.35f, cy + r * 0.85f)
            path.lineTo(cx - r * 0.35f, cy + r * 0.85f); path.lineTo(cx - r * 0.1f, cy + r * 0.6f); path.lineTo(cx - r * 0.12f, cy + r * 0.1f)
            path.lineTo(cx - r * 0.85f, cy + r * 0.2f); path.lineTo(cx - r * 0.12f, cy - r * 0.2f); path.close()
            c.drawPath(path, p)
        }
        "ton", "vibr", "stumm" -> {
            fill()
            path.moveTo(cx - r * 0.8f, cy - r * 0.3f); path.lineTo(cx - r * 0.4f, cy - r * 0.3f); path.lineTo(cx + r * 0.05f, cy - r * 0.75f)
            path.lineTo(cx + r * 0.05f, cy + r * 0.75f); path.lineTo(cx - r * 0.4f, cy + r * 0.3f); path.lineTo(cx - r * 0.8f, cy + r * 0.3f); path.close()
            c.drawPath(path, p); stroke()
            when (name) {
                "ton" -> { c.drawArc(cx - r * 0.3f, cy - r * 0.45f, cx + r * 0.6f, cy + r * 0.45f, -50f, 100f, false, p)
                    c.drawArc(cx - r * 0.3f, cy - r * 0.8f, cx + r * 0.95f, cy + r * 0.8f, -50f, 100f, false, p) }
                "vibr" -> { c.drawLine(cx + r * 0.35f, cy - r * 0.5f, cx + r * 0.35f, cy + r * 0.5f, p); c.drawLine(cx + r * 0.7f, cy - r * 0.3f, cx + r * 0.7f, cy + r * 0.3f, p) }
                else -> { c.drawLine(cx + r * 0.3f, cy - r * 0.35f, cx + r * 0.9f, cy + r * 0.35f, p); c.drawLine(cx + r * 0.9f, cy - r * 0.35f, cx + r * 0.3f, cy + r * 0.35f, p) }
            }
        }
        "zahnrad" -> {
            fill()
            for (i in 0 until 8) {
                val a = Math.PI * i / 4
                c.save(); c.rotate(Math.toDegrees(a).toFloat(), cx, cy)
                c.drawRoundRect(cx - r * 0.14f, cy - r * 0.92f, cx + r * 0.14f, cy - r * 0.5f, r * 0.05f, r * 0.05f, p)
                c.restore()
            }
            path.addCircle(cx, cy, r * 0.62f, Path.Direction.CW)
            path.op(Path().apply { addCircle(cx, cy, r * 0.25f, Path.Direction.CW) }, Path.Op.DIFFERENCE)
            c.drawPath(path, p)
        }
        "suche" -> {
            stroke(); c.drawCircle(cx - r * 0.15f, cy - r * 0.15f, r * 0.5f, p)
            c.drawLine(cx + r * 0.22f, cy + r * 0.22f, cx + r * 0.75f, cy + r * 0.75f, p)
        }
        "glocke" -> {
            fill()
            path.moveTo(cx - r * 0.7f, cy + r * 0.45f); path.quadTo(cx - r * 0.5f, cy + r * 0.2f, cx - r * 0.5f, cy - r * 0.1f)
            path.quadTo(cx - r * 0.5f, cy - r * 0.75f, cx, cy - r * 0.75f); path.quadTo(cx + r * 0.5f, cy - r * 0.75f, cx + r * 0.5f, cy - r * 0.1f)
            path.quadTo(cx + r * 0.5f, cy + r * 0.2f, cx + r * 0.7f, cy + r * 0.45f); path.close()
            c.drawPath(path, p); c.drawCircle(cx, cy + r * 0.68f, r * 0.15f, p)
        }
        "netz" -> {
            fill()
            for (i in 0 until 4) {
                val bw = r * 0.3f; val x = cx - r * 0.8f + i * r * 0.42f; val hgt = r * (0.4f + i * 0.4f)
                c.drawRoundRect(x, cy + r * 0.8f - hgt, x + bw, cy + r * 0.8f, r * 0.06f, r * 0.06f, p)
            }
        }
        "notiz" -> {
            stroke(); c.drawRoundRect(cx - r * 0.6f, cy - r * 0.8f, cx + r * 0.6f, cy + r * 0.8f, r * 0.15f, r * 0.15f, p)
            for (i in 0 until 3) c.drawLine(cx - r * 0.3f, cy - r * 0.35f + i * r * 0.35f, cx + r * 0.3f, cy - r * 0.35f + i * r * 0.35f, p)
        }
        "kalender" -> {
            stroke(); c.drawRoundRect(cx - r * 0.75f, cy - r * 0.6f, cx + r * 0.75f, cy + r * 0.8f, r * 0.15f, r * 0.15f, p)
            c.drawLine(cx - r * 0.75f, cy - r * 0.15f, cx + r * 0.75f, cy - r * 0.15f, p)
            c.drawLine(cx - r * 0.35f, cy - r * 0.85f, cx - r * 0.35f, cy - r * 0.45f, p)
            c.drawLine(cx + r * 0.35f, cy - r * 0.85f, cx + r * 0.35f, cy - r * 0.45f, p)
        }
        "stern" -> {
            fill()
            path.moveTo(cx, cy - r); path.lineTo(cx + r * 0.26f, cy - r * 0.26f); path.lineTo(cx + r, cy)
            path.lineTo(cx + r * 0.26f, cy + r * 0.26f); path.lineTo(cx, cy + r); path.lineTo(cx - r * 0.26f, cy + r * 0.26f)
            path.lineTo(cx - r, cy); path.lineTo(cx - r * 0.26f, cy - r * 0.26f); path.close(); c.drawPath(path, p)
        }
        "plus" -> { stroke(); c.drawLine(cx - r * 0.6f, cy, cx + r * 0.6f, cy, p); c.drawLine(cx, cy - r * 0.6f, cx, cy + r * 0.6f, p) }
        "x" -> { stroke(); c.drawLine(cx - r * 0.5f, cy - r * 0.5f, cx + r * 0.5f, cy + r * 0.5f, p); c.drawLine(cx + r * 0.5f, cy - r * 0.5f, cx - r * 0.5f, cy + r * 0.5f, p) }
        "pfeil" -> { stroke(); c.drawLine(cx - r * 0.3f, cy - r * 0.6f, cx + r * 0.3f, cy, p); c.drawLine(cx + r * 0.3f, cy, cx - r * 0.3f, cy + r * 0.6f, p) }
        "info" -> { stroke(); c.drawCircle(cx, cy, r * 0.8f, p); c.drawLine(cx, cy - r * 0.05f, cx, cy + r * 0.45f, p); fill(); c.drawCircle(cx, cy - r * 0.38f, sw * 0.8f, p) }
        "akku" -> {
            stroke(); c.drawRoundRect(cx - r * 0.45f, cy - r * 0.7f, cx + r * 0.45f, cy + r * 0.85f, r * 0.12f, r * 0.12f, p)
            fill(); c.drawRect(cx - r * 0.18f, cy - r * 0.9f, cx + r * 0.18f, cy - r * 0.7f, p)
            c.drawRect(cx - r * 0.25f, cy + r * 0.05f, cx + r * 0.25f, cy + r * 0.65f, p)
        }
        "kamera" -> {
            stroke(); c.drawRoundRect(cx - r * 0.85f, cy - r * 0.45f, cx + r * 0.85f, cy + r * 0.7f, r * 0.18f, r * 0.18f, p)
            c.drawCircle(cx, cy + r * 0.12f, r * 0.32f, p)
            c.drawLine(cx - r * 0.35f, cy - r * 0.62f, cx + r * 0.35f, cy - r * 0.62f, p)
        }
        "bild", "galerie" -> {
            stroke(); c.drawRoundRect(cx - r * 0.8f, cy - r * 0.65f, cx + r * 0.8f, cy + r * 0.65f, r * 0.15f, r * 0.15f, p)
            fill(); c.drawCircle(cx + r * 0.35f, cy - r * 0.25f, r * 0.14f, p)
            path.moveTo(cx - r * 0.7f, cy + r * 0.55f); path.lineTo(cx - r * 0.2f, cy - r * 0.05f); path.lineTo(cx + r * 0.15f, cy + r * 0.3f)
            path.lineTo(cx + r * 0.35f, cy + r * 0.12f); path.lineTo(cx + r * 0.7f, cy + r * 0.55f); path.close(); c.drawPath(path, p)
        }
        "play" -> { fill(); path.moveTo(cx - r * 0.35f, cy - r * 0.6f); path.lineTo(cx + r * 0.6f, cy); path.lineTo(cx - r * 0.35f, cy + r * 0.6f); path.close(); c.drawPath(path, p) }
        "pause" -> { fill(); c.drawRoundRect(cx - r * 0.5f, cy - r * 0.6f, cx - r * 0.15f, cy + r * 0.6f, r * 0.08f, r * 0.08f, p); c.drawRoundRect(cx + r * 0.15f, cy - r * 0.6f, cx + r * 0.5f, cy + r * 0.6f, r * 0.08f, r * 0.08f, p) }
        "vor", "zurueck" -> {
            c.save(); if (name == "zurueck") c.scale(-1f, 1f, cx, cy)
            fill(); path.moveTo(cx - r * 0.6f, cy - r * 0.5f); path.lineTo(cx + r * 0.2f, cy); path.lineTo(cx - r * 0.6f, cy + r * 0.5f); path.close(); c.drawPath(path, p)
            c.drawRoundRect(cx + r * 0.3f, cy - r * 0.5f, cx + r * 0.5f, cy + r * 0.5f, r * 0.05f, r * 0.05f, p); c.restore()
        }
        "mischen" -> {
            stroke()
            c.drawLine(cx - r * 0.7f, cy - r * 0.4f, cx + r * 0.6f, cy + r * 0.4f, p); c.drawLine(cx - r * 0.7f, cy + r * 0.4f, cx + r * 0.6f, cy - r * 0.4f, p)
            c.drawLine(cx + r * 0.35f, cy - r * 0.55f, cx + r * 0.65f, cy - r * 0.4f, p); c.drawLine(cx + r * 0.35f, cy + r * 0.55f, cx + r * 0.65f, cy + r * 0.4f, p)
        }
        "musik" -> {
            fill(); c.drawCircle(cx - r * 0.4f, cy + r * 0.5f, r * 0.25f, p); c.drawCircle(cx + r * 0.45f, cy + r * 0.35f, r * 0.25f, p)
            stroke(); c.drawLine(cx - r * 0.17f, cy + r * 0.5f, cx - r * 0.17f, cy - r * 0.55f, p); c.drawLine(cx + r * 0.68f, cy + r * 0.35f, cx + r * 0.68f, cy - r * 0.7f, p)
            c.drawLine(cx - r * 0.17f, cy - r * 0.55f, cx + r * 0.68f, cy - r * 0.7f, p)
        }
        "teilen" -> {
            fill(); c.drawCircle(cx + r * 0.5f, cy - r * 0.55f, r * 0.2f, p); c.drawCircle(cx - r * 0.5f, cy, r * 0.2f, p); c.drawCircle(cx + r * 0.5f, cy + r * 0.55f, r * 0.2f, p)
            stroke(); c.drawLine(cx - r * 0.5f, cy, cx + r * 0.5f, cy - r * 0.55f, p); c.drawLine(cx - r * 0.5f, cy, cx + r * 0.5f, cy + r * 0.55f, p)
        }
        "muell" -> {
            stroke(); c.drawLine(cx - r * 0.7f, cy - r * 0.55f, cx + r * 0.7f, cy - r * 0.55f, p)
            c.drawLine(cx - r * 0.2f, cy - r * 0.8f, cx + r * 0.2f, cy - r * 0.8f, p)
            path.moveTo(cx - r * 0.5f, cy - r * 0.4f); path.lineTo(cx - r * 0.4f, cy + r * 0.8f); path.lineTo(cx + r * 0.4f, cy + r * 0.8f); path.lineTo(cx + r * 0.5f, cy - r * 0.4f)
            c.drawPath(path, p)
        }
        "telefon" -> {
            fill()
            path.moveTo(cx - r * 0.7f, cy - r * 0.55f); path.quadTo(cx - r * 0.75f, cy - r * 0.8f, cx - r * 0.45f, cy - r * 0.85f)
            path.lineTo(cx - r * 0.25f, cy - r * 0.85f); path.lineTo(cx - r * 0.1f, cy - r * 0.4f); path.lineTo(cx - r * 0.3f, cy - r * 0.2f)
            path.quadTo(cx - r * 0.05f, cy + r * 0.3f, cx + r * 0.25f, cy + r * 0.35f); path.lineTo(cx + r * 0.45f, cy + r * 0.15f)
            path.lineTo(cx + r * 0.85f, cy + r * 0.3f); path.lineTo(cx + r * 0.85f, cy + r * 0.5f); path.quadTo(cx + r * 0.8f, cy + r * 0.8f, cx + r * 0.55f, cy + r * 0.8f)
            path.quadTo(cx - r * 0.6f, cy + r * 0.6f, cx - r * 0.7f, cy - r * 0.55f); path.close(); c.drawPath(path, p)
        }
        "nachricht" -> {
            stroke(); c.drawRoundRect(cx - r * 0.8f, cy - r * 0.65f, cx + r * 0.8f, cy + r * 0.4f, r * 0.3f, r * 0.3f, p)
            path.moveTo(cx - r * 0.35f, cy + r * 0.4f); path.lineTo(cx - r * 0.45f, cy + r * 0.8f); path.lineTo(cx, cy + r * 0.4f); c.drawPath(path, p)
        }
        "person", "kontakte" -> {
            fill(); c.drawCircle(cx, cy - r * 0.35f, r * 0.35f, p)
            c.drawArc(cx - r * 0.7f, cy + r * 0.1f, cx + r * 0.7f, cy + r * 1.3f, 180f, 180f, true, p)
        }
        "uhr" -> {
            stroke(); c.drawCircle(cx, cy, r * 0.8f, p)
            c.drawLine(cx, cy, cx, cy - r * 0.45f, p); c.drawLine(cx, cy, cx + r * 0.35f, cy + r * 0.15f, p)
        }
        "rechner" -> {
            stroke(); c.drawRoundRect(cx - r * 0.6f, cy - r * 0.85f, cx + r * 0.6f, cy + r * 0.85f, r * 0.15f, r * 0.15f, p)
            c.drawLine(cx - r * 0.35f, cy - r * 0.45f, cx + r * 0.35f, cy - r * 0.45f, p)
            fill(); for (i in 0..1) for (j in 0..1) c.drawCircle(cx - r * 0.22f + i * r * 0.44f, cy + r * 0.05f + j * r * 0.4f, sw * 0.9f, p)
        }
        "welt" -> {
            stroke(); c.drawCircle(cx, cy, r * 0.8f, p); c.drawOval(cx - r * 0.35f, cy - r * 0.8f, cx + r * 0.35f, cy + r * 0.8f, p)
            c.drawLine(cx - r * 0.8f, cy, cx + r * 0.8f, cy, p)
        }
        "herz" -> {
            fill()
            path.moveTo(cx, cy + r * 0.75f); path.cubicTo(cx - r * 1.1f, cy, cx - r * 0.6f, cy - r * 0.95f, cx, cy - r * 0.4f)
            path.cubicTo(cx + r * 0.6f, cy - r * 0.95f, cx + r * 1.1f, cy, cx, cy + r * 0.75f); c.drawPath(path, p)
        }
        "tropfen" -> {
            fill(); path.moveTo(cx, cy - r * 0.85f); path.cubicTo(cx + r * 0.2f, cy - r * 0.4f, cx + r * 0.6f, cy, cx + r * 0.6f, cy + r * 0.3f)
            path.cubicTo(cx + r * 0.6f, cy + r * 0.7f, cx - r * 0.6f, cy + r * 0.7f, cx - r * 0.6f, cy + r * 0.3f)
            path.cubicTo(cx - r * 0.6f, cy, cx - r * 0.2f, cy - r * 0.4f, cx, cy - r * 0.85f); c.drawPath(path, p)
        }
        "wind" -> {
            stroke()
            path.moveTo(cx - r * 0.8f, cy - r * 0.25f); path.lineTo(cx + r * 0.3f, cy - r * 0.25f); path.quadTo(cx + r * 0.7f, cy - r * 0.25f, cx + r * 0.6f, cy - r * 0.6f)
            path.moveTo(cx - r * 0.8f, cy + r * 0.2f); path.lineTo(cx + r * 0.5f, cy + r * 0.2f); path.quadTo(cx + r * 0.85f, cy + r * 0.2f, cx + r * 0.7f, cy + r * 0.6f)
            c.drawPath(path, p)
        }
        "lesezeichen" -> {
            stroke(); path.moveTo(cx - r * 0.45f, cy - r * 0.8f); path.lineTo(cx + r * 0.45f, cy - r * 0.8f); path.lineTo(cx + r * 0.45f, cy + r * 0.8f)
            path.lineTo(cx, cy + r * 0.4f); path.lineTo(cx - r * 0.45f, cy + r * 0.8f); path.close(); c.drawPath(path, p)
        }
        "kopieren" -> {
            stroke(); c.drawRoundRect(cx - r * 0.3f, cy - r * 0.3f, cx + r * 0.7f, cy + r * 0.8f, r * 0.12f, r * 0.12f, p)
            c.drawRoundRect(cx - r * 0.7f, cy - r * 0.8f, cx + r * 0.3f, cy + r * 0.3f, r * 0.12f, r * 0.12f, p)
        }
        "punkte" -> { fill(); for (i in -1..1) c.drawCircle(cx, cy + i * r * 0.55f, sw, p) }
        "laden" -> { stroke(); c.drawLine(cx, cy - r * 0.8f, cx, cy + r * 0.3f, p); c.drawLine(cx - r * 0.4f, cy - r * 0.1f, cx, cy + r * 0.3f, p); c.drawLine(cx + r * 0.4f, cy - r * 0.1f, cx, cy + r * 0.3f, p); c.drawLine(cx - r * 0.7f, cy + r * 0.75f, cx + r * 0.7f, cy + r * 0.75f, p) }
        else -> { fill(); c.drawCircle(cx, cy, r * 0.3f, p) }
    }
}

/** Gezeichnetes Wettersymbol */
class WeatherGlyph(ctx: Context) : View(ctx) {
    var code = 0
        set(v) { field = v; invalidate() }
    var night = false
    private val p = Paint(Paint.ANTI_ALIAS_FLAG)

    override fun onDraw(c: Canvas) = draw(c, code, night, width / 2f, height / 2f, min(width, height) / 2f, p)

    companion object {
        fun draw(c: Canvas, code: Int, night: Boolean, cx: Float, cy: Float, r: Float, p: Paint) {
            p.style = Paint.Style.FILL; p.shader = null
            val sunny = code in 0..2
            if (sunny) {
                if (night) { p.color = 0xFFE8ECFF.toInt(); drawGlyph(c, "mond", cx - r * 0.15f, cy - r * 0.15f, r * 0.7f, p) }
                else { p.color = 0xFFFFD36A.toInt(); drawGlyph(c, "sonne", cx - r * 0.15f, cy - r * 0.15f, r * 0.75f, p) }
            }
            if (code >= 1) {
                val cloud = Path()
                val oy = if (sunny) r * 0.25f else 0f
                cloud.addCircle(cx - r * 0.3f, cy + oy, r * 0.32f, Path.Direction.CW)
                cloud.addCircle(cx + r * 0.1f, cy - r * 0.12f + oy, r * 0.42f, Path.Direction.CW)
                cloud.addCircle(cx + r * 0.5f, cy + r * 0.05f + oy, r * 0.3f, Path.Direction.CW)
                cloud.addRect(cx - r * 0.3f, cy + oy, cx + r * 0.5f, cy + r * 0.32f + oy, Path.Direction.CW)
                p.color = if (code >= 61) 0xFFB9C3DA.toInt() else 0xFFEFF3FF.toInt()
                c.drawPath(cloud, p)
            }
            p.strokeCap = Paint.Cap.ROUND
            when (code) {
                in 51..67, in 80..82 -> { p.color = 0xFF6FC7FF.toInt(); p.style = Paint.Style.STROKE; p.strokeWidth = r * 0.1f
                    for (i in 0..2) { val x = cx - r * 0.25f + i * r * 0.3f; c.drawLine(x, cy + r * 0.5f, x - r * 0.1f, cy + r * 0.8f, p) } }
                in 71..77, 85, 86 -> { p.color = 0xFFFFFFFF.toInt()
                    for (i in 0..2) c.drawCircle(cx - r * 0.25f + i * r * 0.3f, cy + r * 0.65f, r * 0.08f, p) }
                in 95..99 -> { p.color = 0xFFFFD36A.toInt()
                    val b = Path().apply { moveTo(cx + r * 0.05f, cy + r * 0.35f); lineTo(cx - r * 0.15f, cy + r * 0.68f); lineTo(cx + r * 0.03f, cy + r * 0.68f); lineTo(cx - r * 0.08f, cy + r * 0.98f); lineTo(cx + r * 0.25f, cy + r * 0.55f); lineTo(cx + r * 0.06f, cy + r * 0.55f); close() }
                    c.drawPath(b, p) }
                45, 48 -> { p.color = 0xAAFFFFFF.toInt(); p.style = Paint.Style.STROKE; p.strokeWidth = r * 0.08f
                    for (i in 0..1) c.drawLine(cx - r * 0.5f, cy + r * (0.55f + i * 0.2f), cx + r * 0.6f, cy + r * (0.55f + i * 0.2f), p) }
            }
        }
    }
}

/** Ein Symbol als eigene kleine Ansicht */
class GlyphView(ctx: Context, var glyph: String, var color: Int = Nord.TEXT) : View(ctx) {
    private val p = Paint(Paint.ANTI_ALIAS_FLAG)
    override fun onDraw(c: Canvas) { p.color = color; drawGlyph(c, glyph, width / 2f, height / 2f, min(width, height) / 2f * 0.8f, p) }
}
