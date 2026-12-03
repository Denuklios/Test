package de.ladeshow

import android.graphics.Bitmap
import android.graphics.Canvas
import android.os.SystemClock
import android.view.View
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import org.robolectric.shadows.ShadowSystemClock
import java.io.File
import java.time.Duration

/** Zeichnet jede Animation zu mehreren Zeitpunkten in PNG-Dateien (app/build/vorschau/). */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [34], qualifiers = "w411dp-h891dp-xxhdpi")
class VorschauTest {
    @Test
    fun bilder() {
        val out = File("build/vorschau").apply { mkdirs() }
        val ctx = RuntimeEnvironment.getApplication()
        for (style in 0..2) for (connected in listOf(true, false)) {
            val v = AnimView(ctx)
            val w = 1080; val h = 2340
            v.measure(View.MeasureSpec.makeMeasureSpec(w, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(h, View.MeasureSpec.EXACTLY))
            v.layout(0, 0, w, h)
            v.play(style, connected, 73, if (connected) "Wird geladen · Netzteil" else "Kabel getrennt", if (connected) "Voll in 48 Min" else "", 10)
            var t = 0L
            for (ms in listOf(300L, 1200L, 2200L, 6000L)) {
                while (t < ms) { ShadowSystemClock.advanceBy(Duration.ofMillis(16)); t += 16
                    val bmp = Bitmap.createBitmap(w / 4, h / 4, Bitmap.Config.ARGB_8888); val c = Canvas(bmp); c.scale(0.25f, 0.25f); v.draw(c) }
                val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
                v.draw(Canvas(bmp))
                File(out, "stil${style}_${if (connected) "an" else "ab"}_${ms}ms.png").outputStream().use { bmp.compress(Bitmap.CompressFormat.PNG, 100, it) }
            }
        }
    }
}
