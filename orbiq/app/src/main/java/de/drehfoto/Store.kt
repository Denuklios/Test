package de.drehfoto

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.text.Normalizer
import java.util.Locale

/** Ein fotografierter Gegenstand: eine oder zwei Runden mit je N Bildern. */
class Obj(
    val id: String,
    var name: String,
    val created: Long,
    val rings: MutableList<Int>,
    var modus: String,
    var uploadedAt: Long = 0,
    var changedAt: Long = System.currentTimeMillis(),
    var aligned: Boolean = false,
) {
    /** Blickwinkel von oben je Runde in Grad (Lagesensor), NaN = unbekannt */
    var elev: MutableList<Double> = mutableListOf()
    /** 3D-Modell vorhanden (modell.glb/modell.stl), Zeitpunkt */
    var modelAt: Long = 0
    var modelOnline: Boolean = false

    val frames get() = rings.sum()
    val isUploaded get() = uploadedAt >= changedAt && uploadedAt > 0

    fun toJson() = JSONObject().apply {
        put("id", id); put("name", name); put("created", created); put("modus", modus)
        put("rings", JSONArray(rings)); put("uploadedAt", uploadedAt); put("changedAt", changedAt); put("aligned", aligned)
        put("elev", JSONArray(elev.map { if (it.isNaN()) -1.0 else it })); put("modelAt", modelAt); put("modelOnline", modelOnline)
    }

    companion object {
        fun fromJson(j: JSONObject): Obj {
            val r = j.optJSONArray("rings") ?: JSONArray()
            return Obj(
                j.getString("id"), j.optString("name"), j.optLong("created"),
                MutableList(r.length()) { r.getInt(it) }, j.optString("modus"),
                j.optLong("uploadedAt"), j.optLong("changedAt"), j.optBoolean("aligned"),
            ).apply {
                val e = j.optJSONArray("elev") ?: JSONArray()
                elev = MutableList(e.length()) { e.getDouble(it).let { v -> if (v < 0) Double.NaN else v } }
                modelAt = j.optLong("modelAt"); modelOnline = j.optBoolean("modelOnline")
            }
        }
    }
}

object Store {
    fun root(ctx: Context) = File(ctx.filesDir, "objekte").apply { mkdirs() }
    fun dir(ctx: Context, id: String) = File(root(ctx), id)
    fun frame(ctx: Context, id: String, ring: Int, i: Int) = File(dir(ctx, id), "r${ring}_%03d.jpg".format(i))

    fun list(ctx: Context): List<Obj> = (root(ctx).listFiles() ?: emptyArray())
        .mapNotNull { d -> runCatching { Obj.fromJson(JSONObject(File(d, "meta.json").readText())) }.getOrNull() }
        .sortedByDescending { it.created }

    fun load(ctx: Context, id: String): Obj? =
        runCatching { Obj.fromJson(JSONObject(File(dir(ctx, id), "meta.json").readText())) }.getOrNull()

    fun save(ctx: Context, o: Obj) {
        val d = dir(ctx, o.id).apply { mkdirs() }
        File(d, "meta.json").writeText(o.toJson().toString())
    }

    fun delete(ctx: Context, id: String) { dir(ctx, id).deleteRecursively() }

    /** Kurze, lesbare ID für die Web-Adresse, z. B. „teddy-blau-k3f9“. */
    fun newId(name: String): String {
        val base = Normalizer.normalize(
            name.lowercase(Locale.ROOT).replace("ä", "ae").replace("ö", "oe").replace("ü", "ue")
                .replace("ß", "ss").replace("æ", "ae").replace("ø", "oe").replace("å", "aa"),
            Normalizer.Form.NFD,
        ).replace(Regex("[^a-z0-9]+"), "-").trim('-').take(40).ifEmpty { "objekt" }
        val chars = "abcdefghijkmnpqrstuvwxyz23456789"
        val rnd = (1..4).map { chars.random() }.joinToString("")
        return "$base-$rnd"
    }
}

/** Kleine Einstellungen */
class Prefs(ctx: Context) {
    val sp = ctx.getSharedPreferences("drehfoto", Context.MODE_PRIVATE)
    var count: Int
        get() = sp.getInt("count", 36)
        set(v) = sp.edit().putInt("count", v).apply()
    var modus: String
        get() = sp.getString("modus", Modus.LAUFEN.name) ?: Modus.LAUFEN.name
        set(v) = sp.edit().putString("modus", v).apply()
}

enum class Modus(val titel: String, val kurz: String, val icon: Icon.Kind) {
    LAUFEN("Freehand", "Freehand", Icon.Kind.ORBIT),
    HAND("Spin", "Spin", Icon.Kind.PLATE),
    MOTOR("Autospin", "Autospin", Icon.Kind.MOTOR),
}
