package de.ladeshow

import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.res.Configuration
import android.graphics.PixelFormat
import android.hardware.display.DisplayManager
import android.os.BatteryManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.view.Display
import android.view.Gravity
import android.view.View
import android.view.WindowManager

/** Das Notch-Fenster über allen Apps. Läuft im Hintergrunddienst. */
object Notch {
    private val handler = Handler(Looper.getMainLooper())
    private var view: NotchView? = null
    private var ctx: Context? = null
    private var params: WindowManager.LayoutParams? = null

    /** Während die Vollbild-Animation läuft, ist die Notch ausgeblendet */
    var suppressed = false
        set(v) { field = v; view?.visibility = if (v) View.GONE else View.VISIBLE }

    // Von NotchListener geliefert
    var media: NotchView.Media? = null
        set(m) {
            field = m
            val v = view ?: return
            v.media = if (ctx?.let { Prefs(it).notchMusic } == false) null else m
            if (v.media == null && v.card == NotchView.Card.MEDIA) close() else refresh()
        }
    /** Symbole der offenen Benachrichtigungen */
    var icons: List<android.graphics.Bitmap> = emptyList()
        set(l) { field = l; val v = view ?: return; v.icons = l; fit() }
    var mediaControl: ((Int) -> Unit)? = null
    var mediaOpen: PendingIntent? = null
    private var noteOpen: PendingIntent? = null

    private val screen = object : BroadcastReceiver() {
        override fun onReceive(c: Context, i: Intent) {
            if (i.action == Intent.ACTION_SCREEN_OFF) { view?.jumpTo(null); handler.removeCallbacks(autoClose); fit() }
            else refresh()
        }
    }

    /** Ein- oder ausblenden, je nach Einstellungen */
    fun sync(context: Context) {
        val p = Prefs(context)
        StatusIcons.apply(context)
        if (!p.notch || !Settings.canDrawOverlays(context)) { hide(); return }
        if (view == null) show(context.applicationContext) else { measure(); status(); refresh() }
    }

