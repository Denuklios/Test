package de.nordlicht.os.apps

import android.Manifest
import android.annotation.SuppressLint
import android.content.ContentValues
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.ImageFormat
import android.graphics.SurfaceTexture
import android.hardware.camera2.CameraCaptureSession
import android.hardware.camera2.CameraCharacteristics
import android.hardware.camera2.CameraDevice
import android.hardware.camera2.CameraManager
import android.hardware.camera2.CaptureRequest
import android.media.ImageReader
import android.net.Uri
import android.os.Handler
import android.os.HandlerThread
import android.os.Looper
import android.provider.MediaStore
import android.util.Size
import android.view.Gravity
import android.view.OrientationEventListener
import android.view.Surface
import android.view.TextureView
import android.view.View
import android.widget.FrameLayout
import android.widget.ImageView
import de.nordlicht.os.*
import kotlin.math.abs

/** Kamera im Nordlicht-Stil (Camera2) – auch für „Foto aufnehmen“ aus anderen Apps */
class CameraActivity : NordActivity() {
    override val appTitle = "Kamera"
    override val showHeader = false
    override val skyDim = 1f

    private val cm by lazy { getSystemService(CameraManager::class.java) }
    private var device: CameraDevice? = null
    private var session: CameraCaptureSession? = null
    private var reader: ImageReader? = null
    private var thread: HandlerThread? = null
    private var bg: Handler? = null
    private val main = Handler(Looper.getMainLooper())
    private lateinit var tex: TextureView
    private var front = false
    private var flash = 0 // 0 aus, 1 auto, 2 an
    private var zoom = 1f
    private var sensorDeg = 90
    private var deviceDeg = 0
    private var orient: OrientationEventListener? = null
    private lateinit var thumb: ImageView
    private lateinit var flashBtn: GlyphView
    private lateinit var zoomBtn: android.widget.TextView
    private val capture get() = intent?.action == MediaStore.ACTION_IMAGE_CAPTURE
    private var lastUri: Uri? = null

