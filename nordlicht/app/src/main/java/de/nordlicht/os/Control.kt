package de.nordlicht.os

import android.annotation.SuppressLint
import android.app.ActivityManager
import android.app.NotificationManager
import android.bluetooth.BluetoothManager
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.hardware.camera2.CameraCharacteristics
import android.hardware.camera2.CameraManager
import android.location.LocationManager
import android.media.AudioManager
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
import android.net.wifi.WifiManager
import android.os.BatteryManager
import android.os.Environment
import android.os.Handler
import android.os.Looper
import android.os.StatFs
import android.provider.Settings
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ScrollView
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * „Zentrale“: Nordlichts eigener Schnellbereich. Öffnet sich beim Wischen
 * nach unten, schließt beim Wischen nach oben.
 */
@SuppressLint("ViewConstructor")
class Control(private val act: HomeActivity) : FrameLayout(act) {
    private val ctx: Context = act
    private val time = ctx.text("", 46f, Nord.TEXT, Nord.thin)
    private val date = ctx.text("", 14f, Nord.TEXT_DIM, Nord.light)
    private val tilesBox = ctx.vbox()
    private val slidersBox = ctx.vbox()
    private val ringsBox = ctx.hbox()
    private val body = ctx.vbox()
    private val tiles = LinkedHashMap<String, Tile>()
    private var bright: NordSlider? = null
    private var media: NordSlider? = null
    private var ring: NordSlider? = null
    private val camera = ctx.getSystemService(CameraManager::class.java)
    private var torchId: String? = null
    private var torchOn = false
    private val audio = ctx.getSystemService(AudioManager::class.java)
    private val main = Handler(Looper.getMainLooper())
    var isOpen = false
        private set

    private val scroll = object : ScrollView(ctx) {
        private var y0 = 0f
        override fun onInterceptTouchEvent(e: MotionEvent): Boolean {
            if (e.actionMasked == MotionEvent.ACTION_DOWN) y0 = e.y
            if (e.actionMasked == MotionEvent.ACTION_MOVE && !canScrollVertically(1) && y0 - e.y > dp(70f)) { act.closeControl(); return true }
            return super.onInterceptTouchEvent(e)
        }
    }

    init {
        torchId = try { camera.cameraIdList.firstOrNull { camera.getCameraCharacteristics(it).get(CameraCharacteristics.FLASH_INFO_AVAILABLE) == true } } catch (_: Exception) { null }
        try {
            camera.registerTorchCallback(object : CameraManager.TorchCallback() {
                override fun onTorchModeChanged(id: String, enabled: Boolean) { if (id == torchId) { torchOn = enabled; tiles["licht"]?.on = enabled } }
            }, main)
        } catch (_: Exception) {}

        body.background = Nord.darkGlass(ctx, 34f)
        body.isClickable = true
        body.setPadding(dpi(20), dpi(18), dpi(20), dpi(22))

        val head = ctx.hbox()
        val tcol = ctx.vbox()
        tcol.addView(time, lp(WRAP, WRAP)); tcol.addView(date, lp(WRAP, WRAP).apply { topMargin = dpi(4) })
        head.addView(tcol, lp(0, WRAP, 1f))
        head.addView(roundButton("glocke") { act.expandSystemNotifications() }, lp(dpi(46), dpi(46)).apply { marginEnd = dpi(10) })
        head.addView(roundButton("zahnrad") { act.closeControl(); act.openSettings() }, lp(dpi(46), dpi(46)))
        body.addView(head, lp())

        body.addView(tilesBox, lp().apply { topMargin = dpi(20) })
        body.addView(slidersBox, lp().apply { topMargin = dpi(20) })
        body.addView(ringsBox, lp(MATCH, dpi(110)).apply { topMargin = dpi(20) })
        val note = ctx.text("Mitteilungen der Apps: Glocke oben antippen", 12f, Nord.TEXT_FAINT).apply { gravity = Gravity.CENTER }
        body.addView(note, lp().apply { topMargin = dpi(12) })

        val wrap = ctx.vbox()
        wrap.addView(body, lp().apply { setMargins(dpi(10), 0, dpi(10), 0) })
        wrap.addView(View(ctx).apply { background = Nord.pill(ctx, 0x66FFFFFF) }, LinearLayout.LayoutParams(dpi(44), dpi(5)).apply { gravity = Gravity.CENTER_HORIZONTAL; topMargin = dpi(12) })
        wrap.addView(View(ctx), lp(MATCH, dpi(200)))
        scroll.isVerticalScrollBarEnabled = false
        scroll.overScrollMode = OVER_SCROLL_NEVER
        scroll.addView(wrap)
        addView(scroll, flp())
        setOnClickListener { act.closeControl() }
        visibility = GONE
        buildTiles(); buildSliders()
    }

