package de.drehfoto

import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.os.Looper
import android.view.View
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.io.File

/** Rendert die Bildschirme als PNG nach build/screens/ – zum Prüfen des Designs. */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [34], qualifiers = "w393dp-h852dp-xxhdpi")
class ScreensTest {
    private val out = File(System.getProperty("user.dir"), "build/screens").apply { mkdirs() }

    private fun shot(v: View, name: String) {
        repeat(5) { shadowOf(Looper.getMainLooper()).idle(); Thread.sleep(150) }
        val w = v.rootView.width; val h = v.rootView.height
        val b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        v.rootView.draw(Canvas(b))
        File(out, "$name.png").outputStream().use { b.compress(Bitmap.CompressFormat.PNG, 100, it) }
    }

    private fun fakeProduct(name: String, color: Int, online: Boolean, rings: Int = 1): Obj {
        val ctx = RuntimeEnvironment.getApplication()
        val id = Store.newId(name)
        for (r in 0 until rings) for (i in 0 until 12) {
            val b = Bitmap.createBitmap(600, 600, Bitmap.Config.ARGB_8888)
            val c = Canvas(b); c.drawColor(0xFFF3F1EC.toInt())
            val p = Paint(Paint.ANTI_ALIAS_FLAG)
            val wdt = 120 + 90 * Math.abs(Math.cos(i * Math.PI / 6)).toFloat()
            p.color = 0x33000000; c.drawOval(300 - wdt, 470f, 300 + wdt, 500f, p)
            p.color = color; c.drawRoundRect(300 - wdt / 1.4f, 150f, 300 + wdt / 1.4f, 480f, 40f, 40f, p)
            p.color = Color.WHITE; p.alpha = 90; c.drawRoundRect(300 - wdt / 2f, 180f, 300 - wdt / 3f, 440f, 20f, 20f, p)
            Bilder.save(b, Store.frame(ctx, id, r, i))
        }
        val o = Obj(id, name, System.currentTimeMillis(), MutableList(rings) { 12 }, Modus.LAUFEN.name, aligned = true)
        if (online) { o.changedAt = 1; o.uploadedAt = 2 }
        Store.save(ctx, o)
        return o
    }

    @Test fun screens() {
        val leer = Robolectric.buildActivity(MainActivity::class.java).setup().get()
        shot(leer.window.decorView, "1-start-leer")

        val a = fakeProduct("Teddy Honigbär", 0xFFB7793F.toInt(), true, rings = 2)
        fakeProduct("Vase Nordlicht", 0xFF3B82F6.toInt(), false)
        fakeProduct("Weihnachtsmann Deluxe mit Laterne", 0xFFDC2626.toInt(), true)
        val main = Robolectric.buildActivity(MainActivity::class.java).setup().get()
        shot(main.window.decorView, "2-start")

        val v = Robolectric.buildActivity(ViewerActivity::class.java,
            Intent(RuntimeEnvironment.getApplication(), ViewerActivity::class.java).putExtra("id", a.id)).setup().get()
        shot(v.window.decorView, "3-produkt-online")
        // weiter unten: 3D-Karte (ohne und mit Modell)
        fun scrolled(act: android.app.Activity, name: String) {
            val sv = (act.window.decorView.findViewById<android.view.ViewGroup>(android.R.id.content)).getChildAt(0) as android.widget.ScrollView
            shadowOf(Looper.getMainLooper()).idle(); sv.scrollTo(0, 2200); shot(act.window.decorView, name)
        }
        scrolled(v, "3b-produkt-3d-erstellen")
        Modell.glb(RuntimeEnvironment.getApplication(), a.id).writeBytes(ByteArray(10))
        val v2 = Robolectric.buildActivity(ViewerActivity::class.java,
            Intent(RuntimeEnvironment.getApplication(), ViewerActivity::class.java).putExtra("id", a.id)).setup().get()
        scrolled(v2, "3c-produkt-3d-fertig")

        val cap = Robolectric.buildActivity(CaptureActivity::class.java).setup().get()
        shot(cap.window.decorView, "4-aufnahme")

        // wie auf Roberts Handy: größere Schrift
        RuntimeEnvironment.setFontScale(1.3f)
        Prefs(RuntimeEnvironment.getApplication()).modus = Modus.HAND.name
        val big = Robolectric.buildActivity(CaptureActivity::class.java).setup().get()
        shot(big.window.decorView, "5-aufnahme-grosse-schrift")
    }
}
