package de.ladeshow

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RadialGradient
import android.graphics.RectF
import android.graphics.Shader
import android.graphics.Typeface
import android.os.SystemClock
import android.view.View
import kotlin.math.PI
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.exp
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.sin
import kotlin.math.sqrt
import kotlin.random.Random

/**
 * Zeichnet die Lade-Animation selbst (ohne Bibliotheken), Namen der Stile in [Styles]. Jeweils eine Variante fürs
 * Anschließen (grün/türkis, Energie fließt hinein) und fürs Abziehen (orange/rot, Energie entweicht).
 */
class AnimView(ctx: Context) : View(ctx) {
    var onDone: (() -> Unit)? = null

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
    private var lastFrame = 0L
    private var running = false
    private var bursted = false
    private val rnd = Random(System.nanoTime())
    private val d = resources.displayMetrics.density

    private class P(
        var x: Float, var y: Float, var vx: Float, var vy: Float,
        var life: Float, val max: Float, val size: Float, val color: Int, val kind: Int
    )

    private val parts = ArrayList<P>()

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
    private val path = Path()
    private val path2 = Path()
    private val rect = RectF()

    fun play(style: Int, mode: Int, level: Int, line1: String, line2: String, seconds: Int = 7, wireless: Boolean = false, theme: Int = 0) {
        this.style = style; this.mode = mode; this.level = level
        this.connected = mode == MODE_CONNECT || mode == MODE_FULL
        this.wireless = wireless; this.theme = theme; this.night = false
        this.line1 = line1; this.line2 = line2; line3 = ""
        duration = if (connected || mode == MODE_LOW) seconds * 1000L else max(2800L, seconds * 500L)
        nextBurst = 0f; confetti = false; setupRandom(); loadPhoto(style)
        startAt = SystemClock.uptimeMillis(); lastFrame = startAt
        parts.clear(); bursted = false
        alpha = 0f
        if (!running) { running = true; postOnAnimation(tick) }
        invalidate()
    }

    fun stop() { running = false; removeCallbacks(tick); removeCallbacks(nightTick) }

    fun setLine3(s: String) { line3 = s }
    fun setLevel(l: Int) { level = l }