    override fun build() {
        root.setBackgroundColor(0xFF000000.toInt())
        window.setBackgroundDrawable(android.graphics.drawable.ColorDrawable(0xFF000000.toInt()))
        tex = TextureView(this)
        body.addView(tex, flp(MATCH, MATCH, Gravity.TOP))
        // Bedienleiste
        val bar = hbox().apply { gravity = Gravity.CENTER_VERTICAL; setPadding(dpi(30), dpi(20), dpi(30), dpi(20)) }
        thumb = ImageView(this).apply {
            scaleType = ImageView.ScaleType.CENTER_CROP; background = Nord.glass(this@CameraActivity, 100f, 1); clipToOutline = true
            setOnClickListener { lastUri?.let { u -> startActivity(Intent(this@CameraActivity, GalleryActivity::class.java).setData(u)) } ?: startActivity(Intent(this@CameraActivity, GalleryActivity::class.java)) }
        }
        bar.addView(thumb, lp(dpi(54), dpi(54)))
        bar.addView(View(this), lp(0, 1, 1f))
        val shutter = object : View(this) {
            val p = android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG)
            override fun onDraw(c: android.graphics.Canvas) {
                val r = width / 2f
                p.style = android.graphics.Paint.Style.STROKE; p.strokeWidth = dpF(4f); p.color = 0xFFFFFFFF.toInt()
                c.drawCircle(r, r, r - dpF(3f), p)
                p.style = android.graphics.Paint.Style.FILL
                p.shader = android.graphics.RadialGradient(r, r * 0.8f, r, nt.accent, nt.accent2, android.graphics.Shader.TileMode.CLAMP)
                c.drawCircle(r, r, r - dpF(10f), p); p.shader = null
            }
        }.apply { setOnClickListener { haptic(); takePicture() }; pressable() }
        bar.addView(shutter, lp(dpi(84), dpi(84)))
        bar.addView(View(this), lp(0, 1, 1f))
        bar.addView(GlyphView(this, "drehen", Nord.TEXT).apply {
            background = Nord.glass(this@CameraActivity, 100f, 1); setPadding(dpi(14), dpi(14), dpi(14), dpi(14))
            setOnClickListener { haptic(); front = !front; restart() }
        }, lp(dpi(54), dpi(54)))
        body.addView(bar, flp(MATCH, WRAP, Gravity.BOTTOM))
        // oben: Blitz, Zoom, Zurück
        val top = hbox().apply { setPadding(dpi(16), 0, dpi(16), 0) }
        top.addView(GlyphView(this, "x", Nord.TEXT).apply { setPadding(dpi(12), dpi(12), dpi(12), dpi(12)); setOnClickListener { finish() } }, lp(dpi(48), dpi(48)))
        top.addView(View(this), lp(0, 1, 1f))
        zoomBtn = text("1×", 14f, Nord.TEXT, Nord.medium).apply {
            gravity = Gravity.CENTER; background = Nord.glass(this@CameraActivity, 100f, 1)
            setOnClickListener { haptic(); zoom = when (zoom) { 1f -> 2f; 2f -> 5f; else -> 1f }; text = "${zoom.toInt()}×"; preview() }
        }
        top.addView(zoomBtn, lp(dpi(48), dpi(48)).apply { marginEnd = dpi(10) })
        flashBtn = GlyphView(this, "licht", Nord.TEXT_FAINT).apply {
            background = Nord.glass(this@CameraActivity, 100f, 1); setPadding(dpi(12), dpi(12), dpi(12), dpi(12))
            setOnClickListener { haptic(); flash = (flash + 1) % 3; color = if (flash == 0) Nord.TEXT_FAINT else nt.accent; invalidate()
                this@CameraActivity.overlay.toast(listOf("Blitz aus", "Blitz automatisch", "Blitz an")[flash], 1200); preview() }
        }
        top.addView(flashBtn, lp(dpi(48), dpi(48)))
        body.addView(top, flp(MATCH, WRAP, Gravity.TOP).apply { topMargin = dpi(4) })
        orient = object : OrientationEventListener(this) {
            override fun onOrientationChanged(o: Int) { if (o != ORIENTATION_UNKNOWN) deviceDeg = ((o + 45) / 90 * 90) % 360 }
        }
    }

    override fun onInsets(top: Int, bottom: Int) {
        (body.getChildAt(1).layoutParams as FrameLayout.LayoutParams).bottomMargin = bottom + dpi(10)
        body.requestLayout()
    }

    override fun onResume() {
        super.onResume()
        status.visibility = View.GONE
        orient?.enable()
        needPermission(arrayOf(Manifest.permission.CAMERA), "Nordlicht braucht die Kamera, um Fotos zu machen.") { ok -> if (ok) start() else finish() }
    }

    override fun onPause() { stop(); orient?.disable(); super.onPause() }

    private fun restart() { stop(); start() }

    private fun start() {
        thread = HandlerThread("kamera").also { it.start() }; bg = Handler(thread!!.looper)
        if (tex.isAvailable) open() else tex.surfaceTextureListener = object : TextureView.SurfaceTextureListener {
            override fun onSurfaceTextureAvailable(s: SurfaceTexture, w: Int, h: Int) = open()
            override fun onSurfaceTextureSizeChanged(s: SurfaceTexture, w: Int, h: Int) {}
            override fun onSurfaceTextureDestroyed(s: SurfaceTexture) = true
            override fun onSurfaceTextureUpdated(s: SurfaceTexture) {}
        }
    }

    private fun stop() {
        try { session?.close() } catch (_: Exception) {}; session = null
        try { device?.close() } catch (_: Exception) {}; device = null
        try { reader?.close() } catch (_: Exception) {}; reader = null
        thread?.quitSafely(); thread = null; bg = null
    }

    @SuppressLint("MissingPermission")
    private fun open() {
        if (checkSelfPermission(Manifest.permission.CAMERA) != android.content.pm.PackageManager.PERMISSION_GRANTED) return
        val id = cm.cameraIdList.firstOrNull {
            cm.getCameraCharacteristics(it).get(CameraCharacteristics.LENS_FACING) == if (front) CameraCharacteristics.LENS_FACING_FRONT else CameraCharacteristics.LENS_FACING_BACK
        } ?: cm.cameraIdList.firstOrNull() ?: return
        val ch = cm.getCameraCharacteristics(id)
        sensorDeg = ch.get(CameraCharacteristics.SENSOR_ORIENTATION) ?: 90
        val map = ch.get(CameraCharacteristics.SCALER_STREAM_CONFIGURATION_MAP) ?: return
        fun r43(s: Size) = abs(s.width * 3 - s.height * 4) < s.width / 50
        val jpeg = map.getOutputSizes(ImageFormat.JPEG).filter { r43(it) }.maxByOrNull { it.width * it.height }
            ?: map.getOutputSizes(ImageFormat.JPEG).maxBy { it.width * it.height }
        val prev = map.getOutputSizes(SurfaceTexture::class.java).filter { r43(it) && it.width <= 1920 }.maxByOrNull { it.width }
            ?: map.getOutputSizes(SurfaceTexture::class.java).first()
        // Vorschau im Hochformat 3:4 einpassen
        main.post {
            val w = body.width
            tex.layoutParams = FrameLayout.LayoutParams(w, w * prev.width / prev.height, Gravity.TOP).apply { topMargin = dpi(60) }
        }
        reader = ImageReader.newInstance(jpeg.width, jpeg.height, ImageFormat.JPEG, 2).apply {
            setOnImageAvailableListener({ r ->
                val img = r.acquireLatestImage() ?: return@setOnImageAvailableListener
                val buf = img.planes[0].buffer; val bytes = ByteArray(buf.remaining()); buf.get(bytes); img.close()
                save(bytes)
            }, bg)
        }
        cm.openCamera(id, object : CameraDevice.StateCallback() {
            override fun onOpened(d: CameraDevice) {
                device = d
                val st = tex.surfaceTexture ?: return
                st.setDefaultBufferSize(prev.width, prev.height)
                val surf = Surface(st)
                @Suppress("DEPRECATION")
                d.createCaptureSession(listOf(surf, reader!!.surface), object : CameraCaptureSession.StateCallback() {
                    override fun onConfigured(s: CameraCaptureSession) { session = s; previewSurface = surf; preview() }
                    override fun onConfigureFailed(s: CameraCaptureSession) { main.post { overlay.toast("Kamera lässt sich nicht starten") } }
                }, bg)
            }
            override fun onDisconnected(d: CameraDevice) { d.close() }
            override fun onError(d: CameraDevice, e: Int) { d.close(); main.post { overlay.toast("Kamera belegt (Fehler $e)") } }
        }, bg)
    }

    private var previewSurface: Surface? = null

    private fun applyCommon(b: CaptureRequest.Builder) {
        b.set(CaptureRequest.CONTROL_AF_MODE, CaptureRequest.CONTROL_AF_MODE_CONTINUOUS_PICTURE)
        b.set(CaptureRequest.CONTROL_AE_MODE, when (flash) { 1 -> CaptureRequest.CONTROL_AE_MODE_ON_AUTO_FLASH; 2 -> CaptureRequest.CONTROL_AE_MODE_ON_ALWAYS_FLASH; else -> CaptureRequest.CONTROL_AE_MODE_ON })
        try { b.set(CaptureRequest.CONTROL_ZOOM_RATIO, zoom) } catch (_: Exception) {}
    }

    private fun preview() {
        val d = device ?: return; val s = session ?: return; val surf = previewSurface ?: return
        try {
            val b = d.createCaptureRequest(CameraDevice.TEMPLATE_PREVIEW)
            b.addTarget(surf); applyCommon(b)
            s.setRepeatingRequest(b.build(), null, bg)
        } catch (_: Exception) {}
    }

    private fun takePicture() {
        val d = device ?: return; val s = session ?: return
        try {
            val b = d.createCaptureRequest(CameraDevice.TEMPLATE_STILL_CAPTURE)
            b.addTarget(reader!!.surface); applyCommon(b)
            val deg = if (front) (sensorDeg - deviceDeg + 360) % 360 else (sensorDeg + deviceDeg) % 360
            b.set(CaptureRequest.JPEG_ORIENTATION, deg)
            b.set(CaptureRequest.JPEG_QUALITY, 94.toByte())
            s.capture(b.build(), null, bg)
            // Auslöse-Blitz
            val f = View(this).apply { setBackgroundColor(0xFFFFFFFF.toInt()) }
            root.addView(f, flp()); f.animate().alpha(0f).setDuration(250).withEndAction { root.removeView(f) }.start()
        } catch (_: Exception) { overlay.toast("Foto ging nicht") }
    }

    private fun save(bytes: ByteArray) {
        val out = if (capture) intent.getParcelableExtra(MediaStore.EXTRA_OUTPUT, Uri::class.java) else null
        if (capture && out == null) {
            // Aufrufer will nur ein kleines Bild zurück
            val bmp = BitmapFactory.decodeByteArray(bytes, 0, bytes.size, BitmapFactory.Options().apply { inSampleSize = 8 })
            main.post { setResult(RESULT_OK, Intent().putExtra("data", bmp)); finish() }
            return
        }
        try {
            val uri = out ?: contentResolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, ContentValues().apply {
                put(MediaStore.Images.Media.DISPLAY_NAME, "Nordlicht_" + java.text.SimpleDateFormat("yyyyMMdd_HHmmss", java.util.Locale.GERMAN).format(java.util.Date()) + ".jpg")
                put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg")
                put(MediaStore.Images.Media.RELATIVE_PATH, "DCIM/Nordlicht")
            })!!
            contentResolver.openOutputStream(uri)!!.use { it.write(bytes) }
            if (capture) { main.post { setResult(RESULT_OK); finish() }; return }
            lastUri = uri
            val small: Bitmap? = BitmapFactory.decodeByteArray(bytes, 0, bytes.size, BitmapFactory.Options().apply { inSampleSize = 16 })
            main.post { thumb.setImageBitmap(small); thumb.scaleX = 0.6f; thumb.scaleY = 0.6f; thumb.animate().scaleX(1f).scaleY(1f).setDuration(200).start() }
        } catch (e: Exception) { main.post { overlay.toast("Speichern fehlgeschlagen: ${e.message}") } }
    }
}
