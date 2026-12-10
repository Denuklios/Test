package de.nordlicht.os

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioManager
import android.media.AudioTrack
import kotlin.concurrent.thread
import kotlin.math.PI
import kotlin.math.exp
import kotlin.math.sin

/**
 * Klang zur Startanimation – selbst erzeugt, keine Audiodatei nötig.
 * Weihnachten: Schlittenglöckchen, die heranklingeln, dazu ein heller Glockenschlag.
 * Bleibt still, wenn das Handy lautlos oder auf Vibration steht.
 */
object BootSound {
    private const val RATE = 44100

    fun play(ctx: Context, theme: NordTheme) {
        if (!wantsBells(theme)) return
        val am = ctx.getSystemService(AudioManager::class.java)
        if (am.ringerMode != AudioManager.RINGER_MODE_NORMAL) return
        thread(name = "boot-sound") {
            try {
                val pcm = sleighBells(3.4f)
                val t = AudioTrack.Builder()
                    .setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ASSISTANCE_SONIFICATION).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build())
                    .setAudioFormat(AudioFormat.Builder().setEncoding(AudioFormat.ENCODING_PCM_16BIT).setSampleRate(RATE).setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build())
                    .setTransferMode(AudioTrack.MODE_STATIC).setBufferSizeInBytes(pcm.size * 2).build()
                t.write(pcm, 0, pcm.size)
                t.play()
                Thread.sleep(pcm.size * 1000L / RATE + 300)
                t.release()
            } catch (_: Exception) {}
        }
    }

    fun wantsBells(theme: NordTheme) = theme.id == "weihnachten" || theme.id == "julekontor"

    /** Schlittenglöckchen: viele kleine Schellen im Schüttel-Rhythmus, an- und abschwellend */
    fun sleighBells(seconds: Float): ShortArray {
        val n = (RATE * seconds).toInt()
        val buf = FloatArray(n)
        val rnd = java.util.Random(7)
        // Schellen: unharmonische Teiltöne, sehr kurz abklingend
        val partials = floatArrayOf(2350f, 3620f, 4980f, 6450f, 8100f)
        fun jingle(at: Int, amp: Float) {
            val detune = 0.94f + rnd.nextFloat() * 0.12f
            val len = (RATE * 0.22f).toInt()
            for (i in 0 until len) {
                val k = at + i; if (k >= n) break
                val tt = i.toFloat() / RATE
                var v = 0f
                for ((pi, f) in partials.withIndex()) v += sin(2 * PI * f * detune * tt).toFloat() * exp(-tt * (22f + pi * 9f)) / (1f + pi * 0.6f)
                v += (rnd.nextFloat() * 2f - 1f) * exp(-tt * 140f) * 0.5f   // metallisches Klirren
                buf[k] += v * amp
            }
        }
        // Schütteln: zwei Schläge pro Takt (~8 Hz), jeder Schlag mehrere Schellen
        var t = 0.05f
        while (t < seconds - 0.6f) {
            val env = when {
                t < 0.6f -> t / 0.6f
                t > seconds - 1.4f -> ((seconds - 0.6f - t) / 0.8f).coerceAtLeast(0f)
                else -> 1f
            }
            val strong = ((t * 8f).toInt() % 2 == 0)
            repeat(if (strong) 4 else 2) { jingle(((t + rnd.nextFloat() * 0.018f) * RATE).toInt(), env * (if (strong) 0.22f else 0.13f)) }
            t += 0.125f + (rnd.nextFloat() - 0.5f) * 0.012f
        }
        // heller Glockenschlag, wenn der Stern erscheint
        val bellAt = (RATE * 1.05f).toInt()
        val bellLen = (RATE * 2.2f).toInt()
        val bp = floatArrayOf(1046.5f, 2093f, 2637f, 3136f, 4186f)
        val ba = floatArrayOf(0.5f, 0.25f, 0.18f, 0.12f, 0.08f)
        for (i in 0 until bellLen) {
            val k = bellAt + i; if (k >= n) break
            val tt = i.toFloat() / RATE
            var v = 0f
            for (j in bp.indices) v += sin(2 * PI * bp[j] * tt).toFloat() * ba[j] * exp(-tt * (1.6f + j * 1.1f))
            buf[k] += v * 0.55f * (1f - exp(-tt * 400f))
        }
        // weich begrenzen
        var peak = 0.0001f
        for (v in buf) if (kotlin.math.abs(v) > peak) peak = kotlin.math.abs(v)
        val g = 0.85f / peak
        return ShortArray(n) { (kotlin.math.tanh((buf[it] * g).toDouble()) * 30000).toInt().toShort() }
    }
}
