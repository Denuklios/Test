<?php
/**
 * Lizenzserver für StickStudio, FräsStudio und LaserStudio – gemeinsame Funktionen.
 *
 * - Schlüssel wie „LSR-7K2QX-M9D4T-HB3WN-R8P6C“ (Crockford-Base32, Prüfzeichen am Ende), wie desktop/license.js
 * - Aktivierung je Gerät (Standard 2), das Programm meldet sich alle 7 Tage, Freigabe gilt offline 30 Tage
 * - Freigabe = base64url(JSON) + "." + base64url(Ed25519-Signatur) – identisch zum früheren Node-Server
 * - Datenbank: die des Shops (db.php / db_config.php im Website-Hauptordner), Tabellen lic_*
 * - Der private Signaturschlüssel wird beim ersten Aufruf auf dem Server erzeugt und liegt nur in der
 *   Datenbank (Tabelle lic_settings) – nie im Git.
 */

date_default_timezone_set('Europe/Copenhagen');

const LIC_PRODUCTS = [
    'stick' => ['code' => 'STK', 'name' => 'StickStudio'],
    'fraes' => ['code' => 'FRS', 'name' => 'FräsStudio'],
    'laser' => ['code' => 'LSR', 'name' => 'LaserStudio'],
];
const LIC_DAY = 86400000;          // Millisekunden (die Programme rechnen mit Date.now())
const LIC_CHECK_DAYS = 7;          // so oft fragt das Programm nach
const LIC_OFFLINE_DAYS = 30;       // so lange gilt eine Freigabe ohne Internet
const LIC_UPDATE_DAYS = 365;       // Updates inklusive ab Kauf bzw. je Verlängerung
const LIC_ALPHA = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const LIC_LANGS = ['de', 'en', 'da'];
const LIC_SHOP = 'https://www.wunsch-fabrik.dk/software/';

/** Datenbank des Shops finden (software/lizenz/ liegt zwei Ebenen unter dem Hauptordner). */
function lic_require_shop_db() {
    $dir = __DIR__;
    for ($i = 0; $i < 4; $i++) {
        $dir = dirname($dir);
        if (is_file($dir . '/db.php') && is_file($dir . '/db_config.php')) {
            require_once $dir . '/db.php';
            return true;
        }
    }
    // Für Tests ohne Shop: eigene Zugangsdaten in lizenz/config.php (nicht im Git)
    if (is_file(__DIR__ . '/config.php')) {
        require_once __DIR__ . '/config.php';
        return true;
    }
    return false;
}

function lic_now() { return (int)floor(microtime(true) * 1000); }

function lic_db() {
    static $db = null;
    if ($db) return $db;
    if (!lic_require_shop_db()) return null;
    if (function_exists('wf_db_connect')) {
        $db = wf_db_connect();
    } else {
        $db = @new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);
        if ($db->connect_errno) return $db = null;
        $db->set_charset('utf8mb4');
    }
    if ($db) { lic_tables($db); lic_cleanup($db); }
    return $db;
}

/** Einmalige Aufräumarbeiten (je Schlüssel nur einmal) */
function lic_cleanup($db) {
    $r = $db->query("SELECT v FROM lic_settings WHERE k = 'cleanup_v1'");
    if ($r && $r->num_rows) return;
    // Test-Bestätigung vom Einrichten der Sicherheitshinweise (kein echter Nutzer)
    $db->query("DELETE FROM lic_acks WHERE install = 'test-claude' AND lkey = '' AND machine = ''");
    $db->query("INSERT IGNORE INTO lic_settings (k, v) VALUES ('cleanup_v1', '1')");
}

