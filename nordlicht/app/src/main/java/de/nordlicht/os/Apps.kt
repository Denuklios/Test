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
    val info: LauncherActivityInfo?,
    val work: Boolean,
    val builtin: Builtin? = null,
) {
    val pkg: String get() = info?.componentName?.packageName ?: "de.nordlicht.os"
    val system: Boolean get() = info != null && (info.applicationInfo.flags and ApplicationInfo.FLAG_SYSTEM) != 0
}

/** Eine eingebaute Nordlicht-App */
class Builtin(val id: String, val label: String, val glyph: String, val cls: Class<*>?, val category: String, val colorA: Int, val colorB: Int, val ext: String? = null)

object Builtins {
    val ALL = listOf(
        Builtin("telefon", "Telefon", "telefon", null, "Kommunikation", 0xFF6EF2C6.toInt(), 0xFF1A6CFF.toInt(), "de.nordlicht.telefon.PhoneActivity"),
        Builtin("nachrichten", "Nachrichten", "nachricht", null, "Kommunikation", 0xFFFFB36A.toInt(), 0xFF7A5CFF.toInt(), "de.nordlicht.telefon.MessagesActivity"),
        Builtin("kamera", "Kamera", "kamera", de.nordlicht.os.apps.CameraActivity::class.java, "Fotos & Video", 0xFFFF7AA8.toInt(), 0xFF7A5CFF.toInt()),
        Builtin("galerie", "Galerie", "bild", de.nordlicht.os.apps.GalleryActivity::class.java, "Fotos & Video", 0xFFFFC36A.toInt(), 0xFFFF6A8E.toInt()),
        Builtin("uhr", "Uhr", "uhr", de.nordlicht.os.apps.ClockActivity::class.java, "Werkzeuge", 0xFF6EC8FF.toInt(), 0xFF3A4BFF.toInt()),
        Builtin("rechner", "Rechner", "rechner", de.nordlicht.os.apps.CalcActivity::class.java, "Werkzeuge", 0xFFB58CFF.toInt(), 0xFF4B3AFF.toInt()),
        Builtin("notizen", "Notizen", "notiz", de.nordlicht.os.apps.NotesActivity::class.java, "Arbeit", 0xFFFFE27A.toInt(), 0xFFFF9F5A.toInt()),
        Builtin("kontakte", "Kontakte", "person", de.nordlicht.os.apps.ContactsActivity::class.java, "Kommunikation", 0xFF6EF2C6.toInt(), 0xFF2A8CFF.toInt()),
        Builtin("netz", "Netz", "welt", de.nordlicht.os.apps.BrowserActivity::class.java, "Werkzeuge", 0xFF5AE0FF.toInt(), 0xFF2A5CFF.toInt()),
        Builtin("musik", "Musik", "musik", de.nordlicht.os.apps.MusicActivity::class.java, "Musik & Hören", 0xFFFF6AD5.toInt(), 0xFF6A3AFF.toInt()),
        Builtin("kalender", "Kalender", "kalender", de.nordlicht.os.apps.CalendarActivity::class.java, "Arbeit", 0xFF6EF2A0.toInt(), 0xFF1A9C8C.toInt()),
        Builtin("wetter", "Wetter", "sonne", de.nordlicht.os.apps.WeatherActivity::class.java, "Werkzeuge", 0xFFFFD36A.toInt(), 0xFF4AA8FF.toInt()),
    )
    fun key(b: Builtin) = "nord:" + b.id
    fun byId(id: String) = ALL.firstOrNull { it.id == id }

    /** System-Apps, die Nordlicht ersetzt → id der Nordlicht-App (oder null) */
    private val BY_PKG = listOf(
        "kamera" to Regex("com\\.nothing\\.camera|com\\.google\\.android\\.GoogleCamera|com\\.android\\.camera2?|org\\.codeaurora\\.snapcam"),
        "galerie" to Regex("com\\.google\\.android\\.apps\\.photos(go)?|com\\.nothing\\.gallery|com\\.android\\.gallery3d"),
        "uhr" to Regex("com\\.(google\\.)?android\\.deskclock|com\\.nothing\\.(desk)?clock"),
        "rechner" to Regex("com\\.google\\.android\\.calculator|com\\.android\\.calculator2|com\\.nothing\\.calculator"),
        "kontakte" to Regex("com\\.(google\\.)?android\\.contacts"),
        "netz" to Regex("com\\.android\\.chrome|com\\.android\\.browser"),
        "musik" to Regex("com\\.android\\.music"),
        "wetter" to Regex("com\\.nothing\\.weather"),
        "kalender" to Regex("com\\.(google\\.)?android\\.calendar"),
        "notizen" to Regex("com\\.nothing\\.notes"),
        "telefon" to Regex("com\\.(google\\.)?android\\.dialer|com\\.nothing\\.dialer|com\\.android\\.phone"),
        "nachrichten" to Regex("com\\.google\\.android\\.apps\\.messaging|com\\.android\\.mms|com\\.android\\.messaging|com\\.nothing\\.messaging"),
    )

