package de.nordlicht.os

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import java.util.Calendar

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class JarvisTest {
    private val now = Calendar.getInstance().apply { set(2026, 11, 10, 20, 15, 0); set(Calendar.MILLISECOND, 0) }.timeInMillis
    private fun at(day: Int, h: Int, m: Int = 0) = Calendar.getInstance().apply { timeInMillis = now; add(Calendar.DAY_OF_YEAR, day); set(Calendar.HOUR_OF_DAY, h); set(Calendar.MINUTE, m) }.timeInMillis
    private val items = listOf(
        Agenda.Item("Früh", at(1, 6), at(1, 14), false, "familie", 0, shift = "Früh"),
        Agenda.Item("Zahnarzt", at(1, 16, 30), at(1, 17, 30), false, "handy", 0),
        Agenda.Item("Spät", at(2, 14), at(2, 22), false, "familie", 0, shift = "Spät"),
    )
    private val weather = Weather.Now("Hamburg", 4.4, 3, 10.0, 2.0, "08:30", "16:00",
        listOf(Weather.Day("2026-12-10", 3, 6.0, 1.0), Weather.Day("2026-12-11", 61, 5.2, -0.4)), now)
    private val apps = listOf(
        AppEntry("a", "WhatsApp", "WhatsApp", "x", null, false),
        AppEntry("b", "Kamera", "Kamera", "x", null, false),
        AppEntry("c", "Rechner", "Rechner", "x", null, false),
    )
    private val f = JarvisBrain.Facts(now, weather, items, apps, "Robert", listOf("Milch kaufen"))
    private fun ask(s: String) = JarvisBrain.answer(s, f)

    @Test fun understands() {
        assertEquals("Morgen hast du Frühschicht, von 6:00 bis 14:00 Uhr.", ask("Wann arbeite ich morgen?").say)
        assertEquals("Übermorgen hast du Spätschicht, von 14:00 bis 22:00 Uhr.", ask("welche Schicht habe ich übermorgen").say)
        assertTrue(ask("Wann ist meine nächste Schicht?").say.contains("morgen um 6:00"))
        val w = ask("Wie wird das Wetter morgen?").say
        assertTrue(w, w.startsWith("Morgen: Regen, 0 bis 5 Grad") && w.contains("Schirm"))
        assertTrue(ask("was steht morgen an").say.contains("Zahnarzt"))
        assertEquals(JarvisBrain.Act.Torch(true), ask("Mach das Licht an").act)
        assertEquals(JarvisBrain.Act.Torch(false), ask("Taschenlampe aus").act)
        assertEquals(JarvisBrain.Act.SetAlarm(5, 30, 1), ask("Weck mich morgen um 5:30 Uhr").act)
        assertEquals(JarvisBrain.Act.SetAlarm(5, 30, 0), ask("Wecker auf halb sechs").act)
        assertEquals(JarvisBrain.Act.SetAlarm(6, 0, 0), ask("weck mich um sechs").act)
        assertEquals(JarvisBrain.Act.Timer(600), ask("Timer 10 Minuten").act)
        assertEquals(JarvisBrain.Act.Timer(1800), ask("stell einen Timer auf eine halbe Stunde").act)
        assertEquals("a", (ask("Öffne WhatsApp").act as JarvisBrain.Act.OpenApp).app.key)
        assertEquals("b", (ask("Kamera").act as JarvisBrain.Act.OpenApp).app.key)
        assertEquals(JarvisBrain.Act.Call("Mama"), ask("Ruf Mama an").act)
        assertEquals(JarvisBrain.Act.Note("Brot holen"), ask("Merk dir Brot holen").act)
        assertTrue(ask("Was habe ich notiert?").say.contains("Milch kaufen"))
        assertEquals("Das ergibt 56.", ask("was ist 7 mal 8").say)
        assertEquals("Es ist 20:15 Uhr.", ask("Wie spät ist es?").say)
        assertTrue(ask("Überblick").say.contains("Frühschicht"))
        assertTrue(ask("Wie wird das Wetter am Freitag").say.isNotEmpty())
        assertTrue(ask("Wer war Goethe?").act is JarvisBrain.Act.Web)
    }
}
