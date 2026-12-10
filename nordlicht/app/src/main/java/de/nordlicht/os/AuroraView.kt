package de.nordlicht.os

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BlendMode
import android.graphics.Canvas
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RadialGradient
import android.graphics.Shader
import android.os.SystemClock
import android.view.View
import kotlin.math.PI
import kotlin.math.max
import kotlin.math.sin
import kotlin.random.Random

/**
 * Der lebende Hintergrund von Nordlicht OS: Himmel mit Sternen und
 * langsam wehenden Lichtbändern. Läuft nur, solange er sichtbar ist.
 */
class AuroraView(ctx: Context) : View(ctx) {

    var theme: NordTheme = NordTheme.current(ctx)
        set(v) { field = v; skyShader = null; bgPath = null; bgBmp = null; invalidate() }
    var animate = true
    var showStars = true
    /** 0…1 – lässt das Licht kurz aufleuchten (Entsperren, Start) */
    var energy = 0f
        set(v) { field = v; invalidate() }
    /** 0…1 – dunkelt ab, z. B. wenn ein Bereich darüber offen ist */
    var dim = 0f
        set(v) { field = v; invalidate() }

    private var running = false
    private var skyShader: Shader? = null
    private var rayShader: Shader? = null
    private val skyPaint = Paint()
    private val bandPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { blendMode = BlendMode.PLUS }
    private val glowPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { blendMode = BlendMode.PLUS }
    private val starPaint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val dimPaint = Paint()
    private val stars = Array(140) { floatArrayOf(Random.nextFloat(), Random.nextFloat() * 0.75f, Random.nextFloat(), 0.6f + Random.nextFloat() * 1.6f) }
    private val start = SystemClock.uptimeMillis()
    private var lastFrame = 0L

    private val imgPaint = Paint(Paint.FILTER_BITMAP_FLAG)
    private var bgPath: String? = null
    private var bgBmp: android.graphics.Bitmap? = null
    private fun bg(path: String, w: Int, h: Int): android.graphics.Bitmap? {
        if (path == bgPath) return bgBmp
        bgPath = path
        bgBmp = try {
            val o = android.graphics.BitmapFactory.Options().apply { inJustDecodeBounds = true }
            android.graphics.BitmapFactory.decodeFile(path, o)
            var sample = 1
            while (o.outWidth / (sample * 2) >= maxOf(w, 720) && o.outHeight / (sample * 2) >= maxOf(h, 1280)) sample *= 2
            android.graphics.BitmapFactory.decodeFile(path, android.graphics.BitmapFactory.Options().apply { inSampleSize = sample })
        } catch (_: Exception) { null }
        return bgBmp
    }

    fun startAnim() { running = true; invalidate() }
    fun stopAnim() { running = false }

    override fun onSizeChanged(w: Int, h: Int, ow: Int, oh: Int) { skyShader = null }

    override fun onDraw(c: Canvas) {
        val t = if (animate) (SystemClock.uptimeMillis() - start) / 1000f else 12f
        paint(c, width.toFloat(), height.toFloat(), t)
        if (running && animate && isShown) {
            // etwa 30 Bilder pro Sekunde reichen für ruhiges Licht und schonen den Akku
            val now = SystemClock.uptimeMillis()
            val wait = max(0L, 33L - (now - lastFrame))
            lastFrame = now + wait
            postInvalidateDelayed(wait)
        }
    }

