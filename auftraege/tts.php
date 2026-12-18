<?php
declare(strict_types=1);
// Linas Stimme. PC (mit Schlüssel): ?a=next (Auftrag holen, lange Abfrage), POST ?a=put&id=&part=&last= (WAV), POST ?a=fail&id=.
// Chatfenster (öffentlich, ohne Cookie): ?a=st&sid=&id= (Stand), ?a=get&sid=&id=&part= (Ton).
define('WF_NO_SESSION', true);
require __DIR__ . '/inc/bootstrap.php';
require_once __DIR__ . '/inc/ki.php';

$db = wf_db();
$a = (string)($_GET['a'] ?? '');
$id = (int)($_GET['id'] ?? 0);

if (in_array($a, ['next', 'put', 'fail'], true)) {
    if (!wf_tts_key_ok((string)($_SERVER['HTTP_X_STIMME_KEY'] ?? ''))) {
        wf_fail('forbidden', 403);
    }
    if ($a === 'next') {
        @set_time_limit(40);
        $s = wf_ki_settings($db);
        $job = wf_tts_next($db, (int)($_GET['wait'] ?? 20));
        wf_json(['ok' => true, 'job' => $job, 'voice_on' => !empty($s['areas']['chat']['voice'])]);
    }
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        wf_fail('post_required', 405);
    }
    if ($a === 'fail') {
        wf_tts_fail($db, $id);
        wf_json(['ok' => true]);
    }
    $ok = wf_tts_put($db, $id, (int)($_GET['part'] ?? -1), !empty($_GET['last']), (string)file_get_contents('php://input', false, null, 0, WF_TTS_MAX_BYTES + 1));
    wf_json(['ok' => $ok], $ok ? 200 : 400);
}

if ($a === 'on') {   // Chatfenster: Lautsprecher-Knopf nur zeigen, wenn die Stimme gerade verfügbar ist
    wf_json(['ok' => true, 'voice' => wf_tts_online($db) && !empty(wf_ki_settings($db)['areas']['chat']['voice']), 'langs' => WF_TTS_LANGS]);
}
$sid = (string)($_GET['sid'] ?? '');
if (!preg_match('/^[a-f0-9]{32}$/', $sid)) {
    wf_fail('bad_request');
}
if ($a === 'st') {
    $st = wf_tts_status($db, $sid, $id);
    wf_json($st === null ? ['ok' => false, 'error' => 'not_found'] : ['ok' => true] + $st, $st === null ? 404 : 200);
}
if ($a === 'get') {
    $f = wf_tts_file($db, $sid, $id, (int)($_GET['part'] ?? 0));
    if ($f === null) {
        wf_fail('not_found', 404);
    }
    header('Content-Type: audio/wav');
    header('Content-Length: ' . filesize($f));
    header('Cache-Control: private, max-age=86400');
    readfile($f);
    exit;
}
wf_fail('bad_request');
