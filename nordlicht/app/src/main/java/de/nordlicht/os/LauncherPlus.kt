package de.nordlicht.os

import android.app.Notification
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.LauncherApps
import android.content.pm.ShortcutInfo
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.drawable.Drawable
import android.os.Handler
import android.os.Looper
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import org.json.JSONArray
import org.json.JSONObject
import org.xmlpull.v1.XmlPullParser
import java.util.Calendar
import java.util.WeakHashMap

/*
 * Das Beste aus den beliebten Startbildschirmen:
 *  - Ordner (alle)                      - Mitteilungspunkte + Vorschau (Nova, Pixel, Niagara)
 *  - App-Kurzbefehle beim langen Tippen (Pixel, Nova)
 *  - Symbolpakete aus dem Play Store (Nova)
 *  - Vorschläge nach Tageszeit (Pixel)  - frei belegbare Gesten (Nova)
 *  - Sicherung & Wiederherstellung (Nova)
 */

// ---------- Ordner ----------

object Folders {
    const val PREFIX = "ordner:"
    fun isFolder(key: String) = key.startsWith(PREFIX)

    private fun all(ctx: Context): JSONObject = try { JSONObject(Prefs(ctx).sp.getString("folders", "{}")!!) } catch (_: Exception) { JSONObject() }
    private fun save(ctx: Context, j: JSONObject) = Prefs(ctx).sp.edit().putString("folders", j.toString()).apply()

    fun name(ctx: Context, key: String) = all(ctx).optJSONObject(key)?.optString("name").orEmpty().ifEmpty { "Ordner" }
    fun apps(ctx: Context, key: String): MutableList<String> {
        val a = all(ctx).optJSONObject(key)?.optJSONArray("apps") ?: return mutableListOf()
        return MutableList(a.length()) { a.getString(it) }
    }
    fun keys(ctx: Context): List<String> = all(ctx).keys().asSequence().toList()

    fun set(ctx: Context, key: String, name: String, apps: List<String>) {
        val j = all(ctx); j.put(key, JSONObject().put("name", name).put("apps", JSONArray(apps))); save(ctx, j)
    }
    fun create(ctx: Context, name: String, apps: List<String>): String {
        val key = PREFIX + System.currentTimeMillis().toString(36)
        set(ctx, key, name, apps); return key
    }
    fun remove(ctx: Context, key: String) { val j = all(ctx); j.remove(key); save(ctx, j) }

    /** virtueller Eintrag, damit Ordner wie Apps auf Startseite und Leiste liegen */
    fun entry(ctx: Context, key: String) = AppEntry(key, name(ctx, key), name(ctx, key), "Ordner", null, false)

    /** Ordner-Symbol: bis zu 4 Mini-Symbole auf Glas */
    fun icon(apps: Apps, ctx: Context, key: String, s: Int, theme: NordTheme): Bitmap {
        val b = Bitmap.createBitmap(s, s, Bitmap.Config.ARGB_8888)
        val c = Canvas(b)
        val p = Paint(Paint.ANTI_ALIAS_FLAG)
        p.color = 0x40FFFFFF
        c.drawRoundRect(s * 0.06f, s * 0.06f, s * 0.94f, s * 0.94f, s * 0.26f, s * 0.26f, p)
        p.style = Paint.Style.STROKE; p.strokeWidth = s * 0.015f; p.color = 0x70FFFFFF
        c.drawRoundRect(s * 0.06f, s * 0.06f, s * 0.94f, s * 0.94f, s * 0.26f, s * 0.26f, p)
        val kids = apps(ctx, key).mapNotNull { apps.byKey(it) }.take(4)
        val m = (s * 0.36f).toInt()
        kids.forEachIndexed { i, a ->
            val ic = apps.icon(a, m, theme)
            val x = s * (if (i % 2 == 0) 0.13f else 0.51f); val y = s * (if (i < 2) 0.13f else 0.51f)
            c.drawBitmap(ic, x, y, null)
        }
        return b
    }
}

// ---------- Mitteilungen ----------

