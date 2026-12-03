package de.morphing

import android.content.ContentValues
import android.content.Context
import android.graphics.Bitmap
import android.media.MediaCodec
import android.media.MediaCodecInfo
import android.media.MediaFormat
import android.media.MediaMuxer
import android.net.Uri
import android.provider.MediaStore
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/** Schreibt den Morph-Film als MP4 nach „Filme/Morphing“ in die Galerie. */
object VideoExport {
    const val FPS = 30

    fun export(ctx: Context, project: Project, progress: (Int) -> Unit): Uri {
        val frames = project.frames
        require(frames.size >= 2) { "Mindestens zwei Bilder nötig" }
        val w = frames[0].base.width; val h = frames[0].base.height
        val total = project.totalMs(frames)
        val count = (total * FPS / 1000).coerceAtLeast(1)

        val name = "Morphing_" + SimpleDateFormat("yyyyMMdd_HHmmss", Locale.GERMANY).format(Date()) + ".mp4"
        val cv = ContentValues().apply {
            put(MediaStore.Video.Media.DISPLAY_NAME, name)
            put(MediaStore.Video.Media.MIME_TYPE, "video/mp4")
            put(MediaStore.Video.Media.RELATIVE_PATH, "Movies/Morphing")
            put(MediaStore.Video.Media.IS_PENDING, 1)
        }
        val cr = ctx.contentResolver
        val uri = cr.insert(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, cv) ?: error("Galerie nicht erreichbar")
        try {
            cr.openFileDescriptor(uri, "rw")!!.use { pfd ->
                encode(pfd.fileDescriptor, project, frames, w, h, count, progress)
            }
            cr.update(uri, ContentValues().apply { put(MediaStore.Video.Media.IS_PENDING, 0) }, null, null)
            return uri
        } catch (e: Throwable) {
            cr.delete(uri, null, null); throw e
        }
    }

    private fun encode(fd: java.io.FileDescriptor, project: Project, frames: List<Frame>, w: Int, h: Int, count: Int, progress: (Int) -> Unit) {
        val fmt = MediaFormat.createVideoFormat(MediaFormat.MIMETYPE_VIDEO_AVC, w, h).apply {
            setInteger(MediaFormat.KEY_COLOR_FORMAT, MediaCodecInfo.CodecCapabilities.COLOR_FormatYUV420Flexible)
            setInteger(MediaFormat.KEY_BIT_RATE, 8_000_000)
            setInteger(MediaFormat.KEY_FRAME_RATE, FPS)
            setInteger(MediaFormat.KEY_I_FRAME_INTERVAL, 1)
        }
        val codec = MediaCodec.createEncoderByType(MediaFormat.MIMETYPE_VIDEO_AVC)
        codec.configure(fmt, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE)
        codec.start()
        val muxer = MediaMuxer(fd, MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4)
        var track = -1
        val info = MediaCodec.BufferInfo()
        val out = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val tmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val argb = IntArray(w * h)

        fun drain(end: Boolean) {
            while (true) {
                val idx = codec.dequeueOutputBuffer(info, if (end) 10_000 else 0)
                when {
                    idx == MediaCodec.INFO_TRY_AGAIN_LATER -> if (!end) return
                    idx == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED -> { track = muxer.addTrack(codec.outputFormat); muxer.start() }
                    idx >= 0 -> {
                        val buf = codec.getOutputBuffer(idx)!!
                        if (info.flags and MediaCodec.BUFFER_FLAG_CODEC_CONFIG != 0) info.size = 0
                        if (info.size > 0 && track >= 0) {
                            buf.position(info.offset); buf.limit(info.offset + info.size)
                            muxer.writeSampleData(track, buf, info)
                        }
                        codec.releaseOutputBuffer(idx, false)
                        if (info.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0) return
                    }
                }
            }
        }

        try {
            var n = 0
            while (n <= count) {
                val idx = codec.dequeueInputBuffer(10_000)
                if (idx >= 0) {
                    val pts = n * 1_000_000L / FPS
                    if (n == count) {
                        codec.queueInputBuffer(idx, 0, 0, pts, MediaCodec.BUFFER_FLAG_END_OF_STREAM)
                    } else {
                        project.render(n * 1000 / FPS, out, tmp, frames)
                        out.getPixels(argb, 0, w, 0, 0, w, h)
                        val img = codec.getInputImage(idx)!!
                        writeYuv(img, argb, w, h)
                        codec.queueInputBuffer(idx, 0, w * h * 3 / 2, pts, 0)
                        if (n % 5 == 0) progress(n * 100 / count)
                    }
                    n++
                }
                drain(false)
            }
            drain(true)
        } finally {
            try { codec.stop() } catch (_: Exception) {}
            codec.release()
            try { if (track >= 0) muxer.stop() } catch (_: Exception) {}
            muxer.release()
            out.recycle(); tmp.recycle()
        }
    }

    /** ARGB → YUV 4:2:0, passend zum Speicher-Aufbau des Geräts (Abstände je Ebene) */
    private fun writeYuv(img: android.media.Image, argb: IntArray, w: Int, h: Int) {
        val pl = img.planes
        val y = pl[0].buffer; val yRow = pl[0].rowStride; val yPix = pl[0].pixelStride
        val u = pl[1].buffer; val uRow = pl[1].rowStride; val uPix = pl[1].pixelStride
        val v = pl[2].buffer; val vRow = pl[2].rowStride; val vPix = pl[2].pixelStride
        val row = ByteArray(w)
        for (j in 0 until h) {
            val o = j * w
            for (i in 0 until w) {
                val c = argb[o + i]
                val r = (c shr 16) and 255; val g = (c shr 8) and 255; val b = c and 255
                row[i] = (((66 * r + 129 * g + 25 * b + 128) shr 8) + 16).toByte()
            }
            if (yPix == 1) { y.position(j * yRow); y.put(row, 0, w) }
            else for (i in 0 until w) y.put(j * yRow + i * yPix, row[i])
        }
        for (j in 0 until h / 2) for (i in 0 until w / 2) {
            // Mittelwert aus 2×2 Pixeln
            var r = 0; var g = 0; var b = 0
            for (dy in 0..1) for (dx in 0..1) {
                val c = argb[(2 * j + dy) * w + 2 * i + dx]
                r += (c shr 16) and 255; g += (c shr 8) and 255; b += c and 255
            }
            r /= 4; g /= 4; b /= 4
            u.put(j * uRow + i * uPix, (((-38 * r - 74 * g + 112 * b + 128) shr 8) + 128).toByte())
            v.put(j * vRow + i * vPix, (((112 * r - 94 * g - 18 * b + 128) shr 8) + 128).toByte())
        }
    }
}
