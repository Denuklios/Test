package de.drehfoto

import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt
import kotlin.math.sqrt

/**
 * Automatisches Ausrichten einer Runde: findet den Gegenstand in jedem Bild und gleicht
 * Verrutschen (links/rechts, hoch/runter) und Abstand (Größe) aus, damit die Drehung ruhig läuft.
 *
 * Reines Kotlin ohne Android – arbeitet auf kleinen Analysebildern (ARGB-IntArrays), damit es testbar ist.
 *
 * 1. Gegenstand vom Hintergrund trennen (Hintergrundfarbe vom Bildrand). Die Höhe des Umrisses ändert
 *    sich beim Drehen um die senkrechte Achse nicht → Größe und Höhe lassen sich exakt angleichen.
 *    Links/rechts: Drehachse aus gegenüberliegenden Ansichten (Spiegelbilder) bestimmen, Gegenstand
 *    darauf zentrieren und das Zittern von Bild zu Bild herausrechnen.
 * 2. Herumlaufen vor unruhigem Hintergrund: Gegenstand über seine Farben erkennen (Motiv), dann wie 1.
 * 3. Sonst: Kanten von Bild zu Bild übereinanderlegen (Kreuzkorrelation),
 *    Fehler über die geschlossene Runde verteilen (letztes Bild muss wieder ans erste passen).
 */
object Align {

    class Img(val w: Int, val h: Int, val px: IntArray)

    /** Korrektur: Bild um die Mitte skalieren, dann verschieben (Anteile der Bildgröße). bg = Füllfarbe für Ränder. */
    data class Fix(val dx: Double, val dy: Double, val scale: Double, val bg: Int)

    class Result(val fixes: List<Fix>, val method: String)

    data class Box(val l: Double, val r: Double, val t: Double, val b: Double, val ok: Boolean)

    fun analyze(frames: List<Img>, fixedCamera: Boolean, masks: List<BooleanArray?>? = null): Result {
        val n = frames.size
        if (n < 4) return Result(frames.map { Fix(0.0, 0.0, 1.0, bgColor(it)) }, "keine")
        // Produkt-Masken (Objekterkennung): in allen Modi das Produkt selbst an dieselbe Stelle setzen
        if (masks != null) {
            val mb = masks.mapIndexed { i, m -> if (m == null) Box(0.0, 0.0, 0.0, 0.0, false) else boxOf(m, frames[i].w, frames[i].h) }
            if (mb.count { it.ok } >= n * 0.6) return Result(bySilhouette(frames, mb, fixedCamera, keepShape = 0.15), "Produkt")
        }
        val boxes = frames.map { silhouette(it) }
        if (boxes.count { it.ok } >= n * 0.7) return Result(bySilhouette(frames, boxes, fixedCamera), "Umriss")
        // Unruhiger Hintergrund beim Herumlaufen: Gegenstand über seine Farben finden (anders als der Bildrand).
        // Auf dem Stativ steht der Hintergrund still – dort ist der Kanten-Abgleich genauer.
        if (!fixedCamera) {
            val subj = frames.map { subject(it) }
            if (subj.count { it.ok } >= n * 0.6) return Result(bySilhouette(frames, subj, fixedCamera), "Motiv")
        }
        return Result(byEdges(frames, fixedCamera), "Kanten")
    }

    // ------------------------------------------------------------------ Motiv vor unruhigem Hintergrund

    private const val Q = 8   // Farbstufen je Kanal
    private fun bin(c: Int) = ((r(c) * Q / 256) * Q + g(c) * Q / 256) * Q + b(c) * Q / 256

    /**
     * Findet den Gegenstand auch vor unruhigem Hintergrund: Farben, die in der Bildmitte häufig und am
     * Bildrand selten sind, gehören zum Gegenstand. Zwei Runden verfeinern das Farbmodell, danach zählt nur
     * der zusammenhängende Bereich in der Mitte. Box.ok = Höhe sicher messbar (oben und unten frei).
     */
    fun subject(im: Img): Box {
        val w = im.w; val h = im.h; val n = w * h
        val fg = subjectMask(im) ?: return Box(0.0, 0.0, 0.0, 0.0, false)
        return boxOf(fg, w, h)
    }

