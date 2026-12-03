package de.ladeshow

import android.app.Notification
import android.app.PendingIntent
import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.ServiceInfo
import android.media.AudioManager
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.SystemClock
import android.os.VibrationEffect
import android.os.Vibrator
import android.provider.Settings

/**
 * Seit Android 8 erfährt eine App vom Anstecken des Kabels nur, solange sie läuft.
 * Deshalb hält dieser kleine Dienst still im Hintergrund Wache (fast unsichtbare Benachrichtigung).
 */
class ChargeService : Service() {
    private val handler = Handler(Looper.getMainLooper())
    private var lastEvent = 0L

    private val power = object : BroadcastReceiver() {
        override fun onReceive(ctx: Context, i: Intent) {
            when (i.action) {
                Intent.ACTION_POWER_CONNECTED -> show(true)
                Intent.ACTION_POWER_DISCONNECTED -> show(false)
            }
            Thread { Updater.backgroundCheck(applicationContext) }.start()
        }
    }

    private val updateLoop = object : Runnable {
        override fun run() {
            Thread { Updater.backgroundCheck(applicationContext) }.start()
            handler.postDelayed(this, 6 * 3600_000L)
        }
    }

    override fun onCreate() {
        super.onCreate()
        Notif.ensureChannels(this)
        val open = PendingIntent.getActivity(this, 0, Intent(this, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE)
        val n = Notification.Builder(this, Notif.CH_SERVICE)
            .setSmallIcon(R.drawable.ic_bolt).setContentTitle("LadeShow ist bereit")
            .setContentText("Lange drücken → Benachrichtigungen aus, um das hier auszublenden")
            .setContentIntent(open).setOngoing(true).build()
        if (Build.VERSION.SDK_INT >= 34) startForeground(Notif.ID_SERVICE, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE)
        else startForeground(Notif.ID_SERVICE, n)
        val f = IntentFilter().apply { addAction(Intent.ACTION_POWER_CONNECTED); addAction(Intent.ACTION_POWER_DISCONNECTED) }
        if (Build.VERSION.SDK_INT >= 33) registerReceiver(power, f, RECEIVER_EXPORTED) else registerReceiver(power, f)
        handler.postDelayed(updateLoop, 60_000L)
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (!Prefs(this).enabled) { stopSelf(); return START_NOT_STICKY }
        return START_STICKY
    }

    override fun onDestroy() {
        try { unregisterReceiver(power) } catch (_: Exception) {}
        handler.removeCallbacksAndMessages(null)
        super.onDestroy()
    }

    override fun onBind(i: Intent?): IBinder? = null

    private fun show(connected: Boolean) {
        val p = Prefs(this)
        if (!p.enabled || (!connected && !p.onUnplug)) return
        // Wackelkontakt: nicht im Sekundentakt flackern
        val now = SystemClock.elapsedRealtime()
        if (now - lastEvent < 700) return
        lastEvent = now
        // Während eines Telefonats nicht stören
        val mode = getSystemService(AudioManager::class.java).mode
        if (mode == AudioManager.MODE_IN_CALL || mode == AudioManager.MODE_IN_COMMUNICATION || mode == AudioManager.MODE_RINGTONE) return

        if (connected && p.vibrate) vibrate()
        launch(this, connected, p.style)
    }

    private fun vibrate() {
        try {
            val v = getSystemService(Vibrator::class.java) ?: return
            if (Build.VERSION.SDK_INT >= 29) v.vibrate(VibrationEffect.createPredefined(VibrationEffect.EFFECT_HEAVY_CLICK))
            else v.vibrate(VibrationEffect.createOneShot(40, VibrationEffect.DEFAULT_AMPLITUDE))
        } catch (_: Exception) {}
    }

    companion object {
        fun start(ctx: Context) {
            if (!Prefs(ctx).enabled) return
            try { ctx.startForegroundService(Intent(ctx, ChargeService::class.java)) } catch (_: Exception) {}
        }

        fun stop(ctx: Context) = ctx.stopService(Intent(ctx, ChargeService::class.java))

        /** Startet die Animation – direkt, oder über eine Vollbild-Benachrichtigung, wenn Android das nicht erlaubt. */
        fun launch(ctx: Context, connected: Boolean, style: Int) {
            val i = Intent(ctx, ShowActivity::class.java)
                .putExtra("connected", connected).putExtra("style", style)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_ANIMATION)
            if (ctx is android.app.Activity || Settings.canDrawOverlays(ctx)) {
                try { ctx.startActivity(i); return } catch (_: Exception) {}
            }
            Notif.ensureChannels(ctx)
            val pi = PendingIntent.getActivity(ctx, if (connected) 1 else 2, i, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            val n = Notification.Builder(ctx, Notif.CH_SHOW)
                .setSmallIcon(R.drawable.ic_bolt)
                .setContentTitle(if (connected) "⚡ Wird geladen" else "Kabel getrennt")
                .setCategory(Notification.CATEGORY_STATUS)
                .setFullScreenIntent(pi, true).setContentIntent(pi)
                .setAutoCancel(true).setTimeoutAfter(6000).build()
            try { ctx.getSystemService(android.app.NotificationManager::class.java).notify(Notif.ID_SHOW, n) } catch (_: SecurityException) {}
        }
    }
}

/** Nach dem Neustart und nach jedem Update wieder Wache halten */
class BootReceiver : BroadcastReceiver() {
    override fun onReceive(ctx: Context, i: Intent) = ChargeService.start(ctx)
}
