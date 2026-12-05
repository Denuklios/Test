package de.drehfoto

import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sin
import kotlin.math.sqrt

/**
 * Orbiq 3D: baut aus einer Foto-Runde ein echtes 3D-Modell – komplett im Handy, ohne fremden Dienst.
 *
 * 1. In jedem Foto den Gegenstand erkennen (Maske, siehe Align.mask).
 * 2. Form „herausschnitzen“: ein Würfel aus kleinen Klötzchen; jedes Klötzchen, das in (fast) allen Fotos
 *    innerhalb des Umrisses liegt, bleibt stehen (Silhouetten-Schnitzen / Visual Hull).
 *    Blickwinkel von oben misst der Lagesensor beim Fotografieren; die Drehrichtung wird an den Farben erkannt.
 * 3. Oberfläche als Dreiecksnetz (Surface Nets), Farben aus den Fotos, die die Stelle am besten sehen.
 * 4. Ausgabe als GLB (Website/Handy-Ansicht) und STL (3D-Druck).
 *
 * Grenze: Mulden/Öffnungen (z. B. das Innere eines Eimers) sind in keinem Umriss sichtbar und bleiben gefüllt.
 * Reines Kotlin ohne Android → auf dem PC testbar.
 */
object Modell3D {

    class Mesh(val pos: FloatArray, val nrm: FloatArray, val col: ByteArray, val idx: IntArray) {
        val vertices get() = pos.size / 3
        val triangles get() = idx.size / 3
    }

    class Result(val mesh: Mesh, val elevationDeg: Double, val direction: Int)

    /** Blickwinkel, wenn der Sensor nichts geliefert hat (ältere Aufnahmen) */
    const val DEFAULT_ELEV = 40.0

    /**
     * Kamera-Abstand in Bildhälften: Handy-Hauptkamera sieht im quadratischen Ausschnitt etwa 58° → die halbe
     * Bildbreite (=1) ist auf Höhe der Drehachse 1/tan(29°) ≈ 1,8 entfernt. Nahes wirkt größer (Perspektive).
     */
    private const val CAM = 1.8

    /** Projektion: Gegenstand um die senkrechte Achse um a gedreht, Kamera schaut um e von oben auf die Mitte. */
    private class View(val a: Double, val e: Double, val du: Double = 0.0, val dv: Double = 0.0) {
        val ca = cos(a); val sa = sin(a); val ce = cos(e); val se = sin(e)
        /** Abstand zur Kamera hin (größer = näher) */
        fun d(x: Double, y: Double, z: Double) = y * se + (-x * sa + z * ca) * ce
        private fun f(x: Double, y: Double, z: Double) = CAM / max(0.2, CAM - d(x, y, z))
        fun u(x: Double, y: Double, z: Double) = (x * ca + z * sa) * f(x, y, z) + du
        fun v(x: Double, y: Double, z: Double) = (y * ce - (-x * sa + z * ca) * se) * f(x, y, z) + dv
        /** Richtung vom Gegenstand zur Kamera (Weltkoordinaten) */
        val cx = -ce * sa; val cy = se; val cz = ce * ca
    }

    /** Gleichmäßig verteilte Blickwinkel je Runde (Runde 2 = von weiter oben) */
    private fun views(rings: List<Int>, dir: Int, elev: List<Double>) =
        rings.flatMapIndexed { r, n -> List(n) { View(dir * 2 * PI * it / n, elev[r]) } }

    // ------------------------------------------------------------------ Schnitzen

    /** Belegung g³ (1 = Gegenstand). Ein Klötzchen darf in höchstens tol Fotos außerhalb liegen. */
    private fun carve(masks: List<BooleanArray>, m: Int, vs: List<View>, g: Int, tol: Int): FloatArray {
        val occ = FloatArray(g * g * g)
        val step = 2.0 / g
        for (k in 0 until g) for (j in 0 until g) for (i in 0 until g) {
            val x = -1 + (i + 0.5) * step; val y = -1 + (j + 0.5) * step; val z = -1 + (k + 0.5) * step
            var out = 0
            for (vi in vs.indices) {
                val v = vs[vi]
                val px = ((v.u(x, y, z) + 1) / 2 * m).toInt()
                val py = ((1 - v.v(x, y, z)) / 2 * m).toInt()
                if (px < 0 || py < 0 || px >= m || py >= m || !masks[vi][py * m + px]) { out++; if (out > tol) break }
            }
            if (out <= tol) occ[(k * g + j) * g + i] = 1f
        }
        return occ
    }

