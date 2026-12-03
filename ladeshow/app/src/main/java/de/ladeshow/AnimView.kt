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
 * Zeichnet die Lade-Animation selbst (ohne Bibliotheken), drei Stile:
 * 0 = Energie-Kugel, 1 = Blitz, 2 = Neon-Ring. Jeweils eine Variante fürs
 * Anschließen (grün/türkis, Energie fließt hinein) und fürs Abziehen (orange/rot, Energie entweicht).
 */
class AnimView(ctx: Context) : View(ctx) {
    var onDone: (() -> Unit)? = null

    private var style = 0
    private var connected = true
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

    fun play(style: Int, connected: Boolean, level: Int, line1: String, line2: String, seconds: Int = 7) {
        this.style = style; this.connected = connected; this.level = level
        this.line1 = line1; this.line2 = line2
        duration = if (connected) seconds * 1000L else max(2800L, seconds * 500L)
        portArcT = -1f; portArcs.clear()
        startAt = SystemClock.uptimeMillis(); lastFrame = startAt
        parts.clear(); arcs.clear(); bursted = false; lastArcs = -1f
        alpha = 0f
        if (!running) { running = true; postOnAnimation(tick) }
        invalidate()
    }

    fun stop() { running = false; removeCallbacks(tick) }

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
    private val c1 get() = when {
        !connected -> 0xFFFF4D3D.toInt()
        level < 20 -> 0xFFFF7A3D.toInt()
        level < 50 -> 0xFFB8F53A.toInt()
        else -> 0xFF2EF59A.toInt()
    }
    private val c2 get() = when {
        !connected -> 0xFFFFB547.toInt()
        level < 20 -> 0xFFFFD23F.toInt()
        level < 50 -> 0xFF2EE6A8.toInt()
        else -> 0xFF22C8EE.toInt()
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
        c.drawColor(0xF2040710.toInt())
        paint.color = Color.WHITE
        when (style) {
            1 -> drawBolt(c, t)
            2 -> drawRing(c, t)
            else -> drawOrb(c, t)
        }
        drawPort(c, t)
        stepParticles(c, dt)
    }

    private fun shownLevel(t: Float, delay: Float): Int =
        if (connected) (level * easeOut((t - delay) / 1.5f)).toInt() else level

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
                for (arc in arcs) {
                    stroke.strokeWidth = 6 * d; stroke.color = a(c2, 0.25f); c.drawPath(arc, stroke)
                    stroke.strokeWidth = 1.6f * d; stroke.color = a(Color.WHITE, rf(0.5f, 1f)); c.drawPath(arc, stroke)
                }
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
    private val portArcs = ArrayList<Path>()
    private var portArcT = -1f

