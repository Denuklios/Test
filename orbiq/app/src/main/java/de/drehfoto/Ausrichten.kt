package de.drehfoto

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Matrix
import android.graphics.Paint
import java.io.File

/** Wendet Align auf die gespeicherten Bilder an. Originale bleiben in original/ erhalten (Ausrichten ausschaltbar). */
object Ausrichten {
    private const val A = 200   // Größe der Analysebilder

    private fun origDir(ctx: Context, id: String) = File(Store.dir(ctx, id), "original")
    private fun orig(ctx: Context, id: String, ring: Int, i: Int) = File(origDir(ctx, id), "r${ring}_%03d.jpg".format(i))

    /** Originale sichern (einmalig) */
    private fun backup(ctx: Context, o: Obj) {
        for ((r, n) in o.rings.withIndex()) for (i in 0 until n) {
            val dst = orig(ctx, o.id, r, i)
            if (!dst.exists()) Store.frame(ctx, o.id, r, i).copyTo(dst)
        }
    }

    /** Bilder ausrichten. progress(fertig, gesamt). Nicht im Haupt-Thread. */
    fun run(ctx: Context, o: Obj, progress: (Int, Int) -> Unit): String {
        backup(ctx, o)
        val fixed = o.modus != Modus.LAUFEN.name
        val total = o.frames * 2
        var done = 0
        val methods = mutableListOf<String>()
        for ((r, n) in o.rings.withIndex()) {
            val masks = ArrayList<BooleanArray?>()
            val small = (0 until n).map { i ->
                val b = Bilder.loadScaled(orig(ctx, o.id, r, i), 800) ?: throw Exception("Bild fehlt")
                masks += Segment.mask(b, A)
                val s = Bitmap.createScaledBitmap(b, A, A, true)
                val px = IntArray(A * A); s.getPixels(px, 0, A, 0, 0, A, A)
                b.recycle(); if (s != b) s.recycle()
                progress(++done, total)
                Align.Img(A, A, px)
            }
            val res = Align.analyze(small, fixed, masks)
            methods += res.method
            for (i in 0 until n) {
                val src = Bilder.loadScaled(orig(ctx, o.id, r, i), Bilder.SIZE) ?: continue
                val out = applyFix(src, res.fixes[i])
                Bilder.save(out, Store.frame(ctx, o.id, r, i))
                out.recycle(); src.recycle()
                progress(++done, total)
            }
        }
        o.aligned = true
        o.changedAt = System.currentTimeMillis()
        Store.save(ctx, o)
        return methods.distinct().joinToString(", ")
    }

    fun applyFix(src: Bitmap, f: Align.Fix): Bitmap {
        val w = src.width; val h = src.height
        val out = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val c = Canvas(out)
        c.drawColor(f.bg)
        val m = Matrix()
        m.postScale(f.scale.toFloat(), f.scale.toFloat(), w / 2f, h / 2f)
        m.postTranslate((f.dx * w).toFloat(), (f.dy * h).toFloat())
        c.drawBitmap(src, m, Paint(Paint.FILTER_BITMAP_FLAG or Paint.ANTI_ALIAS_FLAG))
        return out
    }

    /** Originale zurückholen */
    fun undo(ctx: Context, o: Obj) {
        for ((r, n) in o.rings.withIndex()) for (i in 0 until n) {
            val src = orig(ctx, o.id, r, i)
            if (src.exists()) src.copyTo(Store.frame(ctx, o.id, r, i), overwrite = true)
        }
        o.aligned = false
        o.changedAt = System.currentTimeMillis()
        Store.save(ctx, o)
    }
}
