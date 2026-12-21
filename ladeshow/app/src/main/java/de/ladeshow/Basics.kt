package de.ladeshow

import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.BatteryManager
import android.view.Gravity
import android.view.ViewGroup
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView

/** Einstellungen */
class Prefs(ctx: Context) {
    val sp = ctx.getSharedPreferences("ladeshow", Context.MODE_PRIVATE)
    var enabled: Boolean get() = sp.getBoolean("enabled", true); set(v) = sp.edit().putBoolean("enabled", v).apply()
    var onUnplug: Boolean get() = sp.getBoolean("onUnplug", true); set(v) = sp.edit().putBoolean("onUnplug", v).apply()
    var vibrate: Boolean get() = sp.getBoolean("vibrate", true); set(v) = sp.edit().putBoolean("vibrate", v).apply()
    var seconds: Int get() = sp.getInt("seconds", 7); set(v) = sp.edit().putInt("seconds", v).apply()
    var sound: Boolean get() = sp.getBoolean("sound", true); set(v) = sp.edit().putBoolean("sound", v).apply()
    /** 0 = aus, sonst Prozent, bei dem die Voll-Animation kommt */
    var fullAt: Int get() = sp.getInt("fullAt", 100); set(v) = sp.edit().putInt("fullAt", v).apply()
    var remind: Boolean get() = sp.getBoolean("remind", true); set(v) = sp.edit().putBoolean("remind", v).apply()
    var lowWarn: Boolean get() = sp.getBoolean("lowWarn", true); set(v) = sp.edit().putBoolean("lowWarn", v).apply()
    var night: Boolean get() = sp.getBoolean("night", true); set(v) = sp.edit().putBoolean("night", v).apply()
    var theme: Int get() = sp.getInt("theme", 0); set(v) = sp.edit().putInt("theme", v).apply()
    var notch: Boolean get() = sp.getBoolean("notch", true); set(v) = sp.edit().putBoolean("notch", v).apply()
    var notchIdle: Boolean get() = sp.getBoolean("notchIdle", true); set(v) = sp.edit().putBoolean("notchIdle", v).apply()
    var notchMessages: Boolean get() = sp.getBoolean("notchMessages", true); set(v) = sp.edit().putBoolean("notchMessages", v).apply()
    /** 0 = aus, 1 = dezent, 2 = stark */
    var glowLevel: Int get() = sp.getInt("glowLevel", if (sp.getBoolean("notchGlow", true)) 2 else 0); set(v) = sp.edit().putInt("glowLevel", v).apply()
    var glowSpeed: Int get() = sp.getInt("glowSpeed", 1); set(v) = sp.edit().putInt("glowSpeed", v).apply()
    var notchColor: Int get() = sp.getInt("notchColor", 0); set(v) = sp.edit().putInt("notchColor", v).apply()
    /** Inhalt links/rechts: siehe NotchView.SIDES */
    var notchLeft: Int get() = sp.getInt("notchLeft", 2); set(v) = sp.edit().putInt("notchLeft", v).apply()
    var notchRight: Int get() = sp.getInt("notchRight", 1); set(v) = sp.edit().putInt("notchRight", v).apply()
    var notchMusic: Boolean get() = sp.getBoolean("notchMusic", true); set(v) = sp.edit().putBoolean("notchMusic", v).apply()
    var notchCharge: Boolean get() = sp.getBoolean("notchCharge", true); set(v) = sp.edit().putBoolean("notchCharge", v).apply()
    var notchTapInfo: Boolean get() = sp.getBoolean("notchTapInfo", true); set(v) = sp.edit().putBoolean("notchTapInfo", v).apply()
    var notchSecs: Int get() = sp.getInt("notchSecs", 5); set(v) = sp.edit().putInt("notchSecs", v).apply()
    var notchCorner: Int get() = sp.getInt("notchCorner", 100); set(v) = sp.edit().putInt("notchCorner", v).apply()
    var notchDisc: Boolean get() = sp.getBoolean("notchDisc", true); set(v) = sp.edit().putBoolean("notchDisc", v).apply()
    var notchBars: Boolean get() = sp.getBoolean("notchBars", true); set(v) = sp.edit().putBoolean("notchBars", v).apply()
    var seenApps: Set<String> get() = sp.getStringSet("seenApps", emptySet())!!.toSet(); set(v) = sp.edit().putStringSet("seenApps", v).apply()
    var blockedApps: Set<String> get() = sp.getStringSet("blockedApps", emptySet())!!.toSet(); set(v) = sp.edit().putStringSet("blockedApps", v).apply()
    var hideIcons: Boolean get() = sp.getBoolean("hideIcons", false); set(v) = sp.edit().putBoolean("hideIcons", v).apply()
    var tab: Int get() = sp.getInt("tab", 0); set(v) = sp.edit().putInt("tab", v).apply()
    var notchText: Boolean get() = sp.getBoolean("notchText", true); set(v) = sp.edit().putBoolean("notchText", v).apply()
    /** Größe in dp, 0 = automatisch. Lage: Abweichung in dp von der automatischen */
    var notchW: Int get() = sp.getInt("notchW", 0); set(v) = sp.edit().putInt("notchW", v).apply()
    var notchH: Int get() = sp.getInt("notchH", 0); set(v) = sp.edit().putInt("notchH", v).apply()
    var notchX: Int get() = sp.getInt("notchX", 0); set(v) = sp.edit().putInt("notchX", v).apply()
    var notchY: Int get() = sp.getInt("notchY", 0); set(v) = sp.edit().putInt("notchY", v).apply()
    var style: Int get() = sp.getInt("style", 0); set(v) = sp.edit().putInt("style", v).apply()
}

