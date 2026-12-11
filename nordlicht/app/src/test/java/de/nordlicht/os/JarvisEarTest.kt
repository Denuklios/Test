package de.nordlicht.os

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File
import java.nio.ByteBuffer
import java.nio.ByteOrder

/** Das Ohr im Handy muss genau so rechnen wie beim Training – sonst erkennt es „Jarvis“ nicht */
class JarvisEarTest {
    private fun res(n: String) = File(javaClass.classLoader!!.getResource(n)!!.toURI())

    @Test fun rechnetWieBeimTraining() {
        val model = JarvisModel(File("src/main/assets/jarvis_ohr.bin").readBytes())
        val raw = ByteBuffer.wrap(res("jarvis_probe.raw").readBytes()).order(ByteOrder.LITTLE_ENDIAN).asShortBuffer()
        val pcm = ShortArray(raw.remaining()).also { raw.get(it) }
        val want = res("jarvis_probe_scores.txt").readLines().filter { it.isNotBlank() }.map { it.toFloat() }
        val s = JarvisStream(model)
        val got = ArrayList<Float>(); var fired = false
        var i = 0
        while (i + 1280 <= pcm.size) { val sc = s.push(pcm.copyOfRange(i, i + 1280)); got += sc; if (s.detect(sc)) fired = true; i += 1280 }
        val t0 = System.nanoTime(); val s2 = JarvisStream(model); repeat(3) { var j = 0; while (j + 1280 <= pcm.size) { s2.push(pcm.copyOfRange(j, j + 1280)); j += 1280 } }
        println("Ohr: %.2f ms je 80-ms-Block".format((System.nanoTime() - t0) / 1e6 / (3 * (pcm.size / 1280))))
        assertEquals(want.size, got.size)
        for (k in want.indices) assertEquals("Wert $k", want[k], got[k], 2e-3f)
        assertTrue("„Jarvis“ im Testton erkannt", fired)
    }
}

class RyanTest {
    @Test fun saetzeTrennen() {
        assertEquals(listOf("Morgen wird es kalt.", "Um 6 Uhr Frühschicht!", "Noch etwas?"), Ryan.sentences("Morgen wird es kalt. Um 6 Uhr Frühschicht!  Noch etwas?"))
    }
}
