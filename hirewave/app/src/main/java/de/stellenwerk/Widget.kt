package de.stellenwerk

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.text.SpannableStringBuilder
import android.text.Spanned
import android.text.style.ForegroundColorSpan
import android.widget.RemoteViews

/** Widget für den Startbildschirm: Überfälliges, Heutiges und die nächsten Fristen auf einen Blick. */
class Widget : AppWidgetProvider() {
    override fun onUpdate(ctx: Context, mgr: AppWidgetManager, ids: IntArray) = aktualisieren(ctx)

    companion object {
        fun aktualisieren(ctx: Context) {
            val mgr = AppWidgetManager.getInstance(ctx)
            val ids = mgr.getAppWidgetIds(ComponentName(ctx, Widget::class.java))
            if (ids.isEmpty()) return
            val heute = Plan.heute()
            val offen = Plan.offen(Store.get(ctx).stellen).filter { it.tag <= heute + 7 }
            val ueber = offen.count { it.tag < heute }
            val jetzt = offen.count { it.tag == heute }
            val titel = when {
                ueber > 0 -> "HireWave · $ueber überfällig" + if (jetzt > 0) ", $jetzt heute" else ""
                jetzt > 0 -> "HireWave · $jetzt heute fällig"
                else -> "HireWave · heute nichts fällig"
            }
            val sb = SpannableStringBuilder()
            offen.take(6).forEach { e ->
                val farbe = when { e.tag < heute -> Ui.WARN; e.tag == heute -> Ui.GOLD; else -> Ui.MUTED }
                val start = sb.length
                sb.append(if (e.tag <= heute + 1) Plan.abstand(e.tag, heute).replace("seit ", "").replace(" Tagen überfällig", " T. über").replace("gestern überfällig", "seit gestern") else Plan.datum(e.tag))
                sb.setSpan(ForegroundColorSpan(farbe), start, sb.length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
                sb.append(" · ").append(e.schritt.name).append(" – ").append(e.stelle.titel).append("\n")
            }
            if (offen.size > 6) sb.append("+ ${offen.size - 6} weitere")
            if (offen.isEmpty()) sb.append("Die nächsten 7 Tage sind frei.")
            val v = RemoteViews(ctx.packageName, R.layout.widget)
            v.setTextViewText(R.id.w_titel, titel)
            v.setTextViewText(R.id.w_text, sb.trimEnd())
            v.setOnClickPendingIntent(R.id.w_root, Notif.oeffnen(ctx, null, 77))
            mgr.updateAppWidget(ids, v)
        }
    }
}
