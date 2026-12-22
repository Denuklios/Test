<?php
declare(strict_types=1);
/*
 * KI-Büro: vier KI-Mitarbeiter, die im Admin-Bereich der Webseite (Menü „KI-Büro“) arbeiten.
 *   mail   – liest neue Mails aus dem Postfach und schreibt Antwort-Entwürfe (auf Wunsch auch neue Mails)
 *   social – bereitet TikTok-/Instagram-Posts vor (nur vorbereiten, gepostet wird von Hand)
 *   ideas  – schlägt neue Produkte vor, die mit den eigenen Maschinen herstellbar sind
 *   offers – erkennt Anfragen (Mail oder Webshop), sucht passende Produkte heraus und bereitet ein Angebot vor
 * Alles landet als Vorschlag in ki_items und wartet auf Freigabe. Ein Hauptschalter und je Bereich ein eigener Schalter;
 * Mails und Angebote können zusätzlich „automatisch senden“ (Standard: aus). Fehlende Preise: Marktpreis-Mittel (pricing.php).
 */
require_once __DIR__ . '/invoice.php';
require_once __DIR__ . '/expense.php';
require_once __DIR__ . '/pricing.php';
require_once __DIR__ . '/custmail.php';
require_once __DIR__ . '/mailbox.php';
require_once __DIR__ . '/confirm.php';
require_once __DIR__ . '/kichat.php';
require_once __DIR__ . '/kitts.php';

const WF_KI_AREAS = ['mail', 'social', 'ideas', 'offers', 'newsletter'];
// Einstellungen je Mitarbeiter: [Standard, erlaubte Werte] (Liste = Auswahl, [min, max] bei 'range')
const WF_KI_OPTS = [
    'mail' => ['on' => [true], 'auto' => [false], 'interval' => [15, [10, 15, 30, 60, 120]], 'per_run' => [10, 'range', 1, 25]],
    'social' => ['on' => [true], 'auto' => [false], 'count' => [2, 'range', 1, 5], 'every' => [1, [1, 2, 3, 7]]],
    'ideas' => ['on' => [true], 'count' => [3, 'range', 1, 8], 'every' => [1, [1, 2, 3, 7]]],
    'offers' => ['on' => [true], 'auto' => [false], 'per_run' => [3, 'range', 1, 10]],
    'newsletter' => ['on' => [true], 'auto' => [false], 'every' => [7, [7, 14, 30]]],
    // Website-Chat mit Lina: eigene Grenzen, zählt nicht gegen das Tageslimit der anderen Mitarbeiter
    'chat' => ['on' => [true], 'voice' => [true], 'per_chat' => [20, 'range', 5, 50], 'per_day' => [300, 'range', 20, 2000]],
];

function wf_ki_opt_value(string $a, string $k, $v)
{
    $o = WF_KI_OPTS[$a][$k];
    if (is_bool($o[0])) {
        return (bool)$v;
    }
    $v = (int)$v;
    if (($o[1] ?? null) === 'range') {
        return max($o[2], min($o[3], $v));
    }
    return in_array($v, $o[1], true) ? $v : $o[0];
}
// Preise je 1 Mio. Tokens in US-Dollar (Eingabe, Ausgabe) – nur für die Kostenanzeige
const WF_KI_MODELS = [
    'claude-haiku-5-5' => ['Haiku 5.5 (klein, zum Testen)', 0.10, 0.50],
    'claude-sonnet-5-5' => ['Sonnet 5.5 (mittel)', 2.00, 10.00],
    'claude-opus-5-5' => ['Opus 5.5 (stark)', 4.00, 20.00],
];

function wf_ki_tables(PDO $db): void
{
    static $done = false;
    if ($done) {
        return;
    }
    $db->exec("CREATE TABLE IF NOT EXISTS ki_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      area TEXT NOT NULL,
      kind TEXT NOT NULL DEFAULT '',
      title TEXT NOT NULL DEFAULT '',
      summary TEXT NOT NULL DEFAULT '',
      data TEXT NOT NULL DEFAULT '{}',
      status TEXT NOT NULL DEFAULT 'pending',
      error TEXT NOT NULL DEFAULT '',
      flag TEXT NOT NULL DEFAULT '',
      mail_id INTEGER,
      order_id INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      decided_at TEXT,
      decided_by TEXT NOT NULL DEFAULT ''
    );
    CREATE INDEX IF NOT EXISTS idx_ki_status ON ki_items(status, area);
    CREATE INDEX IF NOT EXISTS idx_ki_mail ON ki_items(mail_id);
    CREATE INDEX IF NOT EXISTS idx_ki_order ON ki_items(order_id);
    CREATE TABLE IF NOT EXISTS ki_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      at TEXT NOT NULL DEFAULT (datetime('now')),
      area TEXT NOT NULL DEFAULT '',
      text TEXT NOT NULL
    );");
    $done = true;
}

function wf_ki_meta(PDO $db, string $k, ?string $default = null): ?string
{
    $q = $db->prepare('SELECT value FROM meta WHERE key = ?');
    $q->execute([$k]);
    $v = $q->fetchColumn();
    return $v === false ? $default : (string)$v;
}

function wf_ki_meta_set(PDO $db, string $k, string $v): void
{
    $db->prepare('INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)')->execute([$k, $v]);
}

/** Einstellungen: alles startet ausgeschaltet. */
function wf_ki_settings(PDO $db): array
{
    $d = ['master' => false, 'model' => 'claude-haiku-5-5', 'daily_limit' => 80, 'areas' => []];
    foreach (WF_KI_OPTS as $a => $opts) {
        foreach ($opts as $k => $o) {
            $d['areas'][$a][$k] = $o[0];
        }
    }
    $s = json_decode((string)wf_ki_meta($db, 'ki_settings', '{}'), true) ?: [];
    $out = $d;
    $out['master'] = (bool)($s['master'] ?? false);
    $out['model'] = isset(WF_KI_MODELS[$s['model'] ?? '']) ? $s['model'] : $d['model'];
    $out['daily_limit'] = max(5, min(2000, (int)($s['daily_limit'] ?? $d['daily_limit'])));
    foreach ($d['areas'] as $a => $def) {
        foreach ($def as $k => $v) {
            $out['areas'][$a][$k] = wf_ki_opt_value($a, $k, $s['areas'][$a][$k] ?? $v);
        }
    }
    return $out;
}

function wf_ki_settings_save(PDO $db, array $in): array
{
    $s = wf_ki_settings($db);
    $wasOn = $s['master'];
    if (array_key_exists('master', $in)) {
        $s['master'] = (bool)$in['master'];
    }
    if (isset($in['model']) && isset(WF_KI_MODELS[$in['model']])) {
        $s['model'] = $in['model'];
    }
    if (isset($in['daily_limit'])) {
        $s['daily_limit'] = max(5, min(2000, (int)$in['daily_limit']));
    }
    foreach ((array)($in['areas'] ?? []) as $a => $vals) {
        if (!isset($s['areas'][$a])) {
            continue;
        }
        foreach ((array)$vals as $k => $v) {
            if (array_key_exists($k, $s['areas'][$a])) {
                $s['areas'][$a][$k] = wf_ki_opt_value($a, $k, $v);
            }
        }
    }
    wf_ki_meta_set($db, 'ki_settings', json_encode($s));
    // Beim ersten Einschalten: nur Mails ab jetzt (eine Stunde zurück) bearbeiten, nicht das ganze alte Postfach
    if ($s['master'] && !$wasOn && wf_ki_meta($db, 'ki_since') === null) {
        wf_ki_meta_set($db, 'ki_since', date('Y-m-d H:i:s', time() - 3600));
    }
    return $s;
}

function wf_ki_log(PDO $db, string $area, string $text): void
{
    wf_ki_tables($db);
    $db->prepare('INSERT INTO ki_log (area, text) VALUES (?, ?)')->execute([$area, mb_substr($text, 0, 500)]);
    $db->exec("DELETE FROM ki_log WHERE id < (SELECT MAX(id) - 500 FROM ki_log)");
}

// ---------- Verbrauch ----------
function wf_ki_usage(PDO $db): array
{
    $u = json_decode((string)wf_ki_meta($db, 'ki_usage', '{}'), true) ?: [];
    $day = $u[date('Y-m-d')] ?? ['calls' => 0, 'usd' => 0.0];
    $month = 0.0;
    foreach ($u as $d => $v) {
        if (str_starts_with((string)$d, date('Y-m'))) {
            $month += (float)($v['usd'] ?? 0);
        }
    }
    return ['calls_today' => (int)$day['calls'], 'chat_today' => (int)($day['chat'] ?? 0), 'usd_today' => round((float)$day['usd'], 4), 'usd_month' => round($month, 4)];
}

function wf_ki_usage_add(PDO $db, string $model, int $in, int $out, string $kind = 'calls'): void
{
    $u = json_decode((string)wf_ki_meta($db, 'ki_usage', '{}'), true) ?: [];
    $p = WF_KI_MODELS[$model] ?? WF_KI_MODELS['claude-opus-5-5'];
    $d = date('Y-m-d');
    $u[$d]['calls'] = (int)($u[$d]['calls'] ?? 0);
    $u[$d][$kind] = (int)($u[$d][$kind] ?? 0) + 1;   // Chat-Nachrichten zählen extra ('chat'), nicht gegen das Tageslimit
    $u[$d]['usd'] = (float)($u[$d]['usd'] ?? 0) + ($in * $p[1] + $out * $p[2]) / 1e6;
    $u = array_slice($u, -70, null, true);   // gut zwei Monate aufheben
    wf_ki_meta_set($db, 'ki_usage', json_encode($u));
}

/**
 * Ein Claude-Aufruf mit strukturierter JSON-Antwort. Direkter HTTPS-Aufruf (kein SDK auf dem Webhosting).
 * Fehler als RuntimeException mit Code (ai_no_key, ai_bad_key, ai_busy, ai_unreachable, ai_failed, ki_limit).
 */
function wf_ki_ai(PDO $db, string $system, string $prompt, array $schema, int $maxTokens = 6000): array
{
    $key = wf_ai_key();
    if ($key === '') {
        throw new RuntimeException('ai_no_key');
    }
    $s = wf_ki_settings($db);
    if (wf_ki_usage($db)['calls_today'] >= $s['daily_limit']) {
        throw new RuntimeException('ki_limit');
    }
    $model = $s['model'];
    [$code, $j, $apiMsg] = wf_ki_ai_call($key, $model, $system, $prompt, $schema, $maxTokens);
    if (in_array($code, [403, 404], true)) {
        // Modell für diesen Schlüssel nicht freigeschaltet? Dann die anderen Modelle probieren und das erste, das geht, merken.
        foreach (array_keys(WF_KI_MODELS) as $alt) {
            if ($alt === $model) {
                continue;
            }
            [$c2, $j2, $m2] = wf_ki_ai_call($key, $alt, $system, $prompt, $schema, $maxTokens);
            if ($c2 === 200) {
                wf_ki_settings_save($db, ['model' => $alt]);
                wf_ki_log($db, '', 'Modell ' . WF_KI_MODELS[$model][0] . ' ist für deinen Schlüssel nicht freigeschaltet (HTTP ' . $code . ($apiMsg !== '' ? ': ' . $apiMsg : '') . ') – nehme jetzt ' . WF_KI_MODELS[$alt][0]);
                [$code, $j, $apiMsg, $model] = [$c2, $j2, $m2, $alt];
                break;
            }
        }
    }
    if ($code === 0) {
        throw new RuntimeException('ai_unreachable');
    }
    if ($code === 401 || $code === 403 || $code === 404) {
        throw new RuntimeException('ai_bad_key: HTTP ' . $code . ($apiMsg !== '' ? ' – ' . $apiMsg : ''));
    }
    if ($code === 429 || $code === 529) {
        throw new RuntimeException('ai_busy');
    }
    if ($code !== 200 || !is_array($j)) {
        throw new RuntimeException('ai_failed' . ($apiMsg !== '' ? ': HTTP ' . $code . ' – ' . $apiMsg : ': HTTP ' . $code));
    }
    wf_ki_usage_add($db, $model, (int)($j['usage']['input_tokens'] ?? 0) + (int)($j['usage']['cache_read_input_tokens'] ?? 0), (int)($j['usage']['output_tokens'] ?? 0));
    if (in_array($j['stop_reason'] ?? '', ['refusal', 'max_tokens'], true)) {
        throw new RuntimeException('ai_failed: ' . $j['stop_reason']);
    }
    $text = implode('', array_map(fn($b) => $b['text'] ?? '', array_filter($j['content'] ?? [], fn($b) => ($b['type'] ?? '') === 'text')));
    $r = json_decode($text, true);
    if (!is_array($r)) {
        throw new RuntimeException('ai_failed: keine gültige Antwort');
    }
    return $r;
}

/** Ein HTTP-Aufruf der Messages-API. Rückgabe [HTTP-Code (0 = nicht erreichbar), Antwort-JSON|null, Fehlermeldung von Claude]. */
function wf_ki_ai_call(string $key, string $model, string $system, string $prompt, ?array $schema, int $maxTokens): array
{
    $body = ['model' => $model, 'max_tokens' => $maxTokens, 'system' => $system,
        'messages' => [['role' => 'user', 'content' => $prompt]]];
    if ($schema !== null) {
        $body['output_config'] = ['effort' => 'low', 'format' => ['type' => 'json_schema', 'schema' => $schema]];
    }
    $headers = ['Content-Type: application/json', 'x-api-key: ' . $key, 'anthropic-version: 2026-10-21'];
    if ($model !== 'claude-haiku-5-5') {
        $body['fallbacks'] = 'default';   // Haiku hat keine Ausweichmodelle
        $headers[] = 'anthropic-beta: server-side-fallback-2026-07-01';
    }
    $url = getenv('WF_AI_URL') ?: 'https://api.anthropic.com/v1/messages';   // nur Tests setzen WF_AI_URL
    if (getenv('WF_OFFLINE') && !getenv('WF_AI_URL')) {
        return [0, null, ''];
    }
    $ch = curl_init($url);
    curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 90, CURLOPT_CONNECTTIMEOUT => 8, CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), CURLOPT_HTTPHEADER => $headers]);
    $raw = curl_exec($ch);
    $code = $raw === false ? 0 : (int)curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    curl_close($ch);
    $j = $raw === false ? null : json_decode((string)$raw, true);
    $msg = is_array($j) ? mb_substr((string)($j['error']['message'] ?? ''), 0, 200) : '';
    if ($code !== 200 && $code !== 0) {
        error_log('auftraege ki: ' . $model . ' ' . $code . ' ' . substr((string)$raw, 0, 300));
    }
    return [$code, is_array($j) ? $j : null, $msg];
}

