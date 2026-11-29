package de.familie.hjemme

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.AudioManager
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.VibrationEffect
import android.os.Vibrator

/**
 * „Handy klingeln lassen“ und SOS-Alarm – direkt vom Standortdienst, ohne dass die App offen sein muss.
 * Spielt über den Wecker-Kanal (klingelt auch bei stumm geschaltetem Handy) mit voller Wecker-Lautstärke.
 */
object Ringer {
    private const val CH_RING = "ring_native"
    private const val CH_SOS = "sos_native"
    const val RING_ID = 900001
    private var player: MediaPlayer? = null
    private var oldVolume = -1
    private val handler = Handler(Looper.getMainLooper())

    fun ring(ctx: Context, who: String, seconds: Int = 60) {
        stop(ctx)
        notify(ctx, RING_ID, CH_RING, "Handy klingeln lassen", "🔔 $who sucht dein Handy", "Tippen zum Beenden", true)
        play(ctx, RingtoneManager.TYPE_RINGTONE)
        handler.postDelayed({ stop(ctx) }, seconds * 1000L)
    }

    fun sos(ctx: Context, id: Int, who: String, text: String) {
        notify(ctx, 800000 + (id % 100000), CH_SOS, "SOS-Alarm", "🆘 SOS von $who!",
            if (text.isBlank()) "$who braucht Hilfe! Tippen, um den Standort zu sehen." else "$who braucht Hilfe: „$text“", true)
        play(ctx, RingtoneManager.TYPE_ALARM)
        handler.postDelayed({ stopSound(ctx) }, 45_000L)
    }

    fun info(ctx: Context, id: Int, title: String, text: String) {
        notify(ctx, 800000 + (id % 100000), CH_SOS, "SOS-Alarm", title, text, false)
    }

    private fun play(ctx: Context, type: Int) {
        try {
            val am = ctx.getSystemService(AudioManager::class.java)
            if (oldVolume < 0) oldVolume = am.getStreamVolume(AudioManager.STREAM_ALARM)
            am.setStreamVolume(AudioManager.STREAM_ALARM, am.getStreamMaxVolume(AudioManager.STREAM_ALARM), 0)
            val uri = RingtoneManager.getDefaultUri(type) ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
            player?.release()
            player = MediaPlayer().apply {
                setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build())
                setDataSource(ctx, uri)
                isLooping = true
                prepare()
                start()
            }
        } catch (_: Exception) {}
        try {
            val v = ctx.getSystemService(Vibrator::class.java)
            if (Build.VERSION.SDK_INT >= 26) v.vibrate(VibrationEffect.createWaveform(longArrayOf(0, 700, 500), 0))
        } catch (_: Exception) {}
    }

    private fun stopSound(ctx: Context) {
        try { player?.stop() } catch (_: Exception) {}
        try { player?.release() } catch (_: Exception) {}
        player = null
        try { ctx.getSystemService(Vibrator::class.java).cancel() } catch (_: Exception) {}
        if (oldVolume >= 0) {
            try { ctx.getSystemService(AudioManager::class.java).setStreamVolume(AudioManager.STREAM_ALARM, oldVolume, 0) } catch (_: Exception) {}
            oldVolume = -1
        }
    }

    fun stop(ctx: Context) {
        handler.removeCallbacksAndMessages(null)
        stopSound(ctx)
        ctx.getSystemService(NotificationManager::class.java).cancel(RING_ID)
    }

    private fun notify(ctx: Context, id: Int, channel: String, channelName: String, title: String, text: String, urgent: Boolean) {
        val nm = ctx.getSystemService(NotificationManager::class.java)
        if (Build.VERSION.SDK_INT >= 26) {
            nm.createNotificationChannel(NotificationChannel(channel, channelName, NotificationManager.IMPORTANCE_HIGH).apply {
                setSound(null, null) // Ton spielt der Dienst selbst (lauter, über den Wecker-Kanal)
                enableVibration(false)
            })
        }
        val open = ctx.packageManager.getLaunchIntentForPackage(ctx.packageName)?.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        val openPi = PendingIntent.getActivity(ctx, id, open, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        val stopPi = PendingIntent.getBroadcast(ctx, id, Intent(ctx, StopRingReceiver::class.java), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        val b = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(ctx, channel) else @Suppress("DEPRECATION") Notification.Builder(ctx)
        b.setSmallIcon(R.drawable.ic_notification)
            .setContentTitle(title)
            .setContentText(text)
            .setStyle(Notification.BigTextStyle().bigText(text))
            .setCategory(Notification.CATEGORY_ALARM)
            .setAutoCancel(true)
            .setContentIntent(openPi)
            .setDeleteIntent(stopPi)
        if (urgent) {
            b.setFullScreenIntent(openPi, true)
            @Suppress("DEPRECATION") b.setPriority(Notification.PRIORITY_MAX)
            b.addAction(Notification.Action.Builder(null, "Stopp", stopPi).build())
        }
        nm.notify(id, b.build())
    }
}

/** „Stopp“ in der Benachrichtigung oder Wegwischen beendet das Klingeln */
class StopRingReceiver : BroadcastReceiver() {
    override fun onReceive(ctx: Context, intent: Intent) {
        Ringer.stop(ctx)
    }
}
