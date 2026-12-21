package de.ladeshow

import android.graphics.Bitmap
import android.graphics.Canvas
import android.view.View
import android.view.ViewGroup
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.io.File

/** Zeichnet die vier Reiter in app/build/vorschau/reiter.png */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [34], qualifiers = "w411dp-h891dp-xhdpi")
class SettingsVorschauTest {
    @Test
    fun reiter() {
        val w = 822; val h = 1782
        val sheet = Bitmap.createBitmap(w * 4 + 48, h, Bitmap.Config.ARGB_8888)
        val sc = Canvas(sheet); sc.drawColor(android.graphics.Color.DKGRAY)
        for (tab in 0..3) {
            Prefs(RuntimeEnvironment.getApplication()).tab = tab
            val a = Robolectric.buildActivity(MainActivity::class.java).setup().get()
            val v = a.findViewById<ViewGroup>(android.R.id.content)
            v.measure(View.MeasureSpec.makeMeasureSpec(w, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(h, View.MeasureSpec.EXACTLY))
            v.layout(0, 0, w, h)
            val b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
            val c = Canvas(b); c.drawColor(Ui.BG); v.draw(c)
            sc.drawBitmap(b, (tab * (w + 16)).toFloat(), 0f, null)
        }
        File("build/vorschau").mkdirs()
        File("build/vorschau/reiter.png").outputStream().use {
            Bitmap.createScaledBitmap(sheet, sheet.width / 2, sheet.height / 2, true).compress(Bitmap.CompressFormat.PNG, 100, it)
        }
    }
}
