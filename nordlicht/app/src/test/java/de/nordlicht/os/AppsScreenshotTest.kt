package de.nordlicht.os

import android.Manifest
import android.app.Activity
import android.graphics.Bitmap
import android.graphics.Canvas
import android.os.Looper
import android.view.View
import de.nordlicht.os.apps.*
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.io.File

/** Bilder der eingebauten Nordlicht-Apps (build/screens/apps-*) */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [34], qualifiers = "w400dp-h880dp-xhdpi")
class AppsScreenshotTest {

    private fun idle(n: Int = 5) = repeat(n) { shadowOf(Looper.getMainLooper()).idleFor(java.time.Duration.ofMillis(200)) }

    private fun shot(v: View, name: String) {
        idle()
        val b = Bitmap.createBitmap(v.width, v.height, Bitmap.Config.ARGB_8888)
        v.draw(Canvas(b))
        val dir = File(System.getProperty("user.dir"), "build/screens").apply { mkdirs() }
        File(dir, "apps-$name.png").outputStream().use { b.compress(Bitmap.CompressFormat.PNG, 100, it) }
    }

    private fun <T : Activity> open(cls: Class<T>, name: String, then: (T) -> Unit = {}) {
        val c = Robolectric.buildActivity(cls).setup()
        idle(); then(c.get()); shot(c.get().window.decorView, name)
        c.pause().stop().destroy()
    }

    @Test fun apps() {
        val app = org.robolectric.RuntimeEnvironment.getApplication()
        shadowOf(app).grantPermissions(Manifest.permission.CAMERA, Manifest.permission.READ_CONTACTS, Manifest.permission.WRITE_CONTACTS,
            Manifest.permission.READ_MEDIA_IMAGES, Manifest.permission.READ_MEDIA_VIDEO, Manifest.permission.READ_MEDIA_AUDIO,
            Manifest.permission.READ_CALENDAR, Manifest.permission.WRITE_CALENDAR, Manifest.permission.ACCESS_COARSE_LOCATION)
        Prefs(app).apply { animations = false; theme = "nordlicht"; weatherPlace = "Hamburg" }
        Alarms.save(app, listOf(Alarm(1, 4, 30, 0b0011111, "Frühschicht", true), Alarm(2, 11, 15, 0b0011111, "Spätschicht", false), Alarm(3, 8, 0, 0b1100000, "", true)))
        open(ClockActivity::class.java, "uhr")
        open(CalcActivity::class.java, "rechner") { a -> listOf("1", "2", "×", "7", "+", "3").forEach { k -> a.javaClass.getDeclaredMethod("press", String::class.java).apply { isAccessible = true }.invoke(a, k) } }
        Prefs(app).notes = mutableListOf("Milch und Brot kaufen", "Reifen wechseln am Samstag", "Geburtstag Oma – Geschenk besorgen")
        open(NotesActivity::class.java, "notizen")
        open(GalleryActivity::class.java, "galerie")
        open(ContactsActivity::class.java, "kontakte")
        open(BrowserActivity::class.java, "netz")
        open(MusicActivity::class.java, "musik")
        open(CalendarActivity::class.java, "kalender") { Thread.sleep(6000); idle(10) }
        open(WeatherActivity::class.java, "wetter") { Thread.sleep(4000); idle(10) }
        open(CameraActivity::class.java, "kamera")
    }
}
