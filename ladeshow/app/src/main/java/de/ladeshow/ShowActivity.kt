package de.ladeshow

import android.app.Activity
import android.app.NotificationManager
import android.content.Intent
import android.content.IntentFilter
import android.os.BatteryManager
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.view.WindowManager
import android.widget.FrameLayout
import de.ladeshow.AnimView.Companion.MODE_CONNECT
import de.ladeshow.AnimView.Companion.MODE_DISCONNECT
import de.ladeshow.AnimView.Companion.MODE_FULL
import de.ladeshow.AnimView.Companion.MODE_LOW

/** Vollbild über allem (auch über dem Sperrbildschirm), schließt sich nach der Animation von selbst. */
class ShowActivity : Activity() {
    private lateinit var view: AnimView
    private val handler = Handler(Looper.getMainLooper())
    private var mode = MODE_CONNECT
    private var nightWanted = false
    private var preview = false

    /** Jede Sekunde Ladeleistung und Akkustand nachführen */
    private val live = object : Runnable {
        override fun run() {
            if (mode == MODE_CONNECT || mode == MODE_FULL) {
                view.setLine3(Battery.wattText(Battery.watts(this@ShowActivity)))
                view.setLevel(Battery.read(this@ShowActivity).level)
            }
            handler.postDelayed(this, 1000)
        }
    }

    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        if (Build.VERSION.SDK_INT >= 27) { setShowWhenLocked(true); setTurnScreenOn(true) }
        else @Suppress("DEPRECATION") window.addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        view = AnimView(this)
        val motif = ShaderView(this)
        view.motif = motif
        motif.errorListener = ShaderView.ErrorListener { android.widget.Toast.makeText(this, it, android.widget.Toast.LENGTH_LONG).show() }
        view.setOnClickListener { close() }
        view.onDone = { done() }
        setContentView(FrameLayout(this).apply {
            setBackgroundColor(0xFF040710.toInt())
            addView(motif)
            addView(view)
        })
        if (Build.VERSION.SDK_INT >= 30) {
            window.setDecorFitsSystemWindows(false)
            window.insetsController?.let {
                it.hide(WindowInsets.Type.systemBars())
                it.systemBarsBehavior = WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            }
        }
        // Android baut das Fenster manchmal neu auf (Bildschirm an, Sperrbildschirm): dann nicht von vorn anfangen
        if (b != null) { finish(); return }
        Notch.suppressed = true
        play(intent)
    }

    override fun onNewIntent(i: Intent) {
        super.onNewIntent(i); setIntent(i); play(i)
    }

    private fun play(i: Intent) {
        getSystemService(NotificationManager::class.java).cancel(Notif.ID_SHOW)
        val p = Prefs(this)
        mode = i.getIntExtra("mode", MODE_CONNECT)
        preview = i.getBooleanExtra("preview", false)
        nightWanted = mode == MODE_CONNECT && (i.getBooleanExtra("night", false) || (p.night && Styles.isNight()))
        setBrightness(-1f)
        var style = i.getIntExtra("style", p.style)
        if (style == AnimView.RANDOM || style !in 0 until AnimView.STYLES) style = (0 until AnimView.STYLES).filter { it != AnimView.RANDOM }.random()
        // Passt der Auftrag überhaupt zum echten Zustand? Sonst nichts zeigen.
        if (!preview && ((mode == MODE_CONNECT && !charging()) || (mode == MODE_DISCONNECT && charging()))) { close(); return }
        val b = Battery.read(this)
        val line1: String; val line2: String
        when (mode) {
            MODE_FULL -> {
                line1 = if (b.level >= 100) "Voll geladen ✓" else "${p.fullAt} % erreicht ✓"
                line2 = "Kabel kann ab – das schont den Akku"
            }
            MODE_LOW -> { line1 = "Akku fast leer – ${b.level} %"; line2 = "Häng mich ans Kabel!" }
            MODE_DISCONNECT -> { line1 = "Kabel getrennt"; line2 = if (b.level < 20) "Akku ist schon ziemlich leer" else "" }
            else -> {
                line1 = (if (b.level >= 100) "Voll geladen" else "Wird geladen") + if (b.plug.isNotEmpty()) " · ${b.plug}" else ""
                line2 = if (b.level < 100 && b.remainingMs > 60_000) "Voll in ${Battery.duration(b.remainingMs)}" else ""
            }
        }
        view.play(style, mode, b.level, line1, line2, p.seconds, b.plug == "kabellos", p.theme)
        handler.removeCallbacks(live); handler.postDelayed(live, 600)
        // Ton (nicht nachts) und Vibration beim Anstecken
        if (p.vibrate && (mode == MODE_CONNECT || mode == MODE_LOW)) Sounds.vibrate(this, mode == MODE_CONNECT)
        if (p.sound && !(Styles.isNight() && !preview)) {
            val ok = Sounds.play(this, when (mode) {
                MODE_FULL -> R.raw.s_full
                MODE_LOW -> R.raw.s_low
                MODE_DISCONNECT -> R.raw.s_disconnect
                else -> R.raw.s_connect
            })
            if (!ok && preview) android.widget.Toast.makeText(this, "Handy ist auf lautlos/Vibration – deshalb kein Ton", android.widget.Toast.LENGTH_SHORT).show()
        }
    }

    private fun charging(): Boolean {
        val s = registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
        return (s?.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0) ?: 0) != 0
    }

    private fun done() {
        if (nightWanted && (preview || charging())) {
            view.enterNight()
            setBrightness(0.02f)
        } else close()
    }

    private fun setBrightness(v: Float) {
        window.attributes = window.attributes.apply { screenBrightness = v }
    }

    private fun close() {
        handler.removeCallbacksAndMessages(null)
        view.stop()
        finish()
        @Suppress("DEPRECATION") overridePendingTransition(0, 0)
    }

    override fun onStart() { super.onStart(); Notch.suppressed = true }

    override fun onStop() { super.onStop(); Notch.suppressed = false }

    override fun onDestroy() { handler.removeCallbacksAndMessages(null); Notch.suppressed = false; super.onDestroy() }
}
