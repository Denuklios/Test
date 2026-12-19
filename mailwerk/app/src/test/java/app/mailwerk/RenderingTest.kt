package app.mailwerk

import app.mailwerk.mail.EncodedWords
import app.mailwerk.mail.HtmlSanitizer
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File
import java.util.Base64

class RenderingTest {
    @org.junit.Before fun deLocale() { java.util.Locale.setDefault(java.util.Locale.GERMAN) }
    private fun b64(b: ByteArray) = Base64.getEncoder().encodeToString(b)

    @Test fun emojiSplitAcrossEncodedWords() {
        val bytes = "🎄 Weihnachtsangebote".toByteArray()
        // Emoji (4 Bytes) mitten durchgeschnitten – so schicken es manche Newsletter-Systeme
        val subject = "=?UTF-8?B?${b64(bytes.copyOfRange(0, 2))}?= =?UTF-8?B?${b64(bytes.copyOfRange(2, bytes.size))}?="
        assertEquals("🎄 Weihnachtsangebote", EncodedWords.decode(subject))
        assertEquals("Grüße 🎅 aus Køge", EncodedWords.decode("=?utf-8?Q?Gr=C3=BC=C3=9Fe_=F0=9F?= =?utf-8?Q?=8E=85_aus_K=C3=B8ge?="))
        assertEquals("Hallo Welt", EncodedWords.decode("Hallo =?ISO-8859-1?Q?Welt?="))
        assertEquals("a b", EncodedWords.decode("=?UTF-8?Q?a?= =?ISO-8859-1?Q?_b?="))
        assertEquals("Normaler Betreff", EncodedWords.decode("Normaler Betreff"))
    }

    @Test fun rawUtf8HeaderReadAsLatin1IsRepaired() {
        val broken = String("🎄 Jul i Danmark – æøå".toByteArray(), Charsets.ISO_8859_1)
        assertEquals("🎄 Jul i Danmark – æøå", EncodedWords.decode(broken))
        assertEquals("Grüße", EncodedWords.decode("Grüße")) // echtes Latin-1 bleibt unverändert
    }

    @Test fun emojiImagesBecomeEmojiText() {
        val r = HtmlSanitizer.sanitize("""<p>Frohe Weihnachten <img src="https://cdn.x.de/emoji/1f384.png" alt="🎄" width="20" height="20"></p>
            <img src="https://cdn.x.de/hero.jpg" alt="Banner" width="600">""", blockRemote = true, darkMode = false)
        assertTrue(r.html.contains("Frohe Weihnachten 🎄"))
        assertEquals(1, r.remoteImages)
    }

    /** TikTok-Mail: Text links + großes Bild rechts -> auf dem Handy war der Text nur ein Buchstabe breit */
    @Test fun sideBySideColumnsStackAndWordsStayWhole() {
        val html = """<table width="600" style="width:600px"><tr>
            <td style="padding:0 24px"><h1>Dein großer Moment ist da</h1></td>
            <td width="320"><img src="https://cdn.x/hero.png" width="320" height="400"></td></tr>
            <tr><td colspan="2">Hallo</td></tr></table>
            <table width="600"><tr><td><table width="100%"><tr><th>Artikel</th><th>Menge</th><th>Preis</th></tr>
            <tr><td>Kappe</td><td>12</td><td>144,00 €</td></tr></table>
            <p>https://www.example.com/sehr/langer/pfad/zur/rechnung/2026117/download?token=abcdefghijklmnopqrstuvwxyz</p></td></tr></table>"""
        val doc = org.jsoup.Jsoup.parse(HtmlSanitizer.sanitize(html, blockRemote = true, darkMode = false).html)
        // nebeneinander -> untereinander
        assertEquals(2, doc.select("td.mw-stack").size)
        assertTrue(doc.select("td.mw-stack").first()!!.text().contains("Dein großer Moment"))
        // normale Tabellen (Rechnung) bleiben Tabellen
        assertTrue(doc.select("td:contains(Kappe)").none { it.hasClass("mw-stack") })
        // keine Trennung mitten im Wort mehr …
        val css = doc.select("style").html()
        assertFalse(css.contains("overflow-wrap:anywhere"))
        // … aber lange Links bekommen Umbruchstellen, damit nichts über den Rand ragt
        assertTrue(doc.select("p").last()!!.text(), doc.select("p").last()!!.wholeText().contains("\u200B"))
        assertTrue(doc.select("h1").text() == "Dein großer Moment ist da")
    }

