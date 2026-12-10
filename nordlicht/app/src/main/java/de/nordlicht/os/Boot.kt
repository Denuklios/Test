package de.nordlicht.os

import android.animation.ValueAnimator
import android.content.Context
import android.graphics.Canvas
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.Shader
import android.view.View
import android.view.animation.LinearInterpolator
import kotlin.math.min
import kotlin.math.sin

/**
 * Startanimation von Nordlicht OS: Stern entsteht, Schriftzug leuchtet auf,
 * Lichtlinie lädt – dann blendet alles in den Startbildschirm über.
 */
class BootView(ctx: Context, private val theme: NordTheme, private val onDone: () -> Unit) : View(ctx) {
    /** Fortschritt 0…1 (für Vorschaubilder setzbar) */
    var t = 0f
    private val p = Paint(Paint.ANTI_ALIAS_FLAG)
    private val star = Path()
    private val anim = ValueAnimator.ofFloat(0f, 1f).apply {
        duration = 3600; interpolator = LinearInterpolator()
        addUpdateListener { t = it.animatedValue as Float; invalidate() }
        addListener(object : android.animation.AnimatorListenerAdapter() {
            override fun onAnimationEnd(a: android.animation.Animator) {
                animate().alpha(0f).setDuration(450).withEndAction { onDone() }.start()
            }
        })
    }

    init { isClickable = true; setOnClickListener { anim.end() } }

    override fun onAttachedToWindow() { super.onAttachedToWindow(); anim.start() }
    override fun onDetachedFromWindow() { anim.cancel(); super.onDetachedFromWindow() }

    private fun seg(a: Float, b: Float) = ((t - a) / (b - a)).coerceIn(0f, 1f)
    private fun ease(x: Float) = 1f - (1f - x) * (1f - x) * (1f - x)

