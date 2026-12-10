package de.nordlicht.os.apps

import android.annotation.SuppressLint
import android.app.Activity
import android.app.AlarmManager
import android.app.KeyguardManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.ServiceInfo
import android.graphics.Canvas
import android.graphics.Paint
import android.media.AudioAttributes
import android.media.AudioManager
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.os.Bundle
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.os.SystemClock
import android.os.VibrationAttributes
import android.os.VibrationEffect
import android.os.VibratorManager
import android.provider.AlarmClock
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import de.nordlicht.os.*
import org.json.JSONArray
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale
import java.util.TimeZone
import kotlin.math.abs
import kotlin.math.min

// ======================= Daten und Planung =======================

/** Ein Wecker. days: Bit 0 = Montag … Bit 6 = Sonntag, 0 = einmalig */
data class Alarm(val id: Int, var h: Int, var m: Int, var days: Int, var label: String, var on: Boolean) {
    fun json() = JSONObject().put("id", id).put("h", h).put("m", m).put("days", days).put("label", label).put("on", on)

    /** nächster Zeitpunkt ab [now] */
    fun next(now: Long = System.currentTimeMillis()): Long {
        val c = Calendar.getInstance().apply { timeInMillis = now; set(Calendar.HOUR_OF_DAY, h); set(Calendar.MINUTE, m); set(Calendar.SECOND, 0); set(Calendar.MILLISECOND, 0) }
        for (i in 0..7) {
            if (c.timeInMillis > now) {
                val dow = (c.get(Calendar.DAY_OF_WEEK) + 5) % 7 // Montag = 0
                if (days == 0 || (days shr dow) and 1 == 1) return c.timeInMillis
            }
            c.add(Calendar.DAY_OF_MONTH, 1)
        }
        return c.timeInMillis
    }

    fun daysText(): String {
        if (days == 0) return "Einmalig"
        if (days == 0b1111111) return "Jeden Tag"
        if (days == 0b0011111) return "Mo – Fr"
        if (days == 0b1100000) return "Wochenende"
        val n = listOf("Mo", "Di", "Mi", "Do", "Fr", "Sa", "So")
        return n.filterIndexed { i, _ -> (days shr i) and 1 == 1 }.joinToString(" ")
    }

    companion object {
        fun from(o: JSONObject) = Alarm(o.optInt("id"), o.optInt("h"), o.optInt("m"), o.optInt("days"), o.optString("label"), o.optBoolean("on", true))
    }
}

object Alarms {
    private const val TIMER_ID = 9999
    const val CH = "nordlicht_wecker"

    fun all(ctx: Context): MutableList<Alarm> = try {
        val a = JSONArray(Prefs(ctx).sp.getString("alarms", "[]"))
        MutableList(a.length()) { Alarm.from(a.getJSONObject(it)) }
    } catch (_: Exception) { mutableListOf() }

    fun save(ctx: Context, list: List<Alarm>) {
        Prefs(ctx).sp.edit().putString("alarms", JSONArray(list.map { it.json() }).toString()).apply()
        schedule(ctx)
    }

    fun newId(ctx: Context) = (all(ctx).maxOfOrNull { it.id } ?: 0) + 1

    private fun pi(ctx: Context, id: Int, label: String) = PendingIntent.getBroadcast(ctx, id,
        Intent(ctx, AlarmReceiver::class.java).putExtra("id", id).putExtra("label", label),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)

    /** alle Wecker beim System anmelden (setAlarmClock: klingelt auch im Tiefschlaf) */
    fun schedule(ctx: Context) {
        val am = ctx.getSystemService(AlarmManager::class.java)
        val show = PendingIntent.getActivity(ctx, 0, Intent(ctx, ClockActivity::class.java), PendingIntent.FLAG_IMMUTABLE)
        for (a in all(ctx)) {
            val p = pi(ctx, a.id, a.label)
            if (!a.on) { am.cancel(p); continue }
            try { am.setAlarmClock(AlarmManager.AlarmClockInfo(a.next(), show), p) } catch (_: SecurityException) {}
        }
        val end = timerEnd(ctx)
        val tp = pi(ctx, TIMER_ID, "Timer abgelaufen")
        if (end > System.currentTimeMillis()) try { am.setAlarmClock(AlarmManager.AlarmClockInfo(end, show), tp) } catch (_: SecurityException) {}
        else am.cancel(tp)
    }

    fun nextAlarm(ctx: Context): Pair<Alarm, Long>? = all(ctx).filter { it.on }.map { it to it.next() }.minByOrNull { it.second }

