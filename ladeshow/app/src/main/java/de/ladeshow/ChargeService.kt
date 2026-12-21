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
import android.os.BatteryManager
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.provider.Settings

/**
 * Seit Android 8 erfährt eine App vom Anstecken des Kabels nur, solange sie läuft.
 * Deshalb hält dieser kleine Dienst still im Hintergrund Wache (fast unsichtbare Benachrichtigung).
 */
class ChargeService : Service() {
    private val handler = Handler(Looper.getMainLooper())

    private val power = object : BroadcastReceiver() {
        override fun onReceive(ctx: Context, i: Intent) {
            if (i.action == Intent.ACTION_BATTERY_CHANGED) {
                battery(i)
                val plugged = i.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0) != 0
                if (lastPlugged != null && plugged != lastPlugged) recheck()
            } else recheck()
        }
    }

    /** Echter Ladezustand laut Android (nicht nur das Ereignis glauben) */
    private fun pluggedNow(): Boolean {
        val s = registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
        return (s?.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0) ?: 0) != 0
    }

    private var lastPlugged: Boolean? = null

    /** Kurz abwarten (Wackelkontakt, doppelte Meldungen), dann nur bei echter Änderung etwas zeigen */
    private fun recheck() { handler.removeCallbacks(evaluate); handler.postDelayed(evaluate, 600) }

    private val evaluate = Runnable {
        val now = pluggedNow()
        val before = lastPlugged
        lastPlugged = now
        if (before == null || before == now) return@Runnable
        // Die Notch klappt nur auf, wenn keine Vollbild-Animation kommt
        val p = Prefs(this)
        Notch.power(now, !p.enabled || (!now && !p.onUnplug))
        if (now) {
            fullShown = Prefs(this).fullAt in 1..Battery.read(this).level; lowShown = false
            show(AnimView.MODE_CONNECT)
        } else {
            handler.removeCallbacks(remind); fullShown = false
            show(AnimView.MODE_DISCONNECT)
        }
        Thread { Updater.backgroundCheck(applicationContext) }.start()
    }

    private var fullShown = false
    private var lowShown = false
    private var first = true

    /** Voll geladen bzw. Akku fast leer erkennen */
    private fun battery(i: Intent) {
        val l = i.getIntExtra(BatteryManager.EXTRA_LEVEL, -1); val sc = i.getIntExtra(BatteryManager.EXTRA_SCALE, 100)
        if (l < 0 || sc <= 0) return
        val level = l * 100 / sc
        val plugged = i.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0) != 0
        Notch.battery(level, plugged)
        val p = Prefs(this)
        if (first) { first = false; fullShown = p.fullAt in 1..level; lowShown = level <= 15; return }
        if (plugged && p.fullAt > 0 && level >= p.fullAt && !fullShown) {
            fullShown = true
            show(AnimView.MODE_FULL)
            if (p.remind) { handler.removeCallbacks(remind); handler.postDelayed(remind, 30 * 60_000L) }
        }
        if (!plugged && level <= 15 && !lowShown) { lowShown = true; if (p.lowWarn) show(AnimView.MODE_LOW) }
        if (level >= 20) lowShown = false
    }

    private val remind = Runnable {
        val s = registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
        if ((s?.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0) ?: 0) != 0)
            Notif.info(this, 8, "🔋 Akku ist voll", "Du kannst das Kabel abziehen – das schont den Akku.")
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
        val f = IntentFilter().apply { addAction(Intent.ACTION_POWER_CONNECTED); addAction(Intent.ACTION_POWER_DISCONNECTED); addAction(Intent.ACTION_BATTERY_CHANGED) }
        if (Build.VERSION.SDK_INT >= 33) registerReceiver(power, f, RECEIVER_EXPORTED) else registerReceiver(power, f)
        handler.postDelayed(updateLoop, 60_000L)
        lastPlugged = pluggedNow()
        Notch.sync(this)
    }

    override fun onConfigurationChanged(c: android.content.res.Configuration) {
        super.onConfigurationChanged(c)
        Notch.relayout()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (!wanted(this)) { stopSelf(); return START_NOT_STICKY }
        Notch.sync(this)
        return START_STICKY
    }

    override fun onDestroy() {
        try { unregisterReceiver(power) } catch (_: Exception) {}
        handler.removeCallbacksAndMessages(null)
        Notch.hide()
        super.onDestroy()
    }

    override fun onBind(i: Intent?): IBinder? = null

    private fun show(mode: Int) {
        val p = Prefs(this)
        if (!p.enabled || (mode == AnimView.MODE_DISCONNECT && !p.onUnplug)) return
        // Während eines Telefonats nicht stören
        val audio = getSystemService(AudioManager::class.java).mode
        if (audio == AudioManager.MODE_IN_CALL || audio == AudioManager.MODE_IN_COMMUNICATION || audio == AudioManager.MODE_RINGTONE) return

        // Ton und Vibration macht die Animation selbst (im Vordergrund erlaubt Android das sicher)
        launch(this, mode, p.style)
    }

    companion object {
        /** Der Dienst wird für die Animation oder für die Notch gebraucht */
        private fun wanted(ctx: Context) = Prefs(ctx).let { it.enabled || it.notch }

        /** Nach geänderten Einstellungen: starten oder beenden */
        fun apply(ctx: Context) { if (wanted(ctx)) start(ctx) else stop(ctx) }

        fun start(ctx: Context) {
            if (!wanted(ctx)) return
            try { ctx.startForegroundService(Intent(ctx, ChargeService::class.java)) } catch (_: Exception) {}
        }

        fun stop(ctx: Context) = ctx.stopService(Intent(ctx, ChargeService::class.java))

        /** Startet die Animation – direkt, oder über eine Vollbild-Benachrichtigung, wenn Android das nicht erlaubt. */
        fun launch(ctx: Context, mode: Int, style: Int, night: Boolean = false) {
            val connected = mode == AnimView.MODE_CONNECT
            val i = Intent(ctx, ShowActivity::class.java)
                .putExtra("mode", mode).putExtra("style", style).putExtra("night", night)
                .putExtra("preview", ctx is android.app.Activity)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_ANIMATION)
            if (ctx is android.app.Activity || Settings.canDrawOverlays(ctx)) {
                try { ctx.startActivity(i); return } catch (_: Exception) {}
            }
            Notif.ensureChannels(ctx)
            val pi = PendingIntent.getActivity(ctx, 1 + mode, i, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            val n = Notification.Builder(ctx, Notif.CH_SHOW)
                .setSmallIcon(R.drawable.ic_bolt)
                .setContentTitle(when (mode) { AnimView.MODE_CONNECT -> "⚡ Wird geladen"; AnimView.MODE_FULL -> "🔋 Akku voll"; AnimView.MODE_LOW -> "🪫 Akku fast leer"; else -> "Kabel getrennt" })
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
