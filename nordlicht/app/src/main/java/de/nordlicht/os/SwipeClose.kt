package de.nordlicht.os

import android.graphics.Rect
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import kotlin.math.abs

/**
 * Überall gleich: ein Bereich folgt dem Finger und schließt sich beim Wegwischen.
 * Greift nur, wenn darunter nichts mehr in diese Richtung scrollen kann
 * (Liste oben/unten angekommen) – sonst wird ganz normal gescrollt.
 *
 * Aufruf aus dispatchTouchEvent: `swipe.dispatch(e) { super.dispatchTouchEvent(it) }`
 */
class SwipeClose(private val host: View, private val dir: Dir, private val moved: View = host, private val onClose: () -> Unit) {
    enum class Dir { UP, DOWN, LEFT, RIGHT }

    var enabled = true
    private var x0 = 0f; private var y0 = 0f
    private var free = false
    private var pulling = false
    private var decided = false
    private val slop get() = Nord.dp(host.context, 14f)

    fun dispatch(e: MotionEvent, sup: (MotionEvent) -> Boolean): Boolean {
        when (e.actionMasked) {
            MotionEvent.ACTION_DOWN -> {
                x0 = e.rawX; y0 = e.rawY; pulling = false; decided = false
                free = enabled && !blocked(host, e.rawX.toInt(), e.rawY.toInt())
            }
            MotionEvent.ACTION_MOVE -> {
                val dx = e.rawX - x0; val dy = e.rawY - y0
                val along = when (dir) { Dir.UP -> -dy; Dir.DOWN -> dy; Dir.LEFT -> -dx; Dir.RIGHT -> dx }
                val across = if (dir == Dir.UP || dir == Dir.DOWN) abs(dx) else abs(dy)
                if (!pulling && !decided && (abs(dx) > slop || abs(dy) > slop)) {
                    decided = true
                    if (free && along > slop && along > across * 1.2f) {
                        pulling = true
                        sup(MotionEvent.obtain(e).apply { action = MotionEvent.ACTION_CANCEL })
                        host.parent?.requestDisallowInterceptTouchEvent(true)
                    }
                }
                if (pulling) {
                    val d = along.coerceAtLeast(0f)
                    val off = d * 0.6f
                    when (dir) {
                        Dir.UP -> moved.translationY = -off
                        Dir.DOWN -> moved.translationY = off
                        Dir.LEFT -> moved.translationX = -off
                        Dir.RIGHT -> moved.translationX = off
                    }
                    moved.alpha = 1f - (d / Nord.dp(host.context, 500f)).coerceAtMost(0.55f)
                    if (d > Nord.dp(host.context, 110f)) {
                        pulling = false; decided = true
                        host.haptic()
                        onClose()
                    }
                    return true
                }
            }
            MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> if (pulling) {
                pulling = false
                moved.animate().translationX(0f).translationY(0f).alpha(1f).setDuration(180).start()
                return true
            }
        }
        return sup(e)
    }

    /** Kann unter dem Finger noch etwas in Wischrichtung scrollen? Dann gehört die Geste dem Inhalt. */
    private fun blocked(v: View, x: Int, y: Int): Boolean {
        if (!v.isShown) return false
        val r = Rect()
        if (!v.getGlobalVisibleRect(r) || !r.contains(x, y)) return false
        val can = when (dir) {
            Dir.UP -> v.canScrollVertically(1)
            Dir.DOWN -> v.canScrollVertically(-1)
            Dir.LEFT -> v.canScrollHorizontally(1)
            Dir.RIGHT -> v.canScrollHorizontally(-1)
        }
        if (can) return true
        if (v is ViewGroup) for (i in 0 until v.childCount) if (blocked(v.getChildAt(i), x, y)) return true
        return false
    }
}
