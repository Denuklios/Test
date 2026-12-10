<?php
/**
 * Lemon Squeezy-Webhook (optional, sobald es ein Konto gibt):
 *   order_created  → Lizenz(en) anlegen und Schlüssel per E-Mail schicken
 *   order_refunded → Lizenzen dieser Bestellung sperren
 * Signatur-Geheimnis und Varianten-Zuordnung werden in der Lizenz-Verwaltung eingetragen.
 */
require __DIR__ . '/lib.php';
if (!lic_db()) lic_json(['ok' => false], 503);

$raw = file_get_contents('php://input');
$secret = lic_setting('ls_secret');
$sig = $_SERVER['HTTP_X_SIGNATURE'] ?? '';
if ($secret === '' || !hash_equals(hash_hmac('sha256', $raw, $secret), $sig)) lic_json(['ok' => false, 'error' => 'signature'], 401);

$ev = json_decode($raw, true) ?: [];
$name = $ev['meta']['event_name'] ?? '';
$custom = $ev['meta']['custom_data'] ?? [];
$orderId = (string)($ev['data']['id'] ?? '');
$at = $ev['data']['attributes'] ?? [];
$item = $at['first_order_item'] ?? [];

function lic_variant_map($k) {
    $map = [];
    foreach (explode(',', lic_setting($k)) as $part) {
        $p = array_map('trim', explode(':', $part));
        if (count($p) === 2 && isset(LIC_PRODUCTS[$p[1]])) $map[$p[0]] = $p[1];
    }
    return $map;
}

try {
    if ($name === 'order_created') {
        $lang = in_array($custom['lang'] ?? '', LIC_LANGS, true) ? $custom['lang'] : '';
        $vid = (string)($item['variant_id'] ?? '');
        $pid = (string)($item['product_id'] ?? '');
        $buy = lic_variant_map('ls_variants');
        $renew = lic_variant_map('ls_renew_variants');
        $qty = max(1, min(20, (int)($item['quantity'] ?? 1)));
        if ($product = ($buy[$vid] ?? $buy[$pid] ?? null)) {
            if (lic_one('SELECT id FROM lic_licenses WHERE order_id = ?', 's', $orderId)) lic_json(['ok' => true, 'duplicate' => true]);
            $made = [];
            for ($i = 0; $i < $qty; $i++) {
                $lic = lic_create($product, $at['user_name'] ?? '', $at['user_email'] ?? '', 2, 'Lemon Squeezy', $orderId, $lang);
                lic_mail_key($lic);
                $made[] = $lic['lkey'];
            }
            lic_json(['ok' => true, 'created' => count($made)]);
        }
        if ($product = ($renew[$vid] ?? $renew[$pid] ?? null)) {
            $tag = 'Verlängerung ' . $orderId;
            if (lic_one('SELECT id FROM lic_licenses WHERE note LIKE ?', 's', '%' . $tag . '%')) lic_json(['ok' => true, 'duplicate' => true]);
            $key = lic_norm_key($custom['license_key'] ?? '');
            $lic = $key ? lic_by_key($key) : null;
            $email = mb_strtolower((string)($at['user_email'] ?? ''));
            if (!$lic && $email) $lic = lic_one('SELECT * FROM lic_licenses WHERE email = ? AND product = ? ORDER BY created DESC', 'ss', $email, $product);
            if (!$lic || $lic['product'] !== $product) { lic_log('verlaengerung-offen', "$orderId ohne passende Lizenz ($email)"); lic_json(['ok' => true, 'unmatched' => true]); }
            $until = max(lic_now(), (int)$lic['updates_until']) + $qty * LIC_UPDATE_DAYS * LIC_DAY;
            lic_q('UPDATE lic_licenses SET updates_until = ?, upd_reminded = 0, note = CONCAT(COALESCE(note, ""), ?) WHERE id = ?', 'isi', $until, "\n" . $tag, $lic['id']);
            lic_log('updates', $lic['lkey'] . ' verlängert bis ' . date('Y-m-d', intdiv($until, 1000)));
            lic_json(['ok' => true, 'renewed' => true]);
        }
        lic_json(['ok' => true, 'ignored' => true]);
    }
    if ($name === 'order_refunded') {
        $r = lic_q('UPDATE lic_licenses SET revoked = ? WHERE order_id = ? AND revoked = 0', 'is', lic_now(), $orderId);
        lic_log('erstattet', "$orderId · {$r['affected']} gesperrt");
        lic_json(['ok' => true]);
    }
    lic_json(['ok' => true, 'ignored' => true]);
} catch (Throwable $e) {
    error_log('Lizenz-Webhook: ' . $e->getMessage());
    lic_json(['ok' => false], 500);
}
