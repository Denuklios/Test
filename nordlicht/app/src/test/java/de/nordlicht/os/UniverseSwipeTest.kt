package de.nordlicht.os

import android.os.Looper
import android.os.SystemClock
import android.view.MotionEvent
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], qualifiers = "w400dp-h880dp-xhdpi")
class UniverseSwipeTest {
    private fun idle() = repeat(4) { shadowOf(Looper.getMainLooper()).idleFor(java.time.Duration.ofMillis(300)) }
    private fun swipe(v: android.view.View, from: Float, to: Float) {
        val t = SystemClock.uptimeMillis(); val x = v.width / 2f
        v.dispatchTouchEvent(MotionEvent.obtain(t, t, MotionEvent.ACTION_DOWN, x, from, 0))
        for (i in 1..12) v.dispatchTouchEvent(MotionEvent.obtain(t, t + i * 16, MotionEvent.ACTION_MOVE, x, from + (to - from) * i / 12f, 0))
        v.dispatchTouchEvent(MotionEvent.obtain(t, t + 220, MotionEvent.ACTION_UP, x, to, 0))
        idle()
    }

    @Test fun pullDownAtTopCloses() {
        val ctx = org.robolectric.RuntimeEnvironment.getApplication()
        Prefs(ctx).apply { setupDone = true; bootAnimation = false; animations = false }
        val a = Robolectric.buildActivity(HomeActivity::class.java).setup().get(); idle()
        a.openUniverse(); idle()
        val u = a.universe; val s = u.scroll
        assertTrue(u.isOpen)
        swipe(s, s.height * 0.3f, s.height * 0.8f)
        assertFalse("oben nach unten ziehen schließt", u.isOpen)
    }

    @Test fun swipeOnAtEndCloses() {
        val ctx = org.robolectric.RuntimeEnvironment.getApplication()
        Prefs(ctx).apply { setupDone = true; bootAnimation = false; animations = false }
        val a = Robolectric.buildActivity(HomeActivity::class.java).setup().get(); idle()
        a.openUniverse(); idle()
        val u = a.universe; val s = u.scroll
        s.scrollTo(0, 100000); idle()
        swipe(s, s.height * 0.3f, s.height * 0.8f)  // zurückscrollen darf nicht schließen, wenn es noch Inhalt gibt
        if (s.canScrollVertically(-1) || s.getChildAt(0).height > s.height) assertTrue("Zurückscrollen schließt nicht", u.isOpen)
        s.scrollTo(0, 100000); idle()
        swipe(s, s.height * 0.8f, s.height * 0.2f)
        assertFalse("am Ende weiter wischen schließt", u.isOpen)
    }
}
