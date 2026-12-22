<?php
/**
 * Wunsch-Fabrik.dk – Webshop.
 * Produkte, Kategorien und Bilder kommen direkt aus der Auftrags-App (auftraege/, nur Produkte mit „Im Webshop zeigen“).
 * Bestellungen werden als Anfrage mit Positionen gespeichert; die Auftrags-App übernimmt sie als Auftrag „Angefragt“
 * mit den Artikeln, Größen und Preisen. Verbindlich wird es erst mit der Auftragsbestätigung, die der Kunde annimmt.
 *
 *   GET  ?a=status          → { published }
 *   GET  ?a=catalog         → Kategorien, Produkte, Moms-Einstellung (nur wenn online oder Vorschau)
 *   GET  ?a=img&id=…&w=…    → Produktbild (verkleinert, zwischengespeichert)
 *   POST ?a=order           → Bestellung speichern, Mails an Kunde und Werkstatt
 */
require_once __DIR__ . '/db.php';

header('X-Robots-Tag: noindex');
$a = (string)($_GET['a'] ?? $_POST['a'] ?? '');

function wf_shop_json($d, $code = 200) {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($d, JSON_UNESCAPED_UNICODE);
    exit;
}

/** Datenordner der Auftrags-App (dort liegen die hochgeladenen Produktbilder). */
function wf_shop_app_dir() {
    $cfgFile = __DIR__ . '/auftraege/inc/config.php';
    if (!is_file($cfgFile)) return null;
    $cfg = require $cfgFile;
    $local = __DIR__ . '/auftraege/inc/config.local.php';
    if (is_file($local)) $cfg = array_replace($cfg, require $local);
    return rtrim((string)$cfg['data_dir'], '/') . '/';
}

function wf_shop_published($mysqli) {
    if (!$mysqli) return false;
    try {
        $r = $mysqli->query('SELECT published FROM shop_settings WHERE id = 1');
        return $r && ($row = $r->fetch_assoc()) && (int)$row['published'] === 1;
    } catch (Throwable $e) {
        return false;
    }
}

/** Katalog aus der App: nur aktive Produkte mit shop = 1. */
function wf_shop_catalog() {
    $pdo = wf_orders_app_pdo();
    if (!$pdo) return null;
    try {
        $co = json_decode((string)($pdo->query("SELECT value FROM meta WHERE key = 'company'")->fetchColumn() ?: '{}'), true) ?: [];
        $catI18n = json_decode((string)($pdo->query("SELECT value FROM meta WHERE key = 'shop_cat_i18n'")->fetchColumn() ?: '{}'), true) ?: [];
        $rows = $pdo->query('SELECT * FROM products WHERE shop = 1 AND active = 1 ORDER BY sort, name COLLATE NOCASE')->fetchAll(PDO::FETCH_ASSOC);
    } catch (Throwable $e) {
        return ['products' => [], 'categories' => [], 'moms' => true];   // App noch nicht auf Shop-Stand
    }
    $imgs = [];
    foreach ($pdo->query("SELECT id, product_id FROM product_images WHERE mime LIKE 'image/%' ORDER BY id")->fetchAll(PDO::FETCH_ASSOC) as $im) {
        $imgs[(int)$im['product_id']][] = (int)$im['id'];
    }
    $cats = [];
    foreach ($pdo->query('SELECT id, parent_id, name, sort FROM product_categories ORDER BY sort, name COLLATE NOCASE')->fetchAll(PDO::FETCH_ASSOC) as $c) {
        $tr = $catI18n[(string)$c['id']] ?? [];
        // Übersetzung nur, wenn sie zum aktuellen Namen gehört (nach Umbenennen ohne DeepL sonst veraltet)
        $ok = ($tr['src'] ?? $c['name']) === $c['name'];
        $cats[(int)$c['id']] = ['id' => (int)$c['id'], 'parent' => $c['parent_id'] !== null ? (int)$c['parent_id'] : null,
            'name' => ['de' => $c['name'], 'da' => $ok && !empty($tr['da']) ? $tr['da'] : $c['name'], 'en' => $ok && !empty($tr['en']) ? $tr['en'] : $c['name']]];
    }
    $used = [];
    $products = [];
    foreach ($rows as $p) {
        $tx = json_decode((string)$p['shop_texts'], true) ?: [];
        $name = [];
        $desc = [];
        foreach (['de', 'da', 'en'] as $l) {
            $name[$l] = trim((string)($tx[$l]['name'] ?? '')) ?: (trim((string)($tx['de']['name'] ?? '')) ?: $p['name']);
            $desc[$l] = trim((string)($tx[$l]['desc'] ?? '')) ?: trim((string)($tx['de']['desc'] ?? ''));
        }
        $cid = $p['category_id'] !== null && isset($cats[(int)$p['category_id']]) ? (int)$p['category_id'] : null;
        if ($cid) {
            $used[$cid] = 1;
            if ($cats[$cid]['parent']) $used[$cats[$cid]['parent']] = 1;
        }
        $products[] = ['id' => (int)$p['id'], 'sku' => $p['sku'], 'name' => $name, 'desc' => $desc, 'cat' => $cid, 'unit' => $p['unit'],
            'price' => (int)$p['price'], 'options' => json_decode((string)$p['options'], true) ?: [], 'images' => $imgs[(int)$p['id']] ?? [],
            'badge' => (string)$p['shop_badge'], 'min' => max(1, (int)$p['shop_min']),
            // fertige Ware: so wie sie ist; nur custom = 1 lässt Personalisierung zu. stock null = ohne Grenze
            'custom' => !empty($p['shop_custom']), 'stock' => array_key_exists('shop_stock', $p) && $p['shop_stock'] !== null ? (int)$p['shop_stock'] : null];
    }
    return ['products' => $products, 'categories' => array_values(array_intersect_key($cats, $used)), 'moms' => !empty($co['moms_registered']) || !array_key_exists('moms_registered', $co)];
}