    /**
     * „Hütchen“ entfernen: Schaut die Kamera schräg von oben, bleibt über einer flachen Oberseite ein Kegel
     * stehen (kein Foto sieht ihn von der Seite). Erkennbar: Der Querschnitt wird nach oben gleichmäßig mit
     * genau der Steigung 1/tan(Blickwinkel) kleiner, darunter knickt er zu einer fast senkrechten Wand.
     * Dann wird oberhalb des Knicks abgeschnitten. Unten (Standfläche) genauso.
     * Runde Formen (Kugel) haben keinen Knick und bleiben, wie sie sind.
     */
    private fun cutCaps(occ: FloatArray, g: Int, eTop: Double, eBottom: Double) {
        val rad = DoubleArray(g) { j ->
            var a = 0; for (k in 0 until g) for (i in 0 until g) if (occ[(k * g + j) * g + i] > 0.5f) a++
            sqrt(a / PI)
        }
        fun cut(order: IntProgression, e: Double): Int? {
            if (e < Math.toRadians(8.0)) return null
            val k = 1 / Math.tan(e)   // erwartete Radius-Zunahme je Schicht im Kegel
            val ys = order.filter { rad[it] > 0.5 }
            if (ys.size < 8) return null
            // Kegel: Radius wächst je Schicht um ~k
            var n = 0
            while (n + 1 < ys.size) {
                val d = rad[ys[n + 1]] - rad[ys[n]]
                if (d < 0.35 * k || d > 1.8 * k + 1) break
                n++
            }
            if (n < 3 || n + 3 >= ys.size) return null
            // danach Wand: kaum noch Änderung über die nächsten Schichten
            val wall = (1..3).map { abs(rad[ys[n + it]] - rad[ys[n + it - 1]]) }.average()
            return if (wall < 0.5 * k) ys[n] else null
        }
        cut((g - 1) downTo 0, eTop)?.let { top -> for (j in top + 1 until g) clearSlice(occ, g, j) }
        cutBottom(occ, g, rad, eBottom)
    }

    /**
     * Unterseite: Die Kamera ist immer über dem Tisch, die Unterseite sieht sie nie – das Schnitzen lässt dort
     * einen Kegel stehen. Produkte stehen auf dem Tisch, also unten gerade abschneiden, wo die volle Breite beginnt.
     */
    private fun cutBottom(occ: FloatArray, g: Int, rad: DoubleArray, e: Double) {
        if (e < Math.toRadians(5.0)) return
        val ys = (0 until g).filter { rad[it] > 0.5 }
        if (ys.size < 10) return
        val rMax = ys.maxOf { rad[it] }
        val win = minOf(ys.size / 3, (2 * rMax * Math.tan(e)).toInt() + 4)
        val rm = (0 until win).maxOf { rad[ys[it]] }
        val n = (0 until win).first { rad[ys[it]] >= 0.9 * rm }
        for (j in 0 until ys[n]) clearSlice(occ, g, j)
    }

    private fun clearSlice(occ: FloatArray, g: Int, j: Int) { for (k in 0 until g) for (i in 0 until g) occ[(k * g + j) * g + i] = 0f }