    fun replacementFor(ctx: Context, a: AppEntry): String? {
        if (a.builtin != null || !a.system) return null
        val phone = TelefonApp.isInstalled(ctx)
        BY_PKG.firstOrNull { it.second.matches(a.pkg) }?.let { return if (!phone && (it.first == "telefon" || it.first == "nachrichten")) null else it.first }
        val pm = ctx.packageManager
        val intents = listOf(
            "kamera" to Intent("android.media.action.STILL_IMAGE_CAMERA"),
            "galerie" to Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_APP_GALLERY),
            "kontakte" to Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_APP_CONTACTS),
            "kalender" to Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_APP_CALENDAR),
            "rechner" to Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_APP_CALCULATOR),
            "uhr" to Intent(android.provider.AlarmClock.ACTION_SHOW_ALARMS),
        ) + if (phone) listOf("telefon" to Intent(Intent.ACTION_DIAL), "nachrichten" to Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_APP_MESSAGING)) else emptyList()
        return intents.firstOrNull { (_, i) -> try { i.setPackage(a.pkg); pm.queryIntentActivities(i, 0).isNotEmpty() } catch (_: Exception) { false } }?.first
    }
}


/** Liest die Apps des Handys und zeichnet sie im Nordlicht-Stil. */
class Apps(private val ctx: Context) {
    private val la = ctx.getSystemService(LauncherApps::class.java)
    private val prefs = Prefs(ctx)
    private val iconCache = HashMap<String, Bitmap>()
    var all: List<AppEntry> = emptyList()
        private set
    /** von Nordlicht ersetzte System-Apps */
    var replaced: Set<String> = emptySet()
        private set
    var replacedBy: Map<String, String> = emptyMap()
        private set
    /** Telefon-App fehlt noch → Startbildschirm bietet die Installation an */
    var onNeedCompanion: (() -> Unit)? = null

    fun reload() {
        val ren = prefs.renames()
        val me = Process.myUserHandle()
        val users: List<UserHandle> = try { ctx.getSystemService(UserManager::class.java).userProfiles } catch (_: Exception) { listOf(me) }
        val out = ArrayList<AppEntry>()
        for (u in users) {
            val acts = try { la.getActivityList(null, u) } catch (_: Exception) { emptyList() }
            for (a in acts) {
                if (a.componentName.packageName == ctx.packageName || a.componentName.packageName == TelefonApp.PKG) continue
                val work = u != me
                val key = keyOf(a.componentName, work)
                val orig = a.label?.toString() ?: a.componentName.packageName
                val label = ren.optString(key, "").ifEmpty { Renames.default(a.componentName.packageName) ?: orig }
                out += AppEntry(key, label, orig, categoryOf(a.applicationInfo), a, work)
            }
        }
        for (b in Builtins.ALL) out += AppEntry(Builtins.key(b), ren.optString(Builtins.key(b), "").ifEmpty { b.label }, b.label, b.category, null, false, b)
        val rep = HashMap<String, String>()
        if (prefs.replaceSystem) for (a in out) Builtins.replacementFor(ctx, a)?.let { rep[a.key] = Builtins.key(Builtins.byId(it)!!) }
        replacedBy = rep; replaced = rep.keys
        // Leiste und Favoriten: Originale gegen Nordlicht-Apps tauschen
        if (rep.isNotEmpty()) {
            fun swap(l: MutableList<String>) = l.map { rep[it] ?: it }.distinct().toMutableList()
            val d = prefs.dock; val sd = swap(d); if (sd != d) prefs.dock = sd
            val f = prefs.favorites; val sf = swap(f); if (sf != f) prefs.favorites = sf
        }
        all = out.sortedWith(compareBy(java.text.Collator.getInstance(java.util.Locale.GERMAN)) { it.label })
        iconCache.clear()
    }

    fun visible(): List<AppEntry> { val h = prefs.hidden.toSet(); return all.filter { it.key !in h && it.key !in replaced } }
    fun isHidden(a: AppEntry) = a.key in replaced || a.key in prefs.hidden
    fun byKey(key: String) = if (Folders.isFolder(key)) (if (key in Folders.keys(ctx)) Folders.entry(ctx, key) else null) else all.firstOrNull { it.key == key }

