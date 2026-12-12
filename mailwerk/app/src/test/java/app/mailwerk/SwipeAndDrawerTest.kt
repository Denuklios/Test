package app.mailwerk

import androidx.compose.ui.test.hasContentDescription
import androidx.compose.ui.test.junit4.createEmptyComposeRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onFirst
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.swipeRight
import androidx.test.core.app.ActivityScenario
import androidx.test.core.app.ApplicationProvider
import app.mailwerk.data.Db
import app.mailwerk.ui.MainActivity
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w393dp-h852dp-xhdpi")
class SwipeAndDrawerTest {
    @org.junit.Before fun deLocale() { java.util.Locale.setDefault(java.util.Locale.GERMAN) }
    @get:Rule val rule = createEmptyComposeRule()

    @Test fun swipeArchiveSlidesOutAndListCloses() {
        val ctx = ApplicationProvider.getApplicationContext<android.content.Context>()
        val db = Db.get(ctx)
        db.accounts().forEach { db.deleteAccount(it.id) } // frische Testdaten, unabhängig von anderen Tests
        ScreenshotTest.seed()
        val sc = ActivityScenario.launch(MainActivity::class.java)
        rule.waitForIdle()
        // die Liste wird im Hintergrund geladen -> warten, bis die Mail sichtbar ist
        rule.waitUntil(10_000) { rule.onAllNodesWithText("Termin nächste Woche", useUnmergedTree = true).fetchSemanticsNodes().size == 1 }
        rule.mainClock.autoAdvance = false
        rule.onAllNodesWithText("Termin nächste Woche", useUnmergedTree = true).onFirst().performTouchInput { swipeRight() }
        // mitten in der Animation ist die Mail noch da (gleitet/schrumpft), noch nichts ausgeführt
        rule.mainClock.advanceTimeBy(120)
        val inbox = db.listMessages(null, null, null).count { it.subject == "Termin nächste Woche" }
        assertEquals(1, inbox)
        rule.mainClock.autoAdvance = true
        rule.waitForIdle(); Thread.sleep(400); rule.waitForIdle()
        // danach archiviert und aus der Liste verschwunden
        assertEquals(0, db.listMessages(null, null, null).count { it.subject == "Termin nächste Woche" })
        assertEquals(0, rule.onAllNodesWithText("Termin nächste Woche", useUnmergedTree = true).fetchSemanticsNodes().size)
        assertTrue(rule.onAllNodesWithText("Steuerbüro Klein", substring = true, useUnmergedTree = true).fetchSemanticsNodes().isNotEmpty())

        // „Rückgängig“: Mail kommt zurück -> muss normal dastehen, ohne stehengebliebenen Wisch-Balken
        val archived = db.search("Termin nächste Woche").single()
        val inboxFolder = db.folders(archived.accountId).first { it.role == app.mailwerk.data.FolderRole.INBOX }
        kotlinx.coroutines.runBlocking { app.mailwerk.data.Repository.get(ctx).moveTo(archived, inboxFolder) }
        db.notifyChanged()
        rule.waitUntil(10_000) { rule.onAllNodesWithText("Termin nächste Woche", useUnmergedTree = true).fetchSemanticsNodes().isNotEmpty() }
        rule.waitForIdle(); Thread.sleep(300); rule.waitForIdle()
        assertEquals("kein stehengebliebener Balken „Archivieren“", 0,
            rule.onAllNodesWithText("Archivieren", useUnmergedTree = true).fetchSemanticsNodes().size)
        sc.close()
    }

    @Test fun drawerAccountCollapses() {
        Db.get(ApplicationProvider.getApplicationContext<android.content.Context>()).let { db -> db.accounts().forEach { db.deleteAccount(it.id) } }
        app.mailwerk.data.Repository.get(ApplicationProvider.getApplicationContext()).prefs.drawerExpanded = null
        ScreenshotTest.seed()
        val sc = ActivityScenario.launch(MainActivity::class.java)
        rule.waitForIdle()
        rule.waitUntil(10_000) { rule.onAllNodes(hasContentDescription("Menü")).fetchSemanticsNodes().isNotEmpty() }
        rule.onAllNodes(hasContentDescription("Menü")).onFirst().performClick()
        rule.waitForIdle()
        // Schublade fährt animiert auf – warten statt sofort prüfen
        runCatching { rule.waitUntil(5_000) { rule.onAllNodesWithText("Gesendet", useUnmergedTree = true).fetchSemanticsNodes().isNotEmpty() } }
        assertTrue(rule.onAllNodesWithText("Gesendet", useUnmergedTree = true).fetchSemanticsNodes().isNotEmpty())
        rule.onAllNodes(hasContentDescription("Einklappen"), useUnmergedTree = true).onFirst().performClick()
        rule.waitForIdle()
        assertEquals(0, rule.onAllNodesWithText("Gesendet", useUnmergedTree = true).fetchSemanticsNodes().size)
        rule.onAllNodes(hasContentDescription("Aufklappen"), useUnmergedTree = true).onFirst().performClick()
        rule.waitForIdle()
        assertTrue(rule.onAllNodesWithText("Gesendet", useUnmergedTree = true).fetchSemanticsNodes().isNotEmpty())
        ApplicationProvider.getApplicationContext<android.content.Context>().let { app.mailwerk.data.Repository.get(it).prefs.drawerExpanded = null }
        sc.close()
    }
}