    /**
     * Jedes Foto einzeln einpassen: Beim Herumlaufen/Drehen liegen die Fotos nie exakt 360/N Grad auseinander
     * und das Produkt nie exakt in der Mitte. Für jedes Foto wird das Modell aus allen ANDEREN Fotos geschnitzt
     * und geprüft, bei welchem kleinen Winkel-/Lage-Versatz es am besten auf den eigenen Umriss passt.
     */
    private fun refine(masks: List<BooleanArray>, m: Int, start: List<View>, tol: Int, rounds: Int): List<View> {
        val g = 44; val r = 100
        val small = masks.map { mk -> BooleanArray(r * r) { p -> mk[(p / r * m / r) * m + (p % r) * m / r] } }
        val vs = start.toMutableList()
        val step = 2.0 / g
        repeat(rounds) {
            for (i in vs.indices) {
                val others = vs.filterIndexed { j, _ -> j != i }
                val occ = carve(masks.filterIndexed { j, _ -> j != i }, m, others, g, tol)
                val pts = ArrayList<DoubleArray>()
                for (k in 0 until g) for (j in 0 until g) for (ii in 0 until g) if (occ[(k * g + j) * g + ii] > 0.5f)
                    pts += doubleArrayOf(-1 + (ii + 0.5) * step, -1 + (j + 0.5) * step, -1 + (k + 0.5) * step)
                if (pts.isEmpty()) continue
                var best = -1.0; var bestV = vs[i]
                for (da in doubleArrayOf(-6.0, -3.0, 0.0, 3.0, 6.0)) {
                    val base = View(vs[i].a + Math.toRadians(da), vs[i].e, vs[i].du, vs[i].dv)
                    val hit = BooleanArray(r * r)
                    for (p in pts) {
                        val px = ((base.u(p[0], p[1], p[2]) + 1) / 2 * r).toInt(); val py = ((1 - base.v(p[0], p[1], p[2])) / 2 * r).toInt()
                        for (dy in -1..1) for (dx in -1..1) { val qx = px + dx; val qy = py + dy; if (qx in 0 until r && qy in 0 until r) hit[qy * r + qx] = true }
                    }
                    for (sy in -3..3) for (sx in -3..3) {
                        var inter = 0; var uni = 0
                        for (y in 0 until r) {
                            val yy = y - sy
                            for (x in 0 until r) {
                                val xx = x - sx
                                val h = yy in 0 until r && xx in 0 until r && hit[yy * r + xx]
                                val mk = small[i][y * r + x]
                                if (h && mk) inter++; if (h || mk) uni++
                            }
                        }
                        val iou = if (uni > 0) inter.toDouble() / uni else 0.0
                        // kleine Bevorzugung „nichts ändern“, damit Rauschen nicht wandert
                        val score = iou - 0.0015 * (abs(sx) + abs(sy) + abs(da) / 3)
                        if (score > best) { best = score; bestV = View(base.a, base.e, base.du + sx * 2.0 / r, base.dv - sy * 2.0 / r) }
                    }
                }
                vs[i] = bestV
            }
        }
        return vs
    }

    // ------------------------------------------------------------------ Glätten + Oberfläche

    private fun blur(f: FloatArray, g: Int): FloatArray {
        var a = f
        repeat(3) { axis ->
            val b = FloatArray(a.size)
            for (k in 0 until g) for (j in 0 until g) for (i in 0 until g) {
                var s = 0f; var c = 0
                for (t in -1..1) {
                    val ii = if (axis == 0) i + t else i; val jj = if (axis == 1) j + t else j; val kk = if (axis == 2) k + t else k
                    if (ii in 0 until g && jj in 0 until g && kk in 0 until g) s += a[(kk * g + jj) * g + ii]
                    c++
                }
                b[(k * g + j) * g + i] = s / c
            }
            a = b
        }
        return a
    }

    private class Raw(val pos: FloatArray, val idx: IntArray)