/** Die Animations-Stile */
object Styles {
    val names = listOf("Energie-Kugel", "Blitz", "Neon-Ring", "Feuerwerk", "Galaxie", "Herz", "Pflanze", "Zufall",
        "Aquarium", "Rakete", "Matrix", "Retro-Sonne", "Warp-Tunnel", "Tannenbaum",
        "Polarlicht", "Lagerfeuer", "Planeten", "Lavalampe")
    val icons = listOf("🔮", "⚡", "💫", "🎆", "🌌", "💓", "🌱", "🎲", "🐠", "🚀", "💻", "🌅", "🌀", "🎄", "🌠", "🔥", "🪐", "🫧")
    val descr = listOf(
        "Blasen fliegen herein, die Kugel füllt sich mit blubbernder Flüssigkeit",
        "Ein Blitz schlägt ein – mit Funken, Druckwelle und knisternden Entladungen",
        "Ein leuchtender Ring füllt sich, Kometen kreisen, Wellen pulsieren",
        "Raketen steigen auf und explodieren in deinen Farben",
        "Ein Sternenstrudel dreht sich ein, der Kern wächst mit dem Akku",
        "Ein Herz schlägt mit EKG-Linie und füllt sich mit Energie",
        "Eine Pflanze wächst mit dem Akkustand – ab 80 % blüht sie",
        "Jedes Mal ein anderer Stil",
        "Der Bildschirm läuft voll Wasser, Fische schwimmen mit",
        "Eine Rakete startet, rechts füllt sich der Tank",
        "Zeichenregen wie im Film, dazu ein Blockbalken",
        "Neon-Gitter und eine Sonne, die beim Laden aufgeht",
        "Mit Lichtgeschwindigkeit durch den Tunnel",
        "Die Lichter gehen mit dem Akkustand an – ab 80 % leuchtet der Stern",
        "Nordlichter tanzen über Bergen und See",
        "Das Feuer brennt umso höher, je voller der Akku ist",
        "Planeten kreisen, die Sonne wächst mit dem Akku",
        "Heiße Blasen steigen und sinken in deinen Farben"
    )
    val themes = listOf("Automatisch", "Lila-Pink", "Ozean", "Gold", "Feuer", "Regenbogen")

    /** Nachts (22–7 Uhr)? */
    fun isNight(): Boolean { val h = java.util.Calendar.getInstance().get(java.util.Calendar.HOUR_OF_DAY); return h >= 22 || h < 7 }
}

/** Akkustand und Ladeart */
object Battery {
    data class State(val level: Int, val plug: String, val remainingMs: Long)

