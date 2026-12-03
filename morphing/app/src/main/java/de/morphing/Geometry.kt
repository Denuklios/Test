package de.morphing

import kotlin.math.abs
import kotlin.math.sqrt

/** Ähnlichkeitsabbildung (Größe, Drehung, Verschiebung): x' = a·x − b·y + tx, y' = b·x + a·y + ty */
data class Similarity(val a: Double, val b: Double, val tx: Double, val ty: Double) {
    val scale get() = sqrt(a * a + b * b)

    fun apply(p: FloatArray): FloatArray {
        val o = FloatArray(p.size)
        var i = 0
        while (i + 1 < p.size) {
            val x = p[i].toDouble(); val y = p[i + 1].toDouble()
            o[i] = (a * x - b * y + tx).toFloat(); o[i + 1] = (b * x + a * y + ty).toFloat()
            i += 2
        }
        return o
    }

    /** Als Werte für android.graphics.Matrix.setValues */
    fun matrixValues() = floatArrayOf(a.toFloat(), (-b).toFloat(), tx.toFloat(), b.toFloat(), a.toFloat(), ty.toFloat(), 0f, 0f, 1f)

    companion object {
        /** Beste Abbildung, die die Punkte src möglichst genau auf dst legt (kleinste Quadrate). */
        fun fit(src: FloatArray, dst: FloatArray): Similarity? {
            val n = minOf(src.size, dst.size) / 2
            if (n < 2) return null
            var sx = 0.0; var sy = 0.0; var dx = 0.0; var dy = 0.0
            for (i in 0 until n) { sx += src[2 * i]; sy += src[2 * i + 1]; dx += dst[2 * i]; dy += dst[2 * i + 1] }
            sx /= n; sy /= n; dx /= n; dy /= n
            var num1 = 0.0; var num2 = 0.0; var den = 0.0
            for (i in 0 until n) {
                val xs = src[2 * i] - sx; val ys = src[2 * i + 1] - sy
                val xd = dst[2 * i] - dx; val yd = dst[2 * i + 1] - dy
                num1 += xs * xd + ys * yd
                num2 += xs * yd - ys * xd
                den += xs * xs + ys * ys
            }
            if (den < 1e-9) return null
            val a = num1 / den; val b = num2 / den
            return Similarity(a, b, dx - (a * sx - b * sy), dy - (b * sx + a * sy))
        }
    }
}

