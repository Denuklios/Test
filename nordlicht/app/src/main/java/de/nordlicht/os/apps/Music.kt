package de.nordlicht.os.apps

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.ContentUris
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.graphics.Canvas
import android.graphics.Paint
import android.media.AudioAttributes
import android.media.MediaMetadata
import android.media.MediaPlayer
import android.media.session.MediaSession
import android.media.session.PlaybackState
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.provider.MediaStore
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.widget.BaseAdapter
import android.widget.ListView
import de.nordlicht.os.*

data class Song(val id: Long, val title: String, val artist: String, val album: String, val albumId: Long, val dur: Long) {
    val uri: Uri get() = ContentUris.withAppendedId(MediaStore.Audio.Media.EXTERNAL_CONTENT_URI, id)
}

/** Gemeinsamer Wiedergabe-Zustand für Dienst und Oberfläche */
object Player {
    var queue: List<Song> = emptyList()
    var index = -1
    var shuffle = false
    val current get() = queue.getOrNull(index)
    var mp: MediaPlayer? = null
    val playing get() = try { mp?.isPlaying == true } catch (_: Exception) { false }
    val listeners = mutableSetOf<() -> Unit>()
    fun changed() = Handler(Looper.getMainLooper()).post { listeners.toList().forEach { it() } }

    fun load(ctx: Context): List<Song> {
        val out = ArrayList<Song>()
        try {
            ctx.contentResolver.query(MediaStore.Audio.Media.EXTERNAL_CONTENT_URI, arrayOf(MediaStore.Audio.Media._ID, MediaStore.Audio.Media.TITLE,
                MediaStore.Audio.Media.ARTIST, MediaStore.Audio.Media.ALBUM, MediaStore.Audio.Media.ALBUM_ID, MediaStore.Audio.Media.DURATION),
                MediaStore.Audio.Media.IS_MUSIC + "!=0", null, MediaStore.Audio.Media.TITLE + " COLLATE LOCALIZED ASC")?.use { c ->
                while (c.moveToNext()) out += Song(c.getLong(0), c.getString(1) ?: "?", c.getString(2)?.takeIf { it != "<unknown>" } ?: "Unbekannt",
                    c.getString(3) ?: "", c.getLong(4), c.getLong(5))
            }
        } catch (_: Exception) {}
        return out
    }

    fun cmd(ctx: Context, action: String) = ctx.startForegroundService(Intent(ctx, MusicService::class.java).setAction(action))
    fun play(ctx: Context, list: List<Song>, i: Int) { queue = list; index = i; cmd(ctx, MusicService.PLAY) }
}

class MusicService : Service() {
    companion object { const val PLAY = "play"; const val TOGGLE = "toggle"; const val NEXT = "next"; const val PREV = "prev"; const val STOP = "stop"; const val CH = "nordlicht_musik" }
    private var session: MediaSession? = null
    override fun onBind(i: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        getSystemService(NotificationManager::class.java).createNotificationChannel(NotificationChannel(CH, "Musik", NotificationManager.IMPORTANCE_LOW))
        session = MediaSession(this, "Nordlicht").apply {
            setCallback(object : MediaSession.Callback() {
                override fun onPlay() = handle(TOGGLE)
                override fun onPause() = handle(TOGGLE)
                override fun onSkipToNext() = handle(NEXT)
                override fun onSkipToPrevious() = handle(PREV)
                override fun onStop() = handle(STOP)
                override fun onSeekTo(pos: Long) { Player.mp?.seekTo(pos.toInt()); update() }
            })
            isActive = true
        }
    }

    override fun onStartCommand(i: Intent?, flags: Int, id: Int): Int {
        startFg()
        handle(i?.action ?: TOGGLE)
        return START_NOT_STICKY
    }

    private fun handle(a: String) {
        when (a) {
            PLAY -> start()
            TOGGLE -> { val m = Player.mp; if (m == null) start() else if (m.isPlaying) m.pause() else m.start() }
            NEXT -> step(1)
            PREV -> { val m = Player.mp; if (m != null && m.currentPosition > 4000) m.seekTo(0) else step(-1) }
            STOP -> { Player.mp?.release(); Player.mp = null; Player.changed(); stopForeground(STOP_FOREGROUND_REMOVE); stopSelf(); return }
        }
        update()
    }

