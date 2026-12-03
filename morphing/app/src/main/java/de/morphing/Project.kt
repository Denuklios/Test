package de.morphing

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapShader
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.ImageDecoder
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Shader
import android.net.Uri
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.util.UUID
import java.util.concurrent.Executors
import kotlin.math.PI
import kotlin.math.hypot
import kotlin.math.roundToInt

/** Ein Bild der Reihe mit allem, was darauf erkannt wurde */
class Photo(val file: File) {
    val name: String get() = file.name
    var bmp: Bitmap? = null
    var analyzed = false
    var faces: List<Face> = emptyList()
    var sel = -1                 // gewähltes Gesicht
    var userPicked = false       // von Hand gewählt (sonst automatisch das passende)
    var detail: FacePoints? = null
    var detailFor = -2
    var body: Map<Int, FloatArray> = emptyMap()
    var mask: Mask? = null
    var error: String? = null

    /** Kurz: was wurde erkannt */
    fun found(): String {
        val l = ArrayList<String>()
        if (sel >= 0) l.add("Gesicht")
        if (body.size >= 4) l.add("Körper")
        if (mask != null) l.add("Umriss")
        return if (l.isEmpty()) "nichts erkannt" else l.joinToString(" · ")
    }
}

/** Fertig vorbereitetes Bild in Ausgabegröße; m = Bildpixel → Ausgabe */
class Frame(val base: Bitmap, val m: Matrix, val photo: Photo)

/** Punktpaare für den Übergang a → b (Bildkoordinaten der Originalbilder) */
class PairPts(val a: Photo, val b: Photo, val pts: List<KeyPt>, val own: Boolean)

/** Alle Bilder, Einstellungen und das Morphen. Änderungen nur über den Arbeits-Thread. */
class Project private constructor(private val ctx: Context) {
    companion object {
        @Volatile private var inst: Project? = null
        fun get(ctx: Context) = inst ?: synchronized(this) { inst ?: Project(ctx.applicationContext).also { inst = it } }
        val worker = Executors.newSingleThreadExecutor()!!
        fun key(a: Photo, b: Photo) = a.name + "|" + b.name
    }

    private val sp = ctx.getSharedPreferences("project", Context.MODE_PRIVATE)
    private val dir = File(ctx.filesDir, "photos").apply { mkdirs() }
    private val ownFile = File(ctx.filesDir, "punkte.json")

    val photos = ArrayList<Photo>()
    /** Eigene Punkte je Übergang („nameA|nameB“) */
    private val own = HashMap<String, List<KeyPt>>()

    var align: Boolean
        get() = sp.getBoolean("align", false)
        set(v) { sp.edit().putBoolean("align", v).apply() }
    var holdMs: Int
        get() = sp.getInt("hold", 500)
        set(v) { sp.edit().putInt("hold", v).apply() }
    var transMs: Int
        get() = sp.getInt("trans", 1500)
        set(v) { sp.edit().putInt("trans", v).apply() }

    @Volatile var width = 1024; private set
    @Volatile var height = 1024; private set
    /** Fertige Bilder und Punktpaare – werden als Ganzes ausgetauscht */
    @Volatile var frames: List<Frame> = emptyList(); private set
    @Volatile var pairs: List<PairPts> = emptyList(); private set
    @Volatile private var meshes = HashMap<Int, MorphMesh>()

    init {
        val order = sp.getString("order", "")!!.split('/').filter { it.isNotBlank() }
        for (n in order) {
            val f = File(dir, n)
            if (f.exists()) photos.add(Photo(f).apply {
                if (sp.contains("sel_$n")) { sel = sp.getInt("sel_$n", -1); userPicked = true }
            })
        }
        try {
            val j = JSONObject(ownFile.readText())
            for (k in j.keys()) {
                val arr = j.getJSONArray(k)
                own[k] = (0 until arr.length()).map { i ->
                    val p = arr.getJSONArray(i)
                    KeyPt(p.getInt(0), p.getDouble(1).toFloat(), p.getDouble(2).toFloat(), p.getDouble(3).toFloat(), p.getDouble(4).toFloat(), p.optInt(5, -1))
                }
            }
        } catch (_: Exception) {}
    }

    private fun save() {
        val e = sp.edit().putString("order", photos.joinToString("/") { it.name })
        for (p in photos) if (p.userPicked) e.putInt("sel_${p.name}", p.sel) else e.remove("sel_${p.name}")
        e.apply()
        val j = JSONObject()
        for ((k, list) in own) j.put(k, JSONArray().apply {
            list.forEach { put(JSONArray().put(it.g).put(it.ax.toDouble()).put(it.ay.toDouble()).put(it.bx.toDouble()).put(it.by.toDouble()).put(it.line)) }
        })
        ownFile.writeText(j.toString())
    }

