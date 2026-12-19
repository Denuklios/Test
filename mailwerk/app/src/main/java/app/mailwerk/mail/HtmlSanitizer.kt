package app.mailwerk.mail

import org.jsoup.Jsoup
import org.jsoup.nodes.Document
import org.jsoup.nodes.Element

/**
 * Macht HTML-Mails sicher und privat (Idee aus FairEmail, HEY und Apple Mail Datenschutz):
 * – entfernt Skripte, Formulare, iFrames
 * – erkennt und entfernt Tracking-Pixel (Lesebestätigungen ohne Zustimmung)
 * – blockiert externe Bilder, bis der Nutzer sie freigibt
 */
object HtmlSanitizer {
    data class Result(val html: String, val trackers: Int, val remoteImages: Int)

    private val trackerPatterns = listOf(
        "/track/open", "/open.aspx", "/open.php", "/o.gif", "/wf/open", "/e/o/", "/trk", "/tracking/", "/pixel", "/beacon",
        "/imp?", "/openmail", "/mo/", "/eo?", "/oo/", "email-open", "mailtrack.io", "mailtrack", "sidekickopen", "t.sidekick",
        "list-manage.com/track", "mandrillapp.com/track", "sendgrid.net/wf/open", "mailgun.org/o/", "/emimp/", "emltrk.com",
        "bananatag", "yesware", "mixmax.com/api/track", "getnotify.com", "streak.com", "superhuman.com", "pixel.wp.com",
        "google-analytics.com", "doubleclick.net", "facebook.com/tr", "exct.net", "links.m.", "cmail19.com/t/", "cmail20.com/t/",
        "createsend", "mktoweb", "mkt_tok", "hubspotlinks", "hs-analytics", "/open/", "newsletter2go.com/o", "sendinblue.com/track",
        "rdr.", "eu.rmail", "cleverreach.com/tr", "mailjet.com/oo", "awstrack.me", "klclick", "trk.klaviyo"
    )

    fun isTracker(img: Element): Boolean {
        val src = img.attr("src").lowercase()
        if (src.isBlank() || src.startsWith("cid:") || src.startsWith("data:")) return false
        val w = img.attr("width").filter { it.isDigit() }.toIntOrNull()
        val h = img.attr("height").filter { it.isDigit() }.toIntOrNull()
        val style = img.attr("style").lowercase().replace(" ", "")
        if ((w != null && w <= 2) && (h == null || h <= 2)) return true
        if ((h != null && h <= 2) && (w == null || w <= 2)) return true
        if (style.contains("display:none") || style.contains("visibility:hidden") ||
            style.contains("width:1px") || style.contains("height:1px") || style.contains("width:0") || style.contains("height:0")) return true
        return trackerPatterns.any { src.contains(it) }
    }

    fun sanitize(html: String, blockRemote: Boolean, darkMode: Boolean): Result {
        val doc: Document = Jsoup.parse(html)
        doc.select("script, noscript, iframe, frame, frameset, object, embed, applet, form, input, button, select, textarea, link[rel=stylesheet], meta[http-equiv], base").remove()
        // Event-Handler & javascript:-Links entfernen
        doc.getAllElements().forEach { el ->
            el.attributes().asList().map { it.key }.filter { it.lowercase().startsWith("on") }.forEach { el.removeAttr(it) }
            if (el.attr("href").trim().lowercase().startsWith("javascript:")) el.removeAttr("href")
        }
        var trackers = 0
        var remote = 0
        doc.select("img").forEach { img ->
            if (isTracker(img)) { img.remove(); trackers++; return@forEach }
            val src = img.attr("src")
            if (blockRemote && (src.startsWith("http://", true) || src.startsWith("https://", true) || src.startsWith("//"))) {
                // Emojis als Bild (z. B. 🎄 in Newslettern): statt Platzhalter das Emoji aus dem alt-Text zeigen
                val alt = img.attr("alt").trim()
                val small = (img.attr("width").filter { it.isDigit() }.toIntOrNull() ?: 999) <= 48 ||
                    (img.attr("height").filter { it.isDigit() }.toIntOrNull() ?: 999) <= 48 || src.contains("emoji", true)
                if (alt.isNotEmpty() && alt.length <= 12 && (small || alt.any { Character.isSurrogate(it) })) {
                    img.replaceWith(org.jsoup.nodes.TextNode(alt)); return@forEach
                }
                img.attr("data-blocked-src", src)
                img.attr("src", "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7")
                img.attr("style", img.attr("style") + ";min-width:24px;min-height:24px;background:#8884;border-radius:4px")
                remote++
            }
        }
        if (blockRemote) {
            // Hintergrundbilder und externe CSS-Ressourcen blockieren
            doc.select("[background]").forEach { it.removeAttr("background"); remote++ }
            doc.select("[style*=url(]").forEach { el ->
                el.attr("style", el.attr("style").replace(Regex("url\\(\\s*['\"]?https?:[^)]*\\)", RegexOption.IGNORE_CASE), "none"))
            }
            doc.select("style").forEach { st ->
                st.html(st.html().replace(Regex("url\\(\\s*['\"]?https?:[^)]*\\)", RegexOption.IGNORE_CASE), "none")
                    .replace(Regex("@import[^;]+;", RegexOption.IGNORE_CASE), ""))
            }
        }
        doc.select("a[href]").forEach { it.attr("rel", "noopener noreferrer") }
        fitToWidth(doc)
        return Result(wrap(doc.body().html(), darkMode), trackers, remote)
    }