    fun subjectMask(im: Img): BooleanArray? {
        val w = im.w; val h = im.h; val n = w * h
        val bins = IntArray(n) { bin(im.px[it]) }
        val nb = Q * Q * Q
        val ring = max(2, w / 12)
        var fg = BooleanArray(n) { i -> val x = i % w; val y = i / w; x in w * 3 / 10 until w * 7 / 10 && y in h * 3 / 10 until h * 7 / 10 }
        val bgSeed = BooleanArray(n) { i -> val x = i % w; val y = i / w; x < ring || y < ring || x >= w - ring || y >= h - ring }
        val hRand = DoubleArray(nb); var cRand = 0.0
        for (i in 0 until n) if (bgSeed[i]) { hRand[bins[i]]++; cRand++ }
        repeat(3) { round ->
            val hf = DoubleArray(nb); val hb = DoubleArray(nb)
            var cf = 0.0; var cb = 0.0
            for (i in 0 until n) {
                if (fg[i]) { hf[bins[i]]++; cf++ }
                else if (round > 0 || bgSeed[i]) { hb[bins[i]]++; cb++ }
            }
            if (cf < 10 || cb < 10) return null
            // Rand ist immer Hintergrund-Beleg (auch wenn der Gegenstand ihn berührt, zählt er dort nur wenig)
            val like0 = BooleanArray(nb) { k -> (hf[k] / cf) > 1.5 * (hb[k] / cb) + 0.0005 }
            // Verwandte Farbtöne (Schatten, Glanz) dazunehmen, wenn sie am Bildrand praktisch nicht vorkommen
            val like = BooleanArray(nb) { k ->
                like0[k] || (hRand[k] / cRand < 0.001 && neighbours(k).any { like0[it] })
            }
            fg = BooleanArray(n) { like[bins[it]] }
            fg = component(close(fg, w, h, max(1, w / 80)), w, h)
        }
        return fg
    }

    private fun boxOf(fg: BooleanArray, w: Int, h: Int): Box {
        val n = w * h
        // kleine Löcher/Fransen glätten: Zeilen- und Spaltenprofile mit Perzentilen
        val colX = DoubleArray(w); val rowY = DoubleArray(h); var area = 0.0
        for (i in 0 until n) if (fg[i]) { colX[i % w]++; rowY[i / w]++; area++ }
        val frac = area / n
        if (area < 20) return Box(0.0, 0.0, 0.0, 0.0, false)
        val l = percentile(colX, area, 0.01); val rr = percentile(colX, area, 0.99)
        val t = percentile(rowY, area, 0.003); val bb = percentile(rowY, area, 0.997)
        val touches = t <= 1.5 || bb >= h - 2.5
        val ok = frac in 0.03..0.85 && !touches && bb - t > h * 0.15
        return Box(l, rr, t, bb, ok)
    }

    private fun neighbours(k: Int): List<Int> {
        val r0 = k / (Q * Q); val g0 = (k / Q) % Q; val b0 = k % Q
        val out = ArrayList<Int>(26)
        for (dr in -1..1) for (dg in -1..1) for (db in -1..1) {
            val r1 = r0 + dr; val g1 = g0 + dg; val b1 = b0 + db
            if ((dr != 0 || dg != 0 || db != 0) && r1 in 0 until Q && g1 in 0 until Q && b1 in 0 until Q) out += (r1 * Q + g1) * Q + b1
        }
        return out
    }

    /** Schließen (erst wachsen, dann schrumpfen): dünne Trenner wie ein Henkel teilen den Gegenstand nicht mehr. */
    private fun close(m: BooleanArray, w: Int, h: Int, rad: Int): BooleanArray = erode(dilate(m, w, h, rad), w, h, rad)

    private fun dilate(m: BooleanArray, w: Int, h: Int, rad: Int): BooleanArray {
        val a = BooleanArray(m.size)
        for (y in 0 until h) for (x in 0 until w) { var v = false; for (k in -rad..rad) { val xx = x + k; if (xx in 0 until w && m[y * w + xx]) { v = true; break } }; a[y * w + x] = v }
        val o = BooleanArray(m.size)
        for (y in 0 until h) for (x in 0 until w) { var v = false; for (k in -rad..rad) { val yy = y + k; if (yy in 0 until h && a[yy * w + x]) { v = true; break } }; o[y * w + x] = v }
        return o
    }

    private fun erode(m: BooleanArray, w: Int, h: Int, rad: Int): BooleanArray {
        val inv = BooleanArray(m.size) { !m[it] }
        val d = dilate(inv, w, h, rad)
        return BooleanArray(m.size) { !d[it] }
    }

    /** Nur den zusammenhängenden Bereich in der Bildmitte behalten (andere erkannte Dinge weg). */
    fun keepCentral(m: BooleanArray, w: Int, h: Int): BooleanArray = component(close(m, w, h, max(1, w / 100)), w, h)

