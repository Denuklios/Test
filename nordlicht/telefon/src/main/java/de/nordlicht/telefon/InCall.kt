package de.nordlicht.telefon

import android.app.Activity
import android.app.Notification
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Person
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.drawable.Icon
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.os.SystemClock
import android.os.VibrationEffect
import android.os.Vibrator
import android.telecom.Call
import android.telecom.CallAudioState
import android.telecom.DisconnectCause
import android.telecom.InCallService
import android.telecom.VideoProfile
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import de.nordlicht.os.*

/** Alle laufenden Gespräche – geteilt zwischen Dienst und Anrufbildschirm */
object Calls {
    val list = ArrayList<Call>()
    var service: InCallService? = null
    var audio: CallAudioState? = null
    val listeners = mutableSetOf<() -> Unit>()
    private val main = Handler(Looper.getMainLooper())
    /** Startzeitpunkt (aktiv) je Gespräch */
    val since = HashMap<Call, Long>()

    fun changed() = main.post { listeners.toList().forEach { it() } }

    val primary: Call? get() = list.firstOrNull { it.state == Call.STATE_RINGING } ?: list.firstOrNull { it.state == Call.STATE_ACTIVE || it.state == Call.STATE_DIALING || it.state == Call.STATE_CONNECTING } ?: list.firstOrNull()

    fun number(c: Call): String = c.details?.handle?.schemeSpecificPart ?: ""

    fun answer(c: Call) { Ringer.stop(); c.answer(VideoProfile.STATE_AUDIO_ONLY) }
    fun reject(c: Call, msg: String? = null) { Ringer.stop(); if (msg != null) c.reject(true, msg) else c.reject(false, null) }
    fun hangup(c: Call) { Ringer.stop(); if (c.state == Call.STATE_RINGING) c.reject(false, null) else c.disconnect() }
    @Suppress("DEPRECATION")
    fun mute(on: Boolean) = service?.setMuted(on)
    @Suppress("DEPRECATION")
    fun speaker(on: Boolean) = service?.setAudioRoute(if (on) CallAudioState.ROUTE_SPEAKER else CallAudioState.ROUTE_WIRED_OR_EARPIECE)
    val muted get() = audio?.isMuted == true
    val onSpeaker get() = audio?.route == CallAudioState.ROUTE_SPEAKER
}

/** Klingelt selbst – damit zwischendurch der Name angesagt werden kann */
object Ringer {
    private var mp: MediaPlayer? = null
    private var vib: Vibrator? = null
    private val h = Handler(Looper.getMainLooper())
    private var ringing = false

    fun start(ctx: Context, caller: Caller) {
        if (ringing) return
        ringing = true
        val am = ctx.getSystemService(android.media.AudioManager::class.java)
        val nm = ctx.getSystemService(NotificationManager::class.java)
        // „Nicht stören“: nur klingeln, wenn Android den Anrufer durchlässt
        val allowed = nm.currentInterruptionFilter == NotificationManager.INTERRUPTION_FILTER_ALL ||
            (Build.VERSION.SDK_INT >= 33 && try { nm.matchesCallFilter(android.net.Uri.fromParts("tel", caller.number, null)) } catch (_: Exception) { false })
        if (!allowed) return
        if (am.ringerMode != android.media.AudioManager.RINGER_MODE_SILENT) {
            vib = ctx.getSystemService(Vibrator::class.java)
            vib?.vibrate(VibrationEffect.createWaveform(longArrayOf(0, 900, 700), 0),
                AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE).build())
        }
        if (am.ringerMode != android.media.AudioManager.RINGER_MODE_NORMAL) return
        try {
            val uri = RingtoneManager.getActualDefaultRingtoneUri(ctx, RingtoneManager.TYPE_RINGTONE) ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE)
            mp = MediaPlayer().apply {
                setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build())
                setDataSource(ctx, uri); isLooping = true; prepare(); start()
            }
        } catch (_: Exception) {}
        if (Prefs(ctx).announce) {
            val say = if (caller.name != null) "Anruf von ${caller.name}" else if (caller.number.isBlank()) "Anruf mit unterdrückter Nummer" else "Anruf von ${Announcer.spokenNumber(caller.number)}"
            var times = 0
            val loop = object : Runnable {
                override fun run() {
                    if (!ringing || times >= 4) return
                    times++
                    mp?.setVolume(0.12f, 0.12f)
                    Announcer.speak(ctx, say, ring = true) { mp?.setVolume(1f, 1f); h.postDelayed(this, 6500) }
                }
            }
            Announcer.init(ctx)
            h.postDelayed(loop, 1400)
        }
    }

    fun stop() {
        ringing = false
        h.removeCallbacksAndMessages(null)
        Announcer.stop()
        try { mp?.stop(); mp?.release() } catch (_: Exception) {}; mp = null
        vib?.cancel(); vib = null
    }
}