    private val fixedWidth = Regex("(?i)(?<![-\\w])(min-width|width)\\s*:\\s*(\\d{3,4})(\\.\\d+)?px")

    private fun Element.isCell() = tagName() == "td" || tagName() == "th"
    private fun Element.hasSiblingCell() = isCell() && (parent()?.children()?.count { it.isCell() } ?: 0) > 1
    private fun Element.siblingCellsHaveText() = parent()?.children()?.any { it !== this && it.isCell() && it.text().isNotBlank() } == true

    private val longToken = Regex("\\S{28,}")

    /**
     * Sehr lange Wörter/Links (ohne Leerzeichen) bekommen unsichtbare Umbruchstellen –
     * sonst schieben sie die ganze Mail über den Bildschirmrand. Normale Wörter bleiben ganz.
     */
    private fun breakLongTokens(doc: Document) {
        doc.body().select("*").flatMap { it.textNodes() }.forEach { tn ->
            val t = tn.wholeText
            if (!longToken.containsMatchIn(t)) return@forEach
            tn.text(t.replace(longToken) { m ->
                val sb = StringBuilder(); var run = 0
                m.value.forEach { ch ->
                    sb.append(ch); run++
                    if (ch in "/?&=.-_,;:#" || run >= 18) { sb.append('\u200B'); run = 0 }
                }
                sb.toString()
            })
        }
    }

    /** feste Breite eines Elements in px (Attribut oder style), null = keine */
    private fun pxWidth(el: Element): Int? {
        el.attr("width").trim().takeIf { it.isNotEmpty() && !it.contains('%') }?.filter { it.isDigit() }?.toIntOrNull()?.let { return it }
        return Regex("(?i)(?<![-\\w])width\\s*:\\s*(\\d{2,4})(\\.\\d+)?px").find(el.attr("style"))?.groupValues?.get(1)?.toIntOrNull()
    }

    /**
     * Spalten nebeneinander (Text links, großes Bild rechts) passen nicht aufs Handy:
     * solche Zeilen werden untereinander gestapelt – wie es Mail-Apps auf dem Handy machen.
     * Nur bei breiten Spalten (≥ 200 px oder großes Bild), damit normale Tabellen (Rechnungen) bleiben.
     */
    private fun stackWideColumns(doc: Document) {
        doc.select("tr").forEach { tr ->
            val cells = tr.children().filter { it.tagName() == "td" || it.tagName() == "th" }
            val filled = cells.filter { c -> c.text().isNotBlank() || c.select("img").isNotEmpty() }
            if (filled.size < 2) return@forEach
            val wide = cells.any { c -> (pxWidth(c) ?: 0) >= 200 || c.select("img").any { (pxWidth(it) ?: 0) >= 200 } }
            if (!wide) return@forEach
            cells.forEach { c ->
                // leere Abstandsspalten weglassen, Inhaltsspalten volle Breite
                if (c.text().isBlank() && c.select("img").isEmpty()) c.attr("style", c.attr("style") + ";display:none!important")
                else c.addClass("mw-stack")
            }
        }
    }

    /** Newsletter sind oft fest 600–800 px breit -> auf Displaybreite umrechnen, nichts abschneiden. */
    /** Umbruch zwischen beliebigen Buchstaben (word-break:break-all usw.) aus dem Mail-CSS entfernen */
    private val letterBreak = Regex("(?i)(word-break\\s*:\\s*(break-all|break-word)|overflow-wrap\\s*:\\s*anywhere|word-wrap\\s*:\\s*anywhere|line-break\\s*:\\s*anywhere)\\s*(!important)?")
    private fun noLetterBreaks(doc: Document) {
        doc.select("[style]").forEach { el -> el.attr("style").let { st -> if (letterBreak.containsMatchIn(st)) el.attr("style", st.replace(letterBreak, "word-break:normal")) } }
        doc.select("style").forEach { st -> st.html().let { css -> if (letterBreak.containsMatchIn(css)) st.html(css.replace(letterBreak, "word-break:normal")) } }
    }

