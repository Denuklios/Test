package de.meldungen

import android.app.Activity
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.provider.Settings
import android.service.notification.NotificationListenerService
import android.view.View
import android.widget.Button
import android.widget.CheckBox
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import kotlin.concurrent.thread

/** Einstellungen: Zugriff erlauben, Apps auswählen, Widget anlegen, Updates */
class MainActivity : Activity() {
    private lateinit var box: LinearLayout

    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        val d = (16 * resources.displayMetrics.density).toInt()
        box = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(d, d, d, d) }
        setContentView(ScrollView(this).apply { addView(box); fitsSystemWindows = true })
        UpdateJob.schedule(this)
    }

    override fun onResume() {
        super.onResume()
        draw()
        if (hasAccess(this) && Listener.instance == null)
            NotificationListenerService.requestRebind(ComponentName(this, Listener::class.java))
        Widget.refresh(this)
        checkUpdate(false)
    }

    private fun text(s: String) = TextView(this).apply { text = s; textSize = 15f; setPadding(0, 16, 0, 16) }.also { box.addView(it) }
    private fun button(s: String, f: () -> Unit) = Button(this).apply { text = s; setOnClickListener { f() } }.also { box.addView(it) }
    private fun appInfo() = startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName")))

    private fun draw() {
        box.removeAllViews()
        text("Meldungen ${Updater.currentName(this)}  (antippen = nach Update suchen)").setOnClickListener { checkUpdate(true) }
        Updater.status(this)?.let {
            text(it)
            button("Über Browser installieren") { startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(Updater.PAGE))) }
        }
        if (!Updater.canInstall(this)) button("Installation erlauben (für automatische Updates)") {
            startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:$packageName")))
        }
        if (!hasAccess(this)) {
            text("1. Zugriff auf Benachrichtigungen erlauben, damit das Widget sie anzeigen kann.")
            button("Zugriff erlauben") { startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)) }
            text("Ist der Schalter grau („Eingeschränkte Einstellung“): hier die App-Info öffnen, oben ⋮ → „Eingeschränkte Einstellungen zulassen“, dann nochmal versuchen.")
            button("App-Info öffnen") { appInfo() }
        }
        button("Widget auf den Startbildschirm") {
            val m = getSystemService(AppWidgetManager::class.java)
            if (m.isRequestPinAppWidgetSupported) m.requestPinAppWidget(ComponentName(this, Widget::class.java), null, null)
            else Toast.makeText(this, "Lange auf den Startbildschirm drücken → Widgets → Meldungen", Toast.LENGTH_LONG).show()
        }
        text("Diese Apps im Widget zeigen:")
        val sel = Data.selected(this).toMutableSet()
        // Angehakte Apps oben
        for ((pkg, name) in Data.apps(this).sortedBy { it.first !in sel }) box.addView(CheckBox(this).apply {
            text = name; textSize = 16f; isChecked = pkg in sel
            setOnCheckedChangeListener { _, on ->
                if (on) sel.add(pkg) else sel.remove(pkg)
                Data.select(context, sel.toSet()); Widget.refresh(context)
            }
        } as View)
    }

    private fun checkUpdate(manual: Boolean) = thread {
        val info = Updater.check(this)
        val err = if (info != null && Updater.canInstall(this)) Updater.downloadAndInstall(this, info) else null
        runOnUiThread {
            if (manual) Toast.makeText(this, err ?: Updater.status(this)
                ?: if (info == null) "Du hast die neueste Version" else "Version ${info.name} gefunden", Toast.LENGTH_LONG).show()
            if (err != null) draw()
        }
    }

    companion object {
        fun hasAccess(c: Context) = Settings.Secure.getString(c.contentResolver, "enabled_notification_listeners")
            ?.contains(c.packageName + "/") == true
    }
}
