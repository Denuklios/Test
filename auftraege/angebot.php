<?php
declare(strict_types=1);
// Angebot zu einem Auftrag als A4 im Briefpapier der Rechnungen. Drucken -> "Als PDF speichern".
require __DIR__ . '/inc/bootstrap.php';
require_once __DIR__ . '/inc/docrender.php';
require_once __DIR__ . '/inc/offer.php';
wf_require_user(false);
header('Cache-Control: no-store');
header("Content-Security-Policy: default-src 'none'; img-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; script-src 'unsafe-inline'");

$db = wf_db();
$i = wf_offer_doc($db, (int)($_GET['id'] ?? 0), (string)($_GET['lang'] ?? ''));
if (!$i) {
    http_response_code(404);
    exit('not found');
}
echo wf_doc_html($db, $i, $i['lang'], false, isset($_GET['design']) ? (string)$_GET['design'] : null);
