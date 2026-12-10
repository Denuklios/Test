package de.nordlicht.os

import android.content.Context
import android.text.InputType
import android.view.Gravity
import android.view.View
import android.view.inputmethod.EditorInfo
import android.view.inputmethod.InputMethodManager
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ScrollView

/**
 * Eigene Dialoge, Menüs und Hinweise – gezeichnet von Nordlicht OS selbst,
 * nicht von Android. Liegt als oberste Ebene über allem.
 */
class Overlay(private val host: FrameLayout) {
    private val ctx: Context = host.context
    private val stack = ArrayList<View>()
    private val theme get() = NordTheme.current(ctx)

    val isOpen get() = stack.isNotEmpty()

    /** Schließt das oberste Fenster; false = es war keins offen */
    fun back(): Boolean {
        val v = stack.removeLastOrNull() ?: return false
        hideKeyboard(v)
        @Suppress("UNCHECKED_CAST") (v.tag as? (() -> Unit))?.let { v.tag = null; it() }
        v.animate().alpha(0f).setDuration(160).withEndAction { host.removeView(v) }.start()
        return true
    }

    fun closeAll() { while (back()) Unit }

    private fun scrim(content: View, bottom: Boolean): FrameLayout {
        val s = object : FrameLayout(ctx) {
            val swipe = SwipeClose(this, SwipeClose.Dir.DOWN, content) { if (stack.lastOrNull() === this) back() }
            override fun dispatchTouchEvent(e: android.view.MotionEvent): Boolean = swipe.dispatch(e) { super.dispatchTouchEvent(it) }
        }.apply {
            setBackgroundColor(0x99000000.toInt())
            isClickable = true
            setOnClickListener { back() }
        }
        val m = Nord.dpi(ctx, 14)
        s.addView(content, flp(MATCH, WRAP, if (bottom) Gravity.BOTTOM else Gravity.CENTER).apply { setMargins(m, m, m, m + if (bottom) Nord.dpi(ctx, 12) else 0) })
        content.isClickable = true
        host.addView(s, flp())
        stack += s
        s.alpha = 0f; s.animate().alpha(1f).setDuration(160).start()
        content.translationY = Nord.dp(ctx, 40f)
        content.animate().translationY(0f).setDuration(260).setInterpolator(android.view.animation.DecelerateInterpolator(2f)).start()
        return s
    }

    private fun card(title: String?, sub: String? = null): LinearLayout = ctx.vbox().apply {
        background = Nord.darkGlass(ctx, 30f)
        val p = Nord.dpi(ctx, 22)
        setPadding(p, p, p, p)
        if (title != null) addView(ctx.text(title, 20f, Nord.TEXT, Nord.light), lp())
        if (sub != null) addView(ctx.text(sub, 14f, Nord.TEXT_DIM).apply { setLineSpacing(0f, 1.2f) }, lp().apply { topMargin = Nord.dpi(ctx, 8) })
    }

    /** Auswahlmenü (z. B. lange auf eine App getippt) */
    fun menu(title: String?, items: List<Pair<String, () -> Unit>>, header: View? = null) {
        val c = card(title)
        header?.let { c.addView(it, 0, lp().apply { bottomMargin = Nord.dpi(ctx, 12) }) }
        val list = ctx.vbox()
        for ((label, act) in items) {
            list.addView(ctx.text(label, 16f, Nord.TEXT, Nord.regular).apply {
                val p = Nord.dpi(ctx, 14)
                setPadding(Nord.dpi(ctx, 6), p, Nord.dpi(ctx, 6), p)
                setOnClickListener { haptic(); back(); act() }
            }, lp())
            list.addView(View(ctx).apply { setBackgroundColor(0x14FFFFFF) }, lp(MATCH, 1))
        }
        c.addView(ScrollView(ctx).apply { addView(list); isVerticalScrollBarEnabled = false }, lp().apply { topMargin = Nord.dpi(ctx, if (title != null) 10 else 0) })
        scrim(c, true)
    }

    /** Karte mit eigenem Inhalt (z. B. ein geöffneter Ordner) */
    fun sheet(title: String?, body: View, onTitle: (() -> Unit)? = null) {
        val c = card(title)
        if (onTitle != null && title != null) c.getChildAt(0).setOnClickListener { onTitle() }
        c.addView(body, lp().apply { topMargin = Nord.dpi(ctx, 14) })
        scrim(c, false)
    }