    override fun onDraw(c: Canvas) {
        val w = width.toFloat(); val h = height.toFloat()
        c.drawColor(0xFF000000.toInt())
        val cx = w / 2; val cy = h * 0.44f

        // Lichtschleier im Hintergrund
        val glow = seg(0.15f, 0.7f)
        if (glow > 0f) {
            for (i in 0 until 3) {
                val col = theme.lights[i % theme.lights.size]
                p.shader = android.graphics.RadialGradient(cx + (i - 1) * w * 0.25f, cy - h * 0.1f + i * h * 0.05f, w * 0.7f,
                    Nord.alpha(col, (70 * glow).toInt()), 0, Shader.TileMode.CLAMP)
                c.drawRect(0f, 0f, w, h, p)
            }
            p.shader = null
        }

        // Nordlicht-Vorhänge steigen vom Horizont auf und wehen
        val rise = ease(seg(0.02f, 0.5f))
        if (rise > 0f) {
            val step = dp(3f)
            p.strokeWidth = step * 1.15f
            for (band in 0 until 3) {
                val col = theme.lights[band % theme.lights.size]
                val base = h * (0.16f + band * 0.07f) + (1f - rise) * h * 0.6f
                val len = h * (0.30f - band * 0.04f)
                p.shader = LinearGradient(0f, base - h * 0.08f, 0f, base + len, intArrayOf(0, Nord.alpha(col, 230), Nord.alpha(col, 60), 0), floatArrayOf(0f, 0.25f, 0.6f, 1f), Shader.TileMode.CLAMP)
                var xx = 0f
                while (xx < w) {
                    val wave = sin(xx / w * 6.3f * (1.2f + band * 0.4f) + t * (7f + band * 3f) + band) * h * 0.045f
                    val flick = 0.55f + 0.45f * sin(xx * 0.09f + t * 40f + band * 2f)
                    p.alpha = (255 * rise * flick * (1f - 0.55f * seg(0.75f, 1f))).toInt().coerceIn(0, 255)
                    c.drawLine(xx, base + wave, xx, base + wave + len * (0.7f + 0.3f * flick), p)
                    xx += step
                }
            }
            p.shader = null; p.alpha = 255
        }

        // Sternschnuppen
        for (k in 0 until 3) {
            val st = seg(0.1f + k * 0.18f, 0.32f + k * 0.18f)
            if (st <= 0f || st >= 1f) continue
            val sx = w * (1.1f - st * 1.3f) - k * w * 0.1f; val sy = h * (0.06f + k * 0.09f) + st * h * 0.25f
            p.shader = LinearGradient(sx, sy, sx + dp(120f), sy - dp(30f), 0xFFFFFFFF.toInt(), 0, Shader.TileMode.CLAMP)
            p.strokeWidth = dp(2f)
            p.alpha = (255 * sin(st * Math.PI).toFloat()).toInt()
            c.drawLine(sx, sy, sx + dp(120f), sy - dp(30f), p)
            p.shader = null; p.alpha = 255
        }

        // Druckwelle, wenn der Stern fertig ist
        val wv = seg(0.3f, 0.62f)
        if (wv > 0f && wv < 1f) {
            p.style = Paint.Style.STROKE; p.strokeWidth = dp(3f) * (1f - wv) + dp(0.5f)
            p.color = Nord.alpha(theme.accent, (220 * (1f - wv)).toInt())
            c.drawCircle(cx, cy, min(w, h) * 0.75f * ease(wv), p)
            p.color = Nord.alpha(theme.accent2, (150 * (1f - wv)).toInt())
            c.drawCircle(cx, cy, min(w, h) * 0.5f * ease(wv), p)
            p.style = Paint.Style.FILL
        }

        // Stern: wächst und dreht sich ein
        val s = ease(seg(0f, 0.35f))
        val r = min(w, h) * 0.09f * s
        if (r > 0f) {
            c.save(); c.rotate((1f - s) * 135f, cx, cy)
            star.reset()
            star.moveTo(cx, cy - r); star.lineTo(cx + r * 0.24f, cy - r * 0.24f); star.lineTo(cx + r, cy)
            star.lineTo(cx + r * 0.24f, cy + r * 0.24f); star.lineTo(cx, cy + r); star.lineTo(cx - r * 0.24f, cy + r * 0.24f)
            star.lineTo(cx - r, cy); star.lineTo(cx - r * 0.24f, cy - r * 0.24f); star.close()
            p.color = 0xFFFFFFFF.toInt()
            p.setShadowLayer(r * 0.8f, 0f, 0f, theme.accent)
            c.drawPath(star, p)
            p.clearShadowLayer()
            c.restore()
        }

        // Schriftzug Buchstabe für Buchstabe, Abstand zieht sich zusammen
        val word = "NORDLICHT"
        p.typeface = Nord.thin; p.textAlign = Paint.Align.LEFT; p.letterSpacing = 0f
        val spacing = 0.7f - 0.4f * ease(seg(0.3f, 0.75f))
        p.textSize = 100f
        val raw = word.sumOf { p.measureText(it.toString()).toDouble() }.toFloat()
        // so groß wie möglich, aber nie breiter als 84 % des Bildschirms
        p.textSize = minOf(min(w, h) * 0.09f, w * 0.84f * 100f / (raw + 100f * spacing * (word.length - 1)))
        val gap = p.textSize * spacing
        val total = word.sumOf { p.measureText(it.toString()).toDouble() }.toFloat() + gap * (word.length - 1)
        var x = cx - total / 2
        val ty = cy + min(w, h) * 0.24f
        for ((i, ch) in word.withIndex()) {
            val a = seg(0.3f + i * 0.035f, 0.5f + i * 0.035f)
            p.color = Nord.alpha(0xFFFFFFFF.toInt(), (255 * a).toInt())
            p.setShadowLayer(p.textSize * 0.3f, 0f, 0f, Nord.alpha(theme.accent, (200 * a).toInt()))
            c.drawText(ch.toString(), x, ty + (1f - a) * p.textSize * 0.4f, p)
            x += p.measureText(ch.toString()) + gap
        }
        p.clearShadowLayer()
        p.textAlign = Paint.Align.CENTER
        p.textSize = min(w, h) * 0.028f; p.letterSpacing = 0.5f
        p.color = Nord.alpha(theme.accent, (220 * seg(0.6f, 0.8f)).toInt())
        c.drawText("BETRIEBSSYSTEM", cx, ty + min(w, h) * 0.08f, p)
        p.letterSpacing = 0f

        // Ladelinie
        val lw = w * 0.36f
        val ly = h * 0.82f
        p.color = 0x22FFFFFF
        c.drawRoundRect(cx - lw / 2, ly, cx + lw / 2, ly + dp(3f), dp(2f), dp(2f), p)
        val prog = ease(seg(0.2f, 0.95f))
        p.shader = LinearGradient(cx - lw / 2, 0f, cx + lw / 2, 0f, theme.accent, theme.accent2, Shader.TileMode.CLAMP)
        c.drawRoundRect(cx - lw / 2, ly, cx - lw / 2 + lw * prog, ly + dp(3f), dp(2f), dp(2f), p)
        p.shader = null
        val msgs = listOf("Lichter werden geweckt", "Sterne werden sortiert", "Kalender wird gelesen", "Willkommen")
        p.textSize = dp(12f); p.color = Nord.alpha(0xFFFFFFFF.toInt(), 120)
        c.drawText(msgs[(prog * (msgs.size - 1)).toInt().coerceIn(0, msgs.size - 1)], cx, ly + dp(26f), p)
        // Lichtblitz zum Schluss
        val fl = seg(0.86f, 1f)
        if (fl > 0f) {
            p.shader = android.graphics.RadialGradient(cx, cy, maxOf(w, h) * (0.2f + fl), Nord.alpha(theme.accent, (170 * sin(fl * Math.PI).toFloat()).toInt()), 0, Shader.TileMode.CLAMP)
            c.drawRect(0f, 0f, w, h, p); p.shader = null
        }
        // feines Funkeln
        if (glow > 0f) for (i in 0 until 30) {
            val fx = ((i * 73) % 100) / 100f * w; val fy = ((i * 37) % 100) / 100f * h * 0.7f
            p.color = Nord.alpha(0xFFFFFFFF.toInt(), (glow * 160 * (0.5f + 0.5f * sin(t * 30 + i))).toInt().coerceIn(0, 255))
            c.drawCircle(fx, fy, dp(1f), p)
        }
    }
}