    // Timer
    fun timerEnd(ctx: Context) = Prefs(ctx).sp.getLong("timerEnd", 0)
    fun timerPaused(ctx: Context) = Prefs(ctx).sp.getLong("timerLeft", 0)
    fun startTimer(ctx: Context, ms: Long) {
        Prefs(ctx).sp.edit().putLong("timerEnd", System.currentTimeMillis() + ms).putLong("timerLeft", 0).putLong("timerTotal", ms).apply(); schedule(ctx)
    }
    fun pauseTimer(ctx: Context) {
        val left = timerEnd(ctx) - System.currentTimeMillis()
        Prefs(ctx).sp.edit().putLong("timerEnd", 0).putLong("timerLeft", left.coerceAtLeast(0)).apply(); schedule(ctx)
    }
    fun resumeTimer(ctx: Context) {
        Prefs(ctx).sp.edit().putLong("timerEnd", System.currentTimeMillis() + timerPaused(ctx)).putLong("timerLeft", 0).apply(); schedule(ctx)
    }
    fun stopTimer(ctx: Context) { Prefs(ctx).sp.edit().putLong("timerEnd", 0).putLong("timerLeft", 0).apply(); schedule(ctx) }
    fun timerTotal(ctx: Context) = Prefs(ctx).sp.getLong("timerTotal", 0)

    /** nach dem Klingeln: einmalige Wecker ausschalten, wiederholende neu planen */
    fun fired(ctx: Context, id: Int) {
        if (id == TIMER_ID) { stopTimer(ctx); return }
        val l = all(ctx)
        l.firstOrNull { it.id == id }?.let { if (it.days == 0) it.on = false }
        save(ctx, l)
    }

    fun channel(ctx: Context) {
        val ch = NotificationChannel(CH, "Wecker und Timer", NotificationManager.IMPORTANCE_HIGH).apply {
            setSound(null, null); enableVibration(false); setBypassDnd(true)
        }
        ctx.getSystemService(NotificationManager::class.java).createNotificationChannel(ch)
    }
}

class AlarmReceiver : BroadcastReceiver() {
    override fun onReceive(ctx: Context, i: Intent) {
        val s = Intent(ctx, RingService::class.java).putExtra("id", i.getIntExtra("id", 0)).putExtra("label", i.getStringExtra("label") ?: "")
        try { ctx.startForegroundService(s) } catch (_: Exception) {}
    }
}

/** Spielt den Weckton, vibriert und zeigt den Nordlicht-Wecker über dem Sperrbildschirm */
class RingService : Service() {
    private var player: MediaPlayer? = null
    private var wake: PowerManager.WakeLock? = null
    private val h = Handler(Looper.getMainLooper())
    private var id = 0
    private var label = ""

    override fun onBind(i: Intent?): IBinder? = null

