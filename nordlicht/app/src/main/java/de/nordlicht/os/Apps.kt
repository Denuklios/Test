package de.nordlicht.os

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.content.pm.LauncherActivityInfo
import android.content.pm.LauncherApps
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.ColorMatrix
import android.graphics.ColorMatrixColorFilter
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.PorterDuff
import android.graphics.PorterDuffColorFilter
import android.graphics.RadialGradient
import android.graphics.Rect
import android.graphics.Shader
import android.graphics.drawable.AdaptiveIconDrawable
import android.graphics.drawable.Drawable
import android.net.Uri
import android.os.Process
import android.os.UserHandle
import android.os.UserManager

/** Eine startbare App */
class AppEntry(
    val key: String,
    val label: String,
    val originalLabel: String,
    val category: String,
    val info: LauncherActivityInfo,
    val work: Boolean,
) {
    val pkg: String get() = info.componentName.packageName
}

/** Liest die Apps des Handys und zeichnet sie im Nordlicht-Stil. */
class Apps(private val ctx: Context) {
    private val la = ctx.getSystemService(LauncherApps::class.java)
    private val prefs = Prefs(ctx)
    private val iconCache = HashMap<String, Bitmap>()
    var all: List<AppEntry> = emptyList()
        private set

    fun reload() {
        val ren = prefs.renames()
        val me = Process.myUserHandle()
        val users: List<UserHandle> = try { ctx.getSystemService(UserManager::class.java).userProfiles } catch (_: Exception) { listOf(me) }
        val out = ArrayList<AppEntry>()
        for (u in users) {
            val acts = try { la.getActivityList(null, u) } catch (_: Exception) { emptyList() }
            for (a in acts) {
                if (a.componentName.packageName == ctx.packageName) continue
                val work = u != me
                val key = keyOf(a.componentName, work)
                val orig = a.label?.toString() ?: a.componentName.packageName
                val label = ren.optString(key, "").ifEmpty { Renames.default(a.componentName.packageName) ?: orig }
                out += AppEntry(key, label, orig, categoryOf(a.applicationInfo), a, work)
            }
        }
        all = out.sortedWith(compareBy(java.text.Collator.getInstance(java.util.Locale.GERMAN)) { it.label })
        iconCache.clear()
    }

    fun visible(): List<AppEntry> { val h = prefs.hidden.toSet(); return all.filter { it.key !in h } }
    fun byKey(key: String) = all.firstOrNull { it.key == key }