    /** Nachttisch: ruhige, gedimmte Ansicht mit Uhr, bis man das Handy anfasst */
    fun enterNight() {
        stop(); night = true; alpha = 1f; parts.clear()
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
            alpha = (min(1f, t / 0.3f) * min(1f, (total - t) / 0.45f)).coerceIn(0f, 1f)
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
    private fun mix(x: Int, y: Int, f: Float): Int {
        val g = f.coerceIn(0f, 1f)
        fun ch(s: Int) = (((x shr s) and 0xFF) * (1 - g) + ((y shr s) and 0xFF) * g).toInt() shl s
        return ch(24) or ch(16) or ch(8) or ch(0)
    }
    private fun clamp(v: Float) = v.coerceIn(0f, 1f)
    private fun easeOut(v: Float) = 1f - (1f - clamp(v)).pow(3)
    private fun rf(a: Float, b: Float) = a + rnd.nextFloat() * (b - a)

    // ---------- Zeichnen ----------
    override fun onDraw(c: Canvas) {
        val now = SystemClock.uptimeMillis()
        val t = (now - startAt) / 1000f
        val dt = min(0.05f, (now - lastFrame) / 1000f); lastFrame = now
        computeColors(t)
        if (night) { drawNight(c, t); return }
        c.drawColor(0xF2040710.toInt())
        paint.color = Color.WHITE
        drawScene(c, t)
        if (mode == MODE_LOW) {
            val pulse = 0.6f + 0.4f * sin(t * 5f)
            paint.shader = RadialGradient(width / 2f, height / 2f, hypot(width.toFloat(), height.toFloat()) * 0.6f,
                intArrayOf(0, a(0xFFFF1E2E.toInt(), 0.5f * pulse)), floatArrayOf(0.5f, 1f), Shader.TileMode.CLAMP)
            c.drawRect(0f, 0f, width.toFloat(), height.toFloat(), paint); paint.shader = null
        }
        if (mode == MODE_FULL && t > 0.5f && !confetti) {
            confetti = true
            val cols = intArrayOf(c1, c2, Color.WHITE, 0xFFFF4FD8.toInt(), 0xFFFFD23F.toInt(), 0xFF4FA3FF.toInt())
            repeat(140) {
                parts += P(rf(0f, width.toFloat()), rf(-300f, -10f) * d, rf(-60f, 60f) * d, rf(120f, 320f) * d, 8f, 8f, rf(4f, 8f) * d, cols[rnd.nextInt(cols.size)], 8)
            }
        }
        drawPort(c, t)
        stepParticles(c, dt)
    }

    private fun shownLevel(t: Float, delay: Float): Int =
        if (connected) (level * easeOut((t - delay) / 1.5f)).toInt() else level

    private var nextBurst = 0f
    private var confetti = false
    private val pending = ArrayList<P>()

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

    // ===== Foto-Hintergrund mit bewegten Effekten =====
    private var photo: Bitmap? = null
    private var photoStyle = -1
    private val matrix = Matrix()
    private val photoPaint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
    private val rx = FloatArray(160); private val ry = FloatArray(160); private val rv = FloatArray(160)
    private val pt = FloatArray(2)

    private fun setupRandom() { for (i in rx.indices) { rx[i] = rnd.nextFloat(); ry[i] = rnd.nextFloat(); rv[i] = rnd.nextFloat() } }

    private fun loadPhoto(style: Int) {
        if (style == photoStyle && photo != null) return
        photoStyle = style
        photo = try { context.assets.open("bg/bg$style.jpg").use { BitmapFactory.decodeStream(it) } } catch (_: Exception) { null }
    }

    private fun frac(v: Float) = v - kotlin.math.floor(v)
    private fun dot(c: Canvas, x: Float, y: Float, r: Float, color: Int) { paint.shader = null; paint.color = color; c.drawCircle(x, y, r, paint) }
    private fun glow(c: Canvas, x: Float, y: Float, r: Float, color: Int) {
        paint.color = Color.WHITE
        paint.shader = RadialGradient(x, y, max(1f, r), intArrayOf(color, color and 0x00FFFFFF), null, Shader.TileMode.CLAMP)
        c.drawCircle(x, y, r, paint); paint.shader = null
    }

    /** Punkt im Foto (0..1) auf den Bildschirm umrechnen, damit Effekte auf dem Motiv sitzen */
    private fun at(u: Float, v: Float): FloatArray {
        val p = photo
        pt[0] = u * (p?.width ?: width); pt[1] = v * (p?.height ?: height)
        if (p != null) matrix.mapPoints(pt)
        return pt
    }

    /** Länge im Foto (Anteil der Breite) in Bildschirm-Pixel */
    private fun len(u: Float): Float = photo?.let { matrix.mapRadius(u * it.width) } ?: (u * width)

    private fun drawScene(c: Canvas, t: Float) {
        val w = width.toFloat(); val h = height.toFloat()
        val p = photo
        val off = if (connected) 0f else easeOut((t - 0.2f) / 1.6f)
        if (p != null) {
            // langsame Kamerafahrt: beim Anschließen hinein, beim Abziehen zurück
            val zoomIn = if (connected) 1f - exp(-t / 3f) else 1f - easeOut(t / 2.5f)
            var zoom = 1.01f + 0.09f * zoomIn
            if (style == 5) zoom *= 1f + 0.035f * beat(t, 0.9f) * (1f - off)
            if (style == 12) zoom *= 1f + 0.25f * zoomIn
            val scale = max(w / p.width, h / p.height) * zoom
            val shake = if (style == 9 && connected) sin(t * 47f) * 1.4f * d else 0f
            matrix.setScale(scale, scale)
            // Rakete und Lavalampe etwas tiefer, damit die Zahl frei steht
            val down = if (style == 9) h * 0.14f else if (style == 17) h * 0.11f else 0f
            matrix.postTranslate((w - p.width * scale) / 2 + shake, (h - p.height * scale) / 2 + down)
            if (down > 0f) c.drawColor(p.getPixel(p.width / 2, 2))
            c.drawBitmap(p, matrix, photoPaint)
        }
        // Bild „geht an“ bzw. wird dunkel
        val dark = if (connected) 0.85f * (1f - easeOut(t / 1.1f)) else 0.6f * off
        if (dark > 0.01f) c.drawColor(a(Color.BLACK, dark))
        effects(c, t, 1f - off)
        // dunkle Verläufe oben und unten, damit die Schrift lesbar bleibt
        paint.color = Color.WHITE
        paint.shader = LinearGradient(0f, 0f, 0f, h * 0.27f, 0xC8000000.toInt(), 0, Shader.TileMode.CLAMP)
        c.drawRect(0f, 0f, w, h * 0.27f, paint)
        paint.shader = LinearGradient(0f, h * 0.60f, 0f, h, intArrayOf(0, 0xC0000000.toInt(), 0xF0000000.toInt()), floatArrayOf(0f, 0.35f, 1f), Shader.TileMode.CLAMP)
        c.drawRect(0f, h * 0.60f, w, h, paint); paint.shader = null

        // Akkustand mit schmalem Balken
        val value = shownLevel(t, 0.2f)
        drawPercent(c, w / 2, h * 0.105f, 74 * d, value)
        val bw = 150 * d; val by = h * 0.105f + 46 * d
        rect.set(w / 2 - bw / 2, by, w / 2 + bw / 2, by + 5 * d)
        paint.color = 0x44FFFFFF; c.drawRoundRect(rect, 3 * d, 3 * d, paint)
        rect.right = rect.left + bw * value / 100f
        paint.color = Color.WHITE
        paint.shader = LinearGradient(w / 2 - bw / 2, 0f, w / 2 + bw / 2, 0f, c1, c2, Shader.TileMode.CLAMP)
        c.drawRoundRect(rect, 3 * d, 3 * d, paint); paint.shader = null
        drawLines(c, w / 2, h * 0.74f, t)
    }

    private fun beat(t: Float, period: Float): Float {
        val p = t % period
        fun g(c0: Float) = exp(-((p - c0) / 0.06f).pow(2))
        return g(0.1f) + 0.6f * g(0.32f)
    }

    /** Sterne/Glitzer, die auf dem Foto funkeln */
    private fun twinkle(c: Canvas, t: Float, n: Int, maxV: Float, power: Float) {
        for (i in 0 until n) {
            val k = sin(t * (2f + 3f * rv[i]) + i * 1.7f)
            if (k <= 0.55f) continue
            val f = (k - 0.55f) / 0.45f * power
            val (x, y) = at(rx[i], ry[i] * maxV)
            glow(c, x, y, (4 + 6 * rv[i]) * d, a(Color.WHITE, 0.7f * f))
            stroke.strokeWidth = 1f * d; stroke.color = a(Color.WHITE, 0.8f * f)
            val l = (3 + 7 * rv[i]) * d * f
            c.drawLine(x - l, y, x + l, y, stroke); c.drawLine(x, y - l, x, y + l, stroke)
        }
    }

    /** Funken, die von einer Stelle im Foto aufsteigen */
    private fun embers(c: Canvas, t: Float, u: Float, v: Float, spread: Float, rise: Float, n: Int, power: Float) {
        val (x0, y0) = at(u, v)
        for (i in 0 until n) {
            val p = frac(ry[i] + t * (0.22f + 0.4f * rv[i]))
            val x = x0 + (rx[i] - 0.5f) * len(spread) + sin(t * 2.3f + i) * 22 * d * p
            val y = y0 - p * len(rise)
            val al = (1f - p) * power
            glow(c, x, y, (3 + 5 * rv[i]) * d, a(0xFFFF9A2E.toInt(), 0.7f * al))
            dot(c, x, y, (0.7f + 1.4f * rv[i]) * d, a(0xFFFFE7A8.toInt(), al))
        }
    }

    private fun effects(c: Canvas, t: Float, power: Float) {
        if (power <= 0.01f) return
        val w = width.toFloat(); val h = height.toFloat()
        val lv = level / 100f
        when (style) {
            0 -> { // Kugel: Lichtpunkte kreisen, Glühen pulsiert
                val (cx, cy) = at(0.5f, 0.49f); val r = len(0.38f)
                glow(c, cx, cy, r * 1.7f, a(c1, (0.18f + 0.1f * sin(t * 4f)) * power))
                for (i in 0 until 46) {
                    val an = rx[i] * 6.28f + t * (0.4f + rv[i])
                    val rr = r * (1.05f + 0.55f * frac(ry[i] - t * 0.22f))
                    glow(c, cx + cos(an) * rr, cy + sin(an) * rr, (3 + 6 * rv[i]) * d, a(if (i % 2 == 0) c1 else c2, 0.85f * power * frac(ry[i] + t * 0.22f)))
                }
            }
            1 -> { // Gewitter: Wetterleuchten
                val k = max(beat(t + 0.55f, 1.7f), 0.7f * beat(t + 1.4f, 2.6f)) * power
                if (k > 0.02f) c.drawColor(a(0xFFD6DCFF.toInt(), 0.4f * k))
                val (x, y) = at(0.5f, 0.45f); glow(c, x, y, len(0.7f), a(0xFF9A8CFF.toInt(), 0.45f * k))
            }
            2 -> { // Neon-Ring: Akkustand läuft als heller Bogen um den Ring
                val (cx, cy) = at(0.497f, 0.41f); val r = len(0.344f)
                val sweep = 360f * lv * (if (connected) easeOut((t - 0.2f) / 1.8f) else 1f)
                rect.set(cx - r, cy - r, cx + r, cy + r)
                for ((wd, al) in listOf(22f to 0.14f, 11f to 0.3f, 4f to 1f)) {
                    stroke.strokeWidth = wd * d; stroke.color = a(Color.WHITE, al * power); c.drawArc(rect, -90f, sweep, false, stroke)
                }
                val an = ((-90f + sweep) * PI / 180).toFloat()
                glow(c, cx + cos(an) * r, cy + sin(an) * r, 30 * d, a(Color.WHITE, 0.9f * power))
            }
            3 -> { // Feuerwerk: zusätzliche Funkenkugeln
                if (t >= nextBurst && power > 0.9f) {
                    nextBurst = t + rf(0.35f, 0.75f)
                    val x = w * rf(0.15f, 0.85f); val y = h * rf(0.16f, 0.40f)
                    val col = intArrayOf(0xFFFF5AC8.toInt(), 0xFF6CFFB0.toInt(), 0xFFFFD45A.toInt(), 0xFF6CC8FF.toInt())[rnd.nextInt(4)]
                    repeat(70) {
                        val an = rf(0f, 6.28f); val sp = rf(60f, 250f) * d
                        parts += P(x, y, cos(an) * sp, sin(an) * sp, rf(0.8f, 1.5f), 1.5f, rf(1.5f, 3f) * d, col, 4)
                    }
                }
            }
            4 -> twinkle(c, t, 90, 1f, power)
            5 -> { // Herz pulsiert
                val (x, y) = at(0.5f, 0.41f)
                glow(c, x, y, len(0.75f), a(0xFFFF3A3A.toInt(), (0.12f + 0.4f * beat(t, 0.9f)) * power))
                embers(c, t, 0.5f, 0.55f, 0.6f, 0.5f, 24, 0.7f * power)
            }
            6, 13 -> {
                if (style == 13) { // Lichter am Baum funkeln, mehr bei vollerem Akku
                    for (i in 0 until (90 * lv).toInt()) {
                        val q = sqrt(rv[i])
                        val k = 0.5f + 0.5f * sin(t * (2.5f + 2f * rx[i]) + i)
                        val (x, y) = at(0.5f + (rx[i] - 0.5f) * 0.7f * q, 0.25f + 0.55f * q)
                        glow(c, x, y, (5 + 7 * k) * d, a(0xFFFFD98A.toInt(), 0.75f * k * power))
                    }
                    val (sx, sy) = at(0.497f, 0.212f)
                    glow(c, sx, sy, len(0.2f), a(0xFFFFE9A0.toInt(), (0.4f + 0.2f * sin(t * 4f)) * power * if (level >= 80) 1f else 0.3f))
                    for (i in 0 until 110) { // Schnee
                        val y = frac(ry[i] + t * (0.04f + 0.08f * rv[i])) * h
                        val x = rx[i] * w + sin(t * 1.3f + i) * 14 * d
                        if (i % 11 == 0) glow(c, x, y, (5 + 4 * rv[i]) * d, 0xB0FFFFFF.toInt())
                        else dot(c, x, y, (0.8f + 1.8f * rv[i]) * d, a(Color.WHITE, 0.4f + 0.4f * rv[i]))
                    }
                } else for (i in 0 until 26) { // Glühwürmchen
                    val (x, y) = at(0.5f + (rx[i] - 0.5f) * 0.9f + sin(t * 0.7f + i) * 0.04f, 0.3f + ry[i] * 0.5f + cos(t * 0.9f + i * 2) * 0.02f)
                    val k = (0.5f + 0.5f * sin(t * 2.4f + i * 3f)) * power
                    glow(c, x, y, 10 * d, a(0xFFD8FF6A.toInt(), 0.8f * k)); dot(c, x, y, 1.6f * d, a(Color.WHITE, k))
                }
            }
            8 -> for (i in 0 until 50) { // Luftblasen
                val y = h - frac(ry[i] + t * (0.09f + 0.16f * rv[i])) * h
                val x = rx[i] * w + sin(t * 3f + i) * 6 * d
                val r = (2 + 7 * rv[i] * rv[i]) * d
                stroke.strokeWidth = 1.2f * d; stroke.color = a(Color.WHITE, 0.55f * power); c.drawCircle(x, y, r, stroke)
                dot(c, x - r * 0.35f, y - r * 0.35f, r * 0.22f, a(Color.WHITE, 0.8f * power))
            }
            9 -> { // Rakete: Glut und flackernder Feuerschein
                val (x, y) = at(0.5f, 0.66f)
                glow(c, x, y, len(0.6f), a(0xFFFF8A2E.toInt(), (0.22f + 0.1f * sin(t * 23f) + 0.06f * rnd.nextFloat()) * power))
                for (i in 0 until 60) {
                    val p = frac(ry[i] + t * (0.8f + rv[i]))
                    val px = x + (rx[i] - 0.5f) * len(0.12f + 0.8f * p); val py = y + p * len(0.55f)
                    dot(c, px, py, (1f + 2f * rv[i]) * d, a(0xFFFFC870.toInt(), (1f - p) * power))
                }
            }
            10 -> { // Zeichenregen über dem Foto
                val cell = 22 * d
                small.textSize = 14 * d; small.typeface = Typeface.MONOSPACE
                val glyphs = "01ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾊﾋﾌﾍﾎ"
                for (i in 0..(w / cell).toInt()) {
                    val head = (frac(ry[i] + t * (7f + 12f * rv[i]) / 70f) * 70f - 8f).toInt()
                    for (j in 0 until 10) {
                        val row = head - j
                        if (row < 0 || row * cell > h) continue
                        val ch = glyphs[Math.floorMod(i * 31 + row * 17 + (t * 8f).toInt() * (if (j == 0) 1 else 0), glyphs.length)]
                        small.color = a(if (j == 0) Color.WHITE else 0xFF4DFF7A.toInt(), (1f - j / 10f) * 0.75f * power)
                        c.drawText(ch.toString(), i * cell + cell / 2, row * cell, small)
                    }
                }
            }
            11 -> twinkle(c, t, 50, 0.3f, power)
            12 -> for (i in 0 until 90) { // Lichtstreifen schießen nach außen
                val (cx, cy) = at(0.5f, 0.5f)
                val an = rx[i] * 6.28f
                val p = frac(ry[i] + t * (0.6f + rv[i]))
                val r0 = hypot(w, h) * 0.6f * p * p + len(0.06f); val r1 = r0 + (10f + 110f * p) * d
                stroke.strokeWidth = (0.6f + 2.2f * p) * d; stroke.color = a(if (i % 3 == 0) Color.WHITE else 0xFF8CD8FF.toInt(), p * power)
                c.drawLine(cx + cos(an) * r0, cy + sin(an) * r0, cx + cos(an) * r1, cy + sin(an) * r1, stroke)
            }
            14 -> { // Polarlicht wabert, Sterne funkeln
                for (i in 0 until 7) {
                    val (x, y) = at(0.08f + i * 0.14f + sin(t * 0.6f + i) * 0.05f, 0.33f + sin(t * 0.9f + i * 2f) * 0.05f)
                    glow(c, x, y, len(0.28f), a(if (i % 3 == 0) 0xFF9A5CFF.toInt() else 0xFF3DFFA8.toInt(), (0.12f + 0.1f * sin(t * 1.7f + i * 1.3f)) * power))
                }
                twinkle(c, t, 60, 0.4f, power)
            }
            15 -> { // Lagerfeuer flackert
                val (x, y) = at(0.5f, 0.66f)
                glow(c, x, y, len(0.75f), a(0xFFFF7A1E.toInt(), (0.14f + 0.07f * sin(t * 13f) + 0.05f * sin(t * 31f)) * power * (0.5f + lv * 0.5f)))
                embers(c, t, 0.5f, 0.66f, 0.3f, 0.6f, (20 + 50 * lv).toInt(), power)
            }
            16 -> { // Sonne pulsiert
                val (x, y) = at(0.485f, 0.47f)
                glow(c, x, y, len(0.55f), a(0xFFFFB23D.toInt(), (0.2f + 0.12f * sin(t * 3f)) * power * (0.4f + 0.6f * lv)))
                twinkle(c, t, 70, 1f, power)
            }
            17 -> { // Lavalampe glimmt
                val (x, y) = at(0.5f, 0.45f)
                glow(c, x, y, len(0.55f), a(0xFF2E9BFF.toInt(), (0.14f + 0.08f * sin(t * 2f)) * power))
                for (i in 0 until 14) {
                    val (bx, by) = at(0.5f + (rx[i] - 0.5f) * 0.1f, 0.62f - frac(ry[i] + t * (0.05f + 0.08f * rv[i])) * 0.38f)
                    glow(c, bx, by, (4 + 8 * rv[i]) * d, a(0xFF9AF0FF.toInt(), 0.7f * power))
                }
            }
        }
    }

    // ---------- Leuchten an der Ladebuchse (unten in der Mitte) ----------
    private fun drawPort(c: Canvas, t: Float) {
        val cx = width / 2f; val by = height.toFloat()
        val on = if (connected) clamp(t / 0.3f) else if (mode == MODE_LOW) (0.5f + 0.5f * sin(t * 6f)) else 1f - easeOut(t / 1.1f)
        val flick = if (mode == MODE_DISCONNECT && rnd.nextFloat() < 0.3f) 0.3f else 1f
        val pulse = 0.75f + 0.25f * sin(t * 7f)
        val k = on * flick
        if (k <= 0.01f) return
        if (wireless && connected) {
            // Kabellos: Funkwellen steigen vom Ladepad auf
            paint.shader = RadialGradient(cx, by, 170 * d, intArrayOf(a(c2, 0.35f * k * pulse), 0), null, Shader.TileMode.CLAMP)
            c.drawCircle(cx, by, 170 * d, paint); paint.shader = null
            for (i in 0..3) {
                val p = ((t * 0.55f + i / 4f) % 1f)
                val rr = 20 * d + p * 190 * d
                stroke.strokeWidth = (4f - 3f * p) * d; stroke.color = a(if (i % 2 == 0) c2 else c1, k * (1 - p))
                rect.set(cx - rr, by - rr, cx + rr, by + rr)
                c.drawArc(rect, 200f, 140f, false, stroke)
            }
            return
        }
        // Leuchten an der Buchse
        paint.shader = RadialGradient(cx, by, 150 * d, intArrayOf(a(c2, 0.55f * k * pulse), a(c1, 0.18f * k), 0), floatArrayOf(0f, 0.45f, 1f), Shader.TileMode.CLAMP)
        c.drawCircle(cx, by, 150 * d, paint); paint.shader = null
        // Schimmer: weiche Lichtflecken, die langsam um die Buchse wabern
        for (i in 0..3) {
            val an = t * (0.9f + i * 0.35f) + i * 1.7f
            val sx = cx + cos(an) * (24f + i * 6f) * d
            val sy = by - 18 * d + sin(an * 1.3f) * 10 * d
            val rr = (38f + 10f * sin(t * 2f + i)) * d
            paint.shader = RadialGradient(sx, sy, rr, intArrayOf(a(if (i % 2 == 0) c2 else c1, 0.22f * k), 0), null, Shader.TileMode.CLAMP)
            c.drawCircle(sx, sy, rr, paint)
        }
        paint.shader = null
        // die Buchse selbst
        rect.set(cx - 22 * d, by - 16 * d, cx + 22 * d, by - 3 * d)
        stroke.strokeWidth = 5 * d; stroke.color = a(c2, 0.3f * k); c.drawRoundRect(rect, 6.5f * d, 6.5f * d, stroke)
        stroke.strokeWidth = 2 * d; stroke.color = a(Color.WHITE, 0.9f * k); c.drawRoundRect(rect, 6.5f * d, 6.5f * d, stroke)
        if (mode == MODE_LOW) {
            // Akku leer: Pfeile zeigen auf die Buchse – hier das Kabel rein!
            for (i in 0..2) {
                val p = ((t * 0.9f + i / 3f) % 1f)
                val y = by - 160 * d + p * 130 * d
                val al = k * (if (p > 0.85f) (1 - p) / 0.15f else p.coerceAtMost(0.3f) / 0.3f)
                stroke.strokeWidth = 3 * d; stroke.color = a(c2, al)
                c.drawLine(cx - 16 * d, y - 9 * d, cx, y, stroke); c.drawLine(cx, y, cx + 16 * d, y - 9 * d, stroke)
            }
        } else if (connected) {
            // Strom fließt nach oben: Pfeile und Pünktchen
            for (i in 0..2) {
                val p = ((t * 0.9f + i / 3f) % 1f)
                val y = by - 26 * d - p * 130 * d
                val al = k * (1 - p) * (if (p < 0.15f) p / 0.15f else 1f)
                stroke.strokeWidth = 3 * d; stroke.color = a(if (i % 2 == 0) c2 else c1, al)
                c.drawLine(cx - 16 * d, y + 9 * d, cx, y, stroke); c.drawLine(cx, y, cx + 16 * d, y + 9 * d, stroke)
            }
            if (rnd.nextFloat() < 0.6f) parts += P(cx + rf(-14f, 14f) * d, by - 14 * d, 0f, -rf(120f, 260f) * d, 0.8f, 0.8f, rf(1.5f, 3f) * d, if (rnd.nextBoolean()) c1 else c2, 6)
        } else if (mode == MODE_DISCONNECT && t < 0.05f && parts.none { it.kind == 5 && it.y > by - 40 * d }) {
            // Abziehen: Funken springen aus der Buchse
            repeat(35) { parts += P(cx + rf(-15f, 15f) * d, by - 10 * d, rf(-260f, 260f) * d, -rf(200f, 650f) * d, rf(0.6f, 1.3f), 1.3f, rf(1.5f, 3f) * d, if (rnd.nextBoolean()) c1 else c2, 5) }
        }
    }


    // ---------- Teilchen ----------
    private fun stepParticles(c: Canvas, dt: Float) {
        val it = parts.iterator()
        while (it.hasNext()) {
            val p = it.next()
            p.life -= dt
            if (p.life <= 0f || p.y > height + 50 || p.y < -500 * d || p.x < -200 || p.x > width + 200) { it.remove(); continue }
            p.x += p.vx * dt; p.y += p.vy * dt
            when (p.kind) {
                3, 7 -> { p.vx *= 0.97f; p.vy *= 0.97f }
                6 -> { p.vx = sin(p.life * 14f + p.size) * 40 * d }
                8 -> { p.vx = sin(p.life * 3f + p.size) * 60 * d }
                10 -> { p.vx = sin(p.life * 2.5f + p.size) * 45 * d }
                4 -> { p.vy += 500 * d * dt; p.vx *= 0.985f }
                5 -> { p.vy += 900 * d * dt }
            }
            if (p.kind == 6) { // leuchtende Strom-Pünktchen
                val f = clamp(p.life / p.max)
                paint.color = a(p.color, 0.25f * f); c.drawCircle(p.x, p.y, p.size * 2.6f, paint)
                paint.color = a(mix(p.color, Color.WHITE, 0.5f), f); c.drawCircle(p.x, p.y, p.size * 0.8f, paint)
                continue
            }
            if (p.kind == 8 || p.kind == 10) { // Konfetti und fallende Blätter
                val f = clamp(p.life / 0.6f)
                c.save(); c.translate(p.x, p.y); c.rotate(p.life * (if (p.kind == 8) 260f else 90f) + p.size * 40f)
                paint.color = a(p.color, f)
                if (p.kind == 8) { c.scale(1f, 0.3f + 0.7f * kotlin.math.abs(sin(p.life * 6f + p.size))); c.drawRect(-p.size / 2, -p.size / 4, p.size / 2, p.size / 4, paint) }
                else c.drawOval(-p.size, -p.size * 0.45f, p.size, p.size * 0.45f, paint)
                c.restore(); continue
            }
            if (p.kind == 2 || p.kind == 7) { // Blasen
                val f = if (p.kind == 2) clamp((6f - p.life) / 0.4f) else clamp(p.life / p.max)
                val wob = sin(p.life * 9f + p.size) * 0.08f
                stroke.strokeWidth = 1.6f * d; stroke.color = a(p.color, f * 0.95f)
                c.drawOval(p.x - p.size * (1 + wob), p.y - p.size * (1 - wob), p.x + p.size * (1 + wob), p.y + p.size * (1 - wob), stroke)
                paint.color = a(p.color, f * 0.18f); c.drawCircle(p.x, p.y, p.size, paint)
                paint.color = a(Color.WHITE, f * 0.85f); c.drawCircle(p.x - p.size * 0.38f, p.y - p.size * 0.38f, p.size * 0.22f, paint)
                continue
            }
            val f = if (p.kind == 2) 1f else clamp(p.life / p.max)
            stroke.strokeWidth = p.size; stroke.color = a(p.color, f * 0.9f)
            c.drawLine(p.x, p.y, p.x - p.vx * 0.03f, p.y - p.vy * 0.03f, stroke)
            paint.color = a(Color.WHITE, f * 0.8f)
            c.drawCircle(p.x, p.y, p.size * 0.45f, paint)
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
