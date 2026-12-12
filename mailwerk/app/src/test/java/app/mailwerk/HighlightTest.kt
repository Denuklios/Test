package app.mailwerk

import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onFirst
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import androidx.test.core.app.ActivityScenario
import androidx.test.core.app.ApplicationProvider
import app.mailwerk.data.Account
import app.mailwerk.data.Category
import app.mailwerk.data.Db
import app.mailwerk.data.FolderRole
import app.mailwerk.data.Message
import app.mailwerk.data.Prefs
import app.mailwerk.data.Security
import app.mailwerk.data.Repository
import app.mailwerk.mail.Threads
import app.mailwerk.ui.MainActivity
import app.mailwerk.ui.MainViewModel
import com.github.takahirom.roborazzi.captureRoboImage
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/** Hervorgehobenes Postfach: neue Mail -> Logo groß und blinkend; andere Postfächer nicht; alte Mails nicht. */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w393dp-h852dp-xhdpi")
class HighlightTest {
    @org.junit.Before fun deLocale() { java.util.Locale.setDefault(java.util.Locale.GERMAN) }
    @get:Rule val rule = createEmptyComposeRule()
    private val app get() = ApplicationProvider.getApplicationContext<android.app.Application>()
    @After fun clean() {
        Db.get(app).let { db -> db.accounts().forEach { db.deleteAccount(it.id) } }
        Repository.get(app).prefs.let { it.highlightAccounts = null; it.highlightShownUpTo = -1; it.lastMailbox = "unified" }
    }

    /** Beispiel-Logo (kein echtes Firmenlogo) */
    private fun logoFile(): String {
        val b = android.graphics.Bitmap.createBitmap(480, 200, android.graphics.Bitmap.Config.ARGB_8888)
        val c = android.graphics.Canvas(b); c.drawColor(android.graphics.Color.WHITE)
        val p = android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG).apply { color = 0xFFE0457B.toInt() }
        c.drawCircle(100f, 100f, 70f, p)
        p.color = 0xFF2B2B5E.toInt(); p.textSize = 64f; p.isFakeBoldText = true
        c.drawText("Firma", 190f, 122f, p)
        val f = java.io.File(app.filesDir, "logo_test.png"); f.outputStream().use { b.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, it) }
        return f.absolutePath
    }

    private fun mail(db: Db, acc: Long, folder: Long, uid: Long, from: String, subject: String, seen: Boolean = false, ageMin: Long = 100 - uid) =
        db.insertMessage(Message(accountId = acc, folderId = folder, uid = uid, messageId = "<$uid@x>", threadKey = Threads.key(acc, subject, "$uid"),
            fromName = from, fromAddr = "${from.lowercase()}@kunde.example", toAddrs = "", ccAddrs = "", replyTo = "",
            subject = subject, date = System.currentTimeMillis() - ageMin * 60_000, snippet = "Text", bodyHtml = null, bodyText = "Text",
            seen = seen, flagged = false, category = Category.PEOPLE, hasAttachments = false, unsubscribe = null, inReplyTo = null, references = null), emptyList())

    @Test fun newMailForHighlightedMailboxFlashesLogo() {
        val db = Db.get(app); db.accounts().forEach { db.deleteAccount(it.id) }
        val prefs = Repository.get(app).prefs; prefs.highlightAccounts = null; prefs.highlightShownUpTo = -1; prefs.lastMailbox = "unified"
        val privat = db.saveAccount(Account(0, "Robert", "robert@beispiel.de", "h", 993, Security.SSL, "h", 465, Security.SSL, "x", "x"))
        val firma = db.saveAccount(Account(0, "Firma", "hallo@firma.example", "h", 993, Security.SSL, "h", 465, Security.SSL, "x", "x",
            color = 0xFFE0457B.toInt(), logoPath = logoFile()))
        val pIn = db.upsertFolder(privat, "INBOX", "Posteingang", FolderRole.INBOX)
        val fIn = db.upsertFolder(firma, "INBOX", "Posteingang", FolderRole.INBOX)
        mail(db, firma, fIn, 1, "Alt", "Alte Mail", ageMin = 3 * 24 * 60)  // ungelesen, aber 3 Tage alt: wird nicht eingeblendet

        // Standard: Postfach mit Logo ist hervorgehoben, das ohne nicht
        assertTrue(prefs.isHighlighted(db.account(firma)!!)); assertFalse(prefs.isHighlighted(db.account(privat)!!))
        val vm = MainViewModel(app)
        vm.checkHighlight(); assertNull("alte Mails blinken nicht", vm.highlight.value)

        // neue Mail privat -> nichts; neue Mail für die Firma -> Einblendung
        mail(db, privat, pIn, 2, "Oma", "Kuchen am Sonntag"); vm.checkHighlight(); assertNull(vm.highlight.value)
        mail(db, firma, fIn, 3, "Kunde", "Auftrag Nr. 4711"); vm.checkHighlight()
        assertNotNull(vm.highlight.value); assertEquals(firma, vm.highlight.value!!.account.id)
        assertEquals("Auftrag Nr. 4711", vm.highlight.value!!.messages.first().subject)
        vm.highlight.value = null; vm.checkHighlight(); assertNull("nur einmal", vm.highlight.value)

        // ausgeschaltet -> keine Einblendung mehr
        prefs.highlightAccounts = emptySet(); mail(db, firma, fIn, 4, "Kunde", "Noch eine"); vm.checkHighlight(); assertNull(vm.highlight.value)
        prefs.highlightAccounts = null

        // Oberfläche: Mail kommt an, während die App offen ist
        val sc = ActivityScenario.launch(MainActivity::class.java)
        rule.waitUntil(10_000) { rule.onAllNodesWithText("Kuchen am Sonntag", useUnmergedTree = true).fetchSemanticsNodes().isNotEmpty() }
        rule.onRoot().captureRoboImage("build/screenshots/26_logo_in_liste.png")
        mail(db, firma, fIn, 5, "Kunde", "Rechnung Dezember"); db.notifyChanged()
        rule.waitUntil(10_000) { rule.onAllNodesWithText("NEUE MAIL", useUnmergedTree = true).fetchSemanticsNodes().isNotEmpty() }
        rule.mainClock.advanceTimeBy(300)
        rule.onRoot().captureRoboImage("build/screenshots/27_neue_mail_logo.png")
        assertTrue(rule.onAllNodesWithText("Rechnung Dezember", useUnmergedTree = true).fetchSemanticsNodes().isNotEmpty())
        rule.onAllNodesWithText("Jetzt öffnen", useUnmergedTree = true).onFirst().performClick()
        rule.waitUntil(10_000) { rule.onAllNodesWithText("NEUE MAIL", useUnmergedTree = true).fetchSemanticsNodes().isEmpty() }
        sc.close()
    }
}