    fun launch(app: AppEntry, src: Rect? = null) {
        prefs.countLaunch(app.key)
        try { la.startMainActivity(app.info.componentName, app.info.user, src, null) }
        catch (_: Exception) {
            ctx.packageManager.getLaunchIntentForPackage(app.pkg)?.let { ctx.startActivity(it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
        }
    }

    fun openInfo(app: AppEntry) {
        try { la.startAppDetailsActivity(app.info.componentName, app.info.user, null, null) } catch (_: Exception) {}
    }

    fun uninstall(app: AppEntry) {
        try {
            ctx.startActivity(Intent(Intent.ACTION_DELETE, Uri.parse("package:" + app.pkg)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        } catch (_: Exception) {}
    }

    /** Die meistbenutzten Apps */
    fun frequent(n: Int): List<AppEntry> {
        val u = prefs.usage()
        return visible().filter { u.optInt(it.key) > 0 }.sortedByDescending { u.optInt(it.key) }.take(n)
    }

    /** Beim ersten Start eine sinnvolle Leiste: Telefon, Nachrichten, Browser, Kamera, Fotos */
    fun defaultDock(): List<String> {
        val pm = ctx.packageManager
        fun resolve(i: Intent): String? {
            val pkg = pm.resolveActivity(i, 0)?.activityInfo?.packageName ?: return null
            if (pkg == "android") return null
            return all.firstOrNull { it.pkg == pkg && !it.work }?.key
        }
        val list = listOfNotNull(
            resolve(Intent(Intent.ACTION_DIAL)),
            resolve(Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:"))),
            resolve(Intent(Intent.ACTION_VIEW, Uri.parse("https://example.com"))),
            resolve(Intent("android.media.action.STILL_IMAGE_CAMERA")),
            all.firstOrNull { it.pkg.contains("whatsapp") }?.key,
        ).distinct()
        return list.take(5)
    }

    // ---------- Symbole ----------

    fun icon(app: AppEntry, sizePx: Int, theme: NordTheme): Bitmap {
        val style = prefs.iconStyle
        val ck = app.key + "|" + sizePx + "|" + style + "|" + theme.id
        iconCache[ck]?.let { return it }
        val d = try { app.info.getIcon(ctx.resources.displayMetrics.densityDpi) } catch (_: Exception) { null }
            ?: ctx.packageManager.defaultActivityIcon
        val bmp = when (style) {
            "einheitlich" -> renderUniform(d, sizePx, theme)
            "pur" -> renderPure(d, sizePx)
            else -> renderGlass(d, sizePx, theme)
        }
        iconCache[ck] = bmp
        return bmp
    }

    /** Originalsymbol, rund freigestellt, in einer leuchtenden Glaskugel */
    private fun renderGlass(d: Drawable, s: Int, theme: NordTheme): Bitmap {
        val bmp = Bitmap.createBitmap(s, s, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)
        val r = s / 2f
        val p = Paint(Paint.ANTI_ALIAS_FLAG)
        // Inhalt: Symbol rund ausgeschnitten
        val inner = Bitmap.createBitmap(s, s, Bitmap.Config.ARGB_8888)
        val ic = Canvas(inner)
        if (d is AdaptiveIconDrawable) {
            val pad = (s * 0.25f).toInt()
            d.background?.let { it.setBounds(-pad, -pad, s + pad, s + pad); it.draw(ic) }
            d.foreground?.let { it.setBounds(-pad, -pad, s + pad, s + pad); it.draw(ic) }
        } else {
            p.color = 0xFF0E1630.toInt(); ic.drawCircle(r, r, r, p)
            val m = (s * 0.17f).toInt()
            d.setBounds(m, m, s - m, s - m); d.draw(ic)
        }
        p.shader = android.graphics.BitmapShader(inner, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP)
        c.drawCircle(r, r, r * 0.94f, p)
        p.shader = null
        // Glanz oben
        p.shader = LinearGradient(0f, 0f, 0f, s * 0.6f, 0x55FFFFFF, 0x00FFFFFF, Shader.TileMode.CLAMP)
        c.drawOval(s * 0.16f, s * 0.05f, s * 0.84f, s * 0.5f, p)
        // farbiger Lichtrand
        p.shader = LinearGradient(0f, 0f, s.toFloat(), s.toFloat(), Nord.alpha(theme.accent, 0xD0), Nord.alpha(theme.accent2, 0x90), Shader.TileMode.CLAMP)
        p.style = Paint.Style.STROKE
        p.strokeWidth = s * 0.035f
        c.drawCircle(r, r, r * 0.94f, p)
        inner.recycle()
        return bmp
    }

    /** Alle Symbole einfarbig – nichts erinnert mehr an die bunten Original-Apps */
    private fun renderUniform(d: Drawable, s: Int, theme: NordTheme): Bitmap {
        val bmp = Bitmap.createBitmap(s, s, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)
        val r = s / 2f
        val p = Paint(Paint.ANTI_ALIAS_FLAG)
        p.shader = RadialGradient(r * 0.7f, r * 0.5f, s.toFloat(), Nord.alpha(theme.accent, 0x50), Nord.alpha(theme.skyBottom, 0xE0), Shader.TileMode.CLAMP)
        c.drawCircle(r, r, r * 0.94f, p)
        p.shader = null
        p.style = Paint.Style.STROKE; p.strokeWidth = s * 0.03f; p.color = Nord.alpha(theme.accent, 0x90)
        c.drawCircle(r, r, r * 0.94f, p)
        // Motiv: Monochrom-Ebene (Android 13+) oder Vordergrund, sonst das ganze Symbol
        var glyph: Drawable? = null
        if (d is AdaptiveIconDrawable) {
            glyph = if (android.os.Build.VERSION.SDK_INT >= 33) d.monochrome ?: d.foreground else d.foreground
        }
        val g = Bitmap.createBitmap(s, s, Bitmap.Config.ARGB_8888)
        val gc = Canvas(g)
        if (glyph != null) {
            val pad = (s * 0.25f).toInt()
            glyph.setBounds(-pad, -pad, s + pad, s + pad); glyph.draw(gc)
        } else {
            val m = (s * 0.22f).toInt(); d.setBounds(m, m, s - m, s - m); d.draw(gc)
        }
        val gp = Paint(Paint.ANTI_ALIAS_FLAG)
        if (android.os.Build.VERSION.SDK_INT >= 33 && d is AdaptiveIconDrawable && d.monochrome != null) {
            gp.colorFilter = PorterDuffColorFilter(theme.accent, PorterDuff.Mode.SRC_IN)
        } else {
            // Helligkeit behalten, Farbe durch Akzent ersetzen
            val cm = ColorMatrix().apply { setSaturation(0f) }
            val tint = ColorMatrix(floatArrayOf(
                android.graphics.Color.red(theme.accent) / 255f * 1.2f, 0f, 0f, 0f, 0f,
                0f, android.graphics.Color.green(theme.accent) / 255f * 1.2f, 0f, 0f, 0f,
                0f, 0f, android.graphics.Color.blue(theme.accent) / 255f * 1.2f, 0f, 0f,
                0f, 0f, 0f, 1f, 0f))
            cm.postConcat(tint)
            gp.colorFilter = ColorMatrixColorFilter(cm)
        }
        c.save()
        val clip = android.graphics.Path().apply { addCircle(r, r, r * 0.9f, android.graphics.Path.Direction.CW) }
        c.clipPath(clip)
        c.drawBitmap(g, 0f, 0f, gp)
        c.restore()
        g.recycle()
        return bmp
    }

    /** Original, nur rund und ohne Rahmen */
    private fun renderPure(d: Drawable, s: Int): Bitmap {
        val bmp = Bitmap.createBitmap(s, s, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)
        if (d is AdaptiveIconDrawable) {
            val clip = android.graphics.Path().apply { addCircle(s / 2f, s / 2f, s / 2f * 0.94f, android.graphics.Path.Direction.CW) }
            c.clipPath(clip)
            val pad = (s * 0.25f).toInt()
            d.background?.let { it.setBounds(-pad, -pad, s + pad, s + pad); it.draw(c) }
            d.foreground?.let { it.setBounds(-pad, -pad, s + pad, s + pad); it.draw(c) }
        } else {
            val m = (s * 0.06f).toInt(); d.setBounds(m, m, s - m, s - m); d.draw(c)
        }
        return bmp
    }

    companion object {
        fun keyOf(cn: ComponentName, work: Boolean) = (if (work) "w:" else "") + cn.flattenToShortString()

        val CATEGORIES = listOf("Kommunikation", "Fotos & Video", "Musik & Hören", "Unterwegs", "Spiele", "Arbeit", "Nachrichten", "Werkzeuge", "System")

        fun categoryOf(ai: ApplicationInfo): String {
            val pkg = ai.packageName.lowercase()
            return when {
                ai.category == ApplicationInfo.CATEGORY_SOCIAL || Regex("whatsapp|telegram|signal|messag|mms|sms|dialer|contacts|phone|facebook|instagram|snapchat|tiktok|mail|gm\\b|outlook|mailwerk").containsMatchIn(pkg) -> "Kommunikation"
                ai.category == ApplicationInfo.CATEGORY_GAME -> "Spiele"
                ai.category == ApplicationInfo.CATEGORY_IMAGE || ai.category == ApplicationInfo.CATEGORY_VIDEO || Regex("camera|photo|gallery|youtube|netflix|disney|video").containsMatchIn(pkg) -> "Fotos & Video"
                ai.category == ApplicationInfo.CATEGORY_AUDIO || Regex("spotify|music|podcast|radio|audible").containsMatchIn(pkg) -> "Musik & Hören"
                ai.category == ApplicationInfo.CATEGORY_MAPS || Regex("maps|navi|waze|rejseplan|dsb|bahn|uber").containsMatchIn(pkg) -> "Unterwegs"
                ai.category == ApplicationInfo.CATEGORY_NEWS -> "Nachrichten"
                ai.category == ApplicationInfo.CATEGORY_PRODUCTIVITY || Regex("office|docs|sheets|drive|calendar|kalender|auftrag|notion|slack|teams").containsMatchIn(pkg) -> "Arbeit"
                (ai.flags and ApplicationInfo.FLAG_SYSTEM) != 0 && Regex("settings|android|google|nothing|vending").containsMatchIn(pkg) -> "System"
                else -> "Werkzeuge"
            }
        }
    }
}

/** Neue Namen für die Systembausteine, damit nichts nach Android klingt */
object Renames {
    private val map = mapOf(
        "com.android.settings" to "Systemsteuerung",
        "com.android.vending" to "App-Laden",
        "com.google.android.googlequicksearchbox" to "Websuche",
        "com.google.android.apps.messaging" to "Nachrichten",
        "com.google.android.dialer" to "Telefon",
        "com.google.android.contacts" to "Kontakte",
        "com.google.android.apps.photos" to "Fotos",
        "com.google.android.deskclock" to "Uhr",
        "com.google.android.calendar" to "Kalender",
        "com.google.android.gm" to "Post",
        "com.google.android.apps.maps" to "Karten",
        "com.google.android.youtube" to "Videos",
        "com.android.chrome" to "Netz",
        "com.google.android.apps.docs" to "Ablage",
        "com.google.android.documentsui" to "Dateien",
        "com.google.android.apps.nbu.files" to "Dateien",
        "com.google.android.calculator" to "Rechner",
        "com.nothing.camera" to "Kamera",
        "com.google.android.GoogleCamera" to "Kamera",
        "com.google.android.apps.wellbeing" to "Bildschirmzeit",
    )
    fun default(pkg: String): String? = map[pkg]
}
