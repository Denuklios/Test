package de.drehfoto

import org.junit.Assert.assertTrue
import org.junit.Assume.assumeTrue
import org.junit.Test
import java.io.File
import kotlin.math.cos
import kotlin.math.sin

class Modell3DTest {
    private fun load(f: File, s: Int): Align.Img {
        val b = f.readBytes()
        return Align.Img(s, s, IntArray(s * s) { i ->
            (0xFF shl 24) or ((b[i * 3].toInt() and 255) shl 16) or ((b[i * 3 + 1].toInt() and 255) shl 8) or (b[i * 3 + 2].toInt() and 255)
        })
    }

    /** Künstlicher Gegenstand: Zylinder mit seitlichem Quader, Kamera 25° von oben → Blickwinkel muss gefunden werden. */
    @Test fun kuenstlich() {
        val n = 24; val m = 160; val e = Math.toRadians(25.0)
        val masks = ArrayList<BooleanArray>(); val imgs = ArrayList<Align.Img>()
        for (v in 0 until n) {
            val a = 2 * Math.PI * v / n
            val mask = BooleanArray(m * m); val px = IntArray(m * m) { 0xFFF0F0F0.toInt() }
            // Punkte des Körpers projizieren (dicht genug)
            var y = -0.5
            while (y <= 0.5) {
                var t = 0.0
                while (t < 2 * Math.PI) {
                    for (rr in doubleArrayOf(0.1, 0.2, 0.3, 0.4)) {
                        fun put(x: Double, yy: Double, z: Double, c: Int) {
                            val u = x * cos(a) + z * sin(a); val zr = -x * sin(a) + z * cos(a)
                            val f = 1.8 / (1.8 - (yy * sin(e) + zr * cos(e)))
                            val vv = (yy * cos(e) - zr * sin(e)) * f
                            val qx = ((u * f + 1) / 2 * m).toInt(); val qy = ((1 - vv) / 2 * m).toInt()
                            if (qx in 0 until m && qy in 0 until m) { mask[qy * m + qx] = true; px[qy * m + qx] = c }
                        }
                        put(rr * cos(t), y, rr * sin(t), if (cos(t) > 0) 0xFFE53935.toInt() else 0xFF1E88E5.toInt())
                        if (y in -0.15..0.15) put(0.4 + rr * 0.6, y, (rr - 0.25) * 0.4, 0xFF43A047.toInt())
                    }
                    t += 0.02
                }
                y += 0.005
            }
            masks += mask; imgs += Align.Img(m, m, px)
        }
        val res = Modell3D.build(masks, m, imgs, 25.0, 80)
        println("Blickwinkel ${res.elevationDeg}° Richtung ${res.direction}, ${res.mesh.vertices} Punkte, ${res.mesh.triangles} Dreiecke")
                assertTrue(res.direction == 1)
        assertTrue(res.mesh.triangles > 1000)
    }

    @Test fun echteAufnahme() {
        val dir = System.getProperty("orbiq.bilder")?.let(::File)
        assumeTrue(dir != null && File(dir, "raw/c000.rgb").exists())
        val raw = File(dir, "raw")
        val n = (0 until 360).takeWhile { File(raw, "%03d.rgb".format(it)).exists() }.size
        val masks = (0 until n).map { i ->
            val f = File(raw, "%03d.msk".format(i))
            if (f.exists()) f.readBytes().let { b -> BooleanArray(b.size) { b[it].toInt() == 1 } } else Align.mask(load(File(raw, "%03d.rgb".format(i)), 200))!!
        }
        val imgs = (0 until n).map { load(File(raw, "c%03d.rgb".format(it)), 400) }
        val t0 = System.currentTimeMillis()
        val res = Modell3D.build(masks, 200, imgs, (System.getProperty("orbiq.elev") ?: "35").toDouble()) { println("… $it") }
        println("Blickwinkel ${res.elevationDeg}° Richtung ${res.direction}, ${res.mesh.vertices} Punkte, ${res.mesh.triangles} Dreiecke, ${System.currentTimeMillis() - t0} ms")
        File(dir, "modell.glb").writeBytes(Modell3D.glb(res.mesh))
        File(dir, "modell.stl").writeBytes(Modell3D.stl(res.mesh))
    }
}