if ($a === 'img') {
    $id = (int)($_GET['id'] ?? 0);
    $w = in_array((int)($_GET['w'] ?? 0), [400, 800, 1400], true) ? (int)$_GET['w'] : 800;
    $pdo = wf_orders_app_pdo();
    $dir = wf_shop_app_dir();
    if (!$pdo || !$dir) { http_response_code(404); exit; }
    // nur Bilder von Produkten, die im Shop stehen
    $st = $pdo->prepare('SELECT i.stored_name, i.mime FROM product_images i JOIN products p ON p.id = i.product_id WHERE i.id = ? AND p.shop = 1 AND p.active = 1');
    try { $st->execute([$id]); $im = $st->fetch(PDO::FETCH_ASSOC); } catch (Throwable $e) { $im = null; }
    $src = $im ? $dir . 'uploads/' . basename((string)$im['stored_name']) : '';
    if (!$im || !is_file($src) || !preg_match('#^image/(jpeg|png|webp|gif)$#', (string)$im['mime'])) { http_response_code(404); exit; }
    header('Cache-Control: public, max-age=604800');
    header('X-Content-Type-Options: nosniff');
    // verkleinern (GD), Ergebnis neben der Webseite zwischenspeichern
    $cacheDir = __DIR__ . '/shop-cache';
    $cache = $cacheDir . '/' . $id . '_' . $w . '_' . substr(md5($im['stored_name'] . filemtime($src)), 0, 8) . '.jpg';
    if (is_file($cache)) { header('Content-Type: image/jpeg'); readfile($cache); exit; }
    if (function_exists('imagecreatefromstring') && filesize($src) < 25 * 1024 * 1024 && ($img = @imagecreatefromstring((string)file_get_contents($src)))) {
        $sw = imagesx($img); $sh = imagesy($img);
        $scale = min(1, $w / max($sw, $sh));
        $dw = max(1, (int)round($sw * $scale)); $dh = max(1, (int)round($sh * $scale));
        $out = imagecreatetruecolor($dw, $dh);
        imagefill($out, 0, 0, imagecolorallocate($out, 255, 255, 255));   // transparente PNGs auf Weiß
        imagecopyresampled($out, $img, 0, 0, 0, 0, $dw, $dh, $sw, $sh);
        if (!is_dir($cacheDir)) @mkdir($cacheDir, 0755, true);
        @imagejpeg($out, $cache, 84);
        header('Content-Type: image/jpeg');
        if (is_file($cache)) readfile($cache); else imagejpeg($out, null, 84);
        exit;
    }
    header('Content-Type: ' . $im['mime']);
    readfile($src);
    exit;
}

try {
    $mysqli = wf_db_connect();
    // Tabellen nur beim Bestellen prüfen/anlegen (Katalog und Bilder sollen schnell bleiben)
    if ($mysqli && $a === 'order') wf_ensure_tables($mysqli);
} catch (Throwable $e) {
    $mysqli = null;   // Datenbank der Webseite gerade nicht erreichbar: Katalog (aus der App) geht trotzdem
}
if ($a === 'status') {
    wf_shop_json(['ok' => true, 'published' => wf_shop_published($mysqli)]);
}

