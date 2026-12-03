package de.morphing

import android.graphics.Bitmap
import android.graphics.RectF
import com.google.android.gms.tasks.Tasks
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.face.FaceContour
import com.google.mlkit.vision.face.FaceDetection
import com.google.mlkit.vision.face.FaceDetectorOptions
import com.google.mlkit.vision.face.FaceLandmark
import kotlin.math.hypot

/** Ein gefundenes Gesicht: Rahmen + 10 Merkpunkte (Augen, Nase, Mund …) */
class Face(val box: RectF, val marks: FacePoints) {
    /** Größe des Gesichts (für den Vergleich): Diagonale des Rahmens */
    val size get() = hypot(box.width(), box.height())
}

/** Gesichtserkennung im Gerät (ML Kit, Modell in der App enthalten). */
object Faces {
    private val all by lazy {
        FaceDetection.getClient(FaceDetectorOptions.Builder()
            .setPerformanceMode(FaceDetectorOptions.PERFORMANCE_MODE_ACCURATE)
            .setLandmarkMode(FaceDetectorOptions.LANDMARK_MODE_ALL)
            .setMinFaceSize(0.04f).build())
    }
    // Feine Umrisse liefert ML Kit nur für das größte Gesicht – deshalb wird dafür ein Ausschnitt verwendet
    private val contours by lazy {
        FaceDetection.getClient(FaceDetectorOptions.Builder()
            .setPerformanceMode(FaceDetectorOptions.PERFORMANCE_MODE_ACCURATE)
            .setContourMode(FaceDetectorOptions.CONTOUR_MODE_ALL).build())
    }

    private val MARKS = intArrayOf(
        FaceLandmark.LEFT_EYE, FaceLandmark.RIGHT_EYE, FaceLandmark.NOSE_BASE, FaceLandmark.MOUTH_LEFT,
        FaceLandmark.MOUTH_RIGHT, FaceLandmark.MOUTH_BOTTOM, FaceLandmark.LEFT_CHEEK, FaceLandmark.RIGHT_CHEEK,
        FaceLandmark.LEFT_EAR, FaceLandmark.RIGHT_EAR
    )
    private val CONTOURS = intArrayOf(
        FaceContour.FACE, FaceContour.LEFT_EYEBROW_TOP, FaceContour.LEFT_EYEBROW_BOTTOM, FaceContour.RIGHT_EYEBROW_TOP,
        FaceContour.RIGHT_EYEBROW_BOTTOM, FaceContour.LEFT_EYE, FaceContour.RIGHT_EYE, FaceContour.UPPER_LIP_TOP,
        FaceContour.UPPER_LIP_BOTTOM, FaceContour.LOWER_LIP_TOP, FaceContour.LOWER_LIP_BOTTOM, FaceContour.NOSE_BRIDGE,
        FaceContour.NOSE_BOTTOM, FaceContour.LEFT_CHEEK, FaceContour.RIGHT_CHEEK
    )

    /** Alle Gesichter im Bild, größtes zuerst. Nicht im Haupt-Thread aufrufen. */
    fun find(bmp: Bitmap): List<Face> {
        val res = Tasks.await(all.process(InputImage.fromBitmap(bmp, 0)))
        return res.map { f ->
            val g = HashMap<Int, FloatArray>()
            for (t in MARKS) f.getLandmark(t)?.position?.let { g[1000 + t] = floatArrayOf(it.x, it.y) }
            Face(RectF(f.boundingBox), FacePoints(g))
        }.sortedByDescending { it.size }
    }

    /** Feine Punkte (Kinnlinie, Augen, Brauen, Lippen, Nase) für das gewählte Gesicht, in Bildkoordinaten. */
    fun detail(bmp: Bitmap, face: Face): FacePoints {
        val b = face.box
        val pad = maxOf(b.width(), b.height()) * 0.6f
        val l = (b.left - pad).toInt().coerceIn(0, bmp.width - 1)
        val t = (b.top - pad).toInt().coerceIn(0, bmp.height - 1)
        val r = (b.right + pad).toInt().coerceIn(l + 1, bmp.width)
        val bo = (b.bottom + pad).toInt().coerceIn(t + 1, bmp.height)
        val crop = Bitmap.createBitmap(bmp, l, t, r - l, bo - t)
        val found = try { Tasks.await(contours.process(InputImage.fromBitmap(crop, 0))) } catch (_: Exception) { emptyList() }
        val cx = b.centerX() - l; val cy = b.centerY() - t
        val f = found.minByOrNull { hypot(it.boundingBox.exactCenterX() - cx, it.boundingBox.exactCenterY() - cy) }
        val g = HashMap(face.marks.groups)
        if (f != null) for (type in CONTOURS) {
            val pts = f.getContour(type)?.points ?: continue
            if (pts.isEmpty()) continue
            g[type] = FloatArray(pts.size * 2).also { a -> pts.forEachIndexed { i, p -> a[2 * i] = p.x + l; a[2 * i + 1] = p.y + t } }
        }
        if (crop !== bmp) crop.recycle()
        return FacePoints(g)
    }

    /**
     * Welches Gesicht im Bild passt am besten zum Vorlage-Gesicht? Verglichen wird die Form
     * (Abstände von Augen, Nase, Mund im Verhältnis), bei Gleichstand gewinnt das größere.
     */
    fun bestMatch(faces: List<Face>, ref: FacePoints?): Int {
        if (faces.isEmpty()) return -1
        if (ref == null || faces.size == 1) return 0
        var best = 0; var bestScore = Double.MAX_VALUE
        faces.forEachIndexed { i, f ->
            val (a, b) = f.marks.common(ref)
            val s = Similarity.fit(a, b)
            val score = if (s == null) 1e9 else {
                val m = s.apply(a); var e = 0.0
                for (k in m.indices) e += (m[k] - b[k]).toDouble().let { it * it }
                e / (a.size / 2) + i * 0.5 // Abweichung in Pixeln², kleiner Bonus fürs größere Gesicht
            }
            if (score < bestScore) { bestScore = score; best = i }
        }
        return best
    }
}
