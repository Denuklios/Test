package de.nordlicht.os

import android.app.DownloadManager
import android.content.Context
import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import java.io.File
import java.security.MessageDigest
import java.util.concurrent.LinkedBlockingQueue

/**
 * Ryan – die kostenlose Qwen3-TTS-Stimme (wie im PC-JARVIS), komplett auf dem Handy gerechnet.
 * Modell (~1,3 GB) wird einmal im WLAN geladen. Gesagtes wird gemerkt: dieselbe Antwort kommt beim nächsten Mal sofort.
 */
object Ryan {
    private const val HF = "https://huggingface.co/Serveurperso/Qwen3-TTS-GGUF/resolve/main/"
    val FILES = listOf("qwen-talker-0.6b-customvoice-Q8_0.gguf" to 968588544L, "qwen-tokenizer-12hz-Q8_0.gguf" to 291150624L)
    const val RATE = 24000
    private const val SEED = 7L

    @JvmStatic private external fun nInit(talker: String, codec: String): Long
    @JvmStatic private external fun nFree(h: Long)
    @JvmStatic private external fun nError(): String
    @JvmStatic private external fun nCancel()
    @JvmStatic private external fun nSynth(h: Long, text: String, speaker: String, lang: String, seed: Long): FloatArray?

    private val main = Handler(Looper.getMainLooper())
    @Volatile private var handle = 0L
    @Volatile private var loading = false
    private val lock = Object()
    var lastError = ""
        private set

    /** läuft Ryan auf diesem Handy überhaupt (64-Bit-ARM)? */
    val supported: Boolean get() = Build.SUPPORTED_ABIS.contains("arm64-v8a") && libOk
    private val libOk: Boolean by lazy { try { System.loadLibrary("nordryan"); true } catch (_: Throwable) { false } }

    fun dir(c: Context) = File(c.getExternalFilesDir(null) ?: c.filesDir, "ryan").apply { mkdirs() }
    fun installed(c: Context) = FILES.all { (n, size) -> File(dir(c), n).let { it.exists() && it.length() == size } }
    val ready get() = handle != 0L

    // ------------------------------------------------------------ Laden