function lic_tables($db) {
    $db->query("CREATE TABLE IF NOT EXISTS lic_licenses (
        id INT AUTO_INCREMENT PRIMARY KEY,
        lkey VARCHAR(32) NOT NULL UNIQUE,
        product VARCHAR(16) NOT NULL,
        name VARCHAR(200) NOT NULL DEFAULT '',
        email VARCHAR(200) NOT NULL DEFAULT '',
        max_devices INT NOT NULL DEFAULT 2,
        revoked BIGINT NOT NULL DEFAULT 0,
        order_id VARCHAR(100) NOT NULL DEFAULT '',
        note TEXT,
        lang VARCHAR(4) NOT NULL DEFAULT '',
        created BIGINT NOT NULL,
        updates_until BIGINT NOT NULL DEFAULT 0,
        upd_reminded BIGINT NOT NULL DEFAULT 0,
        INDEX idx_email (email),
        INDEX idx_order (order_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    $db->query("CREATE TABLE IF NOT EXISTS lic_devices (
        id INT AUTO_INCREMENT PRIMARY KEY,
        license_id INT NOT NULL,
        machine VARCHAR(128) NOT NULL,
        label VARCHAR(100) NOT NULL DEFAULT '',
        version VARCHAR(30) NOT NULL DEFAULT '',
        ip VARCHAR(64) NOT NULL DEFAULT '',
        first BIGINT NOT NULL,
        last BIGINT NOT NULL,
        UNIQUE KEY uq_dev (license_id, machine)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    $db->query("CREATE TABLE IF NOT EXISTS lic_settings (
        k VARCHAR(64) PRIMARY KEY,
        v TEXT NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    $db->query("CREATE TABLE IF NOT EXISTS lic_orders (
        id INT AUTO_INCREMENT PRIMARY KEY,
        product VARCHAR(16) NOT NULL,
        name VARCHAR(200) NOT NULL DEFAULT '',
        email VARCHAR(200) NOT NULL DEFAULT '',
        company VARCHAR(200) NOT NULL DEFAULT '',
        vat VARCHAR(40) NOT NULL DEFAULT '',
        address TEXT,
        country VARCHAR(60) NOT NULL DEFAULT '',
        lang VARCHAR(4) NOT NULL DEFAULT 'de',
        price VARCHAR(80) NOT NULL DEFAULT '',
        ip VARCHAR(64) NOT NULL DEFAULT '',
        created BIGINT NOT NULL,
        done BIGINT NOT NULL DEFAULT 0,
        license_id INT NOT NULL DEFAULT 0,
        INDEX idx_created (created)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    $db->query("CREATE TABLE IF NOT EXISTS lic_acks (
        id INT AUTO_INCREMENT PRIMARY KEY,
        at BIGINT NOT NULL,
        client_at BIGINT NOT NULL DEFAULT 0,
        product VARCHAR(16) NOT NULL DEFAULT '',
        version VARCHAR(30) NOT NULL DEFAULT '',
        text_version VARCHAR(20) NOT NULL DEFAULT '',
        lang VARCHAR(4) NOT NULL DEFAULT '',
        lkey VARCHAR(32) NOT NULL DEFAULT '',
        machine VARCHAR(128) NOT NULL DEFAULT '',
        install VARCHAR(40) NOT NULL DEFAULT '',
        status VARCHAR(20) NOT NULL DEFAULT '',
        dont_show TINYINT NOT NULL DEFAULT 0,
        ip VARCHAR(64) NOT NULL DEFAULT '',
        INDEX idx_key (lkey), INDEX idx_at (at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    $db->query("CREATE TABLE IF NOT EXISTS lic_downloads (
        id INT AUTO_INCREMENT PRIMARY KEY,
        at BIGINT NOT NULL,
        product VARCHAR(16) NOT NULL,
        os VARCHAR(8) NOT NULL DEFAULT '',
        country CHAR(2) NOT NULL DEFAULT '',
        lang VARCHAR(4) NOT NULL DEFAULT '',
        INDEX idx_at (at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    $db->query("CREATE TABLE IF NOT EXISTS lic_log (
        id INT AUTO_INCREMENT PRIMARY KEY,
        at BIGINT NOT NULL,
        what VARCHAR(40) NOT NULL,
        info VARCHAR(255) NOT NULL DEFAULT '',
        INDEX idx_at (at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
}

function lic_q($sql, $types = '', ...$args) {
    $db = lic_db();
    $st = $db->prepare($sql);
    if (!$st) throw new Exception('SQL: ' . $db->error);
    if ($types !== '') $st->bind_param($types, ...$args);
    $st->execute();
    $r = $st->get_result();
    $out = $r ? $r->fetch_all(MYSQLI_ASSOC) : ['affected' => $st->affected_rows, 'id' => $st->insert_id];
    $st->close();
    return $out;
}
function lic_one($sql, $types = '', ...$args) {
    $r = lic_q($sql, $types, ...$args);
    return $r[0] ?? null;
}

function lic_setting($k, $default = '') {
    $r = lic_one('SELECT v FROM lic_settings WHERE k = ?', 's', $k);
    return $r ? $r['v'] : $default;
}
function lic_set_setting($k, $v) {
    lic_q('INSERT INTO lic_settings (k, v) VALUES (?, ?) ON DUPLICATE KEY UPDATE v = VALUES(v)', 'ss', $k, (string)$v);
}

function lic_log($what, $info = '') {
    lic_q('INSERT INTO lic_log (at, what, info) VALUES (?, ?, ?)', 'iss', lic_now(), $what, mb_substr((string)$info, 0, 255));
}

/* ─── Schlüssel ─────────────────────────────────────────────────────── */

function lic_checksum($body) {
    $s = 0;
    $n = strlen($body);
    for ($i = 0; $i < $n; $i++) {
        $pos = strpos(LIC_ALPHA, $body[$i]);
        // wie JavaScript indexOf: nicht enthaltene Zeichen (z. B. das L in „LSR“) zählen als -1
        $s = ($s * 31 + ($pos === false ? -1 : $pos) + 7 * ($i + 1)) % 32;
    }
    return LIC_ALPHA[$s];
}

function lic_make_key($product) {
    $code = LIC_PRODUCTS[$product]['code'];
    $bytes = random_bytes(19);
    $body = '';
    for ($i = 0; $i < 19; $i++) $body .= LIC_ALPHA[ord($bytes[$i]) % 32];
    $full = $body . lic_checksum($code . $body);
    return $code . '-' . substr($full, 0, 5) . '-' . substr($full, 5, 5) . '-' . substr($full, 10, 5) . '-' . substr($full, 15, 5);
}

/** Eingabe säubern (Leerzeichen, Kleinbuchstaben, O→0, I/L→1) und prüfen. Liefert den Schlüssel oder null. */
function lic_norm_key($input) {
    $s = mb_strtoupper((string)$input);
    $s = preg_replace('/[\s_–—]+/u', '-', $s);
    $s = trim($s, '-');
    if (!preg_match('/^([A-Z]{3})-?([0-9A-Z]{5})-?([0-9A-Z]{5})-?([0-9A-Z]{5})-?([0-9A-Z]{5})$/', $s, $m)) return null;
    for ($i = 2; $i <= 5; $i++) $m[$i] = strtr($m[$i], ['O' => '0', 'I' => '1', 'L' => '1']);
    $body = $m[2] . $m[3] . $m[4] . $m[5];
    for ($i = 0; $i < 20; $i++) if (strpos(LIC_ALPHA, $body[$i]) === false) return null;
    if (lic_checksum($m[1] . substr($body, 0, 19)) !== $body[19]) return null;
    return "$m[1]-$m[2]-$m[3]-$m[4]-$m[5]";
}

/* ─── Signatur (Ed25519) ────────────────────────────────────────────── */

function lic_b64u($bin) { return rtrim(strtr(base64_encode($bin), '+/', '-_'), '='); }
function lic_b64u_dec($s) { return base64_decode(strtr($s, '-_', '+/') . str_repeat('=', (4 - strlen($s) % 4) % 4)); }

/** Schlüsselpaar holen, beim allerersten Aufruf erzeugen. */
function lic_keypair() {
    static $kp = null;
    if ($kp) return $kp;
    $sec = lic_setting('signing_secret');
    if ($sec === '') {
        $pair = sodium_crypto_sign_keypair();
        $sec = base64_encode(sodium_crypto_sign_secretkey($pair));
        lic_set_setting('signing_secret', $sec);
        lic_log('schluessel-neu', 'Neuer Signaturschlüssel erzeugt');
        // falls zwei Aufrufe gleichzeitig kamen: der gespeicherte gilt
        $sec = lic_setting('signing_secret');
    }
    $secret = base64_decode($sec);
    return $kp = ['secret' => $secret, 'public' => sodium_crypto_sign_publickey_from_secretkey($secret)];
}

/** Öffentlicher Schlüssel im PEM-Format (SPKI), wie ihn desktop/license-public.pem erwartet. */
function lic_public_pem() {
    $der = hex2bin('302a300506032b6570032100') . lic_keypair()['public'];
    return "-----BEGIN PUBLIC KEY-----\n" . chunk_split(base64_encode($der), 64, "\n") . "-----END PUBLIC KEY-----\n";
}

function lic_sign_token(array $payload) {
    $body = lic_b64u(json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
    return $body . '.' . lic_b64u(sodium_crypto_sign_detached($body, lic_keypair()['secret']));
}

function lic_verify_token($token) {
    $p = explode('.', (string)$token);
    if (count($p) !== 2) return null;
    $sig = lic_b64u_dec($p[1]);
    if (strlen($sig) !== SODIUM_CRYPTO_SIGN_BYTES) return null;
    if (!sodium_crypto_sign_verify_detached($sig, $p[0], lic_keypair()['public'])) return null;
    return json_decode(lic_b64u_dec($p[0]), true);
}

function lic_grant($lic, $machine, $days = 0) {
    $t = lic_now();
    return lic_sign_token([
        'v' => 1,
        'p' => $lic['product'],
        'k' => substr(hash('sha256', $lic['lkey']), 0, 16),
        'm' => $machine,
        'n' => $lic['name'] !== '' ? $lic['name'] : $lic['email'],
        'u' => (int)$lic['updates_until'],
        'iat' => $t,
        'chk' => $t + LIC_CHECK_DAYS * LIC_DAY,
        'exp' => $t + ($days ?: LIC_OFFLINE_DAYS) * LIC_DAY,
    ]);
}

/* ─── Meldungen an die Programme ────────────────────────────────────── */

function lic_msg($lang, $id, ...$a) {
    $M = [
        'de' => [
            'key' => 'Der Lizenzschlüssel ist ungültig (Tippfehler?).', 'machine' => 'Gerätekennung fehlt.',
            'unknown' => 'Diesen Lizenzschlüssel gibt es nicht.', 'product' => 'Dieser Schlüssel gilt für %s.',
            'revoked' => 'Diese Lizenz wurde gesperrt. Bitte wende dich an den Verkäufer.',
            'devices' => 'Die Lizenz ist schon auf %d Gerät(en) aktiviert (erlaubt: %d). Auf einem alten Gerät unter „Lizenz“ → „Dieses Gerät freigeben“ abmelden oder den Verkäufer fragen.',
            'server' => 'Der Lizenzserver hat gerade ein Problem. Bitte später noch einmal versuchen.',
        ],
        'en' => [
            'key' => 'The license key is invalid (typo?).', 'machine' => 'Device ID missing.',
            'unknown' => 'This license key does not exist.', 'product' => 'This key is for %s.',
            'revoked' => 'This license has been revoked. Please contact the seller.',
            'devices' => 'The license is already activated on %d device(s) (allowed: %d). Sign out an old device under “License” → “Release this device” or ask the seller.',
            'server' => 'The license server has a problem right now. Please try again later.',
        ],
        'da' => [
            'key' => 'Licensnøglen er ugyldig (tastefejl?).', 'machine' => 'Enheds-id mangler.',
            'unknown' => 'Denne licensnøgle findes ikke.', 'product' => 'Denne nøgle gælder for %s.',
            'revoked' => 'Denne licens er blevet spærret. Kontakt venligst sælgeren.',
            'devices' => 'Licensen er allerede aktiveret på %d enhed(er) (tilladt: %d). Log en gammel enhed af under „Licens“ → „Frigiv denne enhed“, eller spørg sælgeren.',
            'server' => 'Licensserveren har et problem lige nu. Prøv venligst igen senere.',
        ],
    ];
    $L = $M[$lang] ?? $M['de'];
    return $a ? vsprintf($L[$id], $a) : $L[$id];
}

/* ─── Lizenzen ──────────────────────────────────────────────────────── */

function lic_by_key($key) { return lic_one('SELECT * FROM lic_licenses WHERE lkey = ?', 's', $key); }
function lic_by_id($id) { return lic_one('SELECT * FROM lic_licenses WHERE id = ?', 'i', (int)$id); }
function lic_devices($id) { return lic_q('SELECT * FROM lic_devices WHERE license_id = ? ORDER BY last DESC', 'i', (int)$id); }

function lic_fail($code, $error, $message) {
    return ['ok' => false, 'code' => $code, 'error' => $error, 'message' => $message];
}

/** Aktivieren oder regelmäßig prüfen. $b: {key, machine, product, label, version, lang} */
function lic_activate($b, $ip = '') {
    $lang = $b['lang'] ?? 'de';
    $key = lic_norm_key($b['key'] ?? '');
    if (!$key) return lic_fail(400, 'key', lic_msg($lang, 'key'));
    $machine = substr((string)($b['machine'] ?? ''), 0, 128);
    if (!preg_match('/^[0-9a-f]{32,64}$/', $machine)) return lic_fail(400, 'machine', lic_msg($lang, 'machine'));
    $lic = lic_by_key($key);
    if (!$lic) return lic_fail(404, 'unknown', lic_msg($lang, 'unknown'));
    if (!empty($b['product']) && $lic['product'] !== $b['product']) {
        return lic_fail(400, 'product', lic_msg($lang, 'product', LIC_PRODUCTS[$lic['product']]['name'] ?? $lic['product']));
    }
    if ((int)$lic['revoked']) return lic_fail(403, 'revoked', lic_msg($lang, 'revoked'));
    $have = lic_devices($lic['id']);
    $mine = null;
    foreach ($have as $d) if ($d['machine'] === $machine) $mine = $d;
    if (!$mine && count($have) >= (int)$lic['max_devices']) {
        return lic_fail(409, 'devices', lic_msg($lang, 'devices', count($have), (int)$lic['max_devices']));
    }
    $t = lic_now();
    $label = mb_substr((string)($b['label'] ?? ''), 0, 100);
    $version = mb_substr((string)($b['version'] ?? ''), 0, 30);
    if ($mine) {
        lic_q('UPDATE lic_devices SET last = ?, label = ?, version = ?, ip = ? WHERE id = ?', 'isssi',
            $t, $label !== '' ? $label : $mine['label'], $version, $ip, $mine['id']);
    } else {
        lic_q('INSERT INTO lic_devices (license_id, machine, label, version, ip, first, last) VALUES (?, ?, ?, ?, ?, ?, ?)', 'issssii',
            $lic['id'], $machine, $label, $version, $ip, $t, $t);
        lic_log('aktiviert', "$key · $label");
    }
    return [
        'ok' => true, 'token' => lic_grant($lic, $machine),
        'name' => $lic['name'] !== '' ? $lic['name'] : $lic['email'], 'product' => $lic['product'],
        'devices' => count($have) + ($mine ? 0 : 1), 'max' => (int)$lic['max_devices'],
        'updatesUntil' => (int)$lic['updates_until'],
    ];
}

function lic_deactivate($b) {
    $key = lic_norm_key($b['key'] ?? '');
    $lic = $key ? lic_by_key($key) : null;
    if (!$lic) return lic_fail(404, 'unknown', lic_msg($b['lang'] ?? 'de', 'unknown'));
    $r = lic_q('DELETE FROM lic_devices WHERE license_id = ? AND machine = ?', 'is', $lic['id'], (string)($b['machine'] ?? ''));
    if (($r['affected'] ?? 0) > 0) lic_log('freigegeben', $key);
    return ['ok' => true];
}

function lic_create($product, $name = '', $email = '', $max = 2, $note = '', $order = '', $lang = '', $updateDays = LIC_UPDATE_DAYS) {
    if (!isset(LIC_PRODUCTS[$product])) throw new Exception('Unbekanntes Programm');
    do { $key = lic_make_key($product); } while (lic_by_key($key));
    $t = lic_now();
    $max = max(1, min(50, (int)$max ?: 2));
    $lang = in_array($lang, LIC_LANGS, true) ? $lang : '';
    $upd = $t + max(0, (int)$updateDays) * LIC_DAY;
    lic_q('INSERT INTO lic_licenses (lkey, product, name, email, max_devices, note, order_id, created, updates_until, lang) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        'ssssissiis', $key, $product, mb_substr(trim($name), 0, 200), mb_strtolower(mb_substr(trim($email), 0, 200)), $max,
        mb_substr($note, 0, 2000), mb_substr($order, 0, 100), $t, $upd, $lang);
    lic_log('neu', "$key · " . ($email ?: $name));
    return lic_by_key($key);
}

/** Offline-Freischaltung für einen Rechner ohne Internet (Gerätecode aus dem Programm). */
function lic_offline_grant($id, $machine, $days = 365) {
    $lic = lic_by_id($id);
    if (!$lic) throw new Exception('Lizenz nicht gefunden');
    $machine = preg_replace('/[^0-9a-f]/', '', strtolower(trim((string)$machine)));
    if (!preg_match('/^[0-9a-f]{32,64}$/', $machine)) throw new Exception('Gerätecode ungültig');
    $t = lic_now();
    $a = lic_one('SELECT * FROM lic_devices WHERE license_id = ? AND machine = ?', 'is', $lic['id'], $machine);
    if ($a) lic_q('UPDATE lic_devices SET last = ? WHERE id = ?', 'ii', $t, $a['id']);
    else lic_q('INSERT INTO lic_devices (license_id, machine, label, first, last) VALUES (?, ?, ?, ?, ?)', 'issii', $lic['id'], $machine, 'Offline-Freischaltung', $t, $t);
    lic_log('offline', $lic['lkey']);
    return lic_grant($lic, $machine, max(1, min(3650, (int)$days)));
}

/* ─── E-Mail an den Käufer ──────────────────────────────────────────── */

function lic_mail_key($lic) {
    if (!filter_var($lic['email'], FILTER_VALIDATE_EMAIL)) return false;
    $lang = $lic['lang'] ?: 'de';
    $prog = LIC_PRODUCTS[$lic['product']]['name'];
    $upd = date('d.m.Y', (int)floor($lic['updates_until'] / 1000));
    $hi = $lic['name'] !== '' ? $lic['name'] : '';
    $base = LIC_SHOP . ($lang === 'de' ? '' : $lang . '/');
    $T = [
        'de' => ["Dein Lizenzschlüssel für $prog",
            "Hallo" . ($hi ? " $hi" : '') . ",\n\nvielen Dank für deinen Kauf von $prog!\n\nDein Lizenzschlüssel:\n\n    {$lic['lkey']}\n\nSo geht's:\n1. $prog herunterladen und installieren: {$base}?download={$lic['product']}\n2. Programm starten → „Lizenz“ → Schlüssel eingeben → „Aktivieren“.\n\nDie Lizenz gilt dauerhaft auf {$lic['max_devices']} Geräten. Updates sind bis $upd inklusive.\nEin Gerät gibst du im Programm unter „Lizenz“ → „Dieses Gerät freigeben“ wieder frei.\n\nFragen? Einfach auf diese E-Mail antworten.\n\nViele Grüße\nWunsch-Fabrik.dk\nTeglgård 1, Vilsbæk, 6330 Vilsbæk, Danmark · CVR 46733428\n"],
        'en' => ["Your license key for $prog",
            "Hello" . ($hi ? " $hi" : '') . ",\n\nthank you for buying $prog!\n\nYour license key:\n\n    {$lic['lkey']}\n\nHow to start:\n1. Download and install $prog: {$base}?download={$lic['product']}\n2. Start the program → “License” → enter the key → “Activate”.\n\nThe license is perpetual on {$lic['max_devices']} devices. Updates are included until $upd.\nYou can release a device in the program under “License” → “Release this device”.\n\nQuestions? Just reply to this email.\n\nBest regards\nWunsch-Fabrik.dk\nTeglgård 1, Vilsbæk, 6330 Vilsbæk, Denmark · CVR 46733428\n"],
        'da' => ["Din licensnøgle til $prog",
            "Hej" . ($hi ? " $hi" : '') . ",\n\ntak for dit køb af $prog!\n\nDin licensnøgle:\n\n    {$lic['lkey']}\n\nSådan kommer du i gang:\n1. Hent og installer $prog: {$base}?download={$lic['product']}\n2. Start programmet → „Licens“ → indtast nøglen → „Aktivér“.\n\nLicensen gælder permanent på {$lic['max_devices']} enheder. Opdateringer er inkluderet til $upd.\nDu frigiver en enhed i programmet under „Licens“ → „Frigiv denne enhed“.\n\nSpørgsmål? Svar blot på denne e-mail.\n\nVenlig hilsen\nWunsch-Fabrik.dk\nTeglgård 1, Vilsbæk, 6330 Vilsbæk, Danmark · CVR 46733428\n"],
    ];
    [$subject, $body] = $T[$lang] ?? $T['de'];
    $headers = "From: Wunsch-Fabrik.dk <hej@wunsch-fabrik.dk>\r\nReply-To: hej@wunsch-fabrik.dk\r\n"
        . "MIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: 8bit\r\n";
    $ok = @mail($lic['email'], '=?UTF-8?B?' . base64_encode($subject) . '?=', $body, $headers, '-f hej@wunsch-fabrik.dk');
    lic_log($ok ? 'mail' : 'mail-fehler', $lic['lkey'] . ' → ' . $lic['email']);
    return $ok;
}

/* ─── Bestellung ohne Zahlungsanbieter: Kunde bestellt, Wunsch-Fabrik schickt Rechnung, nach Zahlung den Schlüssel ─── */

// Nettopreise in Cent (gleich wie in links.js); jedes Land zahlt seine Mehrwertsteuer obendrauf (DE: 299 / 199 / 79 €)
const LIC_NET = ['stick' => 25126, 'fraes' => 16723, 'laser' => 6639];
const LIC_NET_RENEW = ['stick' => 5798, 'fraes' => 4118, 'laser' => 2437];
const LIC_VAT = ['AT' => 20, 'BE' => 21, 'BG' => 20, 'HR' => 25, 'CY' => 19, 'CZ' => 21, 'DK' => 25, 'EE' => 24, 'FI' => 25.5, 'FR' => 20,
    'DE' => 19, 'GR' => 24, 'HU' => 27, 'IE' => 23, 'IT' => 22, 'LV' => 21, 'LT' => 21, 'LU' => 17, 'MT' => 18, 'NL' => 21, 'PL' => 23,
    'PT' => 23, 'RO' => 21, 'SK' => 23, 'SI' => 22, 'ES' => 21, 'SE' => 25, 'GB' => 20, 'NO' => 25, 'CH' => 8.1, 'XX' => 0];
const LIC_EU = ['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE'];

/** Preis für ein Land als Text, z. B. „301,51 € inkl. 20 % MwSt. (AT)“. Firma mit USt-ID im EU-Ausland: netto (Reverse Charge). */
function lic_price_text($product, $country, $vatId = '', $lang = 'de') {
    $c = isset(LIC_VAT[$country]) ? $country : 'XX';
    $net = LIC_NET[$product];
    $W = ['de' => ['netto, Reverse Charge', 'netto, ggf. zzgl. örtlicher Steuern', 'inkl. %s %% MwSt.'],
          'en' => ['net, reverse charge', 'net, local taxes may apply', 'incl. %s%% VAT'],
          'da' => ['netto, omvendt betalingspligt', 'netto, evt. plus lokale afgifter', 'inkl. %s %% moms']][$lang] ?? null;
    if (!$W) { $W = ['netto, Reverse Charge', 'netto, ggf. zzgl. örtlicher Steuern', 'inkl. %s %% MwSt.']; $lang = 'de'; }
    $fmt = fn($cents) => $lang === 'en' ? '€' . number_format($cents / 100, $cents % 100 ? 2 : 0, '.', ',')
        : number_format($cents / 100, $cents % 100 ? 2 : 0, ',', '.') . ' €';
    if (trim($vatId) !== '' && in_array($c, LIC_EU, true) && $c !== 'DK') return $fmt($net) . " ({$W[0]}, $c)";
    if ($c === 'XX') return $fmt($net) . " ({$W[1]})";
    $rate = LIC_VAT[$c];
    $r = $lang === 'en' ? (string)$rate : str_replace('.', ',', (string)$rate);
    return $fmt((int)round($net * (100 + $rate) / 100)) . ' ' . sprintf($W[2], $r) . " ($c)";
}
const LIC_ORDER_MAIL = 'hej@wunsch-fabrik.dk';

function lic_mail($to, $subject, $body, $replyTo = LIC_ORDER_MAIL) {
    $headers = "From: Wunsch-Fabrik.dk <hej@wunsch-fabrik.dk>\r\nReply-To: $replyTo\r\n"
        . "MIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: 8bit\r\n";
    return @mail($to, '=?UTF-8?B?' . base64_encode($subject) . '?=', $body, $headers, '-f hej@wunsch-fabrik.dk');
}

function lic_order($b, $ip = '') {
    $clip = fn($v, $n) => mb_substr(trim(str_replace(["\r", "\0"], '', (string)($v ?? ''))), 0, $n);
    $product = (string)($b['product'] ?? '');
    $lang = in_array($b['lang'] ?? '', ['de', 'en', 'da'], true) ? $b['lang'] : 'de';
    $name = $clip($b['name'] ?? '', 200); $email = $clip($b['email'] ?? '', 200);
    $company = $clip($b['company'] ?? '', 200); $vat = $clip($b['vat'] ?? '', 40);
    $address = $clip($b['address'] ?? '', 500); $country = strtoupper($clip($b['country'] ?? '', 2));
    if (!isset(LIC_VAT[$country])) $country = 'XX';
    if (!isset(LIC_PRODUCTS[$product])) return ['ok' => false, 'error' => 'product'];
    if ($name === '' || !filter_var($email, FILTER_VALIDATE_EMAIL) || $address === '') return ['ok' => false, 'error' => 'fields'];
    if (empty($b['terms'])) return ['ok' => false, 'error' => 'terms'];
    if (!empty($b['website'])) return ['ok' => true];   // Falle für Spam-Programme
    // höchstens 5 Bestellungen je Stunde und Adresse
    $n = lic_one('SELECT COUNT(*) c FROM lic_orders WHERE ip = ? AND created > ?', 'si', $ip, lic_now() - 3600000);
    if ($n && (int)$n['c'] >= 5) return ['ok' => false, 'error' => 'rate'];
    $price = lic_price_text($product, $country, $vat, $lang);
    // Spalte für die längeren Preistexte verbreitern (einmalig)
    $col = lic_one("SELECT CHARACTER_MAXIMUM_LENGTH l FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'lic_orders' AND COLUMN_NAME = 'price'");
    if ($col && (int)$col['l'] < 80) lic_q('ALTER TABLE lic_orders MODIFY price VARCHAR(80) NOT NULL DEFAULT ""');
    lic_q('INSERT INTO lic_orders (product, name, email, company, vat, address, country, lang, price, ip, created) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
        'ssssssssssi', $product, $name, $email, $company, $vat, $address, $country, $lang, $price, $ip, lic_now());
    $id = lic_db()->insert_id;
    $nr = 'WF-' . date('Y') . '-' . str_pad((string)$id, 4, '0', STR_PAD_LEFT);
    $prog = LIC_PRODUCTS[$product]['name'];
    lic_log('bestellung', "$nr $prog → $email");
    // an Wunsch-Fabrik
    lic_mail(LIC_ORDER_MAIL, "Neue Bestellung $nr: $prog ($price)",
        "Neue Bestellung über www.wunsch-fabrik.dk/software/\n\nNummer: $nr\nProgramm: $prog\nPreis: $price\n\nName: $name\nE-Mail: $email\n"
        . ($company !== '' ? "Firma: $company\n" : '') . ($vat !== '' ? "USt-/CVR-Nr.: $vat\n" : '')
        . "Adresse:\n$address\n" . ($country !== '' ? "Land: $country\n" : '') . "Sprache: $lang\n\n"
        . "So geht's weiter:\n1. Rechnung an $email schicken.\n2. Nach Zahlungseingang in der Lizenzverwaltung unter „Bestellungen“ auf „Bezahlt – Schlüssel senden“ klicken:\n   " . LIC_SHOP . "lizenz/\n", $email);
    // Bestätigung an den Kunden
    $T = [
        'de' => ["Deine Bestellung $nr: $prog",
            "Hallo $name,\n\nvielen Dank für deine Bestellung!\n\nBestellnummer: $nr\nProgramm: $prog (Lizenz für 2 Geräte, 1 Jahr Updates inklusive)\nPreis: $price\n\nSo geht es weiter:\n1. Du bekommst von uns in Kürze (in der Regel innerhalb eines Werktags) die Rechnung mit den Zahlungsdaten.\n2. Sobald die Zahlung da ist, schicken wir dir deinen Lizenzschlüssel per E-Mail.\n\nBis dahin kannst du $prog als Testversion mit allen Funktionen nutzen:\n" . LIC_SHOP . "\n\nFragen? Einfach auf diese E-Mail antworten.\n\nViele Grüße\nWunsch-Fabrik.dk\nTeglgård 1, Vilsbæk, 6330 Vilsbæk, Danmark · CVR 46733428\n"],
        'en' => ["Your order $nr: $prog",
            "Hello $name,\n\nthank you for your order!\n\nOrder number: $nr\nProgram: $prog (license for 2 devices, 1 year of updates included)\nPrice: $price\n\nWhat happens next:\n1. We will send you the invoice with the payment details shortly (usually within one business day).\n2. As soon as your payment arrives, we email you your license key.\n\nUntil then you can use $prog as a full-featured trial:\n" . LIC_SHOP . "en/\n\nQuestions? Just reply to this email.\n\nBest regards\nWunsch-Fabrik.dk\nTeglgård 1, Vilsbæk, 6330 Vilsbæk, Denmark · CVR 46733428\n"],
        'da' => ["Din bestilling $nr: $prog",
            "Hej $name,\n\ntak for din bestilling!\n\nOrdrenummer: $nr\nProgram: $prog (licens til 2 enheder, 1 års opdateringer inkluderet)\nPris: $price\n\nSådan fortsætter det:\n1. Du får snart fakturaen med betalingsoplysningerne fra os (som regel inden for en hverdag).\n2. Så snart betalingen er modtaget, sender vi dig din licensnøgle på e-mail.\n\nIndtil da kan du bruge $prog som prøveversion med alle funktioner:\n" . LIC_SHOP . "da/\n\nSpørgsmål? Svar blot på denne e-mail.\n\nVenlig hilsen\nWunsch-Fabrik.dk\nTeglgård 1, Vilsbæk, 6330 Vilsbæk, Danmark · CVR 46733428\n"],
    ];
    [$sub, $body] = $T[$lang];
    lic_mail($email, $sub, $body);
    return ['ok' => true, 'order' => $nr];
}

/** Bestätigung der Sicherheitshinweise aus einem Programm protokollieren (Nachweis: wer, wann, welche Fassung) */
function lic_ack($b, $ip = '') {
    $c = fn($k, $n) => mb_substr(trim((string)($b[$k] ?? '')), 0, $n);
    $product = $c('product', 16);
    if (!isset(LIC_PRODUCTS[$product])) return ['ok' => false, 'error' => 'product'];
    $tv = $c('textVersion', 20);
    if (!preg_match('/^[0-9A-Za-z.\-]{1,20}$/', $tv)) return ['ok' => false, 'error' => 'text'];
    $n = lic_one('SELECT COUNT(*) c FROM lic_acks WHERE ip = ? AND at > ?', 'si', $ip, lic_now() - 3600000);
    if ($n && (int)$n['c'] >= 60) return ['ok' => false, 'error' => 'rate'];
    $key = lic_norm_key($c('key', 40)) ?: '';
    lic_q('INSERT INTO lic_acks (at, client_at, product, version, text_version, lang, lkey, machine, install, status, dont_show, ip) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',
        'iissssssssis', lic_now(), (int)($b['at'] ?? 0), $product, $c('version', 30), $tv, $c('lang', 4), $key, $c('machine', 128), $c('install', 40), $c('status', 20), !empty($b['dontShow']) ? 1 : 0, $ip);
    return ['ok' => true, 'id' => lic_db()->insert_id];
}

/** Download von der Verkaufsseite zählen – ohne IP-Adresse, nur Programm, System, Land (vom Browser geschätzt), Sprache. */
function lic_download($b) {
    $c = fn($k) => strtolower(trim((string)($b[$k] ?? '')));
    $product = $c('product');
    if (!isset(LIC_PRODUCTS[$product])) return ['ok' => false, 'error' => 'product'];
    $os = in_array($c('os'), ['win', 'mac', 'linux'], true) ? $c('os') : '';
    $country = preg_match('/^[a-z]{2}$/', $c('country')) ? strtoupper($c('country')) : '';
    $lang = preg_match('/^[a-z]{2}$/', $c('lang')) ? $c('lang') : '';
    // grober Schutz gegen Zählerei durch Skripte: höchstens 500 Downloads je Stunde insgesamt
    $n = lic_one('SELECT COUNT(*) c FROM lic_downloads WHERE at > ?', 'i', lic_now() - 3600000);
    if ($n && (int)$n['c'] >= 500) return ['ok' => false, 'error' => 'rate'];
    lic_q('INSERT INTO lic_downloads (at, product, os, country, lang) VALUES (?,?,?,?,?)', 'issss', lic_now(), $product, $os, $country, $lang);
    return ['ok' => true];
}

/** Zahlen für die Übersicht im Admin: Downloads und Programmstarts */
function lic_usage_stats($days = 0) {
    $since = $days > 0 ? lic_now() - $days * LIC_DAY : 0;
    $dl = lic_q('SELECT product, COUNT(*) n FROM lic_downloads WHERE at >= ? GROUP BY product', 'i', $since);
    $dlCountry = lic_q("SELECT country, COUNT(*) n FROM lic_downloads WHERE at >= ? GROUP BY country ORDER BY n DESC", 'i', $since);
    $dlOs = lic_q('SELECT os, COUNT(*) n FROM lic_downloads WHERE at >= ? GROUP BY os ORDER BY n DESC', 'i', $since);
    $dlMonth = lic_q("SELECT DATE_FORMAT(FROM_UNIXTIME(at DIV 1000), '%Y-%m') m, product, COUNT(*) n FROM lic_downloads WHERE at >= ? GROUP BY m, product ORDER BY m DESC LIMIT 72", 'i', $since);
    // Installationen = verschiedene Rechner, die das Programm gestartet und die Sicherheitshinweise bestätigt haben
    $inst = lic_q("SELECT product, COUNT(DISTINCT IF(machine <> '', machine, install)) n,
        COUNT(DISTINCT IF(lkey = '' AND status <> 'web', IF(machine <> '', machine, install), NULL)) trial,
        COUNT(DISTINCT IF(lkey <> '', IF(machine <> '', machine, install), NULL)) licensed,
        COUNT(DISTINCT IF(status = 'web', IF(machine <> '', machine, install), NULL)) web
        FROM lic_acks WHERE at >= ? GROUP BY product", 'i', $since);
    $instLang = lic_q("SELECT lang, COUNT(DISTINCT IF(machine <> '', machine, install)) n FROM lic_acks WHERE at >= ? GROUP BY lang ORDER BY n DESC", 'i', $since);
    // gekaufte Programme melden sich regelmäßig beim Lizenzserver → Geräte, die im Zeitraum benutzt wurden
    $used = lic_q('SELECT l.product, COUNT(*) n FROM lic_devices d JOIN lic_licenses l ON l.id = d.license_id WHERE d.last >= ? GROUP BY l.product', 'i', $since);
    return ['used' => $used, 'downloads' => $dl, 'countries' => $dlCountry, 'os' => $dlOs, 'months' => $dlMonth, 'installs' => $inst, 'installLang' => $instLang];
}

/** Bestellung bezahlt: Lizenz anlegen, Schlüssel schicken, Bestellung abhaken */
function lic_order_paid($id) {
    $o = lic_one('SELECT * FROM lic_orders WHERE id = ?', 'i', (int)$id);
    if (!$o) throw new Exception('Bestellung nicht gefunden');
    if ($o['done']) return lic_by_id($o['license_id']);
    $nr = 'WF-' . date('Y', (int)floor($o['created'] / 1000)) . '-' . str_pad((string)$o['id'], 4, '0', STR_PAD_LEFT);
    $lic = lic_create($o['product'], $o['name'], $o['email'], 2, trim($o['company'] . ' ' . $o['vat']), $nr, $o['lang']);
    lic_q('UPDATE lic_orders SET done = ?, license_id = ? WHERE id = ?', 'iii', lic_now(), (int)$lic['id'], (int)$o['id']);
    lic_mail_key($lic);
    return $lic;
}

function lic_json($data, $code = 200) {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

/* ─── Stripe (Managed Payments): Kauf, Verlängerung, Erstattung, Rückbuchung ─── */

/** Stripe-Signatur prüfen (Header „Stripe-Signature: t=…,v1=…“, höchstens 5 Minuten alt). */
function lic_stripe_sig_ok($raw, $header, $secret, $tolerance = 300) {
    if ($secret === '' || $header === '') return false;
    $t = null; $sigs = [];
    foreach (explode(',', $header) as $part) {
        $kv = explode('=', trim($part), 2);
        if (count($kv) !== 2) continue;
        if ($kv[0] === 't') $t = $kv[1];
        elseif ($kv[0] === 'v1') $sigs[] = $kv[1];
    }
    if (!$t || !ctype_digit($t) || abs(time() - (int)$t) > $tolerance) return false;
    $exp = hash_hmac('sha256', $t . '.' . $raw, $secret);
    foreach ($sigs as $s) if (hash_equals($exp, $s)) return true;
    return false;
}

/** „plink_123:stick, plink_456:fraes“ → [id => produkt] */
function lic_link_map($k) {
    $map = [];
    foreach (preg_split('/[,\s]+/', lic_setting($k)) as $part) {
        $p = array_map('trim', explode(':', $part));
        if (count($p) === 2 && $p[0] !== '' && isset(LIC_PRODUCTS[$p[1]])) $map[$p[0]] = $p[1];
    }
    return $map;
}

/** Alle Lizenzen, die zu einer Zahlung gehören (Kauf oder Verlängerung). */
function lic_by_payment($pi) {
    if ($pi === '') return [];
    return lic_q('SELECT * FROM lic_licenses WHERE order_id = ? OR note LIKE ?', 'ss', $pi, '%Verlängerung ' . $pi . '%');
}

function lic_stripe_event($ev) {
    $type = (string)($ev['type'] ?? '');
    $o = $ev['data']['object'] ?? [];

    if ($type === 'checkout.session.completed' || $type === 'checkout.session.async_payment_succeeded') {
        if (($o['payment_status'] ?? '') !== 'paid') return ['ok' => true, 'waiting' => true];
        $pi = (string)($o['payment_intent'] ?? '') ?: (string)($o['id'] ?? '');
        $link = (string)($o['payment_link'] ?? '');
        $meta = $o['metadata'] ?? [];
        $cd = $o['customer_details'] ?? [];
        $email = mb_strtolower((string)($cd['email'] ?? ''));
        $name = (string)($cd['name'] ?? '');
        $ref = (string)($o['client_reference_id'] ?? '');
        $country = strtoupper((string)($cd['address']['country'] ?? ''));
        $lang = in_array($ref, LIC_LANGS, true) ? $ref
            : (in_array($meta['lang'] ?? '', LIC_LANGS, true) ? $meta['lang']
            : ($country === 'DK' ? 'da' : (in_array($country, ['DE', 'AT', 'CH', 'LI', 'LU'], true) ? 'de' : 'en')));
        $buy = lic_link_map('st_links');
        $renew = lic_link_map('st_renew_links');
        $kind = (string)($meta['kind'] ?? '');
        $product = $buy[$link] ?? (($kind === 'buy' && isset(LIC_PRODUCTS[$meta['product'] ?? ''])) ? $meta['product'] : null);
        if ($product) {
            if (lic_one('SELECT id FROM lic_licenses WHERE order_id = ?', 's', $pi)) return ['ok' => true, 'duplicate' => true];
            $lic = lic_create($product, $name, $email, 2, 'Stripe', $pi, $lang);
            lic_mail_key($lic);
            lic_log('kauf', "$pi · {$lic['lkey']}");
            return ['ok' => true, 'created' => $lic['lkey']];
        }
        $product = $renew[$link] ?? (($kind === 'renew' && isset(LIC_PRODUCTS[$meta['product'] ?? ''])) ? $meta['product'] : null);
        if ($product) {
            $tag = 'Verlängerung ' . $pi;
            if (lic_one('SELECT id FROM lic_licenses WHERE note LIKE ?', 's', '%' . $tag . '%')) return ['ok' => true, 'duplicate' => true];
            $key = '';
            foreach ($o['custom_fields'] ?? [] as $f) {
                $v = (string)($f['text']['value'] ?? '');
                if ($v !== '' && lic_norm_key($v)) { $key = lic_norm_key($v); break; }
            }
            $lic = $key ? lic_by_key($key) : null;
            if ((!$lic || $lic['product'] !== $product) && $email) $lic = lic_one('SELECT * FROM lic_licenses WHERE email = ? AND product = ? ORDER BY created DESC', 'ss', $email, $product);
            if (!$lic || $lic['product'] !== $product) {
                lic_log('verlaengerung-offen', "$pi ohne passende Lizenz ($email)");
                lic_mail(LIC_ORDER_MAIL, 'Verlängerung ohne passende Lizenz', "Stripe-Zahlung $pi ($email, " . LIC_PRODUCTS[$product] . ") passt zu keiner Lizenz.\nBitte in der Lizenz-Verwaltung von Hand verlängern.");
                return ['ok' => true, 'unmatched' => true];
            }
            $until = max(lic_now(), (int)$lic['updates_until']) + LIC_UPDATE_DAYS * LIC_DAY;
            lic_q('UPDATE lic_licenses SET updates_until = ?, upd_reminded = 0, note = CONCAT(COALESCE(note, ""), ?) WHERE id = ?', 'isi', $until, "\n" . $tag, $lic['id']);
            lic_log('updates', $lic['lkey'] . ' verlängert bis ' . date('Y-m-d', intdiv($until, 1000)));
            return ['ok' => true, 'renewed' => $lic['lkey']];
        }
        lic_log('stripe-unbekannt', "$pi · Link $link nicht zugeordnet");
        return ['ok' => true, 'ignored' => true];
    }

    if ($type === 'charge.dispute.created' || $type === 'charge.refunded') {
        if ($type === 'charge.refunded' && empty($o['refunded'])) return ['ok' => true, 'partial' => true];
        $pi = (string)($o['payment_intent'] ?? '');
        $why = $type === 'charge.refunded' ? 'Erstattung' : 'Rückbuchung';
        $keys = [];
        foreach (lic_by_payment($pi) as $lic) {
            if ((int)$lic['revoked'] === 0) {
                lic_q('UPDATE lic_licenses SET revoked = ?, note = CONCAT(COALESCE(note, ""), ?) WHERE id = ?', 'isi',
                    lic_now(), "\n$why $pi " . date('Y-m-d'), $lic['id']);
            }
            $keys[] = $lic['lkey'];
        }
        lic_log($type === 'charge.refunded' ? 'erstattet' : 'rueckbuchung', "$pi · gesperrt: " . (implode(' ', $keys) ?: '–'));
        if ($type === 'charge.dispute.created') {
            $amt = isset($o['amount']) ? number_format($o['amount'] / 100, 2, ',', '.') . ' ' . strtoupper((string)($o['currency'] ?? '')) : '';
            lic_mail(LIC_ORDER_MAIL, 'Rückbuchung – Lizenz gesperrt',
                "Bei Stripe wurde eine Rückbuchung eröffnet (Zahlung $pi, $amt, Grund: " . ($o['reason'] ?? '?') . ").\n"
                . ($keys ? 'Gesperrt: ' . implode(', ', $keys) : 'Keine passende Lizenz gefunden.') . "\n\n"
                . "Stripe kümmert sich um die Antwort an die Bank. Gewinnt ihr, wird die Sperre automatisch aufgehoben.");
        }
        return ['ok' => true, 'revoked' => $keys];
    }

    if ($type === 'charge.dispute.closed') {
        $pi = (string)($o['payment_intent'] ?? '');
        $won = ($o['status'] ?? '') === 'won';
        $keys = [];
        if ($won) {
            foreach (lic_by_payment($pi) as $lic) {
                if ((int)$lic['revoked'] && strpos((string)$lic['note'], "Rückbuchung $pi") !== false && strpos((string)$lic['note'], "Erstattung $pi") === false) {
                    lic_q('UPDATE lic_licenses SET revoked = 0, note = CONCAT(COALESCE(note, ""), ?) WHERE id = ?', 'si', "\nRückbuchung gewonnen " . date('Y-m-d'), $lic['id']);
                    $keys[] = $lic['lkey'];
                }
            }
        }
        lic_log($won ? 'rueckbuchung-gewonnen' : 'rueckbuchung-verloren', "$pi · " . (implode(' ', $keys) ?: '–'));
        lic_mail(LIC_ORDER_MAIL, $won ? 'Rückbuchung gewonnen – Lizenz wieder frei' : 'Rückbuchung verloren – Lizenz bleibt gesperrt',
            "Zahlung $pi: " . ($won ? 'Die Bank hat zu euren Gunsten entschieden. Wieder freigegeben: ' . (implode(', ', $keys) ?: '–') : 'Das Geld geht an den Kunden zurück, die Lizenz bleibt gesperrt.'));
        return ['ok' => true, 'won' => $won, 'restored' => $keys];
    }

    return ['ok' => true, 'ignored' => $type];
}
