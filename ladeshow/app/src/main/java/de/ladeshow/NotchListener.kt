package de.ladeshow

import android.app.Notification
import android.app.NotificationManager
import android.content.ComponentName
import android.content.Context
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.drawable.Drawable
import android.media.MediaMetadata
import android.media.session.MediaController
import android.media.session.MediaSessionManager
import android.media.session.PlaybackState
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.provider.Settings
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification

/**
 * Liefert der Notch die neuen Benachrichtigungen und die laufende Musik.
 * Dafür braucht LadeShow den „Zugriff auf Benachrichtigungen“. Nichts wird gespeichert oder verschickt.
 */
class NotchListener : NotificationListenerService() {
    private val handler = Handler(Looper.getMainLooper())
    private var sessions: MediaSessionManager? = null
    private var current: MediaController? = null
    private var watched = listOf<MediaController>()
    private val seen = HashMap<String, String>()

    private val sessionsChanged = MediaSessionManager.OnActiveSessionsChangedListener { watch(it.orEmpty()) }

    private val callback = object : MediaController.Callback() {
        override fun onPlaybackStateChanged(state: PlaybackState?) = pick()
        override fun onMetadataChanged(metadata: MediaMetadata?) = pick()
    }

    override fun onListenerConnected() {
        try {
            val me = ComponentName(this, NotchListener::class.java)
            sessions = getSystemService(MediaSessionManager::class.java).also {
                it.addOnActiveSessionsChangedListener(sessionsChanged, me, handler)
                watch(it.getActiveSessions(me))
            }
        } catch (_: SecurityException) {}
        updateIcons()
        Notch.mediaControl = { cmd ->
            current?.let { c ->
                when (cmd) {
                    -1 -> c.transportControls.skipToPrevious()
                    1 -> c.transportControls.skipToNext()
                    else -> if (playing(c)) c.transportControls.pause() else c.transportControls.play()
                }
            }
        }
    }

    override fun onListenerDisconnected() {
        sessions?.removeOnActiveSessionsChangedListener(sessionsChanged)
        watched.forEach { it.unregisterCallback(callback) }
        watched = emptyList(); current = null
        handler.removeCallbacksAndMessages(null)
        Notch.media = null; Notch.mediaControl = null; Notch.icons = emptyList()
    }

    private fun watch(list: List<MediaController>) {
        watched.forEach { it.unregisterCallback(callback) }
        watched = list
        list.forEach { it.registerCallback(callback, handler) }
        pick()
    }

    private fun playing(c: MediaController) = c.playbackState?.state == PlaybackState.STATE_PLAYING ||
        c.playbackState?.state == PlaybackState.STATE_BUFFERING

    private val forget = Runnable { Notch.media = null }