/** Delaunay-Dreiecksnetz (Bowyer-Watson) – liefert Indizes, je drei bilden ein Dreieck. */
object Delaunay {
    fun triangulate(pts: FloatArray): IntArray {
        val n = pts.size / 2
        if (n < 3) return IntArray(0)
        val xs = DoubleArray(n + 3); val ys = DoubleArray(n + 3)
        var minX = Double.MAX_VALUE; var minY = Double.MAX_VALUE; var maxX = -Double.MAX_VALUE; var maxY = -Double.MAX_VALUE
        for (i in 0 until n) {
            xs[i] = pts[2 * i].toDouble(); ys[i] = pts[2 * i + 1].toDouble()
            minX = minOf(minX, xs[i]); maxX = maxOf(maxX, xs[i]); minY = minOf(minY, ys[i]); maxY = maxOf(maxY, ys[i])
        }
        val d = maxOf(maxX - minX, maxY - minY, 1.0) * 20
        val mx = (minX + maxX) / 2; val my = (minY + maxY) / 2
        xs[n] = mx - d; ys[n] = my - d
        xs[n + 1] = mx + d; ys[n + 1] = my - d
        xs[n + 2] = mx; ys[n + 2] = my + d

        class Tri(val a: Int, val b: Int, val c: Int) {
            val cx: Double; val cy: Double; val r2: Double
            init {
                val ax = xs[a]; val ay = ys[a]; val bx = xs[b]; val by = ys[b]; val qx = xs[c]; val qy = ys[c]
                val dd = 2 * (ax * (by - qy) + bx * (qy - ay) + qx * (ay - by))
                if (abs(dd) < 1e-12) { cx = 0.0; cy = 0.0; r2 = Double.MAX_VALUE } else {
                    val a2 = ax * ax + ay * ay; val b2 = bx * bx + by * by; val c2 = qx * qx + qy * qy
                    cx = (a2 * (by - qy) + b2 * (qy - ay) + c2 * (ay - by)) / dd
                    cy = (a2 * (qx - bx) + b2 * (ax - qx) + c2 * (bx - ax)) / dd
                    r2 = (ax - cx) * (ax - cx) + (ay - cy) * (ay - cy)
                }
            }
            fun inCircle(x: Double, y: Double) = (x - cx) * (x - cx) + (y - cy) * (y - cy) < r2 * (1 - 1e-12)
        }

        var tris = ArrayList<Tri>().apply { add(Tri(n, n + 1, n + 2)) }
        for (p in 0 until n) {
            val x = xs[p]; val y = ys[p]
            val bad = ArrayList<Tri>(); val keep = ArrayList<Tri>(tris.size + 4)
            for (t in tris) if (t.inCircle(x, y)) bad.add(t) else keep.add(t)
            // Rand des Lochs: Kanten, die nur in einem „schlechten“ Dreieck vorkommen
            val edges = HashMap<Long, IntArray>()
            for (t in bad) for ((u, v) in arrayOf(t.a to t.b, t.b to t.c, t.c to t.a)) {
                val key = if (u < v) u.toLong() * 1_000_003 + v else v.toLong() * 1_000_003 + u
                if (edges.remove(key) == null) edges[key] = intArrayOf(u, v)
            }
            for (e in edges.values) keep.add(Tri(e[0], e[1], p))
            tris = keep
        }
        val out = ArrayList<Int>()
        for (t in tris) if (t.a < n && t.b < n && t.c < n) {
            // Fläche > 0 prüfen (keine entarteten Dreiecke)
            val area = (xs[t.b] - xs[t.a]) * (ys[t.c] - ys[t.a]) - (xs[t.c] - xs[t.a]) * (ys[t.b] - ys[t.a])
            if (abs(area) > 1e-6) { out.add(t.a); out.add(t.b); out.add(t.c) }
        }
        return out.toIntArray()
    }
}

/** Gesichtspunkte: Gruppen (Kinnlinie, Augen, Lippen …) mit fester Punktzahl, damit zwei Gesichter vergleichbar sind. */
class FacePoints(val groups: Map<Int, FloatArray>) {
    fun isEmpty() = groups.isEmpty()

    /** Alle Punkte der Gruppen, die beide Gesichter haben, in derselben Reihenfolge. */
    fun common(other: FacePoints): Pair<FloatArray, FloatArray> {
        val keys = groups.keys.filter { other.groups[it]?.size == groups[it]!!.size }.sorted()
        val a = ArrayList<Float>(); val b = ArrayList<Float>()
        for (k in keys) { groups[k]!!.forEach { a.add(it) }; other.groups[k]!!.forEach { b.add(it) } }
        return a.toFloatArray() to b.toFloatArray()
    }

    fun map(f: (FloatArray) -> FloatArray) = FacePoints(groups.mapValues { f(it.value) })
}

object Timeline {
    /** Zeitplan: jedes Bild steht hold ms, dazwischen Übergänge von trans ms. */
    fun total(n: Int, hold: Int, trans: Int) = if (n <= 0) 0 else n * hold + (n - 1) * trans

    /** Liefert (Bild i, Übergangsanteil 0..1 Richtung i+1) für Zeitpunkt t in ms. */
    fun at(t: Int, n: Int, hold: Int, trans: Int): Pair<Int, Float> {
        if (n <= 1) return 0 to 0f
        var rest = t.coerceAtLeast(0)
        for (i in 0 until n) {
            if (rest < hold) return i to 0f
            rest -= hold
            if (i == n - 1) break
            if (rest < trans) return i to rest.toFloat() / trans
            rest -= trans
        }
        return n - 1 to 0f
    }

