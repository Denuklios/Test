package de.ladeshow

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PathMeasure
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
    private var lastArcs = -1f
    private val rnd = Random(System.nanoTime())
    private val d = resources.displayMetrics.density

    private class P(
        var x: Float, var y: Float, var vx: Float, var vy: Float,
        var life: Float, val max: Float, val size: Float, val color: Int, val kind: Int
    )

    private val parts = ArrayList<P>()
    private val arcs = ArrayList<Path>()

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
        nextRocket = 0f; confetti = false; setupGalaxy(); setupRandom()
        portArcT = -1f; portArcs.clear()
        startAt = SystemClock.uptimeMillis(); lastFrame = startAt
        parts.clear(); arcs.clear(); bursted = false; lastArcs = -1f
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
        const val STYLES = 14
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
        when (style) {
            1 -> drawBolt(c, t)
            2 -> drawRing(c, t)
            3 -> drawFireworks(c, t)
            4 -> drawGalaxy(c, t)
            5 -> drawHeart(c, t)
            6 -> drawPlant(c, t)
            8 -> drawAquarium(c, t)
            9 -> drawRocket(c, t)
            10 -> drawMatrix(c, t)
            11 -> drawRetro(c, t)
            12 -> drawWarp(c, t)
            13 -> drawXmas(c, t)
            else -> drawOrb(c, t)
        }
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

    private var nextRocket = 0f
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

    // ===== Stil 0: Energie-Kugel =====
    private fun drawOrb(c: Canvas, t: Float) {
        val w = width.toFloat(); val h = height.toFloat()
        val cx = w / 2; val cy = h * 0.43f; val r = min(w, h) * 0.30f

        // Glühen
        val pulse = 0.75f + 0.25f * sin(t * 4f)
        paint.shader = RadialGradient(cx, cy, r * 2f, intArrayOf(a(c1, 0.45f * pulse), a(c2, 0.15f), 0), floatArrayOf(0f, 0.5f, 1f), Shader.TileMode.CLAMP)
        c.drawCircle(cx, cy, r * 2f, paint); paint.shader = null

        // Flüssigkeit
        val target = level / 100f
        val frac = if (connected) max(0.04f, target * easeOut((t - 0.25f) / 1.7f)) else target * (1f - 0.12f * easeOut(t / 0.9f))
        val amp = if (connected) r * (0.05f + 0.06f * exp(-t)) else r * (0.04f + 0.14f * exp(-t * 1.4f))
        val surf = cy + r - 2 * r * frac
        c.save()
        path.reset(); path.addCircle(cx, cy, r * 0.94f, Path.Direction.CW); c.clipPath(path)
        paint.color = 0xFF08111C.toInt(); c.drawCircle(cx, cy, r, paint)
        for (layer in 0..1) {
            path2.reset(); path2.moveTo(cx - r, cy + r)
            var x = cx - r
            while (x <= cx + r + 6) {
                val k = (x - cx) / r
                val y = surf + sin(k * 3.3f + t * (3.2f + layer * 1.3f) + layer * 2.1f) * amp * (1f - 0.35f * layer)
                path2.lineTo(x, y); x += 5 * d
            }
            path2.lineTo(cx + r, cy + r); path2.close()
            paint.shader = LinearGradient(0f, surf - amp, 0f, cy + r,
                if (layer == 0) a(c2, 0.55f) else c2, if (layer == 0) a(c1, 0.55f) else c1, Shader.TileMode.CLAMP)
            c.drawPath(path2, paint)
        }
        paint.shader = null
        // Blasen
        if (rnd.nextFloat() < 0.45f && frac > 0.08f) {
            parts += P(cx + rf(-0.6f, 0.6f) * r, cy + r * 0.92f, rf(-8f, 8f) * d, -rf(40f, 120f) * d, 3f, 3f, rf(1.5f, 4.5f) * d, Color.WHITE, 1)
        }
        for (p in parts) if (p.kind == 1) {
            if (p.y < surf + amp) p.life = 0f
            stroke.strokeWidth = 1.2f * d; stroke.color = a(Color.WHITE, 0.55f)
            c.drawCircle(p.x + sin(p.y / (12 * d)) * 3 * d, p.y, p.size, stroke)
        }
        // Glanz
        paint.shader = RadialGradient(cx - r * 0.35f, cy - r * 0.45f, r * 0.6f, intArrayOf(0x40FFFFFF, 0), null, Shader.TileMode.CLAMP)
        c.drawCircle(cx, cy, r, paint); paint.shader = null
        c.restore()

        // Ränder und drehende Bögen
        stroke.strokeWidth = 3 * d; stroke.color = a(c2, 0.85f); c.drawCircle(cx, cy, r * 0.97f, stroke)
        stroke.strokeWidth = 2.5f * d
        val spin = if (connected) t * 110f else 110f * (1 - exp(-t * 2f)) / 2f
        for ((i, rr) in listOf(1.12f, 1.22f).withIndex()) {
            rect.set(cx - r * rr, cy - r * rr, cx + r * rr, cy + r * rr)
            val dir = if (i == 0) 1 else -1
            stroke.color = a(if (i == 0) c1 else c2, 0.75f - i * 0.25f)
            for (k in 0..2) c.drawArc(rect, dir * spin * (1 + i * 0.4f) + k * 120f, 55f - i * 15f, false, stroke)
        }

        // Teilchen: beim Anschließen fliegt Energie herein, beim Abziehen platzt sie heraus
        if (connected && t < duration / 1000f - 1.2f && rnd.nextFloat() < 0.75f) {
            val ang = rf(0f, (2 * PI).toFloat()); val dist = max(w, h) * rf(0.36f, 0.6f)
            parts += P(cx + cos(ang) * dist, cy + sin(ang) * dist, -cos(ang) * rf(60f, 160f) * d, -sin(ang) * rf(60f, 160f) * d,
                6f, 6f, rf(3f, 9f) * d, if (rnd.nextBoolean()) c1 else c2, 2)
        }
        if (!connected && !bursted) {
            bursted = true
            repeat(70) {
                val ang = rf(0f, (2 * PI).toFloat()); val sp = rf(120f, 520f) * d
                parts += P(cx + cos(ang) * r, cy + sin(ang) * r, cos(ang) * sp, sin(ang) * sp, rf(0.8f, 1.8f), 1.8f, rf(3f, 8f) * d, if (rnd.nextBoolean()) c1 else c2, 7)
            }
        }
        // Ziel für einfliegende Teilchen
        for (p in parts) if (p.kind == 2) {
            val dx = cx - p.x; val dy = cy - p.y; val dist = hypot(dx, dy)
            if (dist < r) p.life = 0f
            val acc = 500 * d
            p.vx += dx / dist * acc * 0.016f; p.vy += dy / dist * acc * 0.016f
        }

        drawPercent(c, cx, cy, r * 0.5f, shownLevel(t, 0.25f))
        drawLines(c, cx, cy + r * 1.55f, t)
    }

    // ===== Stil 1: Blitz =====
    private val boltPts = floatArrayOf(0.12f, -0.5f, -0.32f, 0.06f, -0.03f, 0.06f, -0.14f, 0.5f, 0.32f, -0.08f, 0.03f, -0.08f)

    private fun boltPath(p: Path, cx: Float, cy: Float, s: Float) {
        p.reset()
        for (i in boltPts.indices step 2) {
            val x = cx + boltPts[i] * s; val y = cy + boltPts[i + 1] * s
            if (i == 0) p.moveTo(x, y) else p.lineTo(x, y)
        }
        p.close()
    }

    private fun drawBolt(c: Canvas, t: Float) {
        val w = width.toFloat(); val h = height.toFloat()
        val cx = w / 2; val cy = h * 0.38f; val s = min(w, h) * 0.62f
        boltPath(path, cx, cy, s)

        if (connected) {
            val strike = 0.6f
            // Hintergrund-Glühen
            val g = if (t < strike) t / strike * 0.4f else 0.6f + 0.25f * sin(t * 6f)
            paint.shader = RadialGradient(cx, cy, s, intArrayOf(a(c1, 0.35f * g), a(c2, 0.1f * g), 0), floatArrayOf(0f, 0.6f, 1f), Shader.TileMode.CLAMP)
            c.drawCircle(cx, cy, s, paint); paint.shader = null

            if (t < strike) {
                // Umriss wird gezeichnet
                val pm = PathMeasure(path, true)
                path2.reset(); pm.getSegment(0f, pm.length * easeOut(t / strike), path2, true)
                glowStroke(c, path2, 1f)
            } else {
                if (!bursted) {
                    bursted = true
                    repeat(110) {
                        val ang = rf(0f, (2 * PI).toFloat()); val sp = rf(150f, 750f) * d
                        parts += P(cx, cy, cos(ang) * sp, sin(ang) * sp - 120 * d, rf(0.6f, 1.6f), 1.6f, rf(1.5f, 4f) * d, if (rnd.nextInt(3) == 0) Color.WHITE else if (rnd.nextBoolean()) c1 else c2, 4)
                    }
                }
                // Druckwellen
                for (k in 0..1) {
                    val p = clamp((t - strike - k * 0.18f) / 1.1f)
                    if (p in 0.001f..0.999f) {
                        stroke.strokeWidth = (10 - 9 * p) * d; stroke.color = a(if (k == 0) c2 else c1, 1 - p)
                        c.drawCircle(cx, cy, s * 0.2f + hypot(w, h) * 0.6f * easeOut(p), stroke)
                    }
                }
                // Gefüllter Blitz
                paint.shader = LinearGradient(cx, cy + s / 2, cx, cy - s / 2, c1, c2, Shader.TileMode.CLAMP)
                c.drawPath(path, paint); paint.shader = null
                glowStroke(c, path, 0.7f + 0.3f * sin(t * 9f))
                // Elektrische Entladungen
                if (t - lastArcs > 0.07f) { lastArcs = t; makeArcs(cx, cy, s) }
                for (arc in arcs) glowArc(c, arc, c2, rf(0.6f, 1f))
                // Blitzlicht
                val flash = 1 - clamp((t - strike) / 0.35f)
                if (flash > 0) c.drawColor(a(Color.WHITE, flash * 0.5f))
            }
        } else {
            // Abziehen: der Blitz flackert und bricht in zwei Hälften
            val split = 0.35f
            val e = easeOut((t - split) / 1.2f)
            val flick = if (t < split) (if (rnd.nextFloat() < 0.35f) 0.3f else 1f) else 1f - 0.35f * e
            val col1 = mix(c1, 0xFF3A3F4A.toInt(), e * 0.5f); val col2 = mix(c2, 0xFF55595F.toInt(), e * 0.5f)
            if (t >= split && !bursted) {
                bursted = true
                repeat(60) {
                    parts += P(cx + rf(-0.2f, 0.2f) * s, cy + rf(-0.05f, 0.05f) * s, rf(-220f, 220f) * d, rf(-300f, 60f) * d, rf(0.8f, 1.8f), 1.8f, rf(1.5f, 3.5f) * d, if (rnd.nextBoolean()) c1 else c2, 5)
                }
            }
            val dd = e * s * 0.18f
            for (half in 0..1) {
                c.save()
                if (half == 0) { c.clipRect(0f, 0f, w, cy); c.translate(-dd * 0.6f, -dd * 0.5f); c.rotate(-9f * e, cx, cy) }
                else { c.clipRect(0f, cy, w, h); c.translate(dd * 0.6f, dd * 0.9f); c.rotate(11f * e, cx, cy) }
                paint.shader = LinearGradient(cx, cy + s / 2, cx, cy - s / 2, a(col1, flick), a(col2, flick), Shader.TileMode.CLAMP)
                c.drawPath(path, paint); paint.shader = null
                if (t < split + 0.4f) glowStroke(c, path, flick * (1 - e))
                c.restore()
            }
            // Bruchstelle glüht kurz auf
            val crack = 1 - clamp((t - split) / 0.4f)
            if (t >= split && crack > 0) {
                stroke.strokeWidth = 3 * d; stroke.color = a(Color.WHITE, crack)
                c.drawLine(cx - s * 0.3f, cy, cx + s * 0.3f, cy, stroke)
            }
        }
        val by = cy + s / 2 + 62 * d
        drawPercent(c, cx, by, 58 * d, shownLevel(t, 0.6f))
        drawLines(c, cx, by + 82 * d, t)
    }

    private fun glowStroke(c: Canvas, p: Path, f: Float) {
        val widths = floatArrayOf(26f, 14f, 6f, 2.2f)
        val alphas = floatArrayOf(0.12f, 0.25f, 0.7f, 1f)
        for (i in widths.indices) {
            stroke.strokeWidth = widths[i] * d
            stroke.color = a(if (i == 3) Color.WHITE else if (i % 2 == 0) c2 else c1, alphas[i] * f)
            c.drawPath(p, stroke)
        }
    }

    private fun makeArcs(cx: Float, cy: Float, s: Float) {
        arcs.clear()
        repeat(3) {
            val v = rnd.nextInt(boltPts.size / 2) * 2
            var x = cx + boltPts[v] * s; var y = cy + boltPts[v + 1] * s
            val ang = atan2(y - cy, x - cx) + rf(-0.9f, 0.9f)
            val len = s * rf(0.35f, 0.7f)
            val ex = x + cos(ang) * len; val ey = y + sin(ang) * len
            val p = Path(); p.moveTo(x, y)
            val n = 8
            for (i in 1..n) {
                val f = i / n.toFloat()
                val jitter = if (i == n) 0f else rf(-1f, 1f) * s * 0.07f
                x = cx + boltPts[v] * s + (ex - cx - boltPts[v] * s) * f - sin(ang) * jitter
                y = cy + boltPts[v + 1] * s + (ey - cy - boltPts[v + 1] * s) * f + cos(ang) * jitter
                p.lineTo(x, y)
            }
            arcs += p
        }
    }

    // ===== Stil 2: Neon-Ring =====
    private fun drawRing(c: Canvas, t: Float) {
        val w = width.toFloat(); val h = height.toFloat()
        val cx = w / 2; val cy = h * 0.43f; val r = min(w, h) * 0.34f
        val dim = if (connected) 0f else easeOut(t / 1.3f)

        // inneres Glühen
        paint.shader = RadialGradient(cx, cy, r * 1.1f, intArrayOf(a(c1, 0.22f * (1 - dim * 0.6f)), 0), null, Shader.TileMode.CLAMP)
        c.drawCircle(cx, cy, r * 1.1f, paint); paint.shader = null

        // Pulswellen
        val first = if (connected) max(0, ((t - 1.7f) / 0.9f).toInt()) else 0
        for (k in first..(if (connected) first + 2 else 3)) {
            val base = if (connected) 0.3f + k * 0.9f else k * 0.55f
            val p = (t - base) / 1.4f
            if (p in 0f..1f) {
                val rad = if (connected) r * (1.05f + 0.9f * easeOut(p)) else r * (2f - 0.95f * easeOut(p))
                stroke.strokeWidth = (4 - 3 * p) * d; stroke.color = a(if (k % 2 == 0) c2 else c1, (1 - p) * 0.8f)
                c.drawCircle(cx, cy, rad, stroke)
            }
        }

        // Striche rundherum
        val n = 72
        val frac = level / 100f * (if (connected) easeOut((t - 0.15f) / 1.5f) else 1f)
        val lit = frac * n
        stroke.strokeCap = Paint.Cap.ROUND
        for (i in 0 until n) {
            val ang = (-90f + i * 360f / n) * (PI / 180).toFloat()
            val on = i < lit
            val head = on && i >= lit - 1
            val inner = r * (if (head) 0.80f else 0.86f); val outer = r
            val col = if (on) mix(c1, c2, i / n.toFloat()) else 0x26FFFFFF
            val flicker = if (!connected && on && rnd.nextFloat() < dim * 0.3f) 0.2f else 1f
            stroke.strokeWidth = (if (head) 5.5f else 4f) * d
            if (on) {
                stroke.color = a(col, 0.25f * (1 - dim * 0.7f) * flicker)
                stroke.strokeWidth = 10 * d
                c.drawLine(cx + cos(ang) * inner, cy + sin(ang) * inner, cx + cos(ang) * outer, cy + sin(ang) * outer, stroke)
                stroke.strokeWidth = (if (head) 5.5f else 4f) * d
                stroke.color = a(col, (1 - dim * 0.7f) * flicker)
            } else stroke.color = col
            c.drawLine(cx + cos(ang) * inner, cy + sin(ang) * inner, cx + cos(ang) * outer, cy + sin(ang) * outer, stroke)
        }

        // Kometen
        val rr = r * 1.15f
        val speed = 230f
        val base = if (connected) t * speed else speed * (1 - exp(-t * 1.6f)) / 1.6f
        val fade = 1 - dim
        for (k in 0..1) {
            val head = base + k * 180f
            for (j in 0 until 26) {
                val ang = (head - j * 3.2f - 90f) * (PI / 180).toFloat()
                val f = 1 - j / 26f
                paint.color = a(if (j == 0) Color.WHITE else if (k == 0) c2 else c1, f * fade)
                c.drawCircle(cx + cos(ang) * rr, cy + sin(ang) * rr, (1.2f + 3.2f * f) * d, paint)
            }
        }

        // kleiner Blitz über der Zahl
        val bs = r * 0.26f
        boltPath(path, cx, cy - r * 0.42f, bs)
        paint.shader = LinearGradient(cx, cy - r * 0.42f + bs / 2, cx, cy - r * 0.42f - bs / 2, c1, c2, Shader.TileMode.CLAMP)
        paint.alpha = (255 * (0.6f + 0.4f * sin(t * 5f).coerceAtLeast(0f)) * (1 - dim * 0.6f)).toInt()
        c.drawPath(path, paint); paint.shader = null; paint.alpha = 255

        if (!connected && !bursted) {
            bursted = true
            repeat(70) {
                val ang = rf(0f, (2 * PI).toFloat()); val sp = rf(80f, 380f) * d
                parts += P(cx + cos(ang) * r, cy + sin(ang) * r, cos(ang) * sp, sin(ang) * sp, rf(0.7f, 1.6f), 1.6f, rf(1.5f, 3.5f) * d, if (rnd.nextBoolean()) c1 else c2, 3)
            }
        }
        if (connected && t > 0.2f && t < 2.2f && rnd.nextFloat() < 0.8f) {
            // Funken an der Spitze des Fortschritts
            val ang = (-90f + lit * 360f / n) * (PI / 180).toFloat()
            parts += P(cx + cos(ang) * r * 0.93f, cy + sin(ang) * r * 0.93f, rf(-90f, 90f) * d, rf(-90f, 90f) * d, rf(0.3f, 0.7f), 0.7f, rf(1f, 2.5f) * d, Color.WHITE, 3)
        }

        drawPercent(c, cx, cy + r * 0.08f, r * 0.46f, shownLevel(t, 0.15f))
        drawLines(c, cx, cy + r * 1.6f, t)
    }

    // ---------- Strom an der Ladebuchse (unten in der Mitte) ----------
    private class Arc(val path: Path, val ex: Float, val ey: Float, val born: Float, val life: Float)
    private val portArcs = ArrayList<Arc>()
    private var portArcT = -1f

    /** Weicher Stromblitz: breiter, schwacher Schein außen, heller weißer Kern innen */
    private fun glowArc(c: Canvas, p: Path, col: Int, f: Float) {
        val widths = floatArrayOf(24f, 12f, 5f, 1.8f)
        val alphas = floatArrayOf(0.1f, 0.22f, 0.5f, 1f)
        for (i in widths.indices) {
            stroke.strokeWidth = widths[i] * d
            stroke.color = a(if (i == 3) Color.WHITE else if (i == 2) mix(col, Color.WHITE, 0.45f) else col, alphas[i] * f)
            c.drawPath(p, stroke)
        }
    }

    /** Leicht geschwungener Blitz mit Zacken, die zu den Enden hin kleiner werden */
    private fun softBolt(x0: Float, y0: Float, x1: Float, y1: Float, n: Int, jit: Float): Path {
        val p = Path(); p.moveTo(x0, y0)
        val ang = atan2(y1 - y0, x1 - x0)
        val bend = rf(-1f, 1f) * jit * 1.5f
        for (i in 1..n) {
            val f = i / n.toFloat()
            val taper = sin(f * PI.toFloat())
            val j = if (i == n) 0f else (bend * taper + rf(-jit, jit) * taper)
            p.lineTo(x0 + (x1 - x0) * f - sin(ang) * j, y0 + (y1 - y0) * f + cos(ang) * j)
        }
        return p
    }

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
        // Stromblitze: entstehen an der Buchse, leuchten kurz auf und verglimmen weich
        portArcs.removeAll { t - it.born > it.life }
        if (t - portArcT > rf(0.12f, 0.3f) && portArcs.size < 3) {
            portArcT = t
            val side = if (rnd.nextBoolean()) -1f else 1f
            val sx = cx + side * rf(8f, 20f) * d; val sy = by - rf(8f, 14f) * d
            val ang = -PI.toFloat() / 2 + side * rf(0.25f, 1.1f); val len = rf(30f, 70f) * d
            val ex = sx + cos(ang) * len; val ey = sy + sin(ang) * len
            portArcs += Arc(softBolt(sx, sy, ex, ey, 9, 5 * d), ex, ey, t, rf(0.25f, 0.45f))
        }
        for (arc in portArcs) {
            val age = (t - arc.born) / arc.life
            val f = k * (if (age < 0.15f) age / 0.15f else 1f - (age - 0.15f) / 0.85f) * rf(0.8f, 1f)
            paint.shader = RadialGradient(arc.ex, arc.ey, 18 * d, intArrayOf(a(c2, 0.45f * f), 0), null, Shader.TileMode.CLAMP)
            c.drawCircle(arc.ex, arc.ey, 18 * d, paint); paint.shader = null
            glowArc(c, arc.path, c2, f)
        }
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
                9 -> {
                    p.vy += 420 * d * dt
                    if (p.vy > -90 * d) { p.life = 0f; explode(p) }
                }
                10 -> { p.vx = sin(p.life * 2.5f + p.size) * 45 * d }
                4 -> { p.vy += 500 * d * dt; p.vx *= 0.985f }
                5 -> { p.vy += 900 * d * dt }
            }
            if (p.kind == 1) continue // Blasen zeichnet die Kugel selbst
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
        if (pending.isNotEmpty()) { parts.addAll(pending); pending.clear() }
    }


    // ===== Stil 3: Feuerwerk =====
    private fun explode(r: P) {
        val big = mode == MODE_FULL || connected
        val n = if (big) rnd.nextInt(80, 120) else 20
        val cols = intArrayOf(c1, c2, Color.WHITE, mix(c1, c2, 0.5f))
        val col = cols[rnd.nextInt(cols.size)]
        val speed = if (big) rf(260f, 460f) else 120f
        repeat(n) {
            val ang = it * (2 * PI).toFloat() / n + rf(-0.05f, 0.05f)
            val sp = speed * rf(0.75f, 1.05f) * d
            pending += P(r.x, r.y, cos(ang) * sp, sin(ang) * sp, rf(1.3f, 2.2f), 2.2f, rf(2.5f, 4f) * d,
                if (rnd.nextInt(5) == 0) Color.WHITE else col, 4)
        }
        if (big) flashAt = SystemClock.uptimeMillis()
    }
    private var flashAt = 0L

    private fun drawFireworks(c: Canvas, t: Float) {
        val w = width.toFloat(); val h = height.toFloat()
        val total = duration / 1000f
        val every = when { mode == MODE_FULL -> 0.2f; connected -> 0.3f; else -> 99f }
        if (t >= nextRocket && t < total - 1.3f) {
            nextRocket = if (connected) t + every * rf(0.7f, 1.3f) else 99f
            val x = w * rf(0.12f, 0.88f)
            val vy = -(if (connected) rf(h * 0.8f, h * 1.15f) else h * 0.55f)
            parts += P(x, h + 10, rf(-40f, 40f) * d, vy, 5f, 5f, 2.5f * d, if (rnd.nextBoolean()) c1 else c2, 9)
        }
        // Himmel hellt bei Explosion kurz auf
        val fl = 1f - clamp((SystemClock.uptimeMillis() - flashAt) / 350f)
        if (fl > 0) c.drawColor(a(c2, 0.08f * fl))
        val cy = h * 0.42f
        paint.shader = RadialGradient(w / 2, cy, w * 0.45f, intArrayOf(a(c1, 0.18f), 0), null, Shader.TileMode.CLAMP)
        c.drawCircle(w / 2, cy, w * 0.45f, paint); paint.shader = null
        drawPercent(c, w / 2, cy, min(w, h) * 0.2f, shownLevel(t, 0.2f))
        drawLines(c, w / 2, cy + min(w, h) * 0.24f, t)
    }

    // ===== Stil 4: Galaxie =====
    private val starR = FloatArray(420); private val starA = FloatArray(420); private val starS = FloatArray(420); private val starC = FloatArray(420)
    private val bgX = FloatArray(70); private val bgY = FloatArray(70); private val bgP = FloatArray(70)

    private fun setupGalaxy() {
        for (i in starR.indices) {
            val arm = i % 3
            val rr = rnd.nextFloat().pow(0.7f)
            starR[i] = rr
            starA[i] = arm * (2 * PI / 3).toFloat() + rr * 4.4f + (rnd.nextFloat() - 0.5f) * 0.7f * (1.1f - rr)
            starS[i] = rf(0.8f, 2.6f) * (1.3f - rr * 0.5f)
            starC[i] = rnd.nextFloat()
        }
        for (i in bgX.indices) { bgX[i] = rnd.nextFloat(); bgY[i] = rnd.nextFloat(); bgP[i] = rf(0f, 6.28f) }
    }

    private fun drawGalaxy(c: Canvas, t: Float) {
        val w = width.toFloat(); val h = height.toFloat()
        val cx = w / 2; val cy = h * 0.38f; val r = min(w, h) * 0.46f
        for (i in bgX.indices) {
            paint.color = a(Color.WHITE, 0.25f + 0.25f * sin(t * 2.5f + bgP[i]))
            c.drawCircle(bgX[i] * w, bgY[i] * h, 1.1f * d, paint)
        }
        val e = if (connected) easeOut(t / 1.8f) else easeOut(t / 1.6f)
        val scale = if (connected) 1.7f - 0.7f * e else 1f + 1.3f * e
        val fade = if (connected) 1f else 1f - 0.85f * e
        val visible = if (connected) (starR.size * clamp(t / 1.2f)).toInt() else starR.size
        val spin = if (connected) t * 0.5f else 0.5f * (1 - exp(-t * 1.5f)) / 1.5f
        // Kern wächst mit dem Akkustand
        val core = r * (0.12f + 0.16f * shownLevel(t, 0.2f) / 100f) * (0.9f + 0.1f * sin(t * 3f))
        paint.shader = RadialGradient(cx, cy, core * 3f, intArrayOf(a(Color.WHITE, 0.95f * fade), a(c2, 0.6f * fade), a(c1, 0.15f * fade), 0),
            floatArrayOf(0f, 0.25f, 0.6f, 1f), Shader.TileMode.CLAMP)
        c.drawCircle(cx, cy, core * 3f, paint); paint.shader = null
        for (i in 0 until visible) {
            val rr = starR[i] * r * scale
            val ang = starA[i] + spin * (1.8f - starR[i])
            val x = cx + cos(ang) * rr; val y = cy + sin(ang) * rr * 0.62f
            paint.color = a(if (starC[i] < 0.15f) Color.WHITE else mix(c2, c1, starR[i] + starC[i] * 0.3f), fade * (0.55f + 0.45f * starC[i]))
            c.drawCircle(x, y, starS[i] * d, paint)
        }
        val ty = cy + r * 0.62f + 70 * d
        drawPercent(c, cx, ty, 56 * d, shownLevel(t, 0.2f))
        drawLines(c, cx, ty + 80 * d, t)
    }

    // ===== Stil 5: Herz =====
    private fun heartPath(p: Path, cx: Float, cy: Float, s: Float) {
        p.reset()
        for (i in 0..120) {
            val th = i / 120f * 2 * PI.toFloat()
            val x = 16 * sin(th).pow(3)
            val y = 13 * cos(th) - 5 * cos(2 * th) - 2 * cos(3 * th) - cos(4 * th)
            val px = cx + x * s; val py = cy - (y + 2.5f) * s
            if (i == 0) p.moveTo(px, py) else p.lineTo(px, py)
        }
        p.close()
    }

    private fun beat(t: Float, period: Float): Float {
        val p = t % period
        fun g(c0: Float) = exp(-((p - c0) / 0.045f).pow(2))
        return g(0.08f) + 0.6f * g(0.28f)
    }

    private fun ecg(u: Float): Float {
        // Form eines Herzschlags im EKG, u = 0..1
        return when {
            u < 0.30f -> 0f
            u < 0.34f -> -0.15f * sin((u - 0.30f) / 0.04f * PI.toFloat())
            u < 0.38f -> 0f
            u < 0.40f -> (u - 0.38f) / 0.02f * 0.2f
            u < 0.43f -> 0.2f - (u - 0.40f) / 0.03f * 1.2f
            u < 0.46f -> -1f + (u - 0.43f) / 0.03f * 1.35f
            u < 0.48f -> 0.35f - (u - 0.46f) / 0.02f * 0.35f
            u < 0.60f -> -0.25f * sin((u - 0.48f) / 0.12f * PI.toFloat())
            else -> 0f
        }
    }

    private fun drawHeart(c: Canvas, t: Float) {
        val w = width.toFloat(); val h = height.toFloat()
        val cx = w / 2; val cy = h * 0.40f; val s = min(w, h) * 0.021f
        val dead = if (connected) 0f else easeOut((t - 0.3f) / 1.5f)
        val period = if (connected) 0.85f else 0.85f + 1.2f * dead
        val b = beat(t, period) * (1 - dead)
        val sc = 1f + 0.09f * b
        // EKG-Linie quer über den Bildschirm
        val amp = 70 * d * (1 - dead)
        val pl = w / 1.6f
        path2.reset()
        var x = 0f
        while (x <= w) {
            val u = (((x - t * pl / period) % pl) + pl) % pl / pl
            val y = cy + ecg(u) * amp
            if (x == 0f) path2.moveTo(x, y) else path2.lineTo(x, y)
            x += 3 * d
        }
        stroke.strokeWidth = 6 * d; stroke.color = a(c1, 0.18f); c.drawPath(path2, stroke)
        stroke.strokeWidth = 2 * d; stroke.color = a(mix(c2, 0xFF888888.toInt(), dead), 0.8f); c.drawPath(path2, stroke)

        c.save(); c.scale(sc, sc, cx, cy)
        heartPath(path, cx, cy, s)
        paint.shader = RadialGradient(cx, cy, s * 30, intArrayOf(a(c1, 0.35f * (0.4f + b) * (1 - dead * 0.7f)), 0), null, Shader.TileMode.CLAMP)
        c.drawCircle(cx, cy, s * 30, paint); paint.shader = null
        // Füllung wie Flüssigkeit
        c.save(); c.clipPath(path)
        paint.color = 0xFF0B0F1A.toInt(); c.drawPath(path, paint)
        val frac = if (connected) max(0.05f, level / 100f * easeOut((t - 0.2f) / 1.7f)) else level / 100f
        val top = cy - 14.5f * s; val bot = cy + 14.5f * s
        val surf = bot - (bot - top) * frac
        val wa = s * (0.8f + 1.2f * b)
        path2.reset(); path2.moveTo(cx - 17 * s, bot)
        x = cx - 17 * s
        while (x <= cx + 17 * s) { path2.lineTo(x, surf + sin((x - cx) / s * 0.35f + t * 3.5f) * wa); x += 4 * d }
        path2.lineTo(cx + 17 * s, bot); path2.close()
        val f1 = mix(c1, 0xFF4A4A55.toInt(), dead * 0.6f); val f2 = mix(c2, 0xFF5A5A60.toInt(), dead * 0.6f)
        paint.shader = LinearGradient(0f, surf, 0f, bot, f2, f1, Shader.TileMode.CLAMP)
        c.drawPath(path2, paint); paint.shader = null
        c.restore()
        glowStroke(c, path, (0.6f + 0.4f * b) * (1 - dead * 0.6f))
        // Beim Abziehen bekommt das Herz einen Riss
        if (!connected && t > 0.4f) {
            val k = clamp((t - 0.4f) / 0.5f)
            path2.reset(); path2.moveTo(cx, cy - 10 * s)
            val pts = floatArrayOf(-1.5f, -6f, 1.5f, -2f, -1f, 2f, 1.5f, 6f, 0f, 12f)
            var i = 0
            while (i < pts.size && i / 2 < (pts.size / 2) * k) { path2.lineTo(cx + pts[i] * s, cy + pts[i + 1] * s); i += 2 }
            stroke.strokeWidth = 3 * d; stroke.color = a(0xFF0B0F1A.toInt(), 1f); c.drawPath(path2, stroke)
        }
        c.restore()
        drawPercent(c, cx, cy - 2 * s, s * 7f, shownLevel(t, 0.2f))
        drawLines(c, cx, cy + 20 * s + 40 * d, t)
    }

    // ===== Stil 6: Pflanze =====
    private fun drawPlant(c: Canvas, t: Float) {
        val w = width.toFloat(); val h = height.toFloat()
        val cx = w / 2; val ground = h * 0.70f
        val maxH = ground - h * 0.26f
        val grow = if (connected) level / 100f * easeOut((t - 0.2f) / 2.4f) else level / 100f
        val droop = if (connected) 0f else easeOut((t - 0.2f) / 1.6f)
        val stemH = max(0.04f, grow) * maxH
        val green1 = mix(c1, 0xFF7A5A30.toInt(), droop * 0.7f); val green2 = mix(c2, 0xFF8A6A3A.toInt(), droop * 0.7f)
        // Licht von oben
        paint.shader = RadialGradient(cx, ground - stemH, w * 0.5f, intArrayOf(a(c2, 0.18f * (1 - droop)), 0), null, Shader.TileMode.CLAMP)
        c.drawCircle(cx, ground - stemH, w * 0.5f, paint); paint.shader = null
        // Stängel
        fun sx(f: Float) = cx + sin(f * 3f + t * 1.3f) * 10 * d * f + droop * f * f * 40 * d
        path2.reset(); path2.moveTo(cx, ground)
        var f = 0f
        while (f <= 1f) { path2.lineTo(sx(f), ground - f * stemH); f += 0.04f }
        stroke.strokeWidth = 7 * d; stroke.color = a(green1, 1f); c.drawPath(path2, stroke)
        stroke.strokeWidth = 2 * d; stroke.color = a(Color.WHITE, 0.25f); c.drawPath(path2, stroke)
        // Blätter
        val leafAt = floatArrayOf(0.18f, 0.32f, 0.46f, 0.6f, 0.74f, 0.86f)
        for ((i, lf) in leafAt.withIndex()) {
            val y = ground - lf * maxH
            if (ground - y > stemH) continue
            val age = if (connected) clamp(((stemH - (ground - y)) / (maxH * 0.12f))) else 1f
            val side = if (i % 2 == 0) -1f else 1f
            val size = (34f - i * 2.5f) * d * easeOut(age)
            val ang = side * (55f + droop * 70f) + sin(t * 1.6f + i) * 6f
            val fx = lf * maxH / stemH
            c.save(); c.translate(sx(fx.coerceAtMost(1f)), y); c.rotate(ang - 90f * side + (if (side > 0) 0f else 180f))
            path.reset(); path.moveTo(0f, 0f)
            path.quadTo(size * 0.5f, -size * 0.45f, size * 1.2f, 0f); path.quadTo(size * 0.5f, size * 0.45f, 0f, 0f)
            paint.shader = LinearGradient(0f, 0f, size * 1.2f, 0f, green1, green2, Shader.TileMode.CLAMP)
            c.drawPath(path, paint); paint.shader = null
            stroke.strokeWidth = 1.2f * d; stroke.color = a(Color.WHITE, 0.3f); c.drawLine(0f, 0f, size, 0f, stroke)
            c.restore()
        }
        // Blüte ab 80 %
        if (grow >= 0.8f || mode == MODE_FULL) {
            val bloom = if (connected) easeOut((t - 2.4f) / 1f) else 1f - droop * 0.5f
            val tx = sx(1f); val ty = ground - stemH
            if (bloom > 0) {
                for (k in 0 until 8) {
                    val an = k * 45f + t * 10f
                    c.save(); c.translate(tx, ty); c.rotate(an)
                    paint.color = a(mix(c2, Color.WHITE, 0.25f), 0.9f)
                    c.drawOval(-7 * d * bloom, 0f, 7 * d * bloom, 26 * d * bloom, paint)
                    c.restore()
                }
                paint.color = c1; c.drawCircle(tx, ty, 9 * d * bloom, paint)
            }
        } else {
            paint.color = a(green2, 1f); c.drawCircle(sx(1f), ground - stemH, 5 * d, paint)
        }
        // Topf
        path.reset()
        path.moveTo(cx - 60 * d, ground); path.lineTo(cx + 60 * d, ground); path.lineTo(cx + 45 * d, ground + 62 * d); path.lineTo(cx - 45 * d, ground + 62 * d); path.close()
        paint.shader = LinearGradient(0f, ground, 0f, ground + 62 * d, 0xFF3A2A22.toInt(), 0xFF1E1612.toInt(), Shader.TileMode.CLAMP)
        c.drawPath(path, paint); paint.shader = null
        stroke.strokeWidth = 2 * d; stroke.color = a(c2, 0.5f); c.drawPath(path, stroke)
        // Glühwürmchen bzw. fallende Blätter
        if (connected && rnd.nextFloat() < 0.15f)
            parts += P(cx + rf(-120f, 120f) * d, ground, rf(-10f, 10f) * d, -rf(30f, 80f) * d, 3f, 3f, rf(1.5f, 3f) * d, c2, 6)
        if (!connected && droop > 0.2f && rnd.nextFloat() < 0.06f)
            parts += P(cx + rf(-40f, 40f) * d, ground - rf(0.2f, 0.8f) * stemH, 0f, rf(50f, 110f) * d, 4f, 4f, rf(6f, 10f) * d, green1, 10)
        drawPercent(c, cx, h * 0.14f, 58 * d, shownLevel(t, 0.2f))
        drawLines(c, cx, ground + 105 * d, t)
    }

    // ===== Gemeinsames für die neuen Stile =====
    private val rx = FloatArray(160); private val ry = FloatArray(160); private val rv = FloatArray(160)
    private fun setupRandom() { for (i in rx.indices) { rx[i] = rnd.nextFloat(); ry[i] = rnd.nextFloat(); rv[i] = rnd.nextFloat() } }
    private fun frac(v: Float) = v - kotlin.math.floor(v)
    private fun dot(c: Canvas, x: Float, y: Float, r: Float, color: Int) { paint.shader = null; paint.color = color; c.drawCircle(x, y, r, paint) }
    private fun glow(c: Canvas, x: Float, y: Float, r: Float, color: Int) {
        paint.color = Color.WHITE
        paint.shader = RadialGradient(x, y, r, intArrayOf(color, color and 0x00FFFFFF), null, Shader.TileMode.CLAMP)
        c.drawCircle(x, y, r, paint); paint.shader = null
    }

    // ===== Stil 8: Aquarium =====
    private fun drawAquarium(c: Canvas, t: Float) {
        val w = width.toFloat(); val h = height.toFloat()
        val target = level / 100f
        val f = if (connected) max(0.06f, target * easeOut((t - 0.1f) / 2f)) else target * (1f - 0.95f * easeOut((t - 0.3f) / 2.2f))
        val surf = h - h * 0.92f * f
        val amp = (6f + 14f * exp(-t)) * d
        for (layer in 0..1) {
            path.reset(); path.moveTo(0f, h)
            var x = 0f
            while (x <= w + 8 * d) {
                path.lineTo(x, surf + sin(x / (48 * d) + t * (2.2f + layer) + layer * 2f) * amp * (1f - 0.4f * layer)); x += 6 * d
            }
            path.lineTo(w, h); path.close()
            paint.color = Color.WHITE
            paint.shader = LinearGradient(0f, surf, 0f, h, a(c2, if (layer == 0) 0.35f else 0.45f), a(mix(c1, 0xFF00102A.toInt(), 0.75f), 0.9f), Shader.TileMode.CLAMP)
            c.drawPath(path, paint); paint.shader = null
        }
        // Seegras
        for (i in 0 until 9) {
            val bx = w * (i + 0.5f) / 9f + (rx[i] - 0.5f) * 30 * d
            val len = (50 + 90 * ry[i]) * d
            path.reset(); path.moveTo(bx, h)
            var k = 0.1f
            while (k <= 1f) { path.lineTo(bx + sin(t * 1.6f + i + k * 3f) * 14 * d * k, h - len * k); k += 0.1f }
            stroke.strokeWidth = 6 * d; stroke.color = a(mix(c1, c2, rv[i]), 0.45f); c.drawPath(path, stroke)
        }
        // Fische: schwimmen im Wasser, beim Abziehen schnell davon
        val colors = intArrayOf(0xFFFF8A3D.toInt(), 0xFFFFD23F.toInt(), 0xFFFF4FD8.toInt(), 0xFF4FE3FF.toInt(), 0xFFFF5A5A.toInt(), 0xFFB8F53A.toInt())
        for (i in 0 until 6) {
            val dir = if (i % 2 == 0) 1f else -1f
            val speed = (0.07f + 0.09f * rv[20 + i]) * (if (connected) 1f else 1f + 3f * easeOut(t))
            var px = frac(rx[20 + i] + t * speed)
            if (dir < 0) px = 1f - px
            val x = px * (w + 120 * d) - 60 * d
            val y = max(surf + 40 * d, h * (0.2f + 0.65f * ry[20 + i])) + sin(t * 2f + i) * 10 * d
            if (y > h - 30 * d) continue
            val s = (13 + 12 * rv[30 + i]) * d
            c.save(); c.translate(x, y); c.scale(dir, 1f)
            paint.color = colors[i]
            c.drawOval(-s, -s * 0.6f, s, s * 0.6f, paint)
            val wag = sin(t * 11f + i) * s * 0.25f
            path.reset(); path.moveTo(-s * 0.8f, 0f); path.lineTo(-s * 1.6f, -s * 0.55f + wag); path.lineTo(-s * 1.6f, s * 0.55f + wag); path.close()
            c.drawPath(path, paint)
            dot(c, s * 0.5f, -s * 0.12f, s * 0.16f, Color.WHITE); dot(c, s * 0.54f, -s * 0.12f, s * 0.09f, Color.BLACK)
            c.restore()
        }
        // Blasen
        stroke.strokeWidth = 1.4f * d
        for (i in 40 until 80) {
            val y = h - frac(ry[i] + t * (0.1f + 0.2f * rv[i])) * h
            if (y < surf + 10 * d) continue
            stroke.color = a(Color.WHITE, 0.45f)
            c.drawCircle(rx[i] * w + sin(t * 3f + i) * 5 * d, y, (2 + 5 * rv[i] * rv[i]) * d, stroke)
        }
        drawPercent(c, w / 2, h * 0.30f, min(w, h) * 0.24f, shownLevel(t, 0.1f))
        drawLines(c, w / 2, h * 0.30f + min(w, h) * 0.26f, t)
    }

    // ===== Stil 9: Rakete =====
    private fun drawRocket(c: Canvas, t: Float) {
        val w = width.toFloat(); val h = height.toFloat()
        val cx = w / 2
        val thrust = if (connected) easeOut((t - 0.3f) / 0.8f) else 1f - easeOut(t / 0.8f)
        // Sterne ziehen vorbei
        val travel = if (connected) t + 2.5f * max(0f, t - 0.8f) else (1f - exp(-t * 2f)) * 1.2f
        for (i in 0 until 90) {
            val y = frac(ry[i] + travel * (0.04f + 0.16f * rv[i])) * h
            val len = (1.5f + 26 * rv[i] * thrust) * d
            stroke.strokeWidth = (1f + 1.5f * rv[i]) * d; stroke.color = a(if (i % 7 == 0) c2 else Color.WHITE, 0.25f + 0.55f * rv[i])
            c.drawLine(rx[i] * w, y, rx[i] * w, y + len, stroke)
        }
        val base = h * 0.40f
        val y = if (connected) base + h * 0.3f * (1f - easeOut((t - 0.2f) / 1.6f)) + sin(t * 3f) * 6 * d
            else base + h * 0.18f * easeOut((t - 0.3f) / 2f) + sin(t * 2f) * 4 * d
        val x = cx + sin(t * 38f) * 1.2f * d * thrust
        val s = 62 * d
        c.save(); c.translate(x, y); if (!connected) c.rotate(16f * easeOut((t - 0.4f) / 1.5f))
        // Flamme
        if (thrust > 0.02f) {
            val len = s * (1.4f + 0.35f * sin(t * 31f) + 0.2f * rnd.nextFloat()) * thrust * (0.6f + level / 160f)
            glow(c, 0f, s + len * 0.4f, len * 0.9f, a(0xFFFF9A2E.toInt(), 0.55f * thrust))
            for ((wd, col) in listOf(0.46f to 0xFFFF6A2E.toInt(), 0.30f to 0xFFFFC83D.toInt(), 0.15f to Color.WHITE)) {
                path.reset(); path.moveTo(-s * wd, s * 0.9f)
                path.quadTo(-s * wd * 0.8f, s + len * 0.5f, 0f, s + len * (0.55f + wd))
                path.quadTo(s * wd * 0.8f, s + len * 0.5f, s * wd, s * 0.9f); path.close()
                paint.color = col; c.drawPath(path, paint)
            }
            if (connected && rnd.nextFloat() < 0.6f)
                parts += P(x + rf(-20f, 20f) * d, y + s * 1.5f, rf(-60f, 60f) * d, rf(200f, 420f) * d, 0.9f, 0.9f, rf(2f, 4f) * d, if (rnd.nextBoolean()) c1 else 0xFFFFC83D.toInt(), 6)
        } else {
            for (i in 0..4) { val p = frac(t * 0.5f + i / 5f); dot(c, sin(i * 2.3f) * 14 * d * p, s + p * s * 2f, (6 + 16 * p) * d, a(0xFF8D9AB0.toInt(), 0.4f * (1 - p))) }
        }
        // Flossen
        paint.color = c1
        for (side in intArrayOf(-1, 1)) {
            path.reset(); path.moveTo(side * s * 0.4f, s * 0.15f); path.quadTo(side * s * 1.05f, s * 0.55f, side * s * 0.9f, s * 1.15f)
            path.lineTo(side * s * 0.35f, s * 0.8f); path.close(); c.drawPath(path, paint)
        }
        // Rumpf
        path.reset(); path.moveTo(0f, -s * 1.45f)
        path.cubicTo(s * 0.75f, -s * 0.8f, s * 0.6f, s * 0.4f, s * 0.38f, s * 0.95f)
        path.lineTo(-s * 0.38f, s * 0.95f)
        path.cubicTo(-s * 0.6f, s * 0.4f, -s * 0.75f, -s * 0.8f, 0f, -s * 1.45f); path.close()
        paint.color = Color.WHITE
        paint.shader = LinearGradient(-s * 0.6f, 0f, s * 0.6f, 0f, intArrayOf(0xFF9AA8C0.toInt(), Color.WHITE, 0xFF7D8AA5.toInt()), null, Shader.TileMode.CLAMP)
        c.drawPath(path, paint); paint.shader = null
        c.save(); c.clipPath(path); paint.color = c1; c.drawRect(-s, -s * 1.5f, s, -s * 0.95f, paint); c.restore()
        // Fenster
        dot(c, 0f, -s * 0.35f, s * 0.30f, c1); dot(c, 0f, -s * 0.35f, s * 0.22f, mix(c2, 0xFF04122A.toInt(), 0.35f))
        dot(c, -s * 0.08f, -s * 0.43f, s * 0.06f, Color.WHITE)
        c.restore()
        // Tankanzeige
        val gx = w - 34 * d; val top = h * 0.22f; val bot = h * 0.58f
        val fuel = level / 100f * (if (connected) easeOut((t - 0.2f) / 1.6f) else 1f)
        for (i in 0 until 20) {
            val yy = bot - (i + 1) * (bot - top) / 20f
            rect.set(gx - 9 * d, yy + 2 * d, gx + 9 * d, yy + (bot - top) / 20f - 2 * d)
            paint.color = if (i < fuel * 20) mix(c1, c2, i / 20f) else 0x22FFFFFF
            c.drawRoundRect(rect, 3 * d, 3 * d, paint)
        }
        drawPercent(c, cx, h * 0.12f, 62 * d, shownLevel(t, 0.2f))
        drawLines(c, cx, h * 0.69f, t)
    }

    // ===== Stil 10: Matrix =====
    private val glyphs = "01ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾊﾋﾌﾍﾎ"
    private val one = CharArray(1)
    private fun drawMatrix(c: Canvas, t: Float) {
        val w = width.toFloat(); val h = height.toFloat()
        val cell = 17 * d
        val cols = (w / cell).toInt() + 1
        val slow = if (connected) 1f else 1f - easeOut(t / 2f)
        val run = if (connected) t else (1f - exp(-t * 1.5f)) / 1.5f
        small.textSize = 15 * d; small.typeface = Typeface.MONOSPACE
        for (i in 0 until cols) {
            val speed = 7f + 14f * rv[i % 160]
            val head = frac(ry[i % 160] + run * speed / 70f) * 70f - 8f
            for (j in 0 until 18) {
                val row = head.toInt() - j
                if (row < 0 || row * cell > h) continue
                one[0] = glyphs[Math.floorMod(i * 31 + row * 17 + (t * (if (j == 0) 18f else 2f) * slow).toInt() + (rv[(i + row + 200) % 160] * 40).toInt(), glyphs.length)]
                small.color = if (j == 0) a(Color.WHITE, 0.95f) else a(mix(c2, c1, j / 18f), (1f - j / 18f) * (0.35f + 0.55f * slow))
                c.drawText(one, 0, 1, i * cell + cell / 2, row * cell, small)
            }
        }
        val cx = w / 2; val cy = h * 0.40f
        glow(c, cx, cy, w * 0.55f, 0xF0000000.toInt())
        stroke.strokeWidth = 2 * d; stroke.color = a(c2, 0.8f)
        rect.set(cx - 112 * d, cy - 78 * d, cx + 112 * d, cy + 78 * d); c.drawRoundRect(rect, 10 * d, 10 * d, stroke)
        drawPercent(c, cx, cy - 14 * d, 74 * d, shownLevel(t, 0.3f))
        // Ladebalken aus Blöcken
        val lit = 16 * level / 100f * (if (connected) easeOut((t - 0.3f) / 1.6f) else 1f)
        for (i in 0 until 16) {
            paint.color = if (i < lit) mix(c1, c2, i / 16f) else 0x22FFFFFF
            c.drawRect(cx - 96 * d + i * 12 * d, cy + 44 * d, cx - 96 * d + i * 12 * d + 9 * d, cy + 60 * d, paint)
        }
        rect.set(0f, cy + 100 * d, w, cy + 200 * d)
        paint.color = 0xC0040710.toInt(); c.drawRect(rect, paint)
        drawLines(c, cx, cy + 132 * d, t)
    }

    // ===== Stil 11: Retro-Sonne =====
    private fun drawRetro(c: Canvas, t: Float) {
        val w = width.toFloat(); val h = height.toFloat()
        val cx = w / 2; val horizon = h * 0.52f; val r = w * 0.34f
        for (i in 0 until 60) dot(c, rx[i] * w, ry[i] * horizon, (0.6f + rv[i]) * d, a(Color.WHITE, 0.3f + 0.3f * sin(t * 3f + i)))
        // Sonne geht beim Laden auf, beim Abziehen unter
        val up = if (connected) easeOut((t - 0.1f) / 1.8f) * (0.35f + 0.65f * level / 100f) else (0.35f + 0.65f * level / 100f) * (1f - easeOut((t - 0.2f) / 1.8f))
        val sy = horizon + r - up * r * 1.55f
        c.save(); c.clipRect(0f, 0f, w, horizon)
        glow(c, cx, sy, r * 1.9f, a(c1, 0.35f))
        paint.color = Color.WHITE
        paint.shader = LinearGradient(0f, sy - r, 0f, sy + r, mix(c2, 0xFFFFE86A.toInt(), 0.6f), mix(c1, 0xFFFF2E88.toInt(), 0.6f), Shader.TileMode.CLAMP)
        c.drawCircle(cx, sy, r, paint); paint.shader = null
        paint.color = 0xFF040710.toInt()
        for (i in 0 until 7) {
            val p = frac(i / 7f + t * 0.12f)
            val yy = sy + p * r
            c.drawRect(cx - r, yy, cx + r, yy + (1f + 7f * p) * d, paint)
        }
        c.restore()
        // Berge
        path.reset(); path.moveTo(0f, horizon); path.lineTo(w * 0.12f, horizon - 60 * d); path.lineTo(w * 0.24f, horizon - 15 * d); path.lineTo(w * 0.34f, horizon)
        path.moveTo(w * 0.66f, horizon); path.lineTo(w * 0.8f, horizon - 75 * d); path.lineTo(w * 0.9f, horizon - 30 * d); path.lineTo(w, horizon - 55 * d); path.lineTo(w, horizon)
        paint.color = 0xFF0A0F22.toInt(); c.drawPath(path, paint)
        stroke.strokeWidth = 1.5f * d; stroke.color = a(c2, 0.8f); c.drawPath(path, stroke)
        // Neon-Gitter fährt auf einen zu
        val move = if (connected) t * 0.9f else 0.9f * (1f - exp(-t * 1.5f)) / 1.5f
        stroke.strokeWidth = 1.6f * d
        for (i in 0 until 12) {
            val p = frac(i / 12f + move)
            val yy = horizon + (h - horizon) * p * p
            stroke.color = a(c1, 0.2f + 0.7f * p); c.drawLine(0f, yy, w, yy, stroke)
        }
        stroke.color = a(c2, 0.55f)
        for (i in -8..8) c.drawLine(cx + i * w * 0.03f, horizon, cx + i * w * 0.24f, h, stroke)
        c.drawLine(0f, horizon, w, horizon, stroke)
        drawPercent(c, cx, h * 0.14f, 74 * d, shownLevel(t, 0.2f))
        paint.color = 0xD0040710.toInt(); rect.set(24 * d, horizon + 56 * d, w - 24 * d, horizon + 152 * d); c.drawRoundRect(rect, 18 * d, 18 * d, paint)
        drawLines(c, cx, horizon + 92 * d, t)
    }

    // ===== Stil 12: Warp-Tunnel =====
    private fun drawWarp(c: Canvas, t: Float) {
        val w = width.toFloat(); val h = height.toFloat()
        val cx = w / 2; val cy = h * 0.42f; val max = hypot(w, h) * 0.6f
        val run = if (connected) t * 0.55f + 0.12f * t * t.coerceAtMost(3f) else -(1f - exp(-t * 1.2f)) * 1.1f
        glow(c, cx, cy, w * 0.7f, a(c1, 0.3f))
        // Ringe
        for (i in 0 until 10) {
            val p = frac(i / 10f + run * 0.6f)
            val rr = max * p * p * p + 30 * d
            stroke.strokeWidth = (1f + 9f * p) * d; stroke.color = a(mix(c1, c2, frac(i / 3f)), p * 0.55f)
            rect.set(cx - rr, cy - rr, cx + rr, cy + rr)
            for (k in 0..2) c.drawArc(rect, t * 40f * (if (i % 2 == 0) 1 else -1) + i * 23f + k * 120f, 70f, false, stroke)
        }
        // Lichtstreifen
        for (i in 0 until 130) {
            val ang = rx[i] * 2 * PI.toFloat()
            val p = frac(ry[i] + run * (0.5f + rv[i]))
            val r0 = max * p * p; val r1 = r0 + (6f + 90f * p) * d * (if (connected) 1f else 0.4f)
            stroke.strokeWidth = (0.6f + 2.4f * p) * d; stroke.color = a(if (i % 5 == 0) Color.WHITE else mix(c2, c1, rv[i]), p)
            c.drawLine(cx + cos(ang) * r0, cy + sin(ang) * r0, cx + cos(ang) * r1, cy + sin(ang) * r1, stroke)
        }
        glow(c, cx, cy, 110 * d, 0xE6000000.toInt())
        drawPercent(c, cx, cy, 70 * d, shownLevel(t, 0.2f))
        paint.color = 0xB0040710.toInt(); rect.set(24 * d, h * 0.62f, w - 24 * d, h * 0.62f + 100 * d); c.drawRoundRect(rect, 18 * d, 18 * d, paint)
        drawLines(c, cx, h * 0.62f + 38 * d, t)
    }

    // ===== Stil 13: Weihnachtsbaum =====
    private fun drawXmas(c: Canvas, t: Float) {
        val w = width.toFloat(); val h = height.toFloat()
        val cx = w / 2; val top = h * 0.24f; val bottom = h * 0.66f; val th = bottom - top
        val half = w * 0.36f
        glow(c, cx, top + th * 0.5f, w * 0.65f, a(c1, 0.16f))
        // Schnee auf dem Boden
        paint.color = 0xFFDCE8FA.toInt(); c.drawOval(-w * 0.2f, bottom + 34 * d, w * 1.2f, bottom + 80 * d, paint)
        paint.color = 0xFF040710.toInt(); c.drawRect(0f, bottom + 62 * d, w, bottom + 90 * d, paint)
        paint.color = 0xFF5A3A22.toInt(); c.drawRect(cx - 18 * d, bottom - 4 * d, cx + 18 * d, bottom + 46 * d, paint)
        // drei Etagen Tanne
        for (i in 2 downTo 0) {
            val y0 = top + th * (i * 0.24f); val y1 = top + th * (0.46f + i * 0.27f)
            val wd = half * (0.55f + i * 0.225f)
            path.reset(); path.moveTo(cx, y0)
            path.quadTo(cx + wd * 0.35f, y0 + (y1 - y0) * 0.7f, cx + wd, y1)
            path.quadTo(cx, y1 + 22 * d, cx - wd, y1)
            path.quadTo(cx - wd * 0.35f, y0 + (y1 - y0) * 0.7f, cx, y0); path.close()
            paint.color = Color.WHITE
            paint.shader = LinearGradient(0f, y0, 0f, y1, 0xFF1F8A52.toInt(), 0xFF0B4028.toInt(), Shader.TileMode.CLAMP)
            c.drawPath(path, paint); paint.shader = null
        }
        // Lichter gehen von unten nach oben an – je voller der Akku, desto mehr
        val on = 36 * level / 100f * (if (connected) easeOut((t - 0.2f) / 1.8f) else 1f - easeOut((t - 0.2f) / 1.6f))
        val colors = intArrayOf(0xFFFF4D4D.toInt(), 0xFFFFD23F.toInt(), 0xFF4FB4FF.toInt(), 0xFFFF6FE0.toInt())
        for (i in 0 until 36) {
            val p = 1f - (i + 0.5f) / 36f
            val x = cx + sin(i * 2.4f) * half * (0.08f + 0.68f * p)
            val y = top + th * (0.1f + 0.84f * p)
            val lit = i < on
            val tw = 0.75f + 0.25f * sin(t * 5f + i * 1.7f)
            if (lit) glow(c, x, y, 15 * d, a(colors[i % 4], 0.65f * tw))
            dot(c, x, y, 4.5f * d, if (lit) mix(colors[i % 4], Color.WHITE, 0.3f * tw) else 0xFF38584A.toInt())
        }
        // Stern leuchtet, wenn voll genug
        val star = level >= 80 || mode == MODE_FULL
        val sb = if (!connected) 1f - easeOut(t) else if (star) easeOut((t - 1.6f) / 0.6f) else 0f
        if (sb > 0f) glow(c, cx, top, 60 * d * sb * (0.9f + 0.1f * sin(t * 4f)), a(0xFFFFE27A.toInt(), 0.8f * sb))
        path.reset()
        for (i in 0 until 10) {
            val ang = -PI.toFloat() / 2 + i * PI.toFloat() / 5
            val rr = if (i % 2 == 0) 22 * d else 9 * d
            if (i == 0) path.moveTo(cx + cos(ang) * rr, top + sin(ang) * rr) else path.lineTo(cx + cos(ang) * rr, top + sin(ang) * rr)
        }
        path.close()
        paint.color = mix(0xFF6A6240.toInt(), 0xFFFFE27A.toInt(), sb); c.drawPath(path, paint)
        // Geschenke
        for ((i, gx) in floatArrayOf(-0.30f, -0.17f, 0.22f).withIndex()) {
            val s = (if (i == 1) 26f else 38f) * d
            val x = cx + gx * w; val y = bottom + 48 * d
            paint.color = colors[(i * 2) % 4]; c.drawRect(x - s / 2, y - s, x + s / 2, y, paint)
            paint.color = 0xFFFFF2C4.toInt(); c.drawRect(x - s * 0.09f, y - s, x + s * 0.09f, y, paint); c.drawRect(x - s / 2, y - s * 0.62f, x + s / 2, y - s * 0.46f, paint)
        }
        // Schneeflocken
        for (i in 0 until 110) {
            val y = frac(ry[i] + t * (0.05f + 0.09f * rv[i])) * h
            dot(c, rx[i] * w + sin(t * 1.4f + i) * 12 * d, y, (1f + 2.6f * rv[i]) * d, a(Color.WHITE, 0.35f + 0.5f * rv[i]))
        }
        drawPercent(c, cx, h * 0.10f, 62 * d, shownLevel(t, 0.2f))
        drawLines(c, cx, bottom + 110 * d, t)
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
