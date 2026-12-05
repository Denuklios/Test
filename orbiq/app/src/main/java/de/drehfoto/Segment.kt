package de.drehfoto

import android.content.Context
import android.graphics.Bitmap
import com.google.android.gms.common.moduleinstall.ModuleInstall
import com.google.android.gms.common.moduleinstall.ModuleInstallRequest
import com.google.android.gms.tasks.Tasks
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.segmentation.subject.SubjectSegmentation
import com.google.mlkit.vision.segmentation.subject.SubjectSegmenterOptions
import java.util.concurrent.TimeUnit

/**
 * Produkt vom Hintergrund trennen – mit der Objekterkennung von Google (ML Kit), die direkt im Handy läuft
 * (kostenlos, ohne Internet-Dienst; das Modell lädt Google Play einmalig nach).
 * Fällt auf die eigene Farb-Erkennung (Align.mask) zurück, solange das Modell noch nicht da ist.
 */
object Segment {
    private val client by lazy {
        SubjectSegmentation.getClient(SubjectSegmenterOptions.Builder().enableForegroundConfidenceMask().build())
    }

    /** Modell schon beim App-Start laden lassen, damit es bei der ersten Aufnahme bereit ist. */
    fun prefetch(ctx: Context) {
        try { ModuleInstall.getClient(ctx).installModules(ModuleInstallRequest.newBuilder().addApi(client).build()) } catch (_: Throwable) {}
    }

    /** Maske (s×s) des Produkts; nicht im Haupt-Thread. */
    fun mask(b: Bitmap, s: Int): BooleanArray? {
        val ml = try {
            val src = Bitmap.createScaledBitmap(b, 512, 512, true)
            val r = Tasks.await(client.process(InputImage.fromBitmap(src, 0)), 20, TimeUnit.SECONDS)
            val fb = r.foregroundConfidenceMask
            if (src != b) src.recycle()
            if (fb == null) null else {
                fb.rewind()
                val big = FloatArray(512 * 512); fb.get(big)
                BooleanArray(s * s) { p -> big[(p / s * 512 / s) * 512 + (p % s) * 512 / s] > 0.5f }
            }
        } catch (_: Throwable) { null }
        if (ml != null && ml.count { it } > s * s / 200) return Align.keepCentral(ml, s, s)
        return Align.mask(Align.Img(s, s, IntArray(s * s).also { px ->
            val sm = Bitmap.createScaledBitmap(b, s, s, true); sm.getPixels(px, 0, s, 0, 0, s, s); if (sm != b) sm.recycle()
        }))
    }
}
