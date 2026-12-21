package de.ladeshow

import android.animation.ValueAnimator
import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Matrix
import android.graphics.RadialGradient
import android.graphics.Shader
import android.graphics.SweepGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.graphics.Typeface
import android.text.TextPaint
import android.view.MotionEvent
import android.view.View
import android.view.animation.DecelerateInterpolator
import android.view.animation.OvershootInterpolator
import kotlin.math.abs
import kotlin.math.sin
import kotlin.random.Random

/** Zeichnet die Notch: klein um die Kamera herum, aufgeklappt als Karte. */
class NotchView(ctx: Context) : View(ctx) {
    companion object {
        val SIDES = listOf("Nichts", "Akku", "Symbole", "Wecker", "Netz", "Datum")
        val COLOR_NAMES = listOf("Auto", "Lila-Pink", "Ozean", "Gold", "Feuer", "Regenbogen", "Grün", "Weiß")
        val COLORS = arrayOf(
            intArrayOf(0, 0), intArrayOf(0xFFB44CFF.toInt(), 0xFFFF4FD8.toInt()), intArrayOf(0xFF3D7BFF.toInt(), 0xFF22E0FF.toInt()),
            intArrayOf(0xFFFFA800.toInt(), 0xFFFFE58A.toInt()), intArrayOf(0xFFFF3D2E.toInt(), 0xFFFFB13D.toInt()), intArrayOf(0, 0),
            intArrayOf(0xFF2EF59A.toInt(), 0xFFB8F53A.toInt()), intArrayOf(0xFFFFFFFF.toInt(), 0xFF9FB0C8.toInt())
        )
    }

    enum class Card { MEDIA, NOTIF, CHARGE, INFO }

    class Media(val title: String, val artist: String, val art: Bitmap?, val playing: Boolean,
                val position: Long, val duration: Long, val positionAt: Long, val speed: Float)
    class Note(val app: String, val title: String, val text: String, val icon: Bitmap?)

    /** Aktionen, die der Controller ausführt */
    var onTapPill: () -> Unit = {}
    var onPrev: () -> Unit = {}
    var onPlay: () -> Unit = {}
    var onNext: () -> Unit = {}
    var onOpen: () -> Unit = {}
    var onClose: () -> Unit = {}
    var onOutside: () -> Unit = {}

    // Maße (Pixel)
    var baseW = 300; var baseH = 90; var topSpace = 90
    /** Verschiebung der kleinen Pille von der Mitte */
    var offsetX = 0
    /** true: Fenster ist bildschirmbreit (aufgeklappt oder in Bewegung) */
    var wide = false

    var media: Media? = null
    var note: Note? = null
    var charging = false
    var level = 50
    var chargeLine = ""
    var chargeTitle = ""
    var showIdle = true
    /** Leuchtrand, Funken und Bewegung: 0 = aus, 1 = dezent, 2 = stark */
    var glowLevel = 2
    private val glow get() = glowLevel > 0
    var speed = 1f
    /** Eigene Farbe (0 = automatisch) */
    var colorChoice = 0
    var corner = 1f
    var disc = true
    var bars = true
    var showCharge = true
    /** Was links und rechts in der kleinen Pille steht */
    var leftItem = 0
    var rightItem = 0
    var icons: List<Bitmap> = emptyList()
    var alarm = ""
    var net = ""
    var ringer = ""
    /** Farben für Uhr und Ruhezustand */
    var themeA = 0xFF8B5CFF.toInt()
    var themeB = 0xFF22D3EE.toInt()
    /** Platz über der Pille für den Schein */
    var topPad = 0
    val sidePad: Int get() = dp(10f).toInt()

    var card: Card? = null
        private set
    var progress = 0f
        private set
    private var anim: ValueAnimator? = null
    private var closing = false

    private val d = resources.displayMetrics.density
    private fun dp(v: Float) = v * d