    fun applyInsets(top: Int) { setPadding(0, top + dpi(8), 0, 0) }

    private fun roundButton(glyph: String, go: () -> Unit) = GlyphView(ctx, glyph).apply {
        background = Nord.glass(ctx, 100f, 1)
        setPadding(dpi(12), dpi(12), dpi(12), dpi(12))
        setOnClickListener { haptic(); go() }
        pressable()
    }

    private fun buildTiles() {
        val t = NordTheme.current(ctx)
        tiles.clear(); tilesBox.removeAllViews()
        val defs = listOf(
            "wlan" to ("wlan" to "WLAN"), "netz" to ("netz" to "Mobilfunk"), "bt" to ("bt" to "Bluetooth"), "licht" to ("licht" to "Lampe"),
            "ruhe" to ("ruhe" to "Ruhe"), "ton" to ("ton" to "Klang"), "drehen" to ("drehen" to "Drehen"), "ort" to ("ort" to "Standort"),
            "flug" to ("flug" to "Flugmodus"), "hotspot" to ("wlan" to "Hotspot"), "anzeige" to ("sonne" to "Anzeige"), "akku" to ("akku" to "Energie"),
        )
        var row: LinearLayout? = null
        defs.forEachIndexed { i, (id, gl) ->
            if (i % 4 == 0) { row = ctx.hbox(); tilesBox.addView(row, lp().apply { if (i > 0) topMargin = dpi(16) }) }
            val tile = Tile(ctx, gl.first, gl.second, if (i % 2 == 0) t.accent else t.accent2)
            tile.setOnClickListener { it.haptic(); toggle(id) }
            tile.setOnLongClickListener { it.haptic(); longPress(id); true }
            tiles[id] = tile
            row!!.addView(tile, lp(0, WRAP, 1f))
        }
    }

    private fun buildSliders() {
        val t = NordTheme.current(ctx)
        slidersBox.removeAllViews()
        bright = NordSlider(ctx, "sonne", t.accent).apply {
            onChange = { v, done ->
                if (!Settings.System.canWrite(ctx)) { if (done) act.askWriteSettings("die Helligkeit") }
                else try {
                    Settings.System.putInt(ctx.contentResolver, Settings.System.SCREEN_BRIGHTNESS_MODE, Settings.System.SCREEN_BRIGHTNESS_MODE_MANUAL)
                    // Wahrnehmung ist nicht linear – quadratisch fühlt sich gleichmäßig an
                    Settings.System.putInt(ctx.contentResolver, Settings.System.SCREEN_BRIGHTNESS, (2 + v * v * 253).toInt())
                    act.window.attributes = act.window.attributes.apply { screenBrightness = -1f }
                } catch (_: Exception) {}
            }
        }
        media = NordSlider(ctx, "ton", t.accent2).apply {
            onChange = { v, _ -> setVol(AudioManager.STREAM_MUSIC, v) }
        }
        ring = NordSlider(ctx, "glocke", t.accent).apply {
            onChange = { v, _ -> setVol(AudioManager.STREAM_RING, v) }
        }
        slidersBox.addView(bright, lp())
        slidersBox.addView(media, lp().apply { topMargin = dpi(10) })
        slidersBox.addView(ring, lp().apply { topMargin = dpi(10) })
    }

    private fun setVol(stream: Int, v: Float) {
        try { audio.setStreamVolume(stream, Math.round(v * audio.getStreamMaxVolume(stream)), 0) }
        catch (_: SecurityException) { act.askDndAccess() }
    }