    /** Surface Nets: ein Punkt je Würfelzelle mit Vorzeichenwechsel, Vierecke über jede geschnittene Kante. */
    private fun surface(f: FloatArray, g: Int, iso: Float): Raw {
        fun at(i: Int, j: Int, k: Int) = if (i < 0 || j < 0 || k < 0 || i >= g || j >= g || k >= g) 0f else f[(k * g + j) * g + i]
        val c = g + 1   // Zellen von -1..g-1 (Rand einbeziehen, damit das Modell geschlossen ist)
        val cell = IntArray(c * c * c) { -1 }
        val posL = ArrayList<Float>()
        val step = 2.0 / g
        fun wx(i: Double) = (-1 + (i + 0.5) * step).toFloat()
        val corner = FloatArray(8)
        for (k in -1 until g) for (j in -1 until g) for (i in -1 until g) {
            var mask = 0
            for (n in 0 until 8) {
                val v = at(i + (n and 1), j + (n shr 1 and 1), k + (n shr 2 and 1)); corner[n] = v
                if (v > iso) mask = mask or (1 shl n)
            }
            if (mask == 0 || mask == 255) continue
            var sx = 0.0; var sy = 0.0; var sz = 0.0; var cnt = 0
            // 12 Kanten
            for (n in 0 until 8) for (bit in intArrayOf(1, 2, 4)) {
                if (n and bit != 0) continue
                val o = n or bit
                val a = corner[n]; val b = corner[o]
                if ((a > iso) == (b > iso)) continue
                val t = ((iso - a) / (b - a)).toDouble()
                val x0 = (n and 1).toDouble(); val y0 = (n shr 1 and 1).toDouble(); val z0 = (n shr 2 and 1).toDouble()
                sx += x0 + if (bit == 1) t else 0.0; sy += y0 + if (bit == 2) t else 0.0; sz += z0 + if (bit == 4) t else 0.0; cnt++
            }
            cell[((k + 1) * c + j + 1) * c + i + 1] = posL.size / 3
            posL += wx(i + sx / cnt); posL += wx(j + sy / cnt); posL += wx(k + sz / cnt)
        }
        fun cid(i: Int, j: Int, k: Int) = if (i < -1 || j < -1 || k < -1 || i >= g || j >= g || k >= g) -1 else cell[((k + 1) * c + j + 1) * c + i + 1]
        val pos = posL.toFloatArray()
        val idx = ArrayList<Int>()
        val P = pos
        fun quad(a: Int, b: Int, cc: Int, d: Int, axis: Int, inside: Boolean) {
            if (a < 0 || b < 0 || cc < 0 || d < 0) return
            // Viereck-Normale über die Diagonalen; so drehen, dass sie vom Inneren nach außen zeigt
            val px = P[cc * 3] - P[a * 3]; val py = P[cc * 3 + 1] - P[a * 3 + 1]; val pz = P[cc * 3 + 2] - P[a * 3 + 2]
            val qx = P[d * 3] - P[b * 3]; val qy = P[d * 3 + 1] - P[b * 3 + 1]; val qz = P[d * 3 + 2] - P[b * 3 + 2]
            val n = when (axis) { 0 -> py * qz - pz * qy; 1 -> pz * qx - px * qz; else -> px * qy - py * qx }
            if ((n >= 0) == inside) { idx += a; idx += b; idx += cc; idx += a; idx += cc; idx += d }
            else { idx += a; idx += cc; idx += b; idx += a; idx += d; idx += cc }
        }
        for (k in -1 until g) for (j in -1 until g) for (i in -1 until g) {
            val inside = at(i, j, k) > iso
            if (inside != (at(i + 1, j, k) > iso)) quad(cid(i, j - 1, k - 1), cid(i, j, k - 1), cid(i, j, k), cid(i, j - 1, k), 0, inside)
            if (inside != (at(i, j + 1, k) > iso)) quad(cid(i - 1, j, k - 1), cid(i - 1, j, k), cid(i, j, k), cid(i, j, k - 1), 1, inside)
            if (inside != (at(i, j, k + 1) > iso)) quad(cid(i - 1, j - 1, k), cid(i, j - 1, k), cid(i, j, k), cid(i - 1, j, k), 2, inside)
        }
        return Raw(pos, idx.toIntArray())
    }

    private fun normals(pos: FloatArray, idx: IntArray): FloatArray {
        val n = FloatArray(pos.size)
        for (t in idx.indices step 3) {
            val a = idx[t] * 3; val b = idx[t + 1] * 3; val c = idx[t + 2] * 3
            val ux = pos[b] - pos[a]; val uy = pos[b + 1] - pos[a + 1]; val uz = pos[b + 2] - pos[a + 2]
            val vx = pos[c] - pos[a]; val vy = pos[c + 1] - pos[a + 1]; val vz = pos[c + 2] - pos[a + 2]
            val nx = uy * vz - uz * vy; val ny = uz * vx - ux * vz; val nz = ux * vy - uy * vx
            for (p in intArrayOf(a, b, c)) { n[p] += nx; n[p + 1] += ny; n[p + 2] += nz }
        }
        for (p in n.indices step 3) {
            val l = sqrt(n[p] * n[p] + n[p + 1] * n[p + 1] + n[p + 2] * n[p + 2]).takeIf { it > 0 } ?: 1f
            n[p] /= l; n[p + 1] /= l; n[p + 2] /= l
        }
        return n
    }

    /** Gleichmäßigere Oberfläche (Taubin: glätten ohne zu schrumpfen) */
    private fun smooth(pos: FloatArray, idx: IntArray, rounds: Int) {
        val nv = pos.size / 3
        val nb = Array(nv) { HashSet<Int>(8) }
        for (t in idx.indices step 3) {
            val a = idx[t]; val b = idx[t + 1]; val c = idx[t + 2]
            nb[a] += b; nb[a] += c; nb[b] += a; nb[b] += c; nb[c] += a; nb[c] += b
        }
        val tmp = FloatArray(pos.size)
        repeat(rounds * 2) { r ->
            val lam = if (r % 2 == 0) 0.5f else -0.53f
            for (v in 0 until nv) {
                if (nb[v].isEmpty()) { tmp[v * 3] = pos[v * 3]; tmp[v * 3 + 1] = pos[v * 3 + 1]; tmp[v * 3 + 2] = pos[v * 3 + 2]; continue }
                var x = 0f; var y = 0f; var z = 0f
                for (o in nb[v]) { x += pos[o * 3]; y += pos[o * 3 + 1]; z += pos[o * 3 + 2] }
                val s = nb[v].size
                tmp[v * 3] = pos[v * 3] + lam * (x / s - pos[v * 3])
                tmp[v * 3 + 1] = pos[v * 3 + 1] + lam * (y / s - pos[v * 3 + 1])
                tmp[v * 3 + 2] = pos[v * 3 + 2] + lam * (z / s - pos[v * 3 + 2])
            }
            System.arraycopy(tmp, 0, pos, 0, pos.size)
        }
    }

