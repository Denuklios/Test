package de.nordlicht.os

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.PixelFormat
import android.hardware.camera2.CameraCharacteristics
import android.hardware.camera2.CameraManager
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.net.Uri
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.provider.ContactsContract
import android.provider.Settings
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.text.TextUtils
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.widget.LinearLayout
import android.widget.TextView
import de.nordlicht.os.apps.Alarm
import de.nordlicht.os.apps.Alarms
import java.lang.ref.WeakReference
import java.util.Locale

/**
 * Jarvis zum Sprechen – ohne Seite, ohne Tippen:
 * „Jarvis“ → kleine leuchtende Kugel, er hört zu, antwortet laut und hört danach noch kurz weiter.
 * Kommt nichts mehr, verschwindet er von selbst. „Jarvis“ während er spricht = sofort still und zuhören.
 */
object JarvisTalk {
    enum class State { OFF, LISTEN, THINK, SPEAK }

    private val main = Handler(Looper.getMainLooper())
    private var app: Context? = null
    private var home = WeakReference<HomeActivity>(null)
    @Volatile var state = State.OFF
        private set
    val active get() = state != State.OFF

    private var rec: SpeechRecognizer? = null
    private var partial = ""
    private var tts: TextToSpeech? = null
    private var ttsReady = false
    private var pending: Pair<String, () -> Unit>? = null
    private var afterSpeak: (() -> Unit)? = null
    private var bubble: LinearLayout? = null
    private var orb: JarvisOrb? = null
    private var caption: TextView? = null
    private var bubbleWm: WindowManager? = null
    private var focus: AudioFocusRequest? = null
    /** erste Runde nach dem Wecken oder schon im Gespräch? */
    private var followUp = false
    /** für Tests: was zuletzt gesagt wurde */
    var lastSaid = ""
        private set