    fun hasOwn(a: Photo, b: Photo) = own.containsKey(key(a, b))

    /** Eigene Punkte speichern (null = wieder automatisch) */
    fun setOwn(a: Photo, b: Photo, pts: List<KeyPt>?) {
        if (pts == null) own.remove(key(a, b)) else own[key(a, b)] = pts
        save()
    }

    /** Bild aus Galerie übernehmen (verkleinert in den App-Speicher kopieren, damit es dauerhaft bleibt) */
    fun add(uri: Uri): String? = try {
        val src = ImageDecoder.createSource(ctx.contentResolver, uri)
        val bmp = ImageDecoder.decodeBitmap(src) { d, info, _ ->
            d.allocator = ImageDecoder.ALLOCATOR_SOFTWARE
            val s = info.size; val long = maxOf(s.width, s.height)
            if (long > 1600) d.setTargetSize(s.width * 1600 / long, s.height * 1600 / long)
        }
        val f = File(dir, UUID.randomUUID().toString() + ".jpg")
        f.outputStream().use { bmp.compress(Bitmap.CompressFormat.JPEG, 92, it) }
        photos.add(Photo(f).apply { this.bmp = bmp })
        save(); null
    } catch (e: Exception) { "Bild konnte nicht geladen werden: ${e.message ?: e}" }

    fun remove(p: Photo) {
        photos.remove(p); p.file.delete()
        own.keys.filter { it.startsWith(p.name + "|") || it.endsWith("|" + p.name) }.forEach { own.remove(it) }
        save()
    }
    fun move(p: Photo, to: Int) { photos.remove(p); photos.add(to.coerceIn(0, photos.size), p); save() }
    fun pickFace(p: Photo, i: Int) { p.sel = i; p.userPicked = true; save() }

    /** Alles neu vorbereiten: erkennen, vergleichen, anpassen. Im Arbeits-Thread aufrufen. */
    fun rebuild(progress: (String) -> Unit = {}) {
        val list = photos.toList()
        list.forEachIndexed { idx, p ->
            if (p.bmp == null) p.bmp = try {
                ImageDecoder.decodeBitmap(ImageDecoder.createSource(p.file)) { d, _, _ -> d.allocator = ImageDecoder.ALLOCATOR_SOFTWARE }
            } catch (e: Exception) { p.error = "Bild nicht lesbar"; null }
            val b = p.bmp
            if (!p.analyzed && b != null) {
                progress("Erkenne, was drauf ist … ${idx + 1}/${list.size}")
                p.faces = try { Faces.find(b) } catch (e: Exception) { p.error = "Gesichtserkennung: ${e.message}"; emptyList() }
                p.body = Faces.body(b)
                p.mask = Faces.outline(b)
                p.analyzed = true
                if (p.sel >= p.faces.size) { p.sel = -1; p.userPicked = false }
            }
        }
        // Gesicht wählen: im ersten Bild das größte, in jedem weiteren das, das dem vorigen am ähnlichsten ist
        var prevMarks: FacePoints? = null
        list.forEachIndexed { i, p ->
            if (!p.userPicked) p.sel = when {
                p.faces.isEmpty() -> -1
                i == 0 || prevMarks == null -> 0
                else -> Faces.bestMatch(p.faces, prevMarks)
            }
            p.faces.getOrNull(p.sel)?.let { prevMarks = it.marks }
        }
        for (p in list) {
            val f = p.faces.getOrNull(p.sel)
            if (f == null) { p.detail = null; p.detailFor = -1; continue }
            if (p.detailFor != p.sel) {
                progress("Gesicht vermessen …")
                p.detail = try { Faces.detail(p.bmp!!, f) } catch (_: Exception) { f.marks }
                p.detailFor = p.sel
            }
        }

        // Punktpaare je Übergang: eigene oder automatisch (gemeinsame Merkmale beider Bilder)
        val ok = list.filter { it.bmp != null }
        val prs = (0 until (ok.size - 1).coerceAtLeast(0)).map { i ->
            val a = ok[i]; val b = ok[i + 1]
            own[key(a, b)]?.let { PairPts(a, b, it, true) } ?: PairPts(a, b, autoPairs(a, b), false)
        }

        // Ausgabegröße vom ersten Bild: lange Seite 1024, durch 16 teilbar (für das Video)
        ok.firstOrNull()?.bmp?.let { rb ->
            val long = maxOf(rb.width, rb.height).toFloat()
            width = ((rb.width / long * 1024 / 16).roundToInt() * 16).coerceAtLeast(16)
            height = ((rb.height / long * 1024 / 16).roundToInt() * 16).coerceAtLeast(16)
        }
        val w = width; val h = height
        progress("Bilder vorbereiten …")
        val out = ArrayList<Frame>()
        for ((i, p) in ok.withIndex()) {
            val b = p.bmp!!
            val m = Matrix()
            val sc = minOf(w.toFloat() / b.width, h.toFloat() / b.height)
            m.setScale(sc, sc); m.postTranslate((w - b.width * sc) / 2, (h - b.height * sc) / 2)
            if (align && i > 0) {
                // „Anpassen“: an das vorige (schon angepasste) Bild angleichen – über die Punktpaare,
                // bevorzugt die festen Gesichtsteile
                val pts = prs[i - 1].pts
                val use = pts.filter { G.isFace(it.g) }.takeIf { it.size >= 4 } ?: pts
                if (use.size >= 2) {
                    val src = FloatArray(use.size * 2) { k -> if (k % 2 == 0) use[k / 2].bx else use[k / 2].by }
                    val dst = FloatArray(use.size * 2) { k -> if (k % 2 == 0) use[k / 2].ax else use[k / 2].ay }
                    out[i - 1].m.mapPoints(dst)
                    Similarity.fit(src, dst)?.let { m.setValues(it.matrixValues()) }
                }
            }
            val base = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
            Canvas(base).apply { drawColor(Color.BLACK); drawBitmap(b, m, Paint(Paint.FILTER_BITMAP_FLAG)) }
            out.add(Frame(base, m, p))
        }
        meshes = HashMap()
        pairs = prs
        frames = out
    }