    // ------------------------------------------------------------------ Farben

    private fun sample(im: Align.Img, u: Double, v: Double): Int {
        val fx = ((u + 1) / 2 * im.w - 0.5).coerceIn(0.0, im.w - 1.001)
        val fy = ((1 - v) / 2 * im.h - 0.5).coerceIn(0.0, im.h - 1.001)
        val x0 = fx.toInt(); val y0 = fy.toInt(); val tx = fx - x0; val ty = fy - y0
        val c00 = im.px[y0 * im.w + x0]; val c10 = im.px[y0 * im.w + x0 + 1]
        val c01 = im.px[(y0 + 1) * im.w + x0]; val c11 = im.px[(y0 + 1) * im.w + x0 + 1]
        var out = 0
        for (sh in intArrayOf(16, 8, 0)) {
            val a = (c00 shr sh and 255) * (1 - tx) + (c10 shr sh and 255) * tx
            val b = (c01 shr sh and 255) * (1 - tx) + (c11 shr sh and 255) * tx
            out = out or ((a * (1 - ty) + b * ty).toInt().coerceIn(0, 255) shl sh)
        }
        return out
    }

    /** Tiefenpuffer je Foto: was liegt vorne? (für Sichtbarkeit) */
    private fun depthMaps(pos: FloatArray, vs: List<View>, r: Int): List<FloatArray> = vs.map { v ->
        val z = FloatArray(r * r) { -9f }
        for (p in pos.indices step 3) {
            val x = pos[p].toDouble(); val y = pos[p + 1].toDouble(); val zz = pos[p + 2].toDouble()
            val px = ((v.u(x, y, zz) + 1) / 2 * r).toInt(); val py = ((1 - v.v(x, y, zz)) / 2 * r).toInt()
            val d = v.d(x, y, zz).toFloat()
            for (dy in -1..1) for (dx in -1..1) {
                val qx = px + dx; val qy = py + dy
                if (qx in 0 until r && qy in 0 until r && d > z[qy * r + qx]) z[qy * r + qx] = d
            }
        }
        z
    }

