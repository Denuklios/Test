package de.meldungen

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.net.Uri
import android.text.format.DateFormat
import android.text.format.DateUtils
import android.widget.RemoteViews
import android.widget.RemoteViewsService

class Widget : AppWidgetProvider() {
    override fun onUpdate(c: Context, m: AppWidgetManager, ids: IntArray) {
        for (id in ids) {
            val v = RemoteViews(c.packageName, R.layout.widget)
            v.setRemoteAdapter(R.id.list, Intent(c, ListService::class.java).setData(Uri.parse("w://$id")))
            v.setEmptyView(R.id.list, R.id.empty)
            if (!MainActivity.hasAccess(c)) v.setTextViewText(R.id.empty, "Tippen, um den Zugriff zu erlauben")
            else v.setTextViewText(R.id.empty, "Keine neuen Meldungen")
            val app = PendingIntent.getActivity(c, 0, Intent(c, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE)
            v.setOnClickPendingIntent(R.id.settings, app)
            v.setOnClickPendingIntent(R.id.title, app)
            v.setOnClickPendingIntent(R.id.empty, app)
            v.setPendingIntentTemplate(R.id.list, PendingIntent.getActivity(c, 1, Intent(c, OpenActivity::class.java),
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_MUTABLE))
            m.updateAppWidget(id, v)
        }
        m.notifyAppWidgetViewDataChanged(ids, R.id.list)
        UpdateJob.schedule(c)
    }

    companion object {
        fun refresh(c: Context) {
            val m = AppWidgetManager.getInstance(c)
            val ids = m.getAppWidgetIds(ComponentName(c, Widget::class.java))
            if (ids.isNotEmpty()) Widget().onUpdate(c, m, ids)
        }
    }
}

class ListService : RemoteViewsService() {
    override fun onGetViewFactory(i: Intent): RemoteViewsFactory = object : RemoteViewsFactory {
        val c = applicationContext
        var items = emptyList<Item>()
        override fun onCreate() {}
        override fun onDataSetChanged() { items = Data.items(c).take(50) }
        override fun onDestroy() {}
        override fun getCount() = items.size
        override fun getLoadingView(): RemoteViews? = null
        override fun getViewTypeCount() = 1
        override fun getItemId(p: Int) = items.getOrNull(p)?.key?.hashCode()?.toLong() ?: p.toLong()
        override fun hasStableIds() = true
        override fun getViewAt(p: Int): RemoteViews {
            val v = RemoteViews(c.packageName, R.layout.row)
            val n = items.getOrNull(p) ?: return v
            val pm = c.packageManager
            val app = try { pm.getApplicationLabel(pm.getApplicationInfo(n.pkg, 0)).toString() } catch (_: Exception) { n.pkg }
            v.setTextViewText(R.id.head, if (n.title.isBlank()) app else "${n.title} · $app")
            v.setTextViewText(R.id.text, n.text)
            v.setTextViewText(R.id.time, if (DateUtils.isToday(n.time)) DateFormat.getTimeFormat(c).format(n.time) else DateFormat.format("dd.MM.", n.time))
            try {
                val d = pm.getApplicationIcon(n.pkg)
                val b = Bitmap.createBitmap(96, 96, Bitmap.Config.ARGB_8888)
                d.setBounds(0, 0, 96, 96); d.draw(Canvas(b))
                v.setImageViewBitmap(R.id.icon, b)
            } catch (_: Exception) {}
            v.setOnClickFillInIntent(R.id.row, Intent().putExtra("key", n.key).putExtra("pkg", n.pkg))
            return v
        }
    }
}
