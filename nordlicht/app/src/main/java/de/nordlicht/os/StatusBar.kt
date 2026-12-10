package de.nordlicht.os

import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.graphics.Canvas
import android.graphics.Paint
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.os.BatteryManager
import android.view.View
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * Nordlichts eigene Statusleiste – ersetzt die von Android auf dem Startbildschirm:
 * Uhrzeit links, Netz, WLAN und Akku rechts, alles selbst gezeichnet.
 */
class StatusBar(ctx: Context) : View(ctx) {
    var topInset = 0
        set(v) { field = v; requestLayout() }
    var showClock = false
    private val p = Paint(Paint.ANTI_ALIAS_FLAG)
    private var level = 0
    private var charging = false
    private var wifi = false
    private var cell = false
    private var wifiLevel = 3
    private var ruhe = false

    override fun onMeasure(w: Int, h: Int) = setMeasuredDimension(MeasureSpec.getSize(w), topInset + dpi(30))

    fun update() {
        val b = context.registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
        if (b != null) {
            level = b.getIntExtra(BatteryManager.EXTRA_LEVEL, 0) * 100 / b.getIntExtra(BatteryManager.EXTRA_SCALE, 100).coerceAtLeast(1)
            charging = b.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0) != 0
        }
        val cm = context.getSystemService(ConnectivityManager::class.java)
        val caps = try { cm.getNetworkCapabilities(cm.activeNetwork) } catch (_: Exception) { null }
        wifi = caps?.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) == true
        cell = caps?.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) == true
        if (wifi) {
            val s = caps?.signalStrength ?: -60
            wifiLevel = when { s == Int.MIN_VALUE -> 3; s > -60 -> 3; s > -70 -> 2; else -> 1 }
        }
        ruhe = context.getSystemService(android.app.NotificationManager::class.java).currentInterruptionFilter > android.app.NotificationManager.INTERRUPTION_FILTER_ALL
        invalidate()
    }

    override fun onDraw(c: Canvas) {
        val theme = NordTheme.current(context)
        val cy = topInset + dpi(15).toFloat()
        val m = dp(22f)
        p.typeface = Nord.medium; p.textSize = dp(13f); p.color = Nord.TEXT; p.textAlign = Paint.Align.LEFT
        p.setShadowLayer(dp(3f), 0f, 0f, 0x88000000.toInt())
        if (showClock) c.drawText(SimpleDateFormat("HH:mm", Locale.GERMAN).format(Date()), m, cy + dp(4.5f), p)
        else {
            // kleiner Stern als Markenzeichen
            p.color = theme.accent
            drawGlyph(c, "stern", m + dp(6f), cy, dp(6f), p)
            p.color = Nord.TEXT_DIM; p.textSize = dp(11f); p.letterSpacing = 0.25f
            c.drawText("NORDLICHT", m + dp(18f), cy + dp(4f), p)
            p.letterSpacing = 0f
        }
        // rechts: Akku
        var x = width - m
        val bw = dp(26f); val bh = dp(12f)
        p.style = Paint.Style.STROKE; p.strokeWidth = dp(1.2f); p.color = 0xCCFFFFFF.toInt()
        c.drawRoundRect(x - bw, cy - bh / 2, x - dp(2.5f), cy + bh / 2, dp(3.5f), dp(3.5f), p)
        p.style = Paint.Style.FILL
        c.drawRoundRect(x - dp(2f), cy - dp(2.5f), x, cy + dp(2.5f), dp(1f), dp(1f), p)
        val fillW = (bw - dp(6.5f)) * level / 100f
        p.color = when { charging -> theme.accent; level <= 15 -> 0xFFFF5A5A.toInt(); else -> 0xFFFFFFFF.toInt() }
        c.drawRoundRect(x - bw + dp(2f), cy - bh / 2 + dp(2f), x - bw + dp(2f) + fillW, cy + bh / 2 - dp(2f), dp(2f), dp(2f), p)
        x -= bw + dp(6f)
        p.color = Nord.TEXT; p.textSize = dp(12f); p.textAlign = Paint.Align.RIGHT
        c.drawText("$level%", x, cy + dp(4.2f), p)
        x -= p.measureText("$level%") + dp(10f)
        // WLAN-Bögen
        if (wifi) {
            p.style = Paint.Style.STROKE; p.strokeWidth = dp(1.6f); p.strokeCap = Paint.Cap.ROUND
            for (i in 1..3) {
                p.color = if (i <= wifiLevel) Nord.TEXT else 0x44FFFFFF
                val r = dp(3.2f) * i
                c.drawArc(x - dp(8f) - r, cy + dp(5f) - r, x - dp(8f) + r, cy + dp(5f) + r, 225f, 90f, false, p)
            }
            p.style = Paint.Style.FILL; p.color = Nord.TEXT
            c.drawCircle(x - dp(8f), cy + dp(5f), dp(1.4f), p)
            x -= dp(22f)
        }
        // Mobilfunk-Balken
        p.style = Paint.Style.FILL
        for (i in 0 until 4) {
            p.color = if (cell || !wifi) (if (cell || i < 3) Nord.TEXT else 0x44FFFFFF) else 0x44FFFFFF
            val h = dp(3f) + i * dp(2.6f)
            c.drawRoundRect(x - dp(17f) + i * dp(4.4f), cy + dp(5.5f) - h, x - dp(17f) + i * dp(4.4f) + dp(3f), cy + dp(5.5f), dp(1f), dp(1f), p)
        }
        x -= dp(26f)
        if (ruhe) { p.color = Nord.TEXT; drawGlyph(c, "mond", x - dp(6f), cy, dp(6f), p) }
        p.clearShadowLayer()
    }
}
