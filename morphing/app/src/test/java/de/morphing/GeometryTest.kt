package de.morphing

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import kotlin.math.abs

class GeometryTest {
    @Test fun similarityFindsScaleAndShift() {
        // Kleiner Kopf (Augenabstand 20) soll auf großen Kopf (Augenabstand 80) gelegt werden
        val small = floatArrayOf(100f, 100f, 120f, 100f, 110f, 120f)
        val big = floatArrayOf(300f, 200f, 380f, 200f, 340f, 280f)
        val s = Similarity.fit(small, big)!!
        assertEquals(4.0, s.scale, 1e-6)
        val out = s.apply(small)
        for (i in big.indices) assertEquals(big[i], out[i], 1e-3f)
    }

    @Test fun similarityHandlesRotation() {
        val src = floatArrayOf(0f, 0f, 10f, 0f, 0f, 10f)
        val dst = floatArrayOf(5f, 5f, 5f, 15f, -5f, 5f) // 90° gedreht und verschoben
        val out = Similarity.fit(src, dst)!!.apply(src)
        for (i in dst.indices) assertEquals(dst[i], out[i], 1e-3f)
    }

    @Test fun delaunayCoversSquare() {
        val pts = floatArrayOf(0f, 0f, 10f, 0f, 10f, 10f, 0f, 10f, 5f, 5f)
        val t = Delaunay.triangulate(pts)
        assertEquals(12, t.size) // 4 Dreiecke
        var area = 0.0
        for (k in t.indices step 3) {
            val (a, b, c) = Triple(t[k], t[k + 1], t[k + 2])
            area += abs((pts[2 * b] - pts[2 * a]) * (pts[2 * c + 1] - pts[2 * a + 1]) - (pts[2 * c] - pts[2 * a]) * (pts[2 * b + 1] - pts[2 * a + 1])) / 2.0
        }
        assertEquals(100.0, area, 1e-6)
    }

    @Test fun meshCoversWholeCanvas() {
        val faceA = FloatArray(80) { (if (it % 2 == 0) 200 + (it * 7) % 100 else 150 + (it * 13) % 120).toFloat() }
        val faceB = FloatArray(80) { faceA[it] + 10 }
        val m = MorphMesh.build(faceA, faceB, 640, 480)
        val mid = m.at(0.5f)
        var area = 0.0
        val t = m.indices
        for (k in t.indices step 3) {
            val (a, b, c) = Triple(t[k].toInt(), t[k + 1].toInt(), t[k + 2].toInt())
            area += abs((mid[2 * b] - mid[2 * a]) * (mid[2 * c + 1] - mid[2 * a + 1]) - (mid[2 * c] - mid[2 * a]) * (mid[2 * b + 1] - mid[2 * a + 1])) / 2.0
        }
        assertEquals(640.0 * 480, area, 1.0)
        assertTrue(m.a.size == m.b.size)
    }

    @Test fun timeline() {
        assertEquals(3 * 500 + 2 * 1500, Timeline.total(3, 500, 1500))
        assertEquals(0 to 0f, Timeline.at(100, 3, 500, 1500))
        val (i, s) = Timeline.at(500 + 750, 3, 500, 1500)
        assertEquals(0, i); assertEquals(0.5f, s, 1e-4f)
        assertEquals(1 to 0f, Timeline.at(2100, 3, 500, 1500))
        assertEquals(2 to 0f, Timeline.at(99999, 3, 500, 1500))
    }

    @Test fun commonGroupsOnly() {
        val a = FacePoints(mapOf(1 to floatArrayOf(1f, 1f, 2f, 2f), 2 to floatArrayOf(5f, 5f)))
        val b = FacePoints(mapOf(1 to floatArrayOf(3f, 3f, 4f, 4f), 3 to floatArrayOf(9f, 9f)))
        val (pa, pb) = a.common(b)
        assertEquals(4, pa.size); assertEquals(3f, pb[0])
    }
}

class TransferTest {
    @Test fun transferFollowsShift() {
        // Alle Punkte in B um (30, 10) verschoben → neuer Punkt in der Mitte auch
        val a = floatArrayOf(200f, 200f, 300f, 200f, 250f, 300f, 220f, 260f)
        val b = FloatArray(a.size) { a[it] + if (it % 2 == 0) 30f else 10f }
        val p = Transfer.map(250f, 240f, a, b, 640, 480)
        assertEquals(280f, p[0], 0.5f); assertEquals(250f, p[1], 0.5f)
    }

    @Test fun rayFindsOutline() {
        // Kreis mit Radius 20 in 100×100-Maske, Maßstab 2
        val bits = BooleanArray(100 * 100) { val x = it % 100 - 50; val y = it / 100 - 50; x * x + y * y <= 400 }
        val m = Mask(100, 100, 2f, bits)
        val p = m.ray(100f, 100f, 0.0)!!
        assertEquals(140f, p[0], 3f); assertEquals(100f, p[1], 1f)
        // Maske bis zum Rand → kein Punkt
        val full = Mask(10, 10, 1f, BooleanArray(100) { true })
        assertEquals(null, full.ray(5f, 5f, 0.0))
    }
}