    fun open() {
        isOpen = true
        visibility = VISIBLE
        val t = NordTheme.current(ctx)
        if (tiles.values.firstOrNull()?.accent != t.accent) { buildTiles(); buildSliders() }
        refresh()
        scroll.scrollTo(0, 0)
        translationY = -dp(500f); alpha = 0f
        animate().translationY(0f).alpha(1f).setDuration(300).setInterpolator(android.view.animation.DecelerateInterpolator(2.2f)).start()
    }

    fun close() {
        if (!isOpen) return
        isOpen = false
        animate().translationY(-height.toFloat()).alpha(0f).setDuration(220).withEndAction { visibility = GONE }.start()
    }

    fun refresh() {
        time.text = SimpleDateFormat("HH:mm", Locale.GERMAN).format(Date())
        date.text = SimpleDateFormat("EEEE, d. MMMM", Locale.GERMAN).format(Date())
        val cm = ctx.getSystemService(ConnectivityManager::class.java)
        val caps = cm.getNetworkCapabilities(cm.activeNetwork)
        val wifiOn = try { ctx.getSystemService(WifiManager::class.java).isWifiEnabled } catch (_: Exception) { false }
        tiles["wlan"]?.apply { on = wifiOn; if (caps?.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) == true) stateText = "Verbunden" }
        tiles["netz"]?.apply { on = caps?.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) == true; stateText = if (on) "Aktiv" else "Bereit" }
        tiles["bt"]?.on = try { ctx.getSystemService(BluetoothManager::class.java).adapter?.isEnabled == true } catch (_: Exception) { false }
        tiles["licht"]?.on = torchOn
        val nm = ctx.getSystemService(NotificationManager::class.java)
        tiles["ruhe"]?.on = nm.currentInterruptionFilter > NotificationManager.INTERRUPTION_FILTER_ALL
        tiles["ton"]?.apply {
            when (audio.ringerMode) {
                AudioManager.RINGER_MODE_NORMAL -> { on = true; stateText = "Ton" }
                AudioManager.RINGER_MODE_VIBRATE -> { on = true; stateText = "Vibration" }
                else -> { on = false; stateText = "Lautlos" }
            }
        }
        tiles["drehen"]?.on = Settings.System.getInt(ctx.contentResolver, Settings.System.ACCELEROMETER_ROTATION, 0) != 0
        tiles["ort"]?.on = try { ctx.getSystemService(LocationManager::class.java).isLocationEnabled } catch (_: Exception) { false }
        tiles["flug"]?.on = Settings.Global.getInt(ctx.contentResolver, Settings.Global.AIRPLANE_MODE_ON, 0) != 0
        tiles["hotspot"]?.stateText = "Teilen"
        tiles["anzeige"]?.stateText = "Bildschirm"
        val bat = ctx.registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
        val lvl = bat?.let { it.getIntExtra(BatteryManager.EXTRA_LEVEL, 0) * 100 / it.getIntExtra(BatteryManager.EXTRA_SCALE, 100).coerceAtLeast(1) } ?: 0
        val charging = (bat?.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0) ?: 0) != 0
        tiles["akku"]?.apply { on = charging; stateText = "$lvl %" }

        val b = Settings.System.getInt(ctx.contentResolver, Settings.System.SCREEN_BRIGHTNESS, 128) / 255f
        bright?.value = Math.sqrt(b.toDouble()).toFloat()
        media?.value = audio.getStreamVolume(AudioManager.STREAM_MUSIC) / audio.getStreamMaxVolume(AudioManager.STREAM_MUSIC).toFloat().coerceAtLeast(1f)
        ring?.value = audio.getStreamVolume(AudioManager.STREAM_RING) / audio.getStreamMaxVolume(AudioManager.STREAM_RING).toFloat().coerceAtLeast(1f)

        // Ringe
        val t = NordTheme.current(ctx)
        ringsBox.removeAllViews()
        val st = StatFs(Environment.getDataDirectory().path)
        val used = 1f - st.availableBytes.toFloat() / st.totalBytes
        val mi = ActivityManager.MemoryInfo().also { ctx.getSystemService(ActivityManager::class.java).getMemoryInfo(it) }
        val ram = 1f - mi.availMem.toFloat() / mi.totalMem
        ringsBox.addView(Ring(ctx, t.accent).apply { value = lvl / 100f; center = "$lvl"; sub = if (charging) "lädt" else "Akku %" }, lp(0, MATCH, 1f))
        ringsBox.addView(Ring(ctx, t.accent2).apply { value = used; center = "${(used * 100).toInt()}"; sub = "Speicher %" ; setOnClickListener { act.startSafe(Intent(Settings.ACTION_INTERNAL_STORAGE_SETTINGS)) } }, lp(0, MATCH, 1f))
        ringsBox.addView(Ring(ctx, Nord.mix(t.accent, t.accent2, 0.5f)).apply { value = ram; center = "${(ram * 100).toInt()}"; sub = "Arbeit %" }, lp(0, MATCH, 1f))
    }

    private fun toggle(id: String) {
        when (id) {
            "wlan" -> act.panelOr("android.settings.panel.action.WIFI", Settings.ACTION_WIFI_SETTINGS)
            "netz" -> act.panelOr("android.settings.panel.action.INTERNET_CONNECTIVITY", Settings.ACTION_WIRELESS_SETTINGS)
            "bt" -> act.startSafe(Intent(Settings.ACTION_BLUETOOTH_SETTINGS))
            "licht" -> {
                val id0 = torchId ?: run { act.overlay.toast("Keine Lampe gefunden"); return }
                try { camera.setTorchMode(id0, !torchOn) } catch (_: Exception) { act.overlay.toast("Lampe ist gerade belegt") }
            }
            "ruhe" -> {
                val nm = ctx.getSystemService(NotificationManager::class.java)
                if (!nm.isNotificationPolicyAccessGranted) { act.askDndAccess(); return }
                val on = nm.currentInterruptionFilter > NotificationManager.INTERRUPTION_FILTER_ALL
                nm.setInterruptionFilter(if (on) NotificationManager.INTERRUPTION_FILTER_ALL else NotificationManager.INTERRUPTION_FILTER_PRIORITY)
                act.overlay.toast(if (on) "Ruhe aus" else "Ruhe an – nur Wichtiges kommt durch")
            }
            "ton" -> {
                val next = when (audio.ringerMode) {
                    AudioManager.RINGER_MODE_NORMAL -> AudioManager.RINGER_MODE_VIBRATE
                    AudioManager.RINGER_MODE_VIBRATE -> AudioManager.RINGER_MODE_SILENT
                    else -> AudioManager.RINGER_MODE_NORMAL
                }
                try { audio.ringerMode = next } catch (_: SecurityException) { act.askDndAccess(); return }
            }
            "drehen" -> {
                if (!Settings.System.canWrite(ctx)) { act.askWriteSettings("das automatische Drehen"); return }
                val on = Settings.System.getInt(ctx.contentResolver, Settings.System.ACCELEROMETER_ROTATION, 0) != 0
                Settings.System.putInt(ctx.contentResolver, Settings.System.ACCELEROMETER_ROTATION, if (on) 0 else 1)
            }
            "ort" -> act.startSafe(Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS))
            "flug" -> act.startSafe(Intent(Settings.ACTION_AIRPLANE_MODE_SETTINGS))
            "hotspot" -> act.startSafe(Intent().setClassName("com.android.settings", "com.android.settings.TetherSettings"), Intent(Settings.ACTION_WIRELESS_SETTINGS))
            "anzeige" -> act.startSafe(Intent(Settings.ACTION_DISPLAY_SETTINGS))
            "akku" -> act.startSafe(Intent(Intent.ACTION_POWER_USAGE_SUMMARY), Intent(Settings.ACTION_BATTERY_SAVER_SETTINGS))
        }
        main.postDelayed({ refresh() }, 350)
    }

    private fun longPress(id: String) {
        val i = when (id) {
            "wlan" -> Intent(Settings.ACTION_WIFI_SETTINGS)
            "bt" -> Intent(Settings.ACTION_BLUETOOTH_SETTINGS)
            "ruhe" -> Intent(Settings.ACTION_ZEN_MODE_PRIORITY_SETTINGS)
            "ton" -> Intent(Settings.ACTION_SOUND_SETTINGS)
            "netz" -> Intent(Settings.ACTION_DATA_USAGE_SETTINGS)
            else -> Intent(Settings.ACTION_SETTINGS)
        }
        act.startSafe(i, Intent(Settings.ACTION_SETTINGS))
    }

    @Suppress("unused")
    private fun appSettings() = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + ctx.packageName))
}