    fun read(ctx: Context): State {
        val bm = ctx.getSystemService(BatteryManager::class.java)
        val sticky = ctx.registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
        var level = bm?.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY) ?: -1
        if (level !in 0..100 && sticky != null) {
            val l = sticky.getIntExtra(BatteryManager.EXTRA_LEVEL, -1); val s = sticky.getIntExtra(BatteryManager.EXTRA_SCALE, 100)
            if (l >= 0 && s > 0) level = l * 100 / s
        }
        val plug = when (sticky?.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0) ?: 0) {
            BatteryManager.BATTERY_PLUGGED_AC -> "Netzteil"
            BatteryManager.BATTERY_PLUGGED_USB -> "USB"
            BatteryManager.BATTERY_PLUGGED_WIRELESS -> "kabellos"
            else -> ""
        }
        val rem = if (android.os.Build.VERSION.SDK_INT >= 28) bm?.computeChargeTimeRemaining() ?: -1 else -1
        return State(level.coerceIn(0, 100), plug, rem)
    }

    /** Aktuelle Ladeleistung in Watt, oder null, wenn das Handy keine brauchbaren Werte liefert */
    fun watts(ctx: Context): Float? {
        val bm = ctx.getSystemService(BatteryManager::class.java) ?: return null
        val cur = bm.getIntProperty(BatteryManager.BATTERY_PROPERTY_CURRENT_NOW)
        if (cur == Int.MIN_VALUE || cur == 0) return null
        val i = kotlin.math.abs(cur.toDouble())
        val amps = if (i > 20_000) i / 1_000_000.0 else i / 1000.0   // meist µA, manche Geräte mA
        val mv = ctx.registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))?.getIntExtra(BatteryManager.EXTRA_VOLTAGE, 0) ?: 0
        val volts = when { mv > 1000 -> mv / 1000.0; mv > 0 -> mv.toDouble(); else -> 3.9 }
        val w = (amps * volts).toFloat()
        return if (w in 0.2f..200f) w else null
    }

    fun wattText(w: Float?): String {
        w ?: return ""
        val label = when { w >= 15f -> "Schnellladen"; w >= 7f -> "normal"; else -> "langsam" }
        return "⚡ " + (if (w < 10) String.format(java.util.Locale.GERMANY, "%.1f", w) else w.toInt().toString()) + " W · $label"
    }

    fun duration(ms: Long): String {
        val min = ((ms + 59_999) / 60_000).toInt()
        val h = min / 60; val m = min % 60
        return when { h == 0 -> "$m Min"; m == 0 -> "$h Std"; else -> "$h Std $m Min" }
    }
}

/** Kurze Töne (in res/raw) und Vibration */
object Sounds {
    // Starke Referenz, sonst räumt Android den Player mitten im Ton weg
    private val playing = HashSet<android.media.MediaPlayer>()

    /** Spielt den Ton; gibt false zurück, wenn das Handy lautlos/auf Vibration steht */
    fun play(ctx: Context, res: Int): Boolean {
        val am = ctx.getSystemService(android.media.AudioManager::class.java)
        if (am.ringerMode != android.media.AudioManager.RINGER_MODE_NORMAL) return false
        try {
            val mp = android.media.MediaPlayer()
            mp.setAudioAttributes(android.media.AudioAttributes.Builder()
                .setUsage(android.media.AudioAttributes.USAGE_NOTIFICATION_EVENT)
                .setContentType(android.media.AudioAttributes.CONTENT_TYPE_SONIFICATION).build())
            ctx.resources.openRawResourceFd(res).use { mp.setDataSource(it.fileDescriptor, it.startOffset, it.length) }
            mp.setOnCompletionListener { playing.remove(it); it.release() }
            mp.setOnErrorListener { p, _, _ -> playing.remove(p); p.release(); true }
            mp.prepare(); playing += mp; mp.start()
        } catch (_: Exception) {}
        return true
    }

    /** Deutliches kurzes „Brrr-brr“ – im Vordergrund und als Benachrichtigung markiert, damit Android es nicht schluckt */
    fun vibrate(ctx: Context, strong: Boolean = true) {
        try {
            val v = if (android.os.Build.VERSION.SDK_INT >= 31)
                ctx.getSystemService(android.os.VibratorManager::class.java).defaultVibrator
            else @Suppress("DEPRECATION") ctx.getSystemService(android.os.Vibrator::class.java)
            if (v == null || !v.hasVibrator()) return
            val timings = if (strong) longArrayOf(0, 70, 60, 140) else longArrayOf(0, 60)
            val amps = if (strong) intArrayOf(0, 180, 0, 255) else intArrayOf(0, 200)
            val effect = if (v.hasAmplitudeControl()) android.os.VibrationEffect.createWaveform(timings, amps, -1)
                else android.os.VibrationEffect.createWaveform(timings, -1)
            if (android.os.Build.VERSION.SDK_INT >= 33)
                v.vibrate(effect, android.os.VibrationAttributes.createForUsage(android.os.VibrationAttributes.USAGE_NOTIFICATION))
            else @Suppress("DEPRECATION") v.vibrate(effect, android.media.AudioAttributes.Builder()
                .setUsage(android.media.AudioAttributes.USAGE_NOTIFICATION_EVENT).build())
        } catch (_: Exception) {}
    }
}

/**
 * Blendet die System-Symbole (Netz, WLAN, Akku, Wecker …) oben aus, die Uhr bleibt.
 * Android erlaubt das nur mit einer Berechtigung, die man einmal per Computer freischaltet.
 */
object StatusIcons {
    const val COMMAND = "adb shell pm grant de.ladeshow android.permission.WRITE_SECURE_SETTINGS"
    private const val LIST = "wifi,mobile,airplane,battery,alarm_clock,bluetooth,zen,volume,mute,vpn,nfc,nfc_on,location,hotspot," +
        "headset,rotate,managed_profile,cast,data_saver,ethernet,speakerphone,sync_active,sync_failing,tty,ims,powersave,knox_container,secure_folder"