    override fun onStartCommand(i: Intent?, flags: Int, startId: Int): Int {
        when (i?.action) {
            "stop" -> { finishRing(); return START_NOT_STICKY }
            "snooze" -> {
                val l = Alarms.all(this)
                val snoozeId = 5000 + id % 1000
                val t = System.currentTimeMillis() + 10 * 60_000L
                val p = PendingIntent.getBroadcast(this, snoozeId, Intent(this, AlarmReceiver::class.java).putExtra("id", snoozeId).putExtra("label", label),
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
                getSystemService(AlarmManager::class.java).setAlarmClock(AlarmManager.AlarmClockInfo(t, p), p)
                l.size
                finishRing(); return START_NOT_STICKY
            }
        }
        id = i?.getIntExtra("id", 0) ?: 0
        label = i?.getStringExtra("label") ?: ""
        running = true; ringingLabel = label
        Alarms.channel(this)
        val full = PendingIntent.getActivity(this, 1, Intent(this, RingActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val stop = PendingIntent.getService(this, 2, Intent(this, RingService::class.java).setAction("stop"), PendingIntent.FLAG_IMMUTABLE)
        val n = Notification.Builder(this, Alarms.CH).setSmallIcon(R.drawable.ic_launcher)
            .setContentTitle(if (id == 9999) "Timer abgelaufen" else "Wecker").setContentText(label.ifEmpty { SimpleDateFormat("HH:mm", Locale.GERMAN).format(Date()) })
            .setCategory(Notification.CATEGORY_ALARM).setOngoing(true).setFullScreenIntent(full, true).setContentIntent(full)
            .addAction(Notification.Action.Builder(null, "Aus", stop).build()).build()
        startForeground(77, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK)
        wake = getSystemService(PowerManager::class.java).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "nordlicht:wecker").apply { acquire(10 * 60_000L) }
        Alarms.fired(this, id)
        play(); vibrate()
        try { startActivity(Intent(this, RingActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } catch (_: Exception) {}
        h.postDelayed({ finishRing() }, 10 * 60_000L)
        return START_NOT_STICKY
    }

    private fun play() {
        for (u in listOfNotNull(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM), RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE))) {
            try {
                val mp = MediaPlayer()
                mp.setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build())
                mp.setDataSource(this, u); mp.isLooping = true; mp.prepare()
                val am = getSystemService(AudioManager::class.java)
                val max = am.getStreamMaxVolume(AudioManager.STREAM_ALARM)
                if (am.getStreamVolume(AudioManager.STREAM_ALARM) < max / 2) try { am.setStreamVolume(AudioManager.STREAM_ALARM, max / 2, 0) } catch (_: Exception) {}
                // sanft lauter werdend
                mp.setVolume(0.1f, 0.1f); mp.start(); player = mp
                for (k in 1..20) h.postDelayed({ val v = 0.1f + 0.9f * k / 20; try { player?.setVolume(v, v) } catch (_: Exception) {} }, k * 1500L)
                return
            } catch (_: Exception) {}
        }
    }

    private fun vibrate() {
        try {
            getSystemService(VibratorManager::class.java).defaultVibrator.vibrate(
                VibrationEffect.createWaveform(longArrayOf(0, 600, 400, 600, 1200), 0),
                VibrationAttributes.createForUsage(VibrationAttributes.USAGE_ALARM))
        } catch (_: Exception) {}
    }

    private fun finishRing() {
        h.removeCallbacksAndMessages(null)
        try { player?.stop() } catch (_: Exception) {}
        player?.release(); player = null
        try { getSystemService(VibratorManager::class.java).defaultVibrator.cancel() } catch (_: Exception) {}
        wake?.let { if (it.isHeld) it.release() }
        running = false
        sendBroadcast(Intent(DONE).setPackage(packageName))
        stopForeground(STOP_FOREGROUND_REMOVE); stopSelf()
    }

    override fun onDestroy() { if (running) finishRing(); super.onDestroy() }

    companion object {
        const val DONE = "de.nordlicht.os.RING_DONE"
        @Volatile var running = false
        @Volatile var ringingLabel = ""
    }
}

/** Vollbild-Wecker im Nordlicht-Stil – auch über dem Sperrbildschirm */
class RingActivity : Activity() {
    private val done = object : BroadcastReceiver() { override fun onReceive(c: Context, i: Intent) = finish() }
    private val h = Handler(Looper.getMainLooper())

    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        setShowWhenLocked(true); setTurnScreenOn(true)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        window.setDecorFitsSystemWindows(false)
        registerReceiver(done, IntentFilter(RingService.DONE), RECEIVER_NOT_EXPORTED)
        val t = NordTheme.current(this)
        val root = FrameLayout(this)
        val sky = AuroraView(this).apply { theme = t }
        root.addView(sky, flp())
        val col = vbox().apply { gravity = Gravity.CENTER_HORIZONTAL }
        col.addView(View(this), lp(MATCH, 0, 1f))
        val time = text("", 96f, Nord.TEXT, Nord.thin).apply { gravity = Gravity.CENTER; setShadowLayer(Nord.dp(this@RingActivity, 24f), 0f, 0f, t.accent) }
        col.addView(time, lp())
        col.addView(text(RingService.ringingLabel.ifEmpty { "Guten Morgen" }, 22f, Nord.TEXT_DIM, Nord.light).apply { gravity = Gravity.CENTER }, lp().apply { topMargin = Nord.dpi(this@RingActivity, 8) })
        col.addView(View(this), lp(MATCH, 0, 1f))
        col.addView(glassButton("Schlummern · 10 Min") {
            startService(Intent(this, RingService::class.java).setAction("snooze")); finish()
        }, lp(WRAP, WRAP))
        val stop = SlideToStop(this, t.accent) { startService(Intent(this, RingService::class.java).setAction("stop")); finish() }
        col.addView(stop, lp(MATCH, Nord.dpi(this, 76)).apply { setMargins(Nord.dpi(this@RingActivity, 30), Nord.dpi(this@RingActivity, 24), Nord.dpi(this@RingActivity, 30), Nord.dpi(this@RingActivity, 70)) })
        root.addView(col, flp())
        setContentView(root)
        val fmt = SimpleDateFormat("HH:mm", Locale.GERMAN)
        val tick = object : Runnable { override fun run() { time.text = fmt.format(Date()); sky.energy = 0.5f + 0.5f * kotlin.math.sin(SystemClock.uptimeMillis() / 600.0).toFloat(); h.postDelayed(this, 50) } }
        tick.run()
        sky.startAnim()
        if (!RingService.running) h.postDelayed({ if (!RingService.running) finish() }, 1500)
    }

