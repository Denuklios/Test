<?php
/**
 * Vorschau-Sperre: Solange die Seite noch getestet wird, sieht sie nur, wer in der
 * Lizenz-Verwaltung (/software/lizenz/) als Admin angemeldet ist. Alle anderen – auch
 * Suchmaschinen – bekommen eine neutrale Seite mit „noindex“.
 * Freischalten: in .htaccess die Sperr-Regeln entfernen (siehe dort).
 * Der Lizenzserver (/lizenz/) ist ausgenommen, damit die Programme weiter funktionieren.
 */
header('X-Robots-Tag: noindex, nofollow, noarchive');

session_start();
require __DIR__ . '/lizenz/lib.php';
$ok = false;
$db = lic_db();
if (defined('LIC_TEST_ADMIN') && LIC_TEST_ADMIN) $ok = true;
else {
    if ($db && function_exists('wf_admin_current')) {
        $u = wf_admin_current($db);
        $ok = $u && ($u['role'] ?? '') === 'admin';
    }
}
session_write_close();

if (!$ok) {
    http_response_code(403);
    header('Content-Type: text/html; charset=utf-8');
    header('Cache-Control: no-store');
    echo '<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow">'
       . '<meta name="viewport" content="width=device-width,initial-scale=1"><title>Wunsch-Fabrik</title>'
       . '<style>body{font:16px/1.5 system-ui,sans-serif;background:#16181c;color:#e8e8e8;display:grid;place-items:center;min-height:90vh;margin:0}'
       . 'div{max-width:420px;padding:24px;text-align:center}a{color:#f39c3c}small{color:#888}</style></head><body><div>'
       . '<h1>Wunsch-Fabrik</h1><p>Diese Seite ist noch in Vorbereitung.<br>This page is not public yet.</p>'
       . '<p><small><a href="/software/lizenz/">Anmelden</a> – danach diese Seite neu laden.</small></p></div></body></html>';
    exit;
}

// Angemeldet: angeforderte Datei ausliefern
$f = (string)($_GET['f'] ?? '');
$f = ltrim(str_replace('\\', '/', $f), '/');
if ($f === '' || substr($f, -1) === '/') $f .= 'index.html';
$base = realpath(__DIR__);
$path = realpath($base . '/' . $f);
if ($path && is_dir($path)) $path = realpath($path . '/index.html');
if (!$path || strpos($path, $base . DIRECTORY_SEPARATOR) !== 0 || !is_file($path)
    || preg_match('/\.(php|htaccess|md)$/i', $path) || basename($path)[0] === '.') {
    http_response_code(404);
    echo 'Nicht gefunden';
    exit;
}

$types = ['html' => 'text/html; charset=utf-8', 'css' => 'text/css; charset=utf-8', 'js' => 'text/javascript; charset=utf-8',
    'json' => 'application/json', 'txt' => 'text/plain; charset=utf-8', 'svg' => 'image/svg+xml', 'png' => 'image/png',
    'jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'webp' => 'image/webp', 'gif' => 'image/gif', 'ico' => 'image/x-icon',
    'woff2' => 'font/woff2', 'woff' => 'font/woff', 'ttf' => 'font/ttf', 'mp4' => 'video/mp4', 'webm' => 'video/webm',
    'pdf' => 'application/pdf', 'xml' => 'application/xml'];
$ext = strtolower(pathinfo($path, PATHINFO_EXTENSION));
$type = $types[$ext] ?? 'application/octet-stream';
$size = filesize($path);
$mtime = filemtime($path);

header('Content-Type: ' . $type);
header('Cache-Control: private, no-cache');
header('Last-Modified: ' . gmdate('D, d M Y H:i:s', $mtime) . ' GMT');
header('Accept-Ranges: bytes');
if (!isset($types[$ext])) header('Content-Disposition: attachment; filename="' . basename($path) . '"');
$ims = $_SERVER['HTTP_IF_MODIFIED_SINCE'] ?? '';
if ($ims !== '' && strtotime($ims) >= $mtime) { http_response_code(304); exit; }

$start = 0; $end = $size - 1;
if (preg_match('/^bytes=(\d*)-(\d*)$/', $_SERVER['HTTP_RANGE'] ?? '', $m) && $size > 0) {
    if ($m[1] === '') { $start = max(0, $size - (int)$m[2]); }
    else { $start = (int)$m[1]; if ($m[2] !== '') $end = min($end, (int)$m[2]); }
    if ($start > $end) { http_response_code(416); header("Content-Range: bytes */$size"); exit; }
    http_response_code(206);
    header("Content-Range: bytes $start-$end/$size");
}
header('Content-Length: ' . ($end - $start + 1));
if ($_SERVER['REQUEST_METHOD'] === 'HEAD') exit;
@set_time_limit(0);
while (ob_get_level()) ob_end_clean();
$fp = fopen($path, 'rb');
fseek($fp, $start);
$left = $end - $start + 1;
while ($left > 0 && !feof($fp)) {
    $chunk = fread($fp, min(1 << 16, $left));
    echo $chunk; flush();
    $left -= strlen($chunk);
}
fclose($fp);
