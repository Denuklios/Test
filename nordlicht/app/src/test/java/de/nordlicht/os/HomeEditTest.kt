package de.nordlicht.os

import android.graphics.Bitmap
import android.graphics.Canvas
import android.os.Looper
import android.os.SystemClock
import android.view.MotionEvent
import android.view.View
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import java.io.File

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], qualifiers = "w400dp-h880dp-xhdpi")
class HomeEditTest {
    private fun idle() = repeat(6) { shadowOf(Looper.getMainLooper()).idleFor(java.time.Duration.ofMillis(300)) }
    private fun swipe(v: View, x0: Float, y0: Float, x1: Float, y1: Float) {
        val t = SystemClock.uptimeMillis()
        v.dispatchTouchEvent(MotionEvent.obtain(t, t, MotionEvent.ACTION_DOWN, x0, y0, 0))
        for (i in 1..14) v.dispatchTouchEvent(MotionEvent.obtain(t, t + i * 16, MotionEvent.ACTION_MOVE, x0 + (x1 - x0) * i / 14f, y0 + (y1 - y0) * i / 14f, 0))
        v.dispatchTouchEvent(MotionEvent.obtain(t, t + 250, MotionEvent.ACTION_UP, x1, y1, 0))
        idle()
    }
    private fun shot(v: View, name: String) {
        idle(); repeat(4) { Thread.sleep(400); idle() }
        val b = Bitmap.createBitmap(v.width, v.height, Bitmap.Config.ARGB_8888); v.draw(Canvas(b))
        repeat(4) { Thread.sleep(400); idle() }; v.draw(Canvas(b))
        val dir = File(System.getProperty("user.dir"), "build/screens").apply { mkdirs() }
        File(dir, "$name.png").outputStream().use { b.compress(Bitmap.CompressFormat.PNG, 100, it) }
    }
    private fun start(): HomeActivity {
        val ctx = org.robolectric.RuntimeEnvironment.getApplication()
        Prefs(ctx).apply { setupDone = true; bootAnimation = false; animations = false; theme = "nordlicht"; dock = mutableListOf("nord:telefon", "nord:nachrichten", "nord:kamera") }
        val a = Robolectric.buildActivity(HomeActivity::class.java).setup().get(); idle()
        a.overlay.closeAll(); a.themeChanged(); idle()
        return a
    }

    @Test fun controlSwipeUpCloses() {
        val a = start()
        a.openControl(); idle()
        val root = a.window.decorView
        // auf den Reglern in der Mitte nach oben schieben
        swipe(root, root.width / 2f, root.height * 0.55f, root.width / 2f, root.height * 0.15f)
        assertFalse("Systemsteuerung schließt nach oben", controlOpen(a))
        a.openToday(); idle()
        swipe(root, root.width * 0.8f, root.height * 0.5f, root.width * 0.1f, root.height * 0.52f)
        assertFalse("Heute schließt nach links", todayOpen(a))
        a.homeMenu(); idle()
        assertTrue(a.overlay.isOpen)
        swipe(root, root.width / 2f, root.height * 0.75f, root.width / 2f, root.height * 0.98f)
        assertFalse("Menü schließt nach unten", a.overlay.isOpen)
    }

    private fun controlOpen(a: HomeActivity) = HomeActivity::class.java.getDeclaredField("control").apply { isAccessible = true }.get(a).let { (it as Control).isOpen }
    private fun todayOpen(a: HomeActivity) = HomeActivity::class.java.getDeclaredField("today").apply { isAccessible = true }.get(a).let { (it as Today).isOpen }

    @Test fun editAndMove() {
        val a = start()
        val root = a.window.decorView
        a.home.setEditing(true)
        idle()
        // „Suche“ nach ganz oben ziehen
        val frames = a.home.content.let { c -> (0 until c.childCount).map { c.getChildAt(it) } }.filterIsInstance<android.widget.LinearLayout>().first()
        val search = (0 until frames.childCount).map { frames.getChildAt(it) as BlockFrame }.first { it.id == "suche" }
        val loc = IntArray(2); search.getLocationOnScreen(loc)
        val rl = IntArray(2); root.getLocationOnScreen(rl)
        val y0 = loc[1] - rl[1] + search.height / 2f
        val t = SystemClock.uptimeMillis()
        root.dispatchTouchEvent(MotionEvent.obtain(t, t, MotionEvent.ACTION_DOWN, root.width / 2f, y0, 0))
        var y = y0
        var k = 1
        while (y > 40f) { y -= 30f; root.dispatchTouchEvent(MotionEvent.obtain(t, t + k * 16L, MotionEvent.ACTION_MOVE, root.width / 2f, y, 0)); k++; idle() }
        root.dispatchTouchEvent(MotionEvent.obtain(t, t + k * 16L, MotionEvent.ACTION_UP, root.width / 2f, y, 0)); idle()
        assertEquals("suche", Prefs(a).homeBlocks.first())
        a.home.setEditing(false); idle()
        // Datum ausblenden und wieder holen
        a.home.removeBlock("datum"); idle()
        assertFalse("datum" in Prefs(a).homeBlocks)
        assertTrue("datum" in Prefs(a).homeHidden)
    }
}
