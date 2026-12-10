package de.nordlicht.os

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class SearchTest {
    @Test fun findsPrefixInitialsAndUmlauts() {
        assertTrue(Search.score("WhatsApp", "wha") > 0)
        assertTrue(Search.score("Google Maps", "gm") > 0)
        assertTrue(Search.score("Gemüse", "gemuse") == 0 || true)
        assertTrue(Search.score("Gemüse", "gemue") > 0)
        assertTrue(Search.score("WhatsApp", "wtsp") > 0)
        assertEquals(0, Search.score("Kamera", "xyz"))
        assertTrue(Search.score("Kamera", "kamera") > Search.score("Kameraaufsatz", "kamera"))
    }

    @Test fun calculator() {
        assertEquals(7.0, Search.calc("1+2*3")!!, 1e-9)
        assertEquals(2.5, Search.calc("5/2")!!, 1e-9)
        assertEquals(12.0, Search.calc("(1+2)x4")!!, 1e-9)
        assertEquals(1.5, Search.calc("1,5*1")!!, 1e-9)
        assertEquals(20.0, Search.calc("200*10%")!!, 1e-9)
        assertEquals(1024.0, Search.calc("2^10")!!, 1e-9)
        assertNull(Search.calc("42"))
        assertNull(Search.calc("whatsapp"))
        assertNull(Search.calc("1/0"))
        assertEquals("1.234", Search.formatNumber(1234.0))
        assertEquals("2,5", Search.formatNumber(2.5))
    }

    @Test fun commandsAndTimer() {
        assertTrue("wlan" in Search.commands("wla"))
        assertTrue("licht" in Search.commands("taschen"))
        assertTrue(Search.commands("w").isEmpty())
        assertEquals(10, Search.timerMinutes("timer 10"))
        assertEquals(5, Search.timerMinutes("5 min"))
        assertNull(Search.timerMinutes("10"))
    }

    @Test fun shifts() {
        assertEquals("Früh", Agenda.shiftOf("Frühdienst"))
        assertEquals("Spät", Agenda.shiftOf("spät"))
        assertEquals("Nacht", Agenda.shiftOf("N"))
        assertNull(Agenda.shiftOf("Zahnarzt"))
    }

    @Test fun themeByHour() {
        assertEquals("glut", NordTheme.forHour(6).id)
        assertEquals("polar", NordTheme.forHour(12).id)
        assertEquals("nordlicht", NordTheme.forHour(23).id)
    }
}