    override fun onDestroy() { h.removeCallbacksAndMessages(null); try { unregisterReceiver(done) } catch (_: Exception) {}; super.onDestroy() }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {}
}

/** Zum Ausschalten nach rechts schieben */
@SuppressLint("ViewConstructor")
class SlideToStop(ctx: Context, private val accent: Int, private val onDone: () -> Unit) : View(ctx) {
    private var x = 0f
    private val p = Paint(Paint.ANTI_ALIAS_FLAG)
    override fun onDraw(c: Canvas) {
        val r = height / 2f
        p.color = 0x30FFFFFF; c.drawRoundRect(0f, 0f, width.toFloat(), height.toFloat(), r, r, p)
        p.color = Nord.TEXT_DIM; p.textSize = Nord.dp(context, 16f); p.textAlign = Paint.Align.CENTER; p.typeface = Nord.light
        c.drawText("Zum Ausschalten schieben  →", width / 2f + r / 2, r + Nord.dp(context, 6f), p)
        val cx = r + x
        p.color = accent; c.drawCircle(cx, r, r - Nord.dp(context, 6f), p)
        p.color = 0xFF05060F.toInt(); drawGlyph(c, "x", cx, r, r * 0.4f, p)
    }
    @SuppressLint("ClickableViewAccessibility")
    override fun onTouchEvent(e: MotionEvent): Boolean {
        val max = width - height.toFloat()
        when (e.actionMasked) {
            MotionEvent.ACTION_MOVE -> { x = (e.x - height / 2f).coerceIn(0f, max); invalidate() }
            MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
                if (x > max * 0.85f) onDone() else { x = 0f; invalidate() }
            }
        }
        return true
    }
}

/** Drehrad für Zahlen: hoch/runter wischen */
@SuppressLint("ViewConstructor")
class Wheel(ctx: Context, private val max: Int, var value: Int, private val accent: Int, private val pad2: Boolean = true) : View(ctx) {
    var onChange: ((Int) -> Unit)? = null
    private val p = Paint(Paint.ANTI_ALIAS_FLAG).apply { textAlign = Paint.Align.CENTER }
    private var y0 = 0f; private var acc = 0f
    private fun f(v: Int) = if (pad2) "%02d".format(v) else v.toString()
    override fun onDraw(c: Canvas) {
        val cy = height / 2f
        val step = height / 3.2f
        for (k in -2..2) {
            val v = ((value + k) % (max + 1) + (max + 1)) % (max + 1)
            val off = k * step - acc
            val a = (1f - abs(off) / (step * 2.2f)).coerceIn(0f, 1f)
            p.typeface = if (k == 0) Nord.light else Nord.thin
            p.textSize = Nord.dp(context, if (k == 0) 64f else 40f)
            p.color = Nord.alpha(if (k == 0) Nord.TEXT else Nord.TEXT_DIM, (255 * a).toInt())
            c.drawText(f(v), width / 2f, cy + off + p.textSize / 3, p)
        }
        p.color = Nord.alpha(accent, 0x60); p.strokeWidth = Nord.dp(context, 1.5f)
        c.drawLine(width * 0.15f, cy - step / 2, width * 0.85f, cy - step / 2, p)
        c.drawLine(width * 0.15f, cy + step / 2, width * 0.85f, cy + step / 2, p)
    }
    @SuppressLint("ClickableViewAccessibility")
    override fun onTouchEvent(e: MotionEvent): Boolean {
        parent?.requestDisallowInterceptTouchEvent(true)
        val step = height / 3.2f
        when (e.actionMasked) {
            MotionEvent.ACTION_DOWN -> y0 = e.y
            MotionEvent.ACTION_MOVE -> {
                acc = y0 - e.y
                while (acc > step / 2) { value = (value + 1) % (max + 1); acc -= step; y0 -= step; haptic(); onChange?.invoke(value) }
                while (acc < -step / 2) { value = (value + max) % (max + 1); acc += step; y0 += step; haptic(); onChange?.invoke(value) }
                invalidate()
            }
            MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> { acc = 0f; invalidate() }
        }
        return true
    }
}

