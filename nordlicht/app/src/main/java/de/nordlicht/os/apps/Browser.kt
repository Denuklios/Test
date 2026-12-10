package de.nordlicht.os.apps

import android.annotation.SuppressLint
import android.app.DownloadManager
import android.content.Intent
import android.graphics.Bitmap
import android.net.Uri
import android.os.Environment
import android.view.Gravity
import android.view.KeyEvent
import android.view.View
import android.view.inputmethod.EditorInfo
import android.view.inputmethod.InputMethodManager
import android.webkit.CookieManager
import android.webkit.URLUtil
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.ScrollView
import de.nordlicht.os.*
import org.json.JSONArray
import org.json.JSONObject

/** „Netz“ – eigener Browser */
class BrowserActivity : NordActivity() {
    override val appTitle = "Netz"
    override val showHeader = false
    private lateinit var web: WebView
    private lateinit var address: EditText
    private lateinit var progress: View
    private lateinit var start: View
    private lateinit var bar: View

    private val prefs by lazy { Prefs(this).sp }
    private fun marks(): MutableList<Pair<String, String>> = try {
        val a = JSONArray(prefs.getString("netzMarks", null) ?: DEFAULT_MARKS)
        (0 until a.length()).map { a.getJSONObject(it).let { o -> o.getString("t") to o.getString("u") } }.toMutableList()
    } catch (_: Exception) { mutableListOf() }
    private fun saveMarks(l: List<Pair<String, String>>) = prefs.edit().putString("netzMarks", JSONArray(l.map { JSONObject().put("t", it.first).put("u", it.second) }).toString()).apply()

