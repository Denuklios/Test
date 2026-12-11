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

@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [34], qualifiers = "w400dp-h880dp-xhdpi")
class HomeStylesTest {
    private fun idle() = repeat(8) { shadowOf(Looper.getMainLooper()).idleFor(java.time.Duration.ofMillis(250)) }
    private fun shot(v: View, name: String) {
        idle(); repeat(6) { Thread.sleep(500); idle() }
        val b = Bitmap.createBitmap(v.width, v.height, Bitmap.Config.ARGB_8888); v.draw(Canvas(b))
        repeat(6) { Thread.sleep(500); idle() }; v.draw(Canvas(b))
        val dir = File(System.getProperty("user.dir"), "build/screens").apply { mkdirs() }
        File(dir, "$name.png").outputStream().use { b.compress(Bitmap.CompressFormat.PNG, 100, it) }
    }

    @Test fun styles() {
        val ctx = org.robolectric.RuntimeEnvironment.getApplication()
        Prefs(ctx).apply {
            setupDone = true; jarvisWake = false; bootAnimation = false; animations = false; theme = "nordlicht"; dock = mutableListOf("nord:telefon", "nord:nachrichten", "nord:kamera")
            favorites = mutableListOf("nord:uhr", "nord:rechner", "nord:notizen", "nord:kontakte", "nord:musik", "nord:kalender", "nord:wetter", "nord:galerie", "nord:netz")
        }
        val c = Robolectric.buildActivity(HomeActivity::class.java).setup()
        val a = c.get(); val root = a.window.decorView
        for ((id, _) in HomeStyles.ALL) { Prefs(ctx).homeStyle = id; a.themeChanged(); shot(root, "home-$id") }
        Prefs(ctx).homeStyle = "fach"; Prefs(ctx).panelRows = 1; a.themeChanged(); shot(root, "home-fach-1zeile")
        Prefs(ctx).panelRows = 2; a.themeChanged()
        AppPicker(a) {}.show(); shot(root, "home-picker")
        a.overlay.closeAll(); a.home.setEditing(true); shot(root, "home-bearbeiten")
        Prefs(ctx).homeBlocks = mutableListOf("suche", "uhr", "infos", "termine", "apps"); a.home.buildBlocks(); shot(root, "home-umgestellt")
        a.home.setEditing(false); shot(root, "home-umgestellt-fertig")
        // Weihnachten: Kugeln mit Schneehaube, rund und eckig
        val dir = File(System.getProperty("user.dir"), "../server/themen")
        val j = org.json.JSONObject(File(dir, "themen.json").readText()).getJSONArray("themen").let { arr -> (0 until arr.length()).map { arr.getJSONObject(it) }.first { it.getString("id") == "weihnachten" } }
        val ic = j.getJSONObject("icons")
        Themes.save(ctx, j, File(dir, j.getString("image")).readBytes(), File(dir, ic.getString("frame")).readBytes(), File(dir, ic.getString("frameSquare")).readBytes(), ic.getJSONArray("variants").let { v -> (0 until v.length()).map { File(dir, v.getString(it)).readBytes() } })
        Prefs(ctx).homeBlocks = HomeBlocks.DEFAULT.toMutableList(); a.home.buildBlocks()
        Prefs(ctx).theme = "weihnachten"; Prefs(ctx).iconShape = "rund"; a.themeChanged(); shot(root, "xmas-rund")
        Prefs(ctx).iconShape = "eckig"; a.themeChanged(); shot(root, "xmas-eckig")
        Prefs(ctx).iconShape = "rund"; Prefs(ctx).homeStyle = "ring"
        val fav0 = Prefs(ctx).favorites
        Prefs(ctx).favorites = (fav0 + listOf("nord:telefon", "nord:nachrichten", "nord:kamera", "nord:einstellungen", "nord:dateien")).distinct().toMutableList()
        a.themeChanged(); shot(root, "xmas-ring")
        org.junit.Assert.assertTrue("Kreis kennt seinen Platz", RingView.capacity >= 6)
        Prefs(ctx).favorites = fav0; Prefs(ctx).homeStyle = "fach"
        // fremde Apps auf Kugeln: eckiges Vollbild-Symbol (wie Shifter) und adaptives Symbol
        Prefs(ctx).iconShape = "rund"; a.themeChanged(); idle()
        val th = NordTheme.current(ctx)
        val tf = Apps::class.java.getDeclaredMethod("themedFrame", NordTheme::class.java, Int::class.javaPrimitiveType, String::class.java).apply { isAccessible = true }
        val ra = Apps::class.java.getDeclaredMethod("renderThemedApp", android.graphics.drawable.Drawable::class.java, Bitmap::class.java, Int::class.javaPrimitiveType, NordTheme::class.java).apply { isAccessible = true }
        val sq = android.graphics.drawable.ShapeDrawable(android.graphics.drawable.shapes.RectShape()).apply { paint.color = 0xFFFFFFFF.toInt() }
        val fg = android.graphics.drawable.ShapeDrawable(android.graphics.drawable.shapes.OvalShape()).apply { paint.color = 0xFFFFFFFF.toInt(); intrinsicWidth = 108; intrinsicHeight = 108 }
        val ad = android.graphics.drawable.AdaptiveIconDrawable(android.graphics.drawable.ColorDrawable(0xFF3366FF.toInt()), android.graphics.drawable.InsetDrawable(fg, 0.3f))
        val sheet = Bitmap.createBitmap(330, 165, Bitmap.Config.ARGB_8888); val sc = Canvas(sheet); sc.drawColor(0xFF203060.toInt())
        for ((i, d) in listOf(sq, ad).withIndex()) {
            val fr = tf.invoke(a.apps, th, 160, "app$i") as Bitmap
            sc.drawBitmap(ra.invoke(a.apps, d, fr, 160, th) as Bitmap, i * 165f, 2f, null)
        }
        File(File(System.getProperty("user.dir"), "build/screens"), "xmas-fremd.png").outputStream().use { sheet.compress(Bitmap.CompressFormat.PNG, 100, it) }
        val pcm = BootSound.sleighBells(3.4f)
        org.junit.Assert.assertTrue(pcm.size > 100000 && pcm.any { it > 10000 })
        // Ordner, Vorschläge
        val fk = Folders.create(ctx, "Werkzeuge", listOf("nord:rechner", "nord:notizen", "nord:uhr"))
        Prefs(ctx).homeStyle = "fach"
        Prefs(ctx).favorites = mutableListOf(fk, "nord:kontakte", "nord:musik", "nord:kalender", "nord:wetter", "nord:galerie", "nord:netz")
        a.appsChanged(); a.themeChanged(); shot(root, "ordner-start")
        a.openFolder(fk); shot(root, "ordner-offen")
        a.overlay.closeAll(); idle()
        repeat(3) { Suggest.count(ctx, "nord:kamera") }
        org.junit.Assert.assertEquals("nord:kamera", Suggest.top(ctx, a.apps.visible(), 3).first().key)
        val bk = Backup.export(ctx); Prefs(ctx).greetingName = "X"; org.junit.Assert.assertTrue(Backup.restore(ctx, bk)); org.junit.Assert.assertEquals("Robert", Prefs(ctx).greetingName)
        a.openSettingsForTest(); shot(root, "einstellungen-extras")
        a.overlay.closeAll(); idle()
        // Jarvis
        Prefs(ctx).theme = "nordlicht"; a.themeChanged()
        a.home.performClickOnGreetingForTest()
        idle()
        org.junit.Assert.assertNotNull("Kugel statt Seite", JarvisTalk.bubbleForTest())
        org.junit.Assert.assertFalse("keine Seite", a.overlay.isOpen)
        JarvisTalk.answer("Wie wird das Wetter morgen?"); idle()
        org.junit.Assert.assertTrue(JarvisTalk.lastSaid.isNotBlank())
        JarvisTalk.end(); idle()
        org.junit.Assert.assertFalse(JarvisTalk.active)
    }
}