/** Ring, der rückwärts läuft (Timer) */
class CountRing(ctx: Context, private val accent: Int, private val accent2: Int) : View(ctx) {
    var frac = 1f
    var label = ""
    var sub = ""
    private val p = Paint(Paint.ANTI_ALIAS_FLAG)
    override fun onDraw(c: Canvas) {
        val s = min(width, height).toFloat(); val sw = Nord.dp(context, 8f)
        val l = (width - s) / 2 + sw; val t = (height - s) / 2 + sw
        p.style = Paint.Style.STROKE; p.strokeWidth = sw; p.strokeCap = Paint.Cap.ROUND
        p.shader = null; p.color = 0x22FFFFFF; c.drawArc(l, t, l + s - 2 * sw, t + s - 2 * sw, 0f, 360f, false, p)
        p.shader = android.graphics.SweepGradient(width / 2f, height / 2f, intArrayOf(accent, accent2, accent), null)
        c.drawArc(l, t, l + s - 2 * sw, t + s - 2 * sw, -90f, 360f * frac, false, p)
        p.shader = null; p.style = Paint.Style.FILL; p.textAlign = Paint.Align.CENTER
        p.color = Nord.TEXT; p.typeface = Nord.thin; p.textSize = s * 0.2f
        c.drawText(label, width / 2f, height / 2f + s * 0.06f, p)
        p.color = Nord.TEXT_FAINT; p.typeface = Nord.regular; p.textSize = s * 0.055f
        c.drawText(sub, width / 2f, height / 2f + s * 0.18f, p)
    }
}

// ======================= Uhr-App =======================

class ClockActivity : NordActivity() {
    override val appTitle = "Uhr"
    private var tab = "wecker"
    private val h = Handler(Looper.getMainLooper())
    private var swStart = 0L; private var swAcc = 0L; private var swRunning = false
    private val laps = ArrayList<Long>()

    override fun build() {
        intent?.let { handleIntent(it) }
        render()
    }

    override fun onNewIntent(i: Intent) { super.onNewIntent(i); handleIntent(i); render() }

    private fun handleIntent(i: Intent) {
        when (i.action) {
            AlarmClock.ACTION_SET_TIMER -> {
                tab = "timer"
                val sec = i.getIntExtra(AlarmClock.EXTRA_LENGTH, 0)
                if (sec > 0) { Alarms.startTimer(this, sec * 1000L) }
            }
            AlarmClock.ACTION_SET_ALARM -> {
                tab = "wecker"
                if (i.hasExtra(AlarmClock.EXTRA_HOUR)) {
                    val l = Alarms.all(this)
                    l += Alarm(Alarms.newId(this), i.getIntExtra(AlarmClock.EXTRA_HOUR, 7), i.getIntExtra(AlarmClock.EXTRA_MINUTES, 0), 0, i.getStringExtra(AlarmClock.EXTRA_MESSAGE) ?: "", true)
                    Alarms.save(this, l)
                }
            }
            AlarmClock.ACTION_SHOW_ALARMS -> tab = "wecker"
            AlarmClock.ACTION_SHOW_TIMERS -> tab = "timer"
        }
    }

    override fun onPause() { super.onPause(); h.removeCallbacksAndMessages(null) }
    override fun onResume() { super.onResume(); render() }

    private fun render() {
        h.removeCallbacksAndMessages(null)
        body.removeAllViews()
        val col = vbox()
        col.addView(tabs(listOf("wecker" to "Wecker", "timer" to "Timer", "stopp" to "Stoppuhr", "welt" to "Weltzeit"), tab) { tab = it; render() },
            lp().apply { setMargins(dpi(16), dpi(4), dpi(16), dpi(12)) })
        val c = FrameLayout(this)
        col.addView(c, lp(MATCH, 0, 1f))
        body.addView(col, flp())
        when (tab) {
            "wecker" -> alarms(c)
            "timer" -> timer(c)
            "stopp" -> stopwatch(c)
            else -> world(c)
        }
    }