/** Liest die Mitteilungen mit (nur wenn erlaubt), damit Symbole einen Punkt bekommen */
class NordNotificationListener : NotificationListenerService() {
    override fun onListenerConnected() { Notifs.connected = true; Notifs.update(activeNotifications) }
    override fun onListenerDisconnected() { Notifs.connected = false }
    override fun onNotificationPosted(sbn: StatusBarNotification?) { try { Notifs.update(activeNotifications) } catch (_: Exception) {} }
    override fun onNotificationRemoved(sbn: StatusBarNotification?) { try { Notifs.update(activeNotifications) } catch (_: Exception) {} }
}

object Notifs {
    data class Item(val title: String, val text: String, val time: Long, val open: android.app.PendingIntent?)

    @Volatile var connected = false
    @Volatile private var byPkg: Map<String, List<Item>> = emptyMap()
    private val main = Handler(Looper.getMainLooper())
    private val listeners = WeakHashMap<Any, () -> Unit>()

    fun count(pkg: String) = byPkg[pkg]?.size ?: 0
    fun items(pkg: String) = byPkg[pkg].orEmpty()

    fun enabled(ctx: Context): Boolean {
        val s = android.provider.Settings.Secure.getString(ctx.contentResolver, "enabled_notification_listeners") ?: return false
        return s.contains(ComponentName(ctx, NordNotificationListener::class.java).flattenToString())
    }

    fun listen(owner: Any, f: () -> Unit) { synchronized(listeners) { listeners[owner] = f } }

    fun update(list: Array<StatusBarNotification>?) {
        val m = HashMap<String, MutableList<Item>>()
        for (n in list.orEmpty()) {
            val nf = n.notification
            if (n.isOngoing || nf.flags and Notification.FLAG_GROUP_SUMMARY != 0) continue
            if (nf.category == Notification.CATEGORY_TRANSPORT || nf.category == Notification.CATEGORY_SERVICE) continue
            val ex = nf.extras
            val title = ex.getCharSequence(Notification.EXTRA_TITLE)?.toString().orEmpty()
            val text = ex.getCharSequence(Notification.EXTRA_TEXT)?.toString().orEmpty()
            if (title.isEmpty() && text.isEmpty()) continue
            m.getOrPut(n.packageName) { ArrayList() } += Item(title, text, n.postTime, nf.contentIntent)
        }
        byPkg = m.mapValues { e -> e.value.sortedByDescending { it.time } }
        main.post { val l = synchronized(listeners) { listeners.values.toList() }; l.forEach { it() } }
    }

    /** kleiner Punkt oben rechts am Symbol */
    fun drawDot(c: Canvas, cx: Float, cy: Float, r: Float, n: Int, accent: Int) {
        if (n <= 0) return
        val p = Paint(Paint.ANTI_ALIAS_FLAG)
        p.color = 0x66000000; c.drawCircle(cx, cy + r * 0.12f, r * 1.08f, p)
        p.color = accent; c.drawCircle(cx, cy, r, p)
        p.color = if (Nord.luminance(accent) > 0.5f) 0xFF05060F.toInt() else 0xFFFFFFFF.toInt()
        p.textAlign = Paint.Align.CENTER; p.textSize = r * 1.25f; p.typeface = Nord.medium
        c.drawText(if (n > 9) "9+" else n.toString(), cx, cy + r * 0.44f, p)
    }
}

/** Punkt über einem App-Symbol (liegt im Overlay des Bildes) */
class BadgeDrawable(private val pkg: String, private val accent: Int) : Drawable() {
    override fun draw(c: Canvas) {
        val b = bounds; val r = b.width() * 0.13f
        Notifs.drawDot(c, b.right - r * 1.1f, b.top + r * 1.1f, r, Notifs.count(pkg), accent)
    }
    override fun setAlpha(a: Int) {}
    override fun setColorFilter(f: android.graphics.ColorFilter?) {}
    @Deprecated("alt") override fun getOpacity() = android.graphics.PixelFormat.TRANSLUCENT
}

