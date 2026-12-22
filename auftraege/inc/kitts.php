<?php
declare(strict_types=1);
/*
 * Linas Stimme im Website-Chat. Die Stimme (Qwen3-TTS, Klon der Stimme aus Video 034) wird auf Roberts PC erzeugt:
 * Der PC holt sich hier Aufträge ab (lange Abfrage), schickt die fertigen Sätze als WAV zurück, und das Chatfenster
 * spielt sie Satz für Satz ab. Ist der PC aus, antwortet Lina wie bisher nur schriftlich.
 */

const WF_TTS_KEY_SHA = '2eabdf76b0682ec9c3aaa88028491618cc7f5701e898ad235df8719208176940';
const WF_TTS_ONLINE_SEC = 45;      // so lange nach der letzten Abfrage gilt der PC als eingeschaltet
const WF_TTS_KEEP_HOURS = 24;      // Tondateien danach löschen
const WF_TTS_MAX_BYTES = 4000000;  // je Satz
const WF_TTS_LANGS = ['de', 'en']; // Qwen3-TTS kann kein Dänisch – dort liest der Browser vor

function wf_tts_tables(PDO $db): void
{
    static $done = false;
    if ($done) {
        return;
    }
    $db->exec("CREATE TABLE IF NOT EXISTS ki_tts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sid TEXT NOT NULL,
      lang TEXT NOT NULL DEFAULT 'de',
      text TEXT NOT NULL,
      parts INTEGER NOT NULL DEFAULT 0,
      state INTEGER NOT NULL DEFAULT 0,
      claimed_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_tts_state ON ki_tts(state, id);");
    $done = true;
}

function wf_tts_dir(): string
{
    global $WF;
    $d = rtrim((string)$WF['data_dir'], '/') . '/tts';
    if (!is_dir($d)) {
        @mkdir($d, 0770, true);
    }
    return $d;
}

function wf_tts_key_ok(string $k): bool
{
    if (getenv('WF_TEST_DATA_DIR') && $k === 'testschluessel') {
        return true;
    }
    return $k !== '' && hash_equals(WF_TTS_KEY_SHA, hash('sha256', $k));
}

function wf_tts_online(PDO $db): bool
{
    $t = (int)wf_ki_meta($db, 'tts_seen', '0');
    return $t > 0 && time() - $t <= WF_TTS_ONLINE_SEC;
}

/** Text zum Vorlesen: Links, E-Mail-Adressen und Emojis raus, „kr.“ ausschreiben. */
function wf_tts_clean(string $t, string $lang): string
{
    $t = preg_replace('~https?://\S+~u', $lang === 'en' ? 'the link here in the chat' : 'den Link hier im Chat', $t) ?? $t;
    $t = preg_replace('~[\w.+-]+@[\w-]+\.[\w.]+~u', $lang === 'en' ? 'the e-mail address' : 'die E-Mail-Adresse', $t) ?? $t;
    $t = preg_replace('/[\x{1F000}-\x{1FAFF}\x{2600}-\x{27BF}\x{FE0F}\x{200D}]/u', '', $t) ?? $t;
    $t = preg_replace('/(\d)\s*kr\.?/u', $lang === 'en' ? '$1 kroner' : '$1 Kronen', $t) ?? $t;
    $t = preg_replace('/\bca\.\s*/u', $lang === 'en' ? 'about ' : 'circa ', $t) ?? $t;
    $t = str_replace(['×', '–', '•', '*', '#'], [' mal ', ', ', ', ', '', ''], $t);
    return trim(preg_replace('/\s+/u', ' ', $t) ?? $t);
}

/** Auftrag für die Stimme anlegen (nur wenn der PC an ist und die Sprache passt). Gibt die Auftragsnummer zurück oder 0. */
function wf_tts_queue(PDO $db, string $sid, string $text, string $lang): int
{
    if (!in_array($lang, WF_TTS_LANGS, true) || !wf_tts_online($db)) {
        return 0;
    }
    $s = wf_ki_settings($db);
    if (empty($s['areas']['chat']['voice'])) {
        return 0;
    }
    $clean = mb_substr(wf_tts_clean($text, $lang), 0, 900);
    if ($clean === '') {
        return 0;
    }
    wf_tts_tables($db);
    if (random_int(1, 30) === 1) {
        wf_tts_cleanup($db);
    }
    $db->prepare('INSERT INTO ki_tts (sid, lang, text) VALUES (?, ?, ?)')->execute([$sid, $lang, $clean]);
    return (int)$db->lastInsertId();
}

function wf_tts_cleanup(PDO $db): void
{
    wf_tts_tables($db);
    $old = $db->query("SELECT id FROM ki_tts WHERE created_at < datetime('now', '-" . WF_TTS_KEEP_HOURS . " hours')")->fetchAll(PDO::FETCH_COLUMN);
    foreach ($old as $id) {
        foreach (glob(wf_tts_dir() . '/' . (int)$id . '_*.wav') ?: [] as $f) {
            @unlink($f);
        }
    }
    $db->exec("DELETE FROM ki_tts WHERE created_at < datetime('now', '-" . WF_TTS_KEEP_HOURS . " hours')");
    // nicht abgeholte Aufträge (PC war weg) nach 3 Minuten aufgeben
    $db->exec("UPDATE ki_tts SET state = 3 WHERE state IN (0, 1) AND created_at < datetime('now', '-3 minutes')");
}

/** Für den PC: nächsten Auftrag holen. Wartet bis zu $wait Sekunden, damit die Stimme ohne Verzögerung startet. */
function wf_tts_next(PDO $db, int $wait): ?array
{
    wf_tts_tables($db);
    $end = microtime(true) + max(0, min(25, $wait));
    wf_ki_meta_set($db, 'tts_seen', (string)time());
    $db->exec("UPDATE ki_tts SET state = 3 WHERE state IN (0, 1) AND created_at < datetime('now', '-3 minutes')");
    $q = $db->prepare("SELECT id, lang, text FROM ki_tts WHERE state = 0 OR (state = 1 AND claimed_at < datetime('now', '-90 seconds')) ORDER BY id LIMIT 1");
    do {
        $q->execute();
        $r = $q->fetch();
        $q->closeCursor();
        $r = $r ?: null;
        if ($r) {
            $u = $db->prepare("UPDATE ki_tts SET state = 1, claimed_at = datetime('now') WHERE id = ? AND state IN (0, 1)");
            $u->execute([(int)$r['id']]);
            if ($u->rowCount() === 1) {
                return ['id' => (int)$r['id'], 'lang' => $r['lang'], 'text' => $r['text']];
            }
        }
        usleep(400000);
    } while (microtime(true) < $end);
    return null;
}

/** Für den PC: einen fertigen Satz (WAV) abliefern; $last = letzter Satz. */
function wf_tts_put(PDO $db, int $id, int $part, bool $last, string $wav): bool
{
    wf_tts_tables($db);
    if ($part < 0 || $part > 60 || strlen($wav) < 44 || strlen($wav) > WF_TTS_MAX_BYTES || substr($wav, 0, 4) !== 'RIFF' || substr($wav, 8, 4) !== 'WAVE') {
        return false;
    }
    $q = $db->prepare('SELECT state FROM ki_tts WHERE id = ?');
    $q->execute([$id]);
    $st = $q->fetchColumn();
    if ($st === false || (int)$st >= 2) {
        return false;
    }
    file_put_contents(wf_tts_dir() . '/' . $id . '_' . $part . '.wav', $wav, LOCK_EX);
    $db->prepare('UPDATE ki_tts SET parts = MAX(parts, ?), state = ? WHERE id = ?')->execute([$part + 1, $last ? 2 : 1, $id]);
    return true;
}

function wf_tts_fail(PDO $db, int $id): void
{
    wf_tts_tables($db);
    $db->prepare('UPDATE ki_tts SET state = 3 WHERE id = ? AND state < 2')->execute([$id]);
}

/** Für das Chatfenster: wie weit ist der Auftrag? */
function wf_tts_status(PDO $db, string $sid, int $id): ?array
{
    wf_tts_tables($db);
    $q = $db->prepare('SELECT parts, state FROM ki_tts WHERE id = ? AND sid = ?');
    $q->execute([$id, $sid]);
    $r = $q->fetch();
    return $r ? ['parts' => (int)$r['parts'], 'done' => (int)$r['state'] === 2, 'failed' => (int)$r['state'] === 3] : null;
}

function wf_tts_file(PDO $db, string $sid, int $id, int $part): ?string
{
    $st = wf_tts_status($db, $sid, $id);
    if (!$st || $part < 0 || $part >= $st['parts']) {
        return null;
    }
    $f = wf_tts_dir() . '/' . $id . '_' . $part . '.wav';
    return is_file($f) ? $f : null;
}

/** Für das KI-Büro. */
function wf_tts_info(PDO $db): array
{
    wf_tts_tables($db);
    $t = (int)wf_ki_meta($db, 'tts_seen', '0');
    return [
        'online' => wf_tts_online($db),
        'seen' => $t ? date('Y-m-d H:i:s', $t) : '',
        'today' => (int)$db->query("SELECT COUNT(*) FROM ki_tts WHERE state = 2 AND created_at >= date('now')")->fetchColumn(),
    ];
}
