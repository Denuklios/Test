package de.nordlicht.os

import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.exp
import kotlin.math.log10
import kotlin.math.max
import kotlin.math.sin

/**
 * Das Ohr von Jarvis: erkennt das Wort „Jarvis“ direkt auf dem Handy, ohne Internet.
 *
 * Ablauf alle 80 ms (1280 neue Samples bei 16 kHz):
 * Mel-Spektrum (8 Zeilen) → Faltungsnetz, das nur die neuen Zeilen jeder Schicht rechnet → Merkmal (96 Zahlen)
 * → die letzten 16 Merkmale gehen in ein kleines Netz, das „Jarvis“ gelernt hat → Wert 0…1.
 * Die Gewichte stehen in assets/jarvis_ohr.bin.
 */
class JarvisModel(bytes: ByteArray) {
    class Conv(val cout: Int, val cin: Int, val kh: Int, val kw: Int, val pw: Int, val act: Boolean, val w: FloatArray, val b: FloatArray)
    class Op(val conv: Conv?, val pool: Int)
    class Dense(val nin: Int, val nout: Int, val w: FloatArray, val b: FloatArray)

    val melW: FloatArray
    val ops: List<Op>
    val head: List<Dense>
    val threshold: Float

    init {
        val bb = ByteBuffer.wrap(bytes).order(ByteOrder.LITTLE_ENDIAN)
        check(bb.int == 0x52484F4A) { "keine Jarvis-Datei" } // „JOHR“
        bb.int // Version
        fun floats(n: Int) = FloatArray(n).also { bb.asFloatBuffer().get(it); bb.position(bb.position() + 4 * n) }
        melW = floats(257 * 32)
        val n = bb.int
        ops = List(n) {
            if (bb.int == 0) {
                val co = bb.int; val ci = bb.int; val kh = bb.int; val kw = bb.int; val pw = bb.int; val act = bb.int == 1
                Op(Conv(co, ci, kh, kw, pw, act, floats(kh * kw * ci * co), floats(co)), 0)
            } else Op(null, bb.int)
        }
        val nh = bb.int
        head = List(nh) { val i = bb.int; val o = bb.int; Dense(i, o, floats(i * o), floats(o)) }
        threshold = bb.float
    }
}

class JarvisStream(private val m: JarvisModel) {
    companion object {
        const val BLOCK = 1280
        private val WIN = FloatArray(512).also { for (j in 0 until 400) it[56 + j] = (0.5 - 0.5 * cos(2 * PI * j / 400)).toFloat() }
        private val COS = FloatArray(256) { cos(-2 * PI * it / 512).toFloat() }
        private val SIN = FloatArray(256) { sin(-2 * PI * it / 512).toFloat() }
        private val REV = IntArray(512) { Integer.reverse(it) ushr 23 }
    }

    private val raw = FloatArray(1760)
    /** Zeilen pro Ebene (Ebene 0 = Mel), mit fortlaufender Nummer der ersten gespeicherten Zeile */
    private val rows = Array(m.ops.size + 1) { ArrayDeque<FloatArray>() }
    private val base = LongArray(m.ops.size + 1)
    private val widths = IntArray(m.ops.size + 1)
    private val chans = IntArray(m.ops.size + 1)
    private val feats = ArrayDeque<FloatArray>()
    private val re = FloatArray(512); private val im = FloatArray(512)

    init {
        widths[0] = 32; chans[0] = 1
        m.ops.forEachIndexed { i, op ->
            val c = op.conv
            if (c != null) { widths[i + 1] = widths[i] + 2 * c.pw - c.kw + 1; chans[i + 1] = c.cout }
            else { widths[i + 1] = widths[i] / 2; chans[i + 1] = chans[i] }
        }
    }

    private fun count(l: Int) = base[l] + rows[l].size
    private fun row(l: Int, i: Long) = rows[l][(i - base[l]).toInt()]

    /** 1280 neue Samples (16 kHz, 16 Bit); gibt die neuen Werte (0…1) zurück – meist genau einen */
    fun push(pcm: ShortArray, off: Int = 0): List<Float> {
        System.arraycopy(raw, BLOCK, raw, 0, raw.size - BLOCK)
        for (i in 0 until BLOCK) raw[raw.size - BLOCK + i] = pcm[off + i].toFloat()
        mel()
        val out = ArrayList<Float>(1)
        for (li in m.ops.indices) {
            step(li)
            // alte Zeilen weg – mehr als 80 braucht keine Schicht
            while (rows[li].size > 80) { rows[li].removeFirst(); base[li]++ }
        }
        val last = m.ops.size
        while (rows[last].isNotEmpty()) {
            feats.addLast(rows[last].removeFirst()); base[last]++
            while (feats.size > 16) feats.removeFirst()
            if (feats.size == 16) out += score()
        }
        return out
    }