    /** Automatische Punktpaare: Gesicht, Körper und Umriss, nur was in beiden Bildern gefunden wurde */
    private fun autoPairs(a: Photo, b: Photo): List<KeyPt> {
        val out = ArrayList<KeyPt>()
        fun free(ax: Float, ay: Float, bx: Float, by: Float, minD: Float) =
            out.none { hypot(it.ax - ax, it.ay - ay) < minD || hypot(it.bx - bx, it.by - by) < minD }

        val da = a.detail; val db = b.detail
        val faceA = a.faces.getOrNull(a.sel); val faceB = b.faces.getOrNull(b.sel)
        if (da != null && db != null) {
            val contour = da.groups.keys.any { it < 1000 } && db.groups.keys.any { it < 1000 }
            var line = 0
            for (k in da.groups.keys.sorted()) {
                if (contour && k >= 1000) continue // Merkpunkte nur, wenn keine feinen Umrisse da sind
                val pa = da.groups[k]!!; val pb = db.groups[k] ?: continue
                if (pa.size != pb.size) continue
                val g = G.ofFaceKey(k)
                for (i in 0 until pa.size / 2)
                    if (free(pa[2 * i], pa[2 * i + 1], pb[2 * i], pb[2 * i + 1], 1.5f))
                        out.add(KeyPt(g, pa[2 * i], pa[2 * i + 1], pb[2 * i], pb[2 * i + 1], if (G.isLine(g)) line else -1))
                line++
            }
        }
        // Erwartung aus der Gesichtslage: wohin sollte ein Punkt aus A in B ungefähr wandern?
        val faceFit = if (out.size >= 6) Similarity.fit(
            FloatArray(out.size * 2) { k -> if (k % 2 == 0) out[k / 2].ax else out[k / 2].ay },
            FloatArray(out.size * 2) { k -> if (k % 2 == 0) out[k / 2].bx else out[k / 2].by }) else null
        val sizeB = faceB?.size ?: 0f
        fun plausible(pa: FloatArray, pb: FloatArray, tol: Float): Boolean {
            val f = faceFit ?: return true
            val e = f.apply(pa)
            return hypot(e[0] - pb[0], e[1] - pb[1]) < sizeB * tol
        }
        // Körper
        val sizeA = faceA?.size ?: (maxOf(a.bmp!!.width, a.bmp!!.height) / 6f)
        for (t in Faces.BODY) {
            val pa = a.body[t] ?: continue; val pb = b.body[t] ?: continue
            if (plausible(pa, pb, 3f) && free(pa[0], pa[1], pb[0], pb[1], sizeA * 0.15f)) out.add(KeyPt(G.BODY, pa[0], pa[1], pb[0], pb[1]))
        }
        // Umriss: Strahlen vom Gesicht (oder Schwerpunkt) aus, gleiche Richtung in beiden Bildern
        val ma = a.mask; val mb = b.mask
        if (ma != null && mb != null) {
            val ca = faceA?.box?.let { floatArrayOf(it.centerX(), it.centerY()) } ?: ma.centroid()
            val cb = faceB?.box?.let { floatArrayOf(it.centerX(), it.centerY()) } ?: mb.centroid()
            if (ca != null && cb != null) {
                val boxA = faceA?.box?.let { RectF(it).apply { inset(-it.width() * 0.08f, -it.height() * 0.08f) } }
                val boxB = faceB?.box?.let { RectF(it).apply { inset(-it.width() * 0.08f, -it.height() * 0.08f) } }
                val n = 40
                for (k in 0 until n) {
                    val ang = -PI / 2 + 2 * PI * k / n
                    val pa = ma.ray(ca[0], ca[1], ang) ?: continue
                    val pb = mb.ray(cb[0], cb[1], ang) ?: continue
                    if (boxA?.contains(pa[0], pa[1]) == true || boxB?.contains(pb[0], pb[1]) == true) continue
                    if (!plausible(pa, pb, 0.5f)) continue // passt nicht zur Gesichtslage → falscher Umriss
                    if (free(pa[0], pa[1], pb[0], pb[1], sizeA * 0.06f)) out.add(KeyPt(G.OUTLINE, pa[0], pa[1], pb[0], pb[1]))
                }
            }
        }
        return out
    }