    /** Größte zusammenhängende Fläche, die die Bildmitte berührt (sonst die größte überhaupt). */
    private fun component(m: BooleanArray, w: Int, h: Int): BooleanArray {
        val lab = IntArray(m.size) { -1 }
        val stack = IntArray(m.size)
        var best = -1; var bestScore = -1.0; var cur = 0
        for (s in m.indices) {
            if (!m[s] || lab[s] >= 0) continue
            var sp = 0; stack[sp++] = s; lab[s] = cur
            var size = 0; var central = 0
            while (sp > 0) {
                val i = stack[--sp]; size++
                val x = i % w; val y = i / w
                if (x in w * 3 / 8 until w * 5 / 8 && y in h * 3 / 8 until h * 5 / 8) central++
                if (x > 0 && m[i - 1] && lab[i - 1] < 0) { lab[i - 1] = cur; stack[sp++] = i - 1 }
                if (x < w - 1 && m[i + 1] && lab[i + 1] < 0) { lab[i + 1] = cur; stack[sp++] = i + 1 }
                if (y > 0 && m[i - w] && lab[i - w] < 0) { lab[i - w] = cur; stack[sp++] = i - w }
                if (y < h - 1 && m[i + w] && lab[i + w] < 0) { lab[i + w] = cur; stack[sp++] = i + w }
            }
            val score = central * 1000.0 + size
            if (score > bestScore) { bestScore = score; best = cur }
            cur++
        }
        return BooleanArray(m.size) { lab[it] == best }
    }

    // ------------------------------------------------------------------ Hintergrund / Umriss

    private fun r(c: Int) = (c shr 16) and 255
    private fun g(c: Int) = (c shr 8) and 255
    private fun b(c: Int) = c and 255

    private fun borderPixels(im: Img): IntArray {
        val list = ArrayList<Int>()
        val m = max(1, im.w / 50)
        for (x in 0 until im.w) for (k in 0 until m) { list += im.px[k * im.w + x]; list += im.px[(im.h - 1 - k) * im.w + x] }
        for (y in 0 until im.h) for (k in 0 until m) { list += im.px[y * im.w + k]; list += im.px[y * im.w + im.w - 1 - k] }
        return list.toIntArray()
    }

    private fun median(a: IntArray): Int { val s = a.sortedArray(); return s[s.size / 2] }
    private fun median(a: DoubleArray): Double { val s = a.sortedArray(); return s[s.size / 2] }

    fun bgColor(im: Img): Int {
        val p = borderPixels(im)
        return (0xFF shl 24) or (median(IntArray(p.size) { r(p[it]) }) shl 16) or
            (median(IntArray(p.size) { g(p[it]) }) shl 8) or median(IntArray(p.size) { b(p[it]) })
    }

    private fun dist(c: Int, bg: Int) = max(abs(r(c) - r(bg)), max(abs(g(c) - g(bg)), abs(b(c) - b(bg))))

    /** Umriss des Gegenstands (Ränder robust über Perzentile, damit einzelne Störpixel nicht zählen). */
    fun silhouette(im: Img): Box {
        val bg = bgColor(im)
        val border = borderPixels(im)
        val noise = border.map { dist(it, bg) }.sorted()
        val thr = max(30, (noise[(noise.size * 0.9).toInt()] * 1.8).roundToInt())
        // Rand zu unruhig → kein klarer Hintergrund
        val borderBusy = noise.count { it > thr }.toDouble() / noise.size
        val colX = DoubleArray(im.w); val rowY = DoubleArray(im.h)
        var area = 0.0
        for (y in 0 until im.h) for (x in 0 until im.w) {
            if (dist(im.px[y * im.w + x], bg) > thr) { colX[x]++; rowY[y]++; area++ }
        }
        val frac = area / (im.w * im.h)
        if (area < 10) return Box(0.0, 0.0, 0.0, 0.0, false)
        val l = percentile(colX, area, 0.01); val rr = percentile(colX, area, 0.99)
        val t = percentile(rowY, area, 0.005); val bb = percentile(rowY, area, 0.995)
        val touches = t <= 1.5 || bb >= im.h - 2.5
        val ok = frac in 0.015..0.85 && borderBusy < 0.08 && !touches && bb - t > im.h * 0.08
        return Box(l, rr, t, bb, ok)
    }

