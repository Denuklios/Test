package de.drehfoto

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import android.media.ExifInterface
import android.media.MediaMetadataRetriever
import java.io.File
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min

/** Bildbearbeitung: quadratisch zuschneiden, verkleinern, Video-Bilder herausholen, Bewegung messen. */
object Bilder {
    const val SIZE = 1400        // Kantenlänge der fertigen Bilder (reicht für Website + Zoom)
    const val QUALITY = 86

    /** Foto von der Kamera → quadratischer Ausschnitt aus der Mitte → Ziel-Datei. */
    fun processPhoto(src: File, dst: File): Bitmap {
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeFile(src.path, bounds)
        var sample = 1
        while (min(bounds.outWidth, bounds.outHeight) / (sample * 2) >= SIZE) sample *= 2
        val raw = BitmapFactory.decodeFile(src.path, BitmapFactory.Options().apply { inSampleSize = sample })
            ?: throw Exception("Foto konnte nicht gelesen werden")
        val rot = when (ExifInterface(src.path).getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL)) {
            ExifInterface.ORIENTATION_ROTATE_90 -> 90
            ExifInterface.ORIENTATION_ROTATE_180 -> 180
            ExifInterface.ORIENTATION_ROTATE_270 -> 270
            else -> 0
        }
        val out = squareScaled(raw, rot)
        save(out, dst)
        src.delete()
        return out
    }

    /** Mitte quadratisch ausschneiden, drehen und auf SIZE bringen. */
    fun squareScaled(raw: Bitmap, rotation: Int): Bitmap {
        val s = min(raw.width, raw.height)
        val x = (raw.width - s) / 2
        val y = (raw.height - s) / 2
        val m = Matrix()
        val scale = min(1f, SIZE.toFloat() / s)
        m.postScale(scale, scale)
        if (rotation != 0) m.postRotate(rotation.toFloat())
        val out = Bitmap.createBitmap(raw, x, y, s, s, m, true)
        if (out != raw) raw.recycle()
        return out
    }

    fun save(b: Bitmap, dst: File) {
        dst.parentFile?.mkdirs()
        val tmp = File(dst.path + ".tmp")
        tmp.outputStream().use { b.compress(Bitmap.CompressFormat.JPEG, QUALITY, it) }
        tmp.renameTo(dst)
    }

    /**
     * Holt aus dem Drehteller-Video [count] gleichmäßig verteilte Bilder einer Umdrehung
     * (von startMs bis startMs + periodMs) und speichert sie.
     */
    fun extractFrames(video: File, startMs: Long, periodMs: Long, count: Int, dst: (Int) -> File, progress: (Int) -> Unit) {
        val r = MediaMetadataRetriever()
        try {
            r.setDataSource(video.path)
            val rot = r.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_ROTATION)?.toIntOrNull() ?: 0
            val vw = r.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_WIDTH)?.toIntOrNull() ?: 0
            val vh = r.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_HEIGHT)?.toIntOrNull() ?: 0
            val dur = r.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION)?.toLongOrNull() ?: 0
            for (i in 0 until count) {
                var t = startMs + periodMs * i / count
                if (dur > 0) t = min(t, dur - 1)
                val bmp = r.getFrameAtTime(t * 1000, MediaMetadataRetriever.OPTION_CLOSEST)
                    ?: r.getFrameAtTime(t * 1000, MediaMetadataRetriever.OPTION_CLOSEST_SYNC)
                    ?: throw Exception("Bild ${i + 1} konnte nicht aus dem Video gelesen werden")
                // Manche Handys liefern das Bild schon gedreht, andere nicht
                val alreadyRotated = (rot == 90 || rot == 270) && vw != vh &&
                    ((bmp.width > bmp.height) != (vw > vh))
                val out = squareScaled(bmp, if (alreadyRotated) 0 else rot)
                save(out, dst(i))
                out.recycle()
                progress(i + 1)
            }
        } finally {
            r.release()
        }
    }

    /** Winziges Graustufenbild (32×32) aus der Bildmitte – zum Vergleichen von Bildern. */
    fun signature(b: Bitmap): IntArray {
        val s = min(b.width, b.height)
        val small = Bitmap.createScaledBitmap(Bitmap.createBitmap(b, (b.width - s) / 2, (b.height - s) / 2, s, s), 32, 32, true)
        val px = IntArray(32 * 32)
        small.getPixels(px, 0, 32, 0, 0, 32, 32)
        return IntArray(px.size) { val c = px[it]; ((c shr 16 and 255) * 3 + (c shr 8 and 255) * 6 + (c and 255)) / 10 }
    }

    /** Mittlerer Unterschied zweier Signaturen (0 = gleich, ~255 = völlig anders). Helligkeit wird ausgeglichen. */
    fun diff(a: IntArray, b: IntArray): Double {
        val ma = a.average(); val mb = b.average()
        var sum = 0.0
        for (i in a.indices) sum += abs((a[i] - ma) - (b[i] - mb))
        return sum / a.size
    }

    fun loadScaled(f: File, maxSide: Int): Bitmap? {
        val o = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeFile(f.path, o)
        var s = 1
        while (max(o.outWidth, o.outHeight) / (s * 2) >= maxSide) s *= 2
        return BitmapFactory.decodeFile(f.path, BitmapFactory.Options().apply { inSampleSize = s })
    }
}
