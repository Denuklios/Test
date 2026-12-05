<?php
// DrehFoto – nimmt die Bilder aus der App an und liefert sie an die Dreh-Ansicht.
// Liegt in projekte/orbiq/ (eigener Projektordner). Schlüssel = Gruppen-Code des Familienkalenders (kalender/data/kalender.sqlite).
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: Content-Type, X-Group-Key');
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') exit;

const OBJ_DIR = __DIR__ . '/objekte';
const DB_FILE = __DIR__ . '/../../kalender/data/kalender.sqlite';
const MAX_BILD = 6 * 1024 * 1024;
const MAX_MODELL = 25 * 1024 * 1024;

function out($d, int $c = 200): void { http_response_code($c); echo json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit; }
function fail(string $m, int $c = 400): void { out(['ok' => false, 'error' => $m], $c); }

function objId(): string {
    $id = (string) ($_GET['id'] ?? '');
    if (!preg_match('/^[a-z0-9][a-z0-9-]{2,60}$/', $id)) fail('Ungültige ID');
    return $id;
}

function db(): PDO {
    if (!is_file(DB_FILE)) fail('Familienkalender-Datenbank nicht gefunden', 500);
    $pdo = new PDO('sqlite:' . DB_FILE);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->exec('CREATE TABLE IF NOT EXISTS auth_fail (ip TEXT, at INTEGER)');
    return $pdo;
}

/** Nur mit gültigem Gruppen-Code; 10 Fehlversuche pro Stunde → gesperrt (wie api.php) */
function auth(): void {
    $key = strtoupper(trim((string) ($_SERVER['HTTP_X_GROUP_KEY'] ?? '')));
    if ($key === '') fail('Schlüssel fehlt', 401);
    $ip = (string) ($_SERVER['REMOTE_ADDR'] ?? '?');
    $pdo = db();
    $st = $pdo->prepare('SELECT COUNT(*) FROM auth_fail WHERE ip = ? AND at > ?');
    $st->execute([$ip, time() - 3600]);
    if ((int) $st->fetchColumn() >= 10) fail('Zu viele falsche Versuche – bitte in einer Stunde erneut', 429);
    $st = $pdo->prepare('SELECT 1 FROM groups WHERE code = ?');
    $st->execute([$key]);
    if (!$st->fetch()) {
        $pdo->prepare('INSERT INTO auth_fail (ip, at) VALUES (?, ?)')->execute([$ip, time()]);
        fail('Schlüssel unbekannt', 401);
    }
}

function ensureDir(): void {
    if (!is_dir(OBJ_DIR)) mkdir(OBJ_DIR, 0775, true);
    $ht = OBJ_DIR . '/.htaccess';
    if (!is_file($ht)) file_put_contents($ht, "Options -Indexes\n<IfModule mod_headers.c>\nHeader set Access-Control-Allow-Origin \"*\"\nHeader set Cache-Control \"public, max-age=604800\"\n</IfModule>\n");
}

function readMeta(string $id): ?array {
    $f = OBJ_DIR . "/$id/meta.json";
    if (!is_file($f)) return null;
    $j = json_decode((string) file_get_contents($f), true);
    return is_array($j) ? $j : null;
}