    private fun step(d: Int) {
        val q = Player.queue; if (q.isEmpty()) return
        Player.index = if (Player.shuffle) (q.indices).random() else (Player.index + d + q.size) % q.size
        start()
    }

    private fun start() {
        val s = Player.current ?: return
        Player.mp?.release()
        Player.mp = MediaPlayer().apply {
            setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build())
            setWakeMode(this@MusicService, android.os.PowerManager.PARTIAL_WAKE_LOCK)
            try { setDataSource(this@MusicService, s.uri); prepare(); start() } catch (_: Exception) {}
            setOnCompletionListener { step(1); update() }
        }
    }

    private fun startFg() {
        val n = notification()
        if (Build.VERSION.SDK_INT >= 29) startForeground(7, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK) else startForeground(7, n)
    }

    private fun update() {
        val s = Player.current
        session?.setMetadata(MediaMetadata.Builder().putString(MediaMetadata.METADATA_KEY_TITLE, s?.title ?: "")
            .putString(MediaMetadata.METADATA_KEY_ARTIST, s?.artist ?: "").putLong(MediaMetadata.METADATA_KEY_DURATION, s?.dur ?: 0).build())
        session?.setPlaybackState(PlaybackState.Builder().setActions(PlaybackState.ACTION_PLAY_PAUSE or PlaybackState.ACTION_SKIP_TO_NEXT or PlaybackState.ACTION_SKIP_TO_PREVIOUS or PlaybackState.ACTION_SEEK_TO or PlaybackState.ACTION_STOP)
            .setState(if (Player.playing) PlaybackState.STATE_PLAYING else PlaybackState.STATE_PAUSED, (Player.mp?.currentPosition ?: 0).toLong(), 1f).build())
        getSystemService(NotificationManager::class.java).notify(7, notification())
        Player.changed()
    }

    private fun pi(a: String, rc: Int) = PendingIntent.getService(this, rc, Intent(this, MusicService::class.java).setAction(a), PendingIntent.FLAG_IMMUTABLE)

    @Suppress("DEPRECATION")
    private fun notification(): Notification {
        val s = Player.current
        return Notification.Builder(this, CH)
            .setSmallIcon(de.nordlicht.os.R.drawable.ic_launcher)
            .setContentTitle(s?.title ?: "Musik").setContentText(s?.artist ?: "")
            .setContentIntent(PendingIntent.getActivity(this, 0, Intent(this, MusicActivity::class.java), PendingIntent.FLAG_IMMUTABLE))
            .setDeleteIntent(pi(STOP, 5))
            .addAction(Notification.Action.Builder(null, "Zurück", pi(PREV, 1)).build())
            .addAction(Notification.Action.Builder(null, if (Player.playing) "Pause" else "Weiter", pi(TOGGLE, 2)).build())
            .addAction(Notification.Action.Builder(null, "Vor", pi(NEXT, 3)).build())
            .setStyle(Notification.MediaStyle().setMediaSession(session?.sessionToken).setShowActionsInCompactView(0, 1, 2))
            .setOngoing(Player.playing).build()
    }

    override fun onDestroy() { session?.release(); Player.mp?.release(); Player.mp = null; super.onDestroy() }
}

/** Sich drehende Nordlicht-Scheibe */
class Disc(ctx: Context, private val nt: NordTheme) : View(ctx) {
    var spin = 0f
    var song: Song? = null
    private val p = Paint(Paint.ANTI_ALIAS_FLAG)
    override fun onDraw(c: Canvas) {
        val r = minOf(width, height) / 2f; val cx = width / 2f; val cy = height / 2f
        c.save(); c.rotate(spin, cx, cy)
        p.shader = android.graphics.SweepGradient(cx, cy, intArrayOf(nt.lights[0], nt.accent2, nt.lights.last(), nt.accent, nt.lights[0]), null)
        c.drawCircle(cx, cy, r, p); p.shader = null
        p.style = Paint.Style.STROKE; p.strokeWidth = 1f
        for (i in 1..14) { p.color = Nord.alpha(0xFF000000.toInt(), 28 + (i % 3) * 10); c.drawCircle(cx, cy, r * (0.35f + i * 0.045f), p) }
        p.style = Paint.Style.FILL
        c.restore()
        p.color = 0xFF05060F.toInt(); c.drawCircle(cx, cy, r * 0.3f, p)
        p.color = Nord.TEXT; drawGlyph(c, "stern", cx, cy, r * 0.12f, p)
    }
}