    // ---- Wecker ----
    private fun alarms(c: FrameLayout) {
        val list = vbox().apply { setPadding(dpi(16), 0, dpi(16), dpi(120)) }
        val alarms = Alarms.all(this).sortedBy { it.h * 60 + it.m }
        Alarms.nextAlarm(this)?.let { (_, t) ->
            val mins = (t - System.currentTimeMillis()) / 60_000
            list.addView(text("Nächster Wecker in " + (if (mins >= 60) "${mins / 60} Std ${mins % 60} Min" else "$mins Min"), 14f, nt.accent), lp().apply { bottomMargin = dpi(10) })
        }
        if (alarms.isEmpty()) list.addView(empty("Noch kein Wecker.\nUnten auf + tippen.", "glocke"), lp().apply { topMargin = dpi(80) })
        for (a in alarms) {
            val card = card()
            val r = hbox()
            val col = vbox()
            col.addView(text("%02d:%02d".format(a.h, a.m), 46f, if (a.on) Nord.TEXT else Nord.TEXT_FAINT, Nord.thin), lp())
            col.addView(text(a.daysText() + if (a.label.isNotEmpty()) " · ${a.label}" else "", 13f, Nord.TEXT_DIM), lp())
            r.addView(col, lp(0, WRAP, 1f))
            r.addView(toggle(a.on) { on -> val l = Alarms.all(this); l.firstOrNull { it.id == a.id }?.on = on; Alarms.save(this, l); if (on) toastNext(a) ; render() }, lp(dpi(54), dpi(30)))
            card.addView(r, lp())
            card.setOnClickListener { edit(a) }
            list.addView(card, lp().apply { bottomMargin = dpi(10) })
        }
        c.addView(ScrollView(this).apply { addView(list); isVerticalScrollBarEnabled = false }, flp())
        c.addView(fab { edit(null) }, flp(dpi(64), dpi(64), Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL).apply { bottomMargin = insetBottom + dpi(24) })
    }

    private fun toastNext(a: Alarm) {
        val mins = (a.next() - System.currentTimeMillis()) / 60_000
        overlay.toast("Klingelt in " + (if (mins >= 60) "${mins / 60} Std ${mins % 60} Min" else "$mins Min"))
    }

    private fun fab(go: () -> Unit) = GlyphView(this, "plus", 0xFF05060F.toInt()).apply {
        background = Nord.pill(this@ClockActivity, nt.accent); setPadding(dpi(18), dpi(18), dpi(18), dpi(18))
        elevation = dpF(8f); setOnClickListener { haptic(); go() }; pressable()
    }

    fun toggle(on: Boolean, change: (Boolean) -> Unit): View = object : View(this) {
        var v = on
        val p = Paint(Paint.ANTI_ALIAS_FLAG)
        init { setOnClickListener { v = !v; invalidate(); haptic(); change(v) } }
        override fun onDraw(cv: Canvas) {
            val hh = height.toFloat()
            p.color = if (v) nt.accent else 0x30FFFFFF; cv.drawRoundRect(0f, 0f, width.toFloat(), hh, hh / 2, hh / 2, p)
            p.color = if (v) 0xFF05060F.toInt() else 0xFFE8ECFF.toInt(); cv.drawCircle(if (v) width - hh / 2 else hh / 2, hh / 2, hh / 2 - dpF(4f), p)
        }
    }

    private fun edit(a: Alarm?) {
        val now = Calendar.getInstance()
        val al = a?.copy() ?: Alarm(Alarms.newId(this), now.get(Calendar.HOUR_OF_DAY), 0, 0, "", true)
        val box = vbox().apply { background = Nord.darkGlass(this@ClockActivity, 30f); setPadding(dpi(20), dpi(20), dpi(20), dpi(20)) }
        box.addView(text(if (a == null) "Neuer Wecker" else "Wecker ändern", 20f, Nord.TEXT, Nord.light), lp())
        val wheels = hbox().apply { gravity = Gravity.CENTER }
        wheels.addView(Wheel(this, 23, al.h, nt.accent).apply { onChange = { al.h = it } }, lp(dpi(110), dpi(200)))
        wheels.addView(text(":", 50f, Nord.TEXT, Nord.thin), lp(WRAP, WRAP))
        wheels.addView(Wheel(this, 59, al.m, nt.accent).apply { onChange = { al.m = it } }, lp(dpi(110), dpi(200)))
        box.addView(wheels, lp().apply { topMargin = dpi(10) })
        val days = hbox().apply { gravity = Gravity.CENTER }
        val names = listOf("M", "D", "M", "D", "F", "S", "S")
        fun paintDays() {
            for (i in 0 until 7) {
                val v = days.getChildAt(i) as TextView
                val on = (al.days shr i) and 1 == 1
                v.background = if (on) Nord.pill(this, nt.accent) else Nord.glass(this, 100f, 0)
                v.setTextColor(if (on) 0xFF05060F.toInt() else Nord.TEXT)
            }
        }
        for (i in 0 until 7) days.addView(text(names[i], 14f, Nord.TEXT, Nord.medium).apply {
            gravity = Gravity.CENTER
            setOnClickListener { al.days = al.days xor (1 shl i); paintDays(); haptic() }
        }, lp(dpi(38), dpi(38)).apply { marginEnd = dpi(5) })
        paintDays()
        box.addView(days, lp().apply { topMargin = dpi(16) })
        val label = android.widget.EditText(this).apply {
            setText(al.label); hint = "Bezeichnung (z. B. Frühschicht)"; setHintTextColor(Nord.TEXT_FAINT); setTextColor(Nord.TEXT)
            background = Nord.glass(this@ClockActivity, 16f, 0); setPadding(dpi(14), dpi(12), dpi(14), dpi(12)); textSize = 15f
        }
        box.addView(label, lp().apply { topMargin = dpi(16) })
        val row = hbox().apply { gravity = Gravity.END }
        if (a != null) row.addView(glassButton("Löschen") {
            Alarms.save(this, Alarms.all(this).filter { it.id != a.id }); overlay.back(); render()
        }, lp(WRAP, WRAP).apply { marginEnd = dpi(10) })
        row.addView(glassButton("Speichern", nt.accent) {
            al.label = label.text.toString().trim(); al.on = true
            val l = Alarms.all(this).filter { it.id != al.id }.toMutableList(); l += al
            Alarms.save(this, l); overlay.back(); toastNext(al); render()
        }, lp(WRAP, WRAP))
        box.addView(row, lp().apply { topMargin = dpi(18) })
        overlay.page(FrameLayout(this).apply {
            addView(box, flp(MATCH, WRAP, Gravity.CENTER).apply { setMargins(dpi(14), 0, dpi(14), 0) })
        })
    }