    private fun mel() {
        val db = Array(8) { FloatArray(32) }
        var mx = -1e30f
        for (f in 0 until 8) {
            for (n in 0 until 512) { val r = REV[n]; re[r] = raw[160 * f + n] * WIN[n]; im[r] = 0f }
            fft()
            val p = FloatArray(257) { re[it] * re[it] + im[it] * im[it] }
            for (j in 0 until 32) {
                var s = 0.0
                for (k in 0 until 257) s += p[k] * m.melW[k * 32 + j]
                val v = (10 * log10(max(s, 1e-10))).toFloat()
                db[f][j] = v; if (v > mx) mx = v
            }
        }
        for (f in 0 until 8) rows[0].addLast(FloatArray(32) { max(db[f][it], mx - 80f) / 10f + 2f })
    }

    private fun fft() {
        var len = 2
        while (len <= 512) {
            val half = len / 2; val step = 512 / len
            for (i in 0 until 512 step len) for (j in 0 until half) {
                val c = COS[j * step]; val s = SIN[j * step]
                val a = i + j; val b = a + half
                val tr = re[b] * c - im[b] * s; val ti = re[b] * s + im[b] * c
                re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti
            }
            len *= 2
        }
    }

    private fun step(li: Int) {
        val op = m.ops[li]; val src = li; val dst = li + 1
        val wi = widths[src]; val ci = chans[src]; val wo = widths[dst]
        while (true) {
            val j = count(dst)
            val c = op.conv
            if (c != null) {
                if (j + c.kh > count(src)) return
                val o = FloatArray(wo * c.cout)
                for (oc in 0 until c.cout) for (w in 0 until wo) o[w * c.cout + oc] = c.b[oc]
                for (t in 0 until c.kh) {
                    val inp = row(src, j + t)
                    for (u in 0 until c.kw) {
                        val wb = (t * c.kw + u) * ci * c.cout
                        for (w in 0 until wo) {
                            val x = w + u - c.pw
                            if (x < 0 || x >= wi) continue
                            val ib = x * ci; val ob = w * c.cout
                            for (k in 0 until ci) {
                                val v = inp[ib + k]
                                if (v == 0f) continue
                                val kb = wb + k * c.cout
                                for (oc in 0 until c.cout) o[ob + oc] += v * c.w[kb + oc]
                            }
                        }
                    }
                }
                if (c.act) for (i in o.indices) { val v = o[i]; o[i] = max(if (v > 0) v else 0.2f * v, -0.4f) }
                rows[dst].addLast(o)
            } else {
                val ph = op.pool
                if ((j + 1) * ph > count(src)) return
                val o = FloatArray(wo * ci) { -1e30f }
                for (t in 0 until ph) {
                    val inp = row(src, j * ph + t)
                    for (w in 0 until wo) for (k in 0 until ci) {
                        val a = max(inp[(2 * w) * ci + k], inp[(2 * w + 1) * ci + k])
                        if (a > o[w * ci + k]) o[w * ci + k] = a
                    }
                }
                rows[dst].addLast(o)
            }
        }
    }

    private fun score(): Float {
        var x = FloatArray(16 * 96)
        var p = 0
        for (f in feats) { System.arraycopy(f, 0, x, p, 96); p += 96 }
        m.head.forEachIndexed { i, d ->
            val y = d.b.copyOf()
            for (a in 0 until d.nin) { val v = x[a]; if (v == 0f) continue; val b = a * d.nout; for (o in 0 until d.nout) y[o] += v * d.w[b + o] }
            if (i < m.head.size - 1) for (o in y.indices) if (y[o] < 0) y[o] = 0f
            x = y
        }
        return (1.0 / (1.0 + exp(-x[0].toDouble()))).toFloat()
    }

    /** Erkennung mit Nachlauf: zweimal knapp hintereinander über der Schwelle, danach 2 s Pause */
    private var hits = 0
    private var quiet = 0
    fun detect(scores: List<Float>): Boolean {
        var fire = false
        for (s in scores) {
            if (quiet > 0) { quiet--; hits = 0; continue }
            hits = if (s >= m.threshold) hits + 1 else 0
            if (hits >= 2) { fire = true; hits = 0; quiet = 25 }
        }
        return fire
    }
}