class SeekBar(ctx: Context, private val accent: Int, private val onSeek: (Float) -> Unit) : View(ctx) {
    var frac = 0f; set(v) { field = v; invalidate() }
    private val p = Paint(Paint.ANTI_ALIAS_FLAG)
    override fun onDraw(c: Canvas) {
        val y = height / 2f; val h = dp(4f)
        p.color = 0x33FFFFFF; c.drawRoundRect(0f, y - h / 2, width.toFloat(), y + h / 2, h, h, p)
        p.color = accent; c.drawRoundRect(0f, y - h / 2, width * frac, y + h / 2, h, h, p)
        p.color = Nord.TEXT; c.drawCircle(width * frac, y, dp(7f), p)
    }
    @android.annotation.SuppressLint("ClickableViewAccessibility")
    override fun onTouchEvent(e: MotionEvent): Boolean {
        frac = (e.x / width).coerceIn(0f, 1f)
        if (e.action == MotionEvent.ACTION_UP) onSeek(frac)
        parent.requestDisallowInterceptTouchEvent(true); return true
    }
}

class MusicActivity : NordActivity() {
    override val appTitle = "Musik"
    private var songs: List<Song> = emptyList()
    private val h = Handler(Looper.getMainLooper())
    private lateinit var mini: View
    private lateinit var miniTitle: android.widget.TextView
    private lateinit var miniBtn: GlyphView
    private lateinit var list: ListView
    private var tab = "titel"
    private val onChange: () -> Unit = { refreshMini() }

    private fun perm() = if (Build.VERSION.SDK_INT >= 33) Manifest.permission.READ_MEDIA_AUDIO else Manifest.permission.READ_EXTERNAL_STORAGE

    override fun build() {
        action("mischen") {
            if (songs.isEmpty()) return@action
            Player.shuffle = true; Player.play(this, songs, songs.indices.random()); overlay.toast("Zufällige Wiedergabe")
        }
        val col = vbox()
        col.addView(tabs(listOf("titel" to "Titel", "kuenstler" to "Künstler", "alben" to "Alben"), tab) { tab = it; build2() }.also { tabsView = it },
            lp().apply { setMargins(dpi(16), dpi(4), dpi(16), dpi(10)) })
        list = ListView(this).apply { divider = null; selector = android.graphics.drawable.ColorDrawable(0); clipToPadding = false }
        col.addView(list, lp(MATCH, 0, 1f))
        // Mini-Spieler
        val m = hbox().apply { background = Nord.glass(this@MusicActivity, 24f, 2); setPadding(dpi(12), dpi(10), dpi(8), dpi(10)); setOnClickListener { player() } }
        m.addView(Disc(this, nt), lp(dpi(42), dpi(42)))
        miniTitle = text("", 15f, Nord.TEXT, Nord.regular).oneLine()
        m.addView(miniTitle, lp(0, WRAP, 1f).apply { marginStart = dpi(12) })
        miniBtn = GlyphView(this, "play", Nord.TEXT).apply { setPadding(dpi(10), dpi(10), dpi(10), dpi(10)); setOnClickListener { haptic(); Player.cmd(this@MusicActivity, MusicService.TOGGLE) } }
        m.addView(miniBtn, lp(dpi(46), dpi(46)))
        m.addView(GlyphView(this, "vor", Nord.TEXT).apply { setPadding(dpi(12), dpi(12), dpi(12), dpi(12)); setOnClickListener { haptic(); Player.cmd(this@MusicActivity, MusicService.NEXT) } }, lp(dpi(46), dpi(46)))
        mini = m
        col.addView(m, lp().apply { setMargins(dpi(12), dpi(6), dpi(12), dpi(10)) })
        body.addView(col)
        list.setOnItemClickListener { _, _, p, _ -> click(p) }
    }