    private fun pick() {
        val active = watched.firstOrNull { playing(it) }
        val c = active ?: current?.takeIf { old -> watched.any { it.sessionToken == old.sessionToken } }
        current = c
        val md = c?.metadata
        val st = c?.playbackState
        if (c == null || md == null || st == null || st.state == PlaybackState.STATE_STOPPED || st.state == PlaybackState.STATE_NONE) {
            handler.removeCallbacks(forget); Notch.media = null; return
        }
        val title = (md.getText(MediaMetadata.METADATA_KEY_DISPLAY_TITLE) ?: md.getText(MediaMetadata.METADATA_KEY_TITLE))?.toString()
        if (title.isNullOrBlank()) { Notch.media = null; return }
        val artist = (md.getText(MediaMetadata.METADATA_KEY_ARTIST) ?: md.getText(MediaMetadata.METADATA_KEY_DISPLAY_SUBTITLE))?.toString() ?: ""
        val art = md.getBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART) ?: md.getBitmap(MediaMetadata.METADATA_KEY_ART)
            ?: md.getBitmap(MediaMetadata.METADATA_KEY_DISPLAY_ICON)
        Notch.mediaOpen = c.sessionActivity
        Notch.media = NotchView.Media(title, artist, art, playing(c), st.position, md.getLong(MediaMetadata.METADATA_KEY_DURATION),
            st.lastPositionUpdateTime.takeIf { it > 0 } ?: SystemClock.elapsedRealtime(), st.playbackSpeed)
        // Nach zwei Minuten Pause verschwindet die Musik wieder aus der Notch
        handler.removeCallbacks(forget)
        if (!playing(c)) handler.postDelayed(forget, 120_000L)
    }

    /** Kleine weiße Symbole wie in der Statusleiste, je App eines */
    private fun updateIcons() {
        val list = try { activeNotifications ?: return } catch (_: Exception) { return }
        val rank = Ranking()
        val icons = list.sortedByDescending { it.postTime }
            .filter { s ->
                !s.isOngoing && s.packageName != packageName && s.notification.flags and Notification.FLAG_GROUP_SUMMARY == 0 &&
                    !(currentRanking?.getRanking(s.key, rank) == true && rank.importance < NotificationManager.IMPORTANCE_LOW)
            }
            .distinctBy { it.packageName }.take(3)
            .mapNotNull { s ->
                try {
                    val d = s.notification.smallIcon?.loadDrawable(this)?.mutate() ?: return@mapNotNull null
                    d.setTint(android.graphics.Color.WHITE); bitmap(d)
                } catch (_: Exception) { null }
            }
        Notch.icons = icons
    }

    override fun onNotificationPosted(sbn: StatusBarNotification) {
        updateIcons()
        val p = Prefs(this)
        if (!p.notch || !p.notchMessages || sbn.packageName == packageName) return
        val n = sbn.notification
        if (sbn.isOngoing || n.flags and Notification.FLAG_GROUP_SUMMARY != 0 || n.category == Notification.CATEGORY_TRANSPORT) return
        // Stille Benachrichtigungen und „Nicht stören“ respektieren
        val rank = Ranking()
        if (currentRanking?.getRanking(sbn.key, rank) == true) {
            if (rank.importance < NotificationManager.IMPORTANCE_DEFAULT || !rank.matchesInterruptionFilter()) return
        }
        val title = n.extras.getCharSequence(Notification.EXTRA_TITLE)?.toString() ?: ""
        val text = n.extras.getCharSequence(Notification.EXTRA_TEXT)?.toString() ?: ""
        if (title.isBlank() && text.isBlank()) return
        if (sbn.packageName !in p.seenApps) p.seenApps = p.seenApps + sbn.packageName
        if (sbn.packageName in p.blockedApps) return
        val stamp = "$title|$text"
        if (seen[sbn.key] == stamp) return
        if (seen.size > 100) seen.clear()
        seen[sbn.key] = stamp
        val app = try { packageManager.getApplicationLabel(packageManager.getApplicationInfo(sbn.packageName, 0)).toString() }
            catch (_: PackageManager.NameNotFoundException) { "Neue Nachricht" }
        val icon = try { bitmap(n.getLargeIcon()?.loadDrawable(this) ?: packageManager.getApplicationIcon(sbn.packageName)) }
            catch (_: Exception) { null }
        val note = NotchView.Note(app, title, if (p.notchText) text else "Neue Nachricht", icon)
        handler.post { Notch.notify(note, n.contentIntent) }
    }

    override fun onNotificationRemoved(sbn: StatusBarNotification) { seen.remove(sbn.key); updateIcons() }

    private fun bitmap(d: Drawable): Bitmap {
        val b = Bitmap.createBitmap(128, 128, Bitmap.Config.ARGB_8888)
        d.setBounds(0, 0, 128, 128); d.draw(Canvas(b))
        return b
    }

    companion object {
        fun granted(ctx: Context): Boolean =
            Settings.Secure.getString(ctx.contentResolver, "enabled_notification_listeners")
                ?.contains(ctx.packageName + "/") == true

        /** Nach einem Update trennt Android den Zugriff manchmal ab – neu verbinden */
        fun rebind(ctx: Context) {
            if (granted(ctx)) try { requestRebind(ComponentName(ctx, NotchListener::class.java)) } catch (_: Exception) {}
        }
    }
}
