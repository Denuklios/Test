<?php
declare(strict_types=1);

/**
 * Webshop auf der Webseite (shop.html). Die Webseite liest Produkte und Kategorien direkt aus dieser Datenbank
 * (nur Produkte mit shop = 1 und active = 1). Bestellungen aus dem Shop landen als Anfrage in der Datenbank der
 * Webseite und werden von inquiries_import als Auftrag mit Positionen übernommen.
 */

const WF_SHOP_LANGS = ['de', 'da', 'en'];

/** Shop-Texte je Sprache bereinigen: {"de":{"name":…,"desc":…},…} */
function wf_shop_texts_clean($raw): array
{
    $raw = is_string($raw) ? (json_decode($raw, true) ?: []) : (is_array($raw) ? $raw : []);
    $out = [];
    foreach (WF_SHOP_LANGS as $l) {
        $t = is_array($raw[$l] ?? null) ? $raw[$l] : [];
        $name = mb_substr(trim(preg_replace('/\s+/u', ' ', (string)($t['name'] ?? ''))), 0, 200);
        $desc = mb_substr(trim(str_replace("\r", '', (string)($t['desc'] ?? ''))), 0, 4000);
        if ($name !== '' || $desc !== '') {
            $out[$l] = ['name' => $name, 'desc' => $desc];
        }
    }
    return $out;
}

/** Fehlende Sprachen (Dänisch, Englisch) mit DeepL aus dem Deutschen ergänzen – nur wenn ein Schlüssel hinterlegt ist. */
function wf_shop_fill_translations(array $texts, string $fallbackName): array
{
    $src = $texts['de'] ?? ['name' => $fallbackName, 'desc' => ''];
    if ($src['name'] === '') {
        $src['name'] = $fallbackName;
    }
    if (!function_exists('wf_translate') || !function_exists('wf_deepl_key') || wf_deepl_key() === '') {
        return $texts;
    }
    foreach (['da' => 'DA', 'en' => 'EN-GB'] as $l => $target) {
        $cur = $texts[$l] ?? ['name' => '', 'desc' => ''];
        if ($cur['name'] === '' && $src['name'] !== '') {
            $tr = wf_translate(htmlspecialchars($src['name'], ENT_QUOTES), $target);
            if ($tr !== null) {
                $cur['name'] = mb_substr(html_entity_decode(strip_tags($tr), ENT_QUOTES, 'UTF-8'), 0, 200);
            }
        }
        if ($cur['desc'] === '' && $src['desc'] !== '') {
            $tr = wf_translate(nl2br(htmlspecialchars($src['desc'], ENT_QUOTES)), $target);
            if ($tr !== null) {
                $cur['desc'] = mb_substr(trim(html_entity_decode(strip_tags(preg_replace('#<br\s*/?>#i', "\n", $tr)), ENT_QUOTES, 'UTF-8')), 0, 4000);
            }
        }
        if ($cur['name'] !== '' || $cur['desc'] !== '') {
            $texts[$l] = $cur;
        }
    }
    return $texts;
}

/** Kategorienamen für den Shop übersetzen und in meta 'shop_cat_i18n' merken: {id: {"da":…,"en":…}} */
function wf_shop_cat_translate(PDO $db, int $id, string $name): void
{
    if (!function_exists('wf_translate') || !function_exists('wf_deepl_key') || wf_deepl_key() === '') {
        return;
    }
    $map = json_decode((string)($db->query("SELECT value FROM meta WHERE key = 'shop_cat_i18n'")->fetchColumn() ?: '{}'), true) ?: [];
    $row = [];
    foreach (['da' => 'DA', 'en' => 'EN-GB'] as $l => $target) {
        $tr = wf_translate(htmlspecialchars($name, ENT_QUOTES), $target);
        if ($tr !== null) {
            $row[$l] = mb_substr(html_entity_decode(strip_tags($tr), ENT_QUOTES, 'UTF-8'), 0, 80);
        }
    }
    if ($row) {
        $map[(string)$id] = $row + ['src' => $name];
        $db->prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('shop_cat_i18n', ?)")->execute([json_encode($map, JSON_UNESCAPED_UNICODE)]);
    }
}

/** Ist der Shop auf der Webseite freigeschaltet? null = Webseiten-Datenbank nicht erreichbar. */
function wf_shop_published(): ?bool
{
    $site = wf_events_site_db();
    if (!$site) {
        return null;
    }
    try {
        return (bool)$site->query('SELECT published FROM shop_settings WHERE id = 1')->fetchColumn();
    } catch (Throwable $e) {
        return null;
    }
}

function wf_shop_set_published(bool $on): bool
{
    $site = wf_events_site_db();
    if (!$site) {
        return false;
    }
    $site->exec('CREATE TABLE IF NOT EXISTS shop_settings (id INT PRIMARY KEY DEFAULT 1, published TINYINT(1) NOT NULL DEFAULT 0, updated_at DATETIME NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');
    $site->prepare('INSERT INTO shop_settings (id, published, updated_at) VALUES (1, ?, NOW()) ON DUPLICATE KEY UPDATE published = VALUES(published), updated_at = NOW()')->execute([$on ? 1 : 0]);
    return true;
}

/**
 * Positionen einer Shop-Bestellung für den Auftrag. Preise kommen aus der aktuellen Preisliste (nie aus dem Browser),
 * Größen (Eigenschaft mit „Menge je Wert“) werden als Verteilung übernommen. Rückgabe: [items, menge].
 */
function wf_shop_order_items(PDO $db, array $lines): array
{
    $items = [];
    $get = $db->prepare('SELECT * FROM products WHERE id = ?');
    foreach (array_slice($lines, 0, 50) as $ln) {
        if (!is_array($ln)) {
            continue;
        }
        $get->execute([(int)($ln['id'] ?? 0)]);
        $p = $get->fetch();
        if (!$p) {
            continue;
        }
        $opts = [];
        $sizes = [];
        $defs = json_decode((string)$p['options'], true) ?: [];
        foreach ($defs as $g) {
            $n = (string)$g['name'];
            if (!empty($g['split'])) {
                foreach ((array)($ln['sizes'] ?? []) as $k => $q) {
                    if (in_array((string)$k, $g['values'], true) && (int)$q > 0) {
                        $sizes[(string)$k] = min(100000, (int)$q);
                    }
                }
            } elseif (isset($ln['opts'][$n]) && in_array((string)$ln['opts'][$n], $g['values'], true)) {
                $opts[$n] = (string)$ln['opts'][$n];
            }
        }
        $qty = $sizes ? array_sum($sizes) : max(1, min(100000, (int)($ln['qty'] ?? 1)));
        $items[] = ['product_id' => (int)$p['id'], 'name' => (string)$p['name'], 'qty' => $qty, 'price' => round((int)$p['price'] / 100, 2), 'disc' => 0, 'disc_type' => 'pct',
            'processes' => json_decode((string)$p['processes'], true) ?: [], 'sku' => (string)$p['sku'], 'opts' => (object)$opts, 'sizes' => (object)$sizes,
            'src_name' => (string)$p['supplier'], 'src_url' => (string)$p['supplier_url'], 'src_sku' => (string)$p['supplier_sku'],
            '_note' => (int)($p['shop_custom'] ?? 0) ? mb_substr(trim((string)($ln['note'] ?? '')), 0, 500) : ''];
    }
    return [$items, array_sum(array_column($items, 'qty'))];
}