    /** Jarvis rufen. [host] = Startbildschirm, falls er vorne ist (dann geht es auch ohne Einblende-Erlaubnis). */
    fun start(ctx: Context, host: HomeActivity? = null, greet: Boolean = false) {
        main.post {
            app = ctx.applicationContext
            if (host != null) home = WeakReference(host)
            if (active) {
                // schon da: Reden unterbrechen und zuhören
                stopSpeaking(); listen(); return@post
            }
            if (!showBubble(ctx, host)) {
                // weder Einblenden erlaubt noch Startbildschirm vorne: Nordlicht nach vorne holen, dort geht es weiter
                try {
                    ctx.startActivity(Intent(ctx, HomeActivity::class.java).setAction(JarvisListenService.ACTION_JARVIS)
                        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_REORDER_TO_FRONT))
                } catch (_: Exception) {}
                return@post
            }
            grabAudio()
            prepareTts(app!!)
            main.removeCallbacks(unloadRyan)
            // Ryan schon mal in den Speicher holen, während zugehört wird
            if (Ryan.supported && Ryan.installed(ctx)) Ryan.load(ctx.applicationContext)
            followUp = false
            if (greet) answer("Überblick", show = false) else listen()
        }
    }

    /** Gespräch beenden, Kugel weg, Mikrofon zurück an das „Jarvis“-Ohr */
    fun end() {
        main.post {
            state = State.OFF
            afterSpeak = null; pending = null
            try { rec?.cancel(); rec?.destroy() } catch (_: Exception) {}
            rec = null
            stopSpeaking()
            hideBubble()
            releaseAudio()
            JarvisListenService.paused = false
            // Ryan nach ein paar Minuten Ruhe wieder aus dem Speicher nehmen
            main.removeCallbacks(unloadRyan); main.postDelayed(unloadRyan, 5 * 60_000L)
        }
    }

    private val unloadRyan = Runnable { if (!active) Ryan.unload() }

    /** Startbildschirm geht weg (z. B. App wird geöffnet): eine nur dort angezeigte Kugel muss mit */
    fun hostGone(h: HomeActivity) { if (home.get() === h && bubbleWm != null && bubbleInApp) end() }

    // ---------------------------------------------------------------- Zuhören

    private fun listen() {
        val c = app ?: return
        if (c.checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            say("Ich brauche dafür das Mikrofon.") { end() }
            home.get()?.askPermission(Manifest.permission.RECORD_AUDIO)
            return
        }
        if (!SpeechRecognizer.isRecognitionAvailable(c)) { say("Auf diesem Handy fehlt die Spracherkennung.") { end() }; return }
        JarvisListenService.paused = true
        partial = ""
        setState(State.LISTEN, if (followUp) "Noch etwas?" else "Ich höre …")
        val r = rec ?: SpeechRecognizer.createSpeechRecognizer(c).also { rec = it }
        r.setRecognitionListener(object : RecognitionListener {
            override fun onReadyForSpeech(b: Bundle?) {}
            override fun onBeginningOfSpeech() {}
            override fun onRmsChanged(db: Float) { orb?.level = ((db + 2f) / 12f).coerceIn(0f, 1f) }
            override fun onBufferReceived(b: ByteArray?) {}
            override fun onEndOfSpeech() { setState(State.THINK, null) }
            override fun onError(err: Int) {
                if (state != State.LISTEN && state != State.THINK) return
                // manche Handys melden „nichts verstanden“, obwohl schon Worte erkannt wurden: die nehmen
                if (partial.isNotBlank()) { answer(partial, show = true); return }
                when (err) {
                    // nichts gesagt: still verschwinden
                    SpeechRecognizer.ERROR_NO_MATCH, SpeechRecognizer.ERROR_SPEECH_TIMEOUT -> end()
                    SpeechRecognizer.ERROR_RECOGNIZER_BUSY, SpeechRecognizer.ERROR_CLIENT -> main.postDelayed({ if (state == State.LISTEN) startRec() }, 400)
                    SpeechRecognizer.ERROR_NETWORK, SpeechRecognizer.ERROR_NETWORK_TIMEOUT -> say("Ich habe gerade kein Netz zum Verstehen.") { end() }
                    SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS -> say("Ich brauche dafür das Mikrofon.") { end() }
                    else -> end()
                }
            }
            override fun onResults(b: Bundle?) {
                val s = b?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull()
                if (s.isNullOrBlank()) { end(); return }
                answer(s, show = true)
            }
            override fun onPartialResults(b: Bundle?) {
                b?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull()?.takeIf { it.isNotBlank() }?.let { partial = it; caption?.text = "„$it …“" }
            }
            override fun onEvent(type: Int, b: Bundle?) {}
        })
        // dem „Jarvis“-Ohr einen Augenblick geben, das Mikrofon freizugeben
        main.postDelayed({ if (state == State.LISTEN) startRec() }, if (JarvisListenService.running) 250L else 0L)
    }

    private fun startRec() {
        val i = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE, "de-DE")
            .putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
            .putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
        try { rec?.startListening(i) } catch (_: Exception) { end() }
    }

    // ---------------------------------------------------------------- Antworten

    private fun facts(c: Context): JarvisBrain.Facts {
        val h = home.get()
        return JarvisBrain.Facts(
            System.currentTimeMillis(), Weather.cached(c), Agenda.cached(),
            if (h != null && h.isAppsReady()) h.apps.all else emptyList(), Prefs(c).greetingName.trim(), Prefs(c).notes,
        )
    }

    /** Text verstehen, laut antworten, danach weiter zuhören (außer die Antwort öffnet etwas) */
    fun answer(text: String, show: Boolean = true) {
        val c = app ?: return
        JarvisListenService.paused = false   // während er spricht, darf man ihn mit „Jarvis“ unterbrechen
        if (show) caption?.text = "„$text“"
        val r = JarvisBrain.answer(text, facts(c))
        followUp = true
        val a = r.act
        val leaves = a is JarvisBrain.Act.OpenApp || a is JarvisBrain.Act.Call || a is JarvisBrain.Act.Web
        if (a != null && !leaves) run(c, a)
        say(r.say) {
            if (a != null && leaves) { end(); main.postDelayed({ run(c, a) }, 150) }
            else listen()
        }
    }

    private fun say(s: String, then: () -> Unit) {
        lastSaid = s
        val c = app ?: return
        setState(State.SPEAK, s)
        // Ryan (Qwen-Stimme), sobald er auf dem Handy ist – sonst die Handy-Stimme
        if (Ryan.supported && Ryan.installed(c)) {
            Ryan.load(c) { ok ->
                if (state != State.SPEAK || lastSaid != s) return@load
                if (ok) Ryan.speak(c, s, onFail = { if (state == State.SPEAK && lastSaid == s) systemSay(c, s, then) }) { if (state == State.SPEAK && lastSaid == s) then() }
                else systemSay(c, s, then)
            }
            return
        }
        systemSay(c, s, then)
    }

    /** Handy-Stimme einmal anlegen (dauert kurz) – passiert schon beim Rufen, damit die erste Antwort nicht hängt */
    private fun prepareTts(c: Context) {
        if (tts != null) return
        tts = TextToSpeech(c) { st ->
            main.post {
                if (st == TextToSpeech.SUCCESS) {
                    tts?.language = Locale.GERMAN
                    tts?.setSpeechRate(1.05f); tts?.setPitch(0.92f)
                    tts?.setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ASSISTANT).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
                    ttsReady = true
                    pending?.let { (t, f) -> pending = null; speakNow(t, f) }
                } else {
                    ttsFailed = true
                    try { tts?.shutdown() } catch (_: Exception) {}
                    tts = null
                    pending?.let { (t, f) -> pending = null; mute(t, f) }
                }
            }
        }.also { t ->
            t.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                override fun onStart(id: String?) {}
                override fun onDone(id: String?) { main.post { val f = afterSpeak; afterSpeak = null; f?.invoke() } }
                @Deprecated("alt") override fun onError(id: String?) { onDone(id) }
                override fun onError(id: String?, code: Int) { main.post { caption?.text = "${caption?.text}\n(Sprachausgabe gestört, Fehler $code)" }; onDone(id) }
            })
        }
    }
    private var ttsFailed = false

    /** ohne Stimme: Antwort nur lesbar zeigen, etwas Zeit zum Lesen lassen */
    private fun mute(s: String, then: () -> Unit) {
        caption?.text = s + "\n(Handy-Stimme fehlt – bitte in den Android-Einstellungen eine Sprachausgabe einrichten)"
        main.postDelayed({ if (state == State.SPEAK) then() }, 2500L + s.length * 40L)
    }

    private fun systemSay(c: Context, s: String, then: () -> Unit) {
        prepareTts(c)
        if (tts == null) { mute(s, then); return }
        if (!ttsReady) {
            pending = s to then
            // hängt die Stimme beim Starten, nicht ewig warten
            main.postDelayed({ pending?.takeIf { it.first == s }?.let { pending = null; mute(s, then) } }, 6000)
            return
        }
        speakNow(s, then)
    }

    private fun speakNow(s: String, then: () -> Unit) {
        afterSpeak = { if (state == State.SPEAK) then() }
        val ok = tts?.speak(s.replace("„", "").replace("“", ""), TextToSpeech.QUEUE_FLUSH, Bundle(), "j" + System.nanoTime())
        if (ok != TextToSpeech.SUCCESS) { afterSpeak = null; mute(s, then) }
    }

    private fun stopSpeaking() { afterSpeak = null; Ryan.stop(); try { tts?.stop() } catch (_: Exception) {} }

    private fun run(c: Context, a: JarvisBrain.Act) {
        when (a) {
            is JarvisBrain.Act.OpenApp -> {
                val h = home.get()
                if (h != null && !h.isFinishing) h.apps.launch(a.app)
                else c.packageManager.getLaunchIntentForPackage(a.app.pkg)?.let { startAny(c, it) }
            }
            is JarvisBrain.Act.Torch -> torch(c, a.on)
            is JarvisBrain.Act.Timer -> Alarms.startTimer(c, a.seconds * 1000L)
            is JarvisBrain.Act.SetAlarm -> {
                val l = Alarms.all(c)
                l += Alarm(Alarms.newId(c), a.h, a.m, 0, "Jarvis", true)
                Alarms.save(c, l)
            }
            is JarvisBrain.Act.Note -> Prefs(c).notes = Prefs(c).notes.apply { add(0, a.text) }
            is JarvisBrain.Act.Call -> call(c, a.name)
            is JarvisBrain.Act.Web -> startAny(c,
                Intent(Intent.ACTION_WEB_SEARCH).putExtra(android.app.SearchManager.QUERY, a.query),
                Intent(Intent.ACTION_VIEW, Uri.parse("https://www.google.com/search?q=" + Uri.encode(a.query))))
        }
    }

    private fun startAny(c: Context, vararg intents: Intent) {
        for (i in intents) try { c.startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); return } catch (_: Exception) {}
    }

    private fun torch(c: Context, on: Boolean) {
        try {
            val cm = c.getSystemService(CameraManager::class.java)
            val id = cm.cameraIdList.firstOrNull { cm.getCameraCharacteristics(it).get(CameraCharacteristics.FLASH_INFO_AVAILABLE) == true } ?: return
            cm.setTorchMode(id, on)
        } catch (_: Exception) {}
    }

    private fun call(c: Context, name: String) {
        val num = lookupNumber(c, name)
        if (num == null) {
            if (c.checkSelfPermission(Manifest.permission.READ_CONTACTS) != PackageManager.PERMISSION_GRANTED) home.get()?.askPermission(Manifest.permission.READ_CONTACTS)
            startAny(c, Intent(Intent.ACTION_DIAL))
            return
        }
        val tel = Uri.parse("tel:" + Uri.encode(num))
        if (c.checkSelfPermission(Manifest.permission.CALL_PHONE) == PackageManager.PERMISSION_GRANTED) startAny(c, Intent(Intent.ACTION_CALL, tel), Intent(Intent.ACTION_DIAL, tel))
        else startAny(c, Intent(Intent.ACTION_DIAL, tel))
    }

    private fun lookupNumber(c: Context, name: String): String? {
        if (c.checkSelfPermission(Manifest.permission.READ_CONTACTS) != PackageManager.PERMISSION_GRANTED) return null
        for (q in listOf(name, name.split(" ").first()).distinct()) try {
            c.contentResolver.query(
                Uri.withAppendedPath(ContactsContract.CommonDataKinds.Phone.CONTENT_FILTER_URI, Uri.encode(q)),
                arrayOf(ContactsContract.CommonDataKinds.Phone.NUMBER), null, null, null,
            )?.use { cur -> if (cur.moveToFirst()) return cur.getString(0) }
        } catch (_: Exception) {}
        return null
    }

    // ---------------------------------------------------------------- Kugel

    private var bubbleInApp = false

    private fun setState(s: State, text: String?) {
        state = s
        orb?.mode = when (s) { State.LISTEN -> JarvisOrb.Mode.LISTEN; State.THINK -> JarvisOrb.Mode.THINK; State.SPEAK -> JarvisOrb.Mode.SPEAK; State.OFF -> JarvisOrb.Mode.IDLE }
        if (text != null) caption?.text = text
    }

    @SuppressLint("ClickableViewAccessibility")
    private fun showBubble(ctx: Context, host: HomeActivity?): Boolean {
        if (bubble != null) return true
        val overlayOk = Settings.canDrawOverlays(ctx)
        if (!overlayOk && host == null) return false
        val base: Context = if (overlayOk) ctx.applicationContext else host!!
        val t = NordTheme.current(base)
        val col = LinearLayout(base).apply { orientation = LinearLayout.VERTICAL; gravity = Gravity.CENTER_HORIZONTAL }
        val o = JarvisOrb(base).apply { accent = t.accent; mode = JarvisOrb.Mode.LISTEN }
        // antippen = Jarvis still und weg
        o.setOnClickListener { it.haptic(); end() }
        col.addView(o, LinearLayout.LayoutParams(Nord.dpi(base, 120), Nord.dpi(base, 120)))
        val cap = TextView(base).apply {
            setTextColor(0xFFFFFFFF.toInt()); textSize = 15f; gravity = Gravity.CENTER
            maxLines = 3; ellipsize = TextUtils.TruncateAt.END
            background = Nord.glass(base, 18f, 2)
            setPadding(Nord.dpi(base, 14), Nord.dpi(base, 8), Nord.dpi(base, 14), Nord.dpi(base, 8))
            maxWidth = Nord.dpi(base, 320)
        }
        col.addView(cap, LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT))
        val lp = WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT, WindowManager.LayoutParams.WRAP_CONTENT,
            if (overlayOk) WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY else WindowManager.LayoutParams.TYPE_APPLICATION,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL,
            PixelFormat.TRANSLUCENT,
        ).apply { gravity = Gravity.TOP or Gravity.CENTER_HORIZONTAL; y = Nord.dpi(base, 64) }
        val wm = base.getSystemService(WindowManager::class.java)
        return try {
            wm.addView(col, lp)
            bubble = col; orb = o; caption = cap; bubbleWm = wm; bubbleInApp = !overlayOk
            col.alpha = 0f; col.scaleX = 0.7f; col.scaleY = 0.7f
            col.animate().alpha(1f).scaleX(1f).scaleY(1f).setDuration(220).start()
            true
        } catch (_: Exception) { false }
    }

    private fun hideBubble() {
        val b = bubble ?: return
        val wm = bubbleWm
        bubble = null; orb = null; caption = null; bubbleWm = null
        b.animate().alpha(0f).scaleX(0.7f).scaleY(0.7f).setDuration(180).withEndAction {
            try { wm?.removeView(b) } catch (_: Exception) {}
        }.start()
    }

    // ---------------------------------------------------------------- Ton

    /** Musik leiser, solange Jarvis zuhört und spricht */
    private fun grabAudio() {
        val c = app ?: return
        try {
            val r = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
                .setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ASSISTANT).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
                .build()
            c.getSystemService(AudioManager::class.java).requestAudioFocus(r); focus = r
        } catch (_: Exception) {}
    }

    private fun releaseAudio() {
        val c = app ?: return
        focus?.let { try { c.getSystemService(AudioManager::class.java).abandonAudioFocusRequest(it) } catch (_: Exception) {} }
        focus = null
    }

    internal fun captionForTest(): String? = caption?.text?.toString()
    internal fun bubbleForTest(): View? = bubble
}
