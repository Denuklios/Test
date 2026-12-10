package de.nordlicht.os

import android.graphics.Bitmap
import android.graphics.Canvas
import android.os.Looper
import android.view.View
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.io.File

/** Zeichnet die Oberflächen als Bilder (build/screens) – zum Anschauen ohne Handy */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [34], qualifiers = "w400dp-h880dp-xhdpi")
class ScreenshotTest {

    private fun shot(v: View, name: String) {
        repeat(5) { shadowOf(Looper.getMainLooper()).idleFor(java.time.Duration.ofMillis(200)) }
        val b = Bitmap.createBitmap(v.width, v.height, Bitmap.Config.ARGB_8888)
        v.draw(Canvas(b))
        val dir = File(System.getProperty("user.dir"), "build/screens").apply { mkdirs() }
        File(dir, "$name.png").outputStream().use { b.compress(Bitmap.CompressFormat.PNG, 100, it) }
    }

    @Test fun screens() {
        val ctx = org.robolectric.RuntimeEnvironment.getApplication()
        Prefs(ctx).apply { setupDone = true; bootAnimation = false; animations = false; notes = mutableListOf("Milch und Brot kaufen", "Reifen wechseln Samstag") }
        val c = Robolectric.buildActivity(HomeActivity::class.java).setup()
        val a = c.get()
        val root = a.window.decorView
        shot(root, "1-start")
        a.openUniverse(); shot(root, "2-universum")
        a.closeUniverse(); a.openControl(); shot(root, "3-zentrale")
        a.closeControl(); a.openToday(); shot(root, "4-heute")
        a.closeToday(); repeat(3) { shadowOf(Looper.getMainLooper()).idleFor(java.time.Duration.ofMillis(400)) }
        a.openSettings(); shot(root, "5-systemsteuerung")
        a.overlay.closeAll(); repeat(3) { shadowOf(Looper.getMainLooper()).idleFor(java.time.Duration.ofMillis(400)) }
        Setup(a).show(); shot(root, "6-einrichtung")
        a.overlay.closeAll(); repeat(3) { shadowOf(Looper.getMainLooper()).idleFor(java.time.Duration.ofMillis(400)) }
        Prefs(ctx).theme = "nordlicht"; Prefs(ctx).animations = true; a.themeChanged(); shot(root, "1b-nordlicht-strahlen")
        Prefs(ctx).theme = "glut"; Prefs(ctx).clockStyle = "analog"; a.themeChanged(); shot(root, "7-glut-analog")
        // Thema mit Foto aus dem Themen-Laden
        val tj = org.json.JSONObject(java.io.File(System.getProperty("user.dir"), "../server/themen/themen.json").readText()).getJSONArray("themen")
        for (i in 0 until tj.length()) { val j = tj.getJSONObject(i); if (true)
            Themes.save(ctx, j, j.optString("image").takeIf { it.isNotEmpty() }?.let { java.io.File(System.getProperty("user.dir"), "../server/themen/" + it).readBytes() },
                j.optJSONObject("icons")?.optString("frame")?.takeIf { it.isNotEmpty() }?.let { java.io.File(System.getProperty("user.dir"), "../server/themen/" + it).readBytes() }) }
        Prefs(ctx).clockStyle = "digital"
        for (id in listOf("bergsee", "wunschfabrik", "julekontor", "weihnachten", "leuchtturm", "winterwald", "galaxie")) { Prefs(ctx).theme = id; a.themeChanged(); shot(root, "9-thema-" + id); a.openUniverse(); shot(root, "9-apps-" + id); a.closeUniverse(); repeat(3) { shadowOf(Looper.getMainLooper()).idleFor(java.time.Duration.ofMillis(400)) } }
        a.openSettings(); shot(root, "9b-systemsteuerung-themen")
        a.overlay.closeAll(); repeat(3) { shadowOf(Looper.getMainLooper()).idleFor(java.time.Duration.ofMillis(400)) }
        val bv = BootView(a, NordTheme.byId("nordlicht")) {}
        bv.measure(View.MeasureSpec.makeMeasureSpec(root.width, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(root.height, View.MeasureSpec.EXACTLY))
        bv.layout(0, 0, root.width, root.height)
        bv.t = 0.8f
        shot(bv, "8-startanimation")
    }
}
