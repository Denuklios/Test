package de.stellenwerk

import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.LocalDate

class PlanTest {
    private fun d(s: String) = LocalDate.parse(s).toEpochDay()

    private fun stelle() = Stelle(titel = "Test", start = d("2026-12-01"), ende = d("2026-12-22"),
        schritte = Vorlage.standard().map { it.frisch() }.toMutableList())

    @Test fun fristenAusStartUndEnde() {
        val s = stelle()
        assertEquals(d("2026-11-24"), Plan.faellig(s, s.schritt("freigabe")!!))
        assertEquals(d("2026-12-22"), Plan.faellig(s, s.schritt("fristende")!!))
        assertEquals(d("2027-01-05"), Plan.faellig(s, s.schritt("einladungsliste")!!))
    }

    @Test fun aggFristErstNachAbsage() {
        val s = stelle()
        val agg = s.schritt("agg")!!
        assertNull(Plan.faellig(s, agg))
        s.schritt("absagen")!!.erledigt = d("2027-02-15")
        assertEquals(d("2027-04-15"), Plan.faellig(s, agg))
        assertEquals(d("2027-08-15"), Plan.faellig(s, s.schritt("loeschen")!!))
    }

    @Test fun manuellGehtVor() {
        val s = stelle()
        val x = s.schritt("sichtung")!!
        x.manuell = d("2027-03-01")
        assertEquals(d("2027-03-01"), Plan.faellig(s, x))
    }

    @Test fun offeneSortiertOhneErledigteUndArchiv() {
        val s = stelle()
        s.schritt("freigabe")!!.erledigt = d("2026-11-20")
        val a = stelle().apply { archiviert = true }
        val offen = Plan.offen(listOf(s, a))
        assertTrue(offen.none { it.schritt.id == "freigabe" })
        assertTrue(offen.all { it.stelle === s })
        assertEquals(offen.map { it.tag }.sorted(), offen.map { it.tag })
    }

    @Test fun regelText() {
        val v = Vorlage.standard()
        assertEquals("7 Tage vor Veröffentlichung", Plan.regel(v.first { it.id == "freigabe" }, v))
        assertEquals("2 Monate nach „Absagen verschickt“", Plan.regel(v.first { it.id == "agg" }, v))
        assertEquals("am selben Tag wie Ende der Bewerbungsfrist", Plan.regel(v.first { it.id == "fristende" }, v))
    }

    @Test fun jsonHinUndZurueck() {
        val s = stelle().apply { kennziffer = "K-12/2026"; termine.add(Termin(titel = "Gespräch", zeit = 123456L, ort = "Raum 1")) }
        s.schritte[2].erledigt = d("2026-12-01")
        val back = Stelle.from(JSONObject(s.toJson().toString()))
        assertEquals("K-12/2026", back.kennziffer)
        assertEquals(s.schritte.size, back.schritte.size)
        assertEquals(d("2026-12-01"), back.schritte[2].erledigt)
        assertNull(back.schritte[3].erledigt)
        assertEquals("Raum 1", back.termine[0].ort)
        assertEquals(s.ende, back.ende)
    }

    @Test fun abstandTexte() {
        val h = d("2026-12-10")
        assertEquals("heute", Plan.abstand(h, h))
        assertEquals("morgen", Plan.abstand(h + 1, h))
        assertEquals("seit 3 Tagen überfällig", Plan.abstand(h - 3, h))
    }
}