    private var tabsView: View? = null
    private var rows: List<Any> = emptyList()

    private fun build2() {
        // Reiter neu zeichnen
        val col = tabsView?.parent as? android.widget.LinearLayout ?: return
        val idx = col.indexOfChild(tabsView); col.removeViewAt(idx)
        tabsView = tabs(listOf("titel" to "Titel", "kuenstler" to "Künstler", "alben" to "Alben"), tab) { tab = it; build2() }
        col.addView(tabsView, idx, lp().apply { setMargins(dpi(16), dpi(4), dpi(16), dpi(10)) })
        render()
    }

    override fun onInsets(top: Int, bottom: Int) { (mini.layoutParams as android.widget.LinearLayout.LayoutParams).bottomMargin = bottom + dpi(10); mini.requestLayout() }

    override fun onResume() {
        super.onResume()
        Player.listeners += onChange; refreshMini()
        needPermission(arrayOf(perm()), "Nordlicht braucht Zugriff auf deine Musik.") { ok ->
            if (ok) Thread { val l = Player.load(this); h.post { songs = l; render() } }.start()
        }
    }
    override fun onPause() { Player.listeners -= onChange; super.onPause() }

    private fun render() {
        rows = when (tab) {
            "kuenstler" -> songs.groupBy { it.artist }.toSortedMap(String.CASE_INSENSITIVE_ORDER).map { it.key to it.value }
            "alben" -> songs.groupBy { it.album }.toSortedMap(String.CASE_INSENSITIVE_ORDER).map { it.key to it.value }
            else -> songs
        }
        if (songs.isEmpty()) {
            body.findViewWithTag<View>("leer") ?: body.addView(empty("Keine Musik auf dem Handy gefunden.", "musik").apply { tag = "leer" }, flp())
        }
        list.adapter = object : BaseAdapter() {
            override fun getCount() = rows.size
            override fun getItem(i: Int) = rows[i]
            override fun getItemId(i: Int) = i.toLong()
            override fun getView(i: Int, cv: View?, parent: ViewGroup?): View {
                val r = rows[i]
                val row = hbox().apply { setPadding(dpi(20), dpi(10), dpi(20), dpi(10)) }
                val t = vbox()
                if (r is Song) {
                    val cur = Player.current?.id == r.id
                    t.addView(text(r.title, 16f, if (cur) nt.accent else Nord.TEXT, Nord.regular).oneLine())
                    t.addView(text(r.artist + " · " + mmss(r.dur), 13f, Nord.TEXT_DIM, Nord.light).oneLine())
                    row.addView(GlyphView(this@MusicActivity, "musik", if (cur) nt.accent else Nord.TEXT_FAINT), lp(dpi(34), dpi(34)))
                } else {
                    val name = (r as Pair<*, *>).first as String; val l = r.second as List<Song>
                    t.addView(text(name, 16f, Nord.TEXT, Nord.regular).oneLine())
                    t.addView(text("${l.size} Titel", 13f, Nord.TEXT_DIM, Nord.light))
                    row.addView(GlyphView(this@MusicActivity, if (tab == "alben") "bild" else "person", Nord.TEXT_FAINT), lp(dpi(34), dpi(34)))
                }
                row.addView(t, lp(0, WRAP, 1f).apply { marginStart = dpi(14) })
                return row
            }
        }
    }

    private fun click(p: Int) {
        val r = rows[p]
        if (r is Song) { Player.shuffle = false; Player.play(this, songs, songs.indexOf(r)); player(); return }
        val name = (r as Pair<*, *>).first as String; val l = r.second as List<Song>
        overlay.menu(name, listOf("Alle abspielen" to { Player.shuffle = false; Player.play(this, l, 0); player() }) + l.mapIndexed { i, s -> s.title to { Player.play(this, l, i); player() } })
    }

    private fun refreshMini() {
        val s = Player.current
        mini.visibility = if (s == null) View.GONE else View.VISIBLE
        miniTitle.text = s?.let { it.title + "  ·  " + it.artist } ?: ""
        miniBtn.glyph = if (Player.playing) "pause" else "play"; miniBtn.invalidate()
        (list.adapter as? BaseAdapter)?.notifyDataSetChanged()
    }