    /** zweite TikTok-Mail: eigenes CSS „word-break:break-all“ + Nachbarzelle mit 100 % -> ein Buchstabe pro Zeile */
    @Test fun zeroWidthFloatWrapperDoesNotSqueezeText() {
        // TikTok: alles steckt in <div style="float:left;width:0"> – mit max-width:100% wurde daraus 0 px Breite
        val src = """<html><head><style>body,html{margin:0 auto!important;padding:0!important;height:100%!important;background:#fff}</style></head><body>
<div style="display:none;font-size:1px;max-height:0;max-width:0;opacity:0;overflow:hidden">Herzlichen Glückwunsch zu deinem Video!</div>
<div style="width:375px;max-width:375px;margin:0 auto;font-family:Arial;background:#fff"><div style="float:left;width:0"><div style="width:375px;margin:0 auto"><div style="width:375px;max-width:375px;margin:0 auto">
<table role="presentation" cellspacing="0" cellpadding="0" style="width:100%;border:0;margin:0 auto"><tbody><tr>
<td style="text-align:center;vertical-align:baseline;width:100%;height:170px"><table role="presentation" style="width:100%"><tbody><tr><td style="text-align:left;max-width:203px"><a href="#" style="display:block"><div style="margin:24px 0 0 32px;font-size:36px;font-weight:700;color:#202020;line-height:1.2">Dein großer Moment</div></a>
<div style="padding:12px 0 0 32px;font-size:15px;white-space:nowrap">Name</div></td><td><div style="width:140px;height:120px;background:#fdd"></div></td></tr></tbody></table></td></tr></tbody></table>
<div style="margin:0 auto;width:326px;margin-top:20px"><a href="#" style="color:#fff;line-height:48px;display:block;text-align:center;border-radius:8px;background-color:#FE2C55;height:48px;width:326px"><span style="font-size:15px;font-weight:700;white-space:nowrap">Zu TikTok wechseln</span></a></div>
<div style="margin:26px auto 8px;font-size:24px;font-weight:700;text-align:center">Dein TikTok ist ein Hit!</div>
<div style="margin:0 auto;width:206px;font-size:15px;line-height:19px;word-break:break-all">Dabei ist Spaß doch mit das schönste was man haben kann... ...</div>
<div style="margin:0 auto;font-size:15px;color:#555;text-align:center">Du hast eine ungelesene Nachricht</div>
<div style="width:327px;margin:0 24px;padding-top:36px"><div style="font-size:15px;color:#595959;text-align:center">Bist du mit dem Inhalt dieser E-Mail zufrieden?</div></div>
</div></div></div></div></body></html>
"""
        val out = HtmlSanitizer.sanitize(src, blockRemote = true, darkMode = false).html
        val doc = org.jsoup.Jsoup.parse(out)
        assertTrue(doc.select("[style]").none { val st = it.attr("style"); it.text().isNotBlank() && !st.contains("display:none") && Regex("(?<![-\\w])width\\s*:\\s*0(px)?\\s*(;|$)").containsMatchIn(st) })
        assertTrue(doc.select("[style*=max-width:0]").all { it.attr("style").contains("display:none") }) // versteckte Vorschau bleibt versteckt
        File("build/render-check").apply { mkdirs() }.let { File(it, "tiktok.html").writeText(out) }
    }

