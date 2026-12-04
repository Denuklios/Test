package de.drehfoto

import android.Manifest
import android.annotation.SuppressLint
import android.app.AlertDialog
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RectF
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.hardware.camera2.CaptureRequest
import android.media.MediaActionSound
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.view.Gravity
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.camera.camera2.interop.Camera2CameraControl
import androidx.camera.camera2.interop.CaptureRequestOptions
import androidx.camera.camera2.interop.ExperimentalCamera2Interop
import androidx.camera.core.AspectRatio
import androidx.camera.core.Camera
import androidx.camera.core.CameraSelector
import androidx.camera.core.FocusMeteringAction
import androidx.camera.core.ImageCapture
import androidx.camera.core.ImageCaptureException
import androidx.camera.core.Preview
import androidx.camera.core.resolutionselector.AspectRatioStrategy
import androidx.camera.core.resolutionselector.ResolutionSelector
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.video.FileOutputOptions
import androidx.camera.video.Quality
import androidx.camera.video.QualitySelector
import androidx.camera.video.FallbackStrategy
import androidx.camera.video.Recorder
import androidx.camera.video.Recording
import androidx.camera.video.VideoCapture
import androidx.camera.video.VideoRecordEvent
import androidx.camera.view.PreviewView
import de.drehfoto.Ui.button
import de.drehfoto.Ui.dp
import de.drehfoto.Ui.hbox
import de.drehfoto.Ui.rounded
import de.drehfoto.Ui.rowButton
import de.drehfoto.Ui.text
import de.drehfoto.Ui.vbox
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.concurrent.Executors
import kotlin.math.abs
import kotlin.math.min

/**
 * Aufnahme rundherum. Drei Arten:
 *  - Herumlaufen: der Lagesensor merkt, wie weit du um den Gegenstand gegangen bist, und löst automatisch aus
 *  - Drehteller von Hand: Handy steht still, du drehst weiter – sobald das Bild wieder ruhig ist, wird fotografiert
 *  - Drehteller mit Motor: Video einer Umdrehung, die App merkt selbst, wann die Runde voll ist, und holt die Bilder heraus
 */
@androidx.annotation.OptIn(ExperimentalCamera2Interop::class)
class CaptureActivity : ComponentActivity(), SensorEventListener {

    companion object { const val WORK = "_aufnahme" }

    private val prefs by lazy { Prefs(this) }
    private var modus = Modus.LAUFEN
    private var count = 36
    private val step get() = 360.0 / count

    private lateinit var preview: PreviewView
    private lateinit var overlay: Overlay
    private lateinit var status: TextView
    private lateinit var hint: TextView
    private lateinit var shutter: TextView
    private lateinit var undoBtn: View
    private lateinit var doneBtn: View
    private lateinit var setupBar: LinearLayout
    private lateinit var modeRow: LinearLayout
    private lateinit var countRow: LinearLayout

    private var provider: ProcessCameraProvider? = null
    private var camera: Camera? = null
    private var imageCapture: ImageCapture? = null
    private var videoCapture: VideoCapture<Recorder>? = null
    private var recording: Recording? = null

    private val exec = Executors.newSingleThreadExecutor()
    private val main = Handler(Looper.getMainLooper())
    private val sound by lazy { MediaActionSound().apply { load(MediaActionSound.SHUTTER_CLICK) } }

    private var ring = 0              // 0 = erste Runde, 1 = zweite (von schräg oben)
    private val rings = mutableListOf<Int>()
    private var shots = 0             // Fotos in der aktuellen Runde
    private var running = false
    private var busy = false

    // Herumlaufen
    private var sensors: SensorManager? = null
    private var yaw = Double.NaN
    private var pitch = 0.0
    private var lastYaw = Double.NaN
    private var total = 0.0
    private var startPitch = Double.NaN

    // Drehteller von Hand
    private var lastSig: IntArray? = null
    private var shotSig: IntArray? = null
    private var moved = false
    private var lastMove = 0L