    /** Weich anfahren und abbremsen */
    fun ease(s: Float) = s * s * (3 - 2 * s)
}

/** Morph-Netz für zwei Bilder: gemeinsame Punkte + Bildrand, Dreiecke aus der Mittelform. */
class MorphMesh(val a: FloatArray, val b: FloatArray, val indices: ShortArray) {
    fun at(s: Float): FloatArray = FloatArray(a.size) { a[it] * (1 - s) + b[it] * s }

    companion object {
        fun build(faceA: FloatArray, faceB: FloatArray, w: Int, h: Int): MorphMesh {
            val pa = ArrayList<Float>(); val pb = ArrayList<Float>()
            // Rand: Ecken und Zwischenpunkte, bleiben fest
            for (v in Transfer.border(w, h)) { pa.add(v); pb.add(v) }
            // Gesichtspunkte, doppelte (fast gleiche) aussortieren
            val n = minOf(faceA.size, faceB.size) / 2
            val mids = ArrayList<Float>()
            for (k in 0 until pa.size / 2) { mids.add(pa[2 * k]); mids.add(pa[2 * k + 1]) }
            loop@ for (i in 0 until n) {
                val mx = (faceA[2 * i] + faceB[2 * i]) / 2; val my = (faceA[2 * i + 1] + faceB[2 * i + 1]) / 2
                var j = 0
                while (j < mids.size) {
                    if (abs(mids[j] - mx) < 1f && abs(mids[j + 1] - my) < 1f) continue@loop
                    j += 2
                }
                mids.add(mx); mids.add(my)
                pa.add(faceA[2 * i]); pa.add(faceA[2 * i + 1]); pb.add(faceB[2 * i]); pb.add(faceB[2 * i + 1])
            }
            val tri = Delaunay.triangulate(mids.toFloatArray())
            return MorphMesh(pa.toFloatArray(), pb.toFloatArray(), ShortArray(tri.size) { tri[it].toShort() })
        }
    }
}

/** Punktgruppen mit eigener Farbe im Editor */
object G {
    const val OVAL = 0; const val BROW = 1; const val EYE = 2; const val NOSE = 3; const val LIPS = 4
    const val MARK = 5; const val OUTLINE = 6; const val BODY = 7; const val OWN = 8
    /** Farben je Gruppe */
    val COLORS = intArrayOf(
        0xFFFFD54F.toInt(), 0xFFFF8A65.toInt(), 0xFF4FC3F7.toInt(), 0xFF81C784.toInt(), 0xFFFF5C8A.toInt(),
        0xFFE0E0E0.toInt(), 0xFFB98CFF.toInt(), 0xFFFFA726.toInt(), 0xFFFFFFFF.toInt()
    )
    /** Eigene Punkte: Farben reihum (wie bei FantaMorph), damit man Paare erkennt */
    val CYCLE = intArrayOf(
        0xFFFF5252.toInt(), 0xFF40C4FF.toInt(), 0xFF69F0AE.toInt(), 0xFFFFD740.toInt(),
        0xFFE040FB.toInt(), 0xFFFF6E40.toInt(), 0xFF18FFFF.toInt(), 0xFFB2FF59.toInt()
    )
    /** Zu Linien verbinden (Umrisse) */
    fun isLine(g: Int) = g in intArrayOf(OVAL, BROW, EYE, NOSE, LIPS, OUTLINE)
    /** Für „Anpassen“ geeignet: feste Gesichtsteile */
    fun isFace(g: Int) = g in OVAL..MARK

    fun ofFaceKey(k: Int) = when (k) {
        1 -> OVAL; in 2..5 -> BROW; 6, 7 -> EYE; in 8..11 -> LIPS; 12, 13 -> NOSE; else -> MARK
    }
}

