package de.nordlicht.telefon

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.graphics.*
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
class TelefonScreenshotTest {
    private fun idle(n: Int = 6) = repeat(n) { shadowOf(Looper.getMainLooper()).idleFor(java.time.Duration.ofMillis(200)) }
    private fun shot(v: View, name: String) {
        idle()
        val b = Bitmap.createBitmap(v.width, v.height, Bitmap.Config.ARGB_8888)
        v.draw(Canvas(b))
        val dir = File(System.getProperty("user.dir"), "build/screens").apply { mkdirs() }
        File(dir, "$name.png").outputStream().use { b.compress(Bitmap.CompressFormat.PNG, 100, it) }
    }

    /** Beispielfoto (Sonnenuntergang mit Person-Silhouette) */
    private fun fakePhoto(f: File) {
        val b = Bitmap.createBitmap(900, 1600, Bitmap.Config.ARGB_8888)
        val c = Canvas(b); val p = Paint(Paint.ANTI_ALIAS_FLAG)
        p.shader = LinearGradient(0f, 0f, 0f, 1600f, intArrayOf(0xFF2B1B5A.toInt(), 0xFFE0607E.toInt(), 0xFFFFB36A.toInt()), floatArrayOf(0f, 0.55f, 1f), Shader.TileMode.CLAMP)
        c.drawRect(0f, 0f, 900f, 1600f, p); p.shader = null
        p.color = 0xFFFFE6A8.toInt(); c.drawCircle(450f, 1000f, 170f, p)
        p.color = 0xFF1A1030.toInt(); c.drawCircle(450f, 760f, 150f, p); c.drawOval(180f, 900f, 720f, 1700f, p)
        f.parentFile!!.mkdirs(); f.outputStream().use { b.compress(Bitmap.CompressFormat.JPEG, 90, it) }
    }

    private fun <T : Activity> open(i: Intent, cls: Class<T>, name: String, then: (T) -> Unit = {}) {
        val c = Robolectric.buildActivity(cls, i).setup()
        idle(); then(c.get()); shot(c.get().window.decorView, name)
        c.pause().stop().destroy()
    }

    @Test fun screens() {
        val app = org.robolectric.RuntimeEnvironment.getApplication()
        shadowOf(app).grantPermissions(Manifest.permission.READ_CALL_LOG, Manifest.permission.READ_CONTACTS, Manifest.permission.READ_SMS, Manifest.permission.CALL_PHONE)
        de.nordlicht.os.Prefs(app).animations = false
        fakePhoto(File(app.filesDir, "anrufer/n701234567/1.jpg"))
        open(Intent(app, CallActivity::class.java).putExtra("vorschau", "+491701234567"), CallActivity::class.java, "tel-1-anruf")
        open(Intent(app, PhoneActivity::class.java).setAction(PhoneActivity.KEYPAD), PhoneActivity::class.java, "tel-2-tasten")
        open(Intent(app, PhoneActivity::class.java), PhoneActivity::class.java, "tel-3-verlauf")
        open(Intent(app, MessagesActivity::class.java), MessagesActivity::class.java, "tel-4-nachrichten")
        open(Intent(app, PhoneActivity::class.java), PhoneActivity::class.java, "tel-5-einstellungen") { it.settingsPage() }
        open(Intent(app, PhoneActivity::class.java), PhoneActivity::class.java, "tel-6-fotos") { it.callerPhotosPage(Who.lookup(it, "+491701234567")) }
    }
}
