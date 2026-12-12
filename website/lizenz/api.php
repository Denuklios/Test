<?php
/**
 * Öffentliche Schnittstelle für die Desktop-Programme:
 *   POST {licenseServer}/api/license/activate | check | deactivate   (JSON: key, machine, product, label, version, lang)
 *   POST {licenseServer}/api/dl      Download von der Verkaufsseite zählen (JSON: product, os, country, lang – keine IP)
 *   POST {licenseServer}/api/order   Bestellung von der Verkaufsseite (JSON: product, name, email, address, company, vat, country, lang, terms)
 * .htaccess leitet diese Pfade hierher (api.php?a=…).
 */
require __DIR__ . '/lib.php';

header('Access-Control-Allow-Origin: *');
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    header('Access-Control-Allow-Methods: POST, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type');
    exit;
}

$a = $_GET['a'] ?? '';
if (!in_array($a, ['activate', 'check', 'deactivate', 'ping', 'order', 'ack', 'dl'], true)) lic_json(['ok' => false, 'error' => 'route'], 404);

try {
    if (!lic_db()) lic_json(lic_fail(503, 'server', lic_msg('de', 'server')), 503);
    if ($a === 'ping') lic_json(['ok' => true, 'time' => lic_now()]);
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') lic_json(['ok' => false, 'error' => 'method'], 405);
    $b = json_decode(file_get_contents('php://input'), true);
    if (!is_array($b)) $b = $_POST;
    if ($a === 'ack') { $r = lic_ack($b, $_SERVER['REMOTE_ADDR'] ?? ''); lic_json($r, $r['ok'] ? 200 : 400); }
    if ($a === 'dl') { $r = lic_download($b); lic_json($r, $r['ok'] ? 200 : 400); }
    if ($a === 'order') { $r = lic_order($b, $_SERVER['REMOTE_ADDR'] ?? ''); lic_json($r, $r['ok'] ? 200 : 400); }
    $r = $a === 'deactivate' ? lic_deactivate($b) : lic_activate($b, $_SERVER['REMOTE_ADDR'] ?? '');
    lic_json($r, $r['ok'] ? 200 : ($r['code'] ?? 400));
} catch (Throwable $e) {
    error_log('Lizenzserver: ' . $e->getMessage());
    lic_json(lic_fail(500, 'server', lic_msg($b['lang'] ?? 'de', 'server')), 500);
}
