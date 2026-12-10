package de.nordlicht.os

import android.content.ContentProvider
import android.content.ContentValues
import android.database.Cursor
import android.database.MatrixCursor
import android.net.Uri

/** Gibt der Telefon-App das gewählte Nordlicht-Thema weiter (nur Aussehen, keine Daten) */
class ThemeProvider : ContentProvider() {
    override fun onCreate() = true
    override fun query(uri: Uri, p: Array<out String>?, s: String?, a: Array<out String>?, o: String?): Cursor {
        val ctx = context!!
        val pr = Prefs(ctx)
        val t = NordTheme.current(ctx)
        return MatrixCursor(arrayOf("theme", "json", "animations", "haptics", "name")).apply {
            addRow(arrayOf(pr.theme, t.json().toString(), if (pr.animations) 1 else 0, if (pr.haptics) 1 else 0, pr.greetingName))
        }
    }
    /** Hintergrundbild des aktuellen Themas */
    override fun openFile(uri: Uri, mode: String): android.os.ParcelFileDescriptor? {
        val img = NordTheme.current(context!!).image ?: return null
        return android.os.ParcelFileDescriptor.open(java.io.File(img), android.os.ParcelFileDescriptor.MODE_READ_ONLY)
    }
    override fun getType(uri: Uri): String? = null
    override fun insert(uri: Uri, v: ContentValues?): Uri? = null
    override fun delete(uri: Uri, s: String?, a: Array<out String>?) = 0
    override fun update(uri: Uri, v: ContentValues?, s: String?, a: Array<out String>?) = 0
}
