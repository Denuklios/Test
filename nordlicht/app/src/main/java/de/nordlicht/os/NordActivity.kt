package de.nordlicht.os

import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Bundle
import android.view.Gravity
import android.view.View
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView

/**
 * Grundgerüst aller Nordlicht-Apps: Nordlicht-Himmel (gedämpft), eigene Statusleiste,
 * Kopfzeile mit Zurück-Pfeil und Titel, eigene Dialoge. Kein Android-Element sichtbar.
 */
abstract class NordActivity : Activity() {
    lateinit var nt: NordTheme
    lateinit var overlay: Overlay
    lateinit var aurora: AuroraView
    lateinit var header: LinearLayout
    lateinit var titleView: TextView
    lateinit var actions: LinearLayout
    lateinit var body: FrameLayout
    lateinit var status: StatusBar
    protected lateinit var root: FrameLayout
    var insetTop = 0; private set
    var insetBottom = 0; private set
    private var permCallback: ((Boolean) -> Unit)? = null

    /** Titel in der Kopfzeile */
    abstract val appTitle: String
    /** wie stark der Himmel abgedunkelt wird (0…1) */
    open val skyDim = 0.55f
    open val showHeader = true

    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        window.setDecorFitsSystemWindows(false)
        nt = NordTheme.current(this)
        root = FrameLayout(this)
        aurora = AuroraView(this).apply { theme = this@NordActivity.nt; animate = Prefs(this@NordActivity).animations; dim = skyDim }
        root.addView(aurora, flp())

        val col = vbox()
        header = hbox().apply { setPadding(dpi(8), 0, dpi(12), 0) }
        val back = GlyphView(this, "pfeil", Nord.TEXT).apply {
            rotation = 180f
            setPadding(dpi(10), dpi(10), dpi(10), dpi(10))
            setOnClickListener { haptic(); onBackPressedNord() }
        }
        header.addView(back, lp(dpi(44), dpi(44)))
        titleView = text(appTitle, 26f, Nord.TEXT, Nord.thin).oneLine()
        header.addView(titleView, lp(0, WRAP, 1f).apply { marginStart = dpi(4) })
        actions = hbox()
        header.addView(actions, lp(WRAP, WRAP))
        if (showHeader) col.addView(header, lp(MATCH, dpi(56)))
        body = FrameLayout(this)
        col.addView(body, lp(MATCH, 0, 1f))
        root.addView(col, flp())
        status = StatusBar(this).apply { showClock = true }
        root.addView(status, flp(MATCH, WRAP))
        val ovHost = FrameLayout(this)
        root.addView(ovHost, flp())
        overlay = Overlay(ovHost)
        setContentView(root)

        root.setOnApplyWindowInsetsListener { _, ins ->
            val bars = ins.getInsetsIgnoringVisibility(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout())
            val ime = ins.getInsets(WindowInsets.Type.ime()).bottom
            insetTop = bars.top; insetBottom = maxOf(bars.bottom, ime)
            status.topInset = bars.top
            col.setPadding(0, bars.top + dpi(30), 0, 0)
            onInsets(insetTop, insetBottom)
            WindowInsets.CONSUMED
        }
        build()
    }

    /** Inhalt aufbauen */
    abstract fun build()
    open fun onInsets(top: Int, bottom: Int) {}

    override fun onResume() {
        super.onResume()
        window.insetsController?.let {
            it.hide(WindowInsets.Type.statusBars())
            it.systemBarsBehavior = WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            it.setSystemBarsAppearance(0, WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS or WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS)
        }
        status.update()
        aurora.startAnim()
    }

    override fun onPause() { super.onPause(); aurora.stopAnim() }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() = onBackPressedNord()

    open fun onBackPressedNord() { if (!overlay.back()) finish() }

    fun dpi(v: Int) = Nord.dpi(this, v)
    fun dpF(v: Float) = Nord.dp(this, v)

    fun action(glyph: String, go: () -> Unit): View {
        val v = GlyphView(this, glyph, Nord.TEXT).apply {
            setPadding(dpi(10), dpi(10), dpi(10), dpi(10))
            setOnClickListener { haptic(); go() }
        }
        actions.addView(v, lp(dpi(44), dpi(44)))
        return v
    }

    /** Glas-Karte */
    fun card(radius: Float = 24f) = vbox().apply { background = Nord.glass(this@NordActivity, radius, 1); setPadding(dpi(18), dpi(16), dpi(18), dpi(16)) }

    /** Reiter-Leiste (z. B. Wecker | Timer | Stoppuhr) */
    fun tabs(items: List<Pair<String, String>>, current: String, on: (String) -> Unit): View {
        val wrap = android.widget.HorizontalScrollView(this).apply { isHorizontalScrollBarEnabled = false }
        val r = hbox()
        for ((id, name) in items) {
            val sel = id == current
            r.addView(text(name, 14f, if (sel) 0xFF05060F.toInt() else Nord.TEXT, Nord.medium).apply {
                gravity = Gravity.CENTER
                setPadding(dpi(16), dpi(9), dpi(16), dpi(9))
                background = if (sel) Nord.pill(this@NordActivity, nt.accent) else Nord.glass(this@NordActivity, 100f, 0)
                setOnClickListener { haptic(); on(id) }
            }, lp(WRAP, WRAP).apply { marginEnd = dpi(8) })
        }
        wrap.addView(r)
        return wrap
    }

    fun empty(msg: String, glyph: String = "stern") = vbox().apply {
        gravity = Gravity.CENTER
        addView(GlyphView(this@NordActivity, glyph, Nord.TEXT_FAINT), lp(dpi(54), dpi(54)))
        addView(text(msg, 15f, Nord.TEXT_DIM, Nord.light).apply { gravity = Gravity.CENTER; setLineSpacing(0f, 1.25f) }, lp().apply { topMargin = dpi(14) })
    }

    /** Berechtigung anfragen – mit Nordlicht-Hinweis statt nacktem Android-Dialog */
    fun needPermission(perms: Array<String>, why: String, then: (Boolean) -> Unit) {
        if (perms.all { checkSelfPermission(it) == PackageManager.PERMISSION_GRANTED }) { then(true); return }
        overlay.confirm("Zugriff nötig", why, "Erlauben", "Nicht jetzt") {
            permCallback = then
            requestPermissions(perms, 31)
        }
    }

    override fun onRequestPermissionsResult(code: Int, p: Array<out String>, r: IntArray) {
        super.onRequestPermissionsResult(code, p, r)
        val ok = r.isNotEmpty() && r.all { it == PackageManager.PERMISSION_GRANTED }
        permCallback?.invoke(ok); permCallback = null
        if (!ok) overlay.toast("Ohne Zugriff geht das leider nicht")
    }

    fun startSafe(vararg intents: Intent) {
        for (i in intents) { try { startActivity(i); return } catch (_: Exception) {} }
        overlay.toast("Das geht auf diesem Handy nicht")
    }
}
