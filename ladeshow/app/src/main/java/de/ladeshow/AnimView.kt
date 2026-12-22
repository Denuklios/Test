package de.ladeshow

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.RadialGradient
import android.graphics.RectF
import android.graphics.Shader
import android.graphics.Typeface
import android.os.SystemClock
import android.view.View
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.sin

/**
 * Schrift, Akkustand und Nachttisch-Ansicht. Die bewegten Motive rechnet [ShaderView], Namen der Stile in [Styles]. Jeweils eine Variante fürs
 * Anschließen (grün/türkis, Energie fließt hinein) und fürs Abziehen (orange/rot, Energie entweicht).
 */
class AnimView(ctx: Context) : View(ctx) {
    var onDone: (() -> Unit)? = null
    /** Das bewegte Bild hinter der Schrift */
    var motif: ShaderView? = null

    /** Ein- und Ausblenden: Motiv und Schrift zusammen */
    private fun fade(v: Float) { ((parent as? View) ?: this).alpha = v.coerceIn(0f, 1f) }

    private var style = 0
    private var mode = MODE_CONNECT
    private var connected = true
    private var wireless = false
    private var theme = 0
    private var line3 = ""
    private var night = false
    private var c1 = 0
    private var c2 = 0
    private var level = 50
    private var line1 = ""
    private var line2 = ""
    private var duration = 4200L
    private var startAt = 0L
    private var running = false
    private val d = resources.displayMetrics.density

