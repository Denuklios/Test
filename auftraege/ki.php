<?php
declare(strict_types=1);
// KI-Büro: Schnittstelle für den Admin-Bereich der Webseite (admin.html → Menü „KI-Büro“). Gleiches Login wie das Auftragsprogramm.
require __DIR__ . '/inc/bootstrap.php';
require_once __DIR__ . '/inc/ki.php';

// Fehlersuche ohne Anmeldung (nur mit geheimem Prüfwort): testet den Claude-Schlüssel mit allen Modellen.
// Liefert keine Kundendaten und nie den Schlüssel selbst.
if (($_GET['a'] ?? '') === 'diag') {
    if (!hash_equals('d5a0be227e89b5f49b9f2ebd818f6a7c0db09048704acbacdb6ce53cb5874340', hash('sha256', (string)($_GET['t'] ?? '')))) {
        wf_fail('forbidden', 403);
    }
    wf_json(['ok' => true] + wf_ki_diag(wf_db()));
}

// Anstoß ohne Anmeldung: Webseite und Auftragstool rufen das beim Öffnen auf. Es passiert nur etwas, wenn laut
// Einstellungen gerade Arbeit fällig ist (z. B. Postfach-Abruf alle 15 Minuten); sonst sofort Ende. Gibt nichts preis.
if (($_GET['a'] ?? '') === 'ping') {
    if (session_status() === PHP_SESSION_ACTIVE) {
        session_write_close();   // Sitzung nicht blockieren, während die Mitarbeiter arbeiten
    }
    $db = wf_db();
    $due = wf_ki_due($db);
    ignore_user_abort(true);
    @set_time_limit(120);
    $body = json_encode(['ok' => true, 'due' => $due]);
    header('Content-Type: application/json');
    header('Cache-Control: no-store');
    header('Content-Length: ' . strlen($body));
    header('Connection: close');
    echo $body;
    if (function_exists('fastcgi_finish_request')) {
        fastcgi_finish_request();
    } else {
        while (ob_get_level() > 0) {
            @ob_end_flush();
        }
        flush();
    }
    if ($due) {
        try {
            wf_ki_tick($db, 50);
        } catch (Throwable $e) {
            // Fehler landen über wf_ki_tick im KI-Büro
        }
    }
    exit;
}

$user = wf_require_user();
if (!empty($user['app'])) {
    wf_fail('app_forbidden', 403);
}
$a = (string)($_GET['a'] ?? 'state');
$isPost = $_SERVER['REQUEST_METHOD'] === 'POST';
$in = [];
if ($isPost) {
    wf_check_csrf();
    $in = json_decode((string)file_get_contents('php://input'), true);
    if (!is_array($in)) {
        wf_fail('bad_json');
    }
}
$db = wf_db();
wf_ki_tables($db);
wf_public_base($db, true);   // Adresse für Links in Angebotsmails merken

function ki_need_post(): void
{
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        wf_fail('post_required', 405);
    }
}

switch ($a) {
    case 'state':
        wf_json(wf_ki_state($db) + ['csrf' => wf_csrf(), 'user' => $user['name']]);

    case 'settings':
        ki_need_post();
        $s = wf_ki_settings_save($db, $in);
        wf_ki_log($db, '', 'Schalter geändert von ' . $user['name'] . ': KI-Büro ' . ($s['master'] ? 'an' : 'aus'));
        wf_json(['ok' => true, 'settings' => $s]);

    case 'key':
        // Claude-Schlüssel (gleiches Feld wie „Belegerkennung mit Claude“ im Auftragsprogramm)
        ki_need_post();
        $k = trim((string)($in['key'] ?? ''));
        if ($k !== '' && !preg_match('/^sk-ant-[A-Za-z0-9_\-]{20,}$/', $k)) {
            wf_fail('bad_key');
        }
        if ($k === '') {
            $db->exec("DELETE FROM meta WHERE key = 'anthropic_key'");
        } else {
            $db->prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('anthropic_key', ?)")->execute([$k]);
        }
        wf_json(['ok' => true, 'has_key' => $k !== '']);

    case 'run':
        // Jetzt arbeiten (Knopf) bzw. beim Öffnen der Seite, wenn der letzte Durchlauf länger her ist
        ki_need_post();
        session_write_close();
        @set_time_limit(90);
        $last = strtotime((string)wf_ki_meta($db, 'ki_last', '2000-01-01')) ?: 0;
        if (empty($in['force']) && $last > time() - 600) {
            wf_json(['ok' => true, 'skipped' => true]);
        }
        wf_json(wf_ki_tick($db, 40, !empty($in['force'])));

    case 'send':
        ki_need_post();
        session_write_close();
        @set_time_limit(90);
        wf_json(wf_ki_try_send($db, (int)($in['id'] ?? 0), $user));

    case 'recalc':
        ki_need_post();
        session_write_close();
        @set_time_limit(90);
        wf_json(wf_ki_recalc($db, (int)($in['id'] ?? 0)));

    case 'redo':
        ki_need_post();
        session_write_close();
        @set_time_limit(90);
        wf_json(wf_ki_redo($db, (int)($in['id'] ?? 0)));

    case 'decide':
        ki_need_post();
        wf_json(wf_ki_decide($db, (int)($in['id'] ?? 0), (string)($in['status'] ?? ''), $user));

    case 'edit':
        ki_need_post();
        try {
            wf_json(['ok' => true, 'item' => wf_ki_edit($db, (int)($in['id'] ?? 0), (array)($in['data'] ?? []))]);
        } catch (RuntimeException $e) {
            wf_fail('edit_failed', 400, ['detail' => $e->getMessage()]);
        }

    case 'compose':
        ki_need_post();
        session_write_close();
        @set_time_limit(90);
        if (!wf_ki_settings($db)['master'] || !wf_ki_settings($db)['areas']['mail']['on']) {
            wf_fail('ki_off', 400, ['detail' => 'Das Postfach im KI-Büro ist ausgeschaltet']);
        }
        try {
            $id = wf_ki_compose($db, trim((string)($in['to'] ?? '')), mb_substr(trim((string)($in['topic'] ?? '')), 0, 2000), (string)($in['lang'] ?? 'da'));
            wf_json(['ok' => true, 'id' => $id]);
        } catch (RuntimeException $e) {
            wf_fail('compose_failed', 400, ['detail' => $e->getMessage() === 'mail_bad_addr' ? 'E-Mail-Adresse ist ungültig' : wf_ki_err_text($e->getMessage())]);
        }

    default:
        wf_fail('unknown_action', 404);
}