    fun totalMs(fr: List<Frame> = frames) = Timeline.total(fr.size, holdMs, transMs)

    /** Punkte eines Übergangs in Ausgabe-Koordinaten (für Netz und Editor) */
    fun canvasPts(fr: List<Frame>, prs: List<PairPts>, i: Int): Pair<FloatArray, FloatArray> {
        val pts = prs[i].pts
        val pa = FloatArray(pts.size * 2) { k -> if (k % 2 == 0) pts[k / 2].ax else pts[k / 2].ay }
        val pb = FloatArray(pts.size * 2) { k -> if (k % 2 == 0) pts[k / 2].bx else pts[k / 2].by }
        fr[i].m.mapPoints(pa); fr[i + 1].m.mapPoints(pb)
        return pa to pb
    }

    private fun mesh(fr: List<Frame>, prs: List<PairPts>, i: Int, w: Int, h: Int): MorphMesh {
        val cache = meshes
        return synchronized(cache) {
            cache.getOrPut(i) {
                if (i >= prs.size) MorphMesh.build(FloatArray(0), FloatArray(0), w, h)
                else { val (pa, pb) = canvasPts(fr, prs, i); MorphMesh.build(pa, pb, w, h) }
            }
        }
    }

    /** Ein Bild des Films zum Zeitpunkt t (ms) in out zeichnen. tmp: gleich große Hilfsfläche. */
    fun render(t: Int, out: Bitmap, tmp: Bitmap, fr: List<Frame> = frames, prs: List<PairPts> = pairs) {
        val c = Canvas(out)
        c.drawColor(Color.BLACK)
        if (fr.isEmpty()) return
        val w = fr[0].base.width; val h = fr[0].base.height
        val (i, raw) = Timeline.at(t, fr.size, holdMs, transMs)
        if (raw <= 0f || i + 1 >= fr.size) {
            c.save(); c.scale(out.width.toFloat() / w, out.height.toFloat() / h)
            c.drawBitmap(fr[i].base, 0f, 0f, Paint(Paint.FILTER_BITMAP_FLAG)); c.restore(); return
        }
        drawMorph(fr[i].base, fr[i + 1].base, mesh(fr, prs, i, w, h), Timeline.ease(raw), out, tmp)
    }

    /** Morph zweier Bilder mit Netz zum Anteil s */
    fun drawMorph(a: Bitmap, b: Bitmap, m: MorphMesh, s: Float, out: Bitmap, tmp: Bitmap) {
        val k = out.width.toFloat() / a.width
        val v = m.at(s)
        val paint = Paint(Paint.FILTER_BITMAP_FLAG or Paint.ANTI_ALIAS_FLAG)
        fun warp(canvas: Canvas, base: Bitmap, tex: FloatArray) {
            canvas.drawColor(Color.BLACK)
            paint.shader = BitmapShader(base, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP)
            canvas.save(); canvas.scale(k, k)
            canvas.drawVertices(Canvas.VertexMode.TRIANGLES, v.size, v, 0, tex, 0, null, 0,
                m.indices, 0, m.indices.size, paint)
            canvas.restore()
            paint.shader = null
        }
        val c = Canvas(out)
        warp(c, a, m.a)
        warp(Canvas(tmp), b, m.b)
        c.drawBitmap(tmp, 0f, 0f, Paint().apply { alpha = (s * 255).roundToInt() })
    }
}
