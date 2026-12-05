package de.drehfoto

import android.graphics.Canvas
import android.graphics.ColorFilter
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PixelFormat
import android.graphics.RectF
import android.graphics.drawable.Drawable

/** Schlichte Linien-Symbole (24er-Raster), selbst gezeichnet – keine Emojis, keine Bibliothek. */
class Icon(private val kind: Kind, private val color: Int, private val stroke: Float = 2f) : Drawable() {
    enum class Kind { CAMERA, ORBIT, PLATE, MOTOR, SHARE, LINK, CODE, TRASH, EDIT, UPLOAD, CHECK, BACK, UNDO, GLOBE, SPARK, PLUS, CLOUD, STACK, CUBE }

    private val p = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE; strokeCap = Paint.Cap.ROUND; strokeJoin = Paint.Join.ROUND
    }
    private val f = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.FILL }

    override fun draw(c: Canvas) {
        val b = bounds
        val s = minOf(b.width(), b.height()) / 24f
        c.save()
        c.translate(b.left + (b.width() - 24 * s) / 2, b.top + (b.height() - 24 * s) / 2)
        c.scale(s, s)
        p.color = color; p.strokeWidth = stroke; f.color = color
        when (kind) {
            Kind.CAMERA -> {
                val path = Path().apply {
                    moveTo(3f, 8.5f); quadTo(3f, 7f, 4.5f, 7f); lineTo(7.5f, 7f); lineTo(9f, 4.8f); lineTo(15f, 4.8f)
                    lineTo(16.5f, 7f); lineTo(19.5f, 7f); quadTo(21f, 7f, 21f, 8.5f); lineTo(21f, 17.5f)
                    quadTo(21f, 19f, 19.5f, 19f); lineTo(4.5f, 19f); quadTo(3f, 19f, 3f, 17.5f); close()
                }
                c.drawPath(path, p); c.drawCircle(12f, 12.8f, 3.6f, p)
            }
            Kind.ORBIT -> { // Produkt mit Laufweg rundherum (Pfeil)
                c.drawRoundRect(RectF(9.5f, 3.5f, 14.5f, 13f), 1.4f, 1.4f, p)
                c.drawArc(RectF(1.8f, 8.5f, 22.2f, 21.5f), 310f, 280f, false, p)
                arrowHead(c, 19.4f, 10.4f, 1f, 0.75f)
            }
            Kind.PLATE -> { // Drehteller mit Pfeil
                c.drawOval(RectF(3f, 13f, 21f, 19f), p)
                c.drawRoundRect(RectF(9.5f, 6f, 14.5f, 15.5f), 1.2f, 1.2f, p)
                c.drawArc(RectF(5f, 3f, 19f, 9f), 190f, 150f, false, p)
                arrowHead(c, 18.3f, 4.9f, 1f, 0.6f)
            }
            Kind.MOTOR -> { // Teller mit Blitz
                c.drawOval(RectF(3f, 14f, 21f, 20f), p)
                val path = Path().apply { moveTo(13f, 2.5f); lineTo(8.5f, 9.5f); lineTo(12f, 9.5f); lineTo(11f, 15f); lineTo(15.5f, 8f); lineTo(12f, 8f); close() }
                c.drawPath(path, f)
            }
            Kind.SHARE -> {
                c.drawCircle(18f, 5.5f, 2.6f, p); c.drawCircle(6f, 12f, 2.6f, p); c.drawCircle(18f, 18.5f, 2.6f, p)
                c.drawLine(8.4f, 10.8f, 15.6f, 6.8f, p); c.drawLine(8.4f, 13.2f, 15.6f, 17.2f, p)
            }
            Kind.LINK -> {
                c.save(); c.rotate(-45f, 12f, 12f)
                c.drawRoundRect(RectF(2.5f, 8.5f, 12.5f, 15.5f), 3.5f, 3.5f, p)
                c.drawRoundRect(RectF(11.5f, 8.5f, 21.5f, 15.5f), 3.5f, 3.5f, p)
                c.restore()
            }
            Kind.CODE -> {
                c.drawPath(Path().apply { moveTo(8f, 7f); lineTo(3f, 12f); lineTo(8f, 17f) }, p)
                c.drawPath(Path().apply { moveTo(16f, 7f); lineTo(21f, 12f); lineTo(16f, 17f) }, p)
                c.drawLine(13.5f, 5f, 10.5f, 19f, p)
            }
            Kind.TRASH -> {
                c.drawLine(4f, 6.5f, 20f, 6.5f, p)
                c.drawPath(Path().apply { moveTo(9f, 6.5f); lineTo(9.5f, 4f); lineTo(14.5f, 4f); lineTo(15f, 6.5f) }, p)
                c.drawPath(Path().apply { moveTo(6f, 6.5f); lineTo(7f, 20f); lineTo(17f, 20f); lineTo(18f, 6.5f) }, p)
                c.drawLine(10f, 10f, 10.3f, 16.5f, p); c.drawLine(14f, 10f, 13.7f, 16.5f, p)
            }
            Kind.EDIT -> {
                c.drawPath(Path().apply { moveTo(4f, 20f); lineTo(4.8f, 16f); lineTo(15.5f, 5.3f); lineTo(18.7f, 8.5f); lineTo(8f, 19.2f); close() }, p)
                c.drawLine(13.5f, 7.3f, 16.7f, 10.5f, p)
            }
            Kind.UPLOAD -> {
                c.drawLine(12f, 16f, 12f, 4f, p)
                c.drawPath(Path().apply { moveTo(7f, 9f); lineTo(12f, 4f); lineTo(17f, 9f) }, p)
                c.drawPath(Path().apply { moveTo(4f, 15f); lineTo(4f, 20f); lineTo(20f, 20f); lineTo(20f, 15f) }, p)
            }
            Kind.CHECK -> c.drawPath(Path().apply { moveTo(4.5f, 12.5f); lineTo(9.5f, 17.5f); lineTo(19.5f, 6.5f) }, p)
            Kind.BACK -> {
                c.drawLine(20f, 12f, 4.5f, 12f, p)
                c.drawPath(Path().apply { moveTo(10.5f, 6f); lineTo(4.5f, 12f); lineTo(10.5f, 18f) }, p)
            }
            Kind.UNDO -> {
                c.drawPath(Path().apply { moveTo(4f, 9f); lineTo(14.5f, 9f); quadTo(20f, 9f, 20f, 14.5f); quadTo(20f, 20f, 14.5f, 20f); lineTo(9f, 20f) }, p)
                c.drawPath(Path().apply { moveTo(8.5f, 4.5f); lineTo(4f, 9f); lineTo(8.5f, 13.5f) }, p)
            }
            Kind.GLOBE -> {
                c.drawCircle(12f, 12f, 9f, p)
                c.drawOval(RectF(8f, 3f, 16f, 21f), p)
                c.drawLine(3f, 12f, 21f, 12f, p)
            }
            Kind.SPARK -> { // Zauberstab-Funkeln für „automatisch“
                star(c, 10f, 13f, 7f); star(c, 18.5f, 5.5f, 3f)
            }
            Kind.PLUS -> { c.drawLine(12f, 5f, 12f, 19f, p); c.drawLine(5f, 12f, 19f, 12f, p) }
            Kind.CLOUD -> {
                val path = Path().apply {
                    moveTo(7f, 19f); quadTo(2.5f, 19f, 2.5f, 14.8f); quadTo(2.5f, 11f, 6.5f, 10.6f)
                    quadTo(7.5f, 5f, 13f, 5f); quadTo(18f, 5f, 18.8f, 10f); quadTo(21.5f, 10.8f, 21.5f, 14.5f)
                    quadTo(21.5f, 19f, 17f, 19f); close()
                }
                c.drawPath(path, p)
            }
            Kind.CUBE -> { // Würfel in Schrägansicht
                val path = Path().apply {
                    moveTo(12f, 2.8f); lineTo(20.2f, 7.4f); lineTo(20.2f, 16.6f); lineTo(12f, 21.2f); lineTo(3.8f, 16.6f); lineTo(3.8f, 7.4f); close()
                }
                c.drawPath(path, p)
                c.drawPath(Path().apply { moveTo(3.8f, 7.4f); lineTo(12f, 12f); lineTo(20.2f, 7.4f) }, p)
                c.drawLine(12f, 12f, 12f, 21.2f, p)
            }
            Kind.STACK -> {
                c.drawRoundRect(RectF(4f, 8f, 16f, 20f), 2f, 2f, p)
                c.drawPath(Path().apply { moveTo(8f, 5.5f); lineTo(8f, 5f); quadTo(8f, 4f, 9f, 4f); lineTo(19f, 4f); quadTo(20f, 4f, 20f, 5f); lineTo(20f, 15f); quadTo(20f, 16f, 19f, 16f); lineTo(18.5f, 16f) }, p)
            }
        }
        c.restore()
    }

    private fun arrowHead(c: Canvas, x: Float, y: Float, dx: Float, dy: Float) {
        val len = Math.hypot(dx.toDouble(), dy.toDouble()).toFloat()
        val ux = dx / len; val uy = dy / len
        val path = Path().apply {
            moveTo(x + ux * 2.6f, y + uy * 2.6f)
            lineTo(x - uy * 2.2f, y + ux * 2.2f)
            lineTo(x + uy * 2.2f, y - ux * 2.2f)
            close()
        }
        c.drawPath(path, f)
    }

    private fun star(c: Canvas, x: Float, y: Float, r: Float) {
        val path = Path().apply {
            moveTo(x, y - r); quadTo(x, y, x + r, y); quadTo(x, y, x, y + r); quadTo(x, y, x - r, y); quadTo(x, y, x, y - r); close()
        }
        c.drawPath(path, f)
    }

    override fun setAlpha(alpha: Int) { p.alpha = alpha; f.alpha = alpha }
    override fun setColorFilter(cf: ColorFilter?) { p.colorFilter = cf; f.colorFilter = cf }
    @Deprecated("Deprecated in Java")
    override fun getOpacity() = PixelFormat.TRANSLUCENT
    override fun getIntrinsicWidth() = -1
    override fun getIntrinsicHeight() = -1
}
