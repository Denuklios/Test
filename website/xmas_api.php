<?php
/**
 * Wunsch-Fabrik.dk – Weihnachts-Deko (Schnee, Tannenbäume, Weihnachtsgrüße-Popup)
 * Ein Datensatz (id=1), den der Kunde im Admin-Bereich unter „Weihnachten“ steuert.
 * Öffentlich: action=get (für xmas.js). Admin: get_admin, save.
 */

header('Content-Type: application/json');
header('Cache-Control: no-store');
// Sitzung nur fortsetzen, wenn schon eine besteht (Admin angemeldet) – Besucher bekommen kein Cookie
if (isset($_COOKIE[session_name()])) {
    session_start();
}
require_once __DIR__ . '/db.php';

$mysqli = wf_db_connect();
if (!$mysqli) { echo json_encode(['ok' => false, 'error' => 'DB error']); exit; }
wf_ensure_tables($mysqli);

$action = $_REQUEST['action'] ?? 'get';
$row = $mysqli->query("SELECT * FROM xmas_settings WHERE id = 1");
$row = $row ? $row->fetch_assoc() : null;

if ($action === 'get') {
    if (!$row) { echo json_encode(['ok' => true, 'xmas' => null]); exit; }
    $out = [
        'snow'  => (bool)$row['snow'],
        'trees' => (bool)$row['trees'],
        'popup' => (bool)$row['popup'],
        'gifts' => (bool)($row['gifts'] ?? 0),
        'elves' => (bool)($row['elves'] ?? 0),
    ];
    if ($out['popup']) {
        $out['texte'] = [];
        foreach (['de', 'da', 'en'] as $l) {
            $out['texte'][$l] = ['titel' => (string)$row['titel_' . $l], 'text' => (string)$row['text_' . $l]];
        }
        $out['version'] = $row['updated_at'];
    }
    echo json_encode(['ok' => true, 'xmas' => $out]);
    exit;
}

if (!wf_admin_can('xmas', $mysqli)) { echo json_encode(['ok' => false, 'error' => 'Nicht angemeldet']); exit; }

if ($action === 'get_admin') {
    echo json_encode(['ok' => true, 'xmas' => $row]);
    exit;
}

if ($action === 'save' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $snow  = !empty($_POST['snow']) ? 1 : 0;
    $trees = !empty($_POST['trees']) ? 1 : 0;
    $popup = !empty($_POST['popup']) ? 1 : 0;
    $gifts = !empty($_POST['gifts']) ? 1 : 0;
    $elves = !empty($_POST['elves']) ? 1 : 0;
    $f = [];
    foreach (['de', 'da', 'en'] as $l) {
        $f['titel_' . $l] = mb_substr(trim($_POST['titel_' . $l] ?? ''), 0, 255);
        $f['text_' . $l]  = mb_substr(trim($_POST['text_' . $l] ?? ''), 0, 3000);
    }
    $stmt = $mysqli->prepare("UPDATE xmas_settings SET snow=?, trees=?, popup=?, gifts=?, elves=?, titel_de=?, text_de=?, titel_da=?, text_da=?, titel_en=?, text_en=? WHERE id = 1");
    $stmt->bind_param('iiiiissssss', $snow, $trees, $popup, $gifts, $elves, $f['titel_de'], $f['text_de'], $f['titel_da'], $f['text_da'], $f['titel_en'], $f['text_en']);
    $ok = $stmt->execute();
    $stmt->close();
    if ($ok) wf_admin_log($mysqli, 'xmas', 'Weihnachten: Schnee ' . ($snow ? 'an' : 'aus') . ', Bäume ' . ($trees ? 'an' : 'aus') . ', Grüße ' . ($popup ? 'an' : 'aus') . ', Geschenke ' . ($gifts ? 'an' : 'aus') . ', Wichtel ' . ($elves ? 'an' : 'aus'));
    echo json_encode(['ok' => (bool)$ok]);
    exit;
}

echo json_encode(['ok' => false, 'error' => 'Unbekannte Aktion']);
