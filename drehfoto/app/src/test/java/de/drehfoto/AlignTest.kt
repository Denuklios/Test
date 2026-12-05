package de.drehfoto

import org.junit.Assert.assertTrue
import org.junit.Test
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.roundToInt
import kotlin.math.sin
import kotlin.math.sqrt
import kotlin.random.Random

class AlignTest {
    private val S = 200

    /** Gegenstand (Quader mit farbigen Seiten + Henkel) bei Winkel a, verrutscht um (ox,oy), Größe sc. */
    private fun render(a: Double, ox: Double, oy: Double, sc: Double, bg: ((Int, Int) -> Int)?): Align.Img {
        val px = IntArray(S * S)
        val cols = intArrayOf(0xFFE53935.toInt(), 0xFF43A047.toInt(), 0xFF1E88E5.toInt(), 0xFFFDD835.toInt())
        for (y in 0 until S) for (x in 0 until S) {
            // Kamera-Koordinaten → Welt
            val wx = (x - S / 2.0 - ox) / sc
            val wy = (y - S / 2.0 - oy) / sc
            var c = bg?.invoke(x, y) ?: 0xFFF4F4F4.toInt()
            if (wy in -55.0..55.0) {
                // vier Seiten eines Quaders mit halber Kantenlänge 35, Drehachse = Mitte
                for (k in 0 until 4) {
                    val a1 = a + k * Math.PI / 2; val a2 = a1 + Math.PI / 2
                    if (cos((a1 + a2) / 2) <= 0) continue
                    val x1 = 35 * sqrt(2.0) * sin(a1 - Math.PI / 4 + Math.PI / 4); val x2 = 35 * sqrt(2.0) * sin(a2)
                    val lo = minOf(x1, x2); val hi = maxOf(x1, x2)
                    if (wx in lo..hi) { c = cols[k]; val f = (wx - x1) / (x2 - x1); if (abs(f - 0.5) < 0.05) c = 0xFF222222.toInt() }
                }
                // Henkel (macht den Umriss unsymmetrisch)
                val hx = 50 * sin(a); val hz = 50 * cos(a)
                if (hz > -20 && abs(wx - hx) < 6 && wy in -25.0..25.0) c = 0xFF6D4C41.toInt()
            }
            px[y * S + x] = c
        }
        return Align.Img(S, S, px)
    }

    private fun apply(im: Align.Img, f: Align.Fix): Align.Img {
        val out = IntArray(S * S)
        val c = S / 2.0
        for (y in 0 until S) for (x in 0 until S) {
            val sx = ((x - f.dx * S - c) / f.scale + c).roundToInt()
            val sy = ((y - f.dy * S - c) / f.scale + c).roundToInt()
            out[y * S + x] = if (sx in 0 until S && sy in 0 until S) im.px[sy * S + sx] else f.bg
        }
        return Align.Img(S, S, out)
    }

    private fun std(v: List<Double>): Double { val m = v.average(); return sqrt(v.sumOf { (it - m) * (it - m) } / v.size) }

    private fun runSilhouette(fixed: Boolean, jitter: Double, scaleJ: Double) {
        val n = 36
        val rnd = Random(7)
        val ox = List(n) { (rnd.nextDouble() * 2 - 1) * jitter + 12 }  // + absichtlich nicht mittig
        val oy = List(n) { (rnd.nextDouble() * 2 - 1) * jitter - 10 }
        val sc = List(n) { 1 + (rnd.nextDouble() * 2 - 1) * scaleJ }
        val frames = List(n) { render(it * 2 * Math.PI / n, ox[it], oy[it], sc[it], null) }
        val res = Align.analyze(frames, fixed)
        val fixedFrames = frames.indices.map { apply(frames[it], res.fixes[it]) }
        val before = frames.map { Align.silhouette(it) }
        val after = fixedFrames.map { Align.silhouette(it) }
        val hB = std(before.map { it.b - it.t }); val hA = std(after.map { it.b - it.t })
        val yB = std(before.map { (it.b + it.t) / 2 }); val yA = std(after.map { (it.b + it.t) / 2 })
        val cA = after.map { (it.l + it.r) / 2 }
        val jB = std(before.map { (it.l + it.r) / 2 }.let { v -> v.zip(Align.smoothCircular(v.toDoubleArray(), 5).toList()) { a, b -> a - b } })
        val jA = std(cA.zip(Align.smoothCircular(cA.toDoubleArray(), 5).toList()) { a, b -> a - b })
        val axis = (0 until n).map { (after[(it + n / 2) % n].l + after[it].r) / 2 }.average()
        println("[${res.method}] fixed=$fixed Höhe std %.2f→%.2f  senkrecht std %.2f→%.2f  Zittern %.2f→%.2f  Achse %.1f (Mitte ${S / 2})"
            .format(hB, hA, yB, yA, jB, jA, axis))
        assertTrue(res.method == "Umriss")
        assertTrue("Höhe", hA < 1.2)
        assertTrue("senkrecht", yA < 1.2)
        assertTrue("Zittern", jA < jB * 0.6 + 0.3)
        assertTrue("Achse", abs(axis - S / 2) < 2.5)
    }

    @Test fun rundgang() = runSilhouette(fixed = false, jitter = 8.0, scaleJ = 0.07)
    @Test fun drehteller() = runSilhouette(fixed = true, jitter = 3.0, scaleJ = 0.0)

    @Test fun unruhigerHintergrund() {
        val n = 36
        val rnd = Random(3)
        val tex = IntArray(S * S) { val v = 60 + rnd.nextInt(160); (0xFF shl 24) or (v shl 16) or ((v * 7 % 255) shl 8) or (255 - v) }
        val ox = List(n) { ((rnd.nextDouble() * 2 - 1) * 6).roundToInt().toDouble() }
        val oy = List(n) { ((rnd.nextDouble() * 2 - 1) * 6).roundToInt().toDouble() }
        // ganzes Bild (Hintergrund + Gegenstand) verwackelt wie bei einem wackligen Stativ
        val frames = List(n) { i ->
            val base = render(i * 2 * Math.PI / n, 0.0, 0.0, 1.0) { x, y -> tex[(y / 4 * 4) * S + x / 4 * 4] }
            val px = IntArray(S * S)
            for (y in 0 until S) for (x in 0 until S) {
                val sx = (x - ox[i]).toInt().coerceIn(0, S - 1); val sy = (y - oy[i]).toInt().coerceIn(0, S - 1)
                px[y * S + x] = base.px[sy * S + sx]
            }
            Align.Img(S, S, px)
        }
        val res = Align.analyze(frames, true)
        // nach der Korrektur: Gesamtverschiebung = ox + fix*S sollte für alle Bilder gleich sein
        val rx = (0 until n).map { ox[it] + res.fixes[it].dx * S }
        val ry = (0 until n).map { oy[it] + res.fixes[it].dy * S }
        println("[${res.method}] vorher std %.2f/%.2f nachher %.2f/%.2f".format(std(ox), std(oy), std(rx), std(ry)))
        assertTrue(res.method == "Kanten")
        assertTrue(std(rx) < std(ox) * 0.5)
        assertTrue(std(ry) < 1.5)
    }
}