    /**
     * Farbe je Punkt aus den (bis zu 3) Fotos, die ihn am direktesten und unverdeckt sehen.
     * Rückgabe: Farben + mittlere Farbabweichung zwischen den Fotos (klein = Drehrichtung stimmt).
     */
    private fun colorize(pos: FloatArray, nrm: FloatArray, vs: List<View>, imgs: List<Align.Img>, tolDepth: Float): Pair<ByteArray, Double> {
        val r = 160
        val zb = depthMaps(pos, vs, r)
        val nv = pos.size / 3
        val col = ByteArray(nv * 4)
        var disagree = 0.0; var dn = 0
        val wBest = DoubleArray(3); val cBest = IntArray(3)
        for (vtx in 0 until nv) {
            val x = pos[vtx * 3].toDouble(); val y = pos[vtx * 3 + 1].toDouble(); val z = pos[vtx * 3 + 2].toDouble()
            val nx = nrm[vtx * 3]; val ny = nrm[vtx * 3 + 1]; val nz = nrm[vtx * 3 + 2]
            wBest.fill(0.0); cBest.fill(0)
            var fallback = -1; var fbDot = -9.0
            for (vi in vs.indices) {
                val v = vs[vi]
                val dot = nx * v.cx + ny * v.cy + nz * v.cz
                if (dot > fbDot) { fbDot = dot; fallback = vi }
                if (dot < 0.15) continue
                val u = v.u(x, y, z); val vv = v.v(x, y, z)
                val px = ((u + 1) / 2 * r).toInt(); val py = ((1 - vv) / 2 * r).toInt()
                if (px !in 0 until r || py !in 0 until r) continue
                if (v.d(x, y, z) < zb[vi][py * r + px] - tolDepth) continue   // verdeckt
                val w = dot * dot * dot
                var slot = -1
                for (s in 0 until 3) if (w > wBest[s] && (slot < 0 || wBest[s] < wBest[slot])) slot = s
                if (slot >= 0) { wBest[slot] = w; cBest[slot] = sample(imgs[vi], u, vv) }
            }
            var rr = 0.0; var gg = 0.0; var bb = 0.0; var ws = 0.0
            for (s in 0 until 3) if (wBest[s] > 0) {
                rr += (cBest[s] shr 16 and 255) * wBest[s]; gg += (cBest[s] shr 8 and 255) * wBest[s]; bb += (cBest[s] and 255) * wBest[s]; ws += wBest[s]
            }
            if (ws == 0.0) {
                val v = vs[fallback]; val c = sample(imgs[fallback], v.u(x, y, z), v.v(x, y, z))
                rr = (c shr 16 and 255).toDouble(); gg = (c shr 8 and 255).toDouble(); bb = (c and 255).toDouble(); ws = 1.0
            } else {
                val mr = rr / ws; val mg = gg / ws; val mb = bb / ws
                for (s in 0 until 3) if (wBest[s] > 0) {
                    disagree += abs((cBest[s] shr 16 and 255) - mr) + abs((cBest[s] shr 8 and 255) - mg) + abs((cBest[s] and 255) - mb); dn++
                }
            }
            col[vtx * 4] = (rr / ws).toInt().toByte(); col[vtx * 4 + 1] = (gg / ws).toInt().toByte()
            col[vtx * 4 + 2] = (bb / ws).toInt().toByte(); col[vtx * 4 + 3] = 255.toByte()
        }
        return col to (if (dn > 0) disagree / dn else 0.0)
    }

    // ------------------------------------------------------------------ Gesamtablauf

    /**
     * masks: Gegenstand je Foto (m×m), imgs: Farbbilder derselben Runde (gleichmäßig verteilte Winkel),
     * elevationDeg: Blickwinkel von oben (NaN = unbekannt).
     * progress(Text) für die Anzeige.
     */
    fun build(masks: List<BooleanArray>, m: Int, imgs: List<Align.Img>, elevationDeg: Double, grid: Int = 112, progress: (String) -> Unit = {}): Result =
        build(masks, m, imgs, listOf(masks.size), listOf(elevationDeg), grid, progress)

    /** Mehrere Runden (rings = Fotos je Runde, elevDeg = Blickwinkel je Runde, NaN = unbekannt). */
    fun build(masks: List<BooleanArray>, m: Int, imgs: List<Align.Img>, rings: List<Int>, elevDeg: List<Double>, grid: Int = 112,
              progress: (String) -> Unit = {}): Result {
        val n = masks.size
        require(n >= 8 && rings.sum() == n) { "Mindestens 8 Fotos nötig" }
        val tol = max(1, rings[0] / 6)   // Fehler in einzelnen Umrissen (Hand im Bild, Henkel) sollen nichts wegschneiden
        val elevs = rings.indices.map { r ->
            val v = elevDeg.getOrNull(r) ?: Double.NaN
            if (!v.isNaN()) v else if (r == 0) DEFAULT_ELEV else DEFAULT_ELEV + 25
        }
        val elev = elevs[0]
        val er = elevs.map { Math.toRadians(it) }
        val e = er[0]

        // Drehrichtung: bei der richtigen passen die Farben aus benachbarten Fotos besser zusammen
        progress("Drehrichtung bestimmen")
        var dir = 1; var bestDis = Double.MAX_VALUE
        for (d in intArrayOf(1, -1)) {
            val g = 48
            val vs = views(rings, d, er)
            val raw = surface(blur(carve(masks, m, vs, g, tol), g), g, 0.5f)
            if (raw.idx.isEmpty()) continue
            val nrm = normals(raw.pos, raw.idx)
            val dis = colorize(raw.pos, nrm, vs, imgs, 4f / g).second
            if (dis < bestDis) { bestDis = dis; dir = d }
        }

        progress("Fotos einpassen")
        val vs = refine(masks, m, views(rings, dir, er), tol, 2)
        progress("Form schnitzen")
        val occ = carve(masks, m, vs, grid, tol)
        cutCaps(occ, grid, er.max(), er.min())
        progress("Oberfläche bauen")
        val raw = surface(blur(occ, grid), grid, 0.5f)
        if (raw.idx.isEmpty()) throw Exception("Kein Gegenstand gefunden")
        val pos = keepLargest(raw)
        orientOutward(pos.first, pos.second)
        smooth(pos.first, pos.second, 4)
        val nrm = normals(pos.first, pos.second)
        progress("Farben übertragen")
        val col = colorize(pos.first, nrm, vs, imgs, 3f / grid).first
        return Result(Mesh(pos.first, nrm, col, pos.second), elev, dir)
    }

