package de.drehfoto

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder

/**
 * Lädt die Bilder auf den eigenen Server (projekte/orbiq/upload.php).
 * Als Schlüssel dient der Familienkalender-Code (fest eingebaut).
 */
object Uploader {
    const val API = Updater.BASE + "upload.php"

    fun viewUrl(id: String) = Updater.BASE + "ansicht.html?id=$id"

    fun embedCode(id: String) =
        "<div class=\"orbiq\" data-id=\"$id\"></div>\n<script src=\"${Updater.BASE}orbiq.js\" defer></script>"

    fun iframeCode(id: String) =
        "<iframe src=\"${viewUrl(id)}&rahmen=0\" style=\"width:100%;max-width:700px;aspect-ratio:1;border:0\" allowfullscreen></iframe>"

    private fun post(query: String, body: ByteArray, type: String): JSONObject {
        val c = (URL("$API?$query").openConnection() as HttpURLConnection).apply {
            requestMethod = "POST"; doOutput = true; connectTimeout = 20000; readTimeout = 60000
            setRequestProperty("Content-Type", type)
            setRequestProperty("X-Group-Key", BuildConfig.FK_CODE)
            setFixedLengthStreamingMode(body.size)
        }
        c.outputStream.use { it.write(body) }
        val code = c.responseCode
        val txt = (if (code in 200..299) c.inputStream else c.errorStream)?.bufferedReader()?.readText() ?: ""
        c.disconnect()
        val j = runCatching { JSONObject(txt) }.getOrNull()
        if (code !in 200..299 || j == null || !j.optBoolean("ok")) {
            throw Exception(j?.optString("error")?.takeIf { it.isNotEmpty() } ?: "Server antwortet mit HTTP $code")
        }
        return j
    }

    /** Lädt alles hoch. progress(fertig, gesamt). Nicht im Haupt-Thread aufrufen. */
    fun upload(ctx: Context, o: Obj, progress: (Int, Int) -> Unit) {
        if (BuildConfig.FK_CODE.isEmpty()) throw Exception("Kein Upload-Schlüssel eingebaut")
        val total = o.frames
        var done = 0
        val id = URLEncoder.encode(o.id, "UTF-8")
        for ((ring, n) in o.rings.withIndex()) for (i in 0 until n) {
            val f = Store.frame(ctx, o.id, ring, i)
            var tries = 0
            while (true) {
                try { post("a=bild&id=$id&r=$ring&n=$i", f.readBytes(), "image/jpeg"); break }
                catch (e: Exception) { if (++tries >= 3) throw e; Thread.sleep(1500L * tries) }
            }
            progress(++done, total)
        }
        val modell = Modell.glb(ctx, o.id)
        if (modell.exists()) post("a=modell&id=$id", modell.readBytes(), "model/gltf-binary")
        val first = android.graphics.BitmapFactory.Options().apply { inJustDecodeBounds = true }
        android.graphics.BitmapFactory.decodeFile(Store.frame(ctx, o.id, 0, 0).path, first)
        val meta = JSONObject().apply {
            put("name", o.name); put("rings", JSONArray(o.rings))
            put("w", first.outWidth); put("h", first.outHeight); put("modell", modell.exists())
        }
        post("a=fertig&id=$id", meta.toString().toByteArray(), "application/json")
        o.uploadedAt = System.currentTimeMillis()
        Store.save(ctx, o)
    }

    fun deleteOnline(id: String) {
        post("a=loeschen&id=" + URLEncoder.encode(id, "UTF-8"), ByteArray(0), "application/json")
    }
}
