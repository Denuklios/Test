package de.nordlicht.os

import android.os.Looper
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], qualifiers = "w400dp-h880dp-xhdpi")
class ThemeApplyTest {
    private fun idle() = repeat(5) { shadowOf(Looper.getMainLooper()).idleFor(java.time.Duration.ofMillis(300)) }
    /** Themen-Laden aus der Systemsteuerung: nach Anwenden ist alles zu und das Thema sichtbar */
    @Test fun applyClosesEverything() {
        val ctx = org.robolectric.RuntimeEnvironment.getApplication()
        Prefs(ctx).apply { setupDone = true; bootAnimation = false; animations = false }
        val j = org.json.JSONObject(java.io.File(System.getProperty("user.dir"), "../server/themen/themen.json").readText()).getJSONArray("themen").getJSONObject(0)
        Themes.save(ctx, j, null)
        val a = Robolectric.buildActivity(HomeActivity::class.java).setup().get(); idle()
        a.openSettings(); idle()
        val store = ThemeStore(a) {}
        store.show(); idle()
        val m = ThemeStore::class.java.getDeclaredMethod("apply", String::class.java).apply { isAccessible = true }
        m.invoke(store, j.getString("id")); idle()
        assertFalse("Overlay geschlossen", a.overlay.isOpen)
        assertEquals(j.getString("id"), NordTheme.current(ctx).id)
    }
}
