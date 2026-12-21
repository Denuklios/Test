package de.ladeshow

import android.graphics.Bitmap
import android.graphics.Canvas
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
    private val w = 1080; private val h = 2340

    private fun run(name: String, setup: (AnimView) -> Unit, times: List<Long>) {
        val out = File("build/vorschau").apply { mkdirs() }
        val v = AnimView(RuntimeEnvironment.getApplication())
        v.measure(View.MeasureSpec.makeMeasureSpec(w, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(h, View.MeasureSpec.EXACTLY))
        v.layout(0, 0, w, h)
        setup(v)
        var t = 0L
        val tmp = Bitmap.createBitmap(w / 4, h / 4, Bitmap.Config.ARGB_8888)
        for (ms in times) {
            while (t < ms) { ShadowSystemClock.advanceBy(Duration.ofMillis(16)); t += 16
                val c = Canvas(tmp); c.scale(0.25f, 0.25f); v.draw(c) }
            val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
            v.draw(Canvas(bmp))
            File(out, "${name}_${ms}ms.png").outputStream().use { bmp.compress(Bitmap.CompressFormat.PNG, 100, it) }
        }
    }

    @Test
    fun bilder() {
        val times = listOf(300L, 1200L, 2200L, 4000L)
        for (style in (0 until AnimView.STYLES).filter { it != AnimView.RANDOM }) {
            run("stil${style}_an", { it.play(style, AnimView.MODE_CONNECT, 85, "Wird geladen · Netzteil", "Voll in 48 Min", 10); it.setLine3("⚡ 18 W · Schnellladen") }, times)
            run("stil${style}_ab", { it.play(style, AnimView.MODE_DISCONNECT, 73, "Kabel getrennt", "", 10) }, times)
        }
        run("voll", { it.play(0, AnimView.MODE_FULL, 100, "Voll geladen ✓", "Kabel kann ab – das schont den Akku", 10) }, times)
        run("leer", { it.play(1, AnimView.MODE_LOW, 14, "Akku fast leer – 14 %", "Häng mich ans Kabel!", 10) }, times)
        run("kabellos", { it.play(2, AnimView.MODE_CONNECT, 60, "Wird geladen · kabellos", "", 10, wireless = true, theme = 1) }, times)
        run("regenbogen", { it.play(5, AnimView.MODE_CONNECT, 60, "Wird geladen", "", 10, theme = 5) }, times)
        run("nacht", { it.play(0, AnimView.MODE_CONNECT, 64, "", "", 4); it.setLine3("⚡ 9,5 W · normal"); it.enterNight() }, listOf(500L))
    }
}