    /** Dreiecke so drehen, dass ihre Vorderseite nach außen zeigt (Volumen positiv). */
    private fun orientOutward(pos: FloatArray, idx: IntArray) {
        var vol = 0.0
        for (t in idx.indices step 3) {
            val a = idx[t] * 3; val b = idx[t + 1] * 3; val c = idx[t + 2] * 3
            vol += pos[a] * (pos[b + 1] * pos[c + 2] - pos[b + 2] * pos[c + 1]) -
                pos[a + 1] * (pos[b] * pos[c + 2] - pos[b + 2] * pos[c]) +
                pos[a + 2] * (pos[b] * pos[c + 1] - pos[b + 1] * pos[c])
        }
        if (vol < 0) for (t in idx.indices step 3) { val x = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = x }
    }

    /** Nur das größte zusammenhängende Teil behalten (Krümel weg). */
    private fun keepLargest(raw: Raw): Pair<FloatArray, IntArray> {
        val nv = raw.pos.size / 3
        val parent = IntArray(nv) { it }
        fun find(a: Int): Int { var x = a; while (parent[x] != x) { parent[x] = parent[parent[x]]; x = parent[x] }; return x }
        for (t in raw.idx.indices step 3) {
            val a = find(raw.idx[t]); val b = find(raw.idx[t + 1]); val c = find(raw.idx[t + 2])
            parent[b] = a; parent[find(c)] = a
        }
        val count = HashMap<Int, Int>()
        for (t in raw.idx.indices step 3) count.merge(find(raw.idx[t]), 1, Int::plus)
        val root = count.maxByOrNull { it.value }?.key ?: return raw.pos to raw.idx
        val map = IntArray(nv) { -1 }
        val pos = ArrayList<Float>(); val idx = ArrayList<Int>()
        for (t in raw.idx.indices step 3) {
            if (find(raw.idx[t]) != root) continue
            for (q in 0 until 3) {
                val v = raw.idx[t + q]
                if (map[v] < 0) { map[v] = pos.size / 3; pos += raw.pos[v * 3]; pos += raw.pos[v * 3 + 1]; pos += raw.pos[v * 3 + 2] }
                idx += map[v]
            }
        }
        return pos.toFloatArray() to idx.toIntArray()
    }

    // ------------------------------------------------------------------ Dateien

    /** glTF-Binärdatei mit Positionen, Normalen und Farben (ohne Textur). Unterkante auf y=0, Höhe 1. */
    fun glb(mesh: Mesh): ByteArray {
        val (pos, _) = normalized(mesh, 1f)
        val nv = mesh.vertices
        val bin = ByteBuffer.allocate(nv * 12 + nv * 12 + nv * 4 + mesh.idx.size * 4).order(ByteOrder.LITTLE_ENDIAN)
        pos.forEach { bin.putFloat(it) }
        mesh.nrm.forEach { bin.putFloat(it) }
        bin.put(mesh.col)
        mesh.idx.forEach { bin.putInt(it) }
        val mn = FloatArray(3) { Float.MAX_VALUE }; val mx = FloatArray(3) { -Float.MAX_VALUE }
        for (p in pos.indices) { mn[p % 3] = min(mn[p % 3], pos[p]); mx[p % 3] = max(mx[p % 3], pos[p]) }
        val o1 = nv * 12; val o2 = o1 + nv * 12; val o3 = o2 + nv * 4
        val json = """{"asset":{"version":"2.0","generator":"Orbiq"},"scene":0,"scenes":[{"nodes":[0]}],"nodes":[{"mesh":0,"name":"Orbiq"}],""" +
            """"meshes":[{"primitives":[{"attributes":{"POSITION":0,"NORMAL":1,"COLOR_0":2},"indices":3,"material":0}]}],""" +
            """"materials":[{"pbrMetallicRoughness":{"baseColorFactor":[1,1,1,1],"metallicFactor":0,"roughnessFactor":0.8},"doubleSided":false}],""" +
            """"buffers":[{"byteLength":${bin.capacity()}}],"bufferViews":[""" +
            """{"buffer":0,"byteOffset":0,"byteLength":${nv * 12},"target":34962},""" +
            """{"buffer":0,"byteOffset":$o1,"byteLength":${nv * 12},"target":34962},""" +
            """{"buffer":0,"byteOffset":$o2,"byteLength":${nv * 4},"target":34962},""" +
            """{"buffer":0,"byteOffset":$o3,"byteLength":${mesh.idx.size * 4},"target":34963}],"accessors":[""" +
            """{"bufferView":0,"componentType":5126,"count":$nv,"type":"VEC3","min":[${mn.joinToString(",")}],"max":[${mx.joinToString(",")}]},""" +
            """{"bufferView":1,"componentType":5126,"count":$nv,"type":"VEC3"},""" +
            """{"bufferView":2,"componentType":5121,"normalized":true,"count":$nv,"type":"VEC4"},""" +
            """{"bufferView":3,"componentType":5125,"count":${mesh.idx.size},"type":"SCALAR"}]}"""
        var jb = json.toByteArray(Charsets.UTF_8)
        if (jb.size % 4 != 0) jb += ByteArray(4 - jb.size % 4) { ' '.code.toByte() }
        val out = ByteBuffer.allocate(12 + 8 + jb.size + 8 + bin.capacity()).order(ByteOrder.LITTLE_ENDIAN)
        out.putInt(0x46546C67); out.putInt(2); out.putInt(out.capacity())
        out.putInt(jb.size); out.putInt(0x4E4F534A); out.put(jb)
        out.putInt(bin.capacity()); out.putInt(0x004E4942); out.put(bin.array())
        return out.array()
    }