    /** Modell im WLAN herunterladen (Android-Downloadmanager, mit Fortschritt in der Leiste) */
    fun download(c: Context) {
        val dm = c.getSystemService(DownloadManager::class.java)
        val ids = ArrayList<Long>()
        for ((n, size) in FILES) {
            val f = File(dir(c), n)
            if (f.exists() && f.length() == size) continue
            f.delete()
            ids += dm.enqueue(DownloadManager.Request(Uri.parse(HF + n))
                .setTitle("Jarvis-Stimme Ryan")
                .setDescription(n)
                .setAllowedNetworkTypes(DownloadManager.Request.NETWORK_WIFI)
                .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE)
                .setDestinationUri(Uri.fromFile(f)))
        }
        Prefs(c).sp.edit().putString("ryanDl", ids.joinToString(",")).apply()
    }

    /** Fortschritt 0..1, oder null wenn gerade nichts lädt */
    fun progress(c: Context): Float? {
        val ids = Prefs(c).sp.getString("ryanDl", "")!!.split(",").mapNotNull { it.toLongOrNull() }
        if (ids.isEmpty() || installed(c)) return null
        val dm = c.getSystemService(DownloadManager::class.java)
        var done = 0L; var any = false
        dm.query(DownloadManager.Query().setFilterById(*ids.toLongArray()))?.use { cur ->
            while (cur.moveToNext()) {
                val st = cur.getInt(cur.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS))
                if (st == DownloadManager.STATUS_FAILED) continue
                any = true
                done += cur.getLong(cur.getColumnIndexOrThrow(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR))
            }
        }
        if (!any) return null
        val have = FILES.sumOf { (n, size) -> File(dir(c), n).let { if (it.exists() && it.length() == size) size else 0L } }
        return ((done + have).toFloat() / FILES.sumOf { it.second }).coerceIn(0f, 1f)
    }

    fun remove(c: Context) { unload(); dir(c).deleteRecursively(); Prefs(c).sp.edit().remove("ryanDl").remove("ryanRtf").apply() }

    /** Modell in den Speicher holen (im Hintergrund, dauert ein paar Sekunden) */
    fun load(c: Context, done: ((Boolean) -> Unit)? = null) {
        if (handle != 0L) { done?.invoke(true); return }
        if (!supported || !installed(c) || loading) { done?.invoke(false); return }
        loading = true
        val d = dir(c)
        Thread({
            val h = try { nInit(File(d, FILES[0].first).path, File(d, FILES[1].first).path) } catch (e: Throwable) { lastError = e.toString(); 0L }
            if (h == 0L && lastError.isEmpty()) lastError = try { nError() } catch (_: Throwable) { "unbekannt" }
            handle = h; loading = false
            main.post { done?.invoke(h != 0L) }
        }, "ryan-laden").start()
    }

    fun unload() { synchronized(lock) { if (handle != 0L) { nFree(handle); handle = 0L } } }

    // ------------------------------------------------------------ Rechnen

    private fun key(text: String) = MessageDigest.getInstance("SHA-1").digest(text.trim().toByteArray()).joinToString("") { "%02x".format(it) }
    private fun cacheFile(c: Context, text: String) = File(File(c.filesDir, "ryan-cache").apply { mkdirs() }, key(text) + ".pcm")

    /** fertig gesprochene Sätze: erst Zwischenspeicher, dann mitgelieferte Sätze, sonst null */
    fun cached(c: Context, text: String): ShortArray? {
        cacheFile(c, text).takeIf { it.exists() }?.let { return pcm(it.readBytes()) }
        return try { c.assets.open("ryan/" + key(text) + ".pcm").use { pcm(it.readBytes()) } } catch (_: Exception) { null }
    }

    private fun pcm(b: ByteArray) = ShortArray(b.size / 2) { ((b[2 * it].toInt() and 0xFF) or (b[2 * it + 1].toInt() shl 8)).toShort() }

    /** einen Satz in Ryans Stimme rechnen (blockiert!), Ergebnis wird gemerkt */
    fun synth(c: Context, text: String): ShortArray? {
        cached(c, text)?.let { return it }
        val f = synchronized(lock) { if (handle == 0L) null else nSynth(handle, text, "ryan", "german", SEED) } ?: return null
        val s = ShortArray(f.size) { (f[it].coerceIn(-1f, 1f) * 32767f).toInt().toShort() }
        try {
            val b = ByteArray(s.size * 2); for (i in s.indices) { b[2 * i] = s[i].toByte(); b[2 * i + 1] = (s[i].toInt() shr 8).toByte() }
            cacheFile(c, text).writeBytes(b)
        } catch (_: Exception) {}
        return s
    }

    /** Geschwindigkeit messen: Rechenzeit geteilt durch Sprechdauer (1 = so schnell wie gesprochen) */
    fun benchmark(c: Context, done: (Float?) -> Unit) {
        load(c) { ok ->
            if (!ok) { done(null); return@load }
            Thread({
                val txt = "Guten Morgen. Heute bleibt es trocken bei fünf Grad, und um halb elf beginnt deine Spätschicht."
                cacheFile(c, txt).delete()
                val t0 = System.nanoTime()
                val s = synth(c, txt)
                val sec = (System.nanoTime() - t0) / 1e9f
                val rtf = s?.let { sec / (it.size / RATE.toFloat()) }
                if (rtf != null) Prefs(c).sp.edit().putFloat("ryanRtf", rtf).apply()
                main.post { done(rtf); if (s != null) play(listOf(s)) {} }
            }, "ryan-test").start()
        }
    }

    fun lastRtf(c: Context): Float? = Prefs(c).sp.getFloat("ryanRtf", -1f).takeIf { it > 0 }

    // ------------------------------------------------------------ Sprechen

    @Volatile private var gen = 0
    private var track: AudioTrack? = null

    fun sentences(text: String): List<String> =
        Regex("(?<=[.!?])\\s+").split(text.trim()).map { it.trim() }.filter { it.isNotEmpty() }

    /** Text Satz für Satz sprechen: während Satz 1 läuft, wird Satz 2 schon gerechnet. [then] kommt im Haupt-Thread. */
    fun speak(c: Context, text: String, onWait: () -> Unit = {}, onFail: () -> Unit = {}, then: () -> Unit) {
        val my = ++gen
        val parts = sentences(text)
        val q = LinkedBlockingQueue<ShortArray>()
        val end = ShortArray(0)
        Thread({
            for (p in parts) {
                if (gen != my) return@Thread
                val s = synth(c, p)
                if (s != null) q.put(s)
            }
            q.put(end)
        }, "ryan-rechnen").start()
        Thread({
            val bridge = cached(c, "Einen Moment.")
            val first = q.poll(1500, java.util.concurrent.TimeUnit.MILLISECONDS)
            var cur: ShortArray? = first
            if (first == null && gen == my) {
                main.post(onWait)
                if (bridge != null) playBlocking(bridge, my)
                cur = q.take()
            }
            if (cur === end && gen == my) { main.post(onFail); return@Thread }
            while (gen == my && cur != null && cur !== end) {
                playBlocking(cur, my)
                cur = q.take()
            }
            if (gen == my) main.post(then)
        }, "ryan-sprechen").start()
    }

    fun play(list: List<ShortArray>, then: () -> Unit) {
        val my = ++gen
        Thread({ for (s in list) playBlocking(s, my); if (gen == my) main.post(then) }, "ryan-sprechen").start()
    }

    private fun playBlocking(s: ShortArray, my: Int) {
        if (gen != my || s.isEmpty()) return
        val t = try {
            AudioTrack.Builder()
                .setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ASSISTANT).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
                .setAudioFormat(AudioFormat.Builder().setSampleRate(RATE).setEncoding(AudioFormat.ENCODING_PCM_16BIT).setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build())
                .setBufferSizeInBytes(s.size * 2)
                .setTransferMode(AudioTrack.MODE_STATIC).build()
        } catch (_: Exception) { return }
        synchronized(this) { track = t }
        try {
            t.write(s, 0, s.size)
            t.play()
            val endAt = System.currentTimeMillis() + s.size * 1000L / RATE + 1500
            while (gen == my && t.playbackHeadPosition < s.size && System.currentTimeMillis() < endAt) Thread.sleep(15)
        } catch (_: Exception) {}
        synchronized(this) { if (track === t) track = null }
        try { t.stop() } catch (_: Exception) {}
        t.release()
    }

    /** sofort still (z. B. wenn „Jarvis“ dazwischengerufen wird) */
    fun stop() {
        gen++
        try { nCancel() } catch (_: Throwable) {}
        synchronized(this) { try { track?.pause() } catch (_: Exception) {} }
    }
}