    fun launch(app: AppEntry, src: Rect? = null) {
        prefs.countLaunch(app.key)
        Suggest.count(ctx, app.key)
        app.builtin?.let { b ->
            if (b.ext != null) {
                if (!TelefonApp.isInstalled(ctx)) { onNeedCompanion?.invoke(); return }
                try { ctx.startActivity(Intent().setClassName(TelefonApp.PKG, b.ext).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } catch (_: Exception) {}
                return
            }
            try { ctx.startActivity(Intent(ctx, b.cls!!).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), src?.let { r -> android.app.ActivityOptions.makeClipRevealAnimation(android.view.View(ctx), r.left, r.top, r.width(), r.height()).toBundle() }) }
            catch (_: Exception) { try { ctx.startActivity(Intent(ctx, b.cls!!).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } catch (_: Exception) {} }
            return
        }
        val info = app.info ?: return
        try { la.startMainActivity(info.componentName, info.user, src, null) }
        catch (_: Exception) {
            ctx.packageManager.getLaunchIntentForPackage(app.pkg)?.let { ctx.startActivity(it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
        }
    }

    fun openInfo(app: AppEntry) {
        val info = app.info ?: return
        try { la.startAppDetailsActivity(info.componentName, info.user, null, null) } catch (_: Exception) {}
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
            "nord:telefon",
            "nord:nachrichten",
            "nord:netz",
            "nord:kamera",
            all.firstOrNull { it.pkg.contains("whatsapp") }?.key ?: "nord:galerie",
        ).distinct()
        return list.take(5)
    }

    // ---------- Symbole ----------

    fun icon(app: AppEntry, sizePx: Int, theme: NordTheme): Bitmap {
        if (Folders.isFolder(app.key)) return Folders.icon(this, ctx, app.key, sizePx, theme)
        val style = prefs.iconStyle
        // Symbolpaket aus dem Play Store (wie bei Nova): fertige Symbole, unverändert
        val pack = prefs.iconPack
        if (pack.isNotEmpty() && app.info != null) {
            val pk = app.key + "|" + sizePx + "|pack:" + pack
            iconCache[pk]?.let { return it }
            IconPacks.drawable(ctx, pack, app.info.componentName)?.let { d ->
                val b = Bitmap.createBitmap(sizePx, sizePx, Bitmap.Config.ARGB_8888)
                d.setBounds(0, 0, sizePx, sizePx); d.draw(Canvas(b))
                iconCache[pk] = b; return b
            }
        }
        val ck = app.key + "|" + sizePx + "|" + style + "|" + theme.id + theme.iconVersion + prefs.iconShape
        iconCache[ck]?.let { return it }
        // Thema mit eigenen Symbolen: Unterlage aus dem Thema, Zeichen in Themenfarbe (außer „Rund pur“)
        if (theme.iconFrame != null && style != "pur") themedFrame(theme, sizePx, app.key)?.let { frame ->
            val bmp = app.builtin?.let { b -> renderThemedBuiltin(b, frame, sizePx, theme) }
                ?: renderThemedApp(try { app.info!!.getIcon(ctx.resources.displayMetrics.densityDpi) } catch (_: Exception) { null } ?: ctx.packageManager.defaultActivityIcon, frame, sizePx, theme)
            iconCache[ck] = bmp; return bmp
        }
        app.builtin?.let { b -> return renderBuiltin(b, sizePx, style, theme).also { iconCache[ck] = it } }
        val d = try { app.info!!.getIcon(ctx.resources.displayMetrics.densityDpi) } catch (_: Exception) { null }
            ?: ctx.packageManager.defaultActivityIcon
        val bmp = when (style) {
            "einheitlich" -> renderUniform(d, sizePx, theme)
            "pur" -> renderPure(d, sizePx)
            else -> renderGlass(d, sizePx, theme)
        }
        iconCache[ck] = bmp
        return bmp
    }

    private val frameCache = HashMap<String, Bitmap>()
    private val squareIcons get() = prefs.iconShape == "eckig"

    /** Umriss der Themen-Symbole: Kreis oder Quadrat mit weich gerundeten Ecken */
    private fun shapePath(s: Int, inset: Float): android.graphics.Path = android.graphics.Path().apply {
        val r = android.graphics.RectF(inset, inset, s - inset, s - inset)
        if (squareIcons) addRoundRect(r, r.width() * 0.24f, r.width() * 0.24f, android.graphics.Path.Direction.CW)
        else addOval(r, android.graphics.Path.Direction.CW)
    }

    /** Kugeln mit Schneehaube: Zeichen etwas tiefer, mitten auf die Kugel */
    /** Weihnachtskugeln: die Kugel sitzt unter Krone und Schnee – Zeichen kleiner und auf die Kugelmitte */
    private fun bauble(theme: NordTheme) = theme.iconFrames.size > 1 && !squareIcons
    private fun glyphShift(theme: NordTheme, s: Int) = if (bauble(theme)) s * 0.085f else 0f

    private fun themedFrame(theme: NordTheme, s: Int, appKey: String = ""): Bitmap? {
        val sq = squareIcons
        val own = theme.iconFrame!!.replace("-symbol.png", "-symbol-eckig.png").takeIf { sq && java.io.File(it).exists() }
        // bunte Varianten (z. B. Weihnachtskugeln): jede App fest eine Farbe
        val base = if (own == null && theme.iconFrames.size > 1) theme.iconFrames[Math.floorMod(appKey.hashCode(), theme.iconFrames.size)] else theme.iconFrame
        val k = base + "|" + s + "|" + theme.iconVersion + "|" + sq
        frameCache[k]?.let { return it }
        val src = try { android.graphics.BitmapFactory.decodeFile(own ?: base) } catch (_: Exception) { null } ?: return null
        val out = Bitmap.createBitmap(s, s, Bitmap.Config.ARGB_8888)
        val c = Canvas(out); val p = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
        val ball = !sq && theme.iconFrames.size > 1
        // weicher Schatten unter der Unterlage
        p.color = 0x66000000; p.maskFilter = android.graphics.BlurMaskFilter(s * 0.05f, android.graphics.BlurMaskFilter.Blur.NORMAL)
        c.save(); c.translate(0f, s * 0.025f)
        if (ball) c.drawCircle(s * 0.5f, s * 0.585f, s * 0.37f, p) else c.drawPath(shapePath(s, s * 0.06f), p)
        c.restore(); p.maskFilter = null
        p.color = 0xFFFFFFFF.toInt()   // volle Deckkraft für das Bild – sonst wirkt es blass
        // Weihnachtskugel: Kugel füllt das Feld (Krone darf bis an den Rand), statt klein in der Mitte zu sitzen
        if (ball) { val z = 1.109f; c.drawBitmap(src, null, android.graphics.RectF(s * (0.5f - z / 2), s * (0.585f - 0.6f * z), s * (0.5f + z / 2), s * (0.585f + 0.4f * z)), p) }
        else if (!sq || own != null) c.drawBitmap(src, null, android.graphics.RectF(s * 0.03f, s * 0.03f, s * 0.97f, s * 0.97f), p)
        else {
            // eckig aus der runden Unterlage: Mitte vergrößert in die abgerundete Form legen
            c.save(); c.clipPath(shapePath(s, s * 0.06f))
            val m = s * 0.12f
            c.drawBitmap(src, null, android.graphics.RectF(-m, -m, s + m, s + m), p)
            c.restore()
            p.style = Paint.Style.STROKE; p.strokeWidth = s * 0.012f; p.color = 0x40FFFFFF
            c.drawPath(shapePath(s, s * 0.066f), p); p.style = Paint.Style.FILL
        }
        src.recycle(); frameCache[k] = out; return out
    }

    private fun glyphPaint(theme: NordTheme, s: Int) = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = theme.iconGlyph
        val dark = Nord.luminance(theme.iconGlyph) < 0.4f
        setShadowLayer(s * 0.035f, 0f, s * 0.012f, if (dark) 0x66FFFFFF else 0xAA000000.toInt())
    }

    private fun renderThemedBuiltin(b: Builtin, frame: Bitmap, s: Int, theme: NordTheme): Bitmap {
        val bmp = frame.copy(Bitmap.Config.ARGB_8888, true)
        val r = s / 2f
        val gy = glyphShift(theme, s)
        drawGlyph(Canvas(bmp), b.glyph, r, r + gy, r * (if (bauble(theme)) 0.40f else 0.42f), glyphPaint(theme, s))
        return bmp
    }

    /** Fremde App auf der Themen-Unterlage: ihr Motiv (Monochrom/Vordergrund) in der Zeichenfarbe des Themas */
    private fun renderThemedApp(d: Drawable, frame: Bitmap, s: Int, theme: NordTheme): Bitmap {
        val bmp = frame.copy(Bitmap.Config.ARGB_8888, true)
        val c = Canvas(bmp); val r = s / 2f
        val g = Bitmap.createBitmap(s, s, Bitmap.Config.ARGB_8888); val gc = Canvas(g)
        val mono = if (android.os.Build.VERSION.SDK_INT >= 33 && d is AdaptiveIconDrawable) d.monochrome else null
        val glyph: Drawable? = mono ?: (d as? AdaptiveIconDrawable)?.foreground
        if (glyph != null) { val pad = (s * 0.3f).toInt(); glyph.setBounds(-pad, -pad, s + pad, s + pad); glyph.draw(gc) }
        else { val m = (s * 0.27f).toInt(); d.setBounds(m, m, s - m, s - m); d.draw(gc) }
        val gp = Paint(Paint.ANTI_ALIAS_FLAG)
        if (mono != null) gp.colorFilter = PorterDuffColorFilter(theme.iconGlyph, PorterDuff.Mode.SRC_IN)
        else {
            // Helligkeit des Motivs behalten, in Zeichenfarbe einfärben
            val cm = ColorMatrix().apply { setSaturation(0f) }
            val k = 1.25f
            cm.postConcat(ColorMatrix(floatArrayOf(
                android.graphics.Color.red(theme.iconGlyph) / 255f * k, 0f, 0f, 0f, 0f,
                0f, android.graphics.Color.green(theme.iconGlyph) / 255f * k, 0f, 0f, 0f,
                0f, 0f, android.graphics.Color.blue(theme.iconGlyph) / 255f * k, 0f, 0f,
                0f, 0f, 0f, 1f, 0f)))
            gp.colorFilter = ColorMatrixColorFilter(cm)
        }
        // Schatten des Motivs
        val sh = g.extractAlpha(); val sp = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = 0x99000000.toInt(); maskFilter = android.graphics.BlurMaskFilter(s * 0.03f, android.graphics.BlurMaskFilter.Blur.NORMAL) }
        c.save()
        if (bauble(theme)) {
            val cy = r + glyphShift(theme, s); val k = 0.66f
            c.clipPath(android.graphics.Path().apply { addCircle(r, cy, s * 0.31f, android.graphics.Path.Direction.CW) })
            c.translate(r, cy); c.scale(k, k); c.translate(-r, -r)
        } else c.clipPath(shapePath(s, r * 0.2f))
        c.drawBitmap(sh, 0f, s * 0.012f, sp); c.drawBitmap(g, 0f, 0f, gp); c.restore()
        sh.recycle(); g.recycle()
        return bmp
    }