    /** STL (binär) für den 3D-Druck, Höhe in Millimetern. Z zeigt nach oben (übliche Drucker-Ausrichtung). */
    fun stl(mesh: Mesh, heightMm: Float = 100f): ByteArray {
        val (pos, _) = normalized(mesh, heightMm)
        val nt = mesh.triangles
        val b = ByteBuffer.allocate(84 + nt * 50).order(ByteOrder.LITTLE_ENDIAN)
        b.put(ByteArray(80).also { "Orbiq 3D".toByteArray().copyInto(it) })
        b.putInt(nt)
        // y-oben → z-oben
        fun px(v: Int) = pos[v]
        fun py(v: Int) = -pos[v + 2]
        fun pz(v: Int) = pos[v + 1]
        for (t in 0 until nt) {
            val i = IntArray(3) { mesh.idx[t * 3 + it] * 3 }
            val ux = px(i[1]) - px(i[0]); val uy = py(i[1]) - py(i[0]); val uz = pz(i[1]) - pz(i[0])
            val vx = px(i[2]) - px(i[0]); val vy = py(i[2]) - py(i[0]); val vz = pz(i[2]) - pz(i[0])
            var nx = uy * vz - uz * vy; var ny = uz * vx - ux * vz; var nz = ux * vy - uy * vx
            val l = sqrt(nx * nx + ny * ny + nz * nz).takeIf { it > 0 } ?: 1f
            nx /= l; ny /= l; nz /= l
            b.putFloat(nx); b.putFloat(ny); b.putFloat(nz)
            for (v in i) { b.putFloat(px(v)); b.putFloat(py(v)); b.putFloat(pz(v)) }
            b.putShort(0)
        }
        return b.array()
    }

    /** Auf die Unterkante stellen, waagerecht zentrieren, auf Höhe h skalieren. */
    private fun normalized(mesh: Mesh, h: Float): Pair<FloatArray, Float> {
        val p = mesh.pos
        var x0 = Float.MAX_VALUE; var x1 = -Float.MAX_VALUE; var y0 = Float.MAX_VALUE; var y1 = -Float.MAX_VALUE; var z0 = Float.MAX_VALUE; var z1 = -Float.MAX_VALUE
        for (i in p.indices step 3) { x0 = min(x0, p[i]); x1 = max(x1, p[i]); y0 = min(y0, p[i + 1]); y1 = max(y1, p[i + 1]); z0 = min(z0, p[i + 2]); z1 = max(z1, p[i + 2]) }
        val s = h / max(1e-6f, y1 - y0)
        val out = FloatArray(p.size)
        for (i in p.indices step 3) {
            out[i] = (p[i] - (x0 + x1) / 2) * s; out[i + 1] = (p[i + 1] - y0) * s; out[i + 2] = (p[i + 2] - (z0 + z1) / 2) * s
        }
        return out to s
    }
}
