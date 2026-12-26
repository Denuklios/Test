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
        'lights' => (bool)($row['lights'] ?? 0),
        'ny_garlands' => (bool)($row['ny_garlands'] ?? 0),
        'ny_fountains' => (bool)($row['ny_fountains'] ?? 0),
        'ny_fireworks' => (bool)($row['ny_fireworks'] ?? 0),
        'ny_countdown' => (bool)($row['ny_countdown'] ?? 0),
        'ny_popup' => (bool)($row['ny_popup'] ?? 0),
    ];
    if ($out['ny_popup']) {
        $out['ny_texte'] = [];
        foreach (['de', 'da', 'en'] as $l) {
            $out['ny_texte'][$l] = ['titel' => (string)($row['ny_titel_' . $l] ?? ''), 'text' => (string)($row['ny_text_' . $l] ?? '')];
        }
        $out['version'] = $row['updated_at'];
    }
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
    if ($ok) {
        $rw = [];
        foreach (['de', 'da', 'en'] as $l) $rw[$l] = mb_substr(trim($_POST['reward_' . $l] ?? ''), 0, 1000);
        $st = $mysqli->prepare("UPDATE xmas_settings SET reward_de=?, reward_da=?, reward_en=? WHERE id = 1");
        if ($st) { $st->bind_param('sss', $rw['de'], $rw['da'], $rw['en']); $st->execute(); $st->close(); }
        $li = !empty($_POST['lights']) ? 1 : 0;
        $ga = !empty($_POST['ny_garlands']) ? 1 : 0;
        $fo = !empty($_POST['ny_fountains']) ? 1 : 0;
        $st = $mysqli->prepare("UPDATE xmas_settings SET lights=?, ny_garlands=?, ny_fountains=? WHERE id = 1");
        if ($st) { $st->bind_param('iii', $li, $ga, $fo); $st->execute(); $st->close(); }
        $nf = !empty($_POST['ny_fireworks']) ? 1 : 0;
        $nc = !empty($_POST['ny_countdown']) ? 1 : 0;
        $np = !empty($_POST['ny_popup']) ? 1 : 0;
        $g = [];
        foreach (['de', 'da', 'en'] as $l) {
            $g['t' . $l] = mb_substr(trim($_POST['ny_titel_' . $l] ?? ''), 0, 255);
            $g['x' . $l] = mb_substr(trim($_POST['ny_text_' . $l] ?? ''), 0, 3000);
        }
        $st = $mysqli->prepare("UPDATE xmas_settings SET ny_fireworks=?, ny_countdown=?, ny_popup=?, ny_titel_de=?, ny_text_de=?, ny_titel_da=?, ny_text_da=?, ny_titel_en=?, ny_text_en=? WHERE id = 1");
        $st->bind_param('iiissssss', $nf, $nc, $np, $g['tde'], $g['xde'], $g['tda'], $g['xda'], $g['ten'], $g['xen']);
        $ok = $st->execute();
        $st->close();
    }
    if ($ok) wf_admin_log($mysqli, 'xmas', 'Weihnachten: Schnee ' . ($snow ? 'an' : 'aus') . ', Bäume ' . ($trees ? 'an' : 'aus') . ', Grüße ' . ($popup ? 'an' : 'aus') . ', Geschenke ' . ($gifts ? 'an' : 'aus') . ', Wichtel ' . ($elves ? 'an' : 'aus') . ', Lichterketten ' . (!empty($_POST['lights']) ? 'an' : 'aus'));
    echo json_encode(['ok' => (bool)$ok]);
    exit;
}

echo json_encode(['ok' => false, 'error' => 'Unbekannte Aktion']);