$a = (string) ($_GET['a'] ?? '');
$post = ($_SERVER['REQUEST_METHOD'] ?? '') === 'POST';
try {
    switch ($a) {
        case 'meta': // öffentlich: was die Dreh-Ansicht braucht
            $id = objId();
            $m = readMeta($id);
            if (!$m) fail('Nicht gefunden', 404);
            header('Cache-Control: public, max-age=60');
            $base = dirname((string) ($_SERVER['SCRIPT_NAME'] ?? '/projekte/orbiq/upload.php'));
            $m['ok'] = true;
            $m['id'] = $id;
            $m['base'] = rtrim($base, '/') . "/objekte/$id/";
            out($m);

        case 'bild':
            if (!$post) fail('POST erwartet', 405);
            auth();
            ensureDir();
            $id = objId();
            $r = (int) ($_GET['r'] ?? -1);
            $n = (int) ($_GET['n'] ?? -1);
            if ($r < 0 || $r > 3 || $n < 0 || $n > 359) fail('Ungültige Bildnummer');
            $data = (string) file_get_contents('php://input');
            if (strlen($data) < 100 || strlen($data) > MAX_BILD) fail('Bild zu groß oder leer');
            if (substr($data, 0, 2) !== "\xFF\xD8") fail('Kein JPEG');
            $d = OBJ_DIR . "/$id";
            if (!is_dir($d)) mkdir($d, 0775, true);
            $f = sprintf('%s/r%d_%03d.jpg', $d, $r, $n);
            file_put_contents("$f.tmp", $data);
            rename("$f.tmp", $f);
            out(['ok' => true]);

        case 'modell': // 3D-Modell (GLB) zum Produkt
            if (!$post) fail('POST erwartet', 405);
            auth();
            ensureDir();
            $id = objId();
            $data = (string) file_get_contents('php://input');
            if (strlen($data) < 100 || strlen($data) > MAX_MODELL) fail('3D-Modell zu groß oder leer');
            if (substr($data, 0, 4) !== 'glTF') fail('Kein GLB');
            $d = OBJ_DIR . "/$id";
            if (!is_dir($d)) mkdir($d, 0775, true);
            file_put_contents("$d/modell.glb.tmp", $data);
            rename("$d/modell.glb.tmp", "$d/modell.glb");
            out(['ok' => true]);

        case 'fertig':
            if (!$post) fail('POST erwartet', 405);
            auth();
            ensureDir();
            $id = objId();
            $b = json_decode((string) file_get_contents('php://input'), true);
            if (!is_array($b)) fail('Daten fehlen');
            $rings = array_values(array_map('intval', (array) ($b['rings'] ?? [])));
            if (!$rings || count($rings) > 4) fail('Runden fehlen');
            $d = OBJ_DIR . "/$id";
            foreach ($rings as $r => $cnt) {
                for ($i = 0; $i < $cnt; $i++) {
                    if (!is_file(sprintf('%s/r%d_%03d.jpg', $d, $r, $i))) fail("Bild fehlt: Runde $r, Nr. $i");
                }
            }
            // übrig gebliebene Bilder einer älteren Fassung entfernen
            foreach (glob("$d/r*_*.jpg") ?: [] as $f) {
                if (preg_match('/r(\d+)_(\d+)\.jpg$/', $f, $mm) && ((int) $mm[1] >= count($rings) || (int) $mm[2] >= $rings[(int) $mm[1]])) @unlink($f);
            }
            if (empty($b['modell'])) @unlink("$d/modell.glb");
            $meta = [
                'name' => mb_substr(trim((string) ($b['name'] ?? '')), 0, 80),
                'modell' => is_file("$d/modell.glb") ? 1 : 0,
                'rings' => $rings,
                'w' => (int) ($b['w'] ?? 0),
                'h' => (int) ($b['h'] ?? 0),
                'v' => time(),
                'created' => readMeta($id)['created'] ?? time(),
            ];
            file_put_contents("$d/meta.json", json_encode($meta, JSON_UNESCAPED_UNICODE));
            out(['ok' => true, 'id' => $id]);

        case 'liste':
            auth();
            $list = [];
            foreach (glob(OBJ_DIR . '/*/meta.json') ?: [] as $f) {
                $m = json_decode((string) file_get_contents($f), true);
                if (is_array($m)) $list[] = ['id' => basename(dirname($f))] + $m;
            }
            usort($list, fn($x, $y) => ($y['v'] ?? 0) <=> ($x['v'] ?? 0));
            out(['ok' => true, 'objekte' => $list]);

        case 'loeschen':
            if (!$post) fail('POST erwartet', 405);
            auth();
            $id = objId();
            $d = OBJ_DIR . "/$id";
            if (is_dir($d)) {
                foreach (glob("$d/*") ?: [] as $f) @unlink($f);
                @rmdir($d);
            }
            out(['ok' => true]);

        default:
            fail('Unbekannte Aktion');
    }
} catch (Throwable $e) {
    fail('Serverfehler: ' . $e->getMessage(), 500);
}