    fun paint(c: Canvas, w: Float, h: Float, t: Float) {
        if (skyShader == null) skyShader = LinearGradient(0f, 0f, 0f, h, theme.skyTop, theme.skyBottom, Shader.TileMode.CLAMP)
        skyPaint.shader = skyShader
        c.drawRect(0f, 0f, w, h, skyPaint)
        val photo = theme.image?.let { bg(it, w.toInt(), h.toInt()) }
        if (photo != null) {
            // Bild füllend (mittig zugeschnitten), leicht abgedunkelt, damit Schrift lesbar bleibt
            val sc = maxOf(w / photo.width, h / photo.height)
            val dw = photo.width * sc; val dh = photo.height * sc
            c.drawBitmap(photo, null, android.graphics.RectF((w - dw) / 2, (h - dh) / 2, (w + dw) / 2, (h + dh) / 2), imgPaint)
            dimPaint.color = 0x59000000; c.drawRect(0f, 0f, w, h, dimPaint)
        }
        if (!theme.rays) { if (dim > 0f) { dimPaint.color = Nord.alpha(0xFF000000.toInt(), (dim * 150).toInt()); c.drawRect(0f, 0f, w, h, dimPaint) }; return }

        if (showStars && photo == null) {
            for (s in stars) {
                val tw = 0.45f + 0.55f * (0.5f + 0.5f * sin(t * (0.6f + s[2] * 1.8f) + s[2] * 20f))
                starPaint.color = Nord.alpha(0xFFFFFFFF.toInt(), (tw * 200 * (0.4f + s[2] * 0.6f)).toInt())
                c.drawCircle(s[0] * w, s[1] * h, s[3] * resources.displayMetrics.density * 0.6f, starPaint)
            }
        }

        val lights = theme.lights
        val boost = 1f + energy * 1.4f
        // weiche Leuchtflecken
        for (i in lights.indices) {
            val cx = w * (0.2f + 0.6f * (0.5f + 0.5f * sin(t * 0.05f * (i + 1) + i * 1.7f)))
            val cy = h * (0.22f + 0.18f * sin(t * 0.04f * (i + 2) + i))
            val r = w * (0.55f + 0.15f * sin(t * 0.07f + i))
            glowPaint.shader = RadialGradient(cx, cy, r, Nord.alpha(lights[i], (34 * boost).toInt().coerceAtMost(255)), 0, Shader.TileMode.CLAMP)
            c.drawCircle(cx, cy, r, glowPaint)
        }
        // wehende Lichtvorhänge aus feinen senkrechten Strahlen
        if (rayShader == null) rayShader = LinearGradient(0f, 0f, 0f, 1000f,
            intArrayOf(0, 0x55FFFFFF, 0xFFFFFFFF.toInt(), 0x66FFFFFF, 0), floatArrayOf(0f, 0.18f, 0.32f, 0.7f, 1f), Shader.TileMode.CLAMP)
        bandPaint.shader = rayShader
        val rays = 70
        val sw = w / rays
        for (b in 0 until 3) {
            val col = lights[b % lights.size]
            bandPaint.colorFilter = android.graphics.PorterDuffColorFilter(col, android.graphics.PorterDuff.Mode.MULTIPLY)
            val base = h * (0.10f + b * 0.07f)
            val amp = h * (0.06f + 0.02f * b)
            for (k in 0 until rays) {
                val u = k / rays.toFloat()
                val y = base + amp * sin(u * 2f * PI.toFloat() * (1.1f + b * 0.3f) + t * (0.22f + b * 0.07f) + b * 2f) +
                    amp * 0.5f * sin(k * 0.21f - t * 0.31f + b)
                // Länge und Leuchtkraft der Strahlen schwanken wie bei echtem Nordlicht
                val len = h * (0.22f + 0.1f * sin(u * 9f + t * 0.5f + b * 1.3f) + 0.05f * b)
                val inten = (0.45f + 0.55f * (0.5f + 0.5f * sin(u * 13f - t * 0.8f + b * 2.1f))) *
                    (0.6f + 0.4f * sin(u * PI.toFloat()))
                bandPaint.alpha = (inten * (30 + 8 * b) * boost).toInt().coerceIn(0, 255)
                c.save()
                c.translate(k * sw, y - len * 0.3f)
                c.scale(1f, len / 1000f)
                c.drawRect(-sw * 0.9f, 0f, sw * 1.9f, 1000f, bandPaint)
                c.restore()
            }
        }
        bandPaint.colorFilter = null
        if (dim > 0f) {
            dimPaint.color = Nord.alpha(0xFF000000.toInt(), (dim * 150).toInt())
            c.drawRect(0f, 0f, w, h, dimPaint)
        }
    }

    companion object {
        /** Standbild fürs ganze Handy (Sperrbildschirm und Systemfarben) */
        fun renderBitmap(ctx: Context, theme: NordTheme, w: Int, h: Int): Bitmap {
            val v = AuroraView(ctx).apply { this.theme = theme; animate = false }
            val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
            val c = Canvas(bmp)
            v.paint(c, w.toFloat(), h.toFloat(), 12f)
            // kleiner Stern als Zeichen von Nordlicht OS
            val p = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = 0xCCFFFFFF.toInt() }
            val s = w * 0.025f
            val cx = w / 2f; val cy = h * 0.93f
            val star = Path().apply {
                moveTo(cx, cy - s); lineTo(cx + s * 0.28f, cy - s * 0.28f); lineTo(cx + s, cy)
                lineTo(cx + s * 0.28f, cy + s * 0.28f); lineTo(cx, cy + s); lineTo(cx - s * 0.28f, cy + s * 0.28f)
                lineTo(cx - s, cy); lineTo(cx - s * 0.28f, cy - s * 0.28f); close()
            }
            c.drawPath(star, p)
            return bmp
        }
    }
}