    private fun mmss(ms: Long) = "%d:%02d".format(ms / 60000, ms / 1000 % 60)

    /** Großer Spieler */
    private fun player() {
        val col = vbox().apply { gravity = Gravity.CENTER_HORIZONTAL; setPadding(dpi(28), insetTop + dpi(70), dpi(28), insetBottom + dpi(30)) }
        val disc = Disc(this, nt)
        col.addView(disc, lp(MATCH, 0, 1f).apply { bottomMargin = dpi(30) })
        val title = text("", 26f, Nord.TEXT, Nord.light).oneLine().apply { gravity = Gravity.CENTER }
        val artist = text("", 15f, Nord.TEXT_DIM, Nord.light).oneLine().apply { gravity = Gravity.CENTER }
        col.addView(title); col.addView(artist)
        val seek = SeekBar(this, nt.accent) { f -> Player.mp?.let { it.seekTo((it.duration * f).toInt()) } }
        col.addView(seek, lp(MATCH, dpi(36)).apply { topMargin = dpi(24) })
        val times = hbox()
        val t1 = text("0:00", 12f, Nord.TEXT_DIM, Nord.mono); val t2 = text("0:00", 12f, Nord.TEXT_DIM, Nord.mono)
        times.addView(t1, lp(0, WRAP, 1f)); times.addView(t2, lp(WRAP, WRAP)); col.addView(times)
        val ctl = hbox().apply { gravity = Gravity.CENTER }
        val shuf = GlyphView(this, "mischen", if (Player.shuffle) nt.accent else Nord.TEXT_FAINT)
        shuf.setPadding(dpi(14), dpi(14), dpi(14), dpi(14))
        shuf.setOnClickListener { Player.shuffle = !Player.shuffle; shuf.color = if (Player.shuffle) nt.accent else Nord.TEXT_FAINT; shuf.invalidate() }
        ctl.addView(shuf, lp(dpi(52), dpi(52)))
        ctl.addView(GlyphView(this, "zurueck", Nord.TEXT).apply { setPadding(dpi(14), dpi(14), dpi(14), dpi(14)); setOnClickListener { haptic(); Player.cmd(this@MusicActivity, MusicService.PREV) } }, lp(dpi(64), dpi(64)))
        val play = GlyphView(this, "play", 0xFF05060F.toInt()).apply {
            background = Nord.pill(this@MusicActivity, nt.accent); setPadding(dpi(24), dpi(24), dpi(24), dpi(24))
            setOnClickListener { haptic(); Player.cmd(this@MusicActivity, MusicService.TOGGLE) }
        }
        ctl.addView(play, lp(dpi(84), dpi(84)).apply { marginStart = dpi(12); marginEnd = dpi(12) })
        ctl.addView(GlyphView(this, "vor", Nord.TEXT).apply { setPadding(dpi(14), dpi(14), dpi(14), dpi(14)); setOnClickListener { haptic(); Player.cmd(this@MusicActivity, MusicService.NEXT) } }, lp(dpi(64), dpi(64)))
        ctl.addView(View(this), lp(dpi(52), dpi(52)))
        col.addView(ctl, lp().apply { topMargin = dpi(20) })
        val tick = object : Runnable {
            override fun run() {
                val s = Player.current; val m = Player.mp
                title.text = s?.title ?: ""; artist.text = s?.artist ?: ""
                val pos = try { m?.currentPosition ?: 0 } catch (_: Exception) { 0 }
                val dur = try { m?.duration ?: 0 } catch (_: Exception) { 0 }
                if (dur > 0) { seek.frac = pos.toFloat() / dur; t1.text = mmss(pos.toLong()); t2.text = mmss(dur.toLong()) }
                play.glyph = if (Player.playing) "pause" else "play"; play.invalidate()
                if (Player.playing) { disc.spin = (disc.spin + 0.6f) % 360; disc.invalidate() }
                h.postDelayed(this, 33)
            }
        }
        h.post(tick)
        overlay.page(col) { h.removeCallbacks(tick) }
    }
}