/** Kurztest aller Modelle mit dem eingetragenen Schlüssel (für die Fehlersuche, ohne Kundendaten). */
function wf_ki_diag(PDO $db): array
{
    $key = wf_ai_key();
    $out = ['has_key' => $key !== '', 'key_from' => wf_cfg('anthropic_key') ? 'config' : 'db', 'key_len' => strlen($key), 'key_hint' => $key === '' ? '' : substr($key, 0, 14) . '…' . substr($key, -4),
        'error' => wf_ki_meta($db, 'ki_error'), 'model' => wf_ki_settings($db)['model'], 'has_mailbox' => wf_imap_cfg() !== null,
        'imap_host' => (string)(wf_imap_cfg()['host'] ?? ''), 'smtp_host' => (string)(wf_smtp_cfg()['host'] ?? ''), 'models' => [],
        'cron_last' => wf_ki_meta($db, 'cron_last'), 'cron_result' => wf_ki_meta($db, 'cron_result'), 'cron_denied' => wf_ki_meta($db, 'cron_denied'),
        'ki_last' => wf_ki_meta($db, 'ki_last'), 'mail_drafts' => (int)$db->query("SELECT COUNT(*) FROM ki_items WHERE area = 'mail' AND kind = 'reply' AND status IN ('pending','error')")->fetchColumn(), 'ki_sync' => ($t = (int)wf_ki_meta($db, 'ki_sync', '0')) ? date('Y-m-d H:i:s', $t) : null, 'now' => date('Y-m-d H:i:s')];
    if (!empty($_GET['social'])) {   // Fehlersuche Social: die letzten Post-Ideen (keine Kundendaten)
        $out['social'] = array_map(fn($r) => json_decode((string)$r['data'], true) + ['title' => $r['title']],
            $db->query("SELECT title, data FROM ki_items WHERE area = 'social' ORDER BY id DESC LIMIT 4")->fetchAll());
    }
    if (!empty($_GET['offers'])) {   // Fehlersuche Angebote: nur Positionen und Anfragetext, keine Adressen
        $out['offers'] = [];
        foreach ($db->query("SELECT id FROM ki_items WHERE area = 'offers' AND kind = 'offer' ORDER BY id DESC LIMIT 3")->fetchAll(PDO::FETCH_COLUMN) as $oid) {
            $it = wf_ki_item($db, (int)$oid);
            $d = $it['data'];
            $out['offers'][] = ['id' => $it['id'], 'status' => $it['status'], 'created' => $it['created_at'], 'case' => $d['case'] ?? '', 'version' => $d['version'] ?? 1, 'total' => $d['total'] ?? 0,
                'lines' => array_map(fn($l) => [$l['qty'], $l['name'], $l['price'], $l['price_src'] ?? '', $l['extra'] ?? '', $l['product_id'] ?? null], $d['lines'] ?? []),
                'open_questions' => $d['open_questions'] ?? '', 'request' => mb_substr((string)($d['request'] ?? ''), 0, 4000)];
        }
    }
    if (!empty($_GET['conf'])) {   // Fehlersuche Bestätigungs-Links: nur Zeitstempel, keine Tokens
        $out['conf'] = $db->query("SELECT c.id, c.order_id, o.nr, c.created_at, c.revoked_at, c.signed_at, c.expires_at FROM order_confirmations c LEFT JOIN orders o ON o.id = c.order_id ORDER BY c.id DESC LIMIT 8")->fetchAll();
        $out['ki_offer_items'] = $db->query("SELECT id, status, order_id, created_at, decided_at, decided_by FROM ki_items WHERE area = 'offers' ORDER BY id DESC LIMIT 6")->fetchAll();
        $out['status_log'] = $db->query("SELECT order_id, what, at, user_name FROM status_log WHERE what IN ('ki_offer','confirm_sent') ORDER BY id DESC LIMIT 10")->fetchAll();
    }
    if (!empty($_GET['prices'])) {   // Fehlersuche Preise: eigene Produktliste (nur Name, Artikelnr., Preis netto in Øre)
        $out['prices'] = $db->query("SELECT p.id, p.sku, p.name, p.unit, p.price, p.kind, p.active, p.shop, c.name AS cat FROM products p LEFT JOIN product_categories c ON c.id = p.category_id ORDER BY p.sku, p.name")->fetchAll();
    }
    if (!empty($_GET['ideas'])) {   // Fehlersuche Ideen/Social/Newsletter: Zeitplan, letzte Einträge, Protokoll (keine Kundendaten)
        $s = wf_ki_settings($db);
        foreach (['social', 'ideas', 'newsletter'] as $a) {
            $out['plan'][$a] = ['settings' => $s['areas'][$a], 'last_day' => wf_ki_meta($db, 'ki_day_' . $a), 'due' => wf_ki_area_due($db, $s, $a)];
        }
        $out['ideas_items'] = $db->query("SELECT id, status, created_at, decided_at, decided_by, title FROM ki_items WHERE area = 'ideas' ORDER BY id DESC LIMIT 10")->fetchAll();
        $out['log'] = $db->query("SELECT area, text, at FROM ki_log WHERE area IN ('social','ideas','newsletter') ORDER BY id DESC LIMIT 25")->fetchAll();
    }
    if ($key !== '' && empty($_GET['quick'])) {
        foreach (array_keys(WF_KI_MODELS) as $m) {
            [$c, , $msg] = wf_ki_ai_call($key, $m, 'Antworte nur mit OK.', 'Test', null, 5);
            $out['models'][$m] = ['http' => $c, 'message' => $msg];
        }
    }
    return $out;
}

function wf_ki_err_text(string $code): string
{
    $base = explode(':', $code, 2)[0];
    $text = [
        'ai_no_key' => 'Kein Claude-Schlüssel eingetragen (unten im KI-Büro oder in den Einstellungen des Auftragsprogramms)',
        'ai_bad_key' => 'Claude lehnt den Schlüssel ab',
        'ai_busy' => 'Claude ist gerade überlastet, nächster Versuch beim nächsten Durchlauf',
        'ai_unreachable' => 'Claude nicht erreichbar (Internet des Servers?)',
        'ki_limit' => 'Tageslimit für KI-Aufrufe erreicht',
    ][$base] ?? (str_contains($code, 'database is locked') || str_contains($code, 'General error: 5') ? 'Datenbank war kurz belegt, nächster Durchlauf macht weiter' : 'KI-Fehler');
    if (str_starts_with($text, 'Datenbank')) {
        return $text;
    }
    return $text . (str_contains($code, ':') ? ' (' . trim(explode(':', $code, 2)[1]) . ')' : '');
}

// ---------- Hintergrundwissen für alle Mitarbeiter ----------
function wf_ki_context(PDO $db): string
{
    $co = wf_company();
    $procs = $db->query('SELECT name_de FROM process_types WHERE active = 1 ORDER BY sort')->fetchAll(PDO::FETCH_COLUMN);
    return 'Firma: ' . ($co['name'] ?: 'Wunsch-Fabrik') . ' (Dänemark, ' . trim(($co['zip'] ?? '') . ' ' . ($co['city'] ?? '')) . '), Inhaber: ' . ($co['owner'] ?? 'Robert') . ".\n"
        . 'Wir personalisieren und veredeln Produkte für Privat- und Firmenkunden. Verfahren/Maschinen: ' . (implode(', ', $procs) ?: 'Stick, Druck, Lasergravur, Sublimation, CNC') . ".\n"
        . 'Webseite: ' . ($co['web'] ?? 'wunsch-fabrik.dk') . '. Heute ist ' . date('Y-m-d') . '. Preise in DKK inkl. 25 % Moms, wenn nicht anders gesagt.';
}

/** Schreibstil für alle Mails: persönlich, per du, Fließtext. */
function wf_ki_tone(): string
{
    return "Schreibstil: persönlich, herzlich und locker – so, wie der Inhaber selbst einem netten Kunden schreiben würde. "
        . "Immer duzen (Deutsch: du/dich/dir/dein, Dänisch: du/dig/din, Englisch: lockerer Ton). Sprich die Person mit Vornamen an, wenn er bekannt ist "
        . "(z. B. „Hallo Mette,“ / „Hej Mette,“ / „Hi Mette,“), sonst „Hallo,“ / „Hej,“ / „Hi,“. "
        . "Schreibe Fließtext in 2–4 kurzen Absätzen. KEINE Aufzählungen, keine nummerierten Listen, keine Spiegelstriche, keine Überschriften, kein Fettdruck. "
        . "Rückfragen nur, wenn wirklich etwas Wichtiges fehlt – dann natürlich in einen Satz eingebaut. Keine steifen Floskeln wie „Vielen Dank für Ihre Anfrage“ oder „Wir freuen uns, Ihnen mitteilen zu können“ – "
        . "lieber z. B. „Schön, dass du dich meldest!“. Höchstens ein Smiley, wenn es passt. "
        . "Beende die Mail mit einer lockeren Grußzeile in der Sprache der Mail (z. B. „Liebe Grüße“, „Kærlig hilsen“, „Best wishes“) – ohne Namen und ohne Signatur, die kommt automatisch.";
}

/** Kurze Produktliste für die KI: id|Name|Artikelnr.|Einheit|Preis (kr., 0 = kein Preis) */
function wf_ki_products(PDO $db, int $limit = 300): array
{
    $all = $db->query("SELECT id, name, sku, unit, price, kind FROM products WHERE active = 1 ORDER BY sort, name COLLATE NOCASE LIMIT " . (int)$limit)->fetchAll();
    // Doppelte Leistungen ausblenden: gibt es die genaue Preisliste Veredelung (Stick klein/mittel/groß, Punchen, DTF-Druck),
    // sieht die KI die allgemeinen Katalog-Leistungen nicht – sonst landet derselbe Stick zwei-, dreimal im Angebot
    $names = implode("\n", array_column($all, 'name'));
    $hide = [];
    if (preg_match('/^Stick (klein|mittel)/m', $names)) {
        $hide[] = 'WF-LS-010';   // Stickerei je Position
    }
    if (preg_match('/^DTF-Druck/m', $names)) {
        $hide[] = 'WF-LS-011';   // Druck je Position
    }
    return array_values(array_filter($all, fn($p) => !in_array((string)$p['sku'], $hide, true)));
}

function wf_ki_products_text(array $prods): string
{
    if (!$prods) {
        return '(noch keine Produkte angelegt)';
    }
    return implode("\n", array_map(fn($p) => $p['id'] . '|' . $p['name'] . '|' . $p['sku'] . '|' . $p['unit'] . '|' . ((int)$p['price'] > 0 ? number_format((int)$p['price'] / 100, 2, '.', '') : '0'), $prods));
}

function wf_ki_add(PDO $db, string $area, string $kind, string $title, string $summary, array $data, string $flag = '', ?int $mailId = null, ?int $orderId = null): int
{
    $db->prepare('INSERT INTO ki_items (area, kind, title, summary, data, flag, mail_id, order_id) VALUES (?,?,?,?,?,?,?,?)')
        ->execute([$area, $kind, mb_substr($title, 0, 300), mb_substr($summary, 0, 2000), json_encode($data, JSON_UNESCAPED_UNICODE), $flag, $mailId, $orderId]);
    return (int)$db->lastInsertId();
}

function wf_ki_item(PDO $db, int $id): ?array
{
    $q = $db->prepare('SELECT * FROM ki_items WHERE id = ?');
    $q->execute([$id]);
    $r = $q->fetch();
    $q->closeCursor();
    if (!$r) {
        return null;
    }
    $r['data'] = json_decode((string)$r['data'], true) ?: [];
    return $r;
}

// ---------- Postfach-Mitarbeiter ----------
function wf_ki_mail_schema(): array
{
    return ['type' => 'object', 'additionalProperties' => false,
        'required' => ['category', 'language', 'customer_name', 'summary_de', 'reply_needed', 'reply_subject', 'reply_text', 'offer_wanted', 'offer_request'],
        'properties' => [
            'category' => ['type' => 'string', 'enum' => ['inquiry', 'question', 'order', 'complaint', 'supplier', 'newsletter_or_spam', 'other']],
            'language' => ['type' => 'string', 'enum' => ['da', 'de', 'en']],
            'customer_name' => ['type' => 'string', 'description' => 'Name, mit dem sich der Absender in DIESER Mail selbst nennt bzw. unterschreibt (Vorrang vor Absenderfeld/Mailadresse); nur wenn keiner genannt ist, der Absendername; sonst leer'],
            'summary_de' => ['type' => 'string', 'description' => 'Ein Satz auf Deutsch: worum geht es'],
            'reply_needed' => ['type' => 'boolean', 'description' => 'false bei Newsletter, Werbung, Spam, automatischen Meldungen, Rechnungen von Lieferanten'],
            'reply_subject' => ['type' => 'string'],
            'reply_text' => ['type' => 'string', 'description' => 'Antwort in der Sprache der Mail, per du, als Fließtext ohne Listen. Am Ende nur eine lockere Grußzeile ohne Namen (Signatur kommt automatisch). Absätze mit Leerzeile.'],
            'offer_wanted' => ['type' => 'boolean', 'description' => 'true, wenn der Kunde Produkte/Veredelung mit Menge oder Preis anfragt'],
            'offer_request' => ['type' => 'string', 'description' => 'ALLE Angaben des Kunden aus Mail und Verlauf vollständig: jedes Produkt mit Menge, Größen, Farben, Veredelung, Position, Motiv/Logo (Dateityp, z. B. „nur JPG → wir digitalisieren“), Termin. Sonst leer'],
        ]];
}

function wf_ki_own_addrs(): array
{
    $own = [mb_strtolower(wf_mail_from()['addr'])];
    $c = wf_imap_cfg();
    if ($c) {
        $own[] = mb_strtolower((string)($c['user'] ?? ''));
    }
    return array_filter($own);
}

/**
 * Mails, die zu diesem Vorgang gehören – nicht der ganze Posteingang: mit Vorgangsnummer alle Mails dieses Vorgangs
 * (gemerkte Mail-IDs, Nummer im Betreff, gleicher Thread), ohne Nummer nur derselbe Mail-Thread. Älteste zuerst.
 */
