<?php
declare(strict_types=1);
require __DIR__ . '/inc/bootstrap.php';
require __DIR__ . '/inc/display.php';
require_once __DIR__ . '/inc/invoice.php';
require __DIR__ . '/inc/confirm.php';
require_once __DIR__ . '/inc/expense.php';
require_once __DIR__ . '/inc/tax.php';
require_once __DIR__ . '/inc/note.php';
require_once __DIR__ . '/inc/archive.php';
require_once __DIR__ . '/inc/pricing.php';
require_once __DIR__ . '/inc/custmail.php';
require_once __DIR__ . '/inc/catalog.php';
require_once __DIR__ . '/inc/package.php';
require_once __DIR__ . '/inc/sku.php';
require_once __DIR__ . '/inc/gtin.php';
require_once __DIR__ . '/inc/events.php';
require_once __DIR__ . '/inc/mailbox.php';
require_once __DIR__ . '/inc/shop.php';

const WF_STATUSES = ['inquiry', 'approval', 'material', 'production', 'done', 'delivered'];
const WF_PAY = ['open', 'deposit', 'paid'];

// ---------- Handy-App: Zugriff von der App-Oberfläche (eigene Herkunft), Kopplung ohne Anmeldung ----------
const WF_APP_ORIGIN = 'https://app.wunsch-fabrik.local';
if (($_SERVER['HTTP_ORIGIN'] ?? '') === WF_APP_ORIGIN) {
    header('Access-Control-Allow-Origin: ' . WF_APP_ORIGIN);
    header('Access-Control-Allow-Headers: X-App-Token, Content-Type');
    header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
    header('Access-Control-Max-Age: 86400');
    header('Access-Control-Allow-Private-Network: true');   // für Tests im lokalen Netz
    header('Vary: Origin');
    if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
        http_response_code(204);
        exit;
    }
}
if (($_GET['a'] ?? '') === 'app_pair') {
    wf_app_pair();
}
// Aktionen, die die Handy-App darf (Werkstatt: Aufträge, Kunden, Produkte, Fotos, Beleg-Foto)
const WF_APP_ACTIONS = ['me', 'version', 'orders', 'order', 'order_save', 'order_status', 'order_ship', 'products', 'categories', 'customers', 'customer', 'customer_save',
    'file_upload', 'calendar', 'plan_options', 'plan_slots', 'plan_preview', 'due_days', 'expense_upload', 'note_parse', 'app_whoami', 'app_latest', 'app_events', 'app_inquiry', 'app_mail'];

$user = wf_require_user();
$a = (string)($_GET['a'] ?? '');
if (!empty($user['app']) && !in_array($a, WF_APP_ACTIONS, true)) {
    wf_fail('app_forbidden', 403);
}
$isPost = $_SERVER['REQUEST_METHOD'] === 'POST';
$in = [];
if ($isPost) {
    wf_check_csrf();
    if (stripos($_SERVER['CONTENT_TYPE'] ?? '', 'application/json') === 0) {
        $in = json_decode((string)file_get_contents('php://input'), true);
        if (!is_array($in)) {
            wf_fail('bad_json');
        }
    }
}
$db = wf_db();
wf_mail_filter_ready($db);
// Einmalig: Name der Webseite ist immer Wunsch-Fabrik(.dk) – auch in gespeicherten Firmendaten/Bedingungen
if (!$db->query("SELECT 1 FROM meta WHERE key = 'brand_wunsch'")->fetchColumn()) {
    $db->exec("UPDATE meta SET value = REPLACE(REPLACE(REPLACE(value, 'Ønske-Fabrik.dk', 'Wunsch-Fabrik.dk'), 'Ønske-Fabrik', 'Wunsch-Fabrik'), 'ØNSKE-FABRIK', 'WUNSCH-FABRIK') WHERE key = 'company'");
    $db->exec("INSERT OR IGNORE INTO meta (key, value) VALUES ('brand_wunsch', datetime('now'))");
}
wf_public_base($db, true);   // Adresse für Links in Kundenmails merken (nur angemeldete Aufrufe)
// Archiv bei Dritten: nach der Antwort offene Einträge senden (höchstens alle 2 Minuten)
register_shutdown_function(function () use ($db): void {
    try {
        $last = (int)($db->query("SELECT value FROM meta WHERE key = 'archive_tick'")->fetchColumn() ?: 0);
        if (time() - $last < 120) {
            return;
        }
        $db->prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('archive_tick', ?)")->execute([(string)time()]);
        if (function_exists('fastcgi_finish_request')) {
            fastcgi_finish_request();
        }
        if (wf_archive_cfg()['mode'] !== '') {
            wf_archive_run($db, 5);
        }
        wf_cm_run($db, 5);   // fällige Nachfrage-Mails
    } catch (Throwable $e) {
        error_log('auftraege archive: ' . $e->getMessage());
    }
});

// ---------- Hilfsfunktionen ----------
function s(array $in, string $k, int $max = 500): string
{
    $v = $in[$k] ?? '';
    if (!is_scalar($v)) {
        return '';
    }
    $v = trim((string)$v);
    return mb_substr($v, 0, $max);
}
function money(array $in, string $k): float
{
    $v = str_replace(',', '.', (string)($in[$k] ?? 0));
    if (!is_numeric($v) || (float)$v < 0 || (float)$v > 10000000) {
        wf_fail('bad_' . $k);
    }
    return round((float)$v, 2);
}
function date_or_null(array $in, string $k): ?string
{
    $v = s($in, $k, 10);
    if ($v === '') {
        return null;
    }
    $d = DateTime::createFromFormat('Y-m-d', $v);
    if (!$d || $d->format('Y-m-d') !== $v) {
        wf_fail('bad_' . $k);
    }
    return $v;
}
function need_post(): void
{
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        wf_fail('post_required', 405);
    }
}
/** Verknüpfung Website-Anfrage → Auftrag (eigene kleine Tabelle, wird bei Bedarf angelegt). */
function wf_inq_link_table(PDO $db): void
{
    static $ok = false;
    if (!$ok) {
        $db->exec('CREATE TABLE IF NOT EXISTS inquiry_orders (inquiry_id INTEGER PRIMARY KEY, order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE)');
        $ok = true;
    }
}

/**
 * Dateien einer Website-Anfrage an ihren Auftrag hängen: Vorschaubild und Logo aus „Selbst gestalten“,
 * die normale Datei aus dem Formular und – für ältere Anfragen, deren Datei nur per Mail kam – die Anhänge
 * der Benachrichtigungs-Mail sowie Mails des Kunden mit Anhang rund um die Anfrage.
 * Jede Quelle wird nur einmal übernommen (inquiry_att_done), damit gelöschte Dateien nicht wiederkommen.
 */