// Gutscheincode prüfen (nur lesen – eingelöst wird er beim Übernehmen der Bestellung in die Auftrags-App)
if ($a === 'voucher') {
    $code = strtoupper(preg_replace('/[^A-Z0-9\-]/i', '', (string)($_GET['code'] ?? $_POST['code'] ?? '')));
    if (!preg_match('/^WF-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/', $code) || !$mysqli) wf_shop_json(['ok' => false, 'error' => 'unknown']);
    $v = null;
    try {
        $st = $mysqli->prepare("SELECT percent, min_order, status, (expires_at < NOW()) AS gone, DATE_FORMAT(expires_at, '%d.%m.%Y') AS bis FROM game_vouchers WHERE code = ? LIMIT 1");
        $st->bind_param('s', $code); $st->execute();
        $v = $st->get_result()->fetch_assoc(); $st->close();
    } catch (Throwable $e) { $v = null; }
    if (!$v) wf_shop_json(['ok' => false, 'error' => 'unknown']);
    if ($v['status'] === 'redeemed') wf_shop_json(['ok' => false, 'error' => 'used']);
    if ($v['status'] !== 'open' || (int)$v['gone'] === 1) wf_shop_json(['ok' => false, 'error' => 'expired']);
    wf_shop_json(['ok' => true, 'code' => $code, 'percent' => (int)$v['percent'], 'min' => (int)$v['min_order'], 'until' => $v['bis']]);
}

if ($a === 'catalog') {
    // offline nur als Vorschau (Link aus der Auftrags-App); bestellen geht dann nicht
    if (!wf_shop_published($mysqli) && empty($_GET['vorschau'])) wf_shop_json(['ok' => false, 'error' => 'offline'], 403);
    $cat = wf_shop_catalog();
    if ($cat === null) wf_shop_json(['ok' => false, 'error' => 'no_app'], 503);
    wf_shop_json(['ok' => true] + $cat + ['published' => wf_shop_published($mysqli)]);
}