// ---------- Kurzbefehle der Apps ----------

object Shortcuts {
    fun of(ctx: Context, app: AppEntry): List<ShortcutInfo> {
        val info = app.info ?: return emptyList()
        val la = ctx.getSystemService(LauncherApps::class.java)
        if (!la.hasShortcutHostPermission()) return emptyList()
        return try {
            val q = LauncherApps.ShortcutQuery().setPackage(info.componentName.packageName)
                .setQueryFlags(LauncherApps.ShortcutQuery.FLAG_MATCH_DYNAMIC or LauncherApps.ShortcutQuery.FLAG_MATCH_MANIFEST or LauncherApps.ShortcutQuery.FLAG_MATCH_PINNED)
            la.getShortcuts(q, info.user).orEmpty().filter { it.isEnabled }.sortedBy { it.rank }.take(4)
        } catch (_: Exception) { emptyList() }
    }

    fun start(ctx: Context, s: ShortcutInfo) {
        try { ctx.getSystemService(LauncherApps::class.java).startShortcut(s, null, null) } catch (_: Exception) {}
    }

    fun label(s: ShortcutInfo) = (s.shortLabel ?: s.longLabel ?: "").toString()
}

// ---------- Symbolpakete ----------

object IconPacks {
    private val ACTIONS = listOf("org.adw.launcher.THEMES", "com.novalauncher.THEME", "com.gau.go.launcherex.theme", "com.dlto.atom.launcher.THEME")

    /** installierte Symbolpakete: Paket → Name */
    fun installed(ctx: Context): List<Pair<String, String>> {
        val pm = ctx.packageManager
        val out = LinkedHashMap<String, String>()
        for (a in ACTIONS) for (r in try { pm.queryIntentActivities(Intent(a), 0) } catch (_: Exception) { emptyList() }) {
            val p = r.activityInfo.packageName
            out[p] = r.loadLabel(pm).toString()
        }
        return out.entries.map { it.key to it.value }.sortedBy { it.second.lowercase() }
    }

    @Volatile private var loadedPkg: String? = null
    @Volatile private var map: Map<String, String> = emptyMap()

    private fun load(ctx: Context, pkg: String) {
        if (loadedPkg == pkg) return
        val m = HashMap<String, String>()
        try {
            val res = ctx.packageManager.getResourcesForApplication(pkg)
            val id = res.getIdentifier("appfilter", "xml", pkg)
            val parser: XmlPullParser = if (id != 0) res.getXml(id) else {
                android.util.Xml.newPullParser().apply { setInput(res.assets.open("appfilter.xml"), "UTF-8") }
            }
            while (parser.next() != XmlPullParser.END_DOCUMENT) {
                if (parser.eventType != XmlPullParser.START_TAG || parser.name != "item") continue
                val comp = parser.getAttributeValue(null, "component") ?: continue
                val dr = parser.getAttributeValue(null, "drawable") ?: continue
                val c = comp.removePrefix("ComponentInfo{").removeSuffix("}")
                if (c.contains("/")) m[c] = dr
            }
        } catch (_: Exception) {}
        map = m; loadedPkg = pkg
    }

    /** Symbol aus dem Paket für diese App, sonst null */
    fun drawable(ctx: Context, pkg: String, comp: ComponentName): Drawable? {
        load(ctx, pkg)
        val name = map[comp.packageName + "/" + comp.className] ?: map[comp.packageName + "/" + comp.shortClassName] ?: return null
        return try {
            val res = ctx.packageManager.getResourcesForApplication(pkg)
            val id = res.getIdentifier(name, "drawable", pkg)
            if (id == 0) null else res.getDrawableForDensity(id, ctx.resources.displayMetrics.densityDpi, null)
        } catch (_: Exception) { null }
    }

    fun reset() { loadedPkg = null }
}

// ---------- Vorschläge nach Tageszeit ----------

