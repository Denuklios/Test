<?php
declare(strict_types=1);
// Website-Chat mit Lina (öffentlich, ohne Anmeldung und ohne Cookie). Aufruf: POST {sid, text, lang, page} als JSON.
define('WF_NO_SESSION', true);
require __DIR__ . '/inc/bootstrap.php';
require_once __DIR__ . '/inc/ki.php';

// Abfragen (GET ?sid=…): Verlauf, damit ein später fertiges Angebot im Chatfenster erscheint
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $db = wf_db();
    $p = wf_chat_poll($db, (string)($_GET['sid'] ?? ''));
    wf_json($p === null ? ['ok' => false, 'error' => 'not_found'] : ['ok' => true, 'voice' => wf_tts_online($db) && !empty(wf_ki_settings($db)['areas']['chat']['voice'])] + $p, $p === null ? 404 : 200);
}
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    wf_fail('post_required', 405);
}
// Nur von unserer eigenen Webseite (Browser schicken bei fremden Seiten einen anderen Origin mit)
$origin = (string)($_SERVER['HTTP_ORIGIN'] ?? '');
$host = (string)($_SERVER['HTTP_HOST'] ?? '');
if ($origin !== '' && parse_url($origin, PHP_URL_HOST) !== parse_url('http://' . $host, PHP_URL_HOST)) {
    wf_fail('forbidden', 403);
}
$in = json_decode((string)file_get_contents('php://input'), true);
if (!is_array($in)) {
    wf_fail('bad_json');
}
$db = wf_db();
wf_ki_tables($db);
try {
    $r = wf_chat_message($db, (string)($in['sid'] ?? ''), (string)($in['text'] ?? ''), (string)($in['lang'] ?? 'da'), (string)($in['page'] ?? ''));
} catch (RuntimeException $e) {
    wf_fail($e->getMessage() === 'bad_request' ? 'bad_request' : 'failed');
}

// Antwort sofort schicken; eine Übergabe an Kalle danach im Hintergrund bearbeiten
// Linas Stimme: nur wenn der Besucher den Lautsprecher eingeschaltet hat und Roberts PC an ist
$tts = !empty($in['voice']) ? wf_tts_queue($db, (string)$in['sid'], $r['reply'], $r['lang']) : 0;
$body = json_encode(['ok' => true, 'reply' => $r['reply'], 'handoff' => $r['handoff'], 'tts' => $tts, 'lang' => $r['lang']], JSON_UNESCAPED_UNICODE);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('Content-Length: ' . strlen($body));
header('Connection: close');
echo $body;
if (!$r['handoff']) {
    exit;
}
ignore_user_abort(true);
@set_time_limit(120);
if (function_exists('fastcgi_finish_request')) {
    fastcgi_finish_request();
} else {
    while (ob_get_level() > 0) {
        @ob_end_flush();
    }
    flush();
}
try {
    wf_ki_tick($db, 50);
} catch (Throwable $e) {
    // Fehler landen über wf_ki_tick im KI-Büro
}