    /** Eigene Symbole der Nordlicht-Apps: Glyphe auf Nordlicht-Verlauf */
    private fun renderBuiltin(b: Builtin, s: Int, style: String, theme: NordTheme): Bitmap {
        val bmp = Bitmap.createBitmap(s, s, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)
        val p = Paint(Paint.ANTI_ALIAS_FLAG)
        val r = s / 2f
        val a = if (style == "einheitlich") theme.accent else b.colorA
        val bb = if (style == "einheitlich") theme.accent2 else b.colorB
        if (style == "pur") {
            p.shader = LinearGradient(0f, 0f, s.toFloat(), s.toFloat(), a, bb, Shader.TileMode.CLAMP)
            c.drawRoundRect(s * 0.06f, s * 0.06f, s * 0.94f, s * 0.94f, s * 0.26f, s * 0.26f, p)
        } else {
            p.shader = RadialGradient(r * 0.7f, r * 0.55f, r * 1.4f, intArrayOf(Nord.mix(a, 0xFFFFFFFF.toInt(), 0.15f), bb, Nord.mix(bb, 0xFF05060F.toInt(), 0.55f)), floatArrayOf(0f, 0.6f, 1f), Shader.TileMode.CLAMP)
            c.drawCircle(r, r, r * 0.92f, p)
            // Glanzlicht
            p.shader = LinearGradient(0f, 0f, 0f, s * 0.5f, 0x66FFFFFF, 0x00FFFFFF, Shader.TileMode.CLAMP)
            c.drawOval(r * 0.35f, r * 0.14f, r * 1.65f, r * 0.95f, p)
            p.shader = null; p.style = Paint.Style.STROKE; p.strokeWidth = s * 0.015f; p.color = 0x55FFFFFF
            c.drawCircle(r, r, r * 0.92f, p); p.style = Paint.Style.FILL
        }
        p.shader = null; p.color = 0xFFFFFFFF.toInt()
        p.setShadowLayer(s * 0.03f, 0f, s * 0.01f, 0x55000000)
        drawGlyph(c, b.glyph, r, r, r * 0.46f, p)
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