    // ---- Timer ----
    private fun timer(c: FrameLayout) {
        val col = vbox().apply { gravity = Gravity.CENTER_HORIZONTAL }
        val end = Alarms.timerEnd(this); val paused = Alarms.timerPaused(this)
        if (end > System.currentTimeMillis() || paused > 0) {
            val ring = CountRing(this, nt.accent, nt.accent2)
            col.addView(ring, lp(dpi(290), dpi(290)).apply { topMargin = dpi(20) })
            val tick = object : Runnable {
                override fun run() {
                    val e = Alarms.timerEnd(this@ClockActivity)
                    val left = if (e > 0) e - System.currentTimeMillis() else Alarms.timerPaused(this@ClockActivity)
                    if (left <= 0 && e > 0) { render(); return }
                    val s = (left + 999) / 1000
                    ring.label = if (s >= 3600) "%d:%02d:%02d".format(s / 3600, s / 60 % 60, s % 60) else "%02d:%02d".format(s / 60, s % 60)
                    ring.frac = left / Alarms.timerTotal(this@ClockActivity).toFloat().coerceAtLeast(1f)
                    ring.sub = if (e > 0) "endet um " + SimpleDateFormat("HH:mm", Locale.GERMAN).format(Date(e)) else "pausiert"
                    ring.invalidate()
                    h.postDelayed(this, 100)
                }
            }
            tick.run()
            val row = hbox().apply { gravity = Gravity.CENTER }
            row.addView(glassButton("Abbrechen") { Alarms.stopTimer(this); render() }, lp(WRAP, WRAP).apply { marginEnd = dpi(12) })
            row.addView(glassButton(if (end > 0) "Pause" else "Weiter", nt.accent) { if (end > 0) Alarms.pauseTimer(this) else Alarms.resumeTimer(this); render() }, lp(WRAP, WRAP))
            col.addView(row, lp().apply { topMargin = dpi(30) })
        } else {
            var hh = 0; var mm = 5; var ss = 0
            val wheels = hbox().apply { gravity = Gravity.CENTER }
            fun lab(s: String) = text(s, 12f, Nord.TEXT_FAINT).apply { gravity = Gravity.CENTER }
            for ((max, init, set, name) in listOf(
                Quad(23, 0, { v: Int -> hh = v }, "Std"), Quad(59, 5, { v: Int -> mm = v }, "Min"), Quad(59, 0, { v: Int -> ss = v }, "Sek"))) {
                val wc = vbox()
                wc.addView(Wheel(this, max, init, nt.accent).apply { onChange = set }, lp(dpi(96), dpi(210)))
                wc.addView(lab(name), lp())
                wheels.addView(wc, lp(WRAP, WRAP))
            }
            col.addView(wheels, lp().apply { topMargin = dpi(30) })
            val presets = hbox().apply { gravity = Gravity.CENTER }
            for (m in listOf(1, 3, 5, 10, 15, 30)) presets.addView(text("$m'", 15f, Nord.TEXT, Nord.medium).apply {
                gravity = Gravity.CENTER; background = Nord.glass(this@ClockActivity, 100f, 0)
                setOnClickListener { haptic(); Alarms.startTimer(this@ClockActivity, m * 60_000L); render() }
            }, lp(dpi(48), dpi(48)).apply { marginEnd = dpi(6) })
            col.addView(presets, lp().apply { topMargin = dpi(24) })
            col.addView(glassButton("Start", nt.accent) {
                val ms = ((hh * 60 + mm) * 60 + ss) * 1000L
                if (ms > 0) { Alarms.startTimer(this, ms); render() }
            }, lp(WRAP, WRAP).apply { topMargin = dpi(30) })
        }
        c.addView(col, flp())
    }

