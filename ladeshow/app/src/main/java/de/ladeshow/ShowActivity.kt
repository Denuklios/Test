package de.ladeshow

import android.app.Activity
import android.app.NotificationManager
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.view.WindowManager

/** Vollbild über allem (auch über dem Sperrbildschirm), schließt sich nach der Animation von selbst. */
class ShowActivity : Activity() {
    private lateinit var view: AnimView

    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        if (Build.VERSION.SDK_INT >= 27) { setShowWhenLocked(true); setTurnScreenOn(true) }
        else @Suppress("DEPRECATION") window.addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        view = AnimView(this)
        view.setOnClickListener { close() }
        view.onDone = { close() }
        setContentView(view)
        if (Build.VERSION.SDK_INT >= 30) {
            window.setDecorFitsSystemWindows(false)
            window.insetsController?.let {
                it.hide(WindowInsets.Type.systemBars())
                it.systemBarsBehavior = WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            }
        }
        play(intent)
    }

    override fun onNewIntent(i: Intent) {
        super.onNewIntent(i); setIntent(i); play(i)
    }

    private fun play(i: Intent) {
        getSystemService(NotificationManager::class.java).cancel(Notif.ID_SHOW)
        val connected = i.getBooleanExtra("connected", true)
        val style = i.getIntExtra("style", Prefs(this).style)
        val b = Battery.read(this)
        val line1: String; val line2: String
        if (connected) {
            line1 = (if (b.level >= 100) "Voll geladen" else "Wird geladen") + if (b.plug.isNotEmpty()) " · ${b.plug}" else ""
            line2 = if (b.level < 100 && b.remainingMs > 60_000) "Voll in ${Battery.duration(b.remainingMs)}" else ""
        } else {
            line1 = "Kabel getrennt"
            line2 = if (b.level < 20) "Akku ist schon ziemlich leer" else ""
        }
        view.play(style, connected, b.level, line1, line2, Prefs(this).seconds)
    }

    private fun close() {
        view.stop()
        finish()
        @Suppress("DEPRECATION") overridePendingTransition(0, 0)
    }
}