/** Ein Punktpaar: Stelle im Bild A und die passende Stelle im Bild B */
class KeyPt(val g: Int, var ax: Float, var ay: Float, var bx: Float, var by: Float, val line: Int = -1) {
    fun copy() = KeyPt(g, ax, ay, bx, by, line)
}

/** Umriss (Vordergrund-Maske), verkleinert gespeichert; scale = Bildpixel je Maskenpixel */
class Mask(val w: Int, val h: Int, val scale: Float, val bits: BooleanArray) {
    fun at(x: Int, y: Int) = x in 0 until w && y in 0 until h && bits[y * w + x]

    fun centroid(): FloatArray? {
        var sx = 0.0; var sy = 0.0; var n = 0
        for (y in 0 until h) for (x in 0 until w) if (bits[y * w + x]) { sx += x; sy += y; n++ }
        return if (n < 20) null else floatArrayOf((sx / n * scale).toFloat(), (sy / n * scale).toFloat())
    }

    /** Äußerster Rand des Umrisses vom Mittelpunkt (Bildkoordinaten) aus in Richtung angle; null, wenn er am Bildrand klebt. */
    fun ray(cx: Float, cy: Float, angle: Double): FloatArray? {
        val mx = cx / scale; val my = cy / scale
        val dx = kotlin.math.cos(angle); val dy = kotlin.math.sin(angle)
        var lastIn = -1.0; var r = 0.0
        val maxR = (w + h).toDouble()
        while (r < maxR) {
            val x = (mx + dx * r).toInt(); val y = (my + dy * r).toInt()
            if (x !in 0 until w || y !in 0 until h) {
                if (lastIn >= r - 1.5) return null // Vordergrund reicht bis zum Bildrand
                break
            }
            if (bits[y * w + x]) lastIn = r
            r += 0.75
        }
        if (lastIn < 2) return null
        return floatArrayOf(((mx + dx * lastIn) * scale).toFloat(), ((my + dy * lastIn) * scale).toFloat())
    }
}

object Transfer {
    /** Rand-Punkte wie im Morph-Netz */
    fun border(w: Int, h: Int): FloatArray {
        val o = ArrayList<Float>()
        val steps = 4
        for (i in 0 until steps) {
            val f = i.toFloat() / steps
            for ((x, y) in listOf(f * w to 0f, w.toFloat() to f * h, w - f * w to h.toFloat(), 0f to h - f * h)) { o.add(x); o.add(y) }
        }
        return o.toFloatArray()
    }

    /** Wo liegt Punkt (x,y) aus Bild „from“ im Bild „to“? Über das Dreiecksnetz der vorhandenen Paare geschätzt. */
    fun map(x: Float, y: Float, from: FloatArray, to: FloatArray, w: Int, h: Int): FloatArray {
        val b = border(w, h)
        val f = b + from; val t = b + to
        val tri = Delaunay.triangulate(f)
        for (k in tri.indices step 3) {
            val i = tri[k]; val j = tri[k + 1]; val l = tri[k + 2]
            val x1 = f[2 * i]; val y1 = f[2 * i + 1]; val x2 = f[2 * j]; val y2 = f[2 * j + 1]; val x3 = f[2 * l]; val y3 = f[2 * l + 1]
            val d = (y2 - y3) * (x1 - x3) + (x3 - x2) * (y1 - y3)
            if (abs(d) < 1e-6f) continue
            val l1 = ((y2 - y3) * (x - x3) + (x3 - x2) * (y - y3)) / d
            val l2 = ((y3 - y1) * (x - x3) + (x1 - x3) * (y - y3)) / d
            val l3 = 1 - l1 - l2
            if (l1 >= -1e-4f && l2 >= -1e-4f && l3 >= -1e-4f) {
                return floatArrayOf(
                    l1 * t[2 * i] + l2 * t[2 * j] + l3 * t[2 * l],
                    l1 * t[2 * i + 1] + l2 * t[2 * j + 1] + l3 * t[2 * l + 1]
                )
            }
        }
        return floatArrayOf(x, y)
    }
}