    fun confirm(title: String, msg: String, ok: String = "OK", cancel: String? = "Abbrechen", onOk: () -> Unit) {
        val c = card(title, msg)
        val row = ctx.hbox().apply { gravity = Gravity.END }
        if (cancel != null) row.addView(ctx.glassButton(cancel) { back() }, lp(WRAP, WRAP).apply { marginEnd = Nord.dpi(ctx, 10) })
        row.addView(ctx.glassButton(ok, theme.accent) { back(); onOk() }, lp(WRAP, WRAP))
        c.addView(row, lp().apply { topMargin = Nord.dpi(ctx, 22) })
        scrim(c, false)
    }

    fun input(title: String, hint: String, initial: String = "", multiLine: Boolean = false, onOk: (String) -> Unit) {
        val c = card(title)
        val et = EditText(ctx).apply {
            setText(initial); setSelection(initial.length)
            this.hint = hint; setHintTextColor(Nord.TEXT_FAINT); setTextColor(Nord.TEXT); textSize = 17f
            background = Nord.glass(ctx, 18f, 1)
            val p = Nord.dpi(ctx, 14); setPadding(p, p, p, p)
            inputType = if (multiLine) InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_MULTI_LINE or InputType.TYPE_TEXT_FLAG_CAP_SENTENCES
                else InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_CAP_WORDS
            if (multiLine) minLines = 3
            imeOptions = EditorInfo.IME_ACTION_DONE
            setOnEditorActionListener { _, a, _ -> if (a == EditorInfo.IME_ACTION_DONE && !multiLine) { back(); onOk(text.toString()); true } else false }
        }
        c.addView(et, lp().apply { topMargin = Nord.dpi(ctx, 16) })
        val row = ctx.hbox().apply { gravity = Gravity.END }
        row.addView(ctx.glassButton("Abbrechen") { back() }, lp(WRAP, WRAP).apply { marginEnd = Nord.dpi(ctx, 10) })
        row.addView(ctx.glassButton("Fertig", theme.accent) { val s = et.text.toString(); back(); onOk(s) }, lp(WRAP, WRAP))
        c.addView(row, lp().apply { topMargin = Nord.dpi(ctx, 18) })
        scrim(c, false)
        et.requestFocus()
        et.postDelayed({ ctx.getSystemService(InputMethodManager::class.java).showSoftInput(et, 0) }, 200)
    }

    /** Ganzseitiges Fenster (Einstellungen, Einrichtung) */
    fun page(content: View, onClose: (() -> Unit)? = null): FrameLayout {
        val s = object : FrameLayout(ctx) {
            val swipe = SwipeClose(this, SwipeClose.Dir.DOWN) { if (stack.lastOrNull() === this) back() }
            override fun dispatchTouchEvent(e: android.view.MotionEvent): Boolean = swipe.dispatch(e) { super.dispatchTouchEvent(it) }
        }.apply {
            background = android.graphics.drawable.GradientDrawable(android.graphics.drawable.GradientDrawable.Orientation.TOP_BOTTOM,
                intArrayOf(0xF2040712.toInt(), 0xF7060A18.toInt()))
            isClickable = true
            tag = onClose
        }
        s.addView(content, flp())
        host.addView(s, flp())
        stack += s
        s.alpha = 0f; s.translationY = Nord.dp(ctx, 30f)
        s.animate().alpha(1f).translationY(0f).setDuration(240).setInterpolator(android.view.animation.DecelerateInterpolator(2f)).start()
        return s
    }

    /** Kurzer Hinweis oben – Nordlicht-Stil statt Android-Toast */
    fun toast(msg: String, ms: Long = 2600) {
        val t = ctx.text(msg, 14f, Nord.TEXT, Nord.medium).apply {
            background = Nord.darkGlass(ctx, 100f)
            val p = Nord.dpi(ctx, 14); setPadding(p + p / 2, p, p + p / 2, p)
            gravity = Gravity.CENTER
        }
        host.addView(t, flp(WRAP, WRAP, Gravity.TOP or Gravity.CENTER_HORIZONTAL).apply { topMargin = Nord.dpi(ctx, 56) })
        t.alpha = 0f; t.translationY = -Nord.dp(ctx, 20f)
        t.animate().alpha(1f).translationY(0f).setDuration(220).start()
        t.postDelayed({ t.animate().alpha(0f).setDuration(300).withEndAction { host.removeView(t) }.start() }, ms)
    }

    private fun hideKeyboard(v: View) {
        try { ctx.getSystemService(InputMethodManager::class.java).hideSoftInputFromWindow(v.windowToken, 0) } catch (_: Exception) {}
    }
}
