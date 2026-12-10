package de.nordlicht.os

import android.Manifest
import android.annotation.SuppressLint
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.pm.ServiceInfo
import android.graphics.PixelFormat
import android.media.AudioFormat
import android.media.AudioRecord
import android.media.MediaRecorder
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.os.VibrationEffect
import android.os.Vibrator
import android.provider.Settings
import android.view.Gravity
import android.view.WindowManager

/**
 * Hört im Hintergrund auf das Wort „Jarvis“ (nur bei eingeschaltetem Bildschirm).
 * Die Erkennung läuft komplett auf dem Handy – es wird nichts aufgenommen oder verschickt.
 */
class JarvisListenService : Service() {
    companion object {
        const val CH = "nordlicht_jarvis"
        const val ACTION_JARVIS = "de.nordlicht.os.JARVIS"

        /** solange das Jarvis-Fenster offen ist, gibt der Dienst das Mikrofon frei */
        @Volatile var paused = false
        @Volatile var running = false
        /** vom Startbildschirm gesetzt, solange er vorne ist: true = Jarvis wurde dort geöffnet */
        @Volatile var onWake: (() -> Boolean)? = null

        /** ist das gelernte „Jarvis“-Ohr in der App? */
        fun hasModel(ctx: Context) = try { ctx.assets.list("")?.contains("jarvis_ohr.bin") == true } catch (_: Exception) { false }

        fun allowed(ctx: Context) = hasModel(ctx) && Prefs(ctx).jarvisWake &&
            ctx.checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED

        /** nur aus dem Vordergrund aufrufen (Android erlaubt das Mikrofon sonst nicht) */
        fun start(ctx: Context) {
            if (!allowed(ctx) || running) return
            try { ctx.startForegroundService(Intent(ctx, JarvisListenService::class.java)) } catch (_: Exception) {}
        }

        fun stop(ctx: Context) { try { ctx.stopService(Intent(ctx, JarvisListenService::class.java)) } catch (_: Exception) {} }

        fun loadModel(ctx: Context) = JarvisModel(ctx.assets.open("jarvis_ohr.bin").use { it.readBytes() })
    }

    private val main = Handler(Looper.getMainLooper())
    @Volatile private var stop = false
    private var worker: Thread? = null

    override fun onBind(i: Intent?): IBinder? = null

    override fun onStartCommand(i: Intent?, flags: Int, id: Int): Int {
        if (!allowed(this)) { stopSelf(); return START_NOT_STICKY }
        val nm = getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(NotificationChannel(CH, "Jarvis hört zu", NotificationManager.IMPORTANCE_MIN).apply { setShowBadge(false) })
        val open = PendingIntent.getActivity(this, 1, Intent(this, HomeActivity::class.java).setAction(ACTION_JARVIS), PendingIntent.FLAG_IMMUTABLE)
        val n = Notification.Builder(this, CH)
            .setSmallIcon(android.R.drawable.ic_btn_speak_now)
            .setContentTitle("Jarvis hört zu")
            .setContentText("Sag „Jarvis“ – die Erkennung bleibt auf dem Handy")
            .setContentIntent(open).setOngoing(true).build()
        try { startForeground(77, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE) }
        catch (_: Exception) { stopSelf(); return START_NOT_STICKY }
        if (worker == null) { stop = false; worker = Thread({ loop() }, "jarvis-ohr").apply { priority = Thread.NORM_PRIORITY - 1; start() } }
        running = true
        return START_STICKY
    }

    override fun onDestroy() {
        stop = true; running = false
        worker?.interrupt(); worker = null
        super.onDestroy()
    }

    @SuppressLint("MissingPermission")
    private fun loop() {
        val model = try { loadModel(this) } catch (_: Exception) { stopSelf(); return }
        val pm = getSystemService(PowerManager::class.java)
        val minBuf = AudioRecord.getMinBufferSize(16000, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT)
        var rec: AudioRecord? = null
        val buf = ShortArray(JarvisStream.BLOCK)
        var stream = JarvisStream(model)
        try {
            while (!stop) {
                // Mikrofon freigeben, solange Jarvis selbst zuhört
                if (paused) {
                    rec?.let { try { it.stop(); it.release() } catch (_: Exception) {} }; rec = null
                    Thread.sleep(300); continue
                }
                if (rec == null) {
                    rec = try {
                        AudioRecord(MediaRecorder.AudioSource.VOICE_RECOGNITION, 16000, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, maxOf(minBuf, JarvisStream.BLOCK * 2 * 6))
                            .also { it.startRecording() }
                    } catch (_: Exception) { null }
                    if (rec == null || rec.recordingState != AudioRecord.RECORDSTATE_RECORDING) { rec?.release(); rec = null; Thread.sleep(2000); continue }
                    stream = JarvisStream(model)
                }
                var got = 0
                while (got < buf.size && !stop && !paused) {
                    val r = rec.read(buf, got, buf.size - got)
                    if (r <= 0) { Thread.sleep(50); break }
                    got += r
                }
                if (got < buf.size) continue
                // Bildschirm aus: nichts rechnen (spart Akku)
                if (!pm.isInteractive) continue
                if (stream.detect(stream.push(buf))) main.post { wake() }
            }
        } catch (_: InterruptedException) {
        } finally {
            rec?.let { try { it.stop(); it.release() } catch (_: Exception) {} }
        }
    }

    private fun wake() {
        if (paused) return
        try {
            getSystemService(Vibrator::class.java)?.vibrate(VibrationEffect.createOneShot(35, VibrationEffect.DEFAULT_AMPLITUDE))
        } catch (_: Exception) {}
        if (onWake?.invoke() == true) return
        // aus einer anderen App heraus: kurz die leuchtende Kugel zeigen und Nordlicht nach vorne holen
        val bubble = if (Settings.canDrawOverlays(this)) showBubble() else null
        try {
            startActivity(Intent(this, HomeActivity::class.java).setAction(ACTION_JARVIS)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_REORDER_TO_FRONT))
        } catch (_: Exception) {}
        bubble?.let { v -> main.postDelayed({ try { getSystemService(WindowManager::class.java).removeView(v) } catch (_: Exception) {} }, 1500) }
    }

    private fun showBubble(): JarvisOrb? = try {
        val v = JarvisOrb(this).apply { accent = NordTheme.current(this@JarvisListenService).accent; mode = JarvisOrb.Mode.LISTEN }
        val s = Nord.dpi(this, 150)
        val lp = WindowManager.LayoutParams(s, s, WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE, PixelFormat.TRANSLUCENT)
            .apply { gravity = Gravity.TOP or Gravity.CENTER_HORIZONTAL; y = Nord.dpi(this@JarvisListenService, 60) }
        getSystemService(WindowManager::class.java).addView(v, lp); v
    } catch (_: Exception) { null }
}