    private fun show(c: Context) {
        val v = NotchView(c)
        ctx = c
        v.media = if (Prefs(c).notchMusic) media else null
        v.icons = icons
        v.onTapPill = {
            if (v.media != null) open(NotchView.Card.MEDIA)
            else if (v.charging && v.showCharge) open(NotchView.Card.CHARGE)
            else if (Prefs(c).notchTapInfo) { status(); open(NotchView.Card.INFO) }
        }
        v.onClose = { close() }
        v.onOutside = { if (v.card != null) close() }
        v.onPrev = { mediaControl?.invoke(-1); open(NotchView.Card.MEDIA) }
        v.onPlay = { mediaControl?.invoke(0); open(NotchView.Card.MEDIA) }
        v.onNext = { mediaControl?.invoke(1); open(NotchView.Card.MEDIA) }
        v.onOpen = {
            val pi = if (v.card == NotchView.Card.MEDIA) mediaOpen else noteOpen
            close()
            send(pi)
        }
        @Suppress("DEPRECATION")
        val lp = WindowManager.LayoutParams(
            1, 1, WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL or
                WindowManager.LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or
                WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS or WindowManager.LayoutParams.FLAG_HARDWARE_ACCELERATED,
            PixelFormat.TRANSLUCENT
        )
        lp.gravity = Gravity.TOP or Gravity.CENTER_HORIZONTAL
        lp.windowAnimations = 0
        if (Build.VERSION.SDK_INT >= 28) lp.layoutInDisplayCutoutMode =
            if (Build.VERSION.SDK_INT >= 30) WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
            else WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
        if (Build.VERSION.SDK_INT >= 30) lp.fitInsetsTypes = 0
        view = v; params = lp
        v.visibility = if (suppressed) View.GONE else View.VISIBLE
        try { c.getSystemService(WindowManager::class.java).addView(v, lp) }
        catch (_: Exception) { view = null; return }
        c.registerReceiver(screen, IntentFilter().apply { addAction(Intent.ACTION_SCREEN_OFF); addAction(Intent.ACTION_USER_PRESENT) })
        val s = c.registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
        v.charging = (s?.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0) ?: 0) != 0
        v.level = Battery.read(c).level
        measure(); status(); refresh()
        try { c.getSystemService(android.net.ConnectivityManager::class.java).registerDefaultNetworkCallback(network, handler) } catch (_: Exception) {}
        handler.postDelayed(tick, 30_000)
    }

    private val network = object : android.net.ConnectivityManager.NetworkCallback() {
        override fun onCapabilitiesChanged(n: android.net.Network, caps: android.net.NetworkCapabilities) {
            val name = when {
                caps.hasTransport(android.net.NetworkCapabilities.TRANSPORT_WIFI) -> "WLAN"
                caps.hasTransport(android.net.NetworkCapabilities.TRANSPORT_CELLULAR) -> "Mobil"
                else -> ""
            }
            setNet(name)
        }
        override fun onLost(n: android.net.Network) = setNet("Offline")
    }

    private fun setNet(name: String) {
        val v = view ?: return
        if (v.net != name) { v.net = name; fit() }
    }

    /** Wecker, Klingelmodus und Datum nachführen */
    private fun status() {
        val c = ctx ?: return; val v = view ?: return
        val next = c.getSystemService(android.app.AlarmManager::class.java).nextAlarmClock?.triggerTime
        // nur Wecker der nächsten 24 Stunden zeigen
        v.alarm = if (next != null && next - System.currentTimeMillis() < 24 * 3600_000L)
            java.text.SimpleDateFormat("HH:mm", java.util.Locale.GERMANY).format(java.util.Date(next)) else ""
        v.ringer = when (c.getSystemService(android.media.AudioManager::class.java).ringerMode) {
            android.media.AudioManager.RINGER_MODE_SILENT -> "lautlos"
            android.media.AudioManager.RINGER_MODE_VIBRATE -> "Vibration"
            else -> ""
        }
    }

    private val tick: Runnable = object : Runnable {
        override fun run() { status(); if (view?.card == null) fit(); handler.postDelayed(this, 30_000) }
    }

    fun hide() {
        val v = view ?: return
        handler.removeCallbacksAndMessages(null)
        try { ctx?.getSystemService(android.net.ConnectivityManager::class.java)?.unregisterNetworkCallback(network) } catch (_: Exception) {}
        try { ctx?.unregisterReceiver(screen) } catch (_: Exception) {}
        try { ctx?.getSystemService(WindowManager::class.java)?.removeView(v) } catch (_: Exception) {}
        view = null; params = null
    }

    /** Lage und Größe: von der Kamera-Aussparung abgeleitet oder selbst eingestellt */
    class Spot(val w: Int, val h: Int, val x: Int, val y: Int, val statusBar: Int)

    fun autoSpot(c: Context): Spot {
        val d = c.resources.displayMetrics.density
        fun dp(v: Int) = (v * d).toInt()
        val id = c.resources.getIdentifier("status_bar_height", "dimen", "android")
        val bar = if (id > 0) c.resources.getDimensionPixelSize(id) else dp(30)
        var cut: android.graphics.Rect? = null
        var screenW = c.resources.displayMetrics.widthPixels
        if (Build.VERSION.SDK_INT >= 29) {
            val disp = c.getSystemService(DisplayManager::class.java).getDisplay(Display.DEFAULT_DISPLAY)
            cut = disp?.cutout?.boundingRectTop?.takeIf { !it.isEmpty }
            val pt = android.graphics.Point()
            @Suppress("DEPRECATION") disp?.getRealSize(pt)
            if (pt.x > 0) screenW = pt.x
        }
        val h = (bar * 0.78f).toInt().coerceIn(dp(26), dp(40))
        return if (cut != null && cut.width() < screenW / 2) {
            val y = (cut.centerY() - h / 2).coerceAtLeast(0)
            Spot(maxOf(cut.width() + dp(56), dp(96)), h, cut.centerX() - screenW / 2, y, bar)
        } else Spot(dp(110), h, 0, ((bar - h) / 2).coerceAtLeast(dp(3)), bar)
    }

    private fun measure() {
        val c = ctx ?: return; val v = view ?: return; val lp = params ?: return
        val p = Prefs(c)
        val a = autoSpot(c)
        val d = c.resources.displayMetrics.density
        v.baseW = if (p.notchW > 0) (p.notchW * d).toInt() else a.w
        v.baseH = if (p.notchH > 0) (p.notchH * d).toInt() else a.h
        v.offsetX = a.x + (p.notchX * d).toInt()
        val y = (a.y + (p.notchY * d).toInt()).coerceAtLeast(0)
        // etwas Luft nach oben für den Leuchtrand
        v.topPad = minOf(v.sidePad, y)
        lp.y = y - v.topPad
        v.glowLevel = p.glowLevel
        v.speed = floatArrayOf(0.4f, 1f, 2.2f)[p.glowSpeed.coerceIn(0, 2)]
        v.colorChoice = p.notchColor
        v.corner = p.notchCorner / 100f
        v.disc = p.notchDisc; v.bars = p.notchBars
        v.showCharge = p.notchCharge
        v.leftItem = p.notchLeft; v.rightItem = p.notchRight
        v.media = if (p.notchMusic) media else null
        // Inhalt der Karte beginnt unter der Statusleiste, damit die Knöpfe antippbar sind
        v.topSpace = maxOf(a.statusBar - y + (6 * d).toInt(), v.baseH + (4 * d).toInt())
        v.showIdle = p.notchIdle
    }

    /** Fenster auf die nötige Größe bringen (klein = nur die Pille, damit sonst nichts blockiert wird) */
    private fun fit() {
        val c = ctx ?: return; val v = view ?: return; val lp = params ?: return
        val d = c.resources.displayMetrics.density
        val landscape = c.resources.configuration.orientation == Configuration.ORIENTATION_LANDSCAPE
        val card = v.card
        v.wide = card != null
        if (landscape || v.hidden) { lp.width = 1; lp.height = 1; lp.x = 0 }
        else if (card != null) { lp.width = WindowManager.LayoutParams.MATCH_PARENT; lp.height = v.topPad + v.cardHeight(card) + ((if (v.glowLevel > 0) 28 else 12) * d).toInt(); lp.x = 0 }
        // etwas höher als die Pille: Berührungen in der Statusleiste fängt Android selbst ab
        else { lp.width = v.collapsedW() + 2 * v.sidePad; lp.height = v.topPad + v.baseH + (12 * d).toInt(); lp.x = v.offsetX }
        v.alpha = if (landscape) 0f else 1f
        try { c.getSystemService(WindowManager::class.java).updateViewLayout(v, lp) } catch (_: Exception) {}
        v.invalidate()
    }

    fun refresh() { fit() }

    fun relayout() { view?.jumpTo(null); measure(); fit() }

    private val autoClose = Runnable { close() }

    private fun open(card: NotchView.Card, ms: Long = (ctx?.let { Prefs(it).notchSecs } ?: 5) * 1000L) {
        val v = view ?: return
        handler.removeCallbacks(autoClose)
        // erst das Fenster vergrößern, dann aufklappen
        v.expand(card); fit()
        handler.postDelayed(autoClose, ms)
    }

    fun close() {
        handler.removeCallbacks(autoClose)
        view?.collapse { fit() }
    }

    /** Akkustand nachführen */
    fun battery(level: Int, plugged: Boolean) {
        val v = view ?: return
        if (v.level == level && v.charging == plugged) return
        val wasCharging = v.charging
        v.level = level; v.charging = plugged
        if (wasCharging != plugged) fit() else v.invalidate()
    }

    /** Kabel an oder ab */
    fun power(connected: Boolean, peek: Boolean) {
        val c = ctx ?: return; val v = view ?: return
        val b = Battery.read(c)
        v.charging = connected; v.level = b.level
        fit()
        if (!peek || !v.showCharge) return
        fun fill() {
            v.chargeTitle = if (connected) (if (b.level >= 100) "Voll geladen" else "Wird geladen") else "Kabel getrennt"
            v.chargeLine = if (connected) listOf(Battery.wattText(Battery.watts(c)),
                if (b.remainingMs > 60_000 && b.level < 100) "voll in ${Battery.duration(b.remainingMs)}" else "").filter { it.isNotEmpty() }.joinToString(" · ")
                .ifEmpty { b.plug } else ""
        }
        fill()
        open(NotchView.Card.CHARGE)
        // Die Ladeleistung steht erst kurz nach dem Anstecken fest
        if (connected) handler.postDelayed({ fill(); v.invalidate() }, 1500)
    }

    /** Vorschau aus den Einstellungen; danach wieder der echte Zustand */
    fun testCharge() {
        power(true, true)
        handler.postDelayed({
            val c = ctx ?: return@postDelayed
            val s = c.registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
            battery(Battery.read(c).level, (s?.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0) ?: 0) != 0)
        }, 4500)
    }

    fun notify(note: NotchView.Note, open: PendingIntent?) {
        val v = view ?: return
        if (suppressed) return
        // Aufgeklappte Musik-Steuerung nicht wegreißen, während man sie bedient
        if (v.card == NotchView.Card.MEDIA) return
        v.note = note; noteOpen = open
        open(NotchView.Card.NOTIF)
    }

    private fun send(pi: PendingIntent?) {
        pi ?: return
        try {
            if (Build.VERSION.SDK_INT >= 34) {
                val o = android.app.ActivityOptions.makeBasic()
                @Suppress("DEPRECATION") o.setPendingIntentBackgroundActivityStartMode(android.app.ActivityOptions.MODE_BACKGROUND_ACTIVITY_START_ALLOWED)
                pi.send(ctx, 0, null, null, null, null, o.toBundle())
            } else pi.send()
        } catch (_: Exception) {}
    }
}
