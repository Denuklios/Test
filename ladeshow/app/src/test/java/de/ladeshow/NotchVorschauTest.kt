package de.ladeshow

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.view.View
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.io.File

/** Zeichnet die Notch-Zustände in app/build/vorschau/notch.png */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [34], qualifiers = "w411dp-h891dp-xxhdpi")
class NotchVorschauTest {
    @Test
    fun bilder() {
        val out = File("build/vorschau").apply { mkdirs() }
        val w = 1233; val h = 660
        val art = Bitmap.createBitmap(64, 64, Bitmap.Config.ARGB_8888).apply {
            val g = Canvas(this)
            val p = android.graphics.Paint().apply { shader = android.graphics.LinearGradient(0f, 0f, 64f, 64f, 0xFFFF3D77.toInt(), 0xFFFFB000.toInt(), android.graphics.Shader.TileMode.CLAMP) }
            g.drawRect(0f, 0f, 64f, 64f, p)
        }
        val music = NotchView.Media("Sommer in der Stadt", "Die Beispielband", art, true, 62_000, 200_000, 0, 0f)
        val states = listOf<(NotchView) -> Unit>(
            { it.jumpTo(null) },
            { it.leftItem = 3; it.rightItem = 4; it.jumpTo(null) },
            { it.media = music; it.jumpTo(null) },
            { it.charging = true; it.level = 23; it.jumpTo(null) },
            { it.media = music; it.jumpTo(NotchView.Card.MEDIA) },
            { it.note = NotchView.Note("Nachrichten", "Anna", "Kommst du heute Abend zum Essen? Wir haben genug da.", null); it.jumpTo(NotchView.Card.NOTIF) },
            { it.charging = true; it.level = 23; it.chargeTitle = "Wird geladen"; it.chargeLine = "⚡ 9,6 W · normal"; it.jumpTo(NotchView.Card.CHARGE) },
            { it.level = 81; it.jumpTo(NotchView.Card.INFO) }
        )
        val sheet = Bitmap.createBitmap(w * 2 + 20, h * 4 + 60, Bitmap.Config.ARGB_8888)
        val sc = Canvas(sheet); sc.drawColor(Color.DKGRAY)
        states.forEachIndexed { i, set ->
            val v = NotchView(RuntimeEnvironment.getApplication())
            v.baseW = 330; v.baseH = 96; v.topSpace = 130; v.topPad = 24
            val dot = Bitmap.createBitmap(64, 64, Bitmap.Config.ARGB_8888).also { b -> Canvas(b).drawCircle(32f, 32f, 26f, android.graphics.Paint().apply { color = Color.WHITE }) }
            v.leftItem = 2; v.rightItem = 1; v.icons = listOf(dot, dot); v.net = "WLAN"; v.alarm = "06:30"; v.level = 81
            set(v)
            v.wide = v.card != null
            v.measure(View.MeasureSpec.makeMeasureSpec(w, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(h, View.MeasureSpec.EXACTLY))
            v.layout(0, 0, w, h)
            val b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
            val c = Canvas(b)
            // ein paar Bilder laufen lassen, damit Funken und Ringe zu sehen sind
            repeat(10) { c.drawColor(0xFF2B3446.toInt()); v.draw(c); Thread.sleep(25) }
            sc.drawBitmap(b, ((i % 2) * (w + 20)).toFloat(), ((i / 2) * (h + 20)).toFloat(), null)
        }
        File(out, "notch.png").outputStream().use { Bitmap.createScaledBitmap(sheet, sheet.width / 2, sheet.height / 2, true).compress(Bitmap.CompressFormat.PNG, 100, it) }
    }
}