    /** Maske des Gegenstands: ruhiger Hintergrund → Farbabstand zum Rand, sonst Motiv-Erkennung. */
    fun mask(im: Img): BooleanArray? {
        if (silhouette(im).ok) {
            val bg = bgColor(im)
            val noise = borderPixels(im).map { dist(it, bg) }.sorted()
            val thr = max(30, (noise[(noise.size * 0.9).toInt()] * 1.8).roundToInt())
            val m = BooleanArray(im.w * im.h) { dist(im.px[it], bg) > thr }
            return component(close(m, im.w, im.h, max(1, im.w / 80)), im.w, im.h)
        }
        return subjectMask(im)
    }

    private fun percentile(hist: DoubleArray, total: Double, p: Double): Double {
        val target = total * p
        var acc = 0.0
        for (i in hist.indices) {
            acc += hist[i]
            if (acc >= target) return i + 0.5
        }
        return hist.size - 0.5
    }

    /** Werte ungültiger Bilder aus den Nachbarn ergänzen (ringförmig). */
    private fun fill(v: DoubleArray, ok: BooleanArray): DoubleArray {
        val n = v.size
        val out = v.copyOf()
        for (i in 0 until n) if (!ok[i]) {
            var a = 1; while (a < n && !ok[(i - a + n) % n]) a++
            var c = 1; while (c < n && !ok[(i + c) % n]) c++
            val va = v[(i - a + n) % n]; val vc = v[(i + c) % n]
            out[i] = va + (vc - va) * a / (a + c)
        }
        return out
    }

    /** Gleitender Mittelwert über eine geschlossene Runde. */
    fun smoothCircular(v: DoubleArray, window: Int): DoubleArray {
        val n = v.size; val h = window / 2
        return DoubleArray(n) { i -> var s = 0.0; for (k in -h..h) s += v[((i + k) % n + n) % n]; s / (2 * h + 1) }
    }

    private fun bySilhouette(frames: List<Img>, boxes: List<Box>, fixedCamera: Boolean, keepShape: Double? = null): List<Fix> {
        val n = frames.size
        val w = frames[0].w.toDouble(); val h = frames[0].h.toDouble()
        val cx0 = w / 2; val cy0 = h / 2
        val ok = BooleanArray(n) { boxes[it].ok }
        val l = fill(DoubleArray(n) { boxes[it].l }, ok)
        val rr = fill(DoubleArray(n) { boxes[it].r }, ok)
        val t = fill(DoubleArray(n) { boxes[it].t }, ok)
        val b = fill(DoubleArray(n) { boxes[it].b }, ok)
        val heights = DoubleArray(n) { b[it] - t[it] }
        // Produkt-Modus: Produkt groß ins Bild (rund 72 % der Bildhöhe), egal wie klein es fotografiert wurde
        val refH = if (keepShape != null) min(h * 0.72, median(heights) * 2.5) else median(heights)

        // Größe: Höhe des Umrisses bleibt beim Drehen gleich → auf den Median bringen (Stativ: nur bei echter Abweichung)
        val scale = DoubleArray(n) { i ->
            val s = if (keepShape != null) (refH / heights[i]).coerceIn(0.5, 3.0) else (refH / heights[i]).coerceIn(0.8, 1.25)
            if (fixedCamera && keepShape == null && abs(s - 1) < 0.02) 1.0 else s
        }
        // Werte nach dem Skalieren um die Bildmitte
        fun sx(i: Int, x: Double) = cx0 + scale[i] * (x - cx0)
        fun sy(i: Int, y: Double) = cy0 + scale[i] * (y - cy0)
        val L = DoubleArray(n) { sx(it, l[it]) }; val R = DoubleArray(n) { sx(it, rr[it]) }
        val T = DoubleArray(n) { sy(it, t[it]) }; val B = DoubleArray(n) { sy(it, b[it]) }

        // Hoch/runter: Gegenstand senkrecht mittig, aber nicht über die Kanten schieben
        val dy = DoubleArray(n) { i -> cy0 - (T[i] + B[i]) / 2 }

        // Links/rechts: Drehachse = Mitte zwischen Umriss und gegenüberliegender (gespiegelter) Ansicht
        val center = DoubleArray(n) { (L[it] + R[it]) / 2 }
        val axis = if (n % 2 == 0) (0 until n).map { (L[(it + n / 2) % n] + R[it]) / 2 }.average() else center.average()
        val smooth = smoothCircular(center, if (n >= 24) 5 else 3)
        // Stativ: langsame Änderungen sind echte Form → nur Zittern entfernen. Rundgang: stärker zentrieren.
        val keep = keepShape ?: if (fixedCamera) 1.0 else 0.15
        val dx = DoubleArray(n) { i -> cx0 + keep * (smooth[i] - axis) - center[i] }

        return (0 until n).map { i ->
            val lim = if (keepShape != null) 1.0 else 0.2
            val fdx = (dx[i] / w).coerceIn(-lim, lim)
            val fdy = (dy[i] / h).coerceIn(-lim, lim)
            Fix(fdx, fdy, scale[i], bgColor(frames[i]))
        }
    }