    data class Quad(val a: Int, val b: Int, val c: (Int) -> Unit, val d: String)

    // ---- Stoppuhr ----
    private fun stopwatch(c: FrameLayout) {
        val col = vbox().apply { gravity = Gravity.CENTER_HORIZONTAL }
        val big = text("", 64f, Nord.TEXT, Nord.thin).apply { gravity = Gravity.CENTER; typeface = Nord.thin }
        col.addView(big, lp().apply { topMargin = dpi(50) })
        fun elapsed() = swAcc + if (swRunning) SystemClock.elapsedRealtime() - swStart else 0
        fun fmt(ms: Long) = "%02d:%02d,%02d".format(ms / 60000, ms / 1000 % 60, ms / 10 % 100)
        val tick = object : Runnable { override fun run() { big.text = fmt(elapsed()); if (swRunning) h.postDelayed(this, 30) } }
        tick.run()
        val row = hbox().apply { gravity = Gravity.CENTER }
        row.addView(glassButton(if (swRunning) "Runde" else "Zurücksetzen") {
            if (swRunning) laps.add(0, elapsed()) else { swAcc = 0; laps.clear() }
            render()
        }, lp(WRAP, WRAP).apply { marginEnd = dpi(12) })
        row.addView(glassButton(if (swRunning) "Stopp" else "Start", nt.accent) {
            if (swRunning) { swAcc += SystemClock.elapsedRealtime() - swStart; swRunning = false } else { swStart = SystemClock.elapsedRealtime(); swRunning = true }
            render()
        }, lp(WRAP, WRAP))
        col.addView(row, lp().apply { topMargin = dpi(30) })
        val list = vbox().apply { setPadding(dpi(30), dpi(20), dpi(30), dpi(20)) }
        laps.forEachIndexed { i, t ->
            val r = hbox()
            r.addView(text("Runde ${laps.size - i}", 15f, Nord.TEXT_DIM), lp(0, WRAP, 1f))
            val d = if (i + 1 < laps.size) t - laps[i + 1] else t
            r.addView(text(fmt(d), 15f, Nord.TEXT, Nord.mono), lp(WRAP, WRAP))
            list.addView(r, lp().apply { topMargin = dpi(10) })
        }
        col.addView(ScrollView(this).apply { addView(list) }, lp(MATCH, 0, 1f))
        c.addView(col, flp())
    }

    // ---- Weltzeit ----
    private fun world(c: FrameLayout) {
        val zones = listOf("Europe/Copenhagen" to "Kopenhagen", "Europe/Berlin" to "Berlin", "Europe/London" to "London", "America/New_York" to "New York",
            "Asia/Dubai" to "Dubai", "Asia/Bangkok" to "Bangkok", "Asia/Tokyo" to "Tokio", "Australia/Sydney" to "Sydney", "America/Los_Angeles" to "Los Angeles")
        val list = vbox().apply { setPadding(dpi(16), 0, dpi(16), dpi(40)) }
        val rows = ArrayList<Pair<TextView, TimeZone>>()
        for ((id, name) in zones) {
            val tz = TimeZone.getTimeZone(id)
            val card = card()
            val r = hbox()
            val cc = vbox()
            cc.addView(text(name, 18f, Nord.TEXT), lp())
            val diff = (tz.getOffset(System.currentTimeMillis()) - TimeZone.getDefault().getOffset(System.currentTimeMillis())) / 3_600_000.0
            cc.addView(text(if (diff == 0.0) "wie hier" else (if (diff > 0) "+" else "") + (if (diff % 1 == 0.0) diff.toInt().toString() else diff.toString()) + " Std", 12f, Nord.TEXT_FAINT), lp())
            r.addView(cc, lp(0, WRAP, 1f))
            val t = text("", 34f, Nord.TEXT, Nord.thin)
            r.addView(t, lp(WRAP, WRAP))
            rows += t to tz
            card.addView(r, lp()); list.addView(card, lp().apply { bottomMargin = dpi(10) })
        }
        val tick = object : Runnable {
            override fun run() {
                for ((t, tz) in rows) t.text = SimpleDateFormat("HH:mm", Locale.GERMAN).apply { timeZone = tz }.format(Date())
                h.postDelayed(this, 10_000)
            }
        }
        tick.run()
        c.addView(ScrollView(this).apply { addView(list) }, flp())
    }
}