    @Test fun noLetterByLetterColumns() {
        val html = """<style>.t{word-break:break-all}</style>
            <table width="100%"><tr><td class="t">Du hast eine ungelesene Nachricht</td><td width="100%"></td></tr></table>
            <table width="100%"><tr><td style="word-break:break-all">Zweite Zeile</td><td style="width:100%"><img src="https://x/y.png" width="100%"></td></tr></table>
            <table><tr><td style="width:600px">links</td><td>rechts</td></tr></table>"""
        val out = HtmlSanitizer.sanitize(html, blockRemote = true, darkMode = false).html
        assertFalse(out.contains("break-all"))
        val doc = org.jsoup.Jsoup.parse(out)
        assertTrue(doc.select("td[width]").none { it.attr("width").contains("100") })     // 100 %-Nachbar entfernt
        assertFalse(doc.select("td[style*=width:100%]").any { it.hasClass("mw-stack").not() && it.parent()!!.children().size > 1 })
        assertFalse(doc.select("td:contains(links)").attr("style").contains("width:100%")) // feste Breite neben Nachbar -> auto/gestapelt
    }

    @Test fun fixedWidthNewsletterFitsPhone() {
        val html = """<html><head><style>.wrap{width:640px;min-width:640px} @media only screen{.x{width:600px}}</style></head><body>
            <table width="640" cellpadding="0" style="width:640px;margin:0 auto"><tr><td width="640" nowrap>
              <div class="wrap"><h1>Opdatering af dine kontooplysninger – en meget lang overskrift der skal ombrydes</h1>
              <img src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" width="600" height="300" alt="">
              <p style="width: 620px">Som en del af vores fortsatte arbejde med at overholde de gældende finansielle regler og retningslinjer.</p>
              <table width="600"><tr><td width="300">Venstre kolonne med tekst</td><td width="300">Højre kolonne med tekst</td></tr></table>
              <a href="https://example.com/averyveryveryveryveryveryveryveryveryveryverylongurlwithoutbreaks/abcdefghijklmnopqrstuvwxyz0123456789">https://example.com/averyveryveryveryveryveryveryveryveryveryverylongurlwithoutbreaks/abcdefghijklmnopqrstuvwxyz0123456789</a>
              </div></td></tr></table></body></html>"""
        val r = HtmlSanitizer.sanitize(html, blockRemote = true, darkMode = true)
        assertFalse(r.html.contains("640px")); assertFalse(r.html.contains("width=\"640\""))
        assertFalse(r.html.contains("nowrap"))
        File("build/render-check").apply { mkdirs() }.let { File(it, "newsletter.html").writeText(r.html) }
    }

    @Test fun signatureFormattingAndLogo() {
        val body = "Hallo Anna,\n\ndanke!\n\n-- \n**Max Mustermann**\n*Musterfirma*\nwww.beispiel.dk · hej@beispiel.dk\n[Logo]\n\n> zitierte Zeile"
        val h = app.mailwerk.mail.TextFormat.toHtml(body, hasLogo = true)
        assertTrue(h.contains("<b>Max Mustermann</b>")); assertTrue(h.contains("<i>Musterfirma</i>"))
        assertTrue(h.contains("href=\"https://www.beispiel.dk\"")); assertTrue(h.contains("href=\"mailto:hej@beispiel.dk\""))
        assertTrue(h.contains("cid:signatur-logo@mailwerk")); assertTrue(h.contains("<blockquote"))
        assertFalse(app.mailwerk.mail.TextFormat.toPlain(body).contains("[Logo]"))
        assertFalse(app.mailwerk.mail.TextFormat.toHtml(body, hasLogo = false).contains("cid:"))
        // 5*3 = 15 darf nicht kursiv werden
        assertFalse(app.mailwerk.mail.TextFormat.inline("5 * 3 = 15 und 2 * 4").contains("<i>"))

        val acc = app.mailwerk.data.Account(1, "Ich", "ich@x.de", "h", 1, app.mailwerk.data.Security.SSL, "h", 1, app.mailwerk.data.Security.SSL, "u", "")
        val logo = app.mailwerk.mail.OutgoingAttachment("logo.png", "image/png", ByteArray(100) { 1 })
        val msg = app.mailwerk.mail.MailClient(acc, "x").buildMessage("a@b.de", "", "", "Test", body, emptyList(), null, null, logo)
        val out = java.io.ByteArrayOutputStream().also { msg.writeTo(it) }.toString()
        assertTrue(out.contains("multipart/related")); assertTrue(out.contains("Content-ID: <signatur-logo@mailwerk>"))
    }
}