    // Drehteller mit Motor
    private var recStart = 0L
    private var refSig: IntArray? = null
    private var refT = 0L
    private var maxD = 0.0
    private var minD = Double.MAX_VALUE
    private var minT = 0L
    private var candidate = false
    private var periodMs = 0L
    private val videoFile by lazy { File(cacheDir, "drehteller.mp4") }

    private fun work() = Store.dir(this, WORK)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        modus = runCatching { Modus.valueOf(prefs.modus) }.getOrDefault(Modus.LAUFEN)
        count = prefs.count
        work().deleteRecursively(); work().mkdirs()
        buildUi()
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (shots == 0 && rings.isEmpty() && !running) { finish(); return }
                AlertDialog.Builder(this@CaptureActivity).setTitle("Aufnahme verwerfen?")
                    .setPositiveButton("Verwerfen") { _, _ -> stopAll(); work().deleteRecursively(); finish() }
                    .setNegativeButton("Weiter fotografieren", null).show()
            }
        })
        if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) startCamera()
        else requestPermissions(arrayOf(Manifest.permission.CAMERA), 1)
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (grantResults.firstOrNull() == PackageManager.PERMISSION_GRANTED) startCamera()
        else { Toast.makeText(this, "Ohne Kamera-Erlaubnis geht es nicht", Toast.LENGTH_LONG).show(); finish() }
    }

    // ---------------------------------------------------------------- Oberfläche

    @SuppressLint("ClickableViewAccessibility")
    private fun buildUi() {
        val root = vbox().apply { setBackgroundColor(Color.BLACK) }
        val w = resources.displayMetrics.widthPixels
        val h = resources.displayMetrics.heightPixels
        val camH = min(w * 4 / 3, h - dp(250))
        val camW = camH * 3 / 4

        val camBox = FrameLayout(this)
        preview = PreviewView(this).apply {
            implementationMode = PreviewView.ImplementationMode.COMPATIBLE
            scaleType = PreviewView.ScaleType.FIT_CENTER
        }
        camBox.addView(preview, FrameLayout.LayoutParams(camW, camH))
        overlay = Overlay(this)
        camBox.addView(overlay, FrameLayout.LayoutParams(camW, camH))

        // Auswahl oben (nur vor dem Start sichtbar)
        setupBar = vbox(6)
        modeRow = hbox(); countRow = hbox()
        setupBar.addView(modeRow); setupBar.addView(countRow)
        camBox.addView(setupBar, FrameLayout.LayoutParams(camW, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.TOP))
        root.addView(camBox, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, camH).apply { gravity = Gravity.CENTER_HORIZONTAL })
        camBox.layoutParams = (camBox.layoutParams as LinearLayout.LayoutParams).apply { width = camW }

        preview.setOnTouchListener { v, e ->
            if (e.action == MotionEvent.ACTION_UP) {
                val pt = preview.meteringPointFactory.createPoint(e.x, e.y)
                camera?.cameraControl?.startFocusAndMetering(
                    FocusMeteringAction.Builder(pt, FocusMeteringAction.FLAG_AF).disableAutoCancel().build(),
                )
                overlay.focus(e.x, e.y)
                v.performClick()
            }
            true
        }

        val ctrl = vbox(14)
        status = text("", 20f, Ui.TEXT, bold = true).apply { gravity = Gravity.CENTER }
        hint = text("", 14f, Ui.MUTED).apply { gravity = Gravity.CENTER }
        ctrl.addView(status); ctrl.addView(hint)

        val row = hbox().apply { gravity = Gravity.CENTER; setPadding(0, dp(12), 0, 0) }
        undoBtn = text("↶\nZurück", 13f, Ui.TEXT).apply {
            gravity = Gravity.CENTER; setPadding(dp(8), dp(8), dp(8), dp(8)); setOnClickListener { undo() }
        }
        shutter = TextView(this).apply {
            gravity = Gravity.CENTER; textSize = 15f; setTextColor(Ui.BG)
            typeface = android.graphics.Typeface.DEFAULT_BOLD
            background = rounded(Ui.ACCENT, dp(40).toFloat(), dp(4), Color.WHITE)
            setOnClickListener { onShutter() }
        }
        doneBtn = text("✓\nFertig", 13f, Ui.TEXT).apply {
            gravity = Gravity.CENTER; setPadding(dp(8), dp(8), dp(8), dp(8)); setOnClickListener { finishEarly() }
        }
        row.addView(undoBtn, LinearLayout.LayoutParams(dp(80), dp(80)))
        row.addView(shutter, LinearLayout.LayoutParams(dp(80), dp(80)).apply { marginStart = dp(24); marginEnd = dp(24) })
        row.addView(doneBtn, LinearLayout.LayoutParams(dp(80), dp(80)))
        ctrl.addView(row)
        root.addView(ctrl, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f))
        setContentView(root)
        refreshSetup()
        refresh()
    }

    private fun chip(label: String, on: Boolean, click: () -> Unit) = text(label, 13f, if (on) Ui.BG else Ui.TEXT).apply {
        gravity = Gravity.CENTER
        background = rounded(if (on) Ui.ACCENT else 0xAA1A2233.toInt(), dp(14).toFloat())
        setPadding(dp(8), dp(7), dp(8), dp(7))
        setOnClickListener { click() }
        layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f).apply { setMargins(dp(3), dp(3), dp(3), dp(3)) }
    }

    private fun refreshSetup() {
        modeRow.removeAllViews(); countRow.removeAllViews()
        for (m in Modus.entries) modeRow.addView(chip(m.kurz, m == modus) {
            if (m != modus) {
                modus = m; prefs.modus = m.name; refreshSetup(); bindCamera()
                if (m == Modus.LAUFEN) startSensors() else sensors?.unregisterListener(this)
                refresh()
            }
        })
        for (c in listOf(24, 36, 48, 72)) countRow.addView(chip("$c Bilder", c == count) {
            count = c; prefs.count = c; refreshSetup(); refresh()
        })
        setupBar.visibility = if (running || shots > 0 || rings.isNotEmpty()) View.GONE else View.VISIBLE
    }

    private fun refresh() {
        setupBar.visibility = if (running || shots > 0 || rings.isNotEmpty()) View.GONE else View.VISIBLE
        val ringTxt = if (ring == 1) " · 2. Runde" else ""
        when {
            !running -> {
                status.text = if (ring == 1) "2. Runde: Handy etwas höher, schräg von oben" else modus.titel
                hint.text = when (modus) {
                    Modus.LAUFEN -> "Gegenstand in das helle Quadrat. Start drücken und dann langsam einmal rundherum gehen – " +
                        "Abstand und Höhe gleich halten. Die App löst alle ${"%.0f".format(step)}° von selbst aus."
                    Modus.HAND -> "Handy fest hinstellen (Stativ). Start drücken, dann den Teller jeweils um ${"%.0f".format(step)}° " +
                        "weiterdrehen und loslassen – sobald das Bild ruhig ist, wird fotografiert."
                    Modus.MOTOR -> "Handy fest hinstellen, Drehteller einschalten, dann Start. Die App filmt und merkt selbst, " +
                        "wann eine Runde voll ist. Daraus werden $count Bilder."
                }
                shutter.text = "START"
                undoBtn.visibility = View.INVISIBLE
                doneBtn.visibility = View.INVISIBLE
            }
            modus == Modus.MOTOR -> {
                val sec = (SystemClock.elapsedRealtime() - recStart) / 1000
                status.text = "● Aufnahme ${sec} s$ringTxt"
                hint.text = if (refSig == null) "Startbild wird gemerkt …"
                else "Stoppt automatisch nach einer vollen Runde. Oder selbst stoppen, wenn der Gegenstand wieder wie am Anfang steht."
                shutter.text = "STOPP"
                undoBtn.visibility = View.INVISIBLE
                doneBtn.visibility = View.INVISIBLE
            }
            else -> {
                status.text = "Foto $shots von $count$ringTxt"
                hint.text = when (modus) {
                    Modus.LAUFEN -> if (yaw.isNaN()) "Kein Lagesensor – bitte bei jedem Schritt selbst auslösen (Knopf oder Lautstärketaste)."
                    else {
                        val tilt = if (startPitch.isNaN()) 0.0 else Math.toDegrees(pitch - startPitch)
                        val turned = abs(total)
                        "Gedreht: ${"%.0f".format(turned)}° – weiter gehen" +
                            if (abs(tilt) > 6) "\nNeigung ${"%+.0f".format(tilt)}° – wie beim ersten Foto halten" else ""
                    }
                    Modus.HAND -> "Teller um ${"%.0f".format(step)}° weiterdrehen und loslassen. Das blasse Bild zeigt das letzte Foto."
                    Modus.MOTOR -> ""
                }
                shutter.text = "📷"
                shutter.textSize = 26f
                undoBtn.visibility = if (shots > 1) View.VISIBLE else View.INVISIBLE
                doneBtn.visibility = if (shots >= 8) View.VISIBLE else View.INVISIBLE
            }
        }
        if (shutter.text != "📷") shutter.textSize = 15f
        overlay.count = count
        overlay.shots = shots
        overlay.angle = when {
            modus == Modus.LAUFEN && running -> abs(total)
            modus == Modus.MOTOR && running && periodMs == 0L && refSig != null -> -1.0
            else -> shots * step
        }
        overlay.warnTilt = modus == Modus.LAUFEN && running && !yaw.isNaN() && !startPitch.isNaN() && abs(Math.toDegrees(pitch - startPitch)) > 6
        overlay.invalidate()
    }

    // ---------------------------------------------------------------- Kamera

    private fun startCamera() {
        val f = ProcessCameraProvider.getInstance(this)
        f.addListener({
            provider = f.get()
            bindCamera()
        }, mainExecutor)
    }

    private fun bindCamera() {
        val p = provider ?: return
        p.unbindAll()
        val rs = ResolutionSelector.Builder().setAspectRatioStrategy(AspectRatioStrategy.RATIO_4_3_FALLBACK_AUTO_STRATEGY).build()
        val pv = Preview.Builder().setResolutionSelector(rs).build().also { it.surfaceProvider = preview.surfaceProvider }
        try {
            if (modus == Modus.MOTOR) {
                val rec = Recorder.Builder()
                    .setQualitySelector(QualitySelector.from(Quality.FHD, FallbackStrategy.lowerQualityOrHigherThan(Quality.HD)))
                    .setAspectRatio(AspectRatio.RATIO_4_3)
                    .build()
                videoCapture = VideoCapture.withOutput(rec)
                imageCapture = null
                camera = p.bindToLifecycle(this, CameraSelector.DEFAULT_BACK_CAMERA, pv, videoCapture)
            } else {
                imageCapture = ImageCapture.Builder()
                    .setResolutionSelector(rs)
                    .setCaptureMode(ImageCapture.CAPTURE_MODE_MINIMIZE_LATENCY)
                    .build()
                videoCapture = null
                camera = p.bindToLifecycle(this, CameraSelector.DEFAULT_BACK_CAMERA, pv, imageCapture)
            }
            if (shots > 0 || ring > 0) lockExposure(true)
        } catch (e: Exception) {
            status.text = "Kamera-Fehler"
            hint.text = e.message ?: e.toString()
        }
    }

    /** Belichtung und Weißabgleich festhalten, damit alle Bilder gleich hell sind. */
    private fun lockExposure(on: Boolean) {
        val c = camera ?: return
        try {
            Camera2CameraControl.from(c.cameraControl).captureRequestOptions = CaptureRequestOptions.Builder()
                .setCaptureRequestOption(CaptureRequest.CONTROL_AE_LOCK, on)
                .setCaptureRequestOption(CaptureRequest.CONTROL_AWB_LOCK, on)
                .build()
        } catch (_: Exception) {}
    }

    // ---------------------------------------------------------------- Ablauf

    override fun onKeyDown(keyCode: Int, event: KeyEvent?): Boolean {
        if (keyCode == KeyEvent.KEYCODE_VOLUME_UP || keyCode == KeyEvent.KEYCODE_VOLUME_DOWN) {
            if (event?.repeatCount == 0) onShutter()
            return true
        }
        return super.onKeyDown(keyCode, event)
    }

    private fun onShutter() {
        if (!running) { start(); return }
        when (modus) {
            Modus.MOTOR -> stopRecording(manual = true)
            else -> if (!busy && shots < count) takePhoto()
        }
    }

    private fun start() {
        if (camera == null) return
        running = true
        shots = 0
        work().listFiles()?.filter { it.name.startsWith("r${ring}_") }?.forEach { it.delete() }
        when (modus) {
            Modus.LAUFEN -> {
                total = 0.0; lastYaw = Double.NaN
                startSensors()
                startPitch = if (yaw.isNaN()) Double.NaN else pitch
                takePhoto()
            }
            Modus.HAND -> {
                lastSig = null; moved = false
                takePhoto()
                main.postDelayed(handLoop, 300)
            }
            Modus.MOTOR -> startRecording()
        }
        refresh()
    }

    private fun takePhoto() {
        val ic = imageCapture ?: return
        if (busy) return
        busy = true
        val idx = shots
        val tmp = File(cacheDir, "shot_$idx.jpg")
        sound.play(MediaActionSound.SHUTTER_CLICK)
        overlay.flash()
        ic.takePicture(ImageCapture.OutputFileOptions.Builder(tmp).build(), exec, object : ImageCapture.OnImageSavedCallback {
            override fun onImageSaved(r: ImageCapture.OutputFileResults) {
                try {
                    val bmp = Bilder.processPhoto(tmp, Store.frame(this@CaptureActivity, WORK, ring, idx))
                    val ghost = Bitmap.createScaledBitmap(bmp, 480, 480, true)
                    bmp.recycle()
                    runOnUiThread { photoDone(idx, ghost) }
                } catch (e: Exception) { runOnUiThread { busy = false; toast("Foto fehlgeschlagen: ${e.message}") } }
            }
            override fun onError(e: ImageCaptureException) {
                runOnUiThread { busy = false; toast("Foto fehlgeschlagen: ${e.message}") }
            }
        })
    }

    private fun photoDone(idx: Int, ghost: Bitmap) {
        busy = false
        if (!running) return
        shots = idx + 1
        if (idx == 0) { lockExposure(true); overlay.first = ghost }
        overlay.ghost = ghost
        shotSig = runCatching { Bilder.signature(ghost) }.getOrNull()
        moved = false
        refresh()
        if (shots >= count) ringDone()
    }

    private fun undo() {
        if (busy || shots <= 1) return
        shots--
        Store.frame(this, WORK, ring, shots).delete()
        overlay.ghost = Bilder.loadScaled(Store.frame(this, WORK, ring, shots - 1), 480)
        shotSig = overlay.ghost?.let { Bilder.signature(it) }
        if (modus == Modus.LAUFEN) toast("Letztes Foto gelöscht – geh etwas zurück, es wird neu ausgelöst")
        refresh()
    }

    private fun finishEarly() {
        if (shots < 8) return
        AlertDialog.Builder(this).setTitle("Mit $shots Bildern abschließen?")
            .setMessage("Die Runde ist noch nicht ganz voll. Die Drehung wird dann etwas ruckeliger.")
            .setPositiveButton("Abschließen") { _, _ -> ringDone() }
            .setNegativeButton("Weiter", null).show()
    }

    private fun ringDone() {
        val n = shots
        stopAll()
        running = false
        lockExposure(ring == 0)   // für die 2. Runde gleiche Belichtung behalten
        if (rings.size > ring) rings[ring] = n else rings.add(n)
        refresh()
        val b = AlertDialog.Builder(this).setTitle(if (ring == 0) "Runde fertig – $n Bilder" else "Zweite Runde fertig – $n Bilder")
            .setCancelable(false)
            .setPositiveButton("Speichern") { _, _ -> askName() }
        if (ring == 0) b.setMessage("Optional: eine zweite Runde schräg von oben – dann kann man auf der Website auch von oben draufschauen.")
            .setNeutralButton("2. Runde von oben") { _, _ -> ring = 1; shots = 0; overlay.ghost = null; refresh() }
        b.setNegativeButton("Runde wiederholen") { _, _ ->
            rings.removeAt(ring); shots = 0; overlay.ghost = null; overlay.first = null
            if (ring == 0) lockExposure(false)
            refresh(); refreshSetup()
        }
        b.show()
    }

    private fun askName() {
        val et = EditText(this).apply {
            hint = "z. B. Teddy blau"
            setText("Objekt " + SimpleDateFormat("d.M. HH:mm", Locale.GERMANY).format(Date()))
            selectAll()
        }
        AlertDialog.Builder(this).setTitle("Wie heißt der Gegenstand?")
            .setView(FrameLayout(this).apply { setPadding(dp(20), dp(8), dp(20), 0); addView(et) })
            .setCancelable(false)
            .setPositiveButton("Speichern") { _, _ -> save(et.text.toString().trim().ifEmpty { "Objekt" }) }
            .show()
    }

    private fun save(name: String) {
        val id = Store.newId(name)
        val target = Store.dir(this, id)
        val d = work()
        File(d, "meta.json").delete()
        if (!d.renameTo(target)) { d.copyRecursively(target, true); d.deleteRecursively() }
        val o = Obj(id, name, System.currentTimeMillis(), rings.toMutableList(), modus.name)
        Store.save(this, o)
        startActivity(Intent(this, ViewerActivity::class.java).putExtra("id", id).putExtra("upload", true))
        finish()
    }

    private fun stopAll() {
        main.removeCallbacks(handLoop)
        main.removeCallbacks(motorLoop)
        sensors?.unregisterListener(this)
        recording?.stop(); recording = null
    }

    override fun onPause() {
        super.onPause()
        sensors?.unregisterListener(this)
    }

    override fun onResume() {
        super.onResume()
        if (modus == Modus.LAUFEN) startSensors()
    }

    override fun onDestroy() {
        stopAll()
        exec.shutdown()
        super.onDestroy()
    }

    private fun toast(s: String) = Toast.makeText(this, s, Toast.LENGTH_LONG).show()

    // ---------------------------------------------------------------- Herumlaufen (Lagesensor)

    private fun startSensors() {
        val sm = sensors ?: getSystemService(SensorManager::class.java).also { sensors = it }
        val s = sm.getDefaultSensor(Sensor.TYPE_GAME_ROTATION_VECTOR) ?: sm.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR)
        if (s != null) sm.registerListener(this, s, SensorManager.SENSOR_DELAY_GAME)
    }

    private val rot = FloatArray(9)
    private val remap = FloatArray(9)
    private val ori = FloatArray(3)

    override fun onSensorChanged(e: SensorEvent) {
        SensorManager.getRotationMatrixFromVector(rot, e.values)
        // Handy hochkant, Kamera zeigt nach vorn
        SensorManager.remapCoordinateSystem(rot, SensorManager.AXIS_X, SensorManager.AXIS_Z, remap)
        SensorManager.getOrientation(remap, ori)
        yaw = ori[0].toDouble()
        pitch = ori[1].toDouble()
        if (!running || modus != Modus.LAUFEN) return
        if (startPitch.isNaN()) startPitch = pitch
        if (!lastYaw.isNaN()) {
            var d = Math.toDegrees(yaw - lastYaw)
            while (d > 180) d -= 360
            while (d < -180) d += 360
            total += d
        }
        lastYaw = yaw
        // nächstes Ziel erreicht? (auch, wenn man zu schnell war und eins übersprungen hat)
        if (!busy && shots in 1 until count && abs(total) >= shots * step - 1.0) takePhoto()
        refresh()
    }

    override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) {}

    // ---------------------------------------------------------------- Drehteller von Hand (Bild beruhigt sich → Foto)

    private val handLoop = object : Runnable {
        override fun run() {
            if (!running || modus != Modus.HAND) return
            val b = preview.bitmap
            if (b != null && !busy && shots < count) {
                val sig = Bilder.signature(squareOf(b))
                val prev = lastSig
                lastSig = sig
                if (prev != null) {
                    val d = Bilder.diff(sig, prev)
                    val now = SystemClock.elapsedRealtime()
                    if (d > 3.5) { moved = true; lastMove = now }
                    else if (d > 1.2) lastMove = now
                    val changed = shotSig?.let { Bilder.diff(sig, it) > 2.0 } ?: true
                    if (moved && changed && now - lastMove > 700) takePhoto()
                }
            }
            main.postDelayed(this, 150)
        }
    }

    /** Das helle Quadrat aus dem Vorschaubild */
    private fun squareOf(b: Bitmap): Bitmap {
        val s = min(b.width, b.height)
        return Bitmap.createBitmap(b, (b.width - s) / 2, (b.height - s) / 2, s, s)
    }

    // ---------------------------------------------------------------- Drehteller mit Motor (Video)

    @SuppressLint("MissingPermission")
    private fun startRecording() {
        val vc = videoCapture ?: return
        videoFile.delete()
        refSig = null; maxD = 0.0; minD = Double.MAX_VALUE; candidate = false; periodMs = 0
        lockExposure(true)
        recording = vc.output.prepareRecording(this, FileOutputOptions.Builder(videoFile).build())
            .start(mainExecutor) { ev ->
                when (ev) {
                    is VideoRecordEvent.Start -> { recStart = SystemClock.elapsedRealtime(); main.postDelayed(motorLoop, 150) }
                    is VideoRecordEvent.Finalize -> {
                        main.removeCallbacks(motorLoop)
                        if (ev.hasError() && ev.error != VideoRecordEvent.Finalize.ERROR_NONE && !videoFile.exists()) {
                            running = false; refresh(); toast("Video-Fehler: ${ev.cause?.message ?: ev.error}")
                        } else extract()
                    }
                }
            }
    }

    private val motorLoop = object : Runnable {
        override fun run() {
            if (!running || recording == null) return
            val t = SystemClock.elapsedRealtime() - recStart
            val b = preview.bitmap
            if (b != null) {
                val sq = squareOf(b)
                val sig = Bilder.signature(sq)
                val ref = refSig
                if (ref == null) {
                    if (t >= 600) {
                        refSig = sig; refT = t
                        overlay.first = Bitmap.createScaledBitmap(sq, 480, 480, true)
                        overlay.ghost = overlay.first
                    }
                } else {
                    val d = Bilder.diff(sig, ref)
                    if (d > maxD) maxD = d
                    val since = t - refT
                    // Runde voll: Bild sieht wieder fast aus wie am Anfang
                    // sehr ähnlich wie das Startbild (eine halbe Runde sieht nie so gleich aus)
                    if (since > 4000 && maxD > 5 && d < maxOf(1.5, maxD * 0.15)) {
                        candidate = true
                        if (d < minD) { minD = d; minT = t }
                    }
                    if (candidate && (d > minD + maxOf(1.0, maxD * 0.08) || t - minT > 1500)) {
                        periodMs = minT - refT
                        stopRecording(manual = false)
                        return
                    }
                    if (since > 180_000) { stopRecording(manual = true); return }
                }
            }
            refresh()
            main.postDelayed(this, 120)
        }
    }

    private fun stopRecording(manual: Boolean) {
        if (recording == null) return
        if (refSig == null) { toast("Noch zu kurz"); return }
        if (manual) periodMs = SystemClock.elapsedRealtime() - recStart - refT
        main.removeCallbacks(motorLoop)
        status.text = "Bilder werden aus dem Video geholt …"
        hint.text = ""
        recording?.stop(); recording = null
    }

    private fun extract() {
        val start = refT
        val period = periodMs
        if (period < 2000) { running = false; refresh(); toast("Die Runde war zu kurz – bitte nochmal"); return }
        busy = true
        Thread {
            try {
                Bilder.extractFrames(videoFile, start, period, count, { Store.frame(this, WORK, ring, it) }) { n ->
                    runOnUiThread { status.text = "Bild $n von $count wird gespeichert …"; overlay.shots = n; overlay.angle = n * step; overlay.invalidate() }
                }
                videoFile.delete()
                runOnUiThread {
                    busy = false
                    shots = count
                    overlay.ghost = null
                    ringDone()
                }
            } catch (e: Exception) {
                runOnUiThread { busy = false; running = false; refresh(); toast("Fehler beim Auswerten: ${e.message}") }
            }
        }.start()
    }

    // ---------------------------------------------------------------- Overlay

    /** Helles Quadrat, blasses Vorgängerbild, Fortschrittsrad */
    class Overlay(ctx: Context) : View(ctx) {
        var ghost: Bitmap? = null
        var first: Bitmap? = null
        var count = 36
        var shots = 0
        var angle = 0.0
        var warnTilt = false
        private var flashUntil = 0L
        private var focusX = -1f; private var focusY = -1f; private var focusUntil = 0L
        private val dim = Paint().apply { color = 0x99000000.toInt() }
        private val frame = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.STROKE; color = Color.WHITE; strokeWidth = 3f }
        private val grid = Paint().apply { color = 0x33FFFFFF; strokeWidth = 1.5f }
        private val ghostP = Paint(Paint.FILTER_BITMAP_FLAG).apply { alpha = 90 }
        private val tick = Paint(Paint.ANTI_ALIAS_FLAG).apply { strokeWidth = 5f; strokeCap = Paint.Cap.ROUND }
        private val ptr = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.WHITE; strokeWidth = 6f; strokeCap = Paint.Cap.ROUND }
        private val bgCircle = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = 0x88000000.toInt() }

        fun flash() { flashUntil = SystemClock.uptimeMillis() + 120; invalidate(); postDelayed({ invalidate() }, 130) }
        fun focus(x: Float, y: Float) { focusX = x; focusY = y; focusUntil = SystemClock.uptimeMillis() + 900; invalidate(); postDelayed({ invalidate() }, 950) }

        override fun onDraw(c: Canvas) {
            val w = width.toFloat(); val h = height.toFloat()
            val s = min(w, h)
            val top = (h - s) / 2; val left = (w - s) / 2
            val sq = RectF(left, top, left + s, top + s)
            c.drawRect(0f, 0f, w, top, dim)
            c.drawRect(0f, sq.bottom, w, h, dim)
            ghost?.let { c.drawBitmap(it, null, sq, ghostP) }
            for (i in 1..2) {
                c.drawLine(left + s * i / 3, top, left + s * i / 3, top + s, grid)
                c.drawLine(left, top + s * i / 3, left + s, top + s * i / 3, grid)
            }
            frame.color = if (warnTilt) Ui.WARN else Color.WHITE
            c.drawRect(sq, frame)

            // Fortschrittsrad unten rechts im Quadrat
            val r = s * 0.11f
            val cx = sq.right - r - 16; val cy = sq.bottom - r - 16
            c.drawCircle(cx, cy, r + 10, bgCircle)
            for (i in 0 until count) {
                val a = Math.toRadians(i * 360.0 / count - 90)
                tick.color = if (i < shots) Ui.ACCENT else 0x66FFFFFF
                val r1 = r * 0.78f; val r2 = r
                c.drawLine(cx + (r1 * Math.cos(a)).toFloat(), cy + (r1 * Math.sin(a)).toFloat(),
                    cx + (r2 * Math.cos(a)).toFloat(), cy + (r2 * Math.sin(a)).toFloat(), tick)
            }
            if (angle >= 0) {
                val a = Math.toRadians(angle - 90)
                c.drawLine(cx, cy, cx + (r * 0.65f * Math.cos(a)).toFloat(), cy + (r * 0.65f * Math.sin(a)).toFloat(), ptr)
            }
            if (focusX >= 0 && SystemClock.uptimeMillis() < focusUntil) {
                frame.color = Ui.ACCENT; c.drawCircle(focusX, focusY, 50f, frame)
            }
            if (SystemClock.uptimeMillis() < flashUntil) c.drawColor(0x88FFFFFF.toInt())
        }
    }
}