function wf_inq_attach_files(PDO $db, array $q, int $oid): int
{
    $db->exec('CREATE TABLE IF NOT EXISTS inquiry_att_done (k TEXT PRIMARY KEY)');
    $seen = $db->prepare('SELECT 1 FROM inquiry_att_done WHERE k = ?');
    $mark = $db->prepare('INSERT OR IGNORE INTO inquiry_att_done (k) VALUES (?)');
    $have = $db->prepare('SELECT size FROM order_files WHERE order_id = ?');
    $have->execute([$oid]);
    $sizes = array_flip(array_map('intval', $have->fetchAll(PDO::FETCH_COLUMN)));
    $up = rtrim((string)wf_cfg('data_dir'), '/') . '/uploads/';
    $ins = $db->prepare('INSERT INTO order_files (order_id, original_name, stored_name, mime, size) VALUES (?,?,?,?,?)');
    $added = 0;
    $add = function (string $key, string $src, string $name, string $mime) use (&$sizes, &$added, $seen, $mark, $up, $ins, $oid) {
        $seen->execute([$key]);
        if ($seen->fetchColumn() || !is_file($src)) {
            return;
        }
        $size = (int)filesize($src);
        if (!isset($sizes[$size])) {
            $stored = bin2hex(random_bytes(16)) . '.dat';
            if (!@copy($src, $up . $stored)) {
                return;
            }
            $name = preg_replace('/[^\p{L}\p{N}._ ()-]/u', '_', $name) ?: 'datei';
            $ins->execute([$oid, mb_substr($name, 0, 200), $stored, $mime, $size]);
            $sizes[$size] = 1;
            $added++;
        }
        $mark->execute([$key]);
    };
    $mimes = ['jpg' => 'image/jpeg', 'png' => 'image/png', 'gif' => 'image/gif', 'webp' => 'image/webp', 'heic' => 'image/heic', 'svg' => 'image/svg+xml',
        'pdf' => 'application/pdf', 'ai' => 'application/postscript', 'eps' => 'application/postscript', 'psd' => 'image/vnd.adobe.photoshop',
        'tif' => 'image/tiff', 'tiff' => 'image/tiff', 'zip' => 'application/zip'];
    $qid = (int)$q['id'];
    $dir = wf_inquiry_file_dir();
    $files = [
        'preview_file' => 'vorschau-anfrage-' . $qid,
        'logo_file' => pathinfo((string)($q['logo_name'] ?? '') ?: 'logo', PATHINFO_FILENAME),
        'upload_file' => pathinfo((string)($q['file_name'] ?? '') ?: 'datei', PATHINFO_FILENAME),
    ];
    foreach ($files as $col => $base) {
        $f = (string)($q[$col] ?? '');
        if ($f !== '' && preg_match('/^[0-9a-f]{24}\.([a-z]{2,4})$/', $f, $m) && isset($mimes[$m[1]])) {
            $add('s:' . $f, $dir . $f, $base . '.' . $m[1], $mimes[$m[1]]);
        }
    }
    // Anhänge aus dem Postfach (falls das Postfach in der App eingerichtet ist)
    $email = mb_strtolower(trim((string)($q['email'] ?? '')));
    $hasMail = (bool)$db->query("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'mail_atts'")->fetchColumn();
    if ($email !== '' && $hasMail) {
        $at = strtotime((string)$q['created_at']) ?: time();
        $from = gmdate('Y-m-d H:i:s', $at - 14 * 86400);
        $to = gmdate('Y-m-d H:i:s', $at + 30 * 86400);
        $like = '%' . str_replace(['%', '_'], ['\\%', '\\_'], $email) . '%';
        $st = $db->prepare("SELECT a.id, a.name, a.mime, a.size, a.stored_name FROM mail_atts a JOIN mail_msgs m ON m.id = a.msg_id
            WHERE a.inline = 0 AND m.folder = 'in' AND m.sent_at BETWEEN ? AND ?
              AND ((m.subject LIKE '%Neue Anfrage%' AND lower(m.body_text) LIKE ? ESCAPE '\\') OR lower(trim(m.from_addr)) = ?)
            ORDER BY m.sent_at, a.id");
        $st->execute([$from, $to, $like, $email]);
        foreach ($st->fetchAll() as $a) {
            // kleine Bildchen aus Mail-Signaturen auslassen
            if (str_starts_with((string)$a['mime'], 'image/') && (int)$a['size'] < 15000) {
                continue;
            }
            $add('m:' . (int)$a['id'], wf_mail_dir() . basename((string)$a['stored_name']), (string)$a['name'], (string)$a['mime'] ?: 'application/octet-stream');
        }
    }
    return $added;
}

function log_order(PDO $db, int $orderId, array $user, string $what): void
{
    $db->prepare('INSERT INTO status_log (order_id, user_name, what) VALUES (?,?,?)')->execute([$orderId, $user['name'], $what]);
}
function remove_upload(string $stored): void
{
    $dir = rtrim((string)wf_cfg('data_dir'), '/') . '/uploads/';
    @unlink($dir . $stored);
    array_map('unlink', glob($dir . 'thumbs/' . $stored . '.*') ?: []);
}

function ship_fields(array $in): array
{
    $mode = in_array($in['ship_mode'] ?? '', ['pickup', 'ship'], true) ? $in['ship_mode'] : '';
    $carrier = isset(WF_CARRIERS[$in['carrier'] ?? '']) ? $in['carrier'] : '';
    $no = preg_replace('/[^\w\-\/ .]/u', '', mb_substr(trim((string)($in['tracking_no'] ?? '')), 0, 60));
    return ['ship_mode' => $mode, 'carrier' => $mode === 'ship' ? $carrier : '', 'tracking_no' => $mode === 'ship' ? $no : ''];
}
/** Verfahren mit Minuten je Stück (bzw. einmalig) prüfen: [{process_id, per_piece}] */
function clean_procs(PDO $db, $list): array
{
    // per_order = einmalige Minuten je Position (bis 600), sonst Minuten je Stück (bis 60)
    $max = [];
    foreach ($db->query('SELECT id, per_order FROM process_types')->fetchAll() as $r) {
        $max[(int)$r['id']] = $r['per_order'] ? 600 : 60;
    }
    $out = [];
    foreach (is_array($list) ? $list : [] as $p) {
        $pid = (int)($p['process_id'] ?? 0);
        $pp = (int)($p['per_piece'] ?? 0);
        if (isset($max[$pid]) && $pp >= 1 && $pp <= $max[$pid]) {
            $out[$pid] = ['process_id' => $pid, 'per_piece' => $pp];
        }
    }
    return array_values($out);
}

function order_row(PDO $db, int $id): array
{
    $st = $db->prepare('SELECT o.*, c.name AS customer_name, c.company AS customer_company, c.email AS customer_email, c.address AS customer_address, c.phone AS customer_phone, c.country AS customer_country, c.is_business AS customer_is_business, c.vat_id AS customer_vat_id FROM orders o JOIN customers c ON c.id = o.customer_id WHERE o.id = ?');
    $st->execute([$id]);
    $o = $st->fetch();
    if (!$o) {
        wf_fail('not_found', 404);
    }
    $p = $db->prepare('SELECT process_id, minutes, per_piece FROM order_processes WHERE order_id = ?');
    $p->execute([$id]);
    $o['processes'] = $p->fetchAll();
    $o['items'] = json_decode((string)($o['items'] ?? '[]'), true) ?: [];
    $o['track_url'] = wf_track_url($db, $id);
    $o['carrier_url'] = wf_carrier_url((string)$o['carrier'], (string)$o['tracking_no']);
    unset($o['track_token']);
    $dd = $db->prepare('SELECT date, start_time, minutes, kind FROM order_days WHERE order_id = ? ORDER BY date, start_time');
    $dd->execute([$id]);
    $o['days'] = array_map(fn($r) => ['date' => $r['date'], 'start' => $r['start_time'], 'end' => wf_min_to_hhmm(wf_hhmm_to_min($r['start_time']) + (int)$r['minutes']), 'minutes' => (int)$r['minutes'], 'kind' => $r['kind']], $dd->fetchAll());
    $f = $db->prepare('SELECT id, original_name, mime, size, uploaded_at FROM order_files WHERE order_id = ? ORDER BY id');
    $f->execute([$id]);
    $o['files'] = $f->fetchAll();
    $l = $db->prepare('SELECT user_name, what, at FROM status_log WHERE order_id = ? ORDER BY id DESC LIMIT 30');
    $l->execute([$id]);
    $o['log'] = $l->fetchAll();
    $o['invoices'] = array_map(fn($i) => ['id' => $i['id'], 'purpose' => $i['purpose'], 'status' => $i['status'], 'number' => $i['number'], 'total' => (int)$i['total'],
        'currency' => $i['currency'], 'open' => $i['balance']['open'], 'paid' => $i['balance']['paid'], 'due_date' => $i['due_date'], 'fully_credited' => $i['fully_credited']], wf_order_invoices($db, $id));
    $c = $db->prepare('SELECT id, created_at, expires_at, revoked_at, viewed_at, signed_at, signer_name, sign_ip, lang, snapshot, token FROM order_confirmations WHERE order_id = ? ORDER BY id DESC LIMIT 1');
    $c->execute([$id]);
    $o['confirmation'] = $c->fetch() ?: null;
    if ($o['confirmation']) {
        // Seit dem letzten Senden etwas am Auftrag geändert? Gesendeten Stand mit dem heutigen vergleichen (ohne Datum)
        $conf = &$o['confirmation'];
        $cnt = $db->prepare('SELECT COUNT(*) FROM order_confirmations WHERE order_id = ?');
        $cnt->execute([$id]);
        $conf['sent_count'] = (int)$cnt->fetchColumn();
        $conf['changed'] = false;
        try {
            $cs = $db->prepare('SELECT * FROM customers WHERE id = ?');
            $cs->execute([$o['customer_id']]);
            $cust = $cs->fetch();
            if ($cust) {
                $strip = fn(array $x) => array_diff_key($x, ['created' => 1, 'valid_until' => 1]);
                $old = json_decode((string)$conf['snapshot'], true) ?: [];
                $conf['changed'] = json_encode($strip($old)) !== json_encode($strip(json_decode(json_encode(wf_confirm_snapshot($db, $o, $cust, (string)$conf['lang'], 30)), true)));
            }
        } catch (Throwable $e) {
            error_log('confirm changed: ' . $e->getMessage());
        }
        unset($conf['snapshot'], $conf);
    }
    $o['package'] = wf_package($db, $o);
    return $o;
}

/** Zahl in cm (Komma oder Punkt) → Millimeter, 0 wenn leer/ungültig. */
function cm_to_mm($v): int
{
    $v = str_replace(',', '.', trim((string)$v));
    return is_numeric($v) && (float)$v > 0 ? (int)round(min((float)$v, 1000) * 10) : 0;
}
/** Gewicht in Gramm (ganze Zahl), 0 wenn leer/ungültig. */
function grams($v): int
{
    $v = str_replace(',', '.', trim((string)$v));
    return is_numeric($v) && (float)$v > 0 ? (int)round(min((float)$v, 100000)) : 0;
}

/** Hochgeladene Datei pruefen (Endung + echter Inhaltstyp) und unter Zufallsnamen ablegen. Gibt [stored, mime, name, size]. */
function store_upload(string $field = 'file'): array
{
    $f = $_FILES[$field] ?? null;
    if (!$f || $f['error'] !== UPLOAD_ERR_OK || !is_uploaded_file($f['tmp_name'])) {
        wf_fail('upload_failed');
    }
    if ($f['size'] > wf_cfg('max_upload_bytes')) {
        wf_fail('too_large');
    }
    $ext = strtolower(pathinfo((string)$f['name'], PATHINFO_EXTENSION));
    if (!in_array($ext, wf_cfg('allowed_ext'), true)) {
        wf_fail('bad_type');
    }
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name']);
    $okMime = ['jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp', 'gif' => 'image/gif', 'pdf' => 'application/pdf'];
    if (($okMime[$ext] ?? '') !== $mime) {
        wf_fail('bad_type');
    }
    $stored = bin2hex(random_bytes(16)) . '.dat';
    $dest = rtrim((string)wf_cfg('data_dir'), '/') . '/uploads/' . $stored;
    if (!move_uploaded_file($f['tmp_name'], $dest)) {
        wf_fail('upload_failed', 500);
    }
    @chmod($dest, 0640);
    $orig = preg_replace('/[^\p{L}\p{N}._ -]/u', '_', basename((string)$f['name']));
    return [$stored, $mime, mb_substr((string)$orig, 0, 200), (int)$f['size']];
}

/** Rechnungszeilen aus der Eingabe pruefen. */
function inv_lines_in(array $in): array
{
    $raw = $in['lines'] ?? [];
    if (!is_array($raw) || count($raw) > 200) {
        wf_fail('bad_lines');
    }
    $out = [];
    foreach ($raw as $l) {
        if (!is_array($l)) {
            wf_fail('bad_lines');
        }
        $desc = s($l, 'description', 2000);
        $qty = str_replace(',', '.', (string)($l['qty'] ?? '1'));
        $price = wf_to_cents($l['unit_price'] ?? '0', true);
        $disc = str_replace(',', '.', (string)($l['discount'] ?? '0'));
        if ($desc === '' && ($price ?? 0) === 0) {
            continue;   // leere Zeile ignorieren
        }
        if (!is_numeric($qty) || abs((float)$qty) > 1000000 || $price === null || !is_numeric($disc ?: '0') || (float)$disc < 0 || (float)$disc > 100) {
            wf_fail('bad_lines');
        }
        $out[] = ['description' => $desc, 'qty' => round((float)$qty, 3), 'unit' => in_array($l['unit'] ?? '', WF_UNITS, true) ? $l['unit'] : 'stk',
            'unit_price' => $price, 'discount' => round((float)($disc ?: 0), 2), 'kind' => ($l['kind'] ?? '') === 'services' ? 'services' : 'goods'];
    }
    return [$out];
}
/** Link zur Bezugsquelle: nur http(s), sonst leer. */
function src_url($v): string
{
    $u = mb_substr(trim((string)$v), 0, 1000);
    if ($u !== '' && !preg_match('#^https?://#i', $u)) {
        $u = 'https://' . $u;
    }
    return $u !== '' && filter_var($u, FILTER_VALIDATE_URL) ? $u : '';
}

/** Kopplung: Code aus den Einstellungen gegen einen dauerhaften Schlüssel tauschen (öffentlich, mit Sperre gegen Raten). */
function wf_app_pair(): void
{
    $db = wf_db();
    $ip = (string)($_SERVER['REMOTE_ADDR'] ?? '');
    $db->prepare('DELETE FROM rate_limit WHERE at < ?')->execute([time() - 600]);
    $cnt = $db->prepare('SELECT COUNT(*) FROM rate_limit WHERE ip = ? AND at >= ?');
    $cnt->execute(['pair:' . $ip, time() - 600]);
    if ((int)$cnt->fetchColumn() >= 10) {
        wf_fail('too_many', 429);
    }
    $db->prepare('INSERT INTO rate_limit (ip, at) VALUES (?, ?)')->execute(['pair:' . $ip, time()]);
    $in = json_decode((string)file_get_contents('php://input'), true) ?: [];
    $code = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', (string)($in['code'] ?? '')));
    if (strlen($code) !== 8) {
        wf_fail('pair_invalid');
    }
    $st = $db->prepare('SELECT id, name FROM app_tokens WHERE pair_hash = ? AND pair_expires >= ? AND revoked_at IS NULL');
    $st->execute([hash('sha256', $code), time()]);
    $t = $st->fetch();
    if (!$t) {
        wf_fail('pair_invalid');
    }
    $tok = bin2hex(random_bytes(32));
    $db->prepare("UPDATE app_tokens SET token_hash = ?, pair_hash = NULL, pair_expires = NULL, device = ?, last_used_at = datetime('now') WHERE id = ?")
        ->execute([hash('sha256', $tok), mb_substr((string)($in['device'] ?? ''), 0, 80), $t['id']]);
    wf_json(['ok' => true, 'token' => $tok, 'name' => $t['name']]);
}

function inv_rate_in(array $in, string $currency): string
{
    if ($currency === 'DKK') {
        return '1';
    }
    $r = str_replace(',', '.', trim((string)($in['rate'] ?? '')));
    if ($r === '' || !is_numeric($r)) {
        return '0';
    }
    if ((float)$r < 0 || (float)$r > 10000) {
        wf_fail('bad_rate');
    }
    return rtrim(rtrim(sprintf('%.6F', (float)$r), '0'), '.');
}

try {
    switch ($a) {
        case 'me': {
            if (!empty($user['app'])) {
                // Handy-App: nur was die Werkstatt braucht (keine Bank-, Mail- oder Schlüsseldaten)
                $co = wf_company();
                wf_json(['ok' => true, 'user' => ['name' => $user['name'], 'worker_id' => $user['worker_id']], 'statuses' => WF_STATUSES, 'pay' => WF_PAY, 'currencies' => wf_cfg('currencies'),
                    'processes' => $db->query('SELECT * FROM process_types ORDER BY sort')->fetchAll(), 'workers' => wf_workers(), 'version' => wf_version(), 'units' => WF_UNITS,
                    'carriers' => array_map(fn($c) => $c[0], WF_CARRIERS), 'countries' => wf_countries(), 'eu' => WF_EU,
                    'company' => ['name' => $co['name'] ?? '', 'moms_registered' => $co['moms_registered'] ?? true, 'hour_rate' => $co['hour_rate'] ?? 0],
                    'settings' => ['weekend_min' => wf_weekend_min(), 'day_start' => wf_min_to_hhmm(wf_day_start())], 'ai_enabled' => wf_ai_key() !== '']);
            }
            $tokens = $db->query('SELECT id, label, created_at, revoked_at, last_used_at FROM display_tokens ORDER BY id DESC')->fetchAll();
            wf_json([
                'ok' => true,
                'user' => $user,
                'csrf' => wf_csrf(),
                'live' => wf_is_live($db),
                'statuses' => WF_STATUSES,
                'pay' => WF_PAY,
                'currencies' => wf_cfg('currencies'),
                'processes' => $db->query('SELECT * FROM process_types ORDER BY sort')->fetchAll(),
                'workers' => wf_workers(),
                'users' => $db->query('SELECT id, name, wf_admin_id, active FROM users ORDER BY id')->fetchAll(),
                'tokens' => $tokens,
                'devices' => $db->query('SELECT id, label, created_at, last_used_at FROM app_devices ORDER BY COALESCE(last_used_at, created_at) DESC')->fetchAll(),
                'device_id' => wf_device_current(),
                'admin_url' => (string)($db->query("SELECT value FROM meta WHERE key = 'admin_url'")->fetchColumn() ?: ''),
                'blocked' => $db->query("SELECT id, date_from, date_to, reason, time_from, time_to FROM blocked_days WHERE date_to >= date('now','localtime') ORDER BY date_from")->fetchAll(),
                'settings' => ['weekend_min' => wf_weekend_min(), 'day_start' => wf_min_to_hhmm(wf_day_start())],
                'version' => wf_version(),
                'company' => wf_company(),
                'carriers' => array_map(fn($c) => $c[0], WF_CARRIERS),
                'company_missing' => wf_company_missing(wf_company()),
                'countries' => wf_countries(),
                'eu' => WF_EU,
                'units' => WF_UNITS,
                'exp_categories' => wf_exp_categories(),
                'terms_default' => ['de' => wf_terms_default('de'), 'da' => wf_terms_default('da'), 'en' => wf_terms_default('en')],
                'ai_enabled' => wf_ai_key() !== '',
                'invoices_final' => (int)$db->query("SELECT COUNT(*) FROM invoices WHERE status = 'final'")->fetchColumn(),
            ]);
        }

        case 'version':
            wf_json(['ok' => true, 'version' => wf_version()]);

        // ---------- Auftraege ----------
        case 'orders': {
            $w = ['1=1'];
            $p = [];
            $show = (string)($_GET['show'] ?? 'active');
            if ($show === 'trash') {
                $w[] = 'o.deleted_at IS NOT NULL';
            } else {
                $w[] = 'o.deleted_at IS NULL';
                if ($show === 'active') {
                    $w[] = "o.status <> 'delivered'";
                }
            }
            if (($q = trim((string)($_GET['q'] ?? ''))) !== '') {
                $like = '%' . str_replace(['%', '_'], ['\\%', '\\_'], $q) . '%';
                $w[] = "(o.nr LIKE ? ESCAPE '\\' OR o.title LIKE ? ESCAPE '\\' OR o.article LIKE ? ESCAPE '\\' OR c.name LIKE ? ESCAPE '\\' OR c.company LIKE ? ESCAPE '\\')";
                array_push($p, $like, $like, $like, $like, $like);
            }
            if (!empty($_GET['status']) && in_array($_GET['status'], WF_STATUSES, true)) {
                $w[] = 'o.status = ?';
                $p[] = $_GET['status'];
            }
            if (!empty($_GET['pay']) && in_array($_GET['pay'], WF_PAY, true)) {
                $w[] = 'o.pay_status = ?';
                $p[] = $_GET['pay'];
            }
            if (!empty($_GET['worker'])) {
                $w[] = 'o.worker_id = ?';
                $p[] = (int)$_GET['worker'];
            }
            if (!empty($_GET['customer_id'])) {
                $w[] = 'o.customer_id = ?';
                $p[] = (int)$_GET['customer_id'];
            }
            if (!empty($_GET['process'])) {
                $w[] = 'EXISTS (SELECT 1 FROM order_processes op WHERE op.order_id = o.id AND op.process_id = ?)';
                $p[] = (int)$_GET['process'];
            }
            foreach (['from' => '>=', 'to' => '<='] as $k => $op) {
                $v = (string)($_GET[$k] ?? '');
                if ($v !== '' && preg_match('/^\d{4}-\d{2}-\d{2}$/', $v)) {
                    $w[] = "o.due_date $op ?";
                    $p[] = $v;
                }
            }
            if (!empty($_GET['overdue'])) {
                $w[] = "o.due_date < date('now','localtime') AND o.status NOT IN ('done','delivered')";
            }
            $sql = 'SELECT o.id, o.nr, o.title, o.qty, o.price, o.deposit, o.currency, o.status, o.pay_status, o.due_date, o.plan_date, o.start_time, o.finish_date, o.total_min, o.worker_id,
                           (SELECT id FROM order_files WHERE order_id = o.id AND mime LIKE \'image/%\' ORDER BY id LIMIT 1) AS thumb,
                           c.name AS customer_name, c.company AS customer_company, o.customer_id,
                           (SELECT group_concat(process_id) FROM order_processes WHERE order_id = o.id) AS process_ids
                    FROM orders o JOIN customers c ON c.id = o.customer_id
                    WHERE ' . implode(' AND ', $w) . '
                    ORDER BY (o.due_date IS NULL), o.due_date, o.id DESC LIMIT 500';
            $st = $db->prepare($sql);
            $st->execute($p);
            wf_json(['ok' => true, 'orders' => $st->fetchAll()]);
        }

        case 'order': {
            $o = order_row($db, (int)($_GET['id'] ?? 0));
            wf_inq_link_table($db);
            $li = $db->prepare('SELECT inquiry_id FROM inquiry_orders WHERE order_id = ?');
            $li->execute([(int)$o['id']]);
            $o['inquiry_id'] = ($x = $li->fetchColumn()) ? (int)$x : null;
            wf_json(['ok' => true, 'order' => $o]);
        }

        case 'order_save': {
            need_post();
            $id = (int)($in['id'] ?? 0);
            $cid = (int)($in['customer_id'] ?? 0);
            $chk = $db->prepare('SELECT 1 FROM customers WHERE id = ? AND anonymized_at IS NULL');
            $chk->execute([$cid]);
            if (!$chk->fetchColumn()) {
                wf_fail('bad_customer');
            }
            $title = s($in, 'title', 200);
            if ($title === '') {
                wf_fail('title_required');
            }
            $qty = max(1, min(1000000, (int)($in['qty'] ?? 1)));
            // Positionen (Produkte): Menge, Stückpreis und Verfahren je Position; Gesamtmenge und Zeiten ergeben sich daraus
            $items = [];
            foreach (array_slice((array)($in['items'] ?? []), 0, 50) as $it) {
                $nm = mb_substr(trim((string)($it['name'] ?? '')), 0, 200);
                if ($nm === '') {
                    continue;
                }
                // Größenverteilung (z. B. S 3, M 4) ergibt die Menge; übrige Eigenschaften als gewählter Wert je Name
                $sizes = [];
                foreach (array_slice((array)($it['sizes'] ?? []), 0, 60, true) as $k => $q) {
                    $k = mb_substr(trim((string)$k), 0, 60);
                    $q = max(0, min(1000000, (int)$q));
                    if ($k !== '' && $q > 0) {
                        $sizes[$k] = $q;
                    }
                }
                $opts = [];
                foreach (array_slice((array)($it['opts'] ?? []), 0, 8, true) as $k => $v) {
                    $k = mb_substr(trim((string)$k), 0, 40);
                    $v = mb_substr(trim((string)$v), 0, 60);
                    if ($k !== '' && $v !== '') {
                        $opts[$k] = $v;
                    }
                }
                $iq = $sizes ? min(1000000, array_sum($sizes)) : max(1, min(1000000, (int)($it['qty'] ?? 1)));
                $ip = round(max(0, min(100000000, (float)str_replace(',', '.', (string)($it['price'] ?? 0)))), 2);
                // Rabatt: Prozent (0–100) oder fester Betrag (höchstens die Positionssumme)
                $dt = ($it['disc_type'] ?? '') === 'abs' ? 'abs' : 'pct';
                $dv = max(0, (float)str_replace(',', '.', (string)($it['disc'] ?? 0)));
                $dv = round($dt === 'abs' ? min($dv, $iq * $ip) : min($dv, 100), 2);
                $items[] = ['product_id' => (int)($it['product_id'] ?? 0) ?: null, 'name' => $nm, 'qty' => $iq, 'price' => $ip, 'disc' => $dv, 'disc_type' => $dt, 'processes' => clean_procs($db, $it['processes'] ?? []),
                    'sku' => mb_substr(trim((string)($it['sku'] ?? '')), 0, 40), 'opts' => (object)$opts, 'sizes' => (object)$sizes,
                    // Extras/Ausführung: steht unter dem Produkt auf Angebot, Bestätigung und Rechnung
                    'extra' => mb_substr(trim(preg_replace("/\r\n?/", "\n", (string)($it['extra'] ?? ''))), 0, 1000),
                    // Bezugsquelle nur intern (nicht auf Angebot/Rechnung)
                    'src_name' => mb_substr(trim((string)($it['src_name'] ?? '')), 0, 200), 'src_url' => src_url($it['src_url'] ?? ''), 'src_sku' => mb_substr(trim((string)($it['src_sku'] ?? '')), 0, 80)];
            }
            if ($items) {
                $qty = array_sum(array_column($items, 'qty'));
            }
            $price = money($in, 'price');
            $deposit = money($in, 'deposit');
            $cur = s($in, 'currency', 3);
            if (!in_array($cur, wf_cfg('currencies'), true)) {
                wf_fail('bad_currency');
            }
            $status = s($in, 'status', 20) ?: 'inquiry';
            $pay = s($in, 'pay_status', 10) ?: 'open';
            if (!in_array($status, WF_STATUSES, true) || !in_array($pay, WF_PAY, true)) {
                wf_fail('bad_status');
            }
            if ($pay === 'paid') {
                $deposit = $price;
            } elseif ($pay === 'open') {
                $deposit = 0.0;
            } elseif ($deposit <= 0) {
                wf_fail('deposit_required');
            }
            $due = date_or_null($in, 'due_date');
            $planIn = date_or_null($in, 'plan_date');
            $startIn = trim((string)($in['start_time'] ?? ''));
            if ($startIn !== '' && !preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', $startIn)) {
                wf_fail('bad_start_time');
            }
            $startIn = $startIn === '' ? null : $startIn;
            $oldRow = $id ? order_row($db, $id) : null;
            // Verfahren mit geschaetzter Dauer; die Gesamtdauer ist ihre Summe (eine Person arbeitet alles nacheinander ab)
            // Dauer je Stueck in Minuten (1-60); die Gesamtzeit je Verfahren = je Stueck x Menge. Rohe 'minutes' bleiben fuer Altdaten/API moeglich.
            $procs = [];
            $perPiece = [];
            if ($items) {
                $once = array_map('intval', $db->query('SELECT id FROM process_types WHERE per_order = 1')->fetchAll(PDO::FETCH_COLUMN));
                foreach ($items as $it) {
                    foreach ($it['processes'] as $pr) {
                        $fix = in_array($pr['process_id'], $once, true);
                        $procs[$pr['process_id']] = ($procs[$pr['process_id']] ?? 0) + $pr['per_piece'] * ($fix ? 1 : $it['qty']);
                        $perPiece[$pr['process_id']] = count($items) === 1 && !$fix ? $pr['per_piece'] : null;
                    }
                }
                $in['processes'] = [];
            }
            foreach ((array)($in['processes'] ?? []) as $pr) {
                $pid = (int)($pr['process_id'] ?? 0);
                if ($pid <= 0) {
                    continue;
                }
                $pp = (int)($pr['per_piece'] ?? 0);
                if ($pp > 0) {
                    if ($pp > 60) {
                        wf_fail('bad_per_piece');
                    }
                    $procs[$pid] = $pp * $qty;
                    $perPiece[$pid] = $pp;
                } else {
                    $procs[$pid] = max(0, min(100000, (int)($pr['minutes'] ?? 0)));
                    $perPiece[$pid] = null;
                }
            }
            $total = array_sum($procs);
            $wid = (int)($in['worker_id'] ?? 1) ?: 1;
            $worker = wf_worker($wid);
            if (!$worker || !$worker['active']) {
                wf_fail('bad_worker');
            }
            // Vergangenheit und gesperrte Tage nur pruefen, wenn das Datum neu oder geaendert ist
            foreach (['due_date' => $due, 'plan_date' => $planIn] as $field => $val) {
                if ($val !== null && (!$oldRow || ($oldRow[$field] ?? null) !== $val)) {
                    if ($val < date('Y-m-d')) {
                        wf_fail('date_past', 400, ['field' => $field]);
                    }
                    if (wf_blocked_reason($val) !== null) {
                        wf_fail('date_blocked', 400, ['field' => $field]);
                    }
                }
            }
            // Einplanen: ohne Produktionstag wird der fruehestmoegliche gewaehlt. Unveraenderte Planung bleibt, wie sie ist.
            $needPlan = $total > 0 && !in_array($status, ['done', 'delivered'], true);
            $unchanged = $oldRow && (int)$oldRow['worker_id'] === $wid && (int)$oldRow['total_min'] === $total && $oldRow['finish_date'] !== null
                && ($planIn === null || $planIn === $oldRow['plan_date']) && ($startIn === null || $startIn === $oldRow['start_time']);
            $alloc = null;
            if ($needPlan && !$unchanged) {
                $from = $planIn ?? date('Y-m-d');
                $plan = wf_plan_load($from, date('Y-m-d', strtotime($from . ' +150 days')), $id);
                if ($planIn === null) {
                    $opts = wf_plan_options($plan, $wid, $worker['day_min'], $total, $from, 1);
                    if (!$opts) {
                        wf_fail('no_capacity');
                    }
                    $planIn = $opts[0]['start_date'];
                }
                $alloc = wf_alloc($plan, $wid, $worker['day_min'], $total, $planIn, $startIn === null ? null : wf_hhmm_to_min($startIn));
                if (!$alloc) {
                    wf_fail($startIn !== null ? 'slot_taken' : 'no_capacity');
                }
            }
            $finish = $alloc ? $alloc['finish'] : ($unchanged ? $oldRow['finish_date'] : null);
            // Abgabe mindestens einen Tag nach dem Produktionsende. Bereits gespeicherte, unveraenderte Termine bleiben unangetastet.
            $dueChanged = !$oldRow || ($oldRow['due_date'] ?? null) !== $due;
            if ($due !== null && $finish !== null && $due <= $finish && ($dueChanged || $alloc)) {
                wf_fail('due_before_finish', 400, ['finish' => $finish]);
            }
            // Uebergabe am Abgabetag: eine Stunde der Person ist weg. Faellt der Termin aufs Wochenende (oder auf einen Tag ohne
            // freie Stunde), springt er automatisch auf den naechsten passenden Tag, in der Regel Montag.
            $handover = null;
            $dueAdjusted = null;
            $handoverSlot = null;
            $needH = false;
            if ($due !== null && !in_array($status, ['done', 'delivered'], true)) {
                $hasH = false;
                foreach ($oldRow['days'] ?? [] as $dd_) {
                    $hasH = $hasH || ($dd_['kind'] ?? '') === 'handover';
                }
                $needH = $dueChanged || $alloc || !$oldRow || (int)$oldRow['worker_id'] !== $wid || !$hasH;
                if ($needH) {
                    $planH = wf_plan_load($due, date('Y-m-d', strtotime($due . ' +90 days')), $id);
                    $next = wf_due_days($planH, $wid, $due, 1);
                    if (!$next) {
                        wf_fail('no_handover_slot');
                    }
                    if ($next[0] !== $due) {
                        $dueAdjusted = ['from' => $due, 'to' => $next[0]];
                        $due = $next[0];
                    }
                    $handoverSlot = wf_handover_slot($planH, $wid, $due);
                }
            }
            $db->beginTransaction();
            if ($id) {
                $old = order_row($db, $id);
                $db->prepare('UPDATE orders SET customer_id=?, title=?, description=?, article=?, qty=?, price=?, deposit=?, currency=?, pay_status=?, status=?, due_date=?, worker_id=?, notes=?, items=?, updated_at=datetime(\'now\') WHERE id=?')
                   ->execute([$cid, $title, s($in, 'description', 5000), s($in, 'article', 300), $qty, $price, $deposit, $cur, $pay, $status, $due, $wid, s($in, 'notes', 5000), json_encode($items, JSON_UNESCAPED_UNICODE), $id]);
                if ($old['status'] !== $status) {
                    log_order($db, $id, $user, 'status:' . $status);
                }
                if ($old['pay_status'] !== $pay) {
                    log_order($db, $id, $user, 'pay:' . $pay);
                }
                log_order($db, $id, $user, 'edit');
            } else {
                $nr = wf_next_order_nr($db);
                $db->prepare('INSERT INTO orders (nr, customer_id, title, description, article, qty, price, deposit, currency, pay_status, status, due_date, worker_id, notes, items, created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
                   ->execute([$nr, $cid, $title, s($in, 'description', 5000), s($in, 'article', 300), $qty, $price, $deposit, $cur, $pay, $status, $due, $wid, s($in, 'notes', 5000), json_encode($items, JSON_UNESCAPED_UNICODE), $user['id'] ?: null]);
                $id = (int)$db->lastInsertId();
                log_order($db, $id, $user, 'created');
            }
            $db->prepare('UPDATE orders SET notes_offer = ? WHERE id = ?')->execute([empty($in['notes_offer']) ? 0 : 1, $id]);
            $db->prepare('DELETE FROM order_processes WHERE order_id = ?')->execute([$id]);
            $ins = $db->prepare('INSERT INTO order_processes (order_id, process_id, minutes, per_piece) SELECT ?, id, ?, ? FROM process_types WHERE id = ?');
            foreach ($procs as $pid => $min) {
                $ins->execute([$id, $min, $perPiece[$pid], $pid]);
            }
            if ($alloc) {
                wf_plan_save($db, $id, $alloc, $total);
            } elseif ($total === 0) {
                wf_plan_clear($db, $id, 0);
                $db->prepare('UPDATE orders SET plan_date = NULL WHERE id = ?')->execute([$id]);
            } else {
                $db->prepare('UPDATE orders SET total_min = ? WHERE id = ?')->execute([$total, $id]);
            }
            if ($due === null || in_array($status, ['done', 'delivered'], true)) {
                if ($due === null) {
                    wf_handover_save($db, $id, null, null);
                }
            } elseif ($needH) {
                wf_handover_save($db, $id, $due, $handoverSlot);
            }
            wf_touch();
            $db->commit();
            if (($oldRow['status'] ?? 'inquiry') !== $status) {
                try {
                    wf_cm_status($db, $id, (string)($oldRow['status'] ?? 'inquiry'), $status);
                } catch (Throwable $e) {
                    error_log('auftraege status mail: ' . $e->getMessage());
                }
            }
            wf_json(['ok' => true, 'order' => order_row($db, $id), 'due_adjusted' => $dueAdjusted]);
        }

        case 'order_status': {
            need_post();
            $id = (int)($in['id'] ?? 0);
            $o = order_row($db, $id);
            $upd = [];
            if (isset($in['status'])) {
                if (!in_array($in['status'], WF_STATUSES, true)) {
                    wf_fail('bad_status');
                }
                $upd['status'] = $in['status'];
            }
            if (isset($in['pay_status'])) {
                if (!in_array($in['pay_status'], WF_PAY, true)) {
                    wf_fail('bad_status');
                }
                $upd['pay_status'] = $in['pay_status'];
                if ($in['pay_status'] === 'paid') {
                    $upd['deposit'] = $o['price'];
                } elseif ($in['pay_status'] === 'open') {
                    $upd['deposit'] = 0;
                }
            }
            // Abgeholt/Versendet: Art (abgeholt/verschickt), Versanddienst und Sendungsnummer gleich mit
            if (($upd['status'] ?? '') === 'delivered' && isset($in['ship_mode'])) {
                $upd += ship_fields($in);
            }
            if (!$upd) {
                wf_fail('nothing');
            }
            $set = implode(',', array_map(fn($k) => "$k = ?", array_keys($upd)));
            $db->prepare("UPDATE orders SET $set, updated_at = datetime('now') WHERE id = ?")->execute([...array_values($upd), $id]);
            foreach ($upd as $k => $v) {
                if ($k === 'status') {
                    log_order($db, $id, $user, 'status:' . $v);
                }
                if ($k === 'pay_status') {
                    log_order($db, $id, $user, 'pay:' . $v);
                }
            }
            wf_touch();
            if (isset($upd['status']) && $upd['status'] !== $o['status']) {
                try {
                    wf_cm_status($db, $id, $o['status'], $upd['status']);
                } catch (Throwable $e) {
                    error_log('auftraege status mail: ' . $e->getMessage());
                }
            }
            // Abgeholt/versendet: Schlussrechnung als Entwurf vorbereiten (falls noch keine Rechnung existiert)
            $invId = null;
            if (($upd['status'] ?? '') === 'delivered' && (float)$o['price'] > 0) {
                $had = (bool)array_filter(wf_order_invoices($db, $id), fn($i) => $i['purpose'] !== 'deposit' && !$i['fully_credited']);
                if (!$had) {
                    try {
                        $invId = wf_order_invoice($db, $id, 'final', $user['name']);
                    } catch (RuntimeException $e) {
                        $invId = null;   // z. B. Anzahlung noch Entwurf: dann von Hand
                    }
                }
            }
            wf_json(['ok' => true, 'order' => order_row($db, $id), 'invoice_id' => $invId]);
        }

        // Versand nachtragen/ändern (Sendungsnummer erscheint im Verfolgungslink); optional Versandmail
        case 'order_ship': {
            need_post();
            $id = (int)($in['id'] ?? 0);
            $o = order_row($db, $id);
            $f = ship_fields($in);
            $db->prepare('UPDATE orders SET ship_mode = ?, carrier = ?, tracking_no = ?, updated_at = datetime(\'now\') WHERE id = ?')->execute([$f['ship_mode'], $f['carrier'], $f['tracking_no'], $id]);
            log_order($db, $id, $user, 'ship');
            $mailed = !empty($in['mail']) && $o['status'] === 'delivered' && $f['ship_mode'] === 'ship' ? wf_cm_shipped($db, $id) : false;
            wf_touch();
            wf_json(['ok' => true, 'order' => order_row($db, $id), 'mailed' => $mailed, 'mail_error' => $mailed ? '' : (string)($GLOBALS['wf_mail_err'] ?? '')]);
        }

        case 'order_invoice': {
            need_post();
            try {
                $amt = isset($in['amount']) && $in['amount'] !== '' ? wf_to_cents($in['amount']) : null;
                if (isset($in['amount']) && $in['amount'] !== '' && !$amt) {
                    wf_fail('bad_amount');
                }
                $iid = wf_order_invoice($db, (int)($in['order_id'] ?? 0), ($in['purpose'] ?? '') === 'deposit' ? 'deposit' : 'final', $user['name'], $amt);
            } catch (RuntimeException $e) {
                wf_fail($e->getMessage(), $e->getMessage() === 'not_found' ? 404 : 400);
            }
            wf_json(['ok' => true, 'id' => $iid]);
        }

        // ---------- Auftragsbestaetigung mit Unterschrift ----------
        case 'confirm_create': {
            need_post();
            $o = order_row($db, (int)($in['order_id'] ?? 0));
            $cs = $db->prepare('SELECT * FROM customers WHERE id = ?');
            $cs->execute([$o['customer_id']]);
            $cust = $cs->fetch();
            $token = bin2hex(random_bytes(24));
            $lang = in_array($in['lang'] ?? '', WF_DOC_LANGS, true) ? $in['lang'] : wf_doc_lang_for($cust);
            $db->prepare("UPDATE order_confirmations SET revoked_at = datetime('now') WHERE order_id = ? AND signed_at IS NULL AND revoked_at IS NULL")->execute([$o['id']]);
            $db->prepare("INSERT INTO order_confirmations (order_id, token_hash, token, lang, snapshot, created_by, expires_at) VALUES (?,?,?,?,?,?, datetime('now', '+30 days'))")
                ->execute([$o['id'], hash('sha256', $token), $token, $lang, json_encode(wf_confirm_snapshot($db, $o, $cust, $lang, 30), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), $user['name']]);
            log_order($db, $o['id'], $user, 'confirm_sent');
            // Mail-Probleme dürfen den Link nie verhindern
            $GLOBALS['wf_mail_err'] = '';
            $mailed = false;
            try {
                if (empty($in['email'])) {
                    $GLOBALS['wf_mail_err'] = 'nicht angefordert';
                } elseif (!wf_mail_settings()['offer']) {
                    $GLOBALS['wf_mail_err'] = 'Angebots-Mail ist in den Einstellungen ausgeschaltet';
                } else {
                    $mailed = wf_cm_offer($db, (int)$o['id'], wf_public_base($db) . 'bestaetigung.php?t=' . $token);
                }
            } catch (Throwable $e) {
                error_log('auftraege offer mail: ' . $e->getMessage());
                $GLOBALS['wf_mail_err'] = 'Programmfehler: ' . $e->getMessage() . ' (' . basename($e->getFile()) . ':' . $e->getLine() . ')';
            }
            if (!$mailed && ($GLOBALS['wf_mail_err'] ?? '') === '') {
                $GLOBALS['wf_mail_err'] = 'Versand vom Server abgelehnt, ohne Begründung';
            }
            if (!$mailed) {
                $db->prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('mail_last_error', ?)")->execute([date('Y-m-d H:i:s') . ' · ' . $GLOBALS['wf_mail_err']]);
                // im Verlauf festhalten, falls der Fehler vor dem eigentlichen Senden lag (z. B. keine Kundenadresse)
                $chk = $db->prepare("SELECT COUNT(*) FROM status_log WHERE order_id = ? AND what LIKE 'mailfail:offer|%' AND at >= datetime('now', '-5 seconds')");
                $chk->execute([(int)$o['id']]);
                if (!empty($in['email']) && !(int)$chk->fetchColumn()) {
                    log_order($db, (int)$o['id'], ['name' => 'System'] + $user, 'mailfail:offer|' . mb_substr($GLOBALS['wf_mail_err'], 0, 200));
                }
            }
            wf_json(['ok' => true, 'token' => $token, 'mailed' => $mailed, 'mail_error' => $mailed ? '' : (string)($GLOBALS['wf_mail_err'] ?? '')]);
        }

        case 'confirm_revoke': {
            need_post();
            $db->prepare("UPDATE order_confirmations SET revoked_at = datetime('now') WHERE order_id = ? AND signed_at IS NULL AND revoked_at IS NULL")->execute([(int)($in['order_id'] ?? 0)]);
            wf_json(['ok' => true]);
        }

        case 'confirm_signature': {
            $st = $db->prepare('SELECT signature FROM order_confirmations WHERE id = ? AND signed_at IS NOT NULL');
            $st->execute([(int)($_GET['id'] ?? 0)]);
            $sig = (string)($st->fetchColumn() ?: '');
            if ($sig === '') {
                wf_fail('not_found', 404);
            }
            header('Content-Type: image/png');
            header('Cache-Control: private, max-age=3600');
            echo base64_decode($sig);
            exit;
        }

        // ---------- Produkte ----------
        case 'products':
            $imgs = [];
            foreach ($db->query('SELECT id, product_id FROM product_images ORDER BY id')->fetchAll() as $im) {
                $imgs[(int)$im['product_id']][] = (int)$im['id'];
            }
            wf_json(['ok' => true, 'products' => array_map(function ($p) use ($imgs) {
                $p['processes'] = json_decode((string)$p['processes'], true) ?: [];
                $p['options'] = json_decode((string)$p['options'], true) ?: [];
                $p['images'] = $imgs[(int)$p['id']] ?? [];
                $p['shop_texts'] = json_decode((string)($p['shop_texts'] ?? '{}'), true) ?: new stdClass();
                return $p;
            }, $db->query('SELECT * FROM products ORDER BY active DESC, sort, name COLLATE NOCASE')->fetchAll())]);

        case 'product_save': {
            need_post();
            $name = s($in, 'name', 300);
            if ($name === '') {
                wf_fail('name_required');
            }
            $price = wf_to_cents($in['price'] ?? '0');
            if ($price === null) {
                wf_fail('bad_price');
            }
            $cat = (int)($in['category_id'] ?? 0) ?: null;
            if ($cat !== null) {
                $cc = $db->prepare('SELECT 1 FROM product_categories WHERE id = ?');
                $cc->execute([$cat]);
                if (!$cc->fetchColumn()) {
                    wf_fail('bad_category');
                }
            }
            $id = (int)($in['id'] ?? 0);
            $kind = ($in['kind'] ?? '') === 'services' ? 'services' : 'goods';
            // Artikelnummer: leer = automatisch nach SKU-Schema (WF-Kürzel-Nummer); sonst muss sie eindeutig sein
            $sku = mb_strtoupper(s($in, 'sku', 40));
            if ($sku === '') {
                $sku = wf_sku_for($db, $cat, $kind);
            }
            $dup = $db->prepare('SELECT 1 FROM products WHERE sku = ? AND id <> ?');
            $dup->execute([$sku, $id]);
            if ($dup->fetchColumn()) {
                wf_fail('sku_taken');
            }
            $barcode = preg_replace('/\s+/', '', s($in, 'barcode', 64));
            if ($barcode !== '') {
                $dup = $db->prepare('SELECT name FROM products WHERE barcode = ? AND id <> ?');
                $dup->execute([$barcode, $id]);
                if ($dup->fetchColumn() !== false) {
                    wf_fail('barcode_taken');
                }
            }
            $vals = [$name, in_array($in['unit'] ?? '', WF_UNITS, true) ? $in['unit'] : 'stk', $price, $kind, !empty($in['active']) || !isset($in['active']) ? 1 : 0,
                json_encode(clean_procs($db, $in['processes'] ?? [])), $cat, $sku, json_encode(wf_clean_options($in['options'] ?? []), JSON_UNESCAPED_UNICODE),
                s($in, 'supplier', 200), src_url($in['supplier_url'] ?? ''), s($in, 'supplier_sku', 80),
                grams($in['weight_g'] ?? 0), cm_to_mm($in['len_cm'] ?? 0), cm_to_mm($in['wid_cm'] ?? 0), cm_to_mm($in['hgt_cm'] ?? 0), !empty($in['foldable']) ? 1 : 0, $barcode];
            if ($id) {
                $db->prepare('UPDATE products SET name=?, unit=?, price=?, kind=?, active=?, processes=?, category_id=?, sku=?, options=?, supplier=?, supplier_url=?, supplier_sku=?, weight_g=?, len_mm=?, wid_mm=?, hgt_mm=?, foldable=?, barcode=? WHERE id = ?')->execute([...$vals, $id]);
            } else {
                $db->prepare('INSERT INTO products (name, unit, price, kind, active, processes, category_id, sku, options, supplier, supplier_url, supplier_sku, weight_g, len_mm, wid_mm, hgt_mm, foldable, barcode) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')->execute($vals);
                $id = (int)$db->lastInsertId();
            }
            // Standardtext fürs Angebot: kommt beim Auswählen des Produkts in „Extras / Ausführung“ der Position
            if (array_key_exists('offer_text', $in)) {
                $db->prepare('UPDATE products SET offer_text = ? WHERE id = ?')->execute([mb_substr(trim((string)$in['offer_text']), 0, 1000), $id]);
            }
            // Webshop: nur wenn das Formular die Shop-Felder mitschickt (Schnell-Preisänderung lässt sie unverändert)
            if (array_key_exists('shop', $in)) {
                $texts = wf_shop_texts_clean($in['shop_texts'] ?? []);
                if (!empty($in['shop'])) {
                    $texts = wf_shop_fill_translations($texts, $name);
                }
                $stock = isset($in['shop_stock']) && trim((string)$in['shop_stock']) !== '' ? max(0, min(100000, (int)$in['shop_stock'])) : null;
                $db->prepare('UPDATE products SET shop = ?, shop_texts = ?, shop_badge = ?, shop_min = ?, shop_custom = ?, shop_stock = ? WHERE id = ?')
                   ->execute([!empty($in['shop']) ? 1 : 0, json_encode($texts ?: new stdClass(), JSON_UNESCAPED_UNICODE), s($in, 'shop_badge', 30), max(1, min(10000, (int)($in['shop_min'] ?? 1))),
                       !empty($in['shop_custom']) ? 1 : 0, $stock, $id]);
            }
            wf_json(['ok' => true, 'id' => $id, 'sku' => $sku]);
        }

        // Vorschlag für die nächste Artikelnummer (Anzeige im Formular, vergeben wird erst beim Speichern)
        case 'sku_suggest':
            wf_json(['ok' => true, 'sku' => wf_sku_for($db, (int)($_GET['category_id'] ?? 0) ?: null, ($_GET['kind'] ?? '') === 'services' ? 'services' : 'goods')]);

        // ---------- Anfragen von der Webseite (MariaDB der Webseite) ----------
        case 'inquiries': {
            $site = wf_events_site_db();
            if (!$site) {
                wf_fail('no_site_db', 404);
            }
            $status = (string)($_GET['status'] ?? 'open');
            $w = [];
            $p = [];
            if ($status === 'open') {
                $w[] = "status IN ('new', 'in_progress')";
            } elseif (in_array($status, ['new', 'in_progress', 'done', 'archived'], true)) {
                $w[] = 'status = ?';
                $p[] = $status;
            }
            // Anfragen eines Kunden (über seine Mailadresse), dann in jedem Status
            if ($cid = (int)($_GET['customer_id'] ?? 0)) {
                $em = $db->prepare('SELECT lower(trim(email)) FROM customers WHERE id = ?');
                $em->execute([$cid]);
                $addr = (string)$em->fetchColumn();
                if ($addr === '') {
                    wf_json(['ok' => true, 'inquiries' => [], 'counts' => []]);
                }
                $w = ['LOWER(TRIM(email)) = ?'];
                $p = [$addr];
            }
            if (($q = trim((string)($_GET['q'] ?? ''))) !== '') {
                $w[] = '(name LIKE ? OR email LIKE ? OR product LIKE ? OR message LIKE ?)';
                array_push($p, "%$q%", "%$q%", "%$q%", "%$q%");
            }
            $st = $site->prepare('SELECT id, created_at, name, email, phone, product, qty, wish_date, LEFT(message, 200) AS snippet, file_name, lang, status FROM inquiries'
                . ($w ? ' WHERE ' . implode(' AND ', $w) : '') . ' ORDER BY created_at DESC LIMIT 200');
            $st->execute($p);
            $rows = $st->fetchAll();
            // vorhandene Kunden zur Adresse
            $cq = $db->prepare('SELECT id FROM customers WHERE lower(trim(email)) = ? AND anonymized_at IS NULL ORDER BY id DESC LIMIT 1');
            foreach ($rows as &$r) {
                $cq->execute([mb_strtolower(trim((string)$r['email']))]);
                $r['customer_id'] = ($x = $cq->fetchColumn()) ? (int)$x : null;
            }
            unset($r);
            $cnt = $site->query("SELECT status, COUNT(*) AS n FROM inquiries GROUP BY status")->fetchAll(PDO::FETCH_KEY_PAIR);
            wf_json(['ok' => true, 'inquiries' => $rows, 'counts' => array_map('intval', $cnt)]);
        }

        case 'inquiry_status': {
            need_post();
            $site = wf_events_site_db();
            if (!$site) {
                wf_fail('no_site_db', 404);
            }
            $id = (int)($in['id'] ?? 0);
            $status = (string)($in['status'] ?? '');
            if (!in_array($status, ['new', 'in_progress', 'done', 'archived'], true)) {
                wf_fail('bad_status');
            }
            $q = $site->prepare('SELECT name, email, lang, status FROM inquiries WHERE id = ?');
            $q->execute([$id]);
            $inq = $q->fetch();
            if (!$inq) {
                wf_fail('not_found', 404);
            }
            $site->prepare('UPDATE inquiries SET status = ? WHERE id = ?')->execute([$status, $id]);
            try {
                $site->prepare('INSERT INTO admin_activity (at, user_id, user_name, area, what) VALUES (NOW(), ?, ?, ?, ?)')
                    ->execute([(int)($_SESSION['wf_admin_id'] ?? 0) ?: null, (string)$user['name'], 'inquiries', 'Anfrage #' . $id . ' → ' . $status . ' (Auftragsprogramm)']);
            } catch (Throwable $e) {
                // Protokoll der Webseite fehlt oder ist anders aufgebaut: Status gilt trotzdem
            }
            // wie im Admin-Bereich: Kunde bekommt bei „in Bearbeitung“ und „erledigt“ eine kurze Mail (abschaltbar)
            $mailed = false;
            if (!empty($in['notify']) && $status !== $inq['status'] && in_array($status, ['in_progress', 'done'], true)) {
                $cmf = getenv('WF_SITE_CUSTOMER_MAIL') ?: dirname(__DIR__) . '/customer_mail.php';
                if (getenv('WF_MAIL_DIR')) {
                    $mailed = true;   // Tests: nichts wirklich senden
                } elseif (is_file($cmf)) {
                    require_once $cmf;
                    $mailed = function_exists('wf_send_customer_mail') && wf_send_customer_mail((string)$inq['email'], (string)$inq['name'], (string)($inq['lang'] ?: 'de'), $status);
                }
            }
            wf_json(['ok' => true, 'mailed' => $mailed]);
        }

        // ---------- Postfach ----------
        case 'mail_status': {
            $c = wf_imap_cfg();
            $raw = json_decode((string)($db->query("SELECT value FROM meta WHERE key = 'imap'")->fetchColumn() ?: '{}'), true) ?: [];
            $st = json_decode((string)($db->query("SELECT value FROM meta WHERE key = 'mail_state'")->fetchColumn() ?: '{}'), true) ?: [];
            $meta = fn($k) => (string)($db->query("SELECT value FROM meta WHERE key = " . $db->quote($k))->fetchColumn() ?: '');
            wf_json(['ok' => true, 'configured' => (bool)$c, 'smtp' => (bool)wf_smtp_cfg(), 'from' => wf_mail_from(),
                'imap' => ['host' => (string)($raw['host'] ?? ($c['host'] ?? '')), 'port' => (int)($raw['port'] ?? 993), 'user' => (string)($raw['user'] ?? ''), 'own_pass' => (string)($raw['pass'] ?? '') !== ''],
                'unread' => (int)$db->query("SELECT COUNT(*) FROM mail_msgs WHERE folder = 'in' AND seen = 0 AND archived = 0 AND junk = 0")->fetchColumn(),
                'last_sync' => $meta('mail_sync_last'), 'error' => $meta('mail_sync_error'), 'sent_box' => (string)($st['sent_box'] ?? ''),
                'signature' => wf_mail_signature($db, $user), 'deepl' => wf_deepl_key() !== '', 'deepl_own' => $meta('deepl_key') !== '',
                'site_db' => (bool)wf_events_site_db(), 'inq_new' => wf_inq_new()]);
        }

        case 'mail_settings_save': {
            need_post();
            $host = s($in, 'host', 120);
            if ($host === '') {
                $db->exec("DELETE FROM meta WHERE key IN ('imap', 'mail_state')");
                wf_json(['ok' => true]);
            }
            if (!preg_match('/^[a-z0-9.\-]+$/i', $host)) {
                wf_fail('bad_host');
            }
            $port = (int)($in['port'] ?? 993);
            if (!in_array($port, [993, 143], true) && !getenv('WF_TEST_DATA_DIR')) {
                wf_fail('bad_port');
            }
            $old = json_decode((string)($db->query("SELECT value FROM meta WHERE key = 'imap'")->fetchColumn() ?: '{}'), true) ?: [];
            $pass = (string)($in['pass'] ?? '');
            $cfg = ['host' => $host, 'port' => $port, 'user' => s($in, 'user', 200), 'pass' => !empty($in['same_pass']) ? '' : ($pass !== '' ? $pass : (string)($old['pass'] ?? ''))];
            if (($old['host'] ?? '') !== $host || ($old['user'] ?? '') !== $cfg['user']) {
                $db->exec("DELETE FROM meta WHERE key = 'mail_state'");   // anderes Postfach: neu abgleichen
            }
            $db->prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('imap', ?)")->execute([json_encode($cfg)]);
            if (isset($in['deepl_key'])) {
                $k = trim((string)$in['deepl_key']);
                if ($k === '-') {
                    $db->exec("DELETE FROM meta WHERE key = 'deepl_key'");
                } elseif ($k !== '') {
                    $db->prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('deepl_key', ?)")->execute([mb_substr($k, 0, 100)]);
                }
            }
            // Verbindung gleich prüfen
            try {
                $c = wf_imap_cfg();
                if (!$c) {
                    wf_json(['ok' => true, 'tested' => false, 'detail' => wf_smtp_cfg() ? 'Benutzer oder Passwort fehlt' : 'Passwort fehlt – „Gleiches Passwort wie beim Versand“ geht erst, wenn der Versandweg eingerichtet ist']);
                }
                new WfImap($c);
                wf_json(['ok' => true, 'tested' => true]);
            } catch (Throwable $e) {
                wf_json(['ok' => true, 'tested' => false, 'detail' => $e->getMessage()]);
            }
        }

        case 'mail_sig_save': {
            need_post();
            $html = (string)($in['html'] ?? '');
            if (strlen($html) > 3 * 1024 * 1024) {
                wf_fail('too_large');
            }
            $db->prepare('INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)')->execute([wf_mail_sig_key($user), json_encode(['html' => $html], JSON_UNESCAPED_UNICODE)]);
            wf_json(['ok' => true]);
        }

        case 'mail_sync': {
            session_write_close();
            @set_time_limit(60);
            $r = wf_mail_sync($db, 20);
            $r['unread'] = (int)$db->query("SELECT COUNT(*) FROM mail_msgs WHERE folder = 'in' AND seen = 0 AND archived = 0 AND junk = 0")->fetchColumn();
            $r['inq_new'] = wf_inq_new();
            if (!$r['ok'] && ($r['error'] ?? '') === 'imap_not_configured') {
                wf_json(['ok' => true, 'new' => 0, 'unread' => $r['unread'], 'inq_new' => $r['inq_new'], 'not_configured' => true]);
            }
            wf_json(['ok' => true] + $r);
        }

        case 'mail_unread':
            wf_json(['ok' => true, 'unread' => (int)$db->query("SELECT COUNT(*) FROM mail_msgs WHERE folder = 'in' AND seen = 0 AND archived = 0 AND junk = 0")->fetchColumn(), 'inq_new' => wf_inq_new()]);

        case 'mail_list': {
            $folder = (string)($_GET['folder'] ?? 'in');
            $w = [];
            $p = [];
            if ($folder === 'in') {
                $w[] = "m.folder = 'in' AND m.archived = 0 AND m.junk = 0";
            } elseif ($folder === 'junk') {
                $w[] = "m.folder = 'in' AND m.archived = 0 AND m.junk = 1";
            } elseif ($folder === 'sent') {
                $w[] = "m.folder = 'sent' AND m.archived = 0";
            } elseif ($folder === 'archived') {
                $w[] = 'm.archived = 1';
            }
            if ($cid = (int)($_GET['customer_id'] ?? 0)) {
                $em = $db->prepare('SELECT lower(trim(email)) FROM customers WHERE id = ?');
                $em->execute([$cid]);
                $addr = (string)$em->fetchColumn();
                $w[] = '(m.customer_id = ?' . ($addr !== '' ? ' OR m.from_addr = ? OR m.to_json LIKE ?' : '') . ')';
                $p[] = $cid;
                if ($addr !== '') {
                    $p[] = $addr;
                    $p[] = '%"' . $addr . '"%';
                }
            }
            if ($oid = (int)($_GET['order_id'] ?? 0)) {
                $w[] = 'm.order_id = ?';
                $p[] = $oid;
            }
            if (($q = trim((string)($_GET['q'] ?? ''))) !== '') {
                $like = '%' . str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $q) . '%';
                $w[] = "(m.subject LIKE ? ESCAPE '\\' OR m.from_addr LIKE ? ESCAPE '\\' OR m.from_name LIKE ? ESCAPE '\\' OR m.to_json LIKE ? ESCAPE '\\' OR m.body_text LIKE ? ESCAPE '\\')";
                array_push($p, $like, $like, $like, $like, $like);
            }
            $off = max(0, (int)($_GET['offset'] ?? 0));
            $st = $db->prepare('SELECT m.id, m.folder, m.from_addr, m.from_name, m.to_json, m.subject, m.snippet, m.sent_at, m.seen, m.has_att, m.archived, m.customer_id, m.order_id, m.thread,' . (!empty($_GET['chat']) ? ' m.body_text,' : '') . '
                c.name AS customer_name, o.nr AS order_nr FROM mail_msgs m LEFT JOIN customers c ON c.id = m.customer_id LEFT JOIN orders o ON o.id = m.order_id'
                . ($w ? ' WHERE ' . implode(' AND ', $w) : '') . ' ORDER BY m.sent_at DESC, m.id DESC LIMIT 51 OFFSET ' . $off);
            $st->execute($p);
            $rows = $st->fetchAll();
            $more = count($rows) > 50;
            wf_json(['ok' => true, 'more' => $more, 'mails' => array_map(function ($r) {
                $r['to'] = json_decode((string)$r['to_json'], true) ?: [];
                if (array_key_exists('body_text', $r)) {
                    $r['text'] = wf_mail_own_text((string)$r['body_text']);
                    unset($r['body_text']);
                }
                unset($r['to_json']);
                return $r;
            }, array_slice($rows, 0, 50))]);
        }

        case 'mail_get': {
            $id = (int)($_GET['id'] ?? 0);
            $st = $db->prepare('SELECT m.*, c.name AS customer_name, c.email AS customer_email, o.nr AS order_nr, o.title AS order_title
                FROM mail_msgs m LEFT JOIN customers c ON c.id = m.customer_id LEFT JOIN orders o ON o.id = m.order_id WHERE m.id = ?');
            $st->execute([$id]);
            $m = $st->fetch();
            if (!$m) {
                wf_fail('not_found', 404);
            }
            if (!(int)$m['seen']) {
                $db->prepare('UPDATE mail_msgs SET seen = 1, seen_synced = 0 WHERE id = ?')->execute([$id]);
            }
            $safe = wf_mail_safe_html($db, $m, !empty($_GET['remote']));
            $at = $db->prepare('SELECT id, name, mime, size, inline FROM mail_atts WHERE msg_id = ? ORDER BY id');
            $at->execute([$id]);
            $th = $db->prepare('SELECT id, folder, from_addr, from_name, to_json, subject, snippet, sent_at, body_text, has_att FROM mail_msgs WHERE thread = ? AND thread <> "" ORDER BY sent_at, id');
            $th->execute([(string)$m['thread']]);
            unset($m['body_html']);
            $m['to'] = json_decode((string)$m['to_json'], true) ?: [];
            $m['cc'] = json_decode((string)$m['cc_json'], true) ?: [];
            unset($m['to_json'], $m['cc_json']);
            wf_json(['ok' => true, 'mail' => $m + ['html' => $safe['html'], 'blocked' => $safe['blocked']], 'atts' => $at->fetchAll(),
                'thread' => array_map(function ($r) {
                    $r['to'] = json_decode((string)$r['to_json'], true) ?: [];
                    $r['text'] = wf_mail_own_text((string)$r['body_text']);
                    unset($r['to_json'], $r['body_text']);
                    return $r;
                }, $th->fetchAll())]);
        }

        case 'mail_att': {
            $st = $db->prepare('SELECT * FROM mail_atts WHERE id = ?');
            $st->execute([(int)($_GET['id'] ?? 0)]);
            $a = $st->fetch();
            $path = $a ? wf_mail_dir() . basename((string)$a['stored_name']) : '';
            if (!$a || !is_file($path)) {
                wf_fail('not_found', 404);
            }
            session_write_close();
            $mime = (string)$a['mime'];
            $safeInline = preg_match('#^(image/(jpeg|png|gif|webp)|application/pdf)$#', $mime) && empty($_GET['dl']);
            header_remove('Content-Type');
            header('Content-Type: ' . ($safeInline ? $mime : 'application/octet-stream'));
            header('X-Content-Type-Options: nosniff');
            header("Content-Security-Policy: default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; sandbox");
            header('Content-Disposition: ' . ($safeInline ? 'inline' : 'attachment') . "; filename*=UTF-8''" . rawurlencode((string)$a['name']));
            header('Content-Length: ' . filesize($path));
            header('Cache-Control: private, max-age=3600');
            readfile($path);
            exit;
        }

        // Anhänge einer Mail als Dateien an einen Auftrag hängen
        case 'mail_att_to_order': {
            need_post();
            $oid = (int)($in['order_id'] ?? 0);
            $o = $db->prepare('SELECT id FROM orders WHERE id = ? AND deleted_at IS NULL');
            $o->execute([$oid]);
            if (!$o->fetchColumn()) {
                wf_fail('not_found', 404);
            }
            $ids = array_values(array_filter(array_map('intval', (array)($in['att_ids'] ?? []))));
            $msgs = [];
            if ($ids) {
                $q = $db->prepare('SELECT DISTINCT msg_id FROM mail_atts WHERE id IN (' . implode(',', array_fill(0, count($ids), '?')) . ')');
                $q->execute($ids);
                $msgs = array_map('intval', $q->fetchAll(PDO::FETCH_COLUMN));
            }
            $n = 0;
            foreach ($msgs as $mid) {
                $n += wf_mail_atts_to_order($db, $mid, $oid, $ids);
            }
            if ($n) {
                wf_touch();
            }
            wf_json(['ok' => true, 'added' => $n]);
        }

        // Mails löschen (am Server in den Papierkorb, hier entfernen); all_junk = alle aussortierten
        case 'mail_delete': {
            need_post();
            $ids = array_map('intval', (array)($in['ids'] ?? []));
            if (!empty($in['all_junk'])) {
                $ids = array_map('intval', $db->query("SELECT id FROM mail_msgs WHERE folder = 'in' AND junk = 1 AND archived = 0")->fetchAll(PDO::FETCH_COLUMN));
            }
            [$n, $warn] = wf_mail_delete($db, array_slice($ids, 0, 500));
            if ($n) {
                wf_touch();
            }
            wf_json(['ok' => true, 'deleted' => $n, 'warn' => $warn]);
        }

        // Mail aussortieren bzw. zurückholen; gilt künftig für alle Mails dieses Absenders
        case 'mail_junk': {
            need_post();
            $st = $db->prepare("SELECT id, from_addr FROM mail_msgs WHERE id = ? AND folder = 'in'");
            $st->execute([(int)($in['id'] ?? 0)]);
            $m = $st->fetch();
            if (!$m) {
                wf_fail('not_found', 404);
            }
            $junk = !empty($in['junk']) ? 1 : 0;
            $addr = mb_strtolower(trim((string)$m['from_addr']));
            if ($addr !== '' && !str_ends_with($addr, '@wunsch-fabrik.dk')) {
                $db->prepare('INSERT OR REPLACE INTO mail_senders (addr, rule) VALUES (?, ?)')->execute([$addr, $junk ? 'block' : 'allow']);
                $db->prepare("UPDATE mail_msgs SET junk = ? WHERE folder = 'in' AND lower(trim(from_addr)) = ?")->execute([$junk, $addr]);
            } else {
                $db->prepare('UPDATE mail_msgs SET junk = ? WHERE id = ?')->execute([$junk, (int)$m['id']]);
            }
            wf_touch();
            wf_json(['ok' => true, 'junk' => $junk]);
        }

        case 'mail_update': {
            need_post();
            $id = (int)($in['id'] ?? 0);
            $sets = [];
            $p = [];
            foreach (['archived', 'seen'] as $k) {
                if (isset($in[$k])) {
                    $sets[] = "$k = ?";
                    $p[] = $in[$k] ? 1 : 0;
                    if ($k === 'seen') {
                        $sets[] = 'seen_synced = 0';
                    }
                }
            }
            foreach (['customer_id', 'order_id'] as $k) {
                if (array_key_exists($k, $in)) {
                    $sets[] = "$k = ?";
                    $p[] = (int)$in[$k] ?: null;
                }
            }
            if ($sets) {
                $p[] = $id;
                $db->prepare('UPDATE mail_msgs SET ' . implode(', ', $sets) . ' WHERE id = ?')->execute($p);
                // Zuordnung gilt für den ganzen Gesprächsfaden
                if (array_key_exists('customer_id', $in) || array_key_exists('order_id', $in)) {
                    $t = $db->prepare('SELECT thread, customer_id, order_id FROM mail_msgs WHERE id = ?');
                    $t->execute([$id]);
                    if (($r = $t->fetch()) && $r['thread'] !== '') {
                        $db->prepare('UPDATE mail_msgs SET customer_id = ?, order_id = ? WHERE thread = ?')->execute([$r['customer_id'], $r['order_id'], $r['thread']]);
                    }
                }
            }
            wf_json(['ok' => true]);
        }

        case 'mail_translate': {
            need_post();
            $target = ['de' => 'DE', 'da' => 'DA', 'en' => 'EN-GB'][(string)($in['target'] ?? '')] ?? null;
            $html = (string)($in['html'] ?? '');
            // eine gespeicherte Mail: Inhalt hier laden (eingebettete Bilder machen den Text sonst zu groß)
            if (!empty($in['id'])) {
                $st = $db->prepare('SELECT * FROM mail_msgs WHERE id = ?');
                $st->execute([(int)$in['id']]);
                $m = $st->fetch();
                if (!$m) {
                    wf_fail('not_found', 404);
                }
                $html = wf_mail_safe_html($db, $m, !empty($in['remote']))['html'];
            }
            if (!$target || $html === '') {
                wf_fail('bad_input');
            }
            if (wf_deepl_key() === '') {
                wf_fail('deepl_missing');
            }
            $r = wf_translate_html_parts($html, $target);
            if ($r === null) {
                wf_fail('translate_failed', 502, ['detail' => (string)($GLOBALS['wf_translate_err'] ?? '')]);
            }
            wf_json(['ok' => true, 'html' => $r['html'], 'same' => $r['changed'] === 0]);
        }

        case 'mail_send': {
            need_post();
            session_write_close();
            @set_time_limit(90);
            $d = json_decode((string)($_POST['data'] ?? ''), true);
            if (!is_array($d)) {
                wf_fail('bad_input');
            }
            $parse = function ($v): array {
                $out = [];
                foreach (wf_mail_addrs(is_array($v) ? implode(',', $v) : (string)$v) as $a) {
                    if (!wf_email_ok($a['addr'])) {
                        wf_fail('mail_bad_addr', 400, ['detail' => $a['addr']]);
                    }
                    $out[] = $a;
                }
                return $out;
            };
            $to = $parse($d['to'] ?? '');
            $cc = $parse($d['cc'] ?? '');
            $bcc = $parse($d['bcc'] ?? '');
            if (!$to) {
                wf_fail('mail_no_to');
            }
            if (count($to) + count($cc) + count($bcc) > 30) {
                wf_fail('mail_too_many');
            }
            $subject = mb_substr(trim((string)($d['subject'] ?? '')), 0, 300);
            $html = (string)($d['html'] ?? '');
            if (strlen($html) > 15 * 1024 * 1024) {
                wf_fail('too_large');
            }
            // Bezug: Antwort (In-Reply-To/References) bzw. Weiterleitung (Anhänge übernehmen)
            $irt = '';
            $refs = [];
            if ($rid = (int)($d['reply_id'] ?? 0)) {
                $o = $db->prepare('SELECT message_id, refs FROM mail_msgs WHERE id = ?');
                $o->execute([$rid]);
                if ($r = $o->fetch()) {
                    $irt = (string)$r['message_id'];
                    $refs = array_values(array_filter(array_merge(preg_split('/\s+/', (string)$r['refs']) ?: [], [$irt])));
                }
            }
            $files = [];
            $total = 0;
            $dir = wf_mail_dir();
            foreach (array_slice(array_map('intval', (array)($d['fwd_atts'] ?? [])), 0, 30) as $aid) {
                $a = $db->prepare('SELECT name, mime, stored_name FROM mail_atts WHERE id = ?');
                $a->execute([$aid]);
                if ($r = $a->fetch()) {
                    $data = (string)@file_get_contents($dir . basename((string)$r['stored_name']));
                    $total += strlen($data);
                    $files[] = ['name' => $r['name'], 'mime' => $r['mime'], 'data' => $data];
                }
            }
            // Dateien aus Auftrag/Rechnung (z. B. Motiv, PDF) – gleiche Prüfung wie beim Herunterladen
            foreach (array_slice(array_map('intval', (array)($d['order_files'] ?? [])), 0, 20) as $fid) {
                $f = $db->prepare('SELECT original_name, mime, stored_name FROM order_files WHERE id = ?');
                $f->execute([$fid]);
                if ($r = $f->fetch()) {
                    $data = (string)@file_get_contents($dir . basename((string)$r['stored_name']));
                    $total += strlen($data);
                    $files[] = ['name' => $r['original_name'], 'mime' => $r['mime'], 'data' => $data];
                }
            }
            $up = $_FILES['files'] ?? null;
            if ($up && is_array($up['name'])) {
                foreach ($up['name'] as $i => $nm) {
                    if (($up['error'][$i] ?? 1) !== UPLOAD_ERR_OK || !is_uploaded_file($up['tmp_name'][$i])) {
                        wf_fail('upload_failed');
                    }
                    $data = (string)file_get_contents($up['tmp_name'][$i]);
                    $total += strlen($data);
                    $mime = (new finfo(FILEINFO_MIME_TYPE))->buffer($data) ?: 'application/octet-stream';
                    $files[] = ['name' => mb_substr(preg_replace('/[\/\\\\\x00-\x1f]/u', '_', basename((string)$nm)) ?? 'datei', 0, 180), 'mime' => $mime, 'data' => $data];
                }
            }
            if ($total + strlen($html) > 24 * 1024 * 1024) {
                wf_fail('mail_too_big');
            }
            $from = wf_mail_from();
            if (!wf_email_ok($from['addr'])) {
                wf_fail('mail_no_from');
            }
            [$raw, $msgId] = wf_mail_build($from, $to, $cc, $subject, $html, $files, $irt, $refs);
            $rcpts = array_values(array_unique(array_map(fn($a) => wf_email_ascii($a['addr']), array_merge($to, $cc, $bcc))));
            if (!wf_mail_transport(wf_email_ascii($from['addr']), $rcpts, $raw)) {
                wf_fail('mail_send_failed', 502, ['detail' => (string)($GLOBALS['wf_mail_err'] ?? '')]);
            }
            // Kopie in „Gesendet“ am Server (damit Handy/Webmail sie auch sehen); Fehler dabei ändern nichts am Versand
            $copied = false;
            if ($c = wf_imap_cfg()) {
                try {
                    $im = new WfImap($c);
                    $st = json_decode((string)($db->query("SELECT value FROM meta WHERE key = 'mail_state'")->fetchColumn() ?: '{}'), true) ?: [];
                    $box = (string)($st['sent_box'] ?? '') ?: $im->sentFolder();
                    $copied = $box !== '' && $im->append($box, $raw);
                } catch (Throwable $e) {
                    $copied = false;
                }
            }
            $id = wf_mail_store($db, $raw, 'sent', null, true, false, (string)$user['name']);
            if ($id) {
                $cust = (int)($d['customer_id'] ?? 0) ?: null;
                $ord = (int)($d['order_id'] ?? 0) ?: null;
                if ($cust || $ord) {
                    $db->prepare('UPDATE mail_msgs SET customer_id = COALESCE(?, customer_id), order_id = COALESCE(?, order_id) WHERE id = ?')->execute([$cust, $ord, $id]);
                }
                if ($ord) {
                    $db->prepare('INSERT INTO status_log (order_id, user_name, what) VALUES (?,?,?)')->execute([$ord, $user['name'], 'mail:postfach|' . implode(', ', array_column($to, 'addr'))]);
                }
            }
            // Antwort auf eine Website-Anfrage: Anfrage gilt als „in Bearbeitung“ (ohne zusätzliche Standardmail)
            if (($inqId = (int)($d['inquiry_id'] ?? 0)) && ($site = wf_events_site_db())) {
                try {
                    $site->prepare("UPDATE inquiries SET status = 'in_progress' WHERE id = ? AND status = 'new'")->execute([$inqId]);
                } catch (Throwable $e) {
                    // Status bleibt, die Mail ist trotzdem raus
                }
            }
            wf_json(['ok' => true, 'id' => $id, 'copied' => $copied, 'message_id' => $msgId]);
        }

        // Benachrichtigungen für die Handy-App: alles nach dem mitgeschickten Stand
        case 'app_events':
            wf_json(['ok' => true] + wf_events($db, (string)($_GET['cursor'] ?? ''), (string)$user['name']));

        // eine Mail für die Handy-App (nur Text, Anhänge als Namen; zum Öffnen aus der Benachrichtigung)
        case 'app_mail': {
            $st = $db->prepare('SELECT m.id, m.folder, m.from_addr, m.from_name, m.to_json, m.subject, m.sent_at, m.body_text, m.order_id, m.customer_id, c.name AS customer_name, c.phone AS customer_phone, o.nr AS order_nr
                FROM mail_msgs m LEFT JOIN customers c ON c.id = m.customer_id LEFT JOIN orders o ON o.id = m.order_id WHERE m.id = ?');
            $st->execute([(int)($_GET['id'] ?? 0)]);
            $m = $st->fetch();
            if (!$m) {
                wf_fail('not_found', 404);
            }
            $a = $db->prepare('SELECT name, size FROM mail_atts WHERE msg_id = ? AND inline = 0 ORDER BY id');
            $a->execute([(int)$m['id']]);
            $m['to'] = json_decode((string)$m['to_json'], true) ?: [];
            unset($m['to_json']);
            $m['body_text'] = mb_substr((string)$m['body_text'], 0, 20000);
            wf_json(['ok' => true, 'mail' => $m, 'atts' => $a->fetchAll()]);
        }

        // Offene Anfragen der Webseite automatisch als Aufträge (Status „Angefragt“) übernehmen – je Anfrage nur einmal
        case 'inquiries_import': {
            need_post();
            $site = wf_events_site_db();
            if (!$site) {
                wf_json(['ok' => true, 'imported' => 0, 'site' => false]);
            }
            wf_inq_link_table($db);
            $rows = $site->query("SELECT * FROM inquiries WHERE status IN ('new', 'in_progress') ORDER BY created_at")->fetchAll();
            $done = array_flip(array_map('intval', $db->query('SELECT inquiry_id FROM inquiry_orders')->fetchAll(PDO::FETCH_COLUMN)));
            $made = 0;
            $list = [];
            foreach ($rows as $q) {
                $qid = (int)$q['id'];
                if (isset($done[$qid])) {
                    continue;
                }
                $db->beginTransaction();
                try {
                    // Kunde über die Mailadresse finden, sonst anlegen
                    $email = mb_strtolower(trim((string)$q['email']));
                    $cid = 0;
                    if ($email !== '') {
                        $c = $db->prepare('SELECT id FROM customers WHERE lower(trim(email)) = ? AND anonymized_at IS NULL ORDER BY id DESC LIMIT 1');
                        $c->execute([$email]);
                        $cid = (int)$c->fetchColumn();
                    }
                    $lang = in_array($q['lang'] ?? 'de', ['de', 'da', 'en'], true) ? $q['lang'] : 'de';
                    if (!$cid) {
                        $db->prepare('INSERT INTO customers (name, email, phone, currency, country) VALUES (?,?,?,?,?)')
                           ->execute([mb_substr(trim((string)$q['name']) ?: $email, 0, 200), $email, mb_substr(trim((string)($q['phone'] ?? '')), 0, 60), $lang === 'de' ? 'EUR' : 'DKK', $lang === 'de' ? 'DE' : 'DK']);
                        $cid = (int)$db->lastInsertId();
                    }
                    $cur = (string)$db->query('SELECT currency FROM customers WHERE id = ' . $cid)->fetchColumn() ?: 'DKK';
                    if (!in_array($cur, wf_cfg('currencies'), true)) {
                        $cur = 'DKK';
                    }
                    // Bestellung aus dem Webshop: Firma, Adresse, CVR/USt-IdNr. beim Kunden ergänzen, wo dort noch nichts steht
                    $shopLines = !empty($q['shop_items']) ? (json_decode((string)$q['shop_items'], true) ?: []) : [];
                    if ($shopLines) {
                        $cc = $db->prepare('SELECT company, address, vat_id, country, is_business FROM customers WHERE id = ?');
                        $cc->execute([$cid]);
                        $cr = $cc->fetch() ?: [];
                        $country = preg_match('/^[A-Z]{2}$/', (string)($q['country'] ?? '')) ? $q['country'] : ($cr['country'] ?? 'DK');
                        $db->prepare('UPDATE customers SET company = ?, address = ?, vat_id = ?, country = ?, is_business = ? WHERE id = ?')->execute([
                            ($cr['company'] ?? '') !== '' ? $cr['company'] : mb_substr(trim((string)($q['company'] ?? '')), 0, 200),
                            ($cr['address'] ?? '') !== '' ? $cr['address'] : mb_substr(trim((string)($q['address'] ?? '')), 0, 500),
                            ($cr['vat_id'] ?? '') !== '' ? $cr['vat_id'] : mb_substr(trim((string)($q['vat_id'] ?? '')), 0, 40),
                            ($cr['address'] ?? '') !== '' ? ($cr['country'] ?? 'DK') : $country,
                            (int)($cr['is_business'] ?? 0) || trim((string)($q['company'] ?? '')) !== '' ? 1 : 0, $cid]);
                    }
                    $k = !empty($q['konfig']) ? json_decode((string)$q['konfig'], true) : null;
                    $prod = trim((string)($q['product'] ?? ''));
                    $title = $k && !empty($k['product_name']) ? $k['product_name'] . ($k['tech_name'] ?? '' ? ' – ' . $k['tech_name'] : '') : ($prod !== '' ? $prod : 'Anfrage');
                    $qty = max(1, min(1000000, (int)preg_replace('/\D/', '', (string)($q['qty'] ?? '')) ?: 1));
                    $due = preg_match('/^\d{4}-\d{2}-\d{2}$/', (string)($q['wish_date'] ?? '')) ? $q['wish_date'] : null;
                    $note = 'Aus Website-Anfrage #' . $qid . ' vom ' . date('d.m.Y', strtotime((string)$q['created_at']))
                        . ($q['phone'] ?? '' ? "\nTelefon: " . $q['phone'] : '') . ($q['file_name'] ?? '' ? "\nDatei vom Kunden: " . $q['file_name'] : '');
                    $items = [];
                    $sum = 0;
                    if ($shopLines) {
                        // Shop-Preise sind Preise in kr: bei Kunden in Euro trotzdem in DKK anlegen, damit die Beträge stimmen
                        $cur = 'DKK';
                        [$items, $qty] = wf_shop_order_items($db, $shopLines);
                        // Produktpreise sind netto; bei Privatkunden (DK/EU) rechnet die App mit Preisen inkl. Moms –
                        // dann wie im Shop angezeigt mit 25 % Moms übernehmen, damit der Auftrag dem Shop-Betrag entspricht
                        $cs = $db->prepare('SELECT country, is_business, vat_id FROM customers WHERE id = ?');
                        $cs->execute([$cid]);
                        $crow = $cs->fetch() ?: [];
                        $gross = wf_default_incl(wf_scheme_auto(wf_company(), $crow), $crow) === 1;
                        $lineNotes = [];
                        foreach ($items as &$it) {
                            if ($gross) {
                                $it['price'] = round($it['price'] * 1.25, 2);
                            }
                            $it['processes'] = clean_procs($db, $it['processes']);
                            if ($it['_note'] !== '') {
                                $lineNotes[] = $it['name'] . ': ' . $it['_note'];
                            }
                            unset($it['_note']);
                            $sum = round($sum + $it['qty'] * $it['price'], 2);
                        }
                        unset($it);
                        // Bestand der fertigen Ware herunterzählen (nicht unter 0)
                        $dec = $db->prepare('UPDATE products SET shop_stock = MAX(0, shop_stock - ?) WHERE id = ? AND shop_stock IS NOT NULL');
                        foreach ($items as $it) {
                            $dec->execute([(int)$it['qty'], (int)$it['product_id']]);
                        }
                        $qty = max(1, $qty);
                        $title = count($items) === 1 ? $items[0]['name'] : 'Webshop-Bestellung (' . count($items) . ' Artikel)';
                        $prod = implode(', ', array_column($items, 'name'));
                        $note = 'Aus Webshop-Bestellung #' . $qid . ' vom ' . date('d.m.Y', strtotime((string)$q['created_at']))
                            . ($q['phone'] ?? '' ? "\nTelefon: " . $q['phone'] : '')
                            . (($q['delivery'] ?? '') === 'pickup' ? "\nLieferung: Abholung in Vilsbæk" : "\nLieferung: Versand")
                            . ($lineNotes ? "\n\nWünsche zu den Artikeln:\n" . implode("\n", $lineNotes) : '')
                            . ($q['file_name'] ?? '' ? "\nDatei vom Kunden: " . $q['file_name'] : '');
                    }
                    $nr = wf_next_order_nr($db);
                    $db->prepare('INSERT INTO orders (nr, customer_id, title, description, article, qty, price, deposit, currency, pay_status, status, due_date, worker_id, notes, items, created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
                       ->execute([$nr, $cid, mb_substr($title, 0, 200), mb_substr((string)($q['message'] ?? ''), 0, 5000), $prod !== '' ? mb_substr($prod, 0, 300) : '', $qty, $sum, 0, $cur, 'open', 'inquiry', $due, 1, mb_substr($note, 0, 5000), json_encode($items, JSON_UNESCAPED_UNICODE), $user['id'] ?: null]);
                    $oid = (int)$db->lastInsertId();
                    log_order($db, $oid, ['name' => 'Webseite'], 'created');
                    wf_inq_attach_files($db, $q, $oid);
                    $db->prepare('INSERT INTO inquiry_orders (inquiry_id, order_id) VALUES (?,?)')->execute([$qid, $oid]);
                    // Gutscheincode aus dem Shop-Feld oder irgendwo in der Nachricht
                    try { wf_voucher_apply($db, $oid, trim((string)($q['voucher_code'] ?? '') . "\n" . (string)($q['message'] ?? '')), $shopLines ? 'Webshop' : 'Website-Anfrage'); } catch (Throwable $e) { error_log('voucher inquiry: ' . $e->getMessage()); }
                    $db->commit();
                    $made++;
                    $list[] = ['id' => $oid, 'nr' => $nr, 'title' => mb_substr($title, 0, 200), 'name' => (string)$q['name'], 'shop' => (bool)$shopLines];
                } catch (Throwable $e) {
                    $db->rollBack();
                    error_log('auftraege inquiries_import #' . $qid . ': ' . $e->getMessage());
                }
            }
            // Dateien für schon übernommene Anfragen der letzten 30 Tage nachtragen (z. B. Anhang erst jetzt im Postfach)
            $files = 0;
            $byId = [];
            foreach ($site->query('SELECT * FROM inquiries WHERE created_at > (NOW() - INTERVAL 30 DAY)')->fetchAll() as $q) {
                $byId[(int)$q['id']] = $q;
            }
            if ($byId) {
                $links = $db->query('SELECT io.inquiry_id, io.order_id FROM inquiry_orders io JOIN orders o ON o.id = io.order_id WHERE o.deleted_at IS NULL')->fetchAll();
                foreach ($links as $l) {
                    if (isset($byId[(int)$l['inquiry_id']])) {
                        try {
                            $files += wf_inq_attach_files($db, $byId[(int)$l['inquiry_id']], (int)$l['order_id']);
                        } catch (Throwable $e) {
                            error_log('auftraege inquiry files #' . $l['inquiry_id'] . ': ' . $e->getMessage());
                        }
                    }
                }
            }
            if ($made || $files) {
                wf_touch();
            }
            wf_json(['ok' => true, 'imported' => $made, 'orders' => $list, 'files' => $files, 'site' => true]);
        }

        // eine Anfrage von der Webseite (zum Öffnen aus der Benachrichtigung)
        // Newsletter beim Kunden: Status (GET) bzw. Einladung mit Bestätigungsmail in seiner Sprache (POST)
        case 'customer_newsletter': {
            $st = $db->prepare('SELECT id, name, email, country, doc_lang, nl_optout FROM customers WHERE id = ? AND anonymized_at IS NULL');
            $st->execute([(int)($_GET['id'] ?? $in['id'] ?? 0)]);
            $c = $st->fetch();
            if (!$c) {
                wf_fail('not_found', 404);
            }
            $site = wf_events_site_db();
            $lib = dirname((string)(getenv('WF_SITE_DB_CONFIG') ?: dirname(__DIR__) . '/db_config.php')) . '/newsletter_lib.php';
            if (!$site || !is_file($lib)) {
                wf_json(['ok' => true, 'available' => false]);
            }
            require_once $lib;
            $lang = wf_nl_cust_lang($c['country'], $c['doc_lang']);
            $email = mb_strtolower(trim((string)$c['email']));
            if ($_SERVER['REQUEST_METHOD'] === 'POST') {
                $m = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);
                $m->set_charset('utf8mb4');
                $r = wf_nl_subscribe($m, $email, (string)$c['name'], $lang, 'auftraege');
                if (!$r['ok']) {
                    wf_fail('bad_email');
                }
            }
            $status = null;
            if ($email !== '') {
                try {
                    $q = $site->prepare('SELECT status FROM newsletter_subscribers WHERE email = ?');
                    $q->execute([$email]);
                    $status = $q->fetchColumn() ?: null;
                } catch (Throwable $e) {
                    $status = null;   // Tabelle gibt es erst nach dem ersten Aufruf der Webseite
                }
            }
            wf_json(['ok' => true, 'available' => true, 'status' => $status, 'optout' => (bool)(int)$c['nl_optout'], 'lang' => $lang, 'has_email' => $email !== '']);
        }

        case 'app_inquiry': {
            $site = wf_events_site_db();
            if (!$site) {
                wf_fail('no_site_db', 404);
            }
            $q = $site->prepare('SELECT * FROM inquiries WHERE id = ?');
            $q->execute([(int)($_GET['id'] ?? 0)]);
            $r = $q->fetch();
            if (!$r) {
                wf_fail('not_found', 404);
            }
            // Auswahl aus dem Vorschau-Tool der Webseite (falls vorhanden)
            $out = array_intersect_key($r, array_flip(['id', 'created_at', 'name', 'email', 'phone', 'product', 'qty', 'wish_date', 'message', 'file_name', 'lang', 'status']));
            $out['konfig'] = !empty($r['konfig']) ? json_decode((string)$r['konfig'], true) : null;
            $out['has_preview'] = !empty($r['preview_file']) && is_file(wf_inquiry_file_dir() . basename((string)$r['preview_file']));
            $out['has_logo'] = !empty($r['logo_file']) && is_file(wf_inquiry_file_dir() . basename((string)$r['logo_file']));
            $out['logo_name'] = $r['logo_name'] ?? null;
            $out['logo_ext'] = !empty($r['logo_file']) ? pathinfo((string)$r['logo_file'], PATHINFO_EXTENSION) : null;
            wf_inq_link_table($db);
            $lo = $db->prepare('SELECT io.order_id FROM inquiry_orders io JOIN orders o ON o.id = io.order_id WHERE io.inquiry_id = ? AND o.deleted_at IS NULL');
            $lo->execute([(int)$r['id']]);
            $out['order_id'] = ($x = $lo->fetchColumn()) ? (int)$x : null;
            // Dateien des Kunden: liegen am Auftrag (beim Öffnen fehlende aus Formular/Postfach nachtragen)
            $out['files'] = [];
            if ($out['order_id']) {
                try {
                    wf_inq_attach_files($db, $r, $out['order_id']);
                } catch (Throwable $e) {
                    error_log('auftraege inquiry files #' . $r['id'] . ': ' . $e->getMessage());
                }
                $fs = $db->prepare('SELECT id, original_name, mime FROM order_files WHERE order_id = ? ORDER BY id');
                $fs->execute([$out['order_id']]);
                $out['files'] = $fs->fetchAll();
            }
            // Wenn nichts gefunden: sagen, woran es liegt (Postfach nicht eingerichtet, Mail nicht da, zu groß …)
            if (!$out['files'] && !empty($r['file_name'])) {
                $em = '%' . str_replace(['%', '_'], ['\\%', '\\_'], mb_strtolower(trim((string)$r['email']))) . '%';
                $hit = $db->prepare("SELECT COUNT(*) AS n, SUM(too_large) AS big, SUM(has_att) AS att FROM mail_msgs WHERE lower(body_text) LIKE ? ESCAPE '\\' OR lower(from_addr) LIKE ? ESCAPE '\\'");
                $hit->execute([$em, $em]);
                $h = $hit->fetch();
                $out['mail_check'] = [
                    'configured' => (bool)wf_imap_cfg(),
                    'inbox' => (int)$db->query("SELECT COUNT(*) FROM mail_msgs WHERE folder = 'in'")->fetchColumn(),
                    'since' => (string)$db->query("SELECT MIN(sent_at) FROM mail_msgs WHERE folder = 'in'")->fetchColumn(),
                    'last_sync' => (string)$db->query("SELECT value FROM meta WHERE key = 'mail_sync_last'")->fetchColumn(),
                    'found' => (int)$h['n'], 'with_att' => (int)$h['att'], 'too_large' => (int)$h['big'],
                ];
            }
            wf_json(['ok' => true, 'inquiry' => $out]);
        }

        // Vorschaubild oder Logo einer Anfrage aus dem Vorschau-Tool
        case 'inquiry_file': {
            $site = wf_events_site_db();
            if (!$site) {
                wf_fail('no_site_db', 404);
            }
            $which = ($_GET['f'] ?? '') === 'logo' ? 'logo' : 'preview';
            $q = $site->prepare('SELECT preview_file, logo_file, logo_name FROM inquiries WHERE id = ?');
            $q->execute([(int)($_GET['id'] ?? 0)]);
            $r = $q->fetch();
            $file = $r ? (string)($r[$which . '_file'] ?? '') : '';
            $path = $file !== '' && preg_match('/^[0-9a-f]{24}\.(jpg|png|svg)$/', $file) ? wf_inquiry_file_dir() . $file : '';
            if ($path === '' || !is_file($path)) {
                wf_fail('not_found', 404);
            }
            session_write_close();
            $ext = pathinfo($file, PATHINFO_EXTENSION);
            $mime = ['jpg' => 'image/jpeg', 'png' => 'image/png', 'svg' => 'image/svg+xml'][$ext];
            $inline = $ext !== 'svg' && empty($_GET['dl']);
            $name = $which === 'logo' ? (string)($r['logo_name'] ?: 'logo.' . $ext) : 'vorschau-anfrage-' . (int)$_GET['id'] . '.' . $ext;
            header_remove('Content-Type');
            header('Content-Type: ' . ($inline ? $mime : 'application/octet-stream'));
            header('X-Content-Type-Options: nosniff');
            header("Content-Security-Policy: default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; sandbox");
            header('Content-Disposition: ' . ($inline ? 'inline' : 'attachment') . "; filename*=UTF-8''" . rawurlencode($name));
            header('Content-Length: ' . filesize($path));
            header('Cache-Control: private, max-age=3600');
            readfile($path);
            exit;
        }

        // Produktdaten zu einem Barcode aus offenen Datenbanken (nur Vorschlag, gespeichert wird nichts am Produkt)
        case 'barcode_lookup': {
            $code = preg_replace('/\D/', '', (string)($_GET['code'] ?? ''));
            if (!wf_gtin_valid($code)) {
                wf_fail('barcode_format');
            }
            wf_json(['ok' => true] + wf_gtin_lookup($db, $code));
        }

        // alle Artikelnummern, die nicht ins Schema passen, neu vergeben (Knopf bei den Produkten)
        case 'sku_convert': {
            need_post();
            $db->beginTransaction();
            $n = wf_sku_convert_all($db);
            $db->commit();
            wf_json(['ok' => true, 'changed' => $n]);
        }

        // ---------- Versand: Kartons und Paket je Auftrag ----------
        case 'cartons':
            wf_json(['ok' => true, 'cartons' => wf_cartons($db)]);

        case 'carton_save': {
            need_post();
            $name = s($in, 'name', 60);
            $l = cm_to_mm($in['len_cm'] ?? 0); $w = cm_to_mm($in['wid_cm'] ?? 0); $hh = cm_to_mm($in['hgt_cm'] ?? 0);
            if ($name === '' || !$l || !$w || !$hh) {
                wf_fail('carton_incomplete');
            }
            $vals = [$name, $l, $w, $hh, grams($in['weight_g'] ?? 0), (int)round(max(0, min(1000, (float)str_replace(',', '.', (string)($in['max_kg'] ?? 0)))) * 1000), !isset($in['active']) || !empty($in['active']) ? 1 : 0];
            $id = (int)($in['id'] ?? 0);
            if ($id) {
                $db->prepare('UPDATE cartons SET name=?, len_mm=?, wid_mm=?, hgt_mm=?, weight_g=?, max_g=?, active=? WHERE id = ?')->execute([...$vals, $id]);
            } else {
                $db->prepare('INSERT INTO cartons (name, len_mm, wid_mm, hgt_mm, weight_g, max_g, active) VALUES (?,?,?,?,?,?,?)')->execute($vals);
                $id = (int)$db->lastInsertId();
            }
            wf_touch();
            wf_json(['ok' => true, 'id' => $id]);
        }

        case 'carton_delete': {
            need_post();
            $id = (int)($in['id'] ?? 0);
            $db->prepare('UPDATE orders SET carton_id = NULL WHERE carton_id = ?')->execute([$id]);
            $db->prepare('DELETE FROM cartons WHERE id = ?')->execute([$id]);
            wf_touch();
            wf_json(['ok' => true]);
        }

        // Karton für einen Auftrag von Hand wählen (0 = automatischer Vorschlag)
        case 'order_carton': {
            need_post();
            $oid = (int)($in['id'] ?? 0);
            $cid = (int)($in['carton_id'] ?? 0) ?: null;
            $db->prepare('UPDATE orders SET carton_id = ? WHERE id = ?')->execute([$cid, $oid]);
            wf_touch();
            wf_json(['ok' => true, 'package' => wf_package($db, order_row($db, $oid))]);
        }

        case 'catalog_import': {
            need_post();
            wf_json(['ok' => true] + wf_catalog_import($db));
        }

        // Preisvorschlag aus Marktpreisen (Endkunde DK, inkl. Moms)
        case 'price_suggest':
            $er = wf_rate('EUR');
            wf_json(['ok' => true, 'suggest' => wf_price_suggest(mb_substr((string)($_GET['name'] ?? ''), 0, 300), $er ? (float)$er['rate'] : 7.46038)]);

        // ---------- Webshop ----------
        case 'shop_info':
            wf_json(['ok' => true, 'published' => wf_shop_published(), 'count' => (int)$db->query('SELECT COUNT(*) FROM products WHERE shop = 1 AND active = 1')->fetchColumn(),
                'no_price' => (int)$db->query('SELECT COUNT(*) FROM products WHERE shop = 1 AND active = 1 AND price <= 0')->fetchColumn(),
                'translate' => wf_deepl_key() !== '']);

        case 'shop_publish': {
            need_post();
            if (!wf_shop_set_published(!empty($in['published']))) {
                wf_fail('no_site_db', 404);
            }
            wf_json(['ok' => true, 'published' => wf_shop_published()]);
        }

        // Shop-Texte auf Dänisch/Englisch vorschlagen (DeepL), ohne zu speichern
        case 'shop_translate': {
            need_post();
            if (wf_deepl_key() === '') {
                wf_fail('no_translate_key');
            }
            $de = wf_shop_texts_clean(['de' => ['name' => $in['name'] ?? '', 'desc' => $in['desc'] ?? '']]);
            $tr = wf_shop_fill_translations($de, (string)($in['name'] ?? ''));
            wf_json(['ok' => true, 'texts' => $tr]);
        }

        // ---------- Produkt-Kategorien (Kategorie > Unterkategorie) ----------
        case 'categories':
            wf_json(['ok' => true, 'categories' => $db->query('SELECT * FROM product_categories ORDER BY sort, name COLLATE NOCASE')->fetchAll()]);

        case 'category_save': {
            need_post();
            $name = s($in, 'name', 80);
            if ($name === '') {
                wf_fail('name_required');
            }
            $id = (int)($in['id'] ?? 0);
            $parent = (int)($in['parent_id'] ?? 0) ?: null;
            if ($parent !== null) {
                // nur zwei Ebenen: Elternteil muss eine Hauptkategorie sein
                $pc = $db->prepare('SELECT parent_id FROM product_categories WHERE id = ?');
                $pc->execute([$parent]);
                $row = $pc->fetch();
                if (!$row || $row['parent_id'] !== null || $parent === $id) {
                    wf_fail('bad_category');
                }
            }
            if ($id) {
                $db->prepare('UPDATE product_categories SET name = ? WHERE id = ?')->execute([$name, $id]);
            } else {
                $db->prepare('INSERT INTO product_categories (parent_id, name) VALUES (?, ?)')->execute([$parent, $name]);
                $id = (int)$db->lastInsertId();
            }
            wf_shop_cat_translate($db, $id, $name);   // Kategorienamen für den Shop auf Dänisch/Englisch
            wf_touch();
            wf_json(['ok' => true, 'id' => $id]);
        }

        // Löschen: Unterkategorien gehen mit, Produkte bleiben (ohne Kategorie)
        case 'category_delete': {
            need_post();
            $id = (int)($in['id'] ?? 0);
            $db->beginTransaction();
            $db->prepare('UPDATE products SET category_id = NULL WHERE category_id = ? OR category_id IN (SELECT id FROM product_categories WHERE parent_id = ?)')->execute([$id, $id]);
            $db->prepare('DELETE FROM product_categories WHERE parent_id = ?')->execute([$id]);
            $db->prepare('DELETE FROM product_categories WHERE id = ?')->execute([$id]);
            $db->commit();
            wf_touch();
            wf_json(['ok' => true]);
        }

        case 'product_delete': {
            need_post();
            $pid = (int)($in['id'] ?? 0);
            $im = $db->prepare('SELECT stored_name FROM product_images WHERE product_id = ?');
            $im->execute([$pid]);
            foreach ($im->fetchAll(PDO::FETCH_COLUMN) as $sn) {
                remove_upload($sn);
            }
            $db->prepare('DELETE FROM product_images WHERE product_id = ?')->execute([$pid]);
            $db->prepare('DELETE FROM products WHERE id = ?')->execute([$pid]);
            wf_json(['ok' => true]);
        }

        case 'company_lookup': {
            $country = (string)($_GET['country'] ?? 'DK');
            if (!isset(wf_countries()[$country])) {
                wf_fail('bad_country');
            }
            $r = wf_company_lookup($country, (string)($_GET['number'] ?? ''));
            if ($r === null) {
                wf_fail('lookup_unavailable', 503);
            }
            if (($r['valid'] ?? true) === false || ($r['name'] ?? '') === '') {
                wf_fail('lookup_not_found', 404);
            }
            wf_json(['ok' => true] + $r);
        }

        case 'order_delete':
        case 'order_restore': {
            need_post();
            $id = (int)($in['id'] ?? 0);
            order_row($db, $id);
            $db->prepare('UPDATE orders SET deleted_at = ' . ($a === 'order_delete' ? "datetime('now')" : 'NULL') . ' WHERE id = ?')->execute([$id]);
            log_order($db, $id, $user, $a === 'order_delete' ? 'deleted' : 'restored');
            wf_touch();
            wf_json(['ok' => true]);
        }

        // ---------- Kunden ----------
        case 'customers': {
            $q = trim((string)($_GET['q'] ?? ''));
            $like = '%' . str_replace(['%', '_'], ['\\%', '\\_'], $q) . '%';
            $st = $db->prepare("SELECT c.id, c.name, c.company, c.email, c.phone, c.currency, c.country, c.vat_id, c.is_business,
                                  (SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.id AND o.deleted_at IS NULL) AS order_count
                                FROM customers c
                                WHERE c.anonymized_at IS NULL AND (? = '' OR c.name LIKE ? ESCAPE '\\' OR c.company LIKE ? ESCAPE '\\' OR c.email LIKE ? ESCAPE '\\' OR c.phone LIKE ? ESCAPE '\\')
                                ORDER BY c.name COLLATE NOCASE LIMIT 300");
            $st->execute([$q, $like, $like, $like, $like]);
            wf_json(['ok' => true, 'customers' => $st->fetchAll()]);
        }

        case 'customer': {
            $id = (int)($_GET['id'] ?? 0);
            $st = $db->prepare('SELECT * FROM customers WHERE id = ?');
            $st->execute([$id]);
            $c = $st->fetch();
            if (!$c) {
                wf_fail('not_found', 404);
            }
            $o = $db->prepare('SELECT id, nr, title, qty, price, deposit, currency, status, pay_status, due_date FROM orders WHERE customer_id = ? AND deleted_at IS NULL ORDER BY id DESC');
            $o->execute([$id]);
            $c['orders'] = $o->fetchAll();
            $iv = $db->prepare('SELECT id, type, status, number, issue_date, due_date, currency, total FROM invoices WHERE customer_id = ? ORDER BY COALESCE(number, 1e12) DESC, id DESC');
            $iv->execute([$id]);
            $c['invoices'] = $iv->fetchAll();
            $c['final_invoices'] = count(array_filter($c['invoices'], fn($x) => $x['status'] === 'final'));
            wf_json(['ok' => true, 'customer' => $c]);
        }

        case 'customer_save': {
            need_post();
            $id = (int)($in['id'] ?? 0);
            $name = s($in, 'name', 200);
            if ($name === '') {
                wf_fail('name_required');
            }
            $email = s($in, 'email', 200);
            if ($email !== '' && !wf_email_ok($email)) {
                wf_fail('bad_email', 400, ['detail' => $email]);
            }
            $cur = s($in, 'currency', 3) ?: 'DKK';
            if (!in_array($cur, wf_cfg('currencies'), true)) {
                wf_fail('bad_currency');
            }
            $country = s($in, 'country', 2) ?: 'DK';
            if (!isset(wf_countries()[$country])) {
                wf_fail('bad_country');
            }
            $docLang = s($in, 'doc_lang', 2);
            if ($docLang !== '' && !in_array($docLang, WF_DOC_LANGS, true)) {
                wf_fail('bad_lang');
            }
            $isBiz = !empty($in['is_business']) ? 1 : 0;
            $vat = wf_vat_norm(s($in, 'vat_id', 30), $country);
            if ($vat !== '' && $country === 'DK' && !wf_cvr_valid(substr($vat, 2))) {
                wf_fail('bad_cvr');
            }
            if ($vat !== '' && in_array($country, WF_EU, true) && !preg_match('/^[A-Z]{2}[A-Z0-9]{2,14}$/', $vat)) {
                wf_fail('bad_vat_id');
            }
            $vals = [$name, s($in, 'company', 200), $email, s($in, 'phone', 60), s($in, 'address', 500), $cur, s($in, 'notes', 3000), $country, $vat, $isBiz, $docLang];
            $vals[] = array_key_exists('no_followup', $in) ? (empty($in['no_followup']) ? 0 : 1) : null;   // fehlt = unverändert
            $vals[] = array_key_exists('nl_optout', $in) ? (empty($in['nl_optout']) ? 0 : 1) : null;     // Widerspruch Werbe-Mails
            if ($id) {
                $old = $db->prepare('SELECT vat_id, country FROM customers WHERE id = ?');
                $old->execute([$id]);
                $o = $old->fetch();
                $db->prepare('UPDATE customers SET name=?, company=?, email=?, phone=?, address=?, currency=?, notes=?, country=?, vat_id=?, is_business=?, doc_lang=?, no_followup=COALESCE(?, no_followup), nl_optout=COALESCE(?, nl_optout) WHERE id=? AND anonymized_at IS NULL')->execute([...$vals, $id]);
                if ($o && ($o['vat_id'] !== $vat || $o['country'] !== $country)) {
                    $db->prepare("UPDATE customers SET vat_valid = NULL, vat_checked_at = NULL, vat_checked_name = '' WHERE id = ?")->execute([$id]);
                }
            } else {
                $db->prepare('INSERT INTO customers (name, company, email, phone, address, currency, notes, country, vat_id, is_business, doc_lang, no_followup, nl_optout) VALUES (?,?,?,?,?,?,?,?,?,?,?,COALESCE(?, 0),COALESCE(?, 0))')->execute($vals);
                $id = (int)$db->lastInsertId();
            }
            // EU-Firmenkunde: USt-ID gleich bei VIES pruefen (ohne Netz bleibt sie ungeprueft)
            if ($vat !== '' && in_array($country, WF_EU, true)) {
                $chk = $db->prepare('SELECT vat_checked_at FROM customers WHERE id = ?');
                $chk->execute([$id]);
                if (!$chk->fetchColumn() && ($r = wf_vies($vat)) !== null) {
                    $db->prepare("UPDATE customers SET vat_valid = ?, vat_checked_name = ?, vat_checked_at = datetime('now') WHERE id = ?")->execute([$r['valid'] ? 1 : 0, $r['name'], $id]);
                }
            }
            wf_touch();
            wf_json(['ok' => true, 'id' => $id]);
        }

        // DSGVO: Personendaten entfernen, Auftraege bleiben (Buchhaltung) ohne Personenbezug.
        case 'customer_anonymize': {
            need_post();
            $id = (int)($in['id'] ?? 0);
            $db->prepare("UPDATE customers SET name = 'Gelöscht #' || id, company = '', email = '', phone = '', address = '', notes = '', anonymized_at = datetime('now') WHERE id = ?")->execute([$id]);
            wf_touch();
            wf_json(['ok' => true]);
        }

        case 'customer_export': { // DSGVO-Auskunft
            $id = (int)($_GET['id'] ?? 0);
            $c = $db->prepare('SELECT * FROM customers WHERE id = ?');
            $c->execute([$id]);
            $o = $db->prepare('SELECT nr, title, description, article, qty, price, deposit, currency, status, pay_status, due_date, notes, created_at FROM orders WHERE customer_id = ?');
            $o->execute([$id]);
            $iv = $db->prepare('SELECT type, status, number, issue_date, due_date, currency, net, vat, total, customer_snap FROM invoices WHERE customer_id = ?');
            $iv->execute([$id]);
            header('Content-Disposition: attachment; filename="kunde-' . $id . '.json"');
            wf_json(['customer' => $c->fetch(), 'orders' => $o->fetchAll(), 'invoices' => $iv->fetchAll()]);
        }

        // ---------- Dateien ----------
        case 'file_upload': {
            need_post();
            $oid = (int)($_POST['order_id'] ?? 0);
            order_row($db, $oid);
            [$stored, $mime, $orig, $size] = store_upload();
            $db->prepare('INSERT INTO order_files (order_id, original_name, stored_name, mime, size) VALUES (?,?,?,?,?)')
               ->execute([$oid, $orig, $stored, $mime, $size]);
            log_order($db, $oid, $user, 'file:' . $orig);
            wf_touch();
            wf_json(['ok' => true, 'order' => order_row($db, $oid)]);
        }

        // Produktbilder: Foto mit dem Handy oder Datei hochladen (nur Bilder)
        case 'product_image_upload': {
            need_post();
            $pid = (int)($_POST['product_id'] ?? 0);
            $pc = $db->prepare('SELECT 1 FROM products WHERE id = ?');
            $pc->execute([$pid]);
            if (!$pc->fetchColumn()) {
                wf_fail('not_found', 404);
            }
            [$stored, $mime, $orig, $size] = store_upload();
            if (!str_starts_with($mime, 'image/')) {
                remove_upload($stored);
                wf_fail('bad_type');
            }
            $db->prepare('INSERT INTO product_images (product_id, original_name, stored_name, mime, size) VALUES (?,?,?,?,?)')->execute([$pid, $orig, $stored, $mime, $size]);
            wf_touch();
            wf_json(['ok' => true, 'id' => (int)$db->lastInsertId()]);
        }

        case 'product_image_delete': {
            need_post();
            $st = $db->prepare('SELECT * FROM product_images WHERE id = ?');
            $st->execute([(int)($in['id'] ?? 0)]);
            $f = $st->fetch();
            if (!$f) {
                wf_fail('not_found', 404);
            }
            remove_upload($f['stored_name']);
            $db->prepare('DELETE FROM product_images WHERE id = ?')->execute([$f['id']]);
            wf_touch();
            wf_json(['ok' => true]);
        }

        case 'file_delete': {
            need_post();
            $st = $db->prepare('SELECT * FROM order_files WHERE id = ?');
            $st->execute([(int)($in['id'] ?? 0)]);
            $f = $st->fetch();
            if (!$f) {
                wf_fail('not_found', 404);
            }
            @unlink(rtrim((string)wf_cfg('data_dir'), '/') . '/uploads/' . $f['stored_name']);
            array_map('unlink', glob(rtrim((string)wf_cfg('data_dir'), '/') . '/uploads/thumbs/' . $f['stored_name'] . '.*') ?: []);
            $db->prepare('DELETE FROM order_files WHERE id = ?')->execute([$f['id']]);
            wf_touch();
            wf_json(['ok' => true, 'order' => order_row($db, (int)$f['order_id'])]);
        }

        // ---------- Kalender und Planung ----------
        case 'calendar': {
            $from = (string)($_GET['from'] ?? date('Y-m-d'));
            $to = (string)($_GET['to'] ?? date('Y-m-d', strtotime('+27 days')));
            foreach ([$from, $to] as $d) {
                if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $d)) {
                    wf_fail('bad_date');
                }
            }
            if (strtotime($to) - strtotime($from) > 100 * 86400) {
                wf_fail('range_too_large');
            }
            $st = $db->prepare("SELECT d.date, d.start_time, d.minutes, d.kind, o.id, o.nr, o.title, o.qty, o.status, o.worker_id, o.finish_date, o.due_date, o.total_min, c.name AS customer_name,
                                       (SELECT group_concat(process_id) FROM order_processes WHERE order_id = o.id) AS process_ids,
                                       (SELECT id FROM order_files WHERE order_id = o.id AND mime LIKE 'image/%' ORDER BY id LIMIT 1) AS thumb
                                FROM order_days d JOIN orders o ON o.id = d.order_id JOIN customers c ON c.id = o.customer_id
                                WHERE o.deleted_at IS NULL AND o.status NOT IN ('done','delivered') AND d.date BETWEEN ? AND ?
                                ORDER BY d.date, d.start_time, o.id");
            $st->execute([$from, $to]);
            $items = array_map(function ($r) {
                $r['end'] = wf_min_to_hhmm(wf_hhmm_to_min($r['start_time']) + (int)$r['minutes']);
                return $r;
            }, $st->fetchAll());
            wf_json(['ok' => true, 'days' => wf_plan_public(wf_plan_load($from, $to)), 'items' => $items, 'workers' => wf_workers(true)]);
        }

        // Naechste freie Produktionstage fuer eine Gesamtdauer (und Person). limit>6 fuer die Tageswahl.
        case 'plan_options': {
            $worker = wf_worker((int)($_GET['worker_id'] ?? 1) ?: 1);
            if (!$worker || !$worker['active']) {
                wf_fail('bad_worker');
            }
            $total = max(0, min(100000, (int)($_GET['total'] ?? 0)));
            if ($total <= 0) {
                wf_fail('no_duration');
            }
            $from = (string)($_GET['from'] ?? '');
            if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $from) || $from < date('Y-m-d')) {
                $from = date('Y-m-d');
            }
            $limit = max(1, min(200, (int)($_GET['limit'] ?? 6)));
            $plan = wf_plan_load($from, date('Y-m-d', strtotime($from . ' +150 days')), (int)($_GET['exclude'] ?? 0));
            wf_json(['ok' => true, 'options' => wf_plan_options($plan, $worker['id'], $worker['day_min'], $total, $from, $limit), 'day_min' => $worker['day_min']]);
        }

        // Freie Startzeiten an einem Tag
        case 'plan_slots':
        case 'plan_preview': {
            $worker = wf_worker((int)($_GET['worker_id'] ?? 1) ?: 1);
            $date = (string)($_GET['date'] ?? '');
            if (!$worker || !$worker['active']) {
                wf_fail('bad_worker');
            }
            if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
                wf_fail('bad_date');
            }
            $total = max(0, min(100000, (int)($_GET['total'] ?? 0)));
            if ($total <= 0) {
                wf_fail('no_duration');
            }
            $plan = wf_plan_load($date, date('Y-m-d', strtotime($date . ' +150 days')), (int)($_GET['exclude'] ?? 0));
            if ($a === 'plan_slots') {
                wf_json(['ok' => true] + wf_plan_starts($plan, $worker['id'], $worker['day_min'], $total, $date) + ['blocked' => wf_blocked_reason($date)]);
            }
            $start = (string)($_GET['start'] ?? '');
            $al = $date < date('Y-m-d') ? null : wf_alloc($plan, $worker['id'], $worker['day_min'], $total, $date, preg_match('/^\d\d:\d\d$/', $start) ? wf_hhmm_to_min($start) : null);
            $dueMin = null;
            if ($al) {
                $after = date('Y-m-d', strtotime($al['finish'] . ' +1 day'));
                $planD = wf_plan_load($after, date('Y-m-d', strtotime($after . ' +90 days')), (int)($_GET['exclude'] ?? 0));
                $dueMin = wf_due_days($planD, $worker['id'], $after, 1)[0] ?? null;
            }
            wf_json(['ok' => true, 'possible' => (bool)$al, 'due_min' => $dueMin] + ($al ? wf_alloc_public($al) : []));
        }

        // Moegliche Abgabetage ab $from: nur Werktage, nicht gesperrt, und die Person hat noch eine freie Stunde fuer die Uebergabe
        case 'due_days': {
            $worker = wf_worker((int)($_GET['worker_id'] ?? 1) ?: 1);
            if (!$worker || !$worker['active']) {
                wf_fail('bad_worker');
            }
            $from = (string)($_GET['from'] ?? '');
            if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $from) || $from < date('Y-m-d')) {
                $from = date('Y-m-d');
            }
            $plan = wf_plan_load($from, date('Y-m-d', strtotime($from . ' +180 days')), (int)($_GET['exclude'] ?? 0));
            wf_json(['ok' => true, 'dates' => wf_due_days($plan, $worker['id'], $from, 150)]);
        }

        case 'workers_save': {
            need_post();
            $rows = (array)($in['workers'] ?? []);
            foreach ($rows as $w) {
                $wid = (int)($w['id'] ?? 0);
                $name = mb_substr(trim((string)($w['name'] ?? '')), 0, 40);
                $color = (string)($w['color'] ?? '');
                $min = (int)($w['day_min'] ?? 480);
                if ($wid < 1 || $wid > 4 || !preg_match('/^#[0-9a-fA-F]{6}$/', $color) || $min < 0 || $min > 1440) {
                    wf_fail('bad_worker');
                }
                if ($wid === 1 && $name === '') {
                    wf_fail('name_required');
                }
                if ($wid > 1 && $name === '') {
                    $n = $db->prepare("SELECT COUNT(*) FROM orders WHERE worker_id = ? AND deleted_at IS NULL AND status NOT IN ('done','delivered')");
                    $n->execute([$wid]);
                    if ((int)$n->fetchColumn() > 0) {
                        wf_fail('worker_in_use');
                    }
                }
                $db->prepare('UPDATE workers SET name = ?, color = ?, day_min = ? WHERE id = ?')->execute([$name, strtolower($color), $min, $wid]);
            }
            wf_touch();
            wf_json(['ok' => true]);
        }

        case 'blocked_save': {
            need_post();
            $f = date_or_null($in, 'date_from');
            $t = date_or_null($in, 'date_to') ?? $f;
            if (!$f) {
                wf_fail('bad_date_from');
            }
            if ($t < $f) {
                wf_fail('bad_date_to');
            }
            if ($t < date('Y-m-d')) {
                wf_fail('date_past');
            }
            $tf = s($in, 'time_from', 5);
            $tt = s($in, 'time_to', 5);
            if ($tf !== '' || $tt !== '') {
                // Uhrzeit nur komplett (von und bis), im Format HH:MM, Ende nach Anfang
                if (!preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', $tf) || !preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', $tt) || $tt <= $tf) {
                    wf_fail('bad_time');
                }
            }
            $db->prepare('INSERT INTO blocked_days (date_from, date_to, reason, time_from, time_to) VALUES (?,?,?,?,?)')
               ->execute([$f, $t, s($in, 'reason', 100), $tf === '' ? null : $tf, $tt === '' ? null : $tt]);
            wf_touch();
            wf_json(['ok' => true]);
        }

        case 'blocked_delete': {
            need_post();
            $db->prepare('DELETE FROM blocked_days WHERE id = ?')->execute([(int)($in['id'] ?? 0)]);
            wf_touch();
            wf_json(['ok' => true]);
        }

        case 'settings_save': {
            need_post();
            $wk = (int)($in['weekend_min'] ?? 300);
            if ($wk < 0 || $wk > 1440) {
                wf_fail('bad_weekend_min');
            }
            $ds = s($in, 'day_start', 5) ?: '08:00';
            if (!preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', $ds)) {
                wf_fail('bad_day_start');
            }
            $db->prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('weekend_min', ?)")->execute([(string)$wk]);
            $db->prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('day_start', ?)")->execute([$ds]);
            wf_touch();
            wf_json(['ok' => true]);
        }

        // ---------- Einstellungen ----------
        case 'processes_save': {
            need_post();
            foreach ((array)($in['processes'] ?? []) as $p) {
                $cap = max(0, min(1440, (int)($p['capacity_min'] ?? 0)));
                $db->prepare('UPDATE process_types SET capacity_min = ?, active = ? WHERE id = ?')
                   ->execute([$cap, empty($p['active']) ? 0 : 1, (int)($p['id'] ?? 0)]);
                if (isset($p['default_pp'])) {
                    $db->prepare('UPDATE process_types SET default_pp = MAX(1, MIN(CASE per_order WHEN 1 THEN 600 ELSE 60 END, ?)) WHERE id = ?')->execute([(int)$p['default_pp'], (int)($p['id'] ?? 0)]);
                }
            }
            wf_touch();
            wf_json(['ok' => true]);
        }

        case 'users_save': {
            need_post();
            $seen = [];
            foreach ((array)($in['users'] ?? []) as $u) {
                $name = mb_substr(trim((string)($u['name'] ?? '')), 0, 60);
                $wid = trim((string)($u['wf_admin_id'] ?? ''));
                if ($name === '') {
                    wf_fail('name_required');
                }
                if ($wid !== '') {
                    if (isset($seen[$wid])) {
                        wf_fail('duplicate_admin_id');
                    }
                    $seen[$wid] = 1;
                }
                $db->prepare('UPDATE users SET name = ?, wf_admin_id = ?, active = ? WHERE id = ?')
                   ->execute([$name, $wid === '' ? null : $wid, empty($u['active']) ? 0 : 1, (int)($u['id'] ?? 0)]);
            }
            wf_json(['ok' => true]);
        }

        case 'token_create': {
            need_post();
            $label = s($in, 'label', 60) ?: 'Werkstatt-Monitor';
            $token = bin2hex(random_bytes(32));
            $db->prepare('INSERT INTO display_tokens (label, token_hash) VALUES (?,?)')->execute([$label, hash('sha256', $token)]);
            // Klartext wird nur dieses eine Mal angezeigt.
            wf_json(['ok' => true, 'token' => $token]);
        }

        case 'admin_url_save': {
            need_post();
            $u = trim((string)($in['url'] ?? ''));
            if ($u !== '' && (!filter_var($u, FILTER_VALIDATE_URL) || !preg_match('#^https?://#i', $u))) {
                wf_fail('bad_url');
            }
            $db->prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('admin_url', ?)")->execute([mb_substr($u, 0, 500)]);
            wf_json(['ok' => true]);
        }

        case 'device_revoke': {
            need_post();
            $db->prepare('DELETE FROM app_devices WHERE id = ?')->execute([(int)($in['id'] ?? 0)]);
            if ((int)($in['id'] ?? 0) === wf_device_current()) {
                wf_device_cookie('', time() - 3600);
            }
            wf_json(['ok' => true]);
        }

        // ---------- Handy-App: Personen koppeln / abmelden ----------
        case 'app_tokens':
            wf_json(['ok' => true, 'tokens' => $db->query('SELECT id, name, worker_id, device, created_at, last_used_at, revoked_at, token_hash IS NOT NULL AS paired, pair_expires FROM app_tokens WHERE revoked_at IS NULL ORDER BY id DESC')->fetchAll()]);

        case 'app_token_create': {
            need_post();
            $name = s($in, 'name', 60);
            if ($name === '') {
                wf_fail('name_required');
            }
            $id = (int)($in['id'] ?? 0);
            $alpha = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // ohne 0/O/1/I, leicht abzutippen
            $code = '';
            for ($i = 0; $i < 8; $i++) {
                $code .= $alpha[random_int(0, strlen($alpha) - 1)];
            }
            $wid = (int)($in['worker_id'] ?? 0) ?: null;
            if ($id) {
                // neues Gerät für dieselbe Person: alter Schlüssel wird ungültig
                $db->prepare('UPDATE app_tokens SET name = ?, worker_id = ?, token_hash = NULL, pair_hash = ?, pair_expires = ? WHERE id = ? AND revoked_at IS NULL')
                    ->execute([$name, $wid, hash('sha256', $code), time() + 900, $id]);
            } else {
                $db->prepare('INSERT INTO app_tokens (name, worker_id, pair_hash, pair_expires) VALUES (?,?,?,?)')->execute([$name, $wid, hash('sha256', $code), time() + 900]);
                $id = (int)$db->lastInsertId();
            }
            wf_json(['ok' => true, 'id' => $id, 'code' => substr($code, 0, 4) . '-' . substr($code, 4), 'expires' => time() + 900, 'server' => wf_public_base($db)]);
        }

        case 'app_token_revoke': {
            need_post();
            $db->prepare("UPDATE app_tokens SET revoked_at = datetime('now'), token_hash = NULL, pair_hash = NULL WHERE id = ?")->execute([(int)($in['id'] ?? 0)]);
            wf_json(['ok' => true]);
        }

        // neueste App-Version (Datei app/version.json, kommt mit dem Upload)
        case 'app_latest': {
            $v = json_decode((string)@file_get_contents(__DIR__ . '/app/version.json'), true) ?: [];
            wf_json(['ok' => true, 'version' => (string)($v['version'] ?? ''), 'file' => (string)($v['file'] ?? '')]);
        }

        case 'app_whoami':
            wf_json(['ok' => true, 'name' => $user['name'], 'worker_id' => $user['worker_id'] ?? null]);

        case 'token_revoke': {
            need_post();
            $db->prepare("UPDATE display_tokens SET revoked_at = datetime('now') WHERE id = ? AND revoked_at IS NULL")->execute([(int)($in['id'] ?? 0)]);
            wf_json(['ok' => true]);
        }

        case 'backup': {
            // Konsistente Kopie der SQLite-Datei; Datum fuer die Erinnerung merken
            $db->exec("INSERT OR REPLACE INTO meta (key, value) VALUES ('last_backup', date('now','localtime'))");
            $tmp = tempnam(sys_get_temp_dir(), 'wfb');
            $db->exec("VACUUM INTO '" . str_replace("'", "''", $tmp . '.sqlite') . "'");
            header('Content-Type: application/octet-stream');
            header('Content-Disposition: attachment; filename="auftraege-' . date('Y-m-d') . '.sqlite"');
            readfile($tmp . '.sqlite');
            @unlink($tmp);
            @unlink($tmp . '.sqlite');
            exit;
        }

        // Papierkorb leeren: endgueltig loeschen nach Ablauf.
        case 'purge': {
            need_post();
            $days = (int)wf_cfg('trash_days');
            $st = $db->prepare("SELECT id FROM orders WHERE deleted_at IS NOT NULL AND deleted_at < datetime('now', ?)");
            $st->execute(["-$days days"]);
            $n = 0;
            foreach ($st->fetchAll(PDO::FETCH_COLUMN) as $oid) {
                foreach ($db->query('SELECT stored_name FROM order_files WHERE order_id = ' . (int)$oid) as $f) {
                    @unlink(rtrim((string)wf_cfg('data_dir'), '/') . '/uploads/' . $f['stored_name']);
                    array_map('unlink', glob(rtrim((string)wf_cfg('data_dir'), '/') . '/uploads/thumbs/' . $f['stored_name'] . '.*') ?: []);
                }
                $db->prepare('DELETE FROM orders WHERE id = ?')->execute([$oid]);
                $n++;
            }
            wf_json(['ok' => true, 'purged' => $n]);
        }


        // ---------- Firmendaten ----------
        case 'company_save': {
            need_post();
            $c = wf_company();
            foreach (['name' => 200, 'owner' => 200, 'street' => 200, 'zip' => 20, 'city' => 100, 'email' => 200, 'phone' => 60, 'web' => 200, 'bank' => 100, 'bic' => 11] as $k => $max) {
                if (array_key_exists($k, $in)) {
                    $c[$k] = s($in, $k, $max);
                }
            }
            $c['cvr'] = preg_replace('/\D/', '', s($in, 'cvr', 20)) ?? '';
            if ($c['cvr'] !== '' && !wf_cvr_valid($c['cvr'])) {
                wf_fail('bad_cvr');
            }
            $c['reg_no'] = preg_replace('/\D/', '', s($in, 'reg_no', 10)) ?? '';
            $c['account_no'] = preg_replace('/\D/', '', s($in, 'account_no', 20)) ?? '';
            if ($c['reg_no'] !== '' && strlen($c['reg_no']) !== 4) {
                wf_fail('bad_reg_no');
            }
            $iban = strtoupper(preg_replace('/\s+/', '', s($in, 'iban', 40)) ?? '');
            if ($iban !== '') {
                $r = substr($iban, 4) . substr($iban, 0, 4);
                $num = preg_replace_callback('/[A-Z]/', fn($m) => (string)(ord($m[0]) - 55), $r);
                $mod = 0;
                foreach (str_split((string)$num, 7) as $part) {
                    $mod = (int)(($mod . $part) % 97);
                }
                if (!preg_match('/^[A-Z]{2}\d{2}[A-Z0-9]{8,30}$/', $iban) || $mod !== 1) {
                    wf_fail('bad_iban');
                }
            }
            $c['iban'] = $iban;
            $c['bic'] = strtoupper($c['bic']);
            if ($c['email'] !== '' && !wf_email_ok($c['email'])) {
                wf_fail('bad_email', 400, ['detail' => $c['email']]);
            }
            $c['moms_registered'] = !empty($in['moms_registered']);
            $c['moms_period'] = in_array($in['moms_period'] ?? '', ['half', 'quarter', 'month'], true) ? $in['moms_period'] : 'half';
            $c['pay_days'] = max(0, min(90, (int)($in['pay_days'] ?? 14)));
            $c['phone_share'] = max(0, min(100, (int)($in['phone_share'] ?? ($c['phone_share'] ?? 50))));
            if (array_key_exists('hour_rate', $in)) {
                $c['hour_rate'] = max(0, min(500000, (int)(wf_to_cents($in['hour_rate']) ?? 0)));
            }
            if (in_array($in['doc_design'] ?? '', ['band', 'side'], true)) {
                $c['doc_design'] = $in['doc_design'];
            }
            foreach (['mail_offer', 'mail_approved', 'mail_shipped', 'mail_followup'] as $mk) {
                if (array_key_exists($mk, $in)) {
                    $c[$mk] = !empty($in[$mk]);
                }
            }
            if (array_key_exists('review_url', $in)) {
                $ru = s($in, 'review_url', 300);
                if ($ru !== '' && (!filter_var($ru, FILTER_VALIDATE_URL) || !str_starts_with($ru, 'https://'))) {
                    wf_fail('bad_url');
                }
                $c['review_url'] = $ru;
            }
            foreach (['archive_email', 'archive_from'] as $ak) {
                if (array_key_exists($ak, $in)) {
                    $v = s($in, $ak, 200);
                    if ($v !== '' && !wf_email_ok($v)) {
                        wf_fail('bad_email', 400, ['detail' => $v]);
                    }
                    $c[$ak] = $v;
                }
            }
            if (array_key_exists('drive_url', $in)) {
                $du = s($in, 'drive_url', 300);
                if (preg_match('~^https://script\.google\.com/.*/dev$~', $du)) {
                    wf_fail('drive_dev_url');
                }
                $du = preg_replace('~\?.*$~', '', $du);
                $okUrl = preg_match('~^https://script\.google\.com/(a/macros/[^/\s]+/|macros/)s/[\w-]+/exec$~', $du) || ($du !== '' && getenv('WF_TEST_DATA_DIR') && str_starts_with($du, 'http://127.0.0.1:'));
                if ($du !== '' && !$okUrl) {
                    wf_fail('bad_drive_url');
                }
                $c['drive_url'] = $du;
            }
            foreach (['de', 'da', 'en'] as $tl) {
                if (array_key_exists('terms_' . $tl, $in)) {
                    $c['terms_' . $tl] = mb_substr(trim((string)$in['terms_' . $tl]), 0, 6000);
                }
            }
            // Startnummer nur bis zur ersten festgeschriebenen Rechnung aenderbar (sonst Luecke)
            if ((int)$db->query("SELECT COUNT(*) FROM invoices WHERE status = 'final'")->fetchColumn() === 0) {
                $c['invoice_start'] = max(1, min(99999999, (int)($in['invoice_start'] ?? 1)));
            }
            $db->prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('company', ?)")->execute([json_encode($c, JSON_UNESCAPED_UNICODE)]);
            wf_journal($db, $user['name'], 'company', null, ['cvr' => $c['cvr'], 'name' => $c['name'], 'moms_registered' => $c['moms_registered']]);
            wf_json(['ok' => true, 'company' => $c, 'missing' => wf_company_missing($c)]);
        }

        case 'customer_vat_check': {
            need_post();
            $st = $db->prepare('SELECT id, vat_id, country FROM customers WHERE id = ? AND anonymized_at IS NULL');
            $st->execute([(int)($in['id'] ?? 0)]);
            $c = $st->fetch();
            if (!$c || $c['vat_id'] === '') {
                wf_fail('vat_id_required');
            }
            $r = wf_vies($c['vat_id']);
            if ($r === null) {
                wf_fail('vies_unreachable', 503);
            }
            $db->prepare("UPDATE customers SET vat_valid = ?, vat_checked_name = ?, vat_checked_at = datetime('now') WHERE id = ?")->execute([$r['valid'] ? 1 : 0, $r['name'], $c['id']]);
            wf_json(['ok' => true, 'valid' => $r['valid'], 'name' => $r['name']]);
        }

        case 'rate': {
            $cur = (string)($_GET['cur'] ?? '');
            if (!in_array($cur, wf_cfg('currencies'), true)) {
                wf_fail('bad_currency');
            }
            $r = wf_rate($cur);
            if (!$r) {
                wf_fail('rate_unavailable', 503);
            }
            wf_json(['ok' => true] + $r);
        }

        // ---------- Rechnungen ----------
        case 'invoices': {
            $w = ['1=1'];
            $p = [];
            $q = trim((string)($_GET['q'] ?? ''));
            if ($q !== '') {
                $like = '%' . str_replace(['%', '_'], ['\\%', '\\_'], $q) . '%';
                $w[] = "(CAST(i.number AS TEXT) = ? OR c.name LIKE ? ESCAPE '\\' OR c.company LIKE ? ESCAPE '\\')";
                array_push($p, $q, $like, $like);
            }
            if (!empty($_GET['customer_id'])) {
                $w[] = 'i.customer_id = ?';
                $p[] = (int)$_GET['customer_id'];
            }
            if (!empty($_GET['year']) && preg_match('/^\d{4}$/', (string)$_GET['year'])) {
                $w[] = "substr(i.issue_date,1,4) = ?";
                $p[] = (string)$_GET['year'];
            }
            $st = $db->prepare("SELECT i.id, i.type, i.status, i.number, i.issue_date, i.due_date, i.currency, i.rate, i.total, i.total_dkk, i.vat_scheme, i.sent_at, i.credit_of,
                                       c.name AS customer_name, c.company AS customer_company, i.customer_id,
                                       (SELECT number FROM invoices o WHERE o.id = i.credit_of) AS credit_of_number
                                FROM invoices i JOIN customers c ON c.id = i.customer_id
                                WHERE " . implode(' AND ', $w) . " ORDER BY i.status = 'final', COALESCE(i.number, 0) DESC, i.id DESC LIMIT 500");
            $st->execute($p);
            $rows = $st->fetchAll();
            $today = date('Y-m-d');
            $sum = ['open_dkk' => 0, 'overdue_dkk' => 0, 'drafts' => 0, 'overdue' => 0];
            foreach ($rows as &$r) {
                $o = wf_inv_open($db, $r);
                $r['paid'] = $o['paid'];
                $r['open'] = $o['open'];
                $r['state'] = $r['status'] === 'draft' ? 'draft' : ($r['type'] === 'credit' ? 'credit' : ($o['open'] > 0 ? ($r['due_date'] < $today ? 'overdue' : 'open') : ($o['open'] < 0 ? 'refund' : 'paid')));
                if ($r['state'] === 'draft') {
                    $sum['drafts']++;
                }
                if (in_array($r['state'], ['open', 'overdue'], true)) {
                    $dkk = (int)round($o['open'] * (float)$r['rate']);
                    $sum['open_dkk'] += $dkk;
                    if ($r['state'] === 'overdue') {
                        $sum['overdue_dkk'] += $dkk;
                        $sum['overdue']++;
                    }
                }
            }
            unset($r);
            $f = (string)($_GET['state'] ?? '');
            if ($f !== '') {
                $rows = array_values(array_filter($rows, fn($r) => $f === 'unpaid' ? in_array($r['state'], ['open', 'overdue'], true) : $r['state'] === $f));
            }
            wf_json(['ok' => true, 'invoices' => $rows, 'summary' => $sum]);
        }

        case 'invoice': {
            $i = wf_inv_load($db, (int)($_GET['id'] ?? 0));
            if (!$i) {
                wf_fail('not_found', 404);
            }
            $c = $db->prepare('SELECT * FROM customers WHERE id = ?');
            $c->execute([$i['customer_id']]);
            $i['customer'] = $c->fetch();
            $i['balance'] = wf_inv_open($db, $i);
            $i['credits'] = $db->query('SELECT id, number, status, total, issue_date FROM invoices WHERE credit_of = ' . (int)$i['id'] . ' ORDER BY id')->fetchAll();
            $i['credit_of_number'] = $i['credit_of'] ? $db->query('SELECT number FROM invoices WHERE id = ' . (int)$i['credit_of'])->fetchColumn() : null;
            if ($i['status'] === 'draft') {
                $i['scheme_auto'] = wf_scheme_auto(wf_company(), $i['customer']);
                $i['calc'] = wf_inv_calc($i['lines'], $i['vat_scheme'], (bool)$i['prices_incl'], $i['rate']);
            }
            wf_json(['ok' => true, 'invoice' => $i]);
        }

        // Live-Summe im Editor (ohne zu speichern) - gleiche Rechnung wie beim Festschreiben
        case 'invoice_calc': {
            need_post();
            [$lines] = inv_lines_in($in);
            $scheme = in_array($in['vat_scheme'] ?? '', WF_SCHEMES, true) ? $in['vat_scheme'] : 'dk';
            wf_json(['ok' => true, 'calc' => wf_inv_calc($lines, $scheme, !empty($in['prices_incl']), inv_rate_in($in, (string)($in['currency'] ?? 'DKK')))]);
        }

        case 'invoice_save': {
            need_post();
            $id = (int)($in['id'] ?? 0);
            $cur = null;
            if ($id) {
                $cur = wf_inv_load($db, $id);
                if (!$cur) {
                    wf_fail('not_found', 404);
                }
                if ($cur['status'] !== 'draft') {
                    wf_fail('invoice_locked', 409);
                }
            }
            $isCredit = $cur && $cur['type'] === 'credit';
            $cid = $isCredit ? (int)$cur['customer_id'] : (int)($in['customer_id'] ?? 0);
            $cs = $db->prepare('SELECT * FROM customers WHERE id = ? AND anonymized_at IS NULL');
            $cs->execute([$cid]);
            $cust = $cs->fetch();
            if (!$cust) {
                wf_fail('bad_customer');
            }
            $co = wf_company();
            $issue = date_or_null($in, 'issue_date') ?? date('Y-m-d');
            $delivery = date_or_null($in, 'delivery_date');
            $due = date_or_null($in, 'due_date') ?? date('Y-m-d', strtotime($issue . ' +' . (int)$co['pay_days'] . ' days'));
            if ($due < $issue) {
                wf_fail('due_before_issue');
            }
            [$lines] = inv_lines_in($in);
            if ($isCredit) {
                // Kreditnota: Waehrung, Kurs, Moms-Regel und Preisart wie die Originalrechnung
                [$currency, $rate, $rateDate, $rateSrc, $scheme, $manual, $incl] = [$cur['currency'], $cur['rate'], $cur['rate_date'], $cur['rate_source'], $cur['vat_scheme'], 1, (int)$cur['prices_incl']];
            } else {
                $currency = s($in, 'currency', 3) ?: $cust['currency'];
                if (!in_array($currency, wf_cfg('currencies'), true)) {
                    wf_fail('bad_currency');
                }
                $rate = inv_rate_in($in, $currency);
                $rateDate = $currency === 'DKK' ? null : (date_or_null($in, 'rate_date') ?? $issue);
                $rateSrc = $currency === 'DKK' ? '' : (s($in, 'rate_source', 60) ?: 'manuel');
                if ($currency !== 'DKK' && (float)$rate <= 0 && ($r = wf_rate($currency))) {
                    [$rate, $rateDate, $rateSrc] = [$r['rate'], $r['date'], $r['source']];
                }
                $sch = (string)($in['vat_scheme'] ?? '');
                $manual = in_array($sch, WF_SCHEMES, true) ? 1 : 0;
                $scheme = $manual ? $sch : wf_scheme_auto($co, $cust);
                $incl = !empty($in['prices_incl']) ? 1 : 0;
            }
            $lang = in_array($in['lang'] ?? '', WF_DOC_LANGS, true) ? $in['lang'] : wf_doc_lang_for($cust);
            $vals = [$cid, $issue, $delivery, $due, $currency, $rate, $rateDate, $rateSrc, $scheme, $manual, $incl, $lang, s($in, 'note', 3000)];
            $db->beginTransaction();
            if ($id) {
                $db->prepare("UPDATE invoices SET customer_id=?, issue_date=?, delivery_date=?, due_date=?, currency=?, rate=?, rate_date=?, rate_source=?, vat_scheme=?, scheme_manual=?, prices_incl=?, lang=?, note=? WHERE id = ? AND status = 'draft'")->execute([...$vals, $id]);
                $db->prepare('DELETE FROM invoice_lines WHERE invoice_id = ?')->execute([$id]);
            } else {
                $orderId = (int)($in['order_id'] ?? 0) ?: null;
                $db->prepare('INSERT INTO invoices (customer_id, issue_date, delivery_date, due_date, currency, rate, rate_date, rate_source, vat_scheme, scheme_manual, prices_incl, lang, note, order_id, created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')->execute([...$vals, $orderId, $user['name']]);
                $id = (int)$db->lastInsertId();
            }
            $ins = $db->prepare('INSERT INTO invoice_lines (invoice_id, pos, description, qty, unit, unit_price, discount, kind) VALUES (?,?,?,?,?,?,?,?)');
            foreach ($lines as $k => $l) {
                $ins->execute([$id, $k + 1, $l['description'], $l['qty'], $l['unit'], $l['unit_price'], $l['discount'], $l['kind']]);
            }
            $calc = wf_inv_recalc($db, $id);
            $db->commit();
            wf_json(['ok' => true, 'id' => $id, 'calc' => $calc, 'vat_scheme' => $scheme, 'rate' => $rate]);
        }

        case 'invoice_delete': {
            need_post();
            $st = $db->prepare("DELETE FROM invoices WHERE id = ? AND status = 'draft'");
            $st->execute([(int)($in['id'] ?? 0)]);
            if (!$st->rowCount()) {
                wf_fail('invoice_locked', 409);
            }
            wf_json(['ok' => true]);
        }

        case 'invoice_approve': {
            need_post();
            try {
                $r = wf_inv_approve($db, (int)($in['id'] ?? 0), $user['name']);
            } catch (RuntimeException $e) {
                [$code, $detail] = array_pad(explode(':', $e->getMessage(), 2), 2, '');
                wf_fail($code, 400, ['detail' => $detail]);
            }
            wf_order_sync_pay($db, (int)$db->query('SELECT order_id FROM invoices WHERE id = ' . (int)$in['id'])->fetchColumn() ?: null);
            wf_archive_queue($db, 'invoice', (string)(int)$in['id']);
            wf_json(['ok' => true] + $r);
        }

        case 'invoice_credit':
        case 'invoice_copy': {
            need_post();
            $src = wf_inv_load($db, (int)($in['id'] ?? 0));
            if (!$src) {
                wf_fail('not_found', 404);
            }
            $credit = $a === 'invoice_credit';
            if ($credit && ($src['status'] !== 'final' || $src['type'] !== 'invoice')) {
                wf_fail('bad_credit_ref');
            }
            if ($credit) {
                $left = (int)$src['total'] - (int)$db->query("SELECT COALESCE(SUM(total),0) FROM invoices WHERE credit_of = " . (int)$src['id'] . " AND status = 'final'")->fetchColumn();
                if ($left <= 0) {
                    wf_fail('credit_too_high');
                }
                if ((int)$db->query("SELECT COUNT(*) FROM invoices WHERE credit_of = " . (int)$src['id'] . " AND status = 'draft'")->fetchColumn()) {
                    wf_fail('credit_draft_exists');
                }
            }
            $co = wf_company();
            $today = date('Y-m-d');
            $db->beginTransaction();
            $db->prepare('INSERT INTO invoices (type, customer_id, order_id, credit_of, issue_date, delivery_date, due_date, currency, rate, rate_date, rate_source, vat_scheme, scheme_manual, prices_incl, lang, note, created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
                ->execute([$credit ? 'credit' : 'invoice', $src['customer_id'], $credit ? $src['order_id'] : null, $credit ? $src['id'] : null, $today, $credit ? $src['delivery_date'] : null,
                    $credit ? $today : date('Y-m-d', strtotime("+{$co['pay_days']} days")), $src['currency'], $credit ? $src['rate'] : ($src['currency'] === 'DKK' ? '1' : '0'),
                    $credit ? $src['rate_date'] : null, $credit ? $src['rate_source'] : '', $src['vat_scheme'], $credit ? 1 : (int)$src['scheme_manual'], $src['prices_incl'], $src['lang'], $credit ? '' : $src['note'], $user['name']]);
            $nid = (int)$db->lastInsertId();
            $ins = $db->prepare('INSERT INTO invoice_lines (invoice_id, pos, description, qty, unit, unit_price, discount, kind) VALUES (?,?,?,?,?,?,?,?)');
            foreach ($src['lines'] as $l) {
                $ins->execute([$nid, $l['pos'], $l['description'], $l['qty'], $l['unit'], $l['unit_price'], $l['discount'], $l['kind']]);
            }
            wf_inv_recalc($db, $nid);
            $db->commit();
            wf_json(['ok' => true, 'id' => $nid]);
        }

        case 'invoice_pay': {
            need_post();
            $i = wf_inv_load($db, (int)($in['id'] ?? 0));
            if (!$i || $i['status'] !== 'final') {
                wf_fail('invoice_not_final');
            }
            $amt = wf_to_cents($in['amount'] ?? '');
            if (!$amt) {
                wf_fail('bad_amount');
            }
            $date = date_or_null($in, 'date') ?? date('Y-m-d');
            if ($date > date('Y-m-d')) {
                wf_fail('date_in_future');
            }
            $method = in_array($in['method'] ?? '', ['bank', 'mobilepay', 'cash', 'card', 'other'], true) ? $in['method'] : 'bank';
            $db->beginTransaction();
            $db->prepare('INSERT INTO invoice_payments (invoice_id, date, amount, method, note, created_by) VALUES (?,?,?,?,?,?)')->execute([$i['id'], $date, $amt, $method, s($in, 'note', 200), $user['name']]);
            $pid = (int)$db->lastInsertId();
            wf_journal($db, $user['name'], $i['type'] === 'credit' ? 'refund' : 'payment', $i['id'], ['number' => $i['number'], 'payment' => $pid, 'date' => $date, 'amount' => $amt, 'currency' => $i['currency'], 'method' => $method]);
            $db->commit();
            wf_order_sync_pay($db, $i['order_id'] ? (int)$i['order_id'] : null);
            wf_json(['ok' => true, 'balance' => wf_inv_open($db, $i)]);
        }

        // Zahlung zuruecknehmen = Gegenbuchung (das Original bleibt sichtbar)
        case 'invoice_pay_reverse': {
            need_post();
            $st = $db->prepare('SELECT p.*, i.number, i.currency FROM invoice_payments p JOIN invoices i ON i.id = p.invoice_id WHERE p.id = ? AND p.reverses IS NULL AND p.amount > 0');
            $st->execute([(int)($in['payment_id'] ?? 0)]);
            $p = $st->fetch();
            if (!$p || $db->query('SELECT 1 FROM invoice_payments WHERE reverses = ' . (int)$p['id'])->fetchColumn()) {
                wf_fail('not_found', 404);
            }
            $db->beginTransaction();
            $db->prepare('INSERT INTO invoice_payments (invoice_id, date, amount, method, note, reverses, created_by) VALUES (?,?,?,?,?,?,?)')
                ->execute([$p['invoice_id'], date('Y-m-d'), -(int)$p['amount'], $p['method'], 'Storno', $p['id'], $user['name']]);
            wf_journal($db, $user['name'], 'payment_reversal', (int)$p['invoice_id'], ['number' => $p['number'], 'reverses' => (int)$p['id'], 'amount' => -(int)$p['amount'], 'currency' => $p['currency']]);
            $db->commit();
            wf_order_sync_pay($db, (int)$db->query('SELECT order_id FROM invoices WHERE id = ' . (int)$p['invoice_id'])->fetchColumn() ?: null);
            wf_json(['ok' => true]);
        }

        case 'invoice_sent': {
            need_post();
            $db->prepare("UPDATE invoices SET sent_at = COALESCE(sent_at, datetime('now')) WHERE id = ? AND status = 'final'")->execute([(int)($in['id'] ?? 0)]);
            wf_json(['ok' => true]);
        }


        // ---------- Ausgaben (Belege) ----------
        case 'expenses': {
            $w = ['1=1'];
            $p = [];
            $q = trim((string)($_GET['q'] ?? ''));
            if ($q !== '') {
                $like = '%' . str_replace(['%', '_'], ['\\%', '\\_'], $q) . '%';
                $w[] = "(e.supplier LIKE ? ESCAPE '\\' OR e.description LIKE ? ESCAPE '\\' OR CAST(e.number AS TEXT) = ?)";
                array_push($p, $like, $like, $q);
            }
            if (!empty($_GET['year']) && preg_match('/^\d{4}$/', (string)$_GET['year'])) {
                $w[] = 'substr(e.date,1,4) = ?';
                $p[] = (string)$_GET['year'];
            }
            $f = (string)($_GET['state'] ?? '');
            if ($f === 'draft') {
                $w[] = "e.status = 'draft'";
            } elseif ($f === 'unpaid') {
                $w[] = "e.status = 'final' AND e.paid_date IS NULL AND e.reverses IS NULL AND e.gross > 0 AND NOT EXISTS (SELECT 1 FROM expenses r WHERE r.reverses = e.id)";
            } elseif ($f === 'final') {
                $w[] = "e.status = 'final'";
            }
            $st = $db->prepare('SELECT e.id, e.status, e.number, e.date, e.supplier, e.description, e.category, e.currency, e.gross, e.gross_dkk, e.deduct_dkk, e.vat_mode, e.paid_date,
                                       e.reverses, e.file_stored IS NOT NULL AS has_file, e.file_mime, (SELECT r.id FROM expenses r WHERE r.reverses = e.id) AS reversed_by
                                FROM expenses e WHERE ' . implode(' AND ', $w) . " ORDER BY e.status = 'final', e.date DESC, e.id DESC LIMIT 500");
            $st->execute($p);
            $y = date('Y');
            $sum = $db->query("SELECT COALESCE(SUM(gross_dkk),0) AS g, COALESCE(SUM(deduct_dkk),0) AS d FROM expenses WHERE status = 'final' AND substr(date,1,4) = '$y'")->fetch();
            $sum['drafts'] = (int)$db->query("SELECT COUNT(*) FROM expenses WHERE status = 'draft'")->fetchColumn();
            $sum['bank_open'] = (int)$db->query('SELECT COUNT(*) FROM bank_tx WHERE match_type IS NULL')->fetchColumn();
            wf_json(['ok' => true, 'expenses' => $st->fetchAll(), 'summary' => $sum]);
        }

        case 'expense': {
            $e = wf_exp_load($db, (int)($_GET['id'] ?? 0));
            if (!$e) {
                wf_fail('not_found', 404);
            }
            $e['reversed_by'] = $db->query('SELECT id FROM expenses WHERE reverses = ' . (int)$e['id'])->fetchColumn() ?: null;
            $e['bank'] = $db->query("SELECT id, date, text, amount FROM bank_tx WHERE match_type = 'expense' AND match_id = " . (int)$e['id'])->fetch() ?: null;
            wf_json(['ok' => true, 'expense' => $e]);
        }

        // Beleg hochladen: neuer Entwurf (oder an Entwurf anhaengen); mit Schluessel liest Claude ihn gleich aus
        case 'expense_upload': {
            need_post();
            $id = (int)($_POST['id'] ?? 0);
            if ($id) {
                $e = wf_exp_load($db, $id);
                if (!$e || $e['status'] !== 'draft') {
                    wf_fail('expense_locked', 409);
                }
            }
            [$stored, $mime, $name] = store_upload();
            $co = wf_company();
            if ($id) {
                $old = $e['file_stored'];
                $db->prepare('UPDATE expenses SET file_stored = ?, file_mime = ?, file_name = ? WHERE id = ?')->execute([$stored, $mime, $name, $id]);
                if ($old && !(int)$db->query("SELECT COUNT(*) FROM expenses WHERE file_stored = " . $db->quote($old))->fetchColumn()) {
                    @unlink(rtrim((string)wf_cfg('data_dir'), '/') . '/uploads/' . $old);
                }
            } else {
                $db->prepare("INSERT INTO expenses (date, file_stored, file_mime, file_name, vat_share, created_by) VALUES (date('now','localtime'), ?, ?, ?, 100, ?)")->execute([$stored, $mime, $name, $user['name']]);
                $id = (int)$db->lastInsertId();
            }
            $ai = null;
            $aiErr = null;
            if (!empty($_POST['scan']) && wf_ai_key() !== '' && $mime !== 'image/gif') {
                try {
                    $ai = wf_ai_scan(rtrim((string)wf_cfg('data_dir'), '/') . '/uploads/' . $stored, $mime, $co);
                    $cats = wf_exp_categories();
                    $cat = isset($cats[$ai['category'] ?? '']) ? $ai['category'] : 'misc';
                    $cur = in_array($ai['currency'] ?? '', ['DKK', 'EUR'], true) ? $ai['currency'] : 'DKK';
                    $date = wf_csv_date((string)($ai['date'] ?? '')) ?: date('Y-m-d');
                    $mode = in_array($ai['vat_mode'] ?? '', WF_VAT_MODES, true) ? $ai['vat_mode'] : 'dk';
                    $rate = '1';
                    $rd = null;
                    if ($cur !== 'DKK' && ($r = wf_rate($cur))) {
                        [$rate, $rd] = [$r['rate'], $r['date']];
                    } elseif ($cur !== 'DKK') {
                        $rate = '0';
                    }
                    $country = strtoupper(substr((string)($ai['supplier_country'] ?? 'DK'), 0, 2));
                    $db->prepare('UPDATE expenses SET date=?, supplier=?, supplier_country=?, supplier_vat=?, doc_no=?, description=?, category=?, currency=?, rate=?, rate_date=?,
                                  gross=?, vat=?, vat_mode=?, vat_share=?, paid_date=?, pay_method=?, ai_model=? WHERE id = ? AND status = \'draft\'')
                        ->execute([$date > date('Y-m-d') ? date('Y-m-d') : $date, mb_substr((string)($ai['supplier'] ?? ''), 0, 200), isset(wf_countries()[$country]) ? $country : 'DK',
                            mb_substr((string)($ai['supplier_vat'] ?? ''), 0, 30), mb_substr((string)($ai['doc_no'] ?? ''), 0, 60), mb_substr((string)($ai['description'] ?? ''), 0, 300),
                            $cat, $cur, $rate, $rd, wf_to_cents((string)($ai['total'] ?? '0')) ?? 0, $mode === 'dk' ? (wf_to_cents((string)($ai['vat'] ?? '0')) ?? 0) : 0, $mode,
                            wf_exp_share($cat, $co), !empty($ai['is_paid']) ? $date : null, !empty($ai['is_paid']) ? 'card' : '', $ai['model'], $id]);
                } catch (RuntimeException $ex) {
                    $aiErr = $ex->getMessage();
                }
            }
            wf_json(['ok' => true, 'id' => $id, 'ai' => $ai ? ['confident' => (bool)($ai['confident'] ?? false), 'notes' => (string)($ai['notes'] ?? ''), 'is_receipt' => (bool)($ai['is_receipt'] ?? true)] : null, 'ai_error' => $aiErr]);
        }

        case 'expense_save': {
            need_post();
            $id = (int)($in['id'] ?? 0);
            if ($id) {
                $e = wf_exp_load($db, $id);
                if (!$e) {
                    wf_fail('not_found', 404);
                }
                if ($e['status'] !== 'draft') {
                    wf_fail('expense_locked', 409);
                }
            }
            $cats = wf_exp_categories();
            $cat = isset($cats[$in['category'] ?? '']) ? $in['category'] : 'misc';
            $mode = in_array($in['vat_mode'] ?? '', WF_VAT_MODES, true) ? $in['vat_mode'] : 'dk';
            $cur = s($in, 'currency', 3) ?: 'DKK';
            if (!in_array($cur, wf_cfg('currencies'), true)) {
                wf_fail('bad_currency');
            }
            $gross = wf_to_cents($in['gross'] ?? '', true);
            // Moms-Feld zählt nur bei dänischer Moms; bei EU-Einkauf/keine Moms bleibt es leer
            $vatIn = trim((string)($in['vat'] ?? ''));
            if ($mode === 'dk' && $vatIn === '') {
                wf_fail('vat_missing');
            }
            $vat = $mode === 'dk' ? wf_to_cents($vatIn, true) : 0;
            if ($gross === null || $vat === null) {
                wf_fail('bad_amount');
            }
            $date = date_or_null($in, 'date') ?? date('Y-m-d');
            $rate = inv_rate_in($in, $cur);
            $rd = $cur === 'DKK' ? null : (date_or_null($in, 'rate_date') ?? $date);
            if ($cur !== 'DKK' && (float)$rate <= 0 && ($r = wf_rate($cur))) {
                [$rate, $rd] = [$r['rate'], $r['date']];
            }
            $share = isset($in['vat_share']) && $in['vat_share'] !== '' ? max(0, min(100, (int)$in['vat_share'])) : wf_exp_share($cat, wf_company());
            $country = s($in, 'supplier_country', 2) ?: 'DK';
            if (!isset(wf_countries()[$country])) {
                wf_fail('bad_country');
            }
            $paid = date_or_null($in, 'paid_date');
            $vals = [$date, s($in, 'supplier', 200), $country, s($in, 'supplier_vat', 30), s($in, 'doc_no', 60), s($in, 'description', 300), $cat, $cur, $rate, $rd,
                $gross, $mode === 'dk' ? $vat : 0, $mode, $share, s($in, 'no_receipt', 300), s($in, 'note', 2000), $paid, $paid ? (s($in, 'pay_method', 20) ?: 'bank') : ''];
            if ($id) {
                $db->prepare("UPDATE expenses SET date=?, supplier=?, supplier_country=?, supplier_vat=?, doc_no=?, description=?, category=?, currency=?, rate=?, rate_date=?,
                              gross=?, vat=?, vat_mode=?, vat_share=?, no_receipt=?, note=?, paid_date=?, pay_method=? WHERE id = ? AND status = 'draft'")->execute([...$vals, $id]);
            } else {
                $db->prepare('INSERT INTO expenses (date, supplier, supplier_country, supplier_vat, doc_no, description, category, currency, rate, rate_date, gross, vat, vat_mode, vat_share,
                              no_receipt, note, paid_date, pay_method, created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')->execute([...$vals, $user['name']]);
                $id = (int)$db->lastInsertId();
            }
            $c = wf_exp_calc($gross, $mode === 'dk' ? $vat : 0, $mode, $share, $rate);
            $db->prepare("UPDATE expenses SET gross_dkk=?, vat_dkk=?, net_dkk=?, rc_vat_dkk=?, deduct_dkk=? WHERE id = ? AND status = 'draft'")->execute([$c['gross_dkk'], $c['vat_dkk'], $c['net_dkk'], $c['rc_vat_dkk'], $c['deduct_dkk'], $id]);
            wf_json(['ok' => true, 'id' => $id, 'calc' => $c + ['vat_share' => $share, 'rate' => $rate]]);
        }

        case 'expense_approve': {
            need_post();
            try {
                $n = wf_exp_approve($db, (int)($in['id'] ?? 0), $user['name']);
            } catch (RuntimeException $e) {
                wf_fail($e->getMessage());
            }
            wf_archive_queue($db, 'expense', (string)(int)$in['id']);
            wf_json(['ok' => true, 'number' => $n]);
        }

        case 'expense_delete': {
            need_post();
            $e = wf_exp_load($db, (int)($in['id'] ?? 0));
            if (!$e || $e['status'] !== 'draft') {
                wf_fail('expense_locked', 409);
            }
            $db->prepare("DELETE FROM expenses WHERE id = ? AND status = 'draft'")->execute([$e['id']]);
            $db->prepare("UPDATE bank_tx SET match_type = NULL, match_id = NULL, matched_at = NULL, matched_by = NULL WHERE match_type = 'expense' AND match_id = ?")->execute([$e['id']]);
            if ($e['file_stored'] && !(int)$db->query('SELECT COUNT(*) FROM expenses WHERE file_stored = ' . $db->quote($e['file_stored']))->fetchColumn()) {
                @unlink(rtrim((string)wf_cfg('data_dir'), '/') . '/uploads/' . $e['file_stored']);
            }
            wf_json(['ok' => true]);
        }

        case 'expense_reverse': {
            need_post();
            try {
                $nid = wf_exp_reverse($db, (int)($in['id'] ?? 0), $user['name'], s($in, 'reason', 300));
            } catch (RuntimeException $e) {
                wf_fail($e->getMessage());
            }
            wf_archive_queue($db, 'expense', (string)$nid);
            wf_json(['ok' => true, 'id' => $nid]);
        }

        // Zahlungsdatum einer gebuchten Ausgabe setzen/entfernen (bleibt aenderbar)
        case 'expense_paid': {
            need_post();
            $paid = date_or_null($in, 'paid_date');
            $db->prepare("UPDATE expenses SET paid_date = ?, pay_method = ? WHERE id = ?")->execute([$paid, $paid ? (s($in, 'pay_method', 20) ?: 'bank') : '', (int)($in['id'] ?? 0)]);
            wf_json(['ok' => true]);
        }

        case 'ai_key_save': {
            need_post();
            $k = trim((string)($in['key'] ?? ''));
            if ($k !== '' && !preg_match('/^sk-ant-[A-Za-z0-9_\-]{20,}$/', $k)) {
                wf_fail('ai_bad_key');
            }
            $db->prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('anthropic_key', ?)")->execute([$k]);
            wf_json(['ok' => true]);
        }

        // ---------- Kontoauszug ----------
        case 'bank_import': {
            need_post();
            $f = $_FILES['file'] ?? null;
            if (!$f || $f['error'] !== UPLOAD_ERR_OK || !is_uploaded_file($f['tmp_name']) || $f['size'] > 5000000) {
                wf_fail('upload_failed');
            }
            try {
                $rows = wf_csv_parse((string)file_get_contents($f['tmp_name']));
            } catch (RuntimeException $e) {
                wf_fail($e->getMessage());
            }
            $added = wf_bank_import($db, $rows);
            $auto = wf_bank_automatch($db, $user['name']);
            wf_journal($db, $user['name'], 'bank_import', null, ['rows' => count($rows), 'new' => $added, 'auto' => $auto]);
            wf_json(['ok' => true, 'rows' => count($rows), 'added' => $added, 'auto' => $auto]);
        }

        case 'bank': {
            $only = ($_GET['show'] ?? 'open') === 'open';
            $rows = $db->query('SELECT * FROM bank_tx' . ($only ? ' WHERE match_type IS NULL' : '') . ' ORDER BY date DESC, id DESC LIMIT 500')->fetchAll();
            foreach ($rows as &$r) {
                if (!$r['match_type']) {
                    $r['candidates'] = array_slice(wf_bank_candidates($db, $r), 0, 4);
                } elseif ($r['match_type'] === 'invoice') {
                    $r['match_label'] = (string)$db->query('SELECT number FROM invoices WHERE id = ' . (int)$r['match_id'])->fetchColumn();
                } elseif ($r['match_type'] === 'expense') {
                    $r['match_label'] = (string)$db->query('SELECT COALESCE(number, \'\') || \' · \' || supplier FROM expenses WHERE id = ' . (int)$r['match_id'])->fetchColumn();
                }
            }
            unset($r);
            wf_json(['ok' => true, 'tx' => $rows, 'open' => (int)$db->query('SELECT COUNT(*) FROM bank_tx WHERE match_type IS NULL')->fetchColumn()]);
        }

        case 'bank_match': {
            need_post();
            $type = (string)($in['type'] ?? '');
            if (in_array($type, ['private', 'transfer', 'other'], true) && trim((string)($in['note'] ?? '')) === '' && $type === 'other') {
                wf_fail('note_required');
            }
            try {
                wf_bank_match($db, (int)($in['tx_id'] ?? 0), $type, (int)($in['id'] ?? 0), $user['name'], s($in, 'note', 200));
            } catch (RuntimeException $e) {
                wf_fail($e->getMessage());
            }
            wf_json(['ok' => true]);
        }

        // Zuordnung loesen; bei Rechnung wird die Zahlung per Gegenbuchung storniert
        case 'bank_unmatch': {
            need_post();
            $st = $db->prepare('SELECT * FROM bank_tx WHERE id = ? AND match_type IS NOT NULL');
            $st->execute([(int)($in['tx_id'] ?? 0)]);
            $tx = $st->fetch();
            if (!$tx) {
                wf_fail('not_found', 404);
            }
            $db->beginTransaction();
            if ($tx['match_type'] === 'invoice') {
                $p = $db->prepare("SELECT p.* FROM invoice_payments p WHERE p.invoice_id = ? AND p.date = ? AND p.amount > 0 AND p.method = 'bank'
                                   AND NOT EXISTS (SELECT 1 FROM invoice_payments r WHERE r.reverses = p.id) ORDER BY p.id DESC LIMIT 1");
                $p->execute([$tx['match_id'], $tx['date']]);
                if ($pay = $p->fetch()) {
                    $db->prepare('INSERT INTO invoice_payments (invoice_id, date, amount, method, note, reverses, created_by) VALUES (?,?,?,?,?,?,?)')
                        ->execute([$pay['invoice_id'], date('Y-m-d'), -(int)$pay['amount'], 'bank', 'Storno Bankzuordnung', $pay['id'], $user['name']]);
                    wf_journal($db, $user['name'], 'payment_reversal', (int)$pay['invoice_id'], ['reverses' => (int)$pay['id'], 'amount' => -(int)$pay['amount'], 'bank_tx' => (int)$tx['id']]);
                }
            } elseif ($tx['match_type'] === 'expense') {
                $db->prepare("UPDATE expenses SET paid_date = NULL, pay_method = '' WHERE id = ?")->execute([$tx['match_id']]);
            }
            $db->prepare('UPDATE bank_tx SET match_type = NULL, match_id = NULL, match_note = \'\', matched_at = NULL, matched_by = NULL WHERE id = ?')->execute([$tx['id']]);
            $db->commit();
            if ($tx['match_type'] === 'invoice') {
                wf_order_sync_pay($db, (int)$db->query('SELECT order_id FROM invoices WHERE id = ' . (int)$tx['match_id'])->fetchColumn() ?: null);
            }
            wf_json(['ok' => true]);
        }

        // Ausgabe aus Kontobewegung anlegen (Beleg danach fotografieren/anhaengen)
        case 'bank_to_expense': {
            need_post();
            $st = $db->prepare('SELECT * FROM bank_tx WHERE id = ? AND match_type IS NULL AND amount < 0');
            $st->execute([(int)($in['tx_id'] ?? 0)]);
            $tx = $st->fetch();
            if (!$tx) {
                wf_fail('not_found', 404);
            }
            $db->beginTransaction();
            $db->prepare("INSERT INTO expenses (date, supplier, description, gross, gross_dkk, vat_share, paid_date, pay_method, created_by) VALUES (?,?,?,?,?,100,?,'bank',?)")
                ->execute([$tx['date'], mb_substr($tx['text'], 0, 200), '', -(int)$tx['amount'], -(int)$tx['amount'], $tx['date'], $user['name']]);
            $id = (int)$db->lastInsertId();
            $db->prepare("UPDATE bank_tx SET match_type = 'expense', match_id = ?, matched_at = datetime('now'), matched_by = ? WHERE id = ?")->execute([$id, $user['name'], $tx['id']]);
            $db->commit();
            wf_json(['ok' => true, 'id' => $id]);
        }


        // ---------- Moms-Cockpit ----------
        case 'tax_overview': {
            $y = (int)($_GET['year'] ?? date('Y'));
            if ($y < 2000 || $y > 2100) {
                wf_fail('bad_date');
            }
            wf_json(['ok' => true] + wf_tax_overview($db, $y));
        }

        case 'tax_report': {
            $from = date_or_null($_GET, 'from');
            $to = date_or_null($_GET, 'to');
            if (!$from || !$to || $to < $from) {
                wf_fail('bad_date');
            }
            $v = $db->prepare('SELECT * FROM vat_returns WHERE period_from = ? AND period_to = ?');
            $v->execute([$from, $to]);
            $rep = $v->fetch() ?: null;
            if ($rep) {
                $rep['data'] = json_decode($rep['data'], true);
            }
            wf_json(['ok' => true, 'report' => wf_vat_report($db, $from, $to), 'reported' => $rep]);
        }

        // Zeitraum als bei SKAT gemeldet markieren: Zahlen werden eingefroren, Rechnungen in dem Zeitraum sind danach gesperrt
        case 'vat_return_mark': {
            need_post();
            $from = date_or_null($in, 'from');
            $to = date_or_null($in, 'to');
            $co = wf_company();
            $valid = false;
            foreach (wf_vat_periods((int)substr((string)$from, 0, 4), $co['moms_period']) as $p) {
                $valid = $valid || ($p['from'] === $from && $p['to'] === $to);
            }
            if (!$valid) {
                wf_fail('bad_period');
            }
            if ($to >= date('Y-m-d')) {
                wf_fail('period_running');
            }
            $prev = (string)($db->query('SELECT MAX(period_to) FROM vat_returns')->fetchColumn() ?: '');
            if ($prev !== '' && $from <= $prev) {
                wf_fail('period_locked');
            }
            $r = wf_vat_report($db, (string)$from, (string)$to);
            if ($r['drafts'] && empty($in['ignore_drafts'])) {
                wf_fail('period_drafts', 400, ['detail' => (string)$r['drafts']]);
            }
            $db->beginTransaction();
            $db->prepare('INSERT INTO vat_returns (period_from, period_to, data, momstilsvar, reported_by) VALUES (?,?,?,?,?)')
                ->execute([$from, $to, json_encode($r, JSON_UNESCAPED_UNICODE), $r['momstilsvar'], $user['name']]);
            wf_journal($db, $user['name'], 'vat_return', null, ['from' => $from, 'to' => $to, 'momstilsvar' => $r['momstilsvar'], 'salgsmoms' => $r['salgsmoms'], 'koebsmoms' => $r['koebsmoms']]);
            $db->commit();
            wf_json(['ok' => true]);
        }

        case 'eu_sales_mark': {
            need_post();
            $from = date_or_null($in, 'from');
            if (!$from || !preg_match('/-(01|04|07|10)-01$/', $from)) {
                wf_fail('bad_period');
            }
            $db->prepare("INSERT OR REPLACE INTO meta (key, value) VALUES (?, datetime('now','localtime'))")->execute(['eu_reported:' . $from]);
            wf_journal($db, $user['name'], 'eu_sales_reported', null, ['quarter_from' => $from]);
            wf_json(['ok' => true]);
        }

        case 'revisor_zip': {
            $y = (int)($_GET['year'] ?? 0);
            if ($y < 2000 || $y > 2100) {
                wf_fail('bad_date');
            }
            try {
                $f = wf_revisor_zip($db, $y);
            } catch (RuntimeException $e) {
                wf_fail($e->getMessage(), 500);
            }
            $co = wf_company();
            header('Content-Type: application/zip');
            header('Content-Disposition: attachment; filename="regnskab-' . $y . '-' . preg_replace('/\D/', '', (string)$co['cvr']) . '.zip"');
            header('Content-Length: ' . filesize($f));
            readfile($f);
            @unlink($f);
            exit;
        }

        // Notiz (z. B. aus dem WF-Launcher) in Auftragsfelder verteilen
        case 'note_parse': {
            need_post();
            $txt = s($in, 'text', 5000);
            if ($txt === '') {
                wf_fail('nothing');
            }
            wf_json(['ok' => true, 'note' => wf_note_parse($db, $txt)]);
        }


        // ---------- Archiv bei Dritten ----------
        // Nur die Archiv-Einstellungen speichern (unabhängig von den übrigen Firmendaten)
        case 'archive_save': {
            need_post();
            $c = wf_company();
            foreach (['archive_email', 'archive_from'] as $ak) {
                $v = s($in, $ak, 200);
                if ($v !== '' && !wf_email_ok($v)) {
                    wf_fail('bad_email', 400, ['detail' => $v]);
                }
                $c[$ak] = $v;
            }
            $du = preg_replace('~\?.*$~', '', s($in, 'drive_url', 400));
            if (preg_match('~^https://script\.google\.com/.*/dev$~', $du)) {
                wf_fail('drive_dev_url');
            }
            if ($du !== '' && !preg_match('~^https://script\.google\.com/(a/macros/[^/\s]+/|macros/)s/[\w-]+/exec$~', $du) && !(getenv('WF_TEST_DATA_DIR') && str_starts_with($du, 'http://127.0.0.1:'))) {
                wf_fail('bad_drive_url');
            }
            $c['drive_url'] = $du;
            wf_company_save($c);
            wf_json(['ok' => true, 'company' => wf_company()] + wf_archive_status($db));
        }

        case 'archive_status':
            wf_json(['ok' => true] + wf_archive_status($db));

        case 'archive_run': {
            need_post();
            if (!empty($in['all'])) {
                foreach ($db->query("SELECT id FROM invoices WHERE status = 'final'")->fetchAll(PDO::FETCH_COLUMN) as $iid) {
                    wf_archive_queue($db, 'invoice', (string)$iid);
                }
                foreach ($db->query("SELECT id FROM expenses WHERE status = 'final'")->fetchAll(PDO::FETCH_COLUMN) as $eid) {
                    wf_archive_queue($db, 'expense', (string)$eid);
                }
                $db->exec("UPDATE archive_queue SET attempts = 0 WHERE sent_at IS NULL");
            }
            if (!empty($in['backup'])) {
                $db->prepare('DELETE FROM archive_queue WHERE type = ? AND ref = ?')->execute(['backup', date('Y-m-d')]);
                wf_archive_queue($db, 'backup', date('Y-m-d'));
            }
            if (wf_archive_cfg()['mode'] === '') {
                wf_fail('archive_not_set');
            }
            $r = wf_archive_run($db, 20);
            wf_json(['ok' => true] + $r + ['status' => wf_archive_status($db)]);
        }

        case 'archive_test': {
            need_post();
            $cfg = wf_archive_cfg();
            if ($cfg['mode'] === '') {
                wf_fail('archive_not_set');
            }
            $txt = "Dieser Test zeigt: Das Archiv ist erreichbar.\nAb jetzt kommt hier jede festgeschriebene Rechnung, jeder gebuchte Beleg und einmal pro Woche eine Komplettsicherung an.";
            if (!wf_archive_send($cfg, ['folder' => '', 'subject' => 'Test ' . date('Y-m-d H.i'), 'text' => $txt, 'files' => []])) {
                wf_fail($cfg['mode'] === 'drive' ? 'drive_failed' : 'mail_failed', 502);
            }
            wf_json(['ok' => true, 'mode' => $cfg['mode']]);
        }

        // Zeitplan-Aufruf ohne geöffnete App: Adresse mit geheimem Schlüssel (einmalig erzeugt, auf Wunsch neu)
        case 'cron_info': {
            $k = (string)($db->query("SELECT value FROM meta WHERE key = 'cron_key'")->fetchColumn() ?: '');
            if ($k === '' || ($isPost && !empty($in['renew']))) {
                $k = bin2hex(random_bytes(20));
                $db->prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('cron_key', ?)")->execute([$k]);
            }
            $url = wf_public_base($db) . 'cron.php?key=' . $k;
            $mv = fn(string $k) => (string)($db->query("SELECT value FROM meta WHERE key = " . $db->quote($k))->fetchColumn() ?: '');
            $last = $mv('cron_last');
            $script = "// Wunsch-Fabrik: stündlich Kundenmails + Archiv verschicken, auch wenn die App zu ist.\n"
                . "// Einfügen unter script.google.com (z. B. im Projekt vom Drive-Archiv als neue Datei), speichern,\n"
                . "// oben die Funktion „einrichten“ auswählen und einmal auf „Ausführen“ tippen (Zugriff erlauben).\n"
                . "const WF_CRON_URL = '$url';\n\n"
                . "function wunschFabrikPing() {\n  UrlFetchApp.fetch(WF_CRON_URL, { muteHttpExceptions: true });\n}\n\n"
                . "function einrichten() {\n  ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'wunschFabrikPing'; })\n"
                . "    .forEach(function (t) { ScriptApp.deleteTrigger(t); });\n  ScriptApp.newTrigger('wunschFabrikPing').timeBased().everyHours(1).create();\n  wunschFabrikPing();\n}\n";
            $due = (int)$db->query("SELECT COUNT(*) FROM orders WHERE status = 'delivered' AND deleted_at IS NULL AND followup_at IS NULL AND shipped_at IS NOT NULL AND shipped_at >= datetime('now', '-30 days')")->fetchColumn();
            $next = (string)($db->query("SELECT MIN(datetime(shipped_at, '+7 days')) FROM orders WHERE status = 'delivered' AND deleted_at IS NULL AND followup_at IS NULL AND shipped_at >= datetime('now', '-30 days')")->fetchColumn() ?: '');
            $sc = wf_smtp_cfg();
            wf_json(['ok' => true, 'smtp' => $sc ? ['host' => $sc['host'], 'port' => (int)$sc['port'], 'user' => $sc['user'], 'pass_set' => true] : null, 'url' => $url, 'last' => $last, 'result' => $mv('cron_result'), 'denied' => $mv('cron_denied'), 'error' => $mv('cron_error'), 'mail_ok' => $mv('mail_last_ok'), 'mail_error' => $mv('mail_last_error'),
                'waiting' => $due, 'next' => $next, 'script' => $script]);
        }

        // Probe-Mail an eine Adresse (Standard: eigene) – so sieht der Kunde die Mails, und man sieht, ob one.com zustellt
        case 'mail_test': {
            need_post();
            $to = s($in, 'to', 200) ?: (string)wf_company()['email'];
            if (!wf_email_ok($to)) {
                wf_fail('bad_email', 400, ['detail' => $to]);
            }
            $s = wf_mail_settings();
            if (!wf_email_ok($s['from'])) {
                wf_fail('no_sender');
            }
            $T = wf_cm_text('de');
            $track = wf_public_base($db) . 'verfolgen.php?t=' . str_repeat('0', 48);
            $text = "Hallo,\n\ndies ist eine Probe-Mail aus der Auftrags-App. So sehen Kundenmails aus – mit Knopf:\n\n$track\n\nKommt diese Mail an (auch den Spam-Ordner prüfen), funktioniert der Versand.\n\n" . strtr($T['regards'], ['{owner}' => (string)wf_company()['owner'], '{company}' => $s['name']]);
            if (!wf_mail($to, $s['from'], 'Probe-Mail Wunsch-Fabrik Aufträge', $text, [], $s['name'], wf_cm_html($text, $T['buttons'], $track))) {
                wf_json(['ok' => false, 'error' => 'mail_failed', 'detail' => (string)($GLOBALS['wf_mail_err'] ?? '')], 502);
            }
            wf_json(['ok' => true, 'to' => $to, 'via' => wf_smtp_cfg() ? 'smtp' : 'mail']);
        }

        // SMTP-Zugang speichern (Passwort leer = bisheriges behalten; host leer = SMTP aus)
        case 'smtp_save': {
            need_post();
            $old = wf_smtp_cfg() ?? [];
            $host = s($in, 'host', 120);
            if ($host === '') {
                $db->exec("DELETE FROM meta WHERE key = 'smtp'");
                wf_json(['ok' => true, 'smtp' => null]);
            }
            if (!preg_match('/^[a-z0-9.\-]+$/i', $host)) {
                wf_fail('bad_host');
            }
            $port = (int)($in['port'] ?? 465);
            if (!in_array($port, [465, 587, 25, 2525], true) && !getenv('WF_TEST_DATA_DIR')) {
                wf_fail('bad_port');
            }
            $user = s($in, 'user', 200);
            $pass = (string)($in['pass'] ?? '');
            $cfg = ['host' => $host, 'port' => $port, 'user' => $user, 'pass' => $pass !== '' ? $pass : (string)($old['pass'] ?? '')];
            $db->prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('smtp', ?)")->execute([json_encode($cfg)]);
            wf_json(['ok' => true, 'smtp' => ['host' => $host, 'port' => $port, 'user' => $user, 'pass_set' => $cfg['pass'] !== '']]);
        }

        // Apps Script für Google Drive (Geheimwort wird einmalig erzeugt)
        case 'drive_script': {
            $co = wf_company();
            if (empty($co['drive_secret'])) {
                $co['drive_secret'] = bin2hex(random_bytes(16));
                wf_company_save($co);
            }
            wf_json(['ok' => true, 'script' => wf_drive_script($co['drive_secret'])]);
        }

        // Kunde löschen (doppelt bestätigt). Mit festgeschriebenen Rechnungen: Aufbewahrungspflicht -> nur Personendaten löschen.
        case 'customer_delete': {
            need_post();
            $id = (int)($in['id'] ?? 0);
            if (($in['confirm'] ?? '') !== 'DELETE') {
                wf_fail('confirm_required');
            }
            $cs = $db->prepare('SELECT * FROM customers WHERE id = ?');
            $cs->execute([$id]);
            if (!$cs->fetch()) {
                wf_fail('not_found', 404);
            }
            $finals = (int)$db->query("SELECT COUNT(*) FROM invoices WHERE customer_id = $id AND status = 'final'")->fetchColumn();
            if ($finals) {
                $db->prepare("UPDATE customers SET name = 'Gelöscht #' || id, company = '', email = '', phone = '', address = '', notes = '', vat_id = '', vat_checked_name = '', anonymized_at = datetime('now') WHERE id = ?")->execute([$id]);
                wf_touch();
                wf_json(['ok' => true, 'mode' => 'anonymized', 'invoices' => $finals]);
            }
            $dir = rtrim((string)wf_cfg('data_dir'), '/') . '/uploads/';
            $db->beginTransaction();
            $orders = $db->query("SELECT id FROM orders WHERE customer_id = $id")->fetchAll(PDO::FETCH_COLUMN);
            $files = [];
            foreach ($orders as $oid) {
                foreach ($db->query('SELECT stored_name FROM order_files WHERE order_id = ' . (int)$oid)->fetchAll(PDO::FETCH_COLUMN) as $fn) {
                    $files[] = $fn;
                }
            }
            $db->exec("DELETE FROM invoices WHERE customer_id = $id AND status = 'draft'");
            $db->exec("DELETE FROM orders WHERE customer_id = $id");
            $db->prepare('DELETE FROM customers WHERE id = ?')->execute([$id]);
            $db->commit();
            foreach ($files as $fn) {
                @unlink($dir . $fn);
                array_map('unlink', glob($dir . 'thumbs/' . $fn . '.*') ?: []);
            }
            wf_touch();
            wf_json(['ok' => true, 'mode' => 'deleted', 'orders' => count($orders)]);
        }

        // Testphase: alle Rechnungen/Belege löschen, Nummern starten neu. Nach „Echtbetrieb starten“ für immer gesperrt.
        case 'accounting_reset': {
            need_post();
            if (($in['confirm'] ?? '') !== 'RESET') {
                wf_fail('confirm_required');
            }
            if (wf_is_live($db)) {
                wf_fail('live_locked', 409);
            }
            wf_json(['ok' => true] + wf_accounting_reset($db));
        }

        // Auftragsnummern neu ordnen (vom Inhaber per Knopf, doppelt bestätigt): Papierkorb endgültig leeren und
        // übrige Aufträge ab Startnummer fortlaufend nummerieren. Gesperrt, sobald eine festgeschriebene Rechnung
        // auf einen Auftrag verweist (deren Text nennt die Auftragsnummer).
        case 'orders_renumber_info':
            wf_json(['ok' => true, 'trash' => (int)$db->query('SELECT COUNT(*) FROM orders WHERE deleted_at IS NOT NULL')->fetchColumn(),
                'active' => (int)$db->query('SELECT COUNT(*) FROM orders WHERE deleted_at IS NULL')->fetchColumn(),
                'blocked' => (int)$db->query("SELECT COUNT(*) FROM invoices WHERE status = 'final' AND order_id IS NOT NULL")->fetchColumn(),
                'start' => wf_order_nr_start($db, date('Y')), 'next' => wf_next_order_nr($db)]);

        case 'orders_renumber': {
            need_post();
            if (($in['confirm'] ?? '') !== 'RENUMBER') {
                wf_fail('confirm_required');
            }
            if ((int)$db->query("SELECT COUNT(*) FROM invoices WHERE status = 'final' AND order_id IS NOT NULL")->fetchColumn()) {
                wf_fail('renumber_blocked', 409);
            }
            $start = max(1, min(9000, (int)($in['start'] ?? 1)));
            $db->prepare('INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)')->execute(['order_nr_start_' . date('Y'), (string)$start]);
            $r = wf_orders_reset_numbers($db);
            $db->prepare('INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)')->execute(['orders_renumbered_last', date('Y-m-d H:i:s') . ' ' . $user['name'] . ' ' . json_encode($r)]);
            wf_touch();
            wf_json(['ok' => true] + $r + ['next' => wf_next_order_nr($db)]);
        }

        case 'go_live': {
            need_post();
            if (($in['confirm'] ?? '') !== 'LIVE') {
                wf_fail('confirm_required');
            }
            if (!wf_is_live($db)) {
                $db->prepare("INSERT INTO meta (key, value) VALUES ('live_since', datetime('now','localtime'))")->execute();
                wf_journal($db, $user['name'], 'go_live', null, []);
            }
            wf_json(['ok' => true]);
        }

        case 'journal_verify':
            wf_json(['ok' => true] + wf_journal_verify($db));

        default:
            wf_fail('unknown_action', 404);
    }
} catch (Throwable $e) {
    if ($db->inTransaction()) {
        $db->rollBack();
    }
    // Datenbank-Sperren (Trigger) als verstaendlicher Fehler statt Serverfehler
    if (preg_match('/(invoice_locked|payment_locked|journal_locked|invoice_not_final|expense_locked|confirmation_locked|period_locked)/', $e->getMessage(), $m)) {
        wf_fail($m[1], 409);
    }
    error_log('auftraege api: ' . $e->getMessage());
    wf_fail('server_error', 500);
}