    private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val stroke = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE; strokeCap = Paint.Cap.ROUND; strokeJoin = Paint.Join.ROUND
    }
    private val big = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        textAlign = Paint.Align.CENTER; color = Color.WHITE; typeface = Typeface.create("sans-serif-thin", Typeface.NORMAL)
    }
    private val small = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        textAlign = Paint.Align.CENTER; typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
    }
    private val rect = RectF()

    fun play(style: Int, mode: Int, level: Int, line1: String, line2: String, seconds: Int = 7, wireless: Boolean = false, theme: Int = 0) {
        this.style = style; this.mode = mode; this.level = level
        this.connected = mode == MODE_CONNECT || mode == MODE_FULL
        this.wireless = wireless; this.theme = theme; this.night = false
        this.line1 = line1; this.line2 = line2; line3 = ""
        duration = if (connected || mode == MODE_LOW) seconds * 1000L else max(2800L, seconds * 500L)
        startAt = SystemClock.uptimeMillis()
        fade(0f)
        motif?.start(style, level, connected)
        if (!running) { running = true; postOnAnimation(tick) }
        invalidate()
    }

    fun stop() { running = false; removeCallbacks(tick); removeCallbacks(nightTick); motif?.stop() }

    fun setLine3(s: String) { line3 = s }
    fun setLevel(l: Int) { level = l; motif?.setLevel(l) }

    /** Nachttisch: ruhige, gedimmte Ansicht mit Uhr, bis man das Handy anfasst */
    fun enterNight() {
        stop(); night = true; fade(1f)
        startAt = SystemClock.uptimeMillis()
        postDelayed(nightTick, 60)
    }

    private val nightTick = object : Runnable {
        override fun run() { if (!night) return; invalidate(); postDelayed(this, 60) }
    }

    companion object {
        const val MODE_CONNECT = 0
        const val MODE_DISCONNECT = 1
        const val MODE_FULL = 2
        const val MODE_LOW = 3
        /** Platz 7 heißt „Zufall“ – bleibt so, damit gespeicherte Einstellungen stimmen */
        const val RANDOM = 7
        const val STYLES = 18
        /** Platz 1 (früher „Blitz“) ist entfallen, die Nummern der anderen bleiben gleich */
        const val REMOVED = 1
        val SHOWN = (0 until STYLES).filter { it != REMOVED }
        const val TREE = 13
        /** So lange dauert das Hochlaufen beim Anstecken; die Lichter am Baum gehen langsam an */
        fun rise(style: Int) = if (style == TREE) 4.5f else 2.4f
        val THEMES = arrayOf(
            intArrayOf(0, 0),
            intArrayOf(0xFFB44CFF.toInt(), 0xFFFF4FD8.toInt()),
            intArrayOf(0xFF3D7BFF.toInt(), 0xFF22E0FF.toInt()),
            intArrayOf(0xFFFFA800.toInt(), 0xFFFFE58A.toInt()),
            intArrayOf(0xFFFF3D2E.toInt(), 0xFFFFB13D.toInt()),
            intArrayOf(0, 0)
        )
    }

    private val tick = object : Runnable {
        override fun run() {
            if (!running) return
            val t = (SystemClock.uptimeMillis() - startAt) / 1000f
            val total = duration / 1000f
            if (t >= total) { running = false; onDone?.invoke(); return }
            fade(min(1f, t / 0.3f) * min(1f, (total - t) / 0.45f))
            invalidate()
            postOnAnimation(this)
        }
    }

    // ---------- Farben ----------
    private fun computeColors(t: Float) {
        when {
            mode == MODE_LOW -> { c1 = 0xFFFF2E3D.toInt(); c2 = 0xFFFF8A3D.toInt() }
            mode == MODE_DISCONNECT -> { c1 = 0xFFFF4D3D.toInt(); c2 = 0xFFFFB547.toInt() }
            theme == 5 -> {
                val h = (t * 45f) % 360f
                c1 = Color.HSVToColor(floatArrayOf(h, 0.8f, 1f)); c2 = Color.HSVToColor(floatArrayOf((h + 70f) % 360f, 0.75f, 1f))
            }
            theme in 1..4 -> { c1 = THEMES[theme][0]; c2 = THEMES[theme][1] }
            mode == MODE_FULL -> { c1 = 0xFFFFC83D.toInt(); c2 = 0xFF2EF59A.toInt() }
            level < 20 -> { c1 = 0xFFFF7A3D.toInt(); c2 = 0xFFFFD23F.toInt() }
            level < 50 -> { c1 = 0xFFB8F53A.toInt(); c2 = 0xFF2EE6A8.toInt() }
            else -> { c1 = 0xFF2EF59A.toInt(); c2 = 0xFF22C8EE.toInt() }
        }
    }

    private fun a(c: Int, alpha: Float) = (c and 0x00FFFFFF) or ((alpha.coerceIn(0f, 1f) * 255).toInt() shl 24)
    private fun clamp(v: Float) = v.coerceIn(0f, 1f)
    private fun easeOut(v: Float) = 1f - (1f - clamp(v)).pow(3)

    // ---------- Zeichnen: Schrift über dem bewegten Motiv ----------
    override fun onDraw(c: Canvas) {
        val t = (SystemClock.uptimeMillis() - startAt) / 1000f
        computeColors(t)
        if (night) { drawNight(c, t); return }
        motif?.setColors(c1, c2)
        val w = width.toFloat(); val h = height.toFloat()
        // dunkle Verläufe oben und unten, damit die Schrift lesbar bleibt
        paint.color = Color.WHITE
        paint.shader = LinearGradient(0f, 0f, 0f, h * 0.24f, 0xB0000000.toInt(), 0, Shader.TileMode.CLAMP)
        c.drawRect(0f, 0f, w, h * 0.24f, paint)
        paint.shader = LinearGradient(0f, h * 0.66f, 0f, h, intArrayOf(0, 0x99000000.toInt(), 0xC0000000.toInt()), floatArrayOf(0f, 0.4f, 1f), Shader.TileMode.CLAMP)
        c.drawRect(0f, h * 0.66f, w, h, paint); paint.shader = null
        if (mode == MODE_LOW) {
            val pulse = 0.6f + 0.4f * sin(t * 5f)
            paint.shader = RadialGradient(w / 2f, h / 2f, hypot(w, h) * 0.6f,
                intArrayOf(0, a(0xFFFF1E2E.toInt(), 0.5f * pulse)), floatArrayOf(0.5f, 1f), Shader.TileMode.CLAMP)
            c.drawRect(0f, 0f, w, h, paint); paint.shader = null
        }
        // Akkustand mit schmalem Balken
        val value = shownLevel(t, 0.2f)
        drawPercent(c, w / 2, h * 0.095f, 70 * d, value)
        val bw = 150 * d; val by = h * 0.095f + 42 * d
        rect.set(w / 2 - bw / 2, by, w / 2 + bw / 2, by + 5 * d)
        paint.color = 0x44FFFFFF; c.drawRoundRect(rect, 3 * d, 3 * d, paint)
        rect.right = rect.left + bw * value / 100f
        paint.color = Color.WHITE
        paint.shader = LinearGradient(w / 2 - bw / 2, 0f, w / 2 + bw / 2, 0f, c1, c2, Shader.TileMode.CLAMP)
        c.drawRoundRect(rect, 3 * d, 3 * d, paint); paint.shader = null
        drawLines(c, w / 2, h * 0.80f, t)
    }

    private fun shownLevel(t: Float, delay: Float): Int =
        if (connected) (level * (if (style == TREE) clamp((t - delay) / rise(style)) else easeOut((t - delay) / rise(style)))).toInt() else level

    private fun drawPercent(c: Canvas, cx: Float, cy: Float, size: Float, value: Int) {
        big.textSize = size
        big.setShadowLayer(size * 0.25f, 0f, 0f, a(c2, 0.8f))
        val num = value.toString()
        val wNum = big.measureText(num)
        big.textAlign = Paint.Align.CENTER
        c.drawText(num, cx - size * 0.12f, cy + size * 0.35f, big)
        val p = big.textSize; big.textSize = size * 0.4f
        big.textAlign = Paint.Align.LEFT
        c.drawText("%", cx - size * 0.12f + wNum / 2 + size * 0.04f, cy + size * 0.35f, big)
        big.textSize = p; big.textAlign = Paint.Align.CENTER
        big.clearShadowLayer()
    }

    private fun drawLines(c: Canvas, cx: Float, y: Float, t: Float) {
        val f = clamp((t - 0.35f) / 0.5f)
        val off = (1 - easeOut(f)) * 20 * d
        small.textSize = 21 * d; small.color = a(Color.WHITE, f)
        small.typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
        c.drawText(line1, cx, y + off, small)
        if (line2.isNotEmpty()) {
            small.textSize = 16 * d; small.color = a(0xFFA8B4C8.toInt(), f)
            small.typeface = Typeface.create("sans-serif", Typeface.NORMAL)
            c.drawText(line2, cx, y + 30 * d + off, small)
        }
        if (line3.isNotEmpty()) {
            small.textSize = 16 * d; small.color = a(c2, f)
            small.typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
            c.drawText(line3, cx, y + (if (line2.isNotEmpty()) 56 else 30) * d + off, small)
        }
    }

    // ===== Nachttisch =====
    private fun drawNight(c: Canvas, t: Float) {
        c.drawColor(Color.BLACK)
        val w = width.toFloat(); val h = height.toFloat()
        // langsam wandern, damit sich nichts einbrennt
        val m = (System.currentTimeMillis() / 60000L).toInt()
        val ox = (((m * 37) % 61) - 30) * d; val oy = (((m * 53) % 81) - 40) * d
        val cx = w / 2 + ox; val cy = h * 0.42f + oy
        val br = 0.55f + 0.15f * sin(t * 1.1f)
        paint.shader = RadialGradient(cx, cy + 120 * d, 140 * d, intArrayOf(a(c1, 0.12f * br), 0), null, Shader.TileMode.CLAMP)
        c.drawCircle(cx, cy + 120 * d, 140 * d, paint); paint.shader = null
        val now = java.util.Calendar.getInstance()
        val clock = String.format(java.util.Locale.GERMANY, "%02d:%02d", now.get(java.util.Calendar.HOUR_OF_DAY), now.get(java.util.Calendar.MINUTE))
        big.textSize = 84 * d; big.color = a(0xFFB8C4D6.toInt(), 0.55f)
        c.drawText(clock, cx, cy, big); big.color = Color.WHITE
        // kleiner Ring mit Akkustand
        val rr = 34 * d; val ry = cy + 120 * d
        rect.set(cx - rr, ry - rr, cx + rr, ry + rr)
        stroke.strokeWidth = 4 * d; stroke.color = 0x22FFFFFF; c.drawCircle(cx, ry, rr, stroke)
        stroke.color = a(c2, 0.55f * br + 0.2f); c.drawArc(rect, -90f, level * 3.6f, false, stroke)
        small.textSize = 17 * d; small.color = a(Color.WHITE, 0.55f); small.typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
        c.drawText("$level %", cx, ry + 6 * d, small)
        small.textSize = 14 * d; small.color = a(0xFF8D9AB0.toInt(), 0.6f)
        c.drawText(if (line3.isNotEmpty()) "Lädt · $line3" else "Lädt", cx, ry + rr + 32 * d, small)
    }

    override fun onDetachedFromWindow() { stop(); super.onDetachedFromWindow() }
}
