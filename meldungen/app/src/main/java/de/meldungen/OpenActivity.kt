package de.meldungen

import android.app.Activity
import android.app.ActivityOptions
import android.app.Notification
import android.os.Build
import android.os.Bundle

/** Tipp im Widget: die Meldung so öffnen wie in der Benachrichtigungsleiste */
class OpenActivity : Activity() {
    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        val key = intent.getStringExtra("key")
        val pkg = intent.getStringExtra("pkg") ?: ""
        val l = Listener.instance
        val n = try { l?.activeNotifications?.firstOrNull { it.key == key } } catch (_: Exception) { null }
        var opened = false
        n?.notification?.contentIntent?.let { pi ->
            try {
                if (Build.VERSION.SDK_INT >= 34) {
                    val o = ActivityOptions.makeBasic().setPendingIntentBackgroundActivityStartMode(
                        ActivityOptions.MODE_BACKGROUND_ACTIVITY_START_ALLOWED)
                    pi.send(this, 0, null, null, null, null, o.toBundle())
                } else pi.send()
                opened = true
                if (n.notification.flags and Notification.FLAG_AUTO_CANCEL != 0) l?.cancelNotification(n.key)
            } catch (_: Exception) {}
        }
        if (!opened) packageManager.getLaunchIntentForPackage(pkg)?.let { startActivity(it) }
        finish()
    }
}