/** Von Android gebunden, sobald Nordlicht Standard-Telefon ist */
class CallService : InCallService() {
    private val cbs = HashMap<Call, Call.Callback>()

    override fun onCreate() { super.onCreate(); Calls.service = this; Channels.create(this); Announcer.init(this) }
    override fun onDestroy() { Calls.service = null; Ringer.stop(); super.onDestroy() }

    override fun onCallAdded(call: Call) {
        Calls.list += call
        val cb = object : Call.Callback() {
            override fun onStateChanged(c: Call, state: Int) { update(c) }
            override fun onDetailsChanged(c: Call, d: Call.Details) { Calls.changed() }
        }
        cbs[call] = cb
        call.registerCallback(cb)
        update(call)
        if (call.state == Call.STATE_RINGING) {
            val caller = Who.lookup(this, Calls.number(call))
            Ringer.start(this, caller)
            notifyIncoming(call, caller)
        } else startActivity(Intent(this, CallActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }

    override fun onCallRemoved(call: Call) {
        cbs.remove(call)?.let { call.unregisterCallback(it) }
        Calls.list -= call; Calls.since -= call
        if (Calls.list.none { it.state == Call.STATE_RINGING }) Ringer.stop()
        val missed = call.details?.disconnectCause?.code == DisconnectCause.MISSED
        if (missed) notifyMissed(Calls.number(call))
        if (Calls.list.isEmpty()) getSystemService(NotificationManager::class.java).cancel(NOTE)
        else Calls.primary?.let { update(it) }
        Calls.changed()
    }

    override fun onCallAudioStateChanged(s: CallAudioState) { Calls.audio = s; Calls.changed() }

    private fun update(c: Call) {
        if (c.state == Call.STATE_ACTIVE && c !in Calls.since) Calls.since[c] = SystemClock.elapsedRealtime()
        if (c.state != Call.STATE_RINGING && Calls.list.none { it.state == Call.STATE_RINGING }) Ringer.stop()
        if (c.state != Call.STATE_RINGING && c.state != Call.STATE_DISCONNECTED) notifyOngoing(c)
        Calls.changed()
    }

    private fun pi(action: String, rc: Int) = PendingIntent.getBroadcast(this, rc, Intent(this, CallActionReceiver::class.java).setAction(action), PendingIntent.FLAG_IMMUTABLE)
    private fun screen() = PendingIntent.getActivity(this, 1, Intent(this, CallActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE)

    private fun person(c: Caller): Person {
        val b = Person.Builder().setName(c.title).setImportant(true)
        (CallerPhotos.bitmaps(this, c, 300).firstOrNull())?.let { b.setIcon(Icon.createWithBitmap(it)) }
        return b.build()
    }

    private fun notifyIncoming(call: Call, c: Caller) {
        val n = Notification.Builder(this, Channels.RING)
            .setSmallIcon(de.nordlicht.os.R.drawable.ic_launcher)
            .setContentTitle(c.title).setContentText("Ruft an …")
            .setCategory(Notification.CATEGORY_CALL).setOngoing(true)
            .setFullScreenIntent(screen(), true).setContentIntent(screen())
        if (Build.VERSION.SDK_INT >= 31) n.setStyle(Notification.CallStyle.forIncomingCall(person(c), pi(CallActionReceiver.REJECT, 2), pi(CallActionReceiver.ANSWER, 3)))
        else n.addAction(Notification.Action.Builder(null, "Ablehnen", pi(CallActionReceiver.REJECT, 2)).build())
            .addAction(Notification.Action.Builder(null, "Annehmen", pi(CallActionReceiver.ANSWER, 3)).build())
        getSystemService(NotificationManager::class.java).notify(NOTE, n.build())
        // bei entsperrtem, eingeschaltetem Bildschirm trotzdem gleich groß zeigen
        try { startActivity(Intent(this, CallActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } catch (_: Exception) {}
    }

    private fun notifyOngoing(call: Call) {
        val c = Who.lookup(this, Calls.number(call))
        val n = Notification.Builder(this, Channels.CALL)
            .setSmallIcon(de.nordlicht.os.R.drawable.ic_launcher)
            .setContentTitle(c.title).setContentText(if (call.state == Call.STATE_ACTIVE) "Gespräch läuft" else "Wird verbunden …")
            .setCategory(Notification.CATEGORY_CALL).setOngoing(true).setContentIntent(screen())
            .setUsesChronometer(call.state == Call.STATE_ACTIVE)
            .setWhen(System.currentTimeMillis() - (Calls.since[call]?.let { SystemClock.elapsedRealtime() - it } ?: 0))
        if (Build.VERSION.SDK_INT >= 31) n.setStyle(Notification.CallStyle.forOngoingCall(person(c), pi(CallActionReceiver.HANGUP, 4)))
        else n.addAction(Notification.Action.Builder(null, "Auflegen", pi(CallActionReceiver.HANGUP, 4)).build())
        getSystemService(NotificationManager::class.java).notify(NOTE, n.build())
    }

    private fun notifyMissed(number: String) {
        val c = Who.lookup(this, number)
        val call = PendingIntent.getActivity(this, 20, Intent(this, PhoneActivity::class.java).setAction(PhoneActivity.CALL_NOW).setData(android.net.Uri.fromParts("tel", number, null)), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        val sms = PendingIntent.getActivity(this, 21, Intent(this, MessagesActivity::class.java).setAction(Intent.ACTION_SENDTO).setData(android.net.Uri.parse("smsto:" + number)), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        val n = Notification.Builder(this, Channels.MISSED)
            .setSmallIcon(de.nordlicht.os.R.drawable.ic_launcher)
            .setContentTitle("Verpasster Anruf").setContentText(c.title)
            .setCategory(Notification.CATEGORY_MISSED_CALL).setAutoCancel(true)
            .setContentIntent(PendingIntent.getActivity(this, 22, Intent(this, PhoneActivity::class.java), PendingIntent.FLAG_IMMUTABLE))
            .addAction(Notification.Action.Builder(null, "Zurückrufen", call).build())
            .addAction(Notification.Action.Builder(null, "Nachricht", sms).build())
            .build()
        try { getSystemService(NotificationManager::class.java).notify(1000 + (number.hashCode() and 0xFFF), n) } catch (_: SecurityException) {}
    }

    companion object { const val NOTE = 42 }
}

class CallActionReceiver : BroadcastReceiver() {
    companion object { const val ANSWER = "annehmen"; const val REJECT = "ablehnen"; const val HANGUP = "auflegen" }
    override fun onReceive(ctx: Context, i: Intent) {
        val c = Calls.primary ?: return
        when (i.action) {
            ANSWER -> { Calls.answer(c); ctx.startActivity(Intent(ctx, CallActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
            REJECT -> Calls.reject(c)
            HANGUP -> Calls.hangup(c)
        }
    }
}

/** Runder Knopf mit Symbol und Beschriftung */
class RoundButton(ctx: Context, var glyph: String, label: String, private val fill: Int?, private val iconColor: Int = Nord.TEXT) : LinearLayout(ctx) {
    val icon = GlyphView(ctx, glyph, iconColor)
    val caption: TextView
    var on = false
        set(v) { field = v; background(); }
    init {
        orientation = VERTICAL; gravity = Gravity.CENTER_HORIZONTAL
        icon.setPadding(dpi(20), dpi(20), dpi(20), dpi(20))
        addView(icon, LayoutParams(dpi(72), dpi(72)))
        caption = ctx.text(label, 12f, Nord.TEXT_DIM, Nord.regular).apply { gravity = Gravity.CENTER }
        addView(caption, LayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT).apply { topMargin = dpi(6) })
        background()
    }
    private fun background() {
        icon.background = when {
            fill != null -> Nord.pill(context, fill)
            on -> Nord.pill(context, 0xEEFFFFFF.toInt())
            else -> Nord.glass(context, 100f, 2, android.graphics.Color.WHITE).apply { setColor(0x33000000) ; setStroke(dpi(1), 0x40FFFFFF) }
        }
        icon.color = if (on && fill == null) 0xFF05060F.toInt() else iconColor; icon.invalidate()
    }
}

/** Zum Annehmen nach rechts, zum Ablehnen nach links wischen */
class AnswerSlider(ctx: Context, private val accent: Int, private val onAnswer: () -> Unit, private val onReject: () -> Unit) : View(ctx) {
    private val p = Paint(Paint.ANTI_ALIAS_FLAG)
    private var x = -1f
    private var down = 0f
    private val t0 = SystemClock.uptimeMillis()
    override fun onDraw(c: Canvas) {
        val h = height.toFloat(); val w = width.toFloat(); val r = h / 2
        if (x < 0) x = w / 2
        p.color = 0x33000000; c.drawRoundRect(0f, 0f, w, h, r, r, p)
        p.style = Paint.Style.STROKE; p.strokeWidth = dp(1f); p.color = 0x40FFFFFF; c.drawRoundRect(0f, 0f, w, h, r, r, p); p.style = Paint.Style.FILL
        // Ziele
        p.color = 0xFFFF4D6A.toInt(); c.drawCircle(r, r, r - dp(6f), p)
        p.color = accent; c.drawCircle(w - r, r, r - dp(6f), p)
        p.color = Nord.TEXT
        c.save(); c.rotate(135f, r, r); drawGlyph(c, "telefon", r, r, r * 0.42f, p); c.restore()
        drawGlyph(c, "telefon", w - r, r, r * 0.42f, p)
        // pulsierende Hinweispfeile
        val ph = ((SystemClock.uptimeMillis() - t0) % 1400) / 1400f
        p.textSize = dp(18f); p.textAlign = Paint.Align.CENTER
        for (k in 1..3) {
            p.color = Nord.alpha(Nord.TEXT, (255 * (0.25f + 0.75f * ((ph + k / 3f) % 1f))).toInt())
            c.drawText("›", w / 2 + k * dp(18f), r + dp(6f), p); c.drawText("‹", w / 2 - k * dp(18f), r + dp(6f), p)
        }
        // Griff
        p.color = Nord.TEXT; c.drawCircle(x, r, r - dp(4f), p)
        p.color = 0xFF05060F.toInt(); drawGlyph(c, "telefon", x, r, r * 0.4f, p)
        postInvalidateOnAnimation()
    }
    @android.annotation.SuppressLint("ClickableViewAccessibility")
    override fun onTouchEvent(e: MotionEvent): Boolean {
        val r = height / 2f
        when (e.action) {
            MotionEvent.ACTION_DOWN -> down = e.x
            MotionEvent.ACTION_MOVE -> { x = (width / 2f + e.x - down).coerceIn(r, width - r); parent.requestDisallowInterceptTouchEvent(true) }
            MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
                when {
                    x > width - r * 1.6f -> { haptic(); onAnswer() }
                    x < r * 1.6f -> { haptic(); onReject() }
                }
                x = width / 2f
            }
        }
        invalidate(); return true
    }
}

/** Anrufbildschirm: Foto groß über das ganze Display, darüber Name und Knöpfe */
class CallActivity : Activity() {
    private lateinit var nt: NordTheme
    private lateinit var root: FrameLayout
    private lateinit var photo: ImageView
    private lateinit var aurora: AuroraView
    private lateinit var name: TextView
    private lateinit var sub: TextView
    private lateinit var controls: FrameLayout
    private val h = Handler(Looper.getMainLooper())
    private var shownFor: Call? = null
    private var photos: List<Bitmap> = emptyList()
    private var photoIdx = 0
    private var mode = ""
    private var prox: PowerManager.WakeLock? = null
    private val listener: () -> Unit = { render() }
    private var keypadDigits = ""

    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        setShowWhenLocked(true); setTurnScreenOn(true)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        window.setDecorFitsSystemWindows(false)
        Prefs(this).syncFromLauncher()
        nt = NordTheme.current(this)
        root = FrameLayout(this).apply { setBackgroundColor(0xFF05060F.toInt()) }
        aurora = AuroraView(this).apply { theme = nt; animate = Prefs(this@CallActivity).animations }
        root.addView(aurora, flp())
        photo = ImageView(this).apply { scaleType = ImageView.ScaleType.CENTER_CROP; alpha = 0f }
        root.addView(photo, flp())
        // Verläufe oben und unten, damit Schrift und Knöpfe auf jedem Foto lesbar sind
        root.addView(View(this).apply { background = android.graphics.drawable.GradientDrawable(android.graphics.drawable.GradientDrawable.Orientation.TOP_BOTTOM, intArrayOf(0xB3000000.toInt(), 0)) }, flp(MATCH, Nord.dpi(this, 300), Gravity.TOP))
        root.addView(View(this).apply { background = android.graphics.drawable.GradientDrawable(android.graphics.drawable.GradientDrawable.Orientation.BOTTOM_TOP, intArrayOf(0xE6000000.toInt(), 0x99000000.toInt(), 0)) }, flp(MATCH, Nord.dpi(this, 460), Gravity.BOTTOM))
        val top = vbox().apply { gravity = Gravity.CENTER_HORIZONTAL }
        sub = text("", 15f, Nord.TEXT_DIM, Nord.light).apply { gravity = Gravity.CENTER }
        name = text("", 38f, Nord.TEXT, Nord.thin).apply { gravity = Gravity.CENTER; setShadowLayer(12f, 0f, 2f, 0x99000000.toInt()); maxLines = 2 }
        top.addView(sub, lp()); top.addView(name, lp().apply { topMargin = Nord.dpi(this@CallActivity, 6) })
        root.addView(top, flp(MATCH, WRAP, Gravity.TOP).apply { topMargin = Nord.dpi(this@CallActivity, 90); leftMargin = Nord.dpi(this@CallActivity, 20); rightMargin = Nord.dpi(this@CallActivity, 20) })
        controls = FrameLayout(this)
        root.addView(controls, flp(MATCH, WRAP, Gravity.BOTTOM))
        root.setOnApplyWindowInsetsListener { _, ins ->
            val bars = ins.getInsets(android.view.WindowInsets.Type.systemBars())
            (controls.layoutParams as FrameLayout.LayoutParams).bottomMargin = bars.bottom + Nord.dpi(this, 28); controls.requestLayout()
            android.view.WindowInsets.CONSUMED
        }
        setContentView(root)
        window.insetsController?.hide(android.view.WindowInsets.Type.statusBars())
        prox = getSystemService(PowerManager::class.java).let { pm ->
            if (pm.isWakeLockLevelSupported(PowerManager.PROXIMITY_SCREEN_OFF_WAKE_LOCK)) pm.newWakeLock(PowerManager.PROXIMITY_SCREEN_OFF_WAKE_LOCK, "nordlicht:naehe") else null
        }
    }

    override fun onResume() {
        super.onResume(); Calls.listeners += listener; render(); aurora.startAnim()
        h.post(tick)
    }
    override fun onPause() { Calls.listeners -= listener; h.removeCallbacksAndMessages(null); aurora.stopAnim(); super.onPause() }
    override fun onDestroy() { try { if (prox?.isHeld == true) prox?.release() } catch (_: Exception) {}; super.onDestroy() }
    @Deprecated("Deprecated in Java") override fun onBackPressed() { moveTaskToBack(true) }

    private val tick = object : Runnable {
        override fun run() {
            val c = Calls.primary
            if (c != null && c.state == Call.STATE_ACTIVE) Calls.since[c]?.let { s ->
                val sec = (SystemClock.elapsedRealtime() - s) / 1000
                sub.text = (if (c.details.hasProperty(Call.Details.PROPERTY_CONFERENCE)) "Konferenz · " else "") + "%d:%02d".format(sec / 60, sec % 60) + if (Calls.list.size > 1) " · ${Calls.list.size - 1} wartet" else ""
            }
            // Fotos wechseln sich ab
            if (photos.size > 1 && SystemClock.uptimeMillis() / 4500 % photos.size != photoIdx.toLong()) {
                photoIdx = (SystemClock.uptimeMillis() / 4500 % photos.size).toInt()
                photo.animate().alpha(0f).setDuration(350).withEndAction { photo.setImageBitmap(photos[photoIdx]); photo.animate().alpha(1f).setDuration(450).start() }.start()
            }
            h.postDelayed(this, 500)
        }
    }

    /** Vorschau ohne echten Anruf („So sieht der Anruf aus“) */
    private val preview get() = intent?.getStringExtra("vorschau")

    private fun renderPreview(number: String) {
        if (mode == "vorschau") return
        mode = "vorschau"
        val caller = Who.lookup(this, number)
        name.text = caller.title; sub.text = if (caller.name != null) Who.pretty(caller.number) else "Ruft an"
        Thread {
            val p = CallerPhotos.bitmaps(this, caller)
            h.post { photos = p; photoIdx = 0; if (p.isNotEmpty()) { photo.setImageBitmap(p[0]); photo.alpha = 1f; aurora.visibility = View.GONE } }
        }.start()
        ringingControls({ finish() }, { finish() }, null)
        if (intent?.getBooleanExtra("ansage", false) == true) Announcer.speak(this, if (caller.name != null) "Anruf von ${caller.name}" else "Anruf von ${Announcer.spokenNumber(number)}", ring = true)
    }

    private fun render() {
        preview?.let { renderPreview(it); return }
        val c = Calls.primary
        if (c == null) { name.text = "Beendet"; sub.text = ""; h.postDelayed({ finishAndRemoveTask() }, 900); controls.removeAllViews(); proximity(false); return }
        val caller = Who.lookup(this, Calls.number(c))
        if (c != shownFor) {
            shownFor = c; photos = emptyList(); photo.alpha = 0f
            name.text = caller.title
            if (Prefs(this).bigPhoto) Thread {
                val p = CallerPhotos.bitmaps(this, caller)
                h.post { photos = p; photoIdx = 0; if (p.isNotEmpty()) { photo.setImageBitmap(p[0]); photo.animate().alpha(1f).setDuration(500).start(); aurora.visibility = View.GONE } else aurora.visibility = View.VISIBLE }
            }.start()
        }
        val m = when (c.state) { Call.STATE_RINGING -> "klingelt"; Call.STATE_DISCONNECTED, Call.STATE_DISCONNECTING -> "ende"; else -> "gespraech" }
        sub.text = when (c.state) {
            Call.STATE_RINGING -> if (caller.name != null) Who.pretty(caller.number) else "Ruft an"
            Call.STATE_DIALING, Call.STATE_CONNECTING -> "Wird angerufen …"
            Call.STATE_HOLDING -> "Gehalten"
            Call.STATE_DISCONNECTED -> c.details?.disconnectCause?.label?.toString()?.ifEmpty { null } ?: "Beendet"
            else -> sub.text
        }
        proximity(m == "gespraech" && !Calls.onSpeaker)
        if (mode == "tastatur" && m == "gespraech") return
        if (m == mode && m != "gespraech") return
        mode = m
        controls.removeAllViews()
        when (m) {
            "klingelt" -> ringingControls({ Calls.answer(c) }, { Calls.reject(c) }, c)
            "gespraech" -> callControls(c)
        }
    }

    private fun proximity(on: Boolean) {
        val w = prox ?: return
        try { if (on && !w.isHeld) w.acquire(3 * 3600_000L) else if (!on && w.isHeld) w.release() } catch (_: Exception) {}
    }

    private fun ringingControls(answer: () -> Unit, reject: () -> Unit, c: Call?) {
        val col = vbox().apply { gravity = Gravity.CENTER_HORIZONTAL; setPadding(Nord.dpi(this@CallActivity, 24), 0, Nord.dpi(this@CallActivity, 24), 0) }
        val quick = hbox().apply { gravity = Gravity.CENTER }
        quick.addView(glassButton("Nachricht") {
            if (c != null) overlayReplies(c)
        }, lp(WRAP, WRAP).apply { marginEnd = Nord.dpi(this@CallActivity, 10) })
        quick.addView(glassButton("Lautlos") { Ringer.stop() }, lp(WRAP, WRAP))
        col.addView(quick, lp().apply { bottomMargin = Nord.dpi(this@CallActivity, 26) })
        val buttons = hbox()
        buttons.addView(RoundButton(this, "telefon", "Ablehnen", 0xFFFF4D6A.toInt()).apply { icon.rotation = 135f; setOnClickListener { reject() } }, lp(0, WRAP, 1f))
        buttons.addView(RoundButton(this, "telefon", "Annehmen", nt.accent, 0xFF05060F.toInt()).apply { setOnClickListener { answer() } }, lp(0, WRAP, 1f))
        col.addView(buttons, lp().apply { bottomMargin = Nord.dpi(this@CallActivity, 30) })
        controls.addView(col)
    }

    private fun overlayReplies(c: Call) {
        val msgs = listOf("Kann gerade nicht – ich rufe zurück.", "Bin bei der Arbeit, melde mich später.", "Bin unterwegs, rufe gleich zurück.", "Schreib mir bitte kurz.")
        val col = vbox().apply { setPadding(Nord.dpi(this@CallActivity, 20), 0, Nord.dpi(this@CallActivity, 20), 0) }
        col.addView(text("Ablehnen mit Nachricht", 16f, Nord.TEXT, Nord.medium), lp().apply { bottomMargin = Nord.dpi(this@CallActivity, 10) })
        for (m in msgs) col.addView(text(m, 16f, Nord.TEXT, Nord.light).apply {
            background = Nord.darkGlass(this@CallActivity, 18f); setPadding(Nord.dpi(this@CallActivity, 18), Nord.dpi(this@CallActivity, 14), Nord.dpi(this@CallActivity, 18), Nord.dpi(this@CallActivity, 14))
            setOnClickListener { Calls.reject(c, m) }
        }, lp().apply { bottomMargin = Nord.dpi(this@CallActivity, 8) })
        col.addView(glassButton("Zurück") { mode = ""; render() }, lp(WRAP, WRAP))
        controls.removeAllViews(); controls.addView(col)
    }

    private fun callControls(c: Call) {
        val col = vbox().apply { gravity = Gravity.CENTER_HORIZONTAL; setPadding(Nord.dpi(this@CallActivity, 20), 0, Nord.dpi(this@CallActivity, 20), 0) }
        val r1 = hbox(); val r2 = hbox()
        val mute = RoundButton(this, "stumm", "Stumm", null).apply { on = Calls.muted; setOnClickListener { Calls.mute(!Calls.muted) } }
        val keys = RoundButton(this, "rechner", "Tastatur", null).apply { setOnClickListener { keypad(c) } }
        val spk = RoundButton(this, "ton", "Lautsprecher", null).apply { on = Calls.onSpeaker; setOnClickListener { Calls.speaker(!Calls.onSpeaker) } }
        val hold = RoundButton(this, "pause", if (c.state == Call.STATE_HOLDING) "Fortsetzen" else "Halten", null).apply {
            on = c.state == Call.STATE_HOLDING
            setOnClickListener { if (c.state == Call.STATE_HOLDING) c.unhold() else c.hold() }
        }
        val other = Calls.list.firstOrNull { it != c && it.state != Call.STATE_DISCONNECTED }
        val add = if (other != null) RoundButton(this, "drehen", "Wechseln", null).apply { setOnClickListener { other.unhold() } }
            else RoundButton(this, "plus", "Hinzufügen", null).apply { setOnClickListener { startActivity(Intent(this@CallActivity, PhoneActivity::class.java).setAction(PhoneActivity.KEYPAD)) } }
        val merge = RoundButton(this, "person", if (other != null) "Verbinden" else "Kontakte", null).apply {
            setOnClickListener { if (other != null) c.conference(other) else startActivity(Intent(this@CallActivity, PhoneActivity::class.java).setAction(PhoneActivity.FAVORITES)) }
        }
        listOf(mute, keys, spk).forEach { r1.addView(it, lp(0, WRAP, 1f)) }
        listOf(hold, add, merge).forEach { r2.addView(it, lp(0, WRAP, 1f)) }
        col.addView(r1, lp().apply { bottomMargin = Nord.dpi(this@CallActivity, 18) })
        col.addView(r2, lp().apply { bottomMargin = Nord.dpi(this@CallActivity, 30) })
        col.addView(RoundButton(this, "telefon", "Auflegen", 0xFFFF4D6A.toInt()).apply { icon.rotation = 135f; setOnClickListener { haptic(); Calls.hangup(c) } }, lp(WRAP, WRAP))
        controls.removeAllViews(); controls.addView(col)
    }

    private fun keypad(c: Call) {
        val col = vbox().apply { gravity = Gravity.CENTER_HORIZONTAL; setPadding(Nord.dpi(this@CallActivity, 30), 0, Nord.dpi(this@CallActivity, 30), 0) }
        val shown = text(keypadDigits, 30f, Nord.TEXT, Nord.light).apply { gravity = Gravity.CENTER }
        col.addView(shown, lp().apply { bottomMargin = Nord.dpi(this@CallActivity, 10) })
        for (row in listOf("123", "456", "789", "*0#")) {
            val r = hbox()
            for (k in row) r.addView(text(k.toString(), 30f, Nord.TEXT, Nord.light).apply {
                gravity = Gravity.CENTER; background = Nord.glass(this@CallActivity, 100f, 1)
                setOnTouchListener { v, e ->
                    if (e.action == MotionEvent.ACTION_DOWN) { v.haptic(); c.playDtmfTone(k); keypadDigits += k; shown.text = keypadDigits }
                    if (e.action == MotionEvent.ACTION_UP || e.action == MotionEvent.ACTION_CANCEL) c.stopDtmfTone()
                    false
                }
                setOnClickListener {}
            }, lp(0, Nord.dpi(this, 64), 1f).apply { setMargins(Nord.dpi(this@CallActivity, 8), Nord.dpi(this@CallActivity, 5), Nord.dpi(this@CallActivity, 8), Nord.dpi(this@CallActivity, 5)) })
            col.addView(r, lp())
        }
        col.addView(hbox().apply {
            gravity = Gravity.CENTER
            addView(glassButton("Schließen") { mode = ""; render() }, lp(WRAP, WRAP).apply { marginEnd = Nord.dpi(this@CallActivity, 16) })
            addView(RoundButton(this@CallActivity, "telefon", "", 0xFFFF4D6A.toInt()).apply { icon.rotation = 135f; caption.visibility = View.GONE; setOnClickListener { Calls.hangup(c) } }, lp(WRAP, WRAP))
        }, lp().apply { topMargin = Nord.dpi(this@CallActivity, 16) })
        controls.removeAllViews(); controls.addView(col)
        mode = "tastatur"
    }
}