    // ------------------------------------------------------------------ Kanten-Abgleich (unruhiger Hintergrund)

    private fun gray(im: Img, size: Int): DoubleArray {
        val out = DoubleArray(size * size)
        for (y in 0 until size) for (x in 0 until size) {
            val c = im.px[(y * im.h / size) * im.w + x * im.w / size]
            out[y * size + x] = (r(c) * 0.3 + g(c) * 0.59 + b(c) * 0.11)
        }
        return out
    }

    private fun edges(gm: DoubleArray, s: Int): DoubleArray {
        val e = DoubleArray(s * s)
        for (y in 1 until s - 1) for (x in 1 until s - 1) {
            val gx = gm[y * s + x + 1] - gm[y * s + x - 1]
            val gy = gm[(y + 1) * s + x] - gm[(y - 1) * s + x]
            e[y * s + x] = sqrt(gx * gx + gy * gy)
        }
        return e
    }

    /** Verschiebung (dx,dy), um b auf a zu legen – nur die Bildmitte zählt (dort ist der Gegenstand). */
    private fun shift(a: DoubleArray, b: DoubleArray, s: Int, range: Int, outer: Boolean, cx: Int = 0, cy: Int = 0): Pair<Int, Int> {
        var best = -Double.MAX_VALUE; var bx = cx; var by = cy
        // Rundgang: Bildmitte (Gegenstand). Stativ: Rand (stillstehender Hintergrund, der Gegenstand dreht sich ja)
        val m0 = if (outer) range + 1 else s / 5; val m1 = if (outer) s - range - 1 else s - s / 5
        val in0 = s * 3 / 10; val in1 = s - s * 3 / 10
        for (dy in cy - range..cy + range) for (dx in cx - range..cx + range) {
            var sab = 0.0; var saa = 0.0; var sbb = 0.0
            for (y in m0 until m1) {
                val yb = y - dy; if (yb < 0 || yb >= s) continue
                for (x in m0 until m1) {
                    if (outer && y in in0 until in1 && x in in0 until in1) continue
                    val xb = x - dx; if (xb < 0 || xb >= s) continue
                    val va = a[y * s + x]; val vb = b[yb * s + xb]
                    sab += va * vb; saa += va * va; sbb += vb * vb
                }
            }
            val c = if (saa > 0 && sbb > 0) sab / sqrt(saa * sbb) else 0.0
            if (c > best) { best = c; bx = dx; by = dy }
        }
        return bx to by
    }

    private fun pairShift(a: Img, b: Img, outer: Boolean): Pair<Double, Double> {
        val s1 = 64; val s2 = 128
        val c = shift(edges(gray(a, s1), s1), edges(gray(b, s1), s1), s1, 7, outer)
        val f = shift(edges(gray(a, s2), s2), edges(gray(b, s2), s2), s2, 2, outer, c.first * 2, c.second * 2)
        return f.first / s2.toDouble() to f.second / s2.toDouble()
    }

    private fun byEdges(frames: List<Img>, fixedCamera: Boolean): List<Fix> {
        val n = frames.size
        val px = DoubleArray(n); val py = DoubleArray(n)
        for (i in 1 until n) {
            val (sx, sy) = pairShift(frames[i - 1], frames[i], fixedCamera)
            px[i] = px[i - 1] + sx; py[i] = py[i - 1] + sy
        }
        // Runde schließen: letztes Bild → erstes
        val (cx, cy) = pairShift(frames[n - 1], frames[0], fixedCamera)
        val ex = px[n - 1] + cx; val ey = py[n - 1] + cy
        for (i in 0 until n) { px[i] -= ex * i / n; py[i] -= ey * i / n }
        // Stativ: der Hintergrund steht still → komplett angleichen.
        // Rundgang: waagerecht wandert der Hintergrund mit → nur das Zittern entfernen. Senkrecht immer alles.
        val sm = if (fixedCamera) DoubleArray(n) { px.average() } else smoothCircular(px, 5)
        val my = py.average()
        return (0 until n).map { i ->
            // p = Verschiebung, die Bild i auf Bild 0 legt
            Fix((px[i] - sm[i]).coerceIn(-0.15, 0.15), (py[i] - my).coerceIn(-0.15, 0.15), 1.0, bgColor(frames[i]))
        }
    }
}
