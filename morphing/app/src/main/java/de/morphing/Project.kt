package de.morphing

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapShader
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.ImageDecoder
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Shader
import android.net.Uri
import java.io.File
import java.util.UUID
import kotlin.math.roundToInt

/** Ein Bild der Reihe */
class Photo(val file: File) {
    val name: String get() = file.name
    var bmp: Bitmap? = null
    var faces: List<Face> = emptyList()
    var analyzed = false
    var sel = -1                 // gewähltes Gesicht
    var userPicked = false       // von Hand gewählt (sonst automatisch das passende)
    var detail: FacePoints? = null
    var detailFor = -2
    var error: String? = null
}

/** Fertig vorbereitetes Bild in Ausgabegröße (angepasst oder nur eingepasst) */
class Frame(val base: Bitmap, val pts: FacePoints?, val photo: Photo)

/** Alle Bilder, Einstellungen und das Morphen. Änderungen nur über den Arbeits-Thread (MainActivity.work). */
class Project(private val ctx: Context) {
    private val sp = ctx.getSharedPreferences("project", Context.MODE_PRIVATE)
    private val dir = File(ctx.filesDir, "photos").apply { mkdirs() }

    val photos = ArrayList<Photo>()
    var align: Boolean
        get() = sp.getBoolean("align", false)
        set(v) { sp.edit().putBoolean("align", v).apply() }
    var holdMs: Int
        get() = sp.getInt("hold", 500)
        set(v) { sp.edit().putInt("hold", v).apply() }
    var transMs: Int
        get() = sp.getInt("trans", 1500)
        set(v) { sp.edit().putInt("trans", v).apply() }

    /** Ausgabegröße (aus dem ersten Bild) */
    @Volatile var width = 1024; private set
    @Volatile var height = 1024; private set
    /** Fertige Bilder für Vorschau und Video – wird als Ganzes ausgetauscht */
    @Volatile var frames: List<Frame> = emptyList(); private set
    @Volatile private var meshes = HashMap<Int, MorphMesh>()

    init {
        val order = sp.getString("order", "")!!.split('/').filter { it.isNotBlank() }
        for (n in order) {
            val f = File(dir, n)
            if (f.exists()) photos.add(Photo(f).apply {
                if (sp.contains("sel_$n")) { sel = sp.getInt("sel_$n", -1); userPicked = true }
            })
        }
    }