object Suggest {
    fun count(ctx: Context, key: String, now: Long = System.currentTimeMillis()) {
        val p = Prefs(ctx)
        val j = try { JSONObject(p.sp.getString("usageHour", "{}")!!) } catch (_: Exception) { JSONObject() }
        val h = Calendar.getInstance().apply { timeInMillis = now }.get(Calendar.HOUR_OF_DAY)
        val a = j.optJSONArray(key) ?: JSONArray().apply { repeat(24) { put(0) } }
        a.put(h, a.optInt(h) + 1)
        j.put(key, a)
        p.sp.edit().putString("usageHour", j.toString()).apply()
    }

    /** Apps, die du um diese Uhrzeit meistens öffnest */
    fun top(ctx: Context, apps: List<AppEntry>, n: Int, now: Long = System.currentTimeMillis()): List<AppEntry> {
        val j = try { JSONObject(Prefs(ctx).sp.getString("usageHour", "{}")!!) } catch (_: Exception) { return emptyList() }
        val h = Calendar.getInstance().apply { timeInMillis = now }.get(Calendar.HOUR_OF_DAY)
        fun score(k: String): Double {
            val a = j.optJSONArray(k) ?: return 0.0
            var s = 0.0
            for (d in -2..2) s += a.optInt((h + d + 24) % 24) * (if (d == 0) 3.0 else if (kotlin.math.abs(d) == 1) 1.5 else 0.6)
            var tot = 0; for (i in 0 until 24) tot += a.optInt(i)
            return s + tot * 0.15
        }
        return apps.map { it to score(it.key) }.filter { it.second >= 1.0 }.sortedByDescending { it.second }.take(n).map { it.first }
    }
}

// ---------- Gesten ----------

object Gestures {
    val ACTIONS = listOf(
        "nichts" to "Nichts", "welle" to "Lichtwelle", "jarvis" to "Jarvis", "suche" to "Suche",
        "licht" to "Taschenlampe", "kamera" to "Kamera", "mitteilungen" to "Mitteilungen", "zentrale" to "Zentrale",
        "heute" to "Heute-Seite", "universum" to "Alle Apps",
    )
    fun get(ctx: Context, g: String, def: String) = Prefs(ctx).sp.getString("geste_$g", def)!!
    fun set(ctx: Context, g: String, v: String) = Prefs(ctx).sp.edit().putString("geste_$g", v).apply()
}

// ---------- Sicherung ----------

object Backup {
    /** alle Einstellungen als JSON (mit Typ, damit die Wiederherstellung genau passt) */
    fun export(ctx: Context): String {
        val o = JSONObject()
        for ((k, v) in Prefs(ctx).sp.all) {
            if (k.startsWith("asked_") || k == "jarvisDay") continue
            val t = when (v) { is Boolean -> "b"; is Int -> "i"; is Long -> "l"; is Float -> "f"; is Set<*> -> "s"; else -> "t" }
            o.put(k, JSONObject().put("t", t).put("v", if (v is Set<*>) JSONArray(v.toList()) else v))
        }
        return JSONObject().put("nordlicht", 1).put("version", BuildConfig.VERSION_NAME).put("zeit", System.currentTimeMillis()).put("prefs", o).toString(1)
    }

    /** true = eingespielt */
    fun restore(ctx: Context, json: String): Boolean {
        val root = try { JSONObject(json) } catch (_: Exception) { return false }
        val o = root.optJSONObject("prefs") ?: return false
        val e = Prefs(ctx).sp.edit().clear()   // genau den gesicherten Stand herstellen
        for (k in o.keys()) {
            val x = o.getJSONObject(k)
            when (x.optString("t")) {
                "b" -> e.putBoolean(k, x.getBoolean("v"))
                "i" -> e.putInt(k, x.getInt("v"))
                "l" -> e.putLong(k, x.getLong("v"))
                "f" -> e.putFloat(k, x.getDouble("v").toFloat())
                "s" -> e.putStringSet(k, x.getJSONArray("v").let { a -> (0 until a.length()).map { a.getString(it) }.toSet() })
                else -> e.putString(k, x.getString("v"))
            }
        }
        e.apply()
        return true
    }
}