    /** Gmail-Trick (z. B. TikTok): ganzer Inhalt in <div style="float:left;width:0">. Mit max-width:100%
     *  bekäme alles darin 0 px Breite → ein Buchstabe pro Zeile. Solche Hüllen werden normale Blöcke. */
    private val zeroWidth = Regex("(?i)(?<![-\\w])(max-)?width\\s*:\\s*0(px)?\\s*(!important)?\\s*(;|$)")
    private val floatDecl = Regex("(?i)(?<![-\\w])float\\s*:\\s*(left|right)\\s*(!important)?\\s*(;|$)")
    private val hidden = Regex("(?i)display\\s*:\\s*none")
    private fun unzeroWrappers(doc: Document) {
        doc.select("[style]").forEach { el ->
            val st = el.attr("style")
            if (el.tagName() == "img" || !zeroWidth.containsMatchIn(st) || hidden.containsMatchIn(st)) return@forEach
            if (el.text().isBlank() && el.select("img").isEmpty()) return@forEach
            el.attr("style", st.replace(zeroWidth, "").replace(floatDecl, ""))
        }
    }

    fun fitToWidth(doc: Document) {
        unzeroWrappers(doc)
        noLetterBreaks(doc)
        stackWideColumns(doc)
        breakLongTokens(doc)
        doc.select("[width]").forEach { el ->
            val v = el.attr("width").trim()
            val n = v.filter { it.isDigit() }.toIntOrNull()
            if (n != null && n > 300 && !v.contains('%')) {
                if (el.hasSiblingCell()) { el.removeAttr("width"); return@forEach }
                el.attr("width", "100%")
                if (el.tagName() == "img") el.removeAttr("height")
            }
        }
        doc.select("[style]").forEach { el ->
            val st = el.attr("style")
            val sib = el.hasSiblingCell()
            if (st.contains("width", true)) el.attr("style", st.replace(fixedWidth) { m ->
                if (m.groupValues[2].toInt() > 300) (if (m.groupValues[1].equals("min-width", true)) "min-width:0" else if (sib) "width:auto" else "width:100%") else m.value
            })
        }
        // Zellen mit 100 % neben anderen Zellen drücken die Nachbarn auf Buchstabenbreite zusammen
        doc.select("td[width~=^\\s*(9\\d|100)\\s*%], th[width~=^\\s*(9\\d|100)\\s*%]").forEach { if (it.hasSiblingCell() && it.siblingCellsHaveText()) it.removeAttr("width") }
        doc.select("td[style*=width], th[style*=width]").forEach { el ->
            if (el.hasSiblingCell() && el.siblingCellsHaveText()) el.attr("style", el.attr("style").replace(Regex("(?i)(?<![-\\w])width\\s*:\\s*(9\\d|100)(\\.\\d+)?%"), "width:auto"))
        }
        doc.select("style").forEach { st ->
            val css = st.html()
            if (css.contains("width", true)) st.html(css.replace(fixedWidth) { m ->
                if (m.groupValues[2].toInt() > 300) (if (m.groupValues[1].equals("min-width", true)) "min-width:0" else "width:100%") else m.value
            })
        }
        doc.select("[nowrap]").removeAttr("nowrap")
    }

    fun textToHtml(text: String, darkMode: Boolean): String {
        val escaped = text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
        val linked = escaped.replace(Regex("(https?://[^\\s<]+)")) { "<a href=\"${it.value}\">${it.value}</a>" }
        // Zitate (> …) einrücken
        val quoted = linked.lines().joinToString("\n") { l ->
            if (l.startsWith("&gt;")) "<span style=\"color:#888\">$l</span>" else l
        }
        return wrap("<div style=\"white-space:pre-wrap;word-wrap:break-word\">$quoted</div>", darkMode)
    }

    private fun wrap(body: String, dark: Boolean): String {
        val css = if (dark)
            "body{background:transparent;color:#e4e5ee} a{color:#9ecaff} img{filter:brightness(.9)} " +
                "body *{background-color:transparent!important;color:inherit!important;border-color:#444!important}"
        else "body{background:#fff;color:#1b1b1f} a{color:#0b57d0}"
        return """<!doctype html><html lang="de"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>html,body{margin:0;padding:0}body{padding:4px 2px;font-family:sans-serif;font-size:15px;line-height:1.45;word-wrap:break-word;overflow-wrap:break-word}
*{max-width:100%!important;box-sizing:border-box}
html,body{width:100%!important;overflow-x:hidden}
img{max-width:100%!important;height:auto!important}
table{max-width:100%!important;table-layout:auto!important}
td,th{word-break:normal;overflow-wrap:break-word;hyphens:auto}
.mw-stack{display:block!important;width:100%!important;max-width:100%!important;float:none!important}
.mw-stack img{height:auto!important}
pre,code{white-space:pre-wrap!important;word-break:break-word}
blockquote{margin:0 0 0 6px;padding-left:10px;border-left:3px solid #8886} $css</style></head><body>$body</body></html>"""
    }

    fun snippet(text: String, max: Int = 180): String =
        text.replace(Regex("(?m)^>.*$"), " ").replace(Regex("\\s+"), " ").trim().take(max)

    fun htmlToText(html: String): String {
        val doc = Jsoup.parse(html)
        doc.select("style, script, head").remove()
        doc.select("br").append("\\n"); doc.select("p, div, tr, li, h1, h2, h3").prepend("\\n")
        return doc.text().replace("\\n", "\n").replace(Regex("\n{3,}"), "\n\n").trim()
    }
}
