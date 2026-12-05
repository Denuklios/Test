package de.drehfoto

import android.app.Activity
import android.content.Context
import android.graphics.Bitmap
import android.os.Bundle
import android.util.Base64
import android.webkit.JavascriptInterface
import android.webkit.WebView
import java.io.File

/** Orbiq 3D im Handy: Modell aus den gespeicherten Fotos bauen, ansehen, als STL teilen. */
object Modell {
    fun glb(ctx: Context, id: String) = File(Store.dir(ctx, id), "modell.glb")
    fun stl(ctx: Context, id: String) = File(Store.dir(ctx, id), "modell.stl")
    fun exists(ctx: Context, id: String) = glb(ctx, id).exists()

    private fun img(b: Bitmap, s: Int): Align.Img {
        val sc = Bitmap.createScaledBitmap(b, s, s, true)
        val px = IntArray(s * s); sc.getPixels(px, 0, s, 0, 0, s, s)
        if (sc != b) sc.recycle()
        return Align.Img(s, s, px)
    }

    /** Baut das Modell aus allen Runden (nicht im Haupt-Thread). */
    fun build(ctx: Context, o: Obj, progress: (String) -> Unit) {
        val n = o.frames
        if ((o.rings.firstOrNull() ?: 0) < 8) throw Exception("Für ein 3D-Modell braucht es mindestens 8 Fotos")
        val masks = ArrayList<BooleanArray>(); val imgs = ArrayList<Align.Img>()
        var done = 0
        for ((r, cnt) in o.rings.withIndex()) for (i in 0 until cnt) {
            progress("Foto ${++done} von $n erkennen")
            val b = Bilder.loadScaled(Store.frame(ctx, o.id, r, i), 800) ?: throw Exception("Foto $done fehlt")
            val small = img(b, 200)
            masks += Align.mask(small) ?: BooleanArray(200 * 200)
            imgs += img(b, 400)
            b.recycle()
        }
        val elev = o.rings.indices.map { o.elev.getOrNull(it) ?: Double.NaN }
        val res = Modell3D.build(masks, 200, imgs, o.rings, elev, 112, progress)
        progress("Speichern")
        glb(ctx, o.id).writeBytes(Modell3D.glb(res.mesh))
        stl(ctx, o.id).writeBytes(Modell3D.stl(res.mesh))
        o.modelAt = System.currentTimeMillis()
        o.changedAt = o.modelAt
        Store.save(ctx, o)
    }

    fun delete(ctx: Context, o: Obj) {
        glb(ctx, o.id).delete(); stl(ctx, o.id).delete()
        o.modelAt = 0; o.changedAt = System.currentTimeMillis()
        Store.save(ctx, o)
    }
}

/** Zeigt das 3D-Modell mit demselben Betrachter wie auf der Website (assets/modell.js). */
class ModellActivity : Activity() {
    @Suppress("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val id = intent.getStringExtra("id") ?: return finish()
        val wv = WebView(this)
        wv.setBackgroundColor(Ui.BG)
        wv.settings.javaScriptEnabled = true
        val file = Modell.glb(this, id)
        wv.addJavascriptInterface(object {
            @JavascriptInterface fun glb(): String = Base64.encodeToString(file.readBytes(), Base64.NO_WRAP)
        }, "Orbiq")
        val html = """<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1">
            <style>html,body{margin:0;height:100%;background:#0B0F17;color:#94A3B8;font-family:sans-serif}
            #b{position:absolute;inset:0}#t{position:absolute;left:0;right:0;bottom:22px;text-align:center;font-size:14px;pointer-events:none}</style>
            </head><body><div id="b"></div><div id="t">Ziehen = drehen · zwei Finger = zoomen</div>
            <script src="modell.js"></script><script>
            var s=atob(Orbiq.glb()),a=new Uint8Array(s.length);for(var i=0;i<s.length;i++)a[i]=s.charCodeAt(i);
            OrbiqModell.zeige(document.getElementById('b'),a.buffer);
            </script></body></html>"""
        wv.loadDataWithBaseURL("file:///android_asset/", html, "text/html", "utf-8", null)
        setContentView(wv)
    }
}