function wf_ki_mail_history(PDO $db, array $m, ?array $prev, int $max = 6000): string
{
    $where = [];
    $args = [(int)$m['id']];
    if ((string)$m['thread'] !== '') {
        $where[] = 'thread = ?';
        $args[] = (string)$m['thread'];
    }
    if ($prev) {
        $ids = array_values(array_filter(array_map('intval', $prev['data']['mail_ids'] ?? [])));
        if ($ids) {
            $where[] = 'id IN (' . implode(',', $ids) . ')';
        }
        $where[] = 'subject LIKE ?';
        $args[] = '%' . (string)$prev['data']['case'] . '%';
    }
    if (!$where) {
        return '';
    }
    $q = $db->prepare('SELECT id, folder, from_addr, from_name, subject, sent_at, body_text, body_html FROM mail_msgs
        WHERE id <> ? AND (' . implode(' OR ', $where) . ') ORDER BY sent_at DESC, id DESC LIMIT 10');
    $q->execute($args);
    $parts = [];
    $len = 0;
    foreach ($q->fetchAll() as $h) {
        if (strtotime((string)$h['sent_at']) > strtotime((string)$m['sent_at']) + 60) {
            continue;   // nur was vor dieser Mail war
        }
        $b = trim((string)$h['body_text']) !== '' ? (string)$h['body_text'] : wf_html_text((string)$h['body_html']);
        $b = mb_substr(wf_mail_own_text($b), 0, 2500);
        $who = $h['folder'] === 'sent' ? 'WIR (Wunsch-Fabrik) an Kunden' : 'KUNDE ' . trim($h['from_name'] . ' <' . $h['from_addr'] . '>');
        $att = wf_ki_mail_atts($db, (int)$h['id']);
        $t = "[$who · " . $h['sent_at'] . ' · Betreff: ' . $h['subject'] . ($att ? ' · Anhänge: ' . $att : '') . "]\n" . $b;
        if ($len + mb_strlen($t) > $max) {
            break;
        }
        $len += mb_strlen($t);
        $parts[] = $t;
    }
    return implode("\n\n", array_reverse($parts));
}

/** Anhänge einer Mail als Text („logo.jpg (image/jpeg, 240 KB)“), ohne eingebettete Signaturbilder. */
function wf_ki_mail_atts(PDO $db, int $id): string
{
    $q = $db->prepare('SELECT name, mime, size FROM mail_atts WHERE msg_id = ? AND inline = 0 ORDER BY id');
    $q->execute([$id]);
    return implode(', ', array_map(fn($a) => $a['name'] . ' (' . $a['mime'] . ', ' . max(1, (int)round($a['size'] / 1024)) . ' KB)', $q->fetchAll()));
}

/** Neue Mails (seit dem Einschalten) lesen. Rückgabe: Anzahl bearbeiteter Mails. */
function wf_ki_mail_run(PDO $db, array $s, int $max, float $until, ?int $only = null): int
{
    $since = $only ? '2000-01-01' : wf_ki_meta($db, 'ki_since', date('Y-m-d H:i:s'));
    $q = $db->prepare("SELECT m.* FROM mail_msgs m WHERE m.folder = 'in' AND m.archived = 0 AND m.created_at >= ?" . ($only ? ' AND m.id = ' . (int)$only : '') . "
        AND NOT EXISTS (SELECT 1 FROM ki_items k WHERE k.mail_id = m.id" . ($only ? " AND k.area = 'mail'" : '') . ") ORDER BY m.id LIMIT " . (int)($max * 3));
    $q->execute([$since]);
    $own = wf_ki_own_addrs();
    // einmalig: früher still übersprungene Testmails von der eigenen Adresse noch einmal bearbeiten
    if (wf_ki_meta($db, 'ki_own_fix') === null && $own) {
        wf_ki_meta_set($db, 'ki_own_fix', '1');
        $in = implode(',', array_fill(0, count($own), '?'));
        $db->prepare("DELETE FROM ki_items WHERE kind = 'skip' AND summary = 'übersprungen (automatische Mail)' AND created_at >= datetime('now', '-3 days')
            AND mail_id IN (SELECT id FROM mail_msgs WHERE lower(from_addr) IN ($in) AND NOT (lower(subject) LIKE 're:%' OR lower(subject) LIKE 'aw:%' OR lower(subject) LIKE 'sv:%'))")->execute(array_values($own));
        $q->execute([$since]);
    }
    $prods = null;
    $done = 0;
    foreach ($q->fetchAll() as $m) {
        if ($done >= $max || microtime(true) > $until) {
            break;
        }
        $from = mb_strtolower((string)$m['from_addr']);
        // Mails von der eigenen Adresse (z. B. Testmails) bekommen einen Entwurf, werden aber nie automatisch beantwortet –
        // eigene Antworten (Re:/AW:/SV:) werden übersprungen, damit keine Schleife entsteht.
        $isOwn = in_array($from, $own, true);
        $ownReply = $isOwn && preg_match('/^\s*(re|aw|sv|vs|fw|fwd|wg)\s*:/i', (string)$m['subject']);
        if ($ownReply || preg_match('/(no-?reply|mailer-daemon|postmaster|notifications?@|newsletter@)/i', $from)) {
            wf_ki_add($db, 'mail', 'skip', (string)$m['subject'], 'übersprungen (automatische Mail)', [], '', (int)$m['id']);
            $db->prepare("UPDATE ki_items SET status = 'discarded', decided_by = 'KI' WHERE mail_id = ? AND kind = 'skip'")->execute([(int)$m['id']]);
            wf_ki_log($db, 'mail', ($ownReply ? 'Eigene Antwort' : 'Automatische Mail') . ' von ' . $from . ' übersprungen');
            continue;
        }
        $prods ??= wf_ki_products($db);
        $body = trim((string)$m['body_text']) !== '' ? (string)$m['body_text'] : wf_html_text((string)$m['body_html']);
        $body = mb_substr(wf_mail_own_text($body), 0, 6000);
        $sys = "Du bist der Postfach-Mitarbeiter im KI-Büro. " . wf_ki_context($db) . "\n"
            . "Du liest eingehende Mails und schreibst Antwort-Entwürfe, die der Inhaber vor dem Senden prüft.\n"
            . "Antworte in der Sprache der Mail (Dänisch, Deutsch oder Englisch).\n" . wf_ki_tone() . "\n"
            . "GANZ WICHTIG – so arbeitest du:\n"
            . "1. Lies die neue Mail UND alles zu diesem Vorgang (offener Vorgang mit Angebot und bisherige Mails dazu) vollständig. Sammle alles, was der Kunde schon angegeben hat: Produkte, Mengen, Größen (auch je Größe), Farben, Motiv/Logo, Position, Veredelung, Termin, Lieferadresse, Anhänge.\n"
            . "2. Frage NIEMALS nach etwas, das in der Mail, im Vorgang oder in den bisherigen Mails schon steht. Bestätige stattdessen kurz in eigenen Worten, was du verstanden hast (als Fließtext, z. B. „3 schwarze Hoodies in M, L und XL und dazu …“), damit der Kunde sieht, dass alles angekommen ist.\n"
            . "3. Frage nur nach dem, was für ein Angebot WIRKLICH fehlt und nicht sinnvoll angenommen werden kann – höchstens eine oder zwei Fragen. Fehlt nichts Wichtiges, stelle keine einzige Frage. Kleinigkeiten (z. B. genaue Stickposition, wenn Brust links üblich ist) nimmst du sinnvoll an und nennst sie als Annahme.\n"
            . "4. Logo/Motiv: Hat der Kunde ein JPG/PNG/PDF oder Foto geschickt oder geschrieben, dass er nur das hat, dann ist das völlig in Ordnung – wir digitalisieren es selbst, wo nötig (das kommt als Position ins Angebot). Frage dann NIE nach SVG, Vektordatei oder besserer Qualität. Sagt der Kunde, er hat etwas nicht, frage nie wieder danach.\n"
            . "5. Erfinde keine Preise oder Liefertermine. Bei einer Produktanfrage schreibe, dass das Angebot mit allen Positionen gleich hinterherkommt (dein Kollege Kalle aus der Angebotsabteilung erstellt es).\n"
            . "6. Anrede: Sprich den Kunden mit dem Namen an, mit dem er in der NEUEN Mail unterschreibt bzw. sich nennt (z. B. „Viele Grüße Paul“ → „Hallo Paul“). Dieser Name hat IMMER Vorrang vor dem Namen im Absenderfeld, in der Mailadresse oder in früheren Mails – mehrere Personen können dieselbe Adresse benutzen. Nur wenn die neue Mail gar keinen Namen enthält, nimm den Absendernamen. Trage genau diesen Namen in customer_name ein.\n"
            . "7. Gutscheine: Nennt der Kunde einen Gutscheincode (Form WF-XXXX-XXXX), bestätige kurz, dass wir ihn im Angebot berücksichtigen – er wird automatisch geprüft und, wenn gültig, als Rabatt eingetragen. Versprich keinen Rabatt ohne Code und erfinde keine Prozente.\n";
        $atts = !empty($m['has_att']) ? wf_ki_mail_atts($db, (int)$m['id']) : '';
        $prev = $s['areas']['offers']['on'] ? wf_ki_offer_open($db, (string)$m['from_addr'], (string)$m['subject'], $m) : null;
        $hist = wf_ki_mail_history($db, $m, $prev);
        if ($prev) {
            $sys .= "\nZu diesem Kunden gibt es schon einen offenen Vorgang mit Angebot (siehe unten). Gehört die Mail dazu (Antworten auf Rückfragen, Ergänzungen, Änderungen), "
                . "setze offer_wanted=true und beschreibe in offer_request genau, was der Kunde jetzt neu angibt oder ändert. Schreibe in der Antwort, dass du das Angebot "
                . $prev['data']['case'] . " entsprechend anpasst, und frage nicht noch einmal nach Dingen, die schon geklärt sind.";
        }
        $prompt = ($prev ? "OFFENER VORGANG:\n" . wf_ki_offer_brief($prev) . "\n\n---\n" : '') . "Produktliste (id|Name|Artikelnr.|Einheit|Preis kr.):\n" . wf_ki_products_text($prods) . "\n\n---\n"
            . ($hist !== '' ? "BISHERIGE MAILS ZU DIESEM VORGANG (älteste zuerst):\n" . $hist . "\n\n=== NEUE MAIL, auf die du antwortest ===\n" : '') . "Mail von: " . $m['from_name'] . ' <' . $m['from_addr'] . ">\nBetreff: " . $m['subject'] . "\nDatum: " . $m['sent_at'] . ($atts ? "\nAnhänge: " . $atts : '') . "\n\n" . $body;
        try {
            $r = wf_ki_ai($db, $sys, $prompt, wf_ki_mail_schema());
        } catch (RuntimeException $e) {
            wf_ki_log($db, 'mail', '⚠ ' . wf_ki_err_text($e->getMessage()));
            if (in_array(explode(':', $e->getMessage())[0], ['ai_no_key', 'ai_bad_key', 'ki_limit', 'ai_unreachable', 'ai_busy'], true)) {
                throw $e;   // ganze Runde abbrechen, nächstes Mal erneut
            }
            continue;
        }
        $done++;
        $who = trim((string)($m['from_name'] ?: $m['from_addr']));
        if (!$r['reply_needed'] || $r['category'] === 'newsletter_or_spam') {
            wf_ki_add($db, 'mail', 'skip', (string)$m['subject'], 'Keine Antwort nötig: ' . $r['summary_de'], ['category' => $r['category']], '', (int)$m['id']);
            $db->prepare("UPDATE ki_items SET status = 'discarded', decided_by = 'KI' WHERE mail_id = ? AND kind = 'skip'")->execute([(int)$m['id']]);
            wf_ki_log($db, 'mail', "Mail von $who gelesen – keine Antwort nötig");
            continue;
        }
        $data = ['to' => (string)$m['from_addr'], 'to_name' => (string)($r['customer_name'] ?: $m['from_name']), 'subject' => (string)$r['reply_subject'] ?: 'Re: ' . $m['subject'],
            'text' => (string)$r['reply_text'], 'lang' => $r['language'], 'category' => $r['category'], 'reply_id' => (int)$m['id'],
            'orig_subject' => (string)$m['subject'], 'orig_excerpt' => mb_substr($body, 0, 600)];
        $wantOffer = $r['offer_wanted'] && $s['areas']['offers']['on'];
        $case = '';
        if ($wantOffer) {
            // Vorgangsnummer in den Betreff, damit die Antwort des Kunden demselben Angebot zugeordnet wird
            $case = $prev ? (string)$prev['data']['case'] : wf_ki_case_next($db);
            if (!str_contains($data['subject'], $case)) {
                $data['subject'] = trim($data['subject']) . ' [' . $case . ']';
            }
            $data['case'] = $case;
        }
        if ($s['areas']['mail']['on']) {
            $iid = wf_ki_add($db, 'mail', 'reply', 'Antwort an ' . $who . ' – „' . mb_substr((string)$m['subject'], 0, 80) . '“', $r['summary_de'], $data, '', (int)$m['id'], $m['order_id'] ? (int)$m['order_id'] : null);
            wf_ki_log($db, 'mail', "Mail von $who gelesen, Antwort-Entwurf geschrieben" . ($wantOffer ? ' → Anfrage an Angebote weitergegeben' : ''));
            if ($s['areas']['mail']['auto'] && !$isOwn) {
                wf_ki_try_send($db, $iid, ['id' => 0, 'name' => 'KI (automatisch)']);
            }
        }
        if ($wantOffer) {
            wf_ki_offer_make($db, $s, [
                'source' => 'mail', 'mail_id' => (int)$m['id'], 'order_id' => $m['order_id'] ? (int)$m['order_id'] : null,
                'email' => (string)$m['from_addr'], 'name' => (string)($r['customer_name'] ?: $m['from_name']), 'lang' => $r['language'],
                'request' => (string)$r['offer_request'] . "\n\nOriginal-Mail (Betreff: " . $m['subject'] . ($atts ? ', Anhänge: ' . $atts : '') . "):\n" . mb_substr($body, 0, 3000)
                    . ($hist !== '' && !$prev ? "\n\nBisherige Mails dazu:\n" . mb_substr($hist, -4000) : ''),
                'prev' => $prev, 'case' => $case,
            ], $prods);
        }
    }
    return $done;
}

/** Neue Mail auf Wunsch verfassen lassen (Knopf „Mail schreiben lassen“). */
function wf_ki_compose(PDO $db, string $to, string $topic, string $lang): int
{
    if (!wf_email_ok($to)) {
        throw new RuntimeException('mail_bad_addr');
    }
    $schema = ['type' => 'object', 'additionalProperties' => false, 'required' => ['subject', 'text', 'summary_de'], 'properties' => [
        'subject' => ['type' => 'string'], 'text' => ['type' => 'string', 'description' => 'Mailtext per du, Fließtext ohne Listen, am Ende nur eine lockere Grußzeile ohne Namen (Signatur kommt automatisch). Absätze mit Leerzeile.'],
        'summary_de' => ['type' => 'string', 'description' => 'Ein Satz auf Deutsch, was die Mail sagt']]];
    $langName = ['da' => 'Dänisch', 'de' => 'Deutsch', 'en' => 'Englisch'][$lang] ?? 'Dänisch';
    $r = wf_ki_ai($db, 'Du bist der Postfach-Mitarbeiter im KI-Büro. ' . wf_ki_context($db) . "\nDu schreibst Mails im Namen der Firma: kurz und klar. Erfinde keine Preise oder Zusagen.\n" . wf_ki_tone(),
        "Schreibe eine Mail auf $langName an $to.\nWorum es geht: $topic", $schema, 3000);
    $id = wf_ki_add($db, 'mail', 'compose', 'Neue Mail an ' . $to . ' – „' . mb_substr((string)$r['subject'], 0, 80) . '“', (string)$r['summary_de'],
        ['to' => $to, 'to_name' => '', 'subject' => (string)$r['subject'], 'text' => (string)$r['text'], 'lang' => $lang, 'reply_id' => 0, 'topic' => $topic]);
    wf_ki_log($db, 'mail', 'Neue Mail an ' . $to . ' verfasst');
    return $id;
}

function wf_ki_text_html(string $text): string
{
    $e = fn($s) => htmlspecialchars($s, ENT_QUOTES, 'UTF-8');
    $out = '';
    foreach (preg_split("/\n{2,}/", trim(str_replace("\r", '', $text))) as $p) {
        $out .= '<p>' . nl2br($e($p)) . '</p>';
    }
    return $out;
}

/** Linas Unterschrift: rundes Bild (eingebettet, wird beim Versand zum cid:-Teil) + Name/Hinweis; ohne Bild nur Text. */
function wf_ki_sig_html(string $text, string $img = 'lina-ki.jpg', string $alt = 'Lina'): string
{
    $e = fn($s) => htmlspecialchars($s, ENT_QUOTES, 'UTF-8');
    [$first, $rest] = array_pad(explode("\n", $text, 2), 2, '');
    $txt = '<b style="color:#2c0f52">' . $e($first) . '</b>' . ($rest !== '' ? '<br><span style="color:#6b6479;font-size:13px">' . nl2br($e($rest)) . '</span>' : '');
    $img = @file_get_contents(__DIR__ . '/../assets/' . basename($img));
    if (!$img) {
        return '<p>' . $txt . '</p>';
    }
    return '<table cellpadding="0" cellspacing="0" border="0" style="margin:14px 0 10px;border-collapse:collapse"><tr>'
        . '<td style="padding:0 12px 0 0;vertical-align:middle"><img src="data:image/jpeg;base64,' . base64_encode($img) . '" width="64" height="64" alt="' . $e($alt) . '" style="display:block;width:64px;height:64px;border-radius:50%;border:2px solid #8B2BE2"></td>'
        . '<td style="vertical-align:middle;font-size:14px;line-height:1.45">' . $txt . '</td></tr></table>';
}

/** Antwort bzw. neue Mail senden (wie „Senden“ im Postfach: SMTP, Kopie in „Gesendet“, im Programm gespeichert). */
function wf_ki_send_mail(PDO $db, array $item, array $user): void
{
    $d = $item['data'];
    if (!wf_email_ok((string)($d['to'] ?? ''))) {
        throw new RuntimeException('Empfänger-Adresse fehlt oder ist ungültig');
    }
    $from = wf_mail_from();
    if (!wf_email_ok($from['addr'])) {
        throw new RuntimeException('Absender fehlt: im Auftragsprogramm unter Einstellungen → Versandweg die eigene E-Mail eintragen');
    }
    $irt = '';
    $refs = [];
    $orig = null;
    if (!empty($d['reply_id'])) {
        $o = $db->prepare('SELECT message_id, refs, customer_id, order_id FROM mail_msgs WHERE id = ?');
        $o->execute([(int)$d['reply_id']]);
        $orig = $o->fetch();
        $o->closeCursor();   // keine Lesesperre über den (langsamen) Versand hinweg halten
        if ($orig) {
            $irt = (string)$orig['message_id'];
            $refs = array_values(array_filter(array_merge(preg_split('/\s+/', (string)$orig['refs']) ?: [], [$irt])));
        }
    }
    $sigUser = $user['id'] ? $user : (wf_db()->query('SELECT id, name FROM users WHERE active = 1 ORDER BY id LIMIT 1')->fetch() ?: ['id' => 0, 'name' => '']);
    // Die Grußzeile schreibt die KI selbst (locker, in der Sprache der Mail) – in der Signatur darum keine zweite Grußformel
    $sig = (string)wf_mail_signature($db, $sigUser)['html'];
    $sig = preg_replace('~^(\s*<p>)?\s*(Mit freundlichen Grüßen|Viele Grüße|Liebe Grüße|Beste Grüße|Venlig hilsen|Mange hilsner|Kærlig hilsen|Kind regards|Best regards)\s*,?\s*(<br\s*/?>|\n)~iu', '$1', $sig, 1);
    // Lina unterschreibt offen als KI-Assistentin (EU-KI-Gesetz: Kunde soll erkennen, dass eine KI schreibt)
    $kiSig = [
        'de' => "Lina – KI-Assistentin der Wunsch-Fabrik\nBei Fragen sind Jeannine und Robert gern persönlich für dich da.",
        'da' => "Lina – KI-assistent hos Wunsch-Fabrik\nHar du spørgsmål, står Jeannine og Robert gerne personligt til rådighed.",
        'en' => "Lina – AI assistant at Wunsch-Fabrik\nIf you have any questions, Jeannine and Robert are happy to help you personally.",
    ][(string)($d['lang'] ?? '')] ?? null;
    $kiSig ??= "Lina – KI-assistent hos Wunsch-Fabrik\nHar du spørgsmål, står Jeannine og Robert gerne personligt til rådighed.";
    $html = wf_ki_text_html((string)$d['text']) . wf_ki_sig_html($kiSig) . $sig;
    $to = [['addr' => (string)$d['to'], 'name' => (string)($d['to_name'] ?? '')]];
    [$raw] = wf_mail_build($from, $to, [], (string)$d['subject'], $html, [], $irt, $refs);
    $GLOBALS['wf_mail_err'] = '';
    if (!wf_mail_transport(wf_email_ascii($from['addr']), [wf_email_ascii((string)$d['to'])], $raw)) {
        throw new RuntimeException('Versand fehlgeschlagen: ' . ((string)($GLOBALS['wf_mail_err'] ?? '') ?: 'Server hat abgelehnt'));
    }
    if ($c = wf_imap_cfg()) {
        try {
            $im = new WfImap($c);
            $st = json_decode((string)(wf_ki_meta($db, 'mail_state', '{}')), true) ?: [];
            $box = (string)($st['sent_box'] ?? '') ?: $im->sentFolder();
            if ($box !== '') {
                $im->append($box, $raw);
            }
        } catch (Throwable $e) {
            // Kopie in „Gesendet“ ist nur Komfort
        }
    }
    // Die Mail ist raus: Fehler beim Ablegen der Kopie dürfen nicht als „nicht gesendet“ gelten (sonst doppelter Versand)
    for ($try = 0; $try < 3; $try++) {
        try {
            $mid = wf_mail_store($db, $raw, 'sent', null, true, false, (string)$user['name']);
            if ($mid && $orig) {
                $db->prepare('UPDATE mail_msgs SET customer_id = COALESCE(customer_id, ?), order_id = COALESCE(order_id, ?) WHERE id = ?')->execute([$orig['customer_id'], $orig['order_id'], $mid]);
            }
            return;
        } catch (PDOException $e) {
            usleep(700000);
        }
    }
    wf_ki_log($db, 'mail', 'Mail an ' . $d['to'] . ' gesendet, Kopie wird beim nächsten Postfach-Abgleich übernommen');
}

// ---------- Angebots-Mitarbeiter ----------
function wf_ki_offer_schema(): array
{
    return ['type' => 'object', 'additionalProperties' => false,
        'required' => ['title', 'lines', 'note_customer', 'open_questions', 'summary_de'],
        'properties' => [
            'title' => ['type' => 'string', 'description' => 'Kurzer Auftragstitel, z. B. „25 Poloshirts mit Logo-Stick“'],
            'lines' => ['type' => 'array', 'items' => ['type' => 'object', 'additionalProperties' => false,
                'required' => ['product_id', 'name', 'qty', 'unit_price', 'note'],
                'properties' => [
                    'product_id' => ['type' => 'integer', 'description' => 'id aus der Produktliste, 0 wenn kein passendes Produkt'],
                    'name' => ['type' => 'string', 'description' => 'Positionstext für das Angebot'],
                    'qty' => ['type' => 'integer'],
                    'unit_price' => ['type' => 'number', 'description' => 'Stückpreis in DKK inkl. Moms; Preis aus der Liste übernehmen, sonst deine Schätzung des üblichen Marktpreises in Dänemark, 0 wenn unklar'],
                    'note' => ['type' => 'string', 'description' => 'Ausführung (Größen, Farben, Motiv), sonst leer'],
                ]]],
            'note_customer' => ['type' => 'string', 'description' => 'Ein bis zwei kurze, persönliche Sätze zum Angebot für den Kunden in seiner Sprache, per du (Deutsch du, Dänisch du), locker und herzlich – keine Floskeln wie „Vielen Dank für Ihre Anfrage“, keine Anrede mit Herr/Frau'],
            'open_questions' => ['type' => 'string', 'description' => 'Auf Deutsch für den Inhaber: was ist unklar oder angenommen, sonst leer'],
            'summary_de' => ['type' => 'string', 'description' => 'Ein Satz auf Deutsch'],
            'new_case' => ['type' => 'boolean', 'description' => 'Nur wenn es einen bisherigen Vorgang gibt: true, wenn die neue Mail eine ganz andere, getrennte Anfrage ist; false, wenn sie den Vorgang ergänzt, ändert oder Rückfragen beantwortet. Ohne bisherigen Vorgang: false'],
            'removed' => ['type' => 'array', 'items' => ['type' => 'string'], 'description' => 'Positionen des bisherigen Angebots, die der Kunde ausdrücklich nicht mehr will (Name), sonst leer'],
        ]];
}

/** Nächste Vorgangsnummer (A-1001, A-1002 …) – gilt für alle Mails und Angebote zu einer Kundenanfrage. */
function wf_ki_case_next(PDO $db): string
{
    $n = max(1000, (int)wf_ki_meta($db, 'ki_case_seq', '1000')) + 1;
    wf_ki_meta_set($db, 'ki_case_seq', (string)$n);
    return 'A-' . $n;
}

/**
 * Offener Vorgang zu einer Mail: zuerst über die Vorgangsnummer im Betreff, sonst das letzte Angebot an dieselbe Adresse
 * (45 Tage). Ein schon gesendetes Angebot zählt nur, solange der Auftrag noch „Angefragt“ und nicht unterschrieben ist.
 */
function wf_ki_offer_open(PDO $db, string $email, string $subject, ?array $m = null): ?array
{
    // Zuordnung NUR über die Vorgangsnummer im Betreff oder dieselbe Mail-Unterhaltung (Antwort/Verweis auf eine Mail des Vorgangs).
    // Gleiche Absender-Adresse allein reicht nicht: eine neue Anfrage desselben Kunden ist ein neuer Vorgang.
    $case = preg_match('/\bA-(\d{4,7})\b/', $subject, $mm) ? 'A-' . $mm[1] : '';
    $thread = $m ? trim((string)($m['thread'] ?? '')) : '';
    if ($case === '' && $thread === '') {
        return null;
    }
    $q = $db->query("SELECT id FROM ki_items WHERE area = 'offers' AND kind = 'offer' AND status IN ('pending','error','saved','done')
        AND created_at >= datetime('now', '-45 days') ORDER BY id DESC LIMIT 300");
    $byMail = null;
    $ids = $q->fetchAll(PDO::FETCH_COLUMN);
    foreach ($ids as $id) {
        $it = wf_ki_item($db, (int)$id);
        if ($case !== '' && ($it['data']['case'] ?? '') === $case) {
            $byMail = $it;
            break;
        }
    }
    if (!$byMail && $thread !== '') {   // gleiche Mail-Unterhaltung wie eine Mail des Vorgangs
        $th = $db->prepare('SELECT 1 FROM mail_msgs WHERE id = ? AND thread = ? LIMIT 1');
        foreach ($ids as $id) {
            $it = wf_ki_item($db, (int)$id);
            foreach (array_filter(array_map('intval', $it['data']['mail_ids'] ?? [])) as $mid) {
                if ($mid === (int)($m['id'] ?? 0)) {
                    continue;
                }
                $th->execute([$mid, $thread]);
                $hit = $th->fetchColumn();
                $th->closeCursor();
                if ($hit) {
                    $byMail = $it;
                    break 2;
                }
            }
        }
    }
    if (!$byMail) {
        return null;
    }
    if ($byMail['status'] === 'done' && $byMail['order_id']) {
        $o = $db->prepare("SELECT status FROM orders WHERE id = ? AND deleted_at IS NULL");
        $o->execute([(int)$byMail['order_id']]);
        $ost = $o->fetchColumn();
        $o->closeCursor();
        $signed = $db->prepare('SELECT 1 FROM order_confirmations WHERE order_id = ? AND signed_at IS NOT NULL LIMIT 1');
        $signed->execute([(int)$byMail['order_id']]);
        $isSigned = $signed->fetchColumn();
        $signed->closeCursor();
        if ($ost !== 'inquiry' || $isSigned) {
            return null;   // schon bestätigt oder in Arbeit: neue Anfrage = neuer Vorgang
        }
    }
    if (empty($byMail['data']['case'])) {   // ältere Angebote ohne Nummer bekommen jetzt eine
        $byMail['data']['case'] = wf_ki_case_next($db);
        $db->prepare('UPDATE ki_items SET data = ? WHERE id = ?')->execute([json_encode($byMail['data'], JSON_UNESCAPED_UNICODE), (int)$byMail['id']]);
    }
    return $byMail;
}

/** Bisheriges Angebot als Text für die KI. */
function wf_ki_offer_brief(array $it, bool $withLines = true): string
{
    $d = $it['data'];
    if (!$withLines) {
        $d['lines'] = [];
    }
    $l = array_map(fn($x) => '- ' . $x['qty'] . ' × ' . $x['name'] . ($x['extra'] !== '' ? ' (' . $x['extra'] . ')' : '') . ' à ' . number_format((float)$x['price'], 2, ',', '.') . ' kr', $d['lines'] ?? []);
    return 'Vorgang ' . ($d['case'] ?? '?') . ($it['status'] === 'done' ? ' (Angebot wurde dem Kunden schon geschickt)' : ' (Angebot noch nicht verschickt)') . "
"
        . 'Titel: ' . ($d['title'] ?? '') . "
Positionen bisher:
" . implode("\n", $l) . "
Bisherige Anfrage(n):
" . mb_substr((string)($d['request'] ?? ''), -3000);
}

/**
 * Angebot vorbereiten. $req: source (mail|shop), mail_id, order_id, email, name, lang, request (Text).
 * Preise: eigener Produktpreis > Marktpreis-Mittel DK/DE (pricing.php) > Schätzung der KI (markiert).
 */
function wf_ki_offer_make(PDO $db, array $s, array $req, ?array $prods = null): ?int
{
    $prods ??= wf_ki_products($db);
    $byId = [];
    foreach ($prods as $p) {
        $byId[(int)$p['id']] = $p;
    }
    $sys = 'Du bist der Angebots-Mitarbeiter im KI-Büro. ' . wf_ki_context($db) . "\n"
        . "Du stellst aus einer Kundenanfrage ein Angebot zusammen: wähle passende Produkte aus der Produktliste (product_id), Mengen und Stückpreise.\n"
        . "Veredelung (Stick, Druck, Gravur) ist eine eigene Position, wenn es dafür ein Produkt/eine Leistung in der Liste gibt. Einrichtung/Digitalisierung nur, wenn in der Liste vorhanden.\n"
        . "Ist die Menge unklar, nimm die genannte oder 1 und schreibe es in open_questions. Erfinde keine Rabatte.\n"
        . "So ist die Produktliste gemeint: Textilien (T-Shirts, Hoodies, Polos, Caps, Taschen …) sind Rohware OHNE Veredelung – dazu kommt je Textilprodukt GENAU EINE Veredelungsposition (Stick ODER Druck ODER Strass/Glitzersteine, so wie der Kunde es will; Menge = Anzahl der Teile). "
        . "Tassen, Gläser, Flaschen, Holz, Metall, Acryl, Foto- und Werbeartikel sind INKLUSIVE Standard-Veredelung (Druck bzw. Gravur, 1 Motiv) – dafür KEINE zusätzliche Druck-/Gravurposition. "
        . "Wähle pro Veredelung nur die eine passende Größe (z. B. Stick klein bis 8 cm für ein Brustlogo), nie mehrere Stick- oder Druckarten für dasselbe Teil. Nur Positionen, die der Kunde wirklich braucht – nichts dazuerfinden.\n"
        . "Stick: Für ein neues Logo, von dem wir noch keine Stickdatei haben, einmal Punchen (Stickdatei erstellen) aufnehmen – passend zur Größe (klein/groß). "
        . "„Logo digitalisieren“ ist etwas anderes: das heißt, ein schlechtes Bild (unscharfes Handyfoto, Screenshot, sehr kleine/pixelige Datei, abfotografierter Druck) sauber neu aufbauen, damit es in guter Qualität verarbeitet werden kann. "
        . "Das nur aufnehmen, wenn die Vorlage wirklich schlecht ist oder der Kunde das sagt – ein sauberes JPG/PNG braucht das nicht. Bei Stick mit schlechter Vorlage also Digitalisieren UND Punchen. Ist die Qualität unklar, kein Digitalisieren, sondern in open_questions vermerken. "
        . "Strass/Glitzersteine (Hotfix): Namen bis 10 Zeichen mit „Strass-Name“. Ein vorgefertigtes Motiv aus unseren Vorlagen hat einen Festpreis (Strass-Motiv aus unseren Vorlagen in der passenden Größe). Ein WUNSCHMOTIV oder eigenes Logo braucht IMMER zuerst einmal „Strass-Schablone für Wunschmotiv/Logo erstellen“ (Menge 1) und wird dann nach Anzahl der Steine berechnet: „Strass-Wunschmotiv: Steine aufbringen, je angefangene 100 Steine“ mit Menge = Hunderter-Pakete × Anzahl Teile. Steinanzahl grob schätzen (Richtwert: Schriftzug/Umriss ca. 100–200 Steine, gefülltes Motiv 10 × 10 cm ca. 300–400, A5 ca. 600–900, A4 ca. 1.200–1.800) und in open_questions vermerken, dass Aufwand und Steinanzahl nach dem Erstellen der Schablone noch genau festgelegt werden. KEIN Strass-Motiv aus unseren Vorlagen für Wunschmotive. Steinfarbe in note. "
        . "Für DTF-Druck, Sublimation und Tassen-/Fotodruck reicht das JPG/PNG – dafür KEIN Vektorisieren. Vektorisieren nur bei Plot (Flex/Flock), Siebdruck oder Lasergravur. Größen/Farben gehören in note der jeweiligen Position.\n"
        . "Die Umrechnung der Listenpreise auf Preise inkl. Moms macht das Programm selbst – erwähne Moms/netto nicht in open_questions.\n"
        . "Nimm IMMER alle Produkte auf, die der Kunde haben möchte – jedes gewünschte Produkt mit eigener Position (plus Veredelung).\n"
        . "Gibt es schon einen Vorgang mit Angebot, ist das eine Antwort oder Änderung des Kunden: gib das VOLLSTÄNDIGE, aktualisierte Angebot zurück. "
        . "Alle bisherigen Positionen bleiben drin, außer der Kunde will sie ausdrücklich nicht mehr (dann in removed nennen). Übernimm neue Angaben (Mengen, Größen, Farben, Motiv) in die passenden Positionen.";
    $prev = $req['prev'] ?? null;
    $prompt = "Produktliste (id|Name|Artikelnr.|Einheit|Preis kr. netto ohne Moms, 0 = kein Preis hinterlegt):\n" . wf_ki_products_text($prods)
        . ($prev ? "\n\n---\nBISHERIGER VORGANG:\n" . wf_ki_offer_brief($prev, empty($req['fresh'])) . (!empty($req['fresh']) ? "\n(Das Angebot wird komplett neu berechnet: stelle es allein aus den Anfragen oben vollständig neu zusammen.)" : '') : '')
        . "\n\n---\nKunde: " . ($req['name'] ?: '?') . ' <' . ($req['email'] ?: '?') . ">\nSprache: " . ($req['lang'] ?: 'da') . "\n" . ($prev ? 'Neue Mail des Kunden:' : 'Anfrage:') . "\n" . mb_substr((string)$req['request'], 0, 6000);
    try {
        $r = wf_ki_ai($db, $sys, $prompt, wf_ki_offer_schema());
    } catch (RuntimeException $e) {
        wf_ki_log($db, 'offers', '⚠ ' . wf_ki_err_text($e->getMessage()));
        if (in_array(explode(':', $e->getMessage())[0], ['ai_no_key', 'ai_bad_key', 'ki_limit', 'ai_unreachable', 'ai_busy'], true)) {
            throw $e;
        }
        return null;
    }
    $lines = [];
    $check = [];
    $grossF = !empty(wf_company()['moms_registered']) ? 1.25 : 1.0;
    foreach (array_slice($r['lines'], 0, 30) as $l) {
        $qty = max(1, min(100000, (int)$l['qty']));
        $pid = (int)$l['product_id'];
        $p = $byId[$pid] ?? null;
        $name = trim((string)$l['name']) ?: (string)($p['name'] ?? 'Position');
        $line = ['product_id' => $p ? $pid : null, 'sku' => (string)($p['sku'] ?? ''), 'name' => mb_substr($name, 0, 200), 'qty' => $qty, 'extra' => mb_substr(trim((string)$l['note']), 0, 500)];
        if ($p && (int)$p['price'] > 0) {
            // Preisliste ist netto; das Angebot rechnet wie bei Privatkunden mit Preisen inkl. 25 % Moms
            $line['price'] = $grossF > 1 ? round((int)$p['price'] * $grossF / 100) : round((int)$p['price'] / 100, 2);
            $line['price_src'] = 'own';
        } elseif ($sug = wf_price_suggest($p['name'] ?? $name)) {
            $line['price'] = round($sug['mix']['incl'] / 100, 2);
            $line['price_src'] = 'market';
            $line['price_range'] = [round($sug['dk']['low'] / 100), round($sug['dk']['high'] / 100)];
            $check[] = $name;
        } else {
            $line['price'] = round(max(0, (float)$l['unit_price']), 2);
            $line['price_src'] = $line['price'] > 0 ? 'estimate' : 'missing';
            $check[] = $name;
        }
        if (in_array($line['sku'], ['WF-ST-005', 'WF-ST-007'], true)) {
            $check[] = $name;   // Strass-Wunschmotiv: Aufwand und Steinanzahl prüft Robert selbst
        }
        $lines[] = $line;
    }
    if ($prev && !empty($r['new_case']) && empty($req['same_case'])) {
        $prev = null;   // ganz neue Anfrage desselben Kunden: eigener Vorgang
    }
    if ($prev && empty($req['fresh'])) {
        // Sicherheitsnetz: bisherige Positionen, die die KI vergessen hat und die der Kunde nicht abbestellt hat, bleiben drin
        $norm = fn($t) => preg_replace('/[^a-z0-9æøåäöüß]+/u', '', mb_strtolower((string)$t));
        $removed = array_map($norm, $r['removed'] ?? []);
        $have = [];
        foreach ($lines as $l) {
            $have[] = $l['product_id'] ? 'p' . $l['product_id'] : 'n' . $norm($l['name']);
        }
        $kept = [];
        foreach ($prev['data']['lines'] ?? [] as $old) {
            if (!empty($old['auto'])) {
                continue;   // automatische Zuschläge werden unten neu berechnet
            }
            $op = $old['product_id'] ? ($byId[(int)$old['product_id']] ?? null) : null;
            // nur Waren (Hoodie, Tasse …) zurückholen; Veredelung, Punchen, Zuschläge stellt die KI jedes Mal neu zusammen,
            // sonst stünden alte und neue Stick-/Druckarten doppelt drin
            if (($op && $op['kind'] === 'services') || (!$op && preg_match('/stick|druck|dtf|flex|flock|gravur|punch|digitali|vektor|einricht|zuschlag|versand|broderi|tryk/i', (string)$old['name']))) {
                continue;
            }
            if ($op && (int)$op['price'] > 0) {   // aktueller Listenpreis (inkl. Moms)
                $old['price'] = $grossF > 1 ? round((int)$op['price'] * $grossF / 100) : round((int)$op['price'] / 100, 2);
                $old['price_src'] = 'own';
            }
            $key = $old['product_id'] ? 'p' . $old['product_id'] : 'n' . $norm($old['name']);
            $nm = $norm($old['name']);
            $gone = $nm !== '' && array_filter($removed, fn($x) => $x !== '' && (str_contains($nm, $x) || str_contains($x, $nm)));
            if (!in_array($key, $have, true) && !$gone) {
                $lines[] = $old;
                $have[] = $key;
                $kept[] = $old['name'];
                if (in_array($old['price_src'] ?? '', ['market', 'estimate', 'missing'], true)) {
                    $check[] = $old['name'];
                }
            }
        }
        if ($kept) {
            $r['open_questions'] = trim($r['open_questions'] . ' Aus dem bisherigen Angebot übernommen (in der neuen Mail nicht erwähnt): ' . implode(', ', $kept) . '.');
        }
    }
    if (!$lines) {
        wf_ki_log($db, 'offers', 'Anfrage von ' . ($req['name'] ?: $req['email']) . ' gelesen – keine passenden Produkte gefunden');
        return null;
    }
    // Kleinmengenzuschlag: Veredelung (Stick, Druck …) bei weniger als 5 Teilen insgesamt
    $smallP = null;
    foreach ($prods as $p) {
        if ($p['sku'] === 'WF-LS-021' || mb_stripos((string)$p['name'], 'kleinmengenzuschlag') !== false) {
            $smallP = $p;
            break;
        }
    }
    $isSmall = fn($l) => !empty($l['auto']) || ($smallP && (int)($l['product_id'] ?? 0) === (int)$smallP['id']) || mb_stripos((string)$l['name'], 'kleinmengen') !== false;
    $lines = array_values(array_filter($lines, fn($l) => !$isSmall($l)));
    $goodsQty = 0;
    $hasFinish = false;
    foreach ($lines as $l) {
        $kind = $l['product_id'] ? (string)($byId[(int)$l['product_id']]['kind'] ?? 'goods') : '';
        $isFinish = $kind === 'services' || ($kind === '' && preg_match('/stick|druck|dtf|flex|flock|gravur|strass|broderi|tryk|print/i', (string)$l['name']));
        if ($isFinish) {
            $hasFinish = $hasFinish || !preg_match('/punch|digitali|einricht|vektor|schablone|versand|express|verpack/i', (string)$l['name']);
        } else {
            $goodsQty += (int)$l['qty'];
        }
    }
    if ($hasFinish && $goodsQty > 0 && $goodsQty < 5) {
        $sp = $smallP && (int)$smallP['price'] > 0 ? (int)$smallP['price'] : 15000;
        $lines[] = ['product_id' => $smallP ? (int)$smallP['id'] : null, 'sku' => (string)($smallP['sku'] ?? ''), 'name' => (string)($smallP['name'] ?? 'Kleinmengenzuschlag'),
            'qty' => 1, 'extra' => 'unter 5 Teilen', 'price' => $grossF > 1 ? round($sp * $grossF / 100) : round($sp / 100, 2), 'price_src' => 'own', 'auto' => 'small_qty'];
    }
    $total = round(array_sum(array_map(fn($l) => $l['qty'] * $l['price'], $lines)), 2);
    $data = ['email' => (string)$req['email'], 'name' => (string)$req['name'], 'lang' => in_array($req['lang'], WF_DOC_LANGS, true) ? $req['lang'] : 'da',
        'title' => mb_substr((string)$r['title'], 0, 200), 'lines' => $lines, 'total' => $total, 'note_customer' => (string)$r['note_customer'],
        'open_questions' => (string)$r['open_questions'], 'source' => $req['source'], 'request' => mb_substr((string)$req['request'], 0, 3000)];
    $who = $req['name'] ?: $req['email'];
    if ($prev) {
        $pd = $prev['data'];
        $data['case'] = (string)$pd['case'];
        $data['email'] = (string)($pd['email'] ?? '') ?: $data['email'];
        $data['name'] = (string)($pd['name'] ?? '') ?: $data['name'];
        $data['request'] = !empty($req['fresh']) ? (string)($pd['request'] ?? '') : mb_substr(trim((string)($pd['request'] ?? '')) . "\n\n— Nachtrag " . date('d.m.Y H:i') . " —\n" . $req['request'], -6000);
        $data['version'] = (int)($pd['version'] ?? 1) + 1;
        $data['mail_ids'] = array_values(array_unique(array_merge($pd['mail_ids'] ?? [], array_filter([$req['mail_id'] ?? null]))));
        $id = (int)$prev['id'];
        $wasSent = $prev['status'] === 'done';
        $db->prepare("UPDATE ki_items SET title = ?, summary = ?, data = ?, flag = ?, status = 'pending', error = '', decided_at = NULL, decided_by = '',
            order_id = COALESCE(order_id, ?), created_at = datetime('now') WHERE id = ?")
            ->execute([mb_substr('Angebot ' . $data['case'] . ' · ' . $who . ' – ' . $data['title'], 0, 300), mb_substr((string)$r['summary_de'], 0, 2000),
                json_encode($data, JSON_UNESCAPED_UNICODE), $check ? 'price_check' : '', $req['order_id'] ?? null, $id]);
        wf_ki_log($db, 'offers', 'Angebot ' . $data['case'] . ' für ' . $who . ' aktualisiert (Version ' . $data['version'] . ', ' . count($lines) . ' Positionen, '
            . number_format($total, 0, ',', '.') . ' kr)' . ($wasSent ? ' – schon gesendetes Angebot wird beim Senden ersetzt' : '') . ($check ? ' – Preis prüfen' : ''));
    } else {
        $data['case'] = (string)($req['case'] ?? '') ?: wf_ki_case_next($db);
        $data['version'] = 1;
        $data['mail_ids'] = array_values(array_filter([$req['mail_id'] ?? null]));
        $id = wf_ki_add($db, 'offers', 'offer', 'Angebot ' . $data['case'] . ' · ' . $who . ' – ' . $data['title'], (string)$r['summary_de'], $data, $check ? 'price_check' : '', $req['mail_id'] ?? null, $req['order_id'] ?? null);
        wf_ki_log($db, 'offers', 'Angebot ' . $data['case'] . ' für ' . $who . ' vorbereitet (' . count($lines) . ' Positionen, ' . number_format($total, 0, ',', '.') . ' kr)' . ($check ? ' – Preis prüfen' : ''));
    }
    // Automatisch senden nur, wenn alle Preise aus der eigenen Liste stammen – geschätzte Preise prüft immer ein Mensch
    if ($s['areas']['offers']['auto'] && !$check && wf_email_ok((string)$req['email'])) {
        wf_ki_try_send($db, $id, ['id' => 0, 'name' => 'KI (automatisch)']);
    }
    return $id;
}

/**
 * Einmalig: doppelte Angebote an dieselbe Adresse (vor der Vorgangsnummer entstanden) zu einem Vorgang zusammenführen –
 * das älteste bleibt, bekommt die Nummer und wird mit allen späteren Anfragen und den aktuellen Preisen neu berechnet.
 */
function wf_ki_offer_merge_dupes(PDO $db, array $s): int
{
    if (wf_ki_meta($db, 'ki_offer_merge1') !== null) {
        return 0;
    }
    $ids = $db->query("SELECT id FROM ki_items WHERE area = 'offers' AND kind = 'offer' AND status IN ('pending','error','saved')
        AND created_at >= datetime('now', '-14 days') ORDER BY id")->fetchAll(PDO::FETCH_COLUMN);
    $groups = [];
    foreach ($ids as $id) {
        $it = wf_ki_item($db, (int)$id);
        $e = mb_strtolower(trim((string)($it['data']['email'] ?? '')));
        if ($e !== '') {
            $groups[$e][] = $it;
        }
    }
    $n = 0;
    foreach ($groups as $its) {
        if (count($its) < 2) {
            continue;
        }
        $first = array_shift($its);
        if (empty($first['data']['case'])) {
            $first['data']['case'] = wf_ki_case_next($db);
            $db->prepare('UPDATE ki_items SET data = ? WHERE id = ?')->execute([json_encode($first['data'], JSON_UNESCAPED_UNICODE), (int)$first['id']]);
        }
        $req = implode("\n\n", array_map(fn($x) => (string)($x['data']['request'] ?? ''), $its));
        $res = wf_ki_offer_make($db, $s, ['source' => 'mail', 'mail_id' => null, 'order_id' => null, 'email' => (string)$first['data']['email'],
            'name' => (string)($first['data']['name'] ?? ''), 'lang' => (string)($first['data']['lang'] ?? 'da'), 'request' => $req, 'prev' => $first, 'same_case' => true]);
        if ($res === null) {
            continue;
        }
        $in = implode(',', array_map(fn($x) => (int)$x['id'], $its));
        $db->exec("UPDATE ki_items SET status = 'discarded', decided_at = datetime('now'), decided_by = 'KI (zusammengeführt)' WHERE id IN ($in)");
        wf_ki_log($db, 'offers', count($its) + 1 . ' Angebote an ' . $first['data']['email'] . ' zu Vorgang ' . $first['data']['case'] . ' zusammengeführt und neu berechnet');
        $n++;
    }
    wf_ki_meta_set($db, 'ki_offer_merge1', date('Y-m-d H:i:s'));
    return $n;
}

/** Anfragen aus dem Webshop (Aufträge „Angefragt“ ohne Positionen) seit dem Einschalten. */
function wf_ki_shop_inquiries(PDO $db, array $s, int $max, float $until): int
{
    $since = wf_ki_meta($db, 'ki_since', date('Y-m-d H:i:s'));
    $q = $db->prepare("SELECT o.*, c.name AS c_name, c.email AS c_email, c.country, c.doc_lang FROM orders o JOIN customers c ON c.id = o.customer_id
        WHERE o.status = 'inquiry' AND o.deleted_at IS NULL AND o.created_at >= ? AND (o.items = '[]' OR o.items = '')
        AND NOT EXISTS (SELECT 1 FROM ki_items k WHERE k.order_id = o.id AND k.area = 'offers')
        AND NOT EXISTS (SELECT 1 FROM order_confirmations oc WHERE oc.order_id = o.id) ORDER BY o.id LIMIT " . (int)$max);
    $q->execute([$since]);
    $n = 0;
    foreach ($q->fetchAll() as $o) {
        if (microtime(true) > $until) {
            break;
        }
        $res = wf_ki_offer_make($db, $s, ['source' => 'shop', 'mail_id' => null, 'order_id' => (int)$o['id'], 'email' => (string)$o['c_email'], 'name' => (string)$o['c_name'],
            'lang' => wf_doc_lang_for(['doc_lang' => $o['doc_lang'], 'country' => $o['country']]),
            'request' => 'Auftrag ' . $o['nr'] . ': ' . $o['title'] . "\nMenge: " . $o['qty'] . "\n" . $o['description'] . "\n" . $o['article'] . "\n" . $o['notes']]);
        if ($res === null) {
            // nicht in jeder Runde neu versuchen
            wf_ki_add($db, 'offers', 'skip', 'Anfrage ' . $o['nr'], 'keine passenden Produkte gefunden', [], '', null, (int)$o['id']);
            $db->prepare("UPDATE ki_items SET status = 'discarded', decided_by = 'KI' WHERE order_id = ? AND kind = 'skip'")->execute([(int)$o['id']]);
        }
        $n++;
    }
    return $n;
}

/** Angebot senden: Kunde suchen/anlegen, Auftrag „Angefragt“ mit Positionen, Angebotslink zum Unterschreiben per Mail. */
function wf_ki_send_offer(PDO $db, array $item, array $user): array
{
    $d = $item['data'];
    $email = trim((string)($d['email'] ?? ''));
    $chatId = (int)($d['chat_id'] ?? 0);   // Anfrage aus dem Website-Chat: Link erscheint (auch) dort
    if (!wf_email_ok($email) && !$chatId) {
        throw new RuntimeException('Kunde hat keine gültige E-Mail-Adresse');
    }
    if (!wf_email_ok($email)) {
        $email = '';
    }
    foreach ($d['lines'] as $l) {
        if ((float)$l['price'] <= 0) {
            throw new RuntimeException('Bei „' . $l['name'] . '“ fehlt der Preis – bitte unter „Ändern“ eintragen');
        }
    }
    $lang = in_array($d['lang'] ?? '', WF_DOC_LANGS, true) ? $d['lang'] : 'da';
    $db->beginTransaction();
    try {
        $oid = (int)($item['order_id'] ?? 0);
        $o = null;
        if ($oid) {
            $st = $db->prepare('SELECT * FROM orders WHERE id = ? AND deleted_at IS NULL');
            $st->execute([$oid]);
            $o = $st->fetch() ?: null;
        }
        if ($o) {
            $cid = (int)$o['customer_id'];
        } else {
            $cid = 0;
            if ($email !== '') {
                $c = $db->prepare('SELECT id FROM customers WHERE lower(email) = lower(?) AND anonymized_at IS NULL ORDER BY id DESC LIMIT 1');
                $c->execute([$email]);
                $cid = (int)$c->fetchColumn();
            }
            if (!$cid) {
                $db->prepare('INSERT INTO customers (name, email, country, doc_lang, notes) VALUES (?,?,?,?,?)')
                    ->execute([mb_substr(trim((string)$d['name']) ?: ($email ?: 'Website-Chat ' . date('d.m.Y')), 0, 200), $email, $lang === 'de' ? 'DE' : ($lang === 'en' ? '' : 'DK'), $lang,
                        $email === '' ? 'Aus dem Website-Chat, ohne E-Mail-Adresse' : '']);
                $cid = (int)$db->lastInsertId();
            }
        }
        // Angebotspreise sind inkl. Moms (Privatkunde); Firmenkunden bekommen Nettopreise, sonst wären sie 25 % zu hoch
        $bq = $db->prepare('SELECT is_business FROM customers WHERE id = ?');
        $bq->execute([$cid]);
        $div = (int)$bq->fetchColumn() && !empty(wf_company()['moms_registered']) ? 1.25 : 1.0;
        $items = array_map(fn($l) => ['product_id' => $l['product_id'] ?: null, 'name' => $l['name'], 'qty' => (int)$l['qty'], 'price' => round((float)$l['price'] / $div, 2),
            'disc' => 0, 'disc_type' => 'pct', 'processes' => [], 'sku' => (string)($l['sku'] ?? ''), 'opts' => new stdClass(), 'sizes' => new stdClass(),
            'extra' => (string)($l['extra'] ?? ''), 'src_name' => '', 'src_url' => '', 'src_sku' => ''], $d['lines']);
        $qty = array_sum(array_column($items, 'qty'));
        $total = round(array_sum(array_map(fn($i) => $i['qty'] * $i['price'], $items)), 2);
        $desc = trim((string)($d['note_customer'] ?? ''));
        $uid = !empty($user['id']) ? (int)$user['id'] : null;
        if ($o) {
            $db->prepare("UPDATE orders SET items = ?, qty = ?, price = ?, title = CASE WHEN ? <> '' THEN ? ELSE title END, description = CASE WHEN description = '' THEN ? ELSE description END, updated_at = datetime('now') WHERE id = ?")
                ->execute([json_encode($items, JSON_UNESCAPED_UNICODE), $qty, $total, mb_substr((string)($d['title'] ?? ''), 0, 200), mb_substr((string)($d['title'] ?? ''), 0, 200), $desc, $oid]);   // neue Version = neuer Titel, damit die Mails unterscheidbar sind
        } else {
            $nr = wf_next_order_nr($db);
            $db->prepare("INSERT INTO orders (nr, customer_id, title, description, qty, price, deposit, currency, pay_status, status, worker_id, notes, items, created_by) VALUES (?,?,?,?,?,?,0,'DKK','open','inquiry',1,?,?,?)")
                ->execute([$nr, $cid, mb_substr((string)$d['title'] ?: 'Angebot', 0, 200), $desc, $qty, $total, 'Vom KI-Büro vorbereitet' . (!empty($d['case']) ? ' (Vorgang ' . $d['case'] . ')' : '') . '.', json_encode($items, JSON_UNESCAPED_UNICODE), $uid]);
            $oid = (int)$db->lastInsertId();
            if (!empty($item['mail_id'])) {
                $db->prepare('UPDATE mail_msgs SET order_id = COALESCE(order_id, ?), customer_id = COALESCE(customer_id, ?) WHERE id = ?')->execute([$oid, $cid, (int)$item['mail_id']]);
            }
        }
        $db->prepare('INSERT INTO status_log (order_id, user_name, what) VALUES (?,?,?)')->execute([$oid, (string)$user['name'], 'ki_offer']);
        // Kalle: Gutscheincode aus der Kunden-Mail (ganzer Gesprächsfaden) oder der Anfrage gleich als Rabatt ins Angebot
        $vText = (string)($d['note_customer'] ?? '') . "\n" . (string)($d['request'] ?? '');
        if (!empty($item['mail_id'])) {
            $mt = $db->prepare("SELECT subject, body_text FROM mail_msgs WHERE folder = 'in' AND (id = ? OR (thread <> '' AND thread = (SELECT thread FROM mail_msgs WHERE id = ?)))");
            $mt->execute([(int)$item['mail_id'], (int)$item['mail_id']]);
            foreach ($mt->fetchAll() as $mr) {
                $vText .= "\n" . $mr['subject'] . "\n" . $mr['body_text'];
            }
        }
        try { wf_voucher_apply($db, $oid, $vText, 'Angebot von Kalle'); } catch (Throwable $e) { error_log('voucher ki: ' . $e->getMessage()); }
        $st = $db->prepare('SELECT * FROM orders WHERE id = ?');
        $st->execute([$oid]);
        $ord = $st->fetch();
        $ord['items'] = json_decode((string)$ord['items'], true) ?: [];
        $ord['processes'] = [];
        $ord['files'] = [];
        $cs = $db->prepare('SELECT * FROM customers WHERE id = ?');
        $cs->execute([$cid]);
        $cust = $cs->fetch();
        $token = bin2hex(random_bytes(24));
        $db->prepare("UPDATE order_confirmations SET revoked_at = datetime('now') WHERE order_id = ? AND signed_at IS NULL AND revoked_at IS NULL")->execute([$oid]);
        $db->prepare("INSERT INTO order_confirmations (order_id, token_hash, token, lang, snapshot, created_by, expires_at) VALUES (?,?,?,?,?,?, datetime('now', '+30 days'))")
            ->execute([$oid, hash('sha256', $token), $token, wf_doc_lang_for($cust), json_encode(wf_confirm_snapshot($db, $ord, $cust, wf_doc_lang_for($cust), 30), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), (string)$user['name']]);
        $db->prepare('INSERT INTO status_log (order_id, user_name, what) VALUES (?,?,?)')->execute([$oid, (string)$user['name'], 'confirm_sent']);
        $db->commit();
    } catch (Throwable $e) {
        $db->rollBack();
        throw $e;
    }
    wf_touch();
    $url = wf_public_base($db) . 'bestaetigung.php?t=' . $token;
    if ($chatId) {
        wf_chat_offer_ready($db, $chatId, $url);
        if ($email === '') {
            return ['order_id' => $oid, 'nr' => $ord['nr'], 'chat' => true];
        }
    }
    $GLOBALS['wf_mail_err'] = '';
    if (!wf_mail_settings()['offer']) {
        throw new RuntimeException('Auftrag ' . $ord['nr'] . ' ist angelegt, aber die Angebots-Mail ist im Auftragsprogramm (Einstellungen) ausgeschaltet – Link dort von Hand senden');
    }
    // Kalle unterschreibt offen als KI-Assistent (mit Bild, sobald assets/kalle-ki.jpg da ist)
    $kalle = ['make' => function (string $lang): array {
        $txt = [
            'de' => "Kalle – KI-Assistent der Wunsch-Fabrik (Angebote)\nBei Fragen sind Jeannine und Robert gern persönlich für dich da.",
            'en' => "Kalle – AI assistant at Wunsch-Fabrik (quotes)\nIf you have any questions, Jeannine and Robert are happy to help you personally.",
        ][$lang] ?? "Kalle – KI-assistent hos Wunsch-Fabrik (tilbud)\nHar du spørgsmål, står Jeannine og Robert gerne personligt til rådighed.";
        return ['text' => $txt, 'html' => wf_ki_sig_html($txt, 'kalle-ki.jpg', 'Kalle')];
    }];
    if (!wf_cm_offer($db, $oid, wf_public_base($db) . 'bestaetigung.php?t=' . $token, $kalle)) {
        throw new RuntimeException('Auftrag ' . $ord['nr'] . ' ist angelegt, aber die Mail ging nicht raus: ' . ((string)($GLOBALS['wf_mail_err'] ?? '') ?: 'Server hat abgelehnt'));
    }
    return ['order_id' => $oid, 'nr' => $ord['nr']];
}

/** Senden mit sichtbarem Fehler: bei Problemen bleibt der Vorschlag mit Fehlertext in der Liste. */
function wf_ki_try_send(PDO $db, int $id, array $user): array
{
    $it = wf_ki_item($db, $id);
    if (!$it || !in_array($it['status'], ['pending', 'error'], true)) {
        return ['ok' => false, 'error' => 'Vorschlag nicht mehr offen'];
    }
    try {
        $extra = [];
        if ($it['area'] === 'mail') {
            wf_ki_send_mail($db, $it, $user);
            wf_ki_log($db, 'mail', 'Mail an ' . $it['data']['to'] . ' gesendet' . (str_starts_with((string)$user['name'], 'KI') ? ' (automatisch)' : ' ✅'));
        } elseif ($it['area'] === 'offers') {
            $extra = wf_ki_send_offer($db, $it, $user);
            $db->prepare('UPDATE ki_items SET order_id = ? WHERE id = ?')->execute([$extra['order_id'], $id]);
            wf_ki_log($db, 'offers', 'Angebot ' . $extra['nr'] . ' an ' . $it['data']['email'] . ' gesendet' . (str_starts_with((string)$user['name'], 'KI') ? ' (automatisch)' : ' ✅'));
        } elseif ($it['area'] === 'newsletter') {
            $auto = str_starts_with((string)$user['name'], 'KI');
            $extra = wf_ki_newsletter_to_site($it, $user, $auto);
            wf_ki_log($db, 'newsletter', 'Newsletter „' . $it['title'] . '“ ' . ($auto
                ? 'automatisch geplant: geht am ' . date('d.m. \u\m H:i', strtotime($extra['send_at'])) . ' an alle Abonnenten (bis dahin unter „Newsletter“ änder- oder stoppbar)'
                : 'als Entwurf in den Newsletter-Bereich übernommen ✅'));
        } else {
            return wf_ki_decide($db, $id, 'saved', $user);
        }
        $db->prepare("UPDATE ki_items SET status = 'done', error = '', decided_at = datetime('now'), decided_by = ? WHERE id = ?")->execute([(string)$user['name'], $id]);
        return ['ok' => true] + $extra;
    } catch (Throwable $e) {
        $msg = $e instanceof RuntimeException ? $e->getMessage() : 'Programmfehler: ' . $e->getMessage();
        if ($e instanceof PDOException && str_contains($msg, 'General error: 5')) {
            $msg = 'Datenbank war gerade belegt (KI arbeitete parallel) – bitte gleich noch einmal versuchen';
        }
        // Auftrag wurde schon angelegt (nur die Mail fehlte): merken, damit beim nächsten Versuch kein zweiter entsteht
        if (preg_match('/^Auftrag (\S+) ist angelegt/', $msg, $mm)) {
            $q = $db->prepare('SELECT id FROM orders WHERE nr = ?');
            $q->execute([$mm[1]]);
            $db->prepare('UPDATE ki_items SET order_id = ? WHERE id = ?')->execute([(int)$q->fetchColumn() ?: null, $id]);
        }
        $db->prepare("UPDATE ki_items SET status = 'error', error = ? WHERE id = ?")->execute([mb_substr($msg, 0, 500), $id]);
        wf_ki_log($db, $it['area'], '⚠ ' . $msg);
        return ['ok' => false, 'error' => $msg];
    }
}

/** Angebot komplett neu berechnen lassen (aus allen Anfragen des Vorgangs, ohne die alten Positionen). */
function wf_ki_recalc(PDO $db, int $id): array
{
    $it = wf_ki_item($db, $id);
    if (!$it || $it['area'] !== 'offers' || $it['kind'] !== 'offer' || !in_array($it['status'], ['pending', 'error', 'saved'], true)) {
        return ['ok' => false, 'error' => 'Angebot nicht mehr offen'];
    }
    $d = $it['data'];
    $s = wf_ki_settings($db);
    $s['areas']['offers']['auto'] = false;
    try {
        $r = wf_ki_offer_make($db, $s, ['source' => (string)($d['source'] ?? 'mail'), 'mail_id' => null, 'order_id' => null, 'email' => (string)($d['email'] ?? ''),
            'name' => (string)($d['name'] ?? ''), 'lang' => (string)($d['lang'] ?? 'da'), 'request' => '(siehe Vorgang)', 'prev' => $it, 'same_case' => true, 'fresh' => true]);
    } catch (RuntimeException $e) {
        return ['ok' => false, 'error' => wf_ki_err_text($e->getMessage())];
    }
    return $r ? ['ok' => true, 'id' => $r] : ['ok' => false, 'error' => 'Neu berechnen hat nicht geklappt'];
}

/** Antwort-Entwurf verwerfen und die Mail neu lesen lassen (mit Vorgang, bisherigen Mails und aktuellen Regeln). */
function wf_ki_redo(PDO $db, int $id): array
{
    $it = wf_ki_item($db, $id);
    if (!$it || $it['area'] !== 'mail' || $it['kind'] !== 'reply' || !in_array($it['status'], ['pending', 'error'], true) || !$it['mail_id']) {
        return ['ok' => false, 'error' => 'Entwurf nicht mehr offen'];
    }
    $s = wf_ki_settings($db);
    $db->prepare('DELETE FROM ki_items WHERE id = ?')->execute([$id]);
    try {
        $s['areas']['mail']['on'] = true;
        $s['areas']['mail']['auto'] = false;   // neu geschrieben wird nur als Entwurf
        wf_ki_mail_run($db, $s, 1, microtime(true) + 60, (int)$it['mail_id']);
    } catch (RuntimeException $e) {
        wf_ki_add($db, 'mail', 'reply', $it['title'], $it['summary'], $it['data'], '', (int)$it['mail_id'], $it['order_id'] ? (int)$it['order_id'] : null);
        return ['ok' => false, 'error' => wf_ki_err_text($e->getMessage())];
    }
    $n = $db->prepare("SELECT id FROM ki_items WHERE area = 'mail' AND mail_id = ? ORDER BY id DESC LIMIT 1");
    $n->execute([(int)$it['mail_id']]);
    $new = (int)$n->fetchColumn();
    return $new ? ['ok' => true, 'id' => $new] : ['ok' => false, 'error' => 'Neu schreiben hat nicht geklappt'];
}

function wf_ki_decide(PDO $db, int $id, string $status, array $user): array
{
    if (!in_array($status, ['saved', 'discarded'], true)) {
        return ['ok' => false, 'error' => 'bad_status'];
    }
    $db->prepare("UPDATE ki_items SET status = ?, decided_at = datetime('now'), decided_by = ? WHERE id = ? AND status IN ('pending','error','saved')")->execute([$status, (string)$user['name'], $id]);
    return ['ok' => true];
}

/** Entwurf ändern (Text, Betreff, Positionen/Preise). */
function wf_ki_edit(PDO $db, int $id, array $in): array
{
    $it = wf_ki_item($db, $id);
    if (!$it || !in_array($it['status'], ['pending', 'error', 'saved'], true)) {
        throw new RuntimeException('Vorschlag nicht mehr offen');
    }
    $d = $it['data'];
    $flag = $it['flag'];
    if ($it['area'] === 'mail') {
        foreach (['subject' => 300, 'text' => 20000, 'to' => 200] as $k => $len) {
            if (isset($in[$k])) {
                $d[$k] = mb_substr(trim((string)$in[$k]), 0, $len);
            }
        }
    } elseif ($it['area'] === 'offers') {
        if (isset($in['title'])) {
            $d['title'] = mb_substr(trim((string)$in['title']), 0, 200);
        }
        if (isset($in['email'])) {
            $d['email'] = mb_substr(trim((string)$in['email']), 0, 200);
        }
        if (isset($in['note_customer'])) {
            $d['note_customer'] = mb_substr(trim((string)$in['note_customer']), 0, 2000);
        }
        if (isset($in['lines']) && is_array($in['lines'])) {
            $lines = [];
            foreach (array_slice($in['lines'], 0, 30) as $i => $l) {
                $old = $d['lines'][$i] ?? [];
                $name = mb_substr(trim((string)($l['name'] ?? '')), 0, 200);
                if ($name === '') {
                    continue;
                }
                $price = round(max(0, (float)str_replace(',', '.', (string)($l['price'] ?? 0))), 2);
                $lines[] = array_merge($old, ['name' => $name, 'qty' => max(1, min(100000, (int)($l['qty'] ?? 1))), 'price' => $price,
                    'extra' => mb_substr(trim((string)($l['extra'] ?? ($old['extra'] ?? ''))), 0, 500),
                    // von Hand geprüft/geändert = gilt als bestätigt
                    'price_src' => $price > 0 ? (($old['price'] ?? null) == $price && ($old['price_src'] ?? '') === 'own' ? 'own' : 'checked') : 'missing']);
            }
            $d['lines'] = $lines;
            $d['total'] = round(array_sum(array_map(fn($l) => $l['qty'] * $l['price'], $lines)), 2);
            $flag = array_filter($lines, fn($l) => in_array($l['price_src'], ['market', 'estimate', 'missing'], true)) ? 'price_check' : '';
        }
    } else {
        foreach (['title' => 300, 'text' => 8000] as $k => $len) {
            if (isset($in[$k])) {
                $d[$k] = mb_substr(trim((string)$in[$k]), 0, $len);
            }
        }
    }
    $db->prepare("UPDATE ki_items SET data = ?, flag = ?, status = CASE WHEN status = 'error' THEN 'pending' ELSE status END, error = '' WHERE id = ?")
        ->execute([json_encode($d, JSON_UNESCAPED_UNICODE), $flag, $id]);
    return wf_ki_item($db, $id);
}

// ---------- Social-Media- und Ideen-Mitarbeiter (je einmal am Tag) ----------
function wf_ki_recent_titles(PDO $db, string $area, int $n = 30): string
{
    $q = $db->prepare("SELECT title FROM ki_items WHERE area = ? AND kind != 'skip' ORDER BY id DESC LIMIT " . (int)$n);
    $q->execute([$area]);
    return implode("\n", array_map(fn($t) => '- ' . $t, $q->fetchAll(PDO::FETCH_COLUMN))) ?: '(noch keine)';
}

function wf_ki_social_run(PDO $db): bool
{
    $schema = ['type' => 'object', 'additionalProperties' => false, 'required' => ['posts'], 'properties' => ['posts' => ['type' => 'array', 'items' => [
        'type' => 'object', 'additionalProperties' => false,
        'required' => ['title_de', 'format', 'platforms', 'caption_da', 'caption_de', 'hashtags', 'shots', 'best_time', 'why_de'],
        'properties' => [
            'title_de' => ['type' => 'string', 'description' => 'Kurzer Titel der Post-Idee auf Deutsch'],
            'format' => ['type' => 'string', 'enum' => ['video', 'carousel', 'photo']],
            'platforms' => ['type' => 'array', 'items' => ['type' => 'string', 'enum' => ['instagram', 'tiktok']]],
            'caption_da' => ['type' => 'string', 'description' => 'Fertiger Post-Text auf Dänisch (Kunden sind in Dänemark), mit Aufruf zum Handeln'],
            'caption_de' => ['type' => 'string', 'description' => 'Derselbe Text auf Deutsch, damit der Inhaber ihn versteht'],
            'hashtags' => ['type' => 'string', 'description' => '6-10 passende Hashtags, dänisch und international'],
            'shots' => ['type' => 'string', 'description' => 'Was filmen/fotografieren, Szene für Szene (auf Deutsch), bei Video 15-30 Sekunden'],
            'best_time' => ['type' => 'string', 'description' => 'Vorschlag Wochentag und Uhrzeit'],
            'why_de' => ['type' => 'string', 'description' => 'Warum das gerade gut ankommt (Saison, Trend, Anlass)'],
        ]]]]];
    $prods = array_slice(wf_ki_products($db), 0, 120);
    $r = wf_ki_ai($db, 'Du bist der Social-Media-Mitarbeiter im KI-Büro. ' . wf_ki_context($db) . "\nDu bereitest Posts für Instagram und TikTok vor. Gepostet wird von Hand – also konkrete, mit dem Handy in der Werkstatt umsetzbare Ideen (Maschine bei der Arbeit, vorher/nachher, Kundenwunsch, Geschenkidee). Beachte Jahreszeit und Anlässe in Dänemark.",
        "Unsere Produkte (Auszug):\n" . implode(', ', array_column($prods, 'name')) . "\n\nSchon vorgeschlagen (nicht wiederholen):\n" . wf_ki_recent_titles($db, 'social') . "\n\nSchlage " . wf_ki_settings($db)['areas']['social']['count'] . " neue Posts vor.", $schema, 5000);
    foreach (array_slice($r['posts'], 0, 5) as $p) {
        wf_ki_add($db, 'social', 'post', (string)$p['title_de'], (string)$p['why_de'], $p);
    }
    wf_ki_log($db, 'social', count($r['posts']) . ' Post-Ideen für Instagram/TikTok vorbereitet');
    return true;
}

function wf_ki_ideas_run(PDO $db): bool
{
    $schema = ['type' => 'object', 'additionalProperties' => false, 'required' => ['ideas'], 'properties' => ['ideas' => ['type' => 'array', 'items' => [
        'type' => 'object', 'additionalProperties' => false,
        'required' => ['title_de', 'description_de', 'process', 'material_cost_dkk', 'price_low_dkk', 'price_high_dkk', 'target', 'why_de'],
        'properties' => [
            'title_de' => ['type' => 'string'],
            'description_de' => ['type' => 'string', 'description' => 'Was genau, wie personalisiert'],
            'process' => ['type' => 'string', 'description' => 'Mit welcher Maschine/welchem Verfahren'],
            'material_cost_dkk' => ['type' => 'number', 'description' => 'geschätzte Materialkosten pro Stück'],
            'price_low_dkk' => ['type' => 'number', 'description' => 'üblicher Verkaufspreis in DK von'],
            'price_high_dkk' => ['type' => 'number', 'description' => 'bis'],
            'target' => ['type' => 'string', 'description' => 'Zielgruppe/Anlass'],
            'why_de' => ['type' => 'string', 'description' => 'Warum es sich gerade lohnt'],
        ]]]]];
    $prods = array_slice(wf_ki_products($db), 0, 150);
    $r = wf_ki_ai($db, 'Du bist der Ideen-Mitarbeiter im KI-Büro. ' . wf_ki_context($db) . "\nDu schlägst neue Produkte vor, die wir mit unseren vorhandenen Maschinen selbst herstellen können, mit realistischer Kalkulation. Keine Produkte, die wir schon haben. Preise und Kosten ehrlich schätzen.",
        "Haben wir schon:\n" . implode(', ', array_column($prods, 'name')) . "\n\nSchon vorgeschlagen (nicht wiederholen):\n" . wf_ki_recent_titles($db, 'ideas') . "\n\nSchlage " . wf_ki_settings($db)['areas']['ideas']['count'] . " neue Produktideen vor (Saison, Anlässe, was gerade gefragt ist).", $schema, 5000);
    foreach (array_slice($r['ideas'], 0, 8) as $p) {
        wf_ki_add($db, 'ideas', 'idea', (string)$p['title_de'], (string)$p['why_de'], $p);
    }
    wf_ki_log($db, 'ideas', count($r['ideas']) . ' neue Produktideen gefunden');
    return true;
}

/** Newsletter-Mitarbeiter: einmal pro Woche ein fertiger Entwurf (Deutsch, Dänisch, Englisch) im Format des Newsletter-Bereichs der Webseite. */
function wf_ki_newsletter_run(PDO $db): bool
{
    $lang = ['type' => 'object', 'additionalProperties' => false, 'required' => ['subject', 'body'], 'properties' => [
        'subject' => ['type' => 'string', 'description' => 'Betreff, max. 60 Zeichen, neugierig machend, ohne Clickbait'],
        'body' => ['type' => 'string', 'description' => 'Text im Newsletter-Format (siehe Anleitung)'],
    ]];
    $schema = ['type' => 'object', 'additionalProperties' => false, 'required' => ['title_de', 'idea_de', 'de', 'da', 'en'], 'properties' => [
        'title_de' => ['type' => 'string', 'description' => 'kurzer interner Titel'],
        'idea_de' => ['type' => 'string', 'description' => 'in einem Satz: Thema und warum gerade jetzt'],
        'de' => $lang, 'da' => $lang, 'en' => $lang,
    ]];
    $prods = array_slice(wf_ki_products($db), 0, 120);
    $ideas = $db->query("SELECT title FROM ki_items WHERE area = 'ideas' AND status = 'saved' ORDER BY id DESC LIMIT 5")->fetchAll(PDO::FETCH_COLUMN);
    $base = rtrim((string)(wf_company()['web'] ?? '') ?: 'https://www.wunsch-fabrik.dk', '/');
    if (!preg_match('#^https?://#', $base)) {
        $base = 'https://' . $base;
    }
    $r = wf_ki_ai($db, 'Du bist der Newsletter-Mitarbeiter im KI-Büro. ' . wf_ki_context($db) . "\n"
        . "Du schreibst den Newsletter an Kunden, die ihn abonniert haben: herzlich, persönlich, kurz (150–250 Wörter), mit einem klaren Thema "
        . "(Saison, Anlass in Dänemark, Geschenkidee, neues Produkt, Blick in die Werkstatt). Nichts erfinden: keine Rabatte, Preise, Fristen oder Gewinnspiele, "
        . "die nicht angegeben sind. Dänisch ist die Hauptsprache der Kunden; alle drei Fassungen inhaltlich gleich, jeweils natürlich formuliert (nicht wörtlich übersetzt).\n"
        . "Format des Textes (Absätze mit Leerzeile trennen):\n"
        . "- Anrede mit Platzhalter {name}, z. B. \"Hej {name},\" bzw. \"Hallo {name},\" bzw. \"Hi {name},\"\n"
        . "- Zwischenüberschrift: Zeile mit ## am Anfang\n- Fett: **Text**\n- Liste: Zeilen mit - am Anfang\n"
        . "- Genau ein Knopf: eigene Zeile [[Knopftext|$base/shop.html]] (oder eine andere Seite von $base)\n"
        . "- Abschluss mit Gruß von Robert / Wunsch-Fabrik. Keine Abmelde-Zeile (kommt automatisch).",
        "Unsere Produkte (Auszug):\n" . implode(', ', array_column($prods, 'name'))
        . ($ideas ? "\n\nVon Robert gemerkte Produktideen:\n" . implode(', ', $ideas) : '')
        . "\n\nFrühere Newsletter-Themen (nicht wiederholen):\n" . wf_ki_recent_titles($db, 'newsletter')
        . "\n\nSchreibe den Newsletter für die kommende Woche.", $schema, 6000);
    $id = wf_ki_add($db, 'newsletter', 'newsletter', (string)$r['title_de'], (string)$r['idea_de'], $r);
    wf_ki_log($db, 'newsletter', 'Newsletter-Entwurf „' . $r['title_de'] . '“ geschrieben');
    if (wf_ki_settings($db)['areas']['newsletter']['auto']) {
        wf_ki_try_send($db, $id, ['id' => 0, 'name' => 'KI (automatisch)']);
    }
    return true;
}

/** Entwurf in den Newsletter-Bereich der Webseite übernehmen (Status Entwurf – verschickt wird dort von Hand). */
function wf_ki_newsletter_to_site(array $it, array $user, bool $schedule = false): array
{
    require_once __DIR__ . '/events.php';
    $site = wf_events_site_db();
    if (!$site) {
        throw new RuntimeException('Die Datenbank der Webseite ist nicht erreichbar – Newsletter konnte nicht übernommen werden.');
    }
    $d = $it['data'];
    $now = date('Y-m-d H:i:s');
    // Automatik: 48 Stunden Vorlauf (wie bei vorbereiteten Newslettern), damit Zeit zum Prüfen oder Stoppen bleibt
    $sendAt = $schedule ? date('Y-m-d H:i:s', time() + 48 * 3600) : null;
    try {
        $site->prepare("INSERT INTO newsletters (title, subject_de, subject_da, subject_en, body_de, body_da, body_en, status, send_at, created_by, created_at, updated_at)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?)")->execute([mb_substr((string)$it['title'], 0, 190),
            mb_substr((string)($d['de']['subject'] ?? ''), 0, 255), mb_substr((string)($d['da']['subject'] ?? ''), 0, 255), mb_substr((string)($d['en']['subject'] ?? ''), 0, 255),
            (string)($d['de']['body'] ?? ''), (string)($d['da']['body'] ?? ''), (string)($d['en']['body'] ?? ''), $schedule ? 'scheduled' : 'draft', $sendAt, 'KI-Büro', $now, $now]);
    } catch (Throwable $e) {
        throw new RuntimeException('Newsletter konnte nicht übernommen werden: ' . (str_contains($e->getMessage(), "doesn't exist") ? 'Den Newsletter-Bereich der Webseite einmal öffnen, dann erneut versuchen.' : $e->getMessage()));
    }
    return ['nl_id' => (int)$site->lastInsertId(), 'send_at' => $sendAt];
}

/**
 * Ein Arbeitsdurchgang aller eingeschalteten Mitarbeiter. Läuft über cron.php, beim Öffnen des KI-Büros und per Knopf.
 * $force = Social/Ideen auch dann, wenn heute schon gelaufen.
 */
/** Postfach fällig? (Abruf-Abstand aus den Einstellungen des Postfach-Mitarbeiters) */
function wf_ki_mail_due(PDO $db, array $s): bool
{
    $iv = max(10, (int)$s['areas']['mail']['interval']) * 60;
    return (int)wf_ki_meta($db, 'ki_mail_last', '0') <= time() - $iv + 30;
}

/** Ideen/Posts/Newsletter fällig? „alle N Tage“; ki_day_* hält das Datum des letzten Laufs. */
function wf_ki_area_due(PDO $db, array $s, string $a): bool
{
    $last = (string)wf_ki_meta($db, 'ki_day_' . $a, '');
    if (preg_match('/^(\d{4})-W(\d{2})$/', $last, $m)) {   // alter Wochen-Stempel des Newsletters
        $last = (new DateTime())->setISODate((int)$m[1], (int)$m[2])->format('Y-m-d');
    }
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $last)) {
        return true;
    }
    $days = (int)floor((strtotime(date('Y-m-d')) - strtotime($last)) / 86400);
    return $days >= max(1, (int)($s['areas'][$a]['every'] ?? 1));
}

/** Gibt es gerade etwas zu tun? (für den Anstoß durch Seitenbesuche) */
function wf_ki_due(PDO $db): bool
{
    wf_ki_tables($db);
    $s = wf_ki_settings($db);
    if (!$s['master'] || wf_ai_key() === '' || (int)wf_ki_meta($db, 'ki_lock', '0') > time() - 150) {
        return false;
    }
    if (($s['areas']['mail']['on'] || $s['areas']['offers']['on']) && wf_ki_mail_due($db, $s)) {
        return true;
    }
    foreach (['social', 'ideas', 'newsletter'] as $a) {
        if ($s['areas'][$a]['on'] && wf_ki_area_due($db, $s, $a)) {
            return true;
        }
    }
    return wf_chat_pending($db) > 0;
}

function wf_ki_tick(PDO $db, int $maxSeconds = 25, bool $force = false): array
{
    wf_ki_tables($db);
    $s = wf_ki_settings($db);
    if (!$s['master']) {
        return ['ok' => true, 'off' => true];
    }
    $lock = (int)wf_ki_meta($db, 'ki_lock', '0');
    if ($lock > time() - 150) {
        return ['ok' => true, 'busy' => true];
    }
    wf_ki_meta_set($db, 'ki_lock', (string)time());
    $until = microtime(true) + $maxSeconds;
    $res = ['ok' => true, 'mails' => 0, 'shop' => 0, 'social' => false, 'ideas' => false, 'newsletter' => false];
    try {
        if (wf_ai_key() === '') {
            throw new RuntimeException('ai_no_key');
        }
        if ($s['areas']['offers']['on']) {
            wf_ki_offer_merge_dupes($db, $s);
            // einmalig: offene Angebote mit den korrigierten Regeln komplett neu berechnen (doppelte Stick-/Druckpositionen)
            if (wf_ki_meta($db, 'ki_offer_recalc2') === null) {
                wf_ki_meta_set($db, 'ki_offer_recalc2', date('Y-m-d H:i:s'));
                foreach ($db->query("SELECT id FROM ki_items WHERE area = 'offers' AND kind = 'offer' AND status IN ('pending','error','saved') AND created_at >= datetime('now', '-7 days') ORDER BY id DESC LIMIT 5")->fetchAll(PDO::FETCH_COLUMN) as $rid) {
                    $rr = wf_ki_recalc($db, (int)$rid);
                    wf_ki_log($db, 'offers', $rr['ok'] ? 'Angebot mit korrigierten Regeln neu berechnet' : '⚠ Neu berechnen: ' . $rr['error']);
                }
            }
        }
        if ($s['areas']['mail']['on'] || $s['areas']['offers']['on']) {
            // Postfach abgleichen, falls länger nicht geschehen (cron.php macht das sonst stündlich)
            $mailDue = $force || wf_ki_mail_due($db, $s);
            if ($mailDue) {
                wf_ki_meta_set($db, 'ki_mail_last', (string)time());
            }
            if ($mailDue && wf_imap_cfg() && (int)wf_ki_meta($db, 'ki_sync', '0') < time() - 240) {
                wf_ki_meta_set($db, 'ki_sync', (string)time());
                try {
                    wf_mail_sync($db, 10);
                } catch (Throwable $e) {
                    wf_ki_log($db, 'mail', '⚠ Postfach-Abgleich: ' . $e->getMessage());
                }
            }
            $res['mails'] = $mailDue ? wf_ki_mail_run($db, $s, $s['areas']['mail']['per_run'], $until) : 0;
        }
        if ($s['areas']['offers']['on'] && microtime(true) < $until && ($mailDue ?? true)) {
            $res['shop'] = wf_ki_shop_inquiries($db, $s, $s['areas']['offers']['per_run'], $until);
        }
        if (microtime(true) < $until) {
            $res['chat'] = wf_chat_handoffs($db, $s, $until);   // Chat-Anfragen von Lina an Kalle
        }
        foreach (['social' => 'wf_ki_social_run', 'ideas' => 'wf_ki_ideas_run', 'newsletter' => 'wf_ki_newsletter_run'] as $a => $fn) {
            if ($s['areas'][$a]['on'] && microtime(true) < $until && ($force || wf_ki_area_due($db, $s, $a))) {
                wf_ki_meta_set($db, 'ki_day_' . $a, date('Y-m-d'));
                try {
                    $res[$a] = $fn($db);
                } catch (RuntimeException $e) {
                    wf_ki_log($db, $a, '⚠ ' . wf_ki_err_text($e->getMessage()));
                    if (in_array(explode(':', $e->getMessage())[0], ['ai_busy', 'ai_unreachable'], true)) {
                        $db->prepare('DELETE FROM meta WHERE key = ?')->execute(['ki_day_' . $a]);   // später nochmal
                    }
                    if (in_array(explode(':', $e->getMessage())[0], ['ai_no_key', 'ai_bad_key', 'ki_limit'], true)) {
                        throw $e;
                    }
                }
            }
        }
        $db->exec("DELETE FROM meta WHERE key = 'ki_error'");
    } catch (RuntimeException $e) {
        $msg = wf_ki_err_text($e->getMessage());
        wf_ki_meta_set($db, 'ki_error', date('Y-m-d H:i') . ' · ' . $msg);
        $res = ['ok' => false, 'error' => $msg] + $res;
    } finally {
        wf_ki_meta_set($db, 'ki_lock', '0');
        wf_ki_meta_set($db, 'ki_last', date('Y-m-d H:i:s'));
    }
    return $res;
}

/** Alles, was die Seite KI-Büro braucht. */
function wf_ki_state(PDO $db): array
{
    wf_ki_tables($db);
    $s = wf_ki_settings($db);
    // Mails, bei denen nur das Ablegen der Kopie an einer Datenbank-Sperre scheiterte, sind schon verschickt worden
    // (geschrieben wird erst nach dem Versand) – als gesendet abhaken, damit niemand doppelt sendet
    foreach ($db->query("SELECT id, data FROM ki_items WHERE area = 'mail' AND status = 'error' AND error LIKE '%General error: 5%'")->fetchAll() as $r) {
        $db->prepare("UPDATE ki_items SET status = 'done', error = '', decided_at = datetime('now'), decided_by = 'KI (gesendet)' WHERE id = ?")->execute([(int)$r['id']]);
        wf_ki_log($db, 'mail', 'Mail an ' . ((json_decode((string)$r['data'], true) ?: [])['to'] ?? '?') . ' war schon gesendet – Fehlermeldung entfernt');
    }
    $items = [];
    foreach ($db->query("SELECT * FROM ki_items WHERE status IN ('pending','error') ORDER BY CASE status WHEN 'error' THEN 0 ELSE 1 END, id DESC LIMIT 100")->fetchAll() as $r) {
        $r['data'] = json_decode((string)$r['data'], true) ?: new stdClass();
        $items[] = $r;
    }
    $saved = [];
    foreach ($db->query("SELECT * FROM ki_items WHERE status = 'saved' ORDER BY id DESC LIMIT 60")->fetchAll() as $r) {
        $r['data'] = json_decode((string)$r['data'], true) ?: new stdClass();
        $saved[] = $r;
    }
    $stats = [];
    foreach (WF_KI_AREAS as $a) {
        $q = $db->prepare("SELECT
            SUM(status IN ('pending','error')) AS waiting,
            SUM(date(created_at) = date('now') AND kind != 'skip') AS today,
            SUM(created_at >= datetime('now', '-7 days') AND kind != 'skip') AS week,
            SUM(status = 'done' AND date(decided_at) = date('now')) AS sent_today,
            SUM(status = 'saved') AS saved,
            SUM(flag = 'price_check' AND status IN ('pending','error')) AS price_check
            FROM ki_items WHERE area = ?");
        $q->execute([$a]);
        $st = array_map('intval', $q->fetch() ?: []);
        $l = $db->prepare('SELECT at, text FROM ki_log WHERE area = ? ORDER BY id DESC LIMIT 1');
        $l->execute([$a]);
        $st['last'] = $l->fetch() ?: null;
        $stats[$a] = $st;
    }
    $mailIn = (int)$db->query("SELECT COUNT(*) FROM mail_msgs WHERE folder = 'in' AND archived = 0 AND seen = 0")->fetchColumn();
    return ['ok' => true, 'settings' => $s, 'models' => array_map(fn($m) => $m[0], WF_KI_MODELS), 'items' => $items, 'saved' => $saved, 'stats' => $stats,
        'log' => $db->query('SELECT at, area, text FROM ki_log ORDER BY id DESC LIMIT 25')->fetchAll(),
        'chats' => wf_chat_list($db),
        'tts' => wf_tts_info($db),
        'usage' => wf_ki_usage($db), 'has_key' => wf_ai_key() !== '', 'has_mailbox' => wf_imap_cfg() !== null, 'mail_unread' => $mailIn,
        'last_run' => wf_ki_meta($db, 'ki_last'), 'error' => wf_ki_meta($db, 'ki_error'),
        'running' => (int)wf_ki_meta($db, 'ki_lock', '0') > time() - 150, 'now' => date('Y-m-d H:i:s')];
}