    private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val text = TextPaint(Paint.ANTI_ALIAS_FLAG)
    private val rect = RectF()
    private val clip = Path()
    private val icon = Path()
    private val stroke = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; strokeCap = Paint.Cap.ROUND }
    private val spin = Matrix()
    private var discAngle = 0f
    private var lastFrame = 0L
    private var colA = 0
    private var colB = 0
    private var colorSource: Bitmap? = null
    private var sourceColor = 0
    private class Spark(var x: Float, var y: Float, var vx: Float, var vy: Float, var life: Float, val color: Int)
    private val sparks = ArrayList<Spark>()
    private var burst = false
    private var opened = 0L
    private val hitPrev = RectF(); private val hitPlay = RectF(); private val hitNext = RectF()

    // ---------- Größen ----------
    /** Breite der kleinen Pille, je nachdem was läuft */
    fun collapsedW(): Int {
        if (media != null) return baseW + (baseH * 2.1f).toInt()
        // beide Seiten gleich breit, damit die Kamera in der Mitte bleibt
        val side = maxOf(sideWidth(leftItem), sideWidth(rightShown()))
        return baseW + (side * 2 * baseH).toInt()
    }

    private fun live() = charging && showCharge
    private fun rightShown() = if (live()) 1 else rightItem

    private fun sideWidth(item: Int): Float = when (item) {
        1 -> 1.7f
        2 -> if (icons.isEmpty()) 0f else 0.25f + 0.62f * minOf(icons.size, 3)
        3 -> if (alarm.isEmpty()) 0f else 1.8f
        4 -> if (net.isEmpty()) 0f else 1.4f
        5 -> 1.5f
        else -> 0f
    }

    val hidden: Boolean get() = card == null && media == null && !live() && !showIdle

    fun cardHeight(c: Card): Int = topSpace + dp(when (c) {
        Card.MEDIA -> 142f; Card.NOTIF -> 76f; Card.CHARGE -> 88f; Card.INFO -> 70f
    }).toInt()

    private fun cardWidth(): Int = minOf(resources.displayMetrics.widthPixels - dp(16f).toInt(), dp(400f).toInt())

    // ---------- Animation ----------
    fun expand(c: Card) {
        val open = card != null && !closing && progress > 0.9f
        card = c; closing = false
        if (open) { invalidate(); return }
        burst = true; opened = System.currentTimeMillis()
        run(1f, 380L, OvershootInterpolator(0.9f)) {}
    }

    fun collapse(done: () -> Unit) {
        if (card == null) { done(); return }
        closing = true
        run(0f, 260L, DecelerateInterpolator()) { card = null; done() }
    }

    /** Ohne Bewegung setzen (für Vorschaubilder) */
    fun jumpTo(c: Card?) { anim?.cancel(); card = c; progress = if (c == null) 0f else 1f; invalidate() }

    private fun run(to: Float, ms: Long, interp: android.view.animation.Interpolator, end: () -> Unit) {
        anim?.cancel()
        anim = ValueAnimator.ofFloat(progress, to).apply {
            duration = ms; interpolator = interp
            var cancelled = false
            addUpdateListener { progress = it.animatedValue as Float; invalidate() }
            addListener(object : android.animation.AnimatorListenerAdapter() {
                override fun onAnimationCancel(a: android.animation.Animator) { cancelled = true }
                override fun onAnimationEnd(a: android.animation.Animator) { if (!cancelled) end() }
            })
            start()
        }
    }

    // ---------- Farben ----------
    private fun hsv(hue: Float, sat: Float, v: Float) = Color.HSVToColor(floatArrayOf((hue + 360f) % 360f, sat, v))

    /** Kräftigste Farbe eines Bildes (Albumcover, App-Symbol) */
    private fun colorOf(b: Bitmap): Int {
        if (b === colorSource) return sourceColor
        var best = themeA; var score = 0.12f
        val h = FloatArray(3)
        val small = Bitmap.createScaledBitmap(b, 12, 12, true)
        for (x in 0 until 12) for (y in 0 until 12) {
            val p = small.getPixel(x, y)
            if (Color.alpha(p) < 200) continue
            Color.colorToHSV(p, h)
            val v = h[1] * h[2]
            if (v > score) { score = v; best = hsv(h[0], h[1].coerceAtLeast(0.6f), 1f) }
        }
        colorSource = b; sourceColor = best
        return best
    }

    private fun shift(c: Int, deg: Float): Int { val h = FloatArray(3); Color.colorToHSV(c, h); return hsv(h[0] + deg, h[1], h[2]) }

    private fun pickColors(k: Card?) {
        val m = media; val n = note
        when {
            k == Card.NOTIF -> { colA = n?.icon?.let { colorOf(it) } ?: themeB; colB = shift(colA, 60f) }
            k == Card.CHARGE && !charging -> { colA = 0xFFFF5A3C.toInt(); colB = 0xFFFFC04D.toInt() }
            k == Card.CHARGE || (k == null && m == null && charging) -> { colA = 0xFF2EF59A.toInt(); colB = 0xFF22C8EE.toInt() }
            (k == null || k == Card.MEDIA) && m != null -> { colA = m.art?.let { colorOf(it) } ?: themeA; colB = shift(colA, 70f) }
            else -> { colA = themeA; colB = themeB }
        }
        val disconnected = k == Card.CHARGE && !charging
        if (colorChoice == 5) { val h = time() * 40f; colA = hsv(h, 0.75f, 1f); colB = hsv(h + 80f, 0.75f, 1f) }
        else if (colorChoice > 0 && !disconnected) COLORS.getOrNull(colorChoice)?.let { colA = it[0]; colB = it[1] }
    }

    private fun alpha(color: Int, a: Float) = (color and 0x00FFFFFF) or ((a.coerceIn(0f, 1f) * (color ushr 24)).toInt() shl 24)
    private fun grad(x0: Float, x1: Float, a: Float) = LinearGradient(x0, 0f, x1, 0f, alpha(colA, a), alpha(colB, a), Shader.TileMode.CLAMP)
    private fun time() = (System.currentTimeMillis() % 1_000_000L) / 1000f

    // ---------- Zeichnen ----------
    override fun onDraw(c: Canvas) {
        if (hidden) return
        val k = card
        val p = progress
        val now = System.currentTimeMillis()
        val dt = ((now - lastFrame) / 1000f).coerceIn(0f, 0.05f); lastFrame = now
        if (media?.playing == true) discAngle = (discAngle + dt * 90f) % 360f
        pickColors(k)
        c.save(); c.translate(0f, topPad.toFloat())
        val sw = width.toFloat()
        val w0 = collapsedW().toFloat(); val h0 = baseH.toFloat()
        val w = w0 + ((if (k != null) cardWidth().toFloat() else w0) - w0) * p
        val h = h0 + ((if (k != null) cardHeight(k).toFloat() else h0) - h0) * p
        val cx = sw / 2f + if (wide) offsetX * (1f - p.coerceIn(0f, 1f)) else 0f
        rect.set(cx - w / 2, 0f, cx + w / 2, h)
        val radius = minOf(h / 2, dp(34f)) * corner
        val busy = k != null || media != null || live()
        if (glow) drawHalo(c, radius, if (busy) 1f else 0.35f)
        paint.shader = null; paint.color = Color.BLACK; paint.style = Paint.Style.FILL
        c.drawRoundRect(rect, radius, radius, paint)

        // kleiner Inhalt blendet beim Aufklappen aus
        val small = (1f - p * 3f).coerceIn(0f, 1f)
        if (small > 0f) drawCollapsed(c, cx, w, h0, small)
        val big = ((p - 0.55f) / 0.45f).coerceIn(0f, 1f)
        if (k != null && big > 0f) {
            c.save()
            clip.reset(); clip.addRoundRect(rect, radius, radius, Path.Direction.CW); c.clipPath(clip)
            val left = rect.left; val cw = rect.width()
            when (k) {
                Card.MEDIA -> drawMediaCard(c, left, cw, big)
                Card.NOTIF -> drawNoteCard(c, left, cw, big)
                Card.CHARGE -> drawChargeCard(c, left, cw, big)
                Card.INFO -> drawInfoCard(c, left, cw, big)
            }
            c.restore()
        }
        if (glow) { drawRim(c, radius, if (busy) 1f else 0.35f); drawSparks(c, dt, h) }
        c.restore()
        // Bewegung nur, wenn wirklich etwas passiert – sonst steht alles still (Akku)
        val delay = when {
            sparks.isNotEmpty() -> 16L
            k != null && glow -> 33L
            media?.playing == true -> 50L
            live() && glow -> 66L
            k == Card.INFO -> 1000L
            else -> 0L
        }
        if (delay > 0) postInvalidateDelayed(delay)
    }

    private fun sweep(a: Float): Shader {
        val g = SweepGradient(rect.centerX(), rect.centerY(),
            intArrayOf(alpha(colA, a), alpha(colB, a), alpha(colA, a * 0.25f), alpha(colB, a), alpha(colA, a)), null)
        spin.setRotate((time() * 110f * speed) % 360f, rect.centerX(), rect.centerY())
        g.setLocalMatrix(spin)
        return g
    }

    /** Weicher Schein hinter der Pille */
    private fun drawHalo(c: Canvas, radius: Float, a: Float) {
        val strong = if (glowLevel >= 2) 1f else 0.4f
        for ((wd, al) in listOf(18f to 0.07f, 12f to 0.12f, 7f to 0.2f)) {
            stroke.strokeWidth = dp(wd); stroke.shader = sweep(al * a * strong)
            c.drawRoundRect(rect, radius, radius, stroke)
        }
    }

    /** Feiner leuchtender Rand, dessen Farben im Kreis wandern */
    private fun drawRim(c: Canvas, radius: Float, a: Float) {
        stroke.strokeWidth = dp(1.6f); stroke.shader = sweep(a)
        c.drawRoundRect(rect, radius, radius, stroke)
        stroke.shader = null
    }

    /** Funken, die beim Aufklappen aus dem Rand springen */
    private fun drawSparks(c: Canvas, dt: Float, h: Float) {
        if (burst && progress > 0.35f) {
            burst = false
            repeat(if (glowLevel >= 2) 44 else 16) {
                val x = rect.left + rect.width() * Random.nextFloat()
                val side = (x - rect.centerX()) / (rect.width() / 2)
                sparks += Spark(x, h - dp(6f), side * dp(90f) + (Random.nextFloat() - 0.5f) * dp(60f),
                    dp(20f) + Random.nextFloat() * dp(110f), 0.35f + Random.nextFloat() * 0.45f, if (it % 2 == 0) colA else colB)
            }
        }
        val i = sparks.iterator()
        while (i.hasNext()) {
            val s = i.next()
            s.life -= dt
            if (s.life <= 0) { i.remove(); continue }
            s.x += s.vx * dt; s.y += s.vy * dt; s.vy += dp(60f) * dt
            paint.color = alpha(s.color, s.life * 2.5f)
            c.drawCircle(s.x, s.y, dp(1f) + dp(1.6f) * s.life, paint)
        }
    }

    private fun drawCollapsed(c: Canvas, cx: Float, w: Float, h: Float, a: Float) {
        val m = media
        val pad = h * 0.13f
        val s = h - pad * 2
        val left = cx - w / 2 + pad * 1.8f; val right = cx + w / 2 - pad * 1.8f
        if (m != null) {
            if (disc) drawDisc(c, m.art, left + s / 2, h / 2, s / 2, a) else drawArt(c, m.art, left, pad, s, s * 0.28f, a)
            if (bars) drawBars(c, right - s * 0.95f, h / 2, s * 0.95f, s * 0.8f, 5, m.playing, a)
            return
        }
        drawSide(c, leftItem, left, h, false, a)
        drawSide(c, rightShown(), right, h, true, a)
    }

    /** Ein Feld links oder rechts neben der Kamera */
    private fun drawSide(c: Canvas, item: Int, edge: Float, h: Float, atRight: Boolean, a: Float) {
        val size = h * 0.4f
        val y = h / 2 + size * 0.36f
        fun label(s: String, x: Float, color: Int) {
            text.typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL); text.shader = null
            text.textSize = size; text.textAlign = Paint.Align.LEFT; text.color = alpha(color, a)
            c.drawText(s, x, y, text)
        }
        fun startFor(width: Float) = if (atRight) edge - width else edge
        text.typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL); text.textSize = size
        when (item) {
            1 -> {
                val s = "$level %"
                val iw = h * 0.42f
                val x = startFor(iw + h * 0.12f + text.measureText(s))
                if (live()) {
                    val pulse = 0.5f + 0.5f * sin(time() * 4f)
                    if (glow) glowDot(c, x + iw / 2, h / 2, h * 0.55f, colA, a * (0.25f + 0.35f * pulse))
                    drawBolt(c, x + iw / 2, h / 2, h * 0.62f, alpha(colA, a))
                    label(s, x + iw + h * 0.12f, colA)
                } else {
                    val col = if (level <= 20) 0xFFFF6A5A.toInt() else Color.WHITE
                    val bh = h * 0.26f
                    stroke.shader = null; stroke.strokeWidth = dp(1.2f); stroke.color = alpha(col, a * 0.8f)
                    c.drawRoundRect(x, h / 2 - bh / 2, x + iw, h / 2 + bh / 2, dp(2f), dp(2f), stroke)
                    paint.color = alpha(col, a)
                    c.drawRect(x + dp(2f), h / 2 - bh / 2 + dp(2f), x + dp(2f) + (iw - dp(4f)) * level / 100f, h / 2 + bh / 2 - dp(2f), paint)
                    c.drawRect(x + iw + dp(1f), h / 2 - bh / 5, x + iw + dp(2.5f), h / 2 + bh / 5, paint)
                    label(s, x + iw + h * 0.12f, col)
                }
            }
            2 -> {
                val shown = icons.take(3)
                if (shown.isEmpty()) return
                val is_ = h * 0.5f; val gap = h * 0.12f
                var x = startFor(shown.size * is_ + (shown.size - 1) * gap)
                for (b in shown) {
                    paint.color = alpha(Color.WHITE, a); paint.isFilterBitmap = true
                    c.drawBitmap(b, null, RectF(x, h / 2 - is_ / 2, x + is_, h / 2 + is_ / 2), paint)
                    x += is_ + gap
                }
            }
            3 -> if (alarm.isNotEmpty()) label("⏰ $alarm", startFor(text.measureText("⏰ $alarm")), Color.WHITE)
            4 -> if (net.isNotEmpty()) label(net, startFor(text.measureText(net)), colA)
            5 -> {
                val s = java.text.SimpleDateFormat("EE d.", java.util.Locale.GERMANY).format(java.util.Date())
                label(s, startFor(text.measureText(s)), Color.WHITE)
            }
        }
    }

    private fun glowDot(c: Canvas, x: Float, y: Float, r: Float, color: Int, a: Float) {
        paint.color = Color.WHITE
        paint.shader = RadialGradient(x, y, r, alpha(color, a), alpha(color, 0f), Shader.TileMode.CLAMP)
        c.drawCircle(x, y, r, paint); paint.shader = null
    }

    /** Albumcover als drehende Schallplatte */
    private fun drawDisc(c: Canvas, b: Bitmap?, x: Float, y: Float, r: Float, a: Float) {
        c.save(); c.rotate(discAngle, x, y)
        drawArt(c, b, x - r, y - r, r * 2, r, a)
        stroke.shader = null; stroke.strokeWidth = r * 0.05f; stroke.color = alpha(0x55FFFFFF, a)
        c.drawCircle(x, y, r * 0.68f, stroke)
        c.drawArc(x - r * 0.84f, y - r * 0.84f, x + r * 0.84f, y + r * 0.84f, -30f, 70f, false, stroke)
        paint.color = alpha(Color.BLACK, a); c.drawCircle(x, y, r * 0.2f, paint)
        paint.color = alpha(colA, a); c.drawCircle(x, y, r * 0.07f, paint)
        c.restore()
    }

    /** Hüpfende Balken in den Farben des Covers */
    private fun drawBars(c: Canvas, x: Float, cy: Float, w: Float, h: Float, n: Int, playing: Boolean, a: Float) {
        val t = time()
        val step = w / n; val bw = step * 0.6f
        paint.color = Color.WHITE; paint.shader = grad(x, x + w, a)
        for (i in 0 until n) {
            val f = if (playing) 0.25f + 0.75f * abs(sin(t * (4.6f + (i % 4) * 1.3f) + i * 1.9f)) else 0.16f
            val bh = h * f
            c.drawRoundRect(x + i * step, cy - bh / 2, x + i * step + bw, cy + bh / 2, bw / 2, bw / 2, paint)
        }
        paint.shader = null
    }

    private fun drawArt(c: Canvas, b: Bitmap?, x: Float, y: Float, s: Float, r: Float, a: Float) {
        val dst = RectF(x, y, x + s, y + s)
        if (b != null) {
            c.save()
            val p = Path(); p.addRoundRect(dst, r, r, Path.Direction.CW); c.clipPath(p)
            paint.color = alpha(Color.WHITE, a); paint.isFilterBitmap = true
            c.drawBitmap(b, null, dst, paint)
            c.restore()
        } else {
            paint.color = alpha(0xFF2A3345.toInt(), a); c.drawRoundRect(dst, r, r, paint)
            text.textAlign = Paint.Align.CENTER; text.textSize = s * 0.55f; text.color = alpha(Color.WHITE, a)
            c.drawText("♪", dst.centerX(), dst.centerY() + s * 0.19f, text)
        }
    }

    private fun drawBolt(c: Canvas, x: Float, y: Float, s: Float, color: Int) {
        icon.reset()
        icon.moveTo(x + s * 0.08f, y - s * 0.5f); icon.lineTo(x - s * 0.3f, y + s * 0.08f); icon.lineTo(x - s * 0.02f, y + s * 0.08f)
        icon.lineTo(x - s * 0.1f, y + s * 0.5f); icon.lineTo(x + s * 0.3f, y - s * 0.1f); icon.lineTo(x + s * 0.02f, y - s * 0.1f); icon.close()
        paint.color = color; paint.style = Paint.Style.FILL
        c.drawPath(icon, paint)
    }

    private fun line(c: Canvas, s: String, x: Float, y: Float, max: Float, size: Float, color: Int, bold: Boolean = false, align: Paint.Align = Paint.Align.LEFT) {
        text.typeface = Typeface.create(if (bold) "sans-serif-medium" else "sans-serif", Typeface.NORMAL)
        text.textSize = size; text.color = color; text.textAlign = align
        // zu lange Texte mit „…“ abschneiden
        val shown = if (text.measureText(s) <= max) s
            else s.take(text.breakText(s, true, (max - text.measureText("…")).coerceAtLeast(0f), null)).trimEnd() + "…"
        c.drawText(shown, x, y, text)
    }

    private fun drawMediaCard(c: Canvas, left: Float, w: Float, a: Float) {
        val m = media ?: return
        val x = left + dp(20f); val top = topSpace.toFloat()
        // Cover stark vergrößert und weichgezeichnet als Hintergrund
        val art = m.art
        if (art != null) {
            paint.color = alpha(Color.WHITE, a * 0.45f); paint.isFilterBitmap = true
            c.drawBitmap(Bitmap.createScaledBitmap(art, 6, 6, true), null, rect, paint)
            paint.color = Color.WHITE
            paint.shader = LinearGradient(0f, 0f, 0f, rect.bottom, alpha(0xFF000000.toInt(), 1f), alpha(0x80000000.toInt(), a), Shader.TileMode.CLAMP)
            c.drawRect(rect, paint); paint.shader = null
        }
        if (disc) drawDisc(c, m.art, x + dp(28f), top + dp(26f), dp(30f), a)
        else drawArt(c, m.art, x, top - dp(2f), dp(58f), dp(12f), a)
        val tx = x + dp(72f); val max = w - dp(160f)
        line(c, m.title, tx, top + dp(22f), max, dp(16f), alpha(Color.WHITE, a), true)
        line(c, m.artist, tx, top + dp(44f), max, dp(14f), alpha(0xFFB9C2D3.toInt(), a))
        if (bars) drawBars(c, left + w - dp(62f), top + dp(26f), dp(42f), dp(34f), 7, m.playing, a)
        // Fortschritt mit Leuchtpunkt
        val py = top + dp(68f); val px0 = x; val px1 = left + w - dp(20f)
        if (m.duration > 0) {
            var pos = m.position
            if (m.playing) pos += ((android.os.SystemClock.elapsedRealtime() - m.positionAt) * m.speed).toLong()
            val f = (pos.toFloat() / m.duration).coerceIn(0f, 1f)
            paint.color = alpha(0x40FFFFFF, a); c.drawRoundRect(px0, py, px1, py + dp(5f), dp(3f), dp(3f), paint)
            val knob = px0 + (px1 - px0) * f
            paint.color = Color.WHITE; paint.shader = grad(px0, px1, a); c.drawRoundRect(px0, py, knob, py + dp(5f), dp(3f), dp(3f), paint); paint.shader = null
            glowDot(c, knob, py + dp(2.5f), dp(12f), colB, a)
            paint.color = alpha(Color.WHITE, a); c.drawCircle(knob, py + dp(2.5f), dp(4.5f), paint)
        }
        // Knöpfe
        val cy = top + dp(108f); val mid = left + w / 2; val gap = dp(76f)
        hitPrev.set(mid - gap - dp(30f), cy - dp(28f), mid - gap + dp(30f), cy + dp(28f))
        hitPlay.set(mid - dp(30f), cy - dp(28f), mid + dp(30f), cy + dp(28f))
        hitNext.set(mid + gap - dp(30f), cy - dp(28f), mid + gap + dp(30f), cy + dp(28f))
        fun tri(x0: Float, dir: Int, s: Float) {
            icon.reset(); icon.moveTo(x0, cy - s); icon.lineTo(x0 + dir * s * 1.5f, cy); icon.lineTo(x0, cy + s); icon.close()
            c.drawPath(icon, paint)
        }
        glowDot(c, mid, cy, dp(40f), colA, a * 0.6f)
        paint.color = Color.WHITE; paint.shader = grad(mid - dp(24f), mid + dp(24f), a)
        c.drawCircle(mid, cy, dp(24f), paint); paint.shader = null
        paint.color = alpha(Color.BLACK, a)
        if (m.playing) {
            c.drawRoundRect(mid - dp(8f), cy - dp(10f), mid - dp(2.5f), cy + dp(10f), dp(2f), dp(2f), paint)
            c.drawRoundRect(mid + dp(2.5f), cy - dp(10f), mid + dp(8f), cy + dp(10f), dp(2f), dp(2f), paint)
        } else tri(mid - dp(6f), 1, dp(10f))
        paint.color = alpha(Color.WHITE, a)
        tri(mid + gap - dp(11f), 1, dp(9f)); tri(mid + gap + dp(1f), 1, dp(9f))
        tri(mid - gap + dp(11f), -1, dp(9f)); tri(mid - gap - dp(1f), -1, dp(9f))
    }

    private fun drawNoteCard(c: Canvas, left: Float, w: Float, a: Float) {
        val n = note ?: return
        val x = left + dp(20f); val top = topSpace.toFloat()
        val icx = x + dp(21f); val icy = top + dp(29f)
        glowDot(c, icx, icy, dp(54f), colA, a * 0.45f)
        // zwei Ringe, die sich vom Symbol ausbreiten
        if (glow) for (i in 0..1) {
            val f = (time() * 0.8f + i * 0.5f) % 1f
            stroke.shader = null; stroke.strokeWidth = dp(1.5f); stroke.color = alpha(colA, a * (1f - f))
            c.drawCircle(icx, icy, dp(22f) + dp(18f) * f, stroke)
        }
        val ic = n.icon
        if (ic != null) drawArt(c, ic, x, top + dp(8f), dp(42f), dp(11f), a)
        else { paint.color = Color.WHITE; paint.shader = grad(x, x + dp(42f), a); c.drawCircle(icx, icy, dp(21f), paint); paint.shader = null }
        // Text gleitet herein
        val slide = (1f - a) * dp(30f)
        val tx = x + dp(56f) + slide; val max = w - dp(96f)
        line(c, n.app, tx, top + dp(14f), max, dp(12f), alpha(colA, a), true)
        line(c, n.title, tx, top + dp(36f), max, dp(16f), alpha(Color.WHITE, a), true)
        line(c, n.text.replace('\n', ' '), tx, top + dp(58f), max, dp(14f), alpha(0xFFB9C2D3.toInt(), a))
    }

    private fun drawChargeCard(c: Canvas, left: Float, w: Float, a: Float) {
        val top = topSpace.toFloat()
        val t = time()
        glowDot(c, left + dp(36f), top + dp(24f), dp(44f), colA, a * (0.35f + 0.3f * sin(t * 6f)))
        drawBolt(c, left + dp(36f), top + dp(24f), dp(36f) * (1f + 0.07f * sin(t * 6f)), alpha(colA, a))
        line(c, chargeTitle, left + dp(64f), top + dp(20f), w - dp(170f), dp(16f), alpha(Color.WHITE, a), true)
        line(c, chargeLine, left + dp(64f), top + dp(42f), w - dp(170f), dp(13f), alpha(0xFFB9C2D3.toInt(), a))
        text.typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
        text.textSize = dp(32f); text.textAlign = Paint.Align.RIGHT; text.color = Color.WHITE
        text.shader = grad(left + w - dp(110f), left + w - dp(20f), a)
        c.drawText("$level %", left + w - dp(20f), top + dp(36f), text); text.shader = null
        // Balken wie ein Rohr voll Flüssigkeit, mit Wellen und Blasen
        val x0 = left + dp(20f); val x1 = left + w - dp(20f); val y0 = top + dp(56f); val y1 = y0 + dp(20f)
        val tube = Path().apply { addRoundRect(x0, y0, x1, y1, dp(10f), dp(10f), Path.Direction.CW) }
        paint.color = alpha(0xFF1B2130.toInt(), a); c.drawPath(tube, paint)
        c.save(); c.clipPath(tube)
        val fill = x0 + (x1 - x0) * (level / 100f) * a.coerceIn(0f, 1f)
        val wave = Path().apply {
            moveTo(x0, y0)
            var y = y0
            while (y <= y1) { lineTo(fill + sin(y / dp(3f) + t * 7f) * dp(3f), y); y += dp(2f) }
            lineTo(x0, y1); close()
        }
        paint.color = Color.WHITE; paint.shader = grad(x0, x1, a); c.drawPath(wave, paint); paint.shader = null
        paint.color = alpha(0x90FFFFFF.toInt(), a)
        for (i in 0 until 9) {
            val f = (t * (0.18f + (i % 3) * 0.09f) + i * 0.137f) % 1f
            val bx = x0 + (fill - x0) * f
            c.drawCircle(bx, y0 + dp(5f) + (i * 7 % 10) * dp(1.1f) + sin(t * 3f + i) * dp(2f), dp(1.2f) + (i % 3) * dp(0.6f), paint)
        }
        paint.color = alpha(0x30FFFFFF, a); c.drawRoundRect(x0 + dp(6f), y0 + dp(3f), x1 - dp(6f), y0 + dp(7f), dp(2f), dp(2f), paint)
        c.restore()
    }

    private fun drawInfoCard(c: Canvas, left: Float, w: Float, a: Float) {
        val top = topSpace.toFloat()
        val now = java.util.Date()
        val time = java.text.SimpleDateFormat("HH:mm", java.util.Locale.GERMANY).format(now)
        val date = java.text.SimpleDateFormat("EEEE, d. MMMM", java.util.Locale.GERMANY).format(now)
        text.typeface = Typeface.create("sans-serif-light", Typeface.NORMAL)
        text.textSize = dp(40f); text.textAlign = Paint.Align.LEFT; text.color = Color.WHITE
        text.shader = grad(left + dp(22f), left + dp(150f), a)
        c.drawText(time, left + dp(22f), top + dp(46f), text); text.shader = null
        // Akku als Ring
        val rx = left + w - dp(44f); val ry = top + dp(30f); val r = dp(24f)
        stroke.shader = null; stroke.strokeWidth = dp(5f); stroke.color = alpha(0x30FFFFFF, a); c.drawCircle(rx, ry, r, stroke)
        stroke.color = Color.WHITE; stroke.shader = grad(rx - r, rx + r, a)
        c.drawArc(rx - r, ry - r, rx + r, ry + r, -90f, level * 3.6f, false, stroke); stroke.shader = null
        line(c, "$level", rx, ry + dp(5f), r * 2, dp(14f), alpha(Color.WHITE, a), true, Paint.Align.CENTER)
        line(c, date, rx - r - dp(14f), top + dp(28f), w - dp(230f), dp(14f), alpha(0xFFB9C2D3.toInt(), a), false, Paint.Align.RIGHT)
        val extras = listOf(if (charging) "⚡ lädt" else "", net, ringer, if (alarm.isNotEmpty()) "⏰ $alarm" else "").filter { it.isNotEmpty() }
        line(c, extras.joinToString(" · ").ifEmpty { "Akku" }, rx - r - dp(14f), top + dp(48f), w - dp(230f), dp(13f), alpha(colB, a), true, Paint.Align.RIGHT)
    }

    // ---------- Antippen und Wischen ----------
    private var downY = 0f
    private var downX = 0f

    override fun onTouchEvent(ev: MotionEvent): Boolean {
        val e = MotionEvent.obtain(ev).apply { offsetLocation(0f, -topPad.toFloat()) }
        when (e.actionMasked) {
            MotionEvent.ACTION_OUTSIDE -> { onOutside(); return false }
            MotionEvent.ACTION_DOWN -> { downX = e.x; downY = e.y; return true }
            MotionEvent.ACTION_UP -> {
                val dy = e.y - downY
                if (card != null && dy < -dp(16f)) { onClose(); return true }
                if (abs(dy) > dp(24f) || abs(e.x - downX) > dp(24f)) return true
                when (card) {
                    null -> onTapPill()
                    Card.MEDIA -> when {
                        hitPrev.contains(e.x, e.y) -> onPrev()
                        hitPlay.contains(e.x, e.y) -> onPlay()
                        hitNext.contains(e.x, e.y) -> onNext()
                        rect.contains(e.x, e.y) -> onOpen()
                        else -> onClose()
                    }
                    Card.NOTIF -> if (rect.contains(e.x, e.y)) onOpen() else onClose()
                    else -> onClose()
                }
                return true
            }
        }
        return true
    }
}