    fun granted(ctx: Context) = ctx.checkSelfPermission(android.Manifest.permission.WRITE_SECURE_SETTINGS) ==
        android.content.pm.PackageManager.PERMISSION_GRANTED

    fun apply(ctx: Context) {
        if (!granted(ctx)) return
        val p = Prefs(ctx)
        val hide = p.hideIcons && p.notch
        // nichts anfassen, solange LadeShow nie etwas ausgeblendet hat
        if (!hide && !p.sp.getBoolean("iconsHidden", false)) return
        try {
            android.provider.Settings.Secure.putString(ctx.contentResolver, "icon_blacklist", if (hide) LIST else "")
            p.sp.edit().putBoolean("iconsHidden", hide).apply()
        } catch (_: Exception) {}
    }
}

object Notif {
    const val CH_SERVICE = "service"
    const val CH_SHOW = "show"
    const val CH_INFO = "info"
    const val ID_SERVICE = 1
    const val ID_SHOW = 2
    const val ID_UPDATE = 7

    fun ensureChannels(ctx: Context) {
        val nm = ctx.getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(NotificationChannel(CH_SERVICE, "Hintergrund (kann ausgeblendet werden)", NotificationManager.IMPORTANCE_MIN).apply {
            description = "Damit LadeShow das Anschließen des Kabels bemerkt"; setShowBadge(false)
        })
        nm.createNotificationChannel(NotificationChannel(CH_SHOW, "Animation", NotificationManager.IMPORTANCE_HIGH).apply {
            description = "Startet die Animation, wenn das Handy gesperrt ist"; setSound(null, null); enableVibration(false); setShowBadge(false)
        })
        nm.createNotificationChannel(NotificationChannel(CH_INFO, "Updates und Hinweise", NotificationManager.IMPORTANCE_DEFAULT))
    }

    fun info(ctx: Context, id: Int, title: String, text: String) {
        ensureChannels(ctx)
        val open = android.app.PendingIntent.getActivity(ctx, id, Intent(ctx, MainActivity::class.java),
            android.app.PendingIntent.FLAG_IMMUTABLE)
        val n = android.app.Notification.Builder(ctx, CH_INFO).setSmallIcon(R.drawable.ic_bolt)
            .setContentTitle(title).setContentText(text).setStyle(android.app.Notification.BigTextStyle().bigText(text))
            .setContentIntent(open).setAutoCancel(true).build()
        try { ctx.getSystemService(NotificationManager::class.java).notify(id, n) } catch (_: SecurityException) {}
    }
}

/** Kleine Helfer, damit die Oberfläche ohne XML-Layouts auskommt. */
object Ui {
    const val BG = 0xFF070B12.toInt()
    const val CARD = 0xFF111A27.toInt()
    const val CARD2 = 0xFF1B2738.toInt()
    const val ACCENT = 0xFF2EF59A.toInt()
    const val ACCENT2 = 0xFF22C8EE.toInt()
    const val TEXT = 0xFFF2F6FA.toInt()
    const val MUTED = 0xFF8D9AB0.toInt()
    const val WARN = 0xFFFF7A6B.toInt()

    fun Context.dp(v: Int) = (v * resources.displayMetrics.density).toInt()

    fun rounded(color: Int, radius: Float, stroke: Int = 0, strokeColor: Int = 0) = GradientDrawable().apply {
        setColor(color); cornerRadius = radius
        if (stroke > 0) setStroke(stroke, strokeColor)
    }

    fun Context.vbox(pad: Int = 0) = LinearLayout(this).apply {
        orientation = LinearLayout.VERTICAL; setPadding(dp(pad), dp(pad), dp(pad), dp(pad))
    }

    fun Context.hbox() = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL }

    fun Context.card(color: Int = CARD, stroke: Int = 0) = vbox(16).apply {
        background = rounded(color, dp(18).toFloat(), if (stroke != 0) dp(2) else 0, stroke)
        layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT)
            .apply { bottomMargin = dp(12) }
    }

    fun Context.text(s: CharSequence, size: Float = 15f, color: Int = TEXT, bold: Boolean = false) = TextView(this).apply {
        text = s; textSize = size; setTextColor(color)
        if (bold) typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
    }

    fun Context.button(label: String, primary: Boolean = false, onClick: () -> Unit) = Button(this).apply {
        text = label; isAllCaps = false; textSize = 15f
        setTextColor(if (primary) BG else TEXT)
        background = rounded(if (primary) ACCENT else CARD2, dp(14).toFloat())
        setPadding(dp(16), dp(10), dp(16), dp(10))
        stateListAnimator = null
        setOnClickListener { onClick() }
        layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(50)).apply { topMargin = dp(8) }
    }
}