    private fun save() {
        val e = sp.edit().putString("order", photos.joinToString("/") { it.name })
        for (p in photos) if (p.userPicked) e.putInt("sel_${p.name}", p.sel) else e.remove("sel_${p.name}")
        e.apply()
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

    fun remove(p: Photo) { photos.remove(p); p.file.delete(); save() }
    fun move(p: Photo, to: Int) {
        photos.remove(p); photos.add(to.coerceIn(0, photos.size), p)
        save()
    }
    fun pickFace(p: Photo, i: Int) { p.sel = i; p.userPicked = true; save() }

    /** Alles neu vorbereiten: Gesichter suchen, passende Gesichter wählen, anpassen. Im Arbeits-Thread aufrufen. */
    fun rebuild(progress: (String) -> Unit = {}) {
        val list = photos.toList()
        list.forEachIndexed { idx, p ->
            if (p.bmp == null) p.bmp = try {
                ImageDecoder.decodeBitmap(ImageDecoder.createSource(p.file)) { d, _, _ -> d.allocator = ImageDecoder.ALLOCATOR_SOFTWARE }
            } catch (e: Exception) { p.error = "Bild nicht lesbar"; null }
            if (!p.analyzed && p.bmp != null) {
                progress("Suche Gesichter … ${idx + 1}/${list.size}")
                p.faces = try { Faces.find(p.bmp!!) } catch (e: Exception) { p.error = "Gesichtserkennung: ${e.message}"; emptyList() }
                p.analyzed = true
                if (p.sel >= p.faces.size) { p.sel = -1; p.userPicked = false }
            }
        }
        // Vorlage = erstes Bild; dort das größte Gesicht, falls nicht gewählt
        val ref = list.firstOrNull()
        if (ref != null && !ref.userPicked) ref.sel = if (ref.faces.isEmpty()) -1 else 0
        val refMarks = ref?.faces?.getOrNull(ref.sel)?.marks
        for (p in list.drop(1)) if (!p.userPicked) p.sel = Faces.bestMatch(p.faces, refMarks)
        for (p in list) {
            val f = p.faces.getOrNull(p.sel)
            if (f == null) { p.detail = null; p.detailFor = -1; continue }
            if (p.detailFor != p.sel) {
                progress("Gesicht vermessen …")
                p.detail = try { Faces.detail(p.bmp!!, f) } catch (_: Exception) { f.marks }
                p.detailFor = p.sel
            }
        }

        // Ausgabegröße vom ersten Bild: lange Seite 1024, durch 16 teilbar (für das Video)
        val rb = ref?.bmp
        if (rb != null) {
            val long = maxOf(rb.width, rb.height).toFloat()
            width = ((rb.width / long * 1024 / 16).roundToInt() * 16).coerceAtLeast(16)
            height = ((rb.height / long * 1024 / 16).roundToInt() * 16).coerceAtLeast(16)
        }
        val w = width; val h = height
        progress("Bilder vorbereiten …")
        var refCanvas: FacePoints? = null
        val out = ArrayList<Frame>()
        for ((i, p) in list.withIndex()) {
            val b = p.bmp ?: continue
            val m = Matrix()
            val sc = minOf(w.toFloat() / b.width, h.toFloat() / b.height)
            m.setScale(sc, sc); m.postTranslate((w - b.width * sc) / 2, (h - b.height * sc) / 2)
            val d = p.detail
            if (align && i > 0 && d != null && refCanvas != null) {
                // „Anpassen“: Gesicht auf Größe, Lage und Neigung des Vorlage-Gesichts bringen
                val (src, dst) = d.common(refCanvas)
                Similarity.fit(src, dst)?.let { m.setValues(it.matrixValues()) }
            }
            val base = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
            Canvas(base).apply { drawColor(Color.BLACK); drawBitmap(b, m, Paint(Paint.FILTER_BITMAP_FLAG)) }
            val pts = d?.map { arr -> FloatArray(arr.size).also { o -> m.mapPoints(o, arr) } }
            if (i == 0) refCanvas = pts
            out.add(Frame(base, pts, p))
        }
        meshes = HashMap()
        frames = out
    }

    fun totalMs(fr: List<Frame> = frames) = Timeline.total(fr.size, holdMs, transMs)

    private fun mesh(fr: List<Frame>, i: Int, w: Int, h: Int): MorphMesh {
        val cache = meshes
        return synchronized(cache) {
            cache.getOrPut(i) {
                val a = fr[i].pts; val b = fr[i + 1].pts
                val (pa, pb) = if (a != null && b != null) a.common(b) else FloatArray(0) to FloatArray(0)
                MorphMesh.build(pa, pb, w, h)
            }
        }
    }

    /** Ein Bild des Films zum Zeitpunkt t (ms) in out zeichnen. tmp: gleich große Hilfsfläche. */
    fun render(t: Int, out: Bitmap, tmp: Bitmap, fr: List<Frame> = frames) {
        val c = Canvas(out)
        c.drawColor(Color.BLACK)
        if (fr.isEmpty()) return
        val w = fr[0].base.width; val h = fr[0].base.height
        val k = out.width.toFloat() / w
        val (i, raw) = Timeline.at(t, fr.size, holdMs, transMs)
        val paint = Paint(Paint.FILTER_BITMAP_FLAG or Paint.ANTI_ALIAS_FLAG)
        if (raw <= 0f || i + 1 >= fr.size) {
            c.save(); c.scale(k, k); c.drawBitmap(fr[i].base, 0f, 0f, paint); c.restore(); return
        }
        val s = Timeline.ease(raw)
        val m = mesh(fr, i, w, h)
        val v = m.at(s)
        fun warp(canvas: Canvas, base: Bitmap, tex: FloatArray) {
            paint.shader = BitmapShader(base, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP)
            canvas.save(); canvas.scale(k, k)
            canvas.drawVertices(Canvas.VertexMode.TRIANGLES, v.size, v, 0, tex, 0, null, 0,
                m.indices, 0, m.indices.size, paint)
            canvas.restore()
            paint.shader = null
        }
        warp(c, fr[i].base, m.a)
        val c2 = Canvas(tmp); c2.drawColor(Color.BLACK)
        warp(c2, fr[i + 1].base, m.b)
        c.drawBitmap(tmp, 0f, 0f, Paint().apply { alpha = (s * 255).roundToInt() })
    }
}
