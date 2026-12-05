package de.drehfoto

import org.junit.Assume.assumeTrue
import org.junit.Test
import java.io.File
import kotlin.math.sqrt

/**
 * Echte Aufnahme ausrichten – nur wenn -Dorbiq.bilder=<Ordner> gesetzt ist. Erwartet raw/000.rgb …
 * (200×200, RGB, z. B. per Python aus den JPEGs) und schreibt fixes.txt (dx dy scale bg je Bild).
 */
class RealAlignTest {
    private fun spread(boxes: List<Align.Box>): String {
        val ok = boxes.filter { it.ok }
        fun sd(v: List<Double>): Double { val m = v.average(); return sqrt(v.sumOf { (it - m) * (it - m) } / v.size) }
        return "gültig %d/%d, Mitte x ±%.1f, Mitte y ±%.1f, Höhe ±%.1f (px von 200)".format(
            ok.size, boxes.size, sd(ok.map { (it.l + it.r) / 2 }), sd(ok.map { (it.t + it.b) / 2 }), sd(ok.map { it.b - it.t }))
    }

    private fun load(f: File): Align.Img {
        val b = f.readBytes()
        return Align.Img(200, 200, IntArray(200 * 200) { i ->
            (0xFF shl 24) or ((b[i * 3].toInt() and 255) shl 16) or ((b[i * 3 + 1].toInt() and 255) shl 8) or (b[i * 3 + 2].toInt() and 255)
        })
    }

    @Test fun echteAufnahme() {
        val dir = System.getProperty("orbiq.bilder")?.let(::File)
        assumeTrue(dir != null && File(dir, "raw/000.rgb").exists())
        val raw = File(dir, if (System.getProperty("orbiq.nachher") == "1") "raw2" else "raw")
        val a = (0 until 360).map { File(raw, "%03d.rgb".format(it)) }.takeWhile { it.exists() }.map(::load)
        val boxes = a.map { Align.subject(it) }
        val masks = a.map { Align.subjectMask(it) }
        File(raw, "masks.bin").writeBytes(ByteArray(a.size * 40000) { i -> if (masks[i / 40000]?.get(i % 40000) == true) 1 else 0 })
        println("Motiv: " + spread(boxes))
        boxes.forEachIndexed { i, b -> println("  $i: ok=${b.ok} l=%.0f r=%.0f t=%.0f b=%.0f".format(b.l, b.r, b.t, b.b)) }
        if (System.getProperty("orbiq.nachher") == "1") return
        val mk = (a.indices).map { File(raw, "%03d.msk".format(it)) }
        val segMasks = if (mk.all { it.exists() }) mk.map { f -> f.readBytes().let { b -> BooleanArray(b.size) { b[it].toInt() == 1 } } } else null
        val res = Align.analyze(a, fixedCamera = System.getProperty("orbiq.stativ") == "1", masks = segMasks)
        println("Verfahren: ${res.method}")
        File(dir, "fixes.txt").writeText(res.fixes.joinToString("\n") { "${it.dx} ${it.dy} ${it.scale} ${it.bg}" })
    }
}
