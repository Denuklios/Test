package de.schichtwecker

import android.app.Activity
import android.app.KeyguardManager
import android.app.NotificationManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.Gravity
import android.view.WindowManager
import android.widget.LinearLayout
import de.schichtwecker.Ui.button
import de.schichtwecker.Ui.dp
import de.schichtwecker.Ui.text
import de.schichtwecker.Ui.vbox

/** „Bist du wach?“ – großer Bildschirm über dem Sperrbildschirm, nicht zu übersehen. */
class WakeActivity : Activity() {

    private val handler = Handler(Looper.getMainLooper())
    private val done = object : BroadcastReceiver() {
        override fun onReceive(c: Context, i: Intent) = finish()
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (Build.VERSION.SDK_INT >= 27) {
            setShowWhenLocked(true); setTurnScreenOn(true)
            getSystemService(KeyguardManager::class.java).requestDismissKeyguard(this, null)
        }
        @Suppress("DEPRECATION")
        window.addFlags(
            WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON or
                WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
                WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
        )
        registerReceiver(done, IntentFilter(WakeCheck.ACTION_DONE), RECEIVER_NOT_EXPORTED)

        val key = intent.getStringExtra("key") ?: ""
        val until = intent.getLongExtra("until", System.currentTimeMillis() + WakeCheck.ANSWER_MS)
        val root = vbox(28).apply { gravity = Gravity.CENTER_HORIZONTAL; setBackgroundColor(0xFF0B0F18.toInt()) }
        root.addView(text("😴", 64f).apply { gravity = Gravity.CENTER; setPadding(0, dp(60), 0, 0) })
        root.addView(text("Bist du wach?", 40f, Ui.TEXT, bold = true).apply { gravity = Gravity.CENTER })
        val info = text("", 18f, Ui.MUTED).apply { gravity = Gravity.CENTER; setPadding(0, dp(12), 0, 0) }
        root.addView(info)
        root.addView(LinearLayout(this), LinearLayout.LayoutParams(1, 0, 1f))
        root.addView(button("Ja, ich bin wach ✓", primary = true) {
            WakeCheck.confirm(this, key); finish()
        }.apply {
            layoutParams = (layoutParams as LinearLayout.LayoutParams).apply { height = dp(120) }
            textSize = 26f
        })
        setContentView(root)

        fun tick() {
            val s = ((until - System.currentTimeMillis()) / 1000).coerceAtLeast(0)
            info.text = if (s > 0) "Sonst klingelt der Wecker in $s Sekunden noch einmal." else "Wecker klingelt gleich…"
            if (s > 0) handler.postDelayed({ tick() }, 1000)
        }
        tick()
    }

    override fun onDestroy() {
        handler.removeCallbacksAndMessages(null)
        try { unregisterReceiver(done) } catch (_: Exception) {}
        super.onDestroy()
    }

    @Deprecated("Zurück soll die Frage nicht wegwischen")
    override fun onBackPressed() { /* bewusst ignoriert */ }
}

/** Ablauf der Wach-Kontrolle: nur einmal pro Schicht, klar sichtbar, mit Ton. */
object WakeCheck {
    const val ACTION_DONE = "de.schichtwecker.WAKE_DONE"
    const val ANSWER_MS = 90_000L

    /** Nach „Aus“: in ein paar Minuten einmal nachfragen (nur 1× pro Schicht). */
    fun scheduleAfterDismiss(ctx: Context, key: String, label: String) {
        val p = Prefs(ctx)
        if (!p.wakeCheck || key.isEmpty() || key == "test" || p.wakeCheckDoneKey == key) return
        p.wakeCheckDoneKey = key
        Scheduler.setAlarmClock(ctx, System.currentTimeMillis() + p.wakeCheckMin * 60_000L, Actions.WAKE_CHECK, key, label)
        Protokoll.add(ctx, "Bist du wach? in ${p.wakeCheckMin} Min")
    }

    /** Frage zeigen: Vollbild + lauter Hinweis; ohne Antwort klingelt der Wecker noch einmal. */
    fun show(ctx: Context, key: String, label: String) {
        if (AlarmService.running) return
        val until = System.currentTimeMillis() + ANSWER_MS
        Scheduler.setAlarmClock(ctx, until, Actions.WAKE_CHECK_FAIL, key, label)
        val open = Intent(ctx, WakeActivity::class.java).putExtra("key", key).putExtra("until", until)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_USER_ACTION)
        val full = android.app.PendingIntent.getActivity(ctx, 40, open,
            android.app.PendingIntent.FLAG_UPDATE_CURRENT or android.app.PendingIntent.FLAG_IMMUTABLE)
        val yes = android.app.PendingIntent.getBroadcast(ctx, 41,
            Intent(ctx, AlarmReceiver::class.java).setAction(Actions.WAKE_CONFIRM).putExtra("key", key),
            android.app.PendingIntent.FLAG_UPDATE_CURRENT or android.app.PendingIntent.FLAG_IMMUTABLE)
        val n = android.app.Notification.Builder(ctx, Notif.CH_WAKECHECK)
            .setSmallIcon(R.drawable.ic_alarm)
            .setContentTitle("Bist du wach?")
            .setContentText("Antippen – sonst klingelt der Wecker noch einmal.")
            .setCategory(android.app.Notification.CATEGORY_ALARM)
            .setOngoing(true)
            .setFullScreenIntent(full, true)
            .setContentIntent(full)
            .setTimeoutAfter(ANSWER_MS + 5000)
            .addAction(android.app.Notification.Action.Builder(null, "Ja, ich bin wach ✓", yes).build())
            .build()
        ctx.getSystemService(NotificationManager::class.java).notify(Notif.ID_WAKE, n)
        try { ctx.startActivity(open) } catch (_: Exception) {}
        Protokoll.add(ctx, "Bist du wach? angezeigt")
    }

    fun confirm(ctx: Context, key: String) {
        Scheduler.cancel(ctx, Actions.WAKE_CHECK_FAIL, key)
        close(ctx)
        Protokoll.add(ctx, "Bist du wach? → Ja")
    }

    fun close(ctx: Context) {
        ctx.getSystemService(NotificationManager::class.java).cancel(Notif.ID_WAKE)
        ctx.sendBroadcast(Intent(ACTION_DONE).setPackage(ctx.packageName))
    }

    /** Alles Ausstehende abbrechen (z. B. wenn der Wecker sowieso klingelt). */
    fun cancelAll(ctx: Context, key: String) {
        Scheduler.cancel(ctx, Actions.WAKE_CHECK, key)
        Scheduler.cancel(ctx, Actions.WAKE_CHECK_FAIL, key)
        close(ctx)
    }
}