    private fun drawPort(c: Canvas, t: Float) {
        val cx = width / 2f; val by = height.toFloat()
        val on = if (connected) clamp(t / 0.3f) else 1f - easeOut(t / 1.1f)
        val flick = if (!connected && rnd.nextFloat() < 0.3f) 0.3f else 1f
        val pulse = 0.75f + 0.25f * sin(t * 7f)
        val k = on * flick
        if (k <= 0.01f) return
        // Leuchten an der Buchse
        paint.shader = RadialGradient(cx, by, 150 * d, intArrayOf(a(c2, 0.55f * k * pulse), a(c1, 0.18f * k), 0), floatArrayOf(0f, 0.45f, 1f), Shader.TileMode.CLAMP)
        c.drawCircle(cx, by, 150 * d, paint); paint.shader = null
        // die Buchse selbst
        rect.set(cx - 22 * d, by - 16 * d, cx + 22 * d, by - 3 * d)
        stroke.strokeWidth = 5 * d; stroke.color = a(c2, 0.3f * k); c.drawRoundRect(rect, 6.5f * d, 6.5f * d, stroke)
        stroke.strokeWidth = 2 * d; stroke.color = a(Color.WHITE, 0.9f * k); c.drawRoundRect(rect, 6.5f * d, 6.5f * d, stroke)
        // kleine Entladungen rund um die Buchse
        if (t - portArcT > 0.09f) {
            portArcT = t; portArcs.clear()
            repeat(if (connected) 2 else 3) {
                val sx = cx + rf(-20f, 20f) * d; val sy = by - rf(4f, 16f) * d
                val ang = rf(-PI.toFloat() * 0.95f, -PI.toFloat() * 0.05f); val len = rf(22f, 55f) * d
                portArcs += jagged(sx, sy, sx + cos(ang) * len, sy + sin(ang) * len, 5, 6 * d)
            }
        }
        for (p in portArcs) {
            stroke.strokeWidth = 5 * d; stroke.color = a(c2, 0.25f * k); c.drawPath(p, stroke)
            stroke.strokeWidth = 1.4f * d; stroke.color = a(Color.WHITE, rf(0.5f, 1f) * k); c.drawPath(p, stroke)
        }
        if (connected) {
            // Strom fließt nach oben: Pfeile und Pünktchen
            for (i in 0..2) {
                val p = ((t * 0.9f + i / 3f) % 1f)
                val y = by - 26 * d - p * 130 * d
                val al = k * (1 - p) * (if (p < 0.15f) p / 0.15f else 1f)
                stroke.strokeWidth = 3 * d; stroke.color = a(if (i % 2 == 0) c2 else c1, al)
                c.drawLine(cx - 16 * d, y + 9 * d, cx, y, stroke); c.drawLine(cx, y, cx + 16 * d, y + 9 * d, stroke)
            }
            if (rnd.nextFloat() < 0.6f) parts += P(cx + rf(-14f, 14f) * d, by - 14 * d, 0f, -rf(120f, 260f) * d, 0.8f, 0.8f, rf(1.5f, 3f) * d, if (rnd.nextBoolean()) c1 else c2, 6)
        } else if (t < 0.05f && parts.none { it.kind == 5 && it.y > by - 40 * d }) {
            // Abziehen: Funken springen aus der Buchse
            repeat(35) { parts += P(cx + rf(-15f, 15f) * d, by - 10 * d, rf(-260f, 260f) * d, -rf(200f, 650f) * d, rf(0.6f, 1.3f), 1.3f, rf(1.5f, 3f) * d, if (rnd.nextBoolean()) c1 else c2, 5) }
        }
    }

    private fun jagged(x0: Float, y0: Float, x1: Float, y1: Float, n: Int, jit: Float): Path {
        val p = Path(); p.moveTo(x0, y0)
        val ang = atan2(y1 - y0, x1 - x0)
        for (i in 1..n) {
            val f = i / n.toFloat(); val j = if (i == n) 0f else rf(-jit, jit)
            p.lineTo(x0 + (x1 - x0) * f - sin(ang) * j, y0 + (y1 - y0) * f + cos(ang) * j)
        }
        return p
    }

    // ---------- Teilchen ----------
    private fun stepParticles(c: Canvas, dt: Float) {
        val it = parts.iterator()
        while (it.hasNext()) {
            val p = it.next()
            p.life -= dt
            if (p.life <= 0f || p.y > height + 50 || p.y < -200 || p.x < -200 || p.x > width + 200) { it.remove(); continue }
            p.x += p.vx * dt; p.y += p.vy * dt
            when (p.kind) {
                3, 7 -> { p.vx *= 0.97f; p.vy *= 0.97f }
                6 -> { p.vx = sin(p.life * 14f + p.size) * 40 * d }
                4 -> { p.vy += 500 * d * dt; p.vx *= 0.985f }
                5 -> { p.vy += 900 * d * dt }
            }
            if (p.kind == 1) continue // Blasen zeichnet die Kugel selbst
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

    override fun onDetachedFromWindow() { stop(); super.onDetachedFromWindow() }
}