    @SuppressLint("SetJavaScriptEnabled")
    override fun build() {
        val col = vbox()
        progress = View(this).apply { background = Nord.pill(this@BrowserActivity, nt.accent); scaleX = 0f; pivotX = 0f }
        val frame = FrameLayout(this)
        web = WebView(this).apply {
            settings.javaScriptEnabled = true; settings.domStorageEnabled = true
            settings.setSupportZoom(true); settings.builtInZoomControls = true; settings.displayZoomControls = false
            settings.loadWithOverviewMode = true; settings.useWideViewPort = true
            settings.mediaPlaybackRequiresUserGesture = true
            setBackgroundColor(0xFF05060F.toInt())
            CookieManager.getInstance().setAcceptThirdPartyCookies(this, true)
            webViewClient = object : WebViewClient() {
                override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest): Boolean {
                    val u = r.url
                    if (u.scheme == "http" || u.scheme == "https") return false
                    // tel:, mailto:, intent:, App-Links → passende App
                    try {
                        val i = if (u.scheme == "intent") Intent.parseUri(u.toString(), Intent.URI_INTENT_SCHEME) else Intent(Intent.ACTION_VIEW, u)
                        startActivity(i)
                    } catch (_: Exception) {}
                    return true
                }
                override fun onPageStarted(v: WebView, url: String, f: Bitmap?) { showAddress(url); start.visibility = View.GONE }
                override fun onPageFinished(v: WebView, url: String) {
                    showAddress(url); addHistory(v.title ?: url, url)
                }
            }
            webChromeClient = object : WebChromeClient() {
                override fun onProgressChanged(v: WebView, p: Int) {
                    this@BrowserActivity.progress.animate().scaleX(p / 100f).setDuration(120).start()
                    this@BrowserActivity.progress.animate().alpha(if (p >= 100) 0f else 1f).setStartDelay(if (p >= 100) 300 else 0).start()
                }
            }
            setDownloadListener { url, ua, cd, mime, _ ->
                try {
                    val name = URLUtil.guessFileName(url, cd, mime)
                    getSystemService(DownloadManager::class.java).enqueue(DownloadManager.Request(Uri.parse(url))
                        .setMimeType(mime).addRequestHeader("User-Agent", ua).addRequestHeader("Cookie", CookieManager.getInstance().getCookie(url) ?: "")
                        .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                        .setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, name))
                    this@BrowserActivity.overlay.toast("Wird geladen: $name")
                } catch (e: Exception) { this@BrowserActivity.overlay.toast("Laden ging nicht") }
            }
        }
        frame.addView(web, flp())
        start = startPage()
        frame.addView(start, flp())
        col.addView(frame, lp(MATCH, 0, 1f))
        col.addView(progress, lp(MATCH, dpi(2)))
        // Adressleiste unten – mit dem Daumen erreichbar
        val b = hbox().apply { setPadding(dpi(10), dpi(8), dpi(10), dpi(8)); background = Nord.darkGlass(this@BrowserActivity, 0f) }
        fun g(name: String, go: () -> Unit) = GlyphView(this, name, Nord.TEXT).apply { setPadding(dpi(11), dpi(11), dpi(11), dpi(11)); setOnClickListener { haptic(); go() } }
        b.addView(g("pfeil") { if (web.canGoBack()) web.goBack() }.apply { rotation = 180f }, lp(dpi(42), dpi(42)))
        address = EditText(this).apply {
            hint = "Suchen oder Adresse"; setHintTextColor(Nord.TEXT_FAINT); setTextColor(Nord.TEXT); textSize = 15f; typeface = Nord.light
            isSingleLine = true; imeOptions = EditorInfo.IME_ACTION_GO; setSelectAllOnFocus(true)
            background = Nord.glass(this@BrowserActivity, 100f, 1); setPadding(dpi(18), dpi(10), dpi(18), dpi(10))
            setOnEditorActionListener { _, a, e -> if (a == EditorInfo.IME_ACTION_GO || e?.keyCode == KeyEvent.KEYCODE_ENTER) { go(text.toString()); true } else false }
        }
        b.addView(address, lp(0, WRAP, 1f).apply { marginStart = dpi(4); marginEnd = dpi(4) })
        b.addView(g("drehen") { web.reload() }, lp(dpi(42), dpi(42)))
        b.addView(g("punkte") { menu() }, lp(dpi(42), dpi(42)))
        bar = b
        col.addView(b, lp())
        body.addView(col)

        val url = intent?.dataString
        if (url != null) go(url)
        if (intent?.action == Intent.ACTION_WEB_SEARCH) intent.getStringExtra("query")?.let { go(it) }
    }

    override fun onNewIntent(i: Intent) { super.onNewIntent(i); i.dataString?.let { go(it) } }

    override fun onInsets(top: Int, bottom: Int) { bar.setPadding(dpi(10), dpi(8), dpi(10), dpi(8) + bottom) }

    override fun onResume() { super.onResume(); status.visibility = View.GONE; web.onResume() }
    override fun onPause() { web.onPause(); super.onPause() }
    override fun onDestroy() { web.destroy(); super.onDestroy() }

    override fun onBackPressedNord() {
        if (overlay.back()) return
        if (web.canGoBack()) { web.goBack(); return }
        if (start.visibility != View.VISIBLE && web.url != null) { start.visibility = View.VISIBLE; address.setText(""); return }
        finish()
    }

    private fun showAddress(url: String) {
        if (!address.hasFocus()) address.setText(Uri.parse(url).host?.removePrefix("www.") ?: url)
    }

    fun go(input: String) {
        val s = input.trim(); if (s.isEmpty()) return
        val url = when {
            s.startsWith("http://") || s.startsWith("https://") -> s
            !s.contains(' ') && s.contains('.') && !s.endsWith('.') -> "https://$s"
            else -> "https://www.google.com/search?q=" + Uri.encode(s)
        }
        start.visibility = View.GONE
        web.loadUrl(url); address.clearFocus()
        getSystemService(InputMethodManager::class.java).hideSoftInputFromWindow(address.windowToken, 0)
    }

    private fun addHistory(title: String, url: String) {
        val a = try { JSONArray(prefs.getString("netzHist", "[]")) } catch (_: Exception) { JSONArray() }
        val l = (0 until a.length()).map { a.getJSONObject(it) }.filter { it.optString("u") != url }.take(80)
        prefs.edit().putString("netzHist", JSONArray(listOf(JSONObject().put("t", title).put("u", url)) + l).toString()).apply()
    }

    private fun startPage(): View {
        val sv = ScrollView(this).apply { isVerticalScrollBarEnabled = false }
        val col = vbox().apply { gravity = Gravity.CENTER_HORIZONTAL; setPadding(dpi(20), dpi(110), dpi(20), dpi(20)) }
        sv.addView(col)
        col.addView(GlyphView(this, "stern", nt.accent), lp(dpi(50), dpi(50)))
        col.addView(text("Netz", 40f, Nord.TEXT, Nord.thin).apply { gravity = Gravity.CENTER }, lp().apply { topMargin = dpi(10) })
        col.addView(text("Wohin möchtest du?", 15f, Nord.TEXT_DIM, Nord.light).apply { gravity = Gravity.CENTER }, lp().apply { bottomMargin = dpi(28) })
        fun grid() {
            while (col.childCount > 3) col.removeViewAt(3)
            val ms = marks()
            var row: android.widget.LinearLayout? = null
            ms.forEachIndexed { i, (t, u) ->
                if (i % 4 == 0) { row = hbox(); col.addView(row, lp().apply { bottomMargin = dpi(14) }) }
                val cell = vbox().apply {
                    gravity = Gravity.CENTER_HORIZONTAL
                    addView(text(t.take(1).uppercase(), 22f, Nord.TEXT, Nord.light).apply { gravity = Gravity.CENTER; background = Nord.glass(this@BrowserActivity, 18f, 1) }, lp(dpi(58), dpi(58)))
                    addView(text(t, 12f, Nord.TEXT_DIM, Nord.regular).oneLine().apply { gravity = Gravity.CENTER }, lp().apply { topMargin = dpi(6) })
                    setOnClickListener { haptic(); go(u) }
                    setOnLongClickListener {
                        this@BrowserActivity.overlay.confirm("Lesezeichen entfernen?", t, "Entfernen") { saveMarks(marks().filter { it.second != u }); grid() }; true
                    }
                }
                row!!.addView(cell, lp(0, WRAP, 1f))
            }
            if (ms.size % 4 != 0) repeat(4 - ms.size % 4) { row!!.addView(View(this), lp(0, 1, 1f)) }
        }
        grid()
        start = sv
        return sv
    }

    private fun menu() {
        val url = web.url
        val items = mutableListOf<Pair<String, () -> Unit>>()
        items += "Startseite" to { start.visibility = View.VISIBLE; address.setText("") }
        items += "Vorwärts" to { if (web.canGoForward()) web.goForward() }
        if (url != null) {
            items += "Lesezeichen setzen" to {
                overlay.input("Lesezeichen", "Name", web.title ?: "") { t -> saveMarks(marks() + (t.ifBlank { url } to url)); overlay.toast("Gemerkt") }
            }
            items += "Teilen" to { startSafe(Intent.createChooser(Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, url), "Teilen")) }
            items += "Adresse kopieren" to {
                getSystemService(android.content.ClipboardManager::class.java).setPrimaryClip(android.content.ClipData.newPlainText("Adresse", url)); overlay.toast("Kopiert")
            }
            items += "Desktop-Ansicht" to {
                web.settings.userAgentString = if (web.settings.userAgentString?.contains("X11") == true) null
                else "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"
                web.reload()
            }
        }
        items += "Verlauf" to { history() }
        items += "Verlauf & Cookies löschen" to {
            overlay.confirm("Alles löschen?", "Verlauf, Cookies und Zwischenspeicher werden gelöscht.", "Löschen") {
                web.clearHistory(); web.clearCache(true); CookieManager.getInstance().removeAllCookies(null)
                prefs.edit().remove("netzHist").apply(); overlay.toast("Gelöscht")
            }
        }
        overlay.menu(web.title?.takeIf { url != null }, items)
    }

    private fun history() {
        val a = try { JSONArray(prefs.getString("netzHist", "[]")) } catch (_: Exception) { JSONArray() }
        if (a.length() == 0) { overlay.toast("Noch kein Verlauf"); return }
        overlay.menu("Verlauf", (0 until minOf(a.length(), 30)).map { i -> val o = a.getJSONObject(i); o.optString("t").take(40) to { go(o.optString("u")) } })
    }

    companion object {
        const val DEFAULT_MARKS = """[{"t":"Google","u":"https://www.google.com"},{"t":"YouTube","u":"https://m.youtube.com"},{"t":"Wikipedia","u":"https://de.m.wikipedia.org"},{"t":"Familienkalender","u":"https://www.wunsch-fabrik.dk/kalender/"},{"t":"Wetter","u":"https://www.dwd.de"},{"t":"Amazon","u":"https://www.amazon.de"},{"t":"Tagesschau","u":"https://www.tagesschau.de"},{"t":"Maps","u":"https://maps.google.com"}]"""
    }
}