// ─── Bestellung ─────────────────────────────────────────────────────
if ($a === 'order') {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') wf_shop_json(['ok' => false, 'error' => 'method'], 405);
    if (trim((string)($_POST['website'] ?? '')) !== '') wf_shop_json(['ok' => true]);   // Bot-Falle
    if (!$mysqli) wf_shop_json(['ok' => false, 'error' => 'db'], 503);
    if (!wf_shop_published($mysqli)) wf_shop_json(['ok' => false, 'error' => 'offline'], 403);
    $lang = in_array($_POST['lang'] ?? '', ['de', 'da', 'en'], true) ? $_POST['lang'] : 'da';
    $one = function ($k, $max) { return mb_substr(trim(preg_replace('/[\r\n\t]+/', ' ', (string)($_POST[$k] ?? ''))), 0, $max); };
    $name = $one('name', 120);
    $email = mb_strtolower($one('email', 190));
    $phone = $one('phone', 40);
    $company = $one('company', 200);
    $vat = strtoupper(preg_replace('/\s+/', '', $one('vat_id', 40)));
    $street = $one('street', 200); $zip = $one('zip', 20); $city = $one('city', 100);
    $country = preg_match('/^[A-Z]{2}$/', (string)($_POST['country'] ?? '')) ? $_POST['country'] : 'DK';
    $delivery = ($_POST['delivery'] ?? '') === 'pickup' ? 'pickup' : 'ship';
    $msg = mb_substr(trim(str_replace("\r", '', (string)($_POST['message'] ?? ''))), 0, 3000);
    $wish = preg_match('/^\d{4}-\d{2}-\d{2}$/', (string)($_POST['wish_date'] ?? '')) ? $_POST['wish_date'] : '';
    $voucher = strtoupper(preg_replace('/[^A-Z0-9\-]/i', '', (string)($_POST['voucher'] ?? '')));
    if (!preg_match('/^WF-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/', $voucher)) $voucher = '';
    $vPct = 0;
    if ($voucher !== '') {
        try {
            $st = $mysqli->prepare("SELECT percent FROM game_vouchers WHERE code = ? AND status = 'open' AND expires_at >= NOW() LIMIT 1");
            $st->bind_param('s', $voucher); $st->execute();
            $vPct = (int)($st->get_result()->fetch_row()[0] ?? 0); $st->close();
        } catch (Throwable $e) { $vPct = 0; }
    }
    if ($name === '' || !filter_var($email, FILTER_VALIDATE_EMAIL) || empty($_POST['terms'])) wf_shop_json(['ok' => false, 'error' => 'input']);
    if ($delivery === 'ship' && ($street === '' || $zip === '' || $city === '')) wf_shop_json(['ok' => false, 'error' => 'address']);
    // mindestens 4 Sekunden zwischen Laden und Absenden (Bots sind schneller)
    $ts = (int)($_POST['ts'] ?? 0);
    if ($ts && time() - (int)($ts / 1000) < 4) wf_shop_json(['ok' => false, 'error' => 'input']);

    // höchstens 5 Bestellungen je Stunde und Anschluss
    $mysqli->query("CREATE TABLE IF NOT EXISTS inquiry_rate (ip VARCHAR(64) NOT NULL, at DATETIME NOT NULL, INDEX idx_ip_at (ip, at)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    $ip = substr((string)($_SERVER['REMOTE_ADDR'] ?? ''), 0, 64);
    $st = $mysqli->prepare("SELECT COUNT(*) FROM inquiry_rate WHERE ip = ? AND at >= (NOW() - INTERVAL 1 HOUR)");
    $st->bind_param('s', $ip); $st->execute();
    if ((int)$st->get_result()->fetch_row()[0] >= 5) wf_shop_json(['ok' => false, 'error' => 'rate']);
    $st->close();

    // Positionen gegen den Katalog prüfen; Preise nur aus der App
    $cat = wf_shop_catalog();
    $byId = [];
    foreach (($cat['products'] ?? []) as $p) $byId[$p['id']] = $p;
    $lines = [];
    $used = [];
    $raw = json_decode((string)($_POST['lines'] ?? '[]'), true);
    foreach (array_slice(is_array($raw) ? $raw : [], 0, 50) as $ln) {
        $p = $byId[(int)($ln['id'] ?? 0)] ?? null;
        if (!$p) continue;
        $opts = []; $sizes = [];
        foreach ($p['options'] as $g) {
            if (!empty($g['split'])) {
                foreach ((array)($ln['sizes'] ?? []) as $k => $q) {
                    if (in_array((string)$k, $g['values'], true) && (int)$q > 0) $sizes[(string)$k] = min(10000, (int)$q);
                }
            } elseif (isset($ln['opts'][$g['name']]) && in_array((string)$ln['opts'][$g['name']], $g['values'], true)) {
                $opts[$g['name']] = (string)$ln['opts'][$g['name']];
            }
        }
        $qty = $sizes ? array_sum($sizes) : max(1, min(10000, (int)($ln['qty'] ?? 1)));
        if ($qty < $p['min']) wf_shop_json(['ok' => false, 'error' => 'min', 'product' => $p['name'][$lang]]);
        $used[$p['id']] = ($used[$p['id']] ?? 0) + $qty;   // mehrere Zeilen desselben Artikels zusammen zählen
        if ($p['stock'] !== null && $used[$p['id']] > $p['stock']) wf_shop_json(['ok' => false, 'error' => 'stock', 'product' => $p['name'][$lang], 'stock' => $p['stock']]);
        $note = $p['custom'] ? mb_substr(trim(str_replace("\r", '', (string)($ln['note'] ?? ''))), 0, 500) : '';
        $lines[] = ['id' => $p['id'], 'qty' => $qty, 'opts' => $opts, 'sizes' => $sizes, 'note' => $note, '_p' => $p];
    }
    if (!$lines) wf_shop_json(['ok' => false, 'error' => 'empty']);

    // Logo/Datei vom Kunden (für die Auftrags-App in anfrage-vorschau/, von außen gesperrt)
    $upload = null; $fileName = null;
    $f = array_filter($lines, fn($l) => $l['_p']['custom']) ? ($_FILES['file'] ?? null) : null;   // Logo nur bei personalisierbaren Artikeln
    if ($f && ($f['error'] ?? 1) === 0 && $f['size'] <= 30 * 1024 * 1024 && is_uploaded_file($f['tmp_name'])) {
        $ext = strtolower(pathinfo((string)$f['name'], PATHINFO_EXTENSION));
        if ($ext === 'jpeg') $ext = 'jpg';
        if (in_array($ext, ['jpg', 'png', 'gif', 'webp', 'heic', 'pdf', 'svg', 'ai', 'eps', 'psd', 'tif', 'tiff', 'zip'], true)) {
            $dir = __DIR__ . '/anfrage-vorschau';
            if (!is_dir($dir)) @mkdir($dir, 0750, true);
            if (!is_file($dir . '/.htaccess')) @file_put_contents($dir . '/.htaccess', "Require all denied\n");
            $upload = bin2hex(random_bytes(12)) . '.' . $ext;
            if (!@copy($f['tmp_name'], $dir . '/' . $upload)) $upload = null;
            else $fileName = mb_substr(basename((string)$f['name']), 0, 200);
        }
    }

    $now = date('Y-m-d H:i:s');
    $st = $mysqli->prepare("INSERT INTO inquiry_rate (ip, at) VALUES (?, ?)");
    $st->bind_param('ss', $ip, $now); $st->execute(); $st->close();

    $items = array_map(function ($l) { unset($l['_p']); return $l; }, $lines);
    $itemsJson = json_encode($items, JSON_UNESCAPED_UNICODE);
    $totalQty = (string)array_sum(array_column($lines, 'qty'));
    $product = 'Webshop: ' . implode(', ', array_map(fn($l) => $l['_p']['name']['de'], $lines));
    $product = mb_substr($product, 0, 250);
    $address = trim($street . "\n" . trim($zip . ' ' . $city));
    $st = $mysqli->prepare("INSERT INTO inquiries (created_at, name, email, phone, product, qty, wish_date, message, file_name, lang, status, upload_file, shop_items, company, vat_id, address, country, delivery, voucher_code)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', ?, ?, ?, ?, ?, ?, ?, ?)");
    $st->bind_param('ssssssssssssssssss', $now, $name, $email, $phone, $product, $totalQty, $wish, $msg, $fileName, $lang, $upload, $itemsJson, $company, $vat, $address, $country, $delivery, $voucher);
    $st->execute();
    $orderId = (int)$mysqli->insert_id;
    $st->close();

    if (!empty($_POST['newsletter'])) {
        require_once __DIR__ . '/newsletter_lib.php';
        wf_nl_subscribe($mysqli, $email, $name, $lang, 'shop');
    }

    // ─── Mails ───
    $T = [
        'de' => ['subj' => 'Deine Bestellung Nr. W{nr} – Wunsch-Fabrik.dk', 'hi' => 'Hallo {name},', 'thanks' => 'vielen Dank für deine Bestellung im Shop von Wunsch-Fabrik.dk! Das hast du bestellt:',
                 'next' => "So geht es weiter: Wir prüfen deine Bestellung und schicken dir eine Auftragsbestätigung mit dem Endpreis inkl. Versand (bei personalisierten Artikeln inkl. Druck/Stick). Erst wenn du sie annimmst, ist die Bestellung verbindlich – vorher zahlst du nichts.",
                 'sum' => 'Zwischensumme', 'incl' => 'inkl. 25 % Moms', 'excl' => 'zzgl. 25 % Moms', 'pickup' => 'Abholung in Vilsbæk', 'ship' => 'Versand an', 'bye' => "Liebe Grüße\nDein Wunsch-Fabrik-Team", 'sizes' => 'Größen', 'note' => 'Wunsch', 'file' => 'Datei'],
        'da' => ['subj' => 'Din bestilling nr. W{nr} – Wunsch-Fabrik.dk', 'hi' => 'Hej {name},', 'thanks' => 'tak for din bestilling i Wunsch-Fabrik.dk’s shop! Det har du bestilt:',
                 'next' => "Sådan går det videre: Vi gennemgår din bestilling og sender dig en ordrebekræftelse med den endelige pris inkl. fragt (ved personaliserede varer inkl. tryk/broderi). Først når du godkender den, er bestillingen bindende – du betaler ikke noget inden.",
                 'sum' => 'Subtotal', 'incl' => 'inkl. 25 % moms', 'excl' => 'ekskl. 25 % moms', 'pickup' => 'Afhentning i Vilsbæk', 'ship' => 'Levering til', 'bye' => "Mange hilsner\nDit Wunsch-Fabrik team", 'sizes' => 'Størrelser', 'note' => 'Ønske', 'file' => 'Fil'],
        'en' => ['subj' => 'Your order no. W{nr} – Wunsch-Fabrik.dk', 'hi' => 'Hi {name},', 'thanks' => 'thank you for your order in the Wunsch-Fabrik.dk shop! This is what you ordered:',
                 'next' => "What happens next: we check your order and send you an order confirmation with the final price incl. shipping (for personalised items incl. print/embroidery). Your order only becomes binding once you accept it – you pay nothing before that.",
                 'sum' => 'Subtotal', 'incl' => 'incl. 25 % VAT', 'excl' => 'excl. 25 % VAT', 'pickup' => 'Pick-up in Vilsbæk', 'ship' => 'Delivery to', 'bye' => "Best regards\nThe Wunsch-Fabrik Team", 'sizes' => 'Sizes', 'note' => 'Request', 'file' => 'File'],
    ][$lang];
    $biz = $company !== '' && !empty($cat['moms']);
    $fmt = fn($c) => number_format($c / 100, 2, ',', '.') . ' kr';
    $sum = 0;
    $txt = '';
    foreach ($lines as $l) {
        $unit = !empty($cat['moms']) && !$biz ? (int)round($l['_p']['price'] * 1.25) : $l['_p']['price'];
        $sum += $unit * $l['qty'];
        $txt .= '• ' . $l['qty'] . ' × ' . $l['_p']['name'][$lang] . ($l['opts'] ? ' (' . implode(', ', $l['opts']) . ')' : '')
            . ($unit > 0 ? ' – ' . $fmt($unit * $l['qty']) : '') . "\n";
        if ($l['sizes']) $txt .= '   ' . $T['sizes'] . ': ' . implode(', ', array_map(fn($k, $q) => "$k × $q", array_keys($l['sizes']), $l['sizes'])) . "\n";
        if ($l['note'] !== '') $txt .= '   ' . $T['note'] . ': ' . $l['note'] . "\n";
    }
    if ($sum > 0) $txt .= "\n" . $T['sum'] . ': ' . $fmt($sum) . (!empty($cat['moms']) ? ' (' . ($biz ? $T['excl'] : $T['incl']) . ')' : '') . "\n";
    if ($voucher !== '') {
        $vt = ['de' => 'Gutschein', 'da' => 'Gavekort', 'en' => 'Voucher'][$lang];
        $txt .= $vPct > 0
            ? $vt . ' ' . $voucher . ': −' . $vPct . ' %' . ($sum > 0 ? ' (−' . $fmt((int)round($sum * $vPct / 100)) . ' → ' . $fmt($sum - (int)round($sum * $vPct / 100)) . ')' : '') . "\n"
            : $vt . ' ' . $voucher . ': ' . ['de' => 'wird geprüft', 'da' => 'kontrolleres', 'en' => 'will be checked'][$lang] . "\n";
    }
    $txt .= ($delivery === 'pickup' ? $T['pickup'] : $T['ship'] . ': ' . str_replace("\n", ', ', $address)) . "\n";
    if ($fileName) $txt .= $T['file'] . ': ' . $fileName . "\n";
    $nr = str_pad((string)$orderId, 4, '0', STR_PAD_LEFT);
    $body = str_replace('{name}', $name, $T['hi']) . "\n\n" . $T['thanks'] . "\n\n" . $txt . "\n" . $T['next'] . "\n\n" . $T['bye'];

    $send = function ($to, $subject, $body, $replyTo) {
        $h = "From: Wunsch-Fabrik.dk <hej@wunsch-fabrik.dk>\r\nReply-To: $replyTo\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: 8bit\r\n";
        $subject = mb_encode_mimeheader($subject, 'UTF-8', 'B');
        if ($dir = getenv('WF_SHOP_TEST_DIR')) { @file_put_contents(rtrim($dir, '/') . '/' . microtime(true) . '.txt', "To: $to\nSubject: $subject\n\n$body"); return true; }
        return @mail($to, $subject, $body, $h);
    };
    $send($email, str_replace('{nr}', $nr, $T['subj']), $body, 'hej@wunsch-fabrik.dk');
    $send('hej@wunsch-fabrik.dk', "🛒 Neue Shop-Bestellung W$nr von $name" . ($company !== '' ? " ($company)" : ''),
        "Neue Bestellung im Webshop\n==========================\n\nName: $name\nE-Mail: $email\n" . ($phone ? "Telefon: $phone\n" : '') . ($company ? "Firma: $company\n" : '') . ($vat ? "CVR/USt-IdNr.: $vat\n" : '')
        . ($wish ? "Wunschtermin: $wish\n" : '') . "\n" . $txt . ($msg !== '' ? "\nNachricht:\n$msg\n" : '') . "\nDie Bestellung erscheint automatisch als Auftrag „Angefragt“ in der Auftrags-App.\n", $email);

    wf_shop_json(['ok' => true, 'nr' => 'W' . $nr]);
}

wf_shop_json(['ok' => false, 'error' => 'action'], 400);
