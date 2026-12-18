<?php
declare(strict_types=1);

function wf_migrate(PDO $db): void
{
    $db->exec('CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)');
    $v = (int)($db->query("SELECT value FROM meta WHERE key='schema_version'")->fetchColumn() ?: 0);
    if ($v >= 39) {
        return;
    }
    if ($v < 1) {
        wf_migrate_v1($db);
    }
    if ($v < 2) {
        wf_migrate_v2($db);
    }
    if ($v < 3) {
        wf_migrate_v3($db);
    }
    if ($v < 4) {
        wf_migrate_v4($db);
    }
    if ($v < 5) {
        wf_migrate_v5($db);
    }
    if ($v < 6) {
        wf_migrate_v6($db);
    }
    if ($v < 7) {
        wf_migrate_v7($db);
    }
    if ($v < 8) {
        wf_migrate_v8($db);
    }
    if ($v < 9) {
        wf_migrate_v9($db);
    }
    if ($v < 10) {
        wf_migrate_v10($db);
    }
    if ($v < 11) {
        wf_migrate_v11($db);
    }
    if ($v < 12) {
        wf_migrate_v12($db);
    }
    if ($v < 13) {
        wf_migrate_v13($db);
    }
    if ($v < 14) {
        wf_migrate_v14($db);
    }
    if ($v < 15) {
        wf_migrate_v15($db);
    }
    if ($v < 16) {
        wf_migrate_v16($db);
    }
    if ($v < 17) {
        wf_migrate_v17($db);
    }
    if ($v < 18) {
        wf_migrate_v18($db);
    }
    if ($v < 19) {
        wf_migrate_v19($db);
    }
    if ($v < 20) {
        wf_migrate_v20($db);
    }
    if ($v < 21) {
        wf_migrate_v21($db);
    }
    if ($v < 22) {
        wf_migrate_v22($db);
    }
    wf_migrate_v23($db);
    wf_migrate_v24($db);
    wf_migrate_v25($db);
    wf_migrate_v26($db);
    wf_migrate_v27($db);
    wf_migrate_v28($db);
    wf_migrate_v29($db);
    wf_migrate_v30($db);
    wf_migrate_v31($db);
    wf_migrate_v32($db);
    wf_migrate_v33($db);
    wf_migrate_v34($db);
    wf_migrate_v35($db);
    wf_migrate_v36($db);
    wf_migrate_v37($db);
    wf_migrate_v38($db);
    wf_migrate_v39($db);
}

/**
 * Version 39: Strass nach Roberts Vorgabe – vorgefertigte Motive (unsere Vorlagen) zum Festpreis; ein Wunschmotiv braucht
 * immer zuerst eine Schablone (Preis nach Aufwand) und wird nach Anzahl der Steine berechnet.
 */
function wf_migrate_v39(PDO $db): void
{
    $v = (int)($db->query("SELECT value FROM meta WHERE key='schema_version'")->fetchColumn() ?: 0);
    if ($v >= 39) {
        return;
    }
    $db->beginTransaction();
    $ren = $db->prepare('UPDATE products SET name = ? WHERE sku = ? AND name = ?');
    foreach ([
        ['WF-ST-002', 'Strass-Motiv klein bis 10 × 10 cm', 'Strass-Motiv aus unseren Vorlagen, klein bis 10 × 10 cm (Festpreis)'],
        ['WF-ST-003', 'Strass-Motiv A5 bis 15 × 21 cm', 'Strass-Motiv aus unseren Vorlagen, A5 bis 15 × 21 cm (Festpreis)'],
        ['WF-ST-004', 'Strass-Motiv A4 bis 21 × 30 cm', 'Strass-Motiv aus unseren Vorlagen, A4 bis 21 × 30 cm (Festpreis)'],
        ['WF-ST-005', 'Strass-Schablone erstellen (eigenes Logo/Motiv, einmalig)', 'Strass-Schablone für Wunschmotiv/Logo erstellen (einmalig, je nach Aufwand ab)'],
    ] as [$sku, $old, $new]) {
        $ren->execute([$new, $sku, $old]);
    }
    $cat = (int)$db->query("SELECT category_id FROM products WHERE sku = 'WF-ST-001'")->fetchColumn();
    if ($cat && !$db->query("SELECT 1 FROM products WHERE sku = 'WF-ST-007'")->fetchColumn()) {
        $opts = (string)$db->query("SELECT options FROM products WHERE sku = 'WF-ST-001'")->fetchColumn();
        $sort = (int)$db->query('SELECT COALESCE(MAX(sort),0)+1 FROM products')->fetchColumn();
        // 39 kr inkl. Moms je angefangene 100 Steine (Steine + Aufbringen); Schablone kommt einmalig dazu
        $db->prepare("INSERT INTO products (name, unit, price, kind, active, processes, category_id, sku, options, sort) VALUES (?, 'stk', 3120, 'services', 1, '[]', ?, 'WF-ST-007', ?, ?)")
            ->execute(['Strass-Wunschmotiv: Steine aufbringen, je angefangene 100 Steine', $cat, $opts ?: '[]', $sort]);
    }
    $db->exec("INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', '39')");
    $db->commit();
}

/**
 * Version 38: neue Kategorie „Strass & Glitzersteine“ (Hotfix-Strass auf Textil). Preise inkl. Moms nach Marktvergleich Dezember 2026:
 * Strass-Namen als Bügelbild in DE ca. 3,50–15 € (glitzerstudio.de, schwabendesign.de), Etsy DK ca. 104 kr;
 * fertiges Shirt mit Strass-Namen ca. 33–38 € bzw. 37 $ (Etsy, justjen.com). Textil kommt wie bei Stick/Druck als eigene Position dazu.
 */
function wf_migrate_v38(PDO $db): void
{
    $v = (int)($db->query("SELECT value FROM meta WHERE key='schema_version'")->fetchColumn() ?: 0);
    if ($v >= 38) {
        return;
    }
    $db->beginTransaction();
    $cat = (int)$db->query("SELECT id FROM product_categories WHERE name = 'Strass & Glitzersteine' AND parent_id IS NULL LIMIT 1")->fetchColumn();
    if (!$cat) {
        $sort = (int)$db->query('SELECT COALESCE(MAX(sort),0)+1 FROM product_categories')->fetchColumn();
        $db->prepare("INSERT INTO product_categories (parent_id, name, sort, sku_code) VALUES (NULL, 'Strass & Glitzersteine', ?, 'ST')")->execute([$sort]);
        $cat = (int)$db->lastInsertId();
    }
    $has = $db->prepare("SELECT 1 FROM products WHERE sku = ?");
    $ins = $db->prepare("INSERT INTO products (name, unit, price, kind, active, processes, category_id, sku, options, sort) VALUES (?, 'stk', ?, ?, 1, '[]', ?, ?, ?, ?)");
    $sort = (int)$db->query('SELECT COALESCE(MAX(sort),0) FROM products')->fetchColumn();
    $farbe = json_encode([['name' => 'Steinfarbe', 'values' => ['Kristall', 'Silber', 'Gold', 'Rosé', 'Schwarz', 'Bunt / gemischt'], 'split' => false]], JSON_UNESCAPED_UNICODE);
    foreach ([
        ['WF-ST-001', 'Strass-Name / Schriftzug bis 10 Zeichen', 7920, 'services', $farbe],                 // 99 kr inkl. Moms
        ['WF-ST-002', 'Strass-Motiv klein bis 10 × 10 cm', 9520, 'services', $farbe],                       // 119 kr
        ['WF-ST-003', 'Strass-Motiv A5 bis 15 × 21 cm', 14320, 'services', $farbe],                         // 179 kr
        ['WF-ST-004', 'Strass-Motiv A4 bis 21 × 30 cm', 21520, 'services', $farbe],                         // 269 kr
        ['WF-ST-005', 'Strass-Schablone erstellen (eigenes Logo/Motiv, einmalig)', 19920, 'services', '[]'], // 249 kr
        ['WF-ST-006', 'Strass-Transfer zum Aufbügeln (Name/Motiv, ohne Textil)', 7120, 'goods', $farbe],     // 89 kr
    ] as [$sku, $name, $price, $kind, $opts]) {
        $has->execute([$sku]);
        if (!$has->fetchColumn()) {
            $ins->execute([$name, $price, $kind, $cat, $sku, $opts, ++$sort]);
        }
    }
    $db->exec("INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', '38')");
    $db->commit();
}

/** Version 37: doppelte Leistungen ausblenden (laut Robert dasselbe) – es bleiben „Siebdruck: Rahmen erstellen“ und „Grafikarbeit / Vektorisieren“. */
function wf_migrate_v37(PDO $db): void
{
    $v = (int)($db->query("SELECT value FROM meta WHERE key='schema_version'")->fetchColumn() ?: 0);
    if ($v >= 37) {
        return;
    }
    $db->beginTransaction();
    if ((int)$db->query("SELECT COUNT(*) FROM products WHERE sku = 'WF-VE-005' AND active = 1")->fetchColumn() > 0) {
        $db->exec("UPDATE products SET active = 0 WHERE sku = 'WF-LS-004'");
    }
    if ((int)$db->query("SELECT COUNT(*) FROM products WHERE sku = 'WF-VE-004' AND active = 1")->fetchColumn() > 0) {
        $db->exec("UPDATE products SET active = 0 WHERE sku = 'WF-LS-003'");
    }
    $db->exec("INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', '37')");
    $db->commit();
}

/**
 * Version 36: „Logo digitalisieren“ heißt: schlechtes Foto/Bild sauber neu aufbauen (nicht Stickdatei) – Name klargestellt.
 * „Stickdatei Erstellung“ ist dasselbe wie „Punchen Stickdatei klein/groß“ und wird ausgeblendet.
 */
function wf_migrate_v36(PDO $db): void
{
    $v = (int)($db->query("SELECT value FROM meta WHERE key='schema_version'")->fetchColumn() ?: 0);
    if ($v >= 36) {
        return;
    }
    $db->beginTransaction();
    $db->prepare("UPDATE products SET name = ? WHERE sku = 'WF-LS-001' AND name = 'Logo digitalisieren (Stickprogramm)'")
        ->execute(['Logo digitalisieren (schlechtes Foto/Bild sauber neu aufbauen)']);
    if ((int)$db->query("SELECT COUNT(*) FROM products WHERE name LIKE 'Punchen Stickdatei%' AND active = 1")->fetchColumn() > 0) {
        $db->exec("UPDATE products SET active = 0 WHERE sku = 'WF-LS-025' AND name = 'Stickdatei Erstellung'");
    }
    $db->exec("INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', '36')");
    $db->commit();
}

/**
 * Version 35: Preise unter dem dänischen Marktmittel angehoben (Vergleich mit wf_price_refs, Stand Oktober 2026):
 * Hoodies/Sweats, Polos, Caps/Mützen, Stofftaschen, gravierte Gläser. Mit Veredelung bleiben alle unter dem typischen Marktpreis.
 * Nur Preise, die noch auf dem alten Wert stehen (von Hand geänderte bleiben).
 */
function wf_migrate_v35(PDO $db): void
{
    $v = (int)($db->query("SELECT value FROM meta WHERE key='schema_version'")->fetchColumn() ?: 0);
    if ($v >= 35) {
        return;
    }
    $db->beginTransaction();
    $q = $db->prepare('UPDATE products SET price = ? WHERE sku = ? AND price = ?');
    foreach ([
        ['WF-SW-001', 15920, 18320],   // Sweatshirt 199 → 229
        ['WF-SW-002', 19920, 22320],   // Hoodie (Kapuzenpullover) 249 → 279
        ['WF-SW-003', 23920, 26320],   // Zip-Hoodie (Kapuzenjacke) 299 → 329
        ['WF-SW-004', 21520, 23920],   // Sweatjacke ohne Kapuze 269 → 299
        ['WF-SW-005', 23920, 26320],   // Hoodie Bio-Baumwolle 299 → 329
        ['WF-SW-006', 14320, 15920],   // Hoodie Kinder 179 → 199
        ['WF-SW-007', 11920, 13520],   // Sweatshirt Kinder 149 → 169
        ['WF-PO-001', 12720, 14320],   // Poloshirt Unisex 159 → 179
        ['WF-PO-002', 12720, 14320],   // Poloshirt Damen 159 → 179
        ['WF-PO-003', 9520, 10320],   // Poloshirt Kinder 119 → 129
        ['WF-PO-004', 14320, 15920],   // Funktionspolo 179 → 199
        ['WF-PO-005', 15920, 17520],   // Poloshirt Langarm 199 → 219
        ['WF-KO-001', 7920, 9520],   // Baseball-Cap 99 → 119
        ['WF-KO-002', 7920, 9520],   // Trucker-Cap (Mesh) 99 → 119
        ['WF-KO-003', 10320, 11120],   // Snapback-Cap 129 → 139
        ['WF-KO-004', 6320, 7120],   // Kinder-Cap 79 → 89
        ['WF-KO-005', 6320, 7920],   // Beanie / Strickmütze 79 → 99
        ['WF-KO-006', 7920, 9520],   // Bommelmütze 99 → 119
        ['WF-KO-007', 10320, 11120],   // Bucket Hat (Fischerhut) 129 → 139
        ['WF-TA-001', 3120, 4720],   // Baumwolltasche kurze Henkel 39 → 59
        ['WF-TA-002', 3120, 4720],   // Baumwolltasche lange Henkel 39 → 59
        ['WF-TA-003', 4720, 5520],   // Jutebeutel 59 → 69
        ['WF-TA-004', 3920, 5520],   // Turnbeutel (Gymsac) 49 → 69
        ['WF-GL-001', 12720, 14320],   // Weinglas 159 → 179
        ['WF-GL-002', 12720, 14320],   // Sektglas 159 → 179
        ['WF-GL-003', 11920, 12720],   // Bierglas / Willibecher 149 → 159
        ['WF-GL-004', 13520, 14320],   // Weizenbierglas 169 → 179
        ['WF-GL-006', 12720, 14320],   // Whiskyglas (Tumbler) 159 → 179
        ['WF-GL-009', 14320, 15920],   // Ginglas (Ballon) 179 → 199
    ] as [$sku, $old, $new]) {
        $q->execute([$new, $sku, $old]);
    }
    $db->exec("INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', '35')");
    $db->commit();
}

/** Version 34: T-Shirts ins Marktmittelfeld (Basic 84 → 109 kr inkl. Moms usw.); nur Preise, die noch auf dem alten Wert stehen. */
function wf_migrate_v34(PDO $db): void
{
    $v = (int)($db->query("SELECT value FROM meta WHERE key='schema_version'")->fetchColumn() ?: 0);
    if ($v >= 34) {
        return;
    }
    $db->beginTransaction();
    $q = $db->prepare('UPDATE products SET price = ? WHERE sku = ? AND price = ?');
    foreach ([
        ['WF-TS-001', 6727, 8720],    // Basic Unisex 84 → 109
        ['WF-TS-002', 9520, 11120],   // Premium 119 → 139
        ['WF-TS-003', 8720, 10320],   // Bio 109 → 129
        ['WF-TS-004', 7120, 8720],    // Damen 89 → 109
        ['WF-TS-005', 5520, 6320],    // Kinder 69 → 79
        ['WF-TS-006', 7120, 8720],    // V-Neck 89 → 109
        ['WF-TS-007', 9520, 11120],   // Longsleeve 119 → 139
        ['WF-TS-008', 6320, 7120],    // Tanktop 79 → 89
        ['WF-TS-009', 7920, 9520],    // Funktionsshirt 99 → 119
        ['WF-TS-010', 7120, 7920],    // Funktionsshirt Kinder 89 → 99
    ] as [$sku, $old, $new]) {
        $q->execute([$new, $sku, $old]);
    }
    $db->exec("INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', '34')");
    $db->commit();
}

/** Version 33: Zuschlag für mitgebrachte Textilien 15 → 32 kr netto (40 kr inkl. Moms, Risiko bei Fremdware). */
function wf_migrate_v33(PDO $db): void
{
    $v = (int)($db->query("SELECT value FROM meta WHERE key='schema_version'")->fetchColumn() ?: 0);
    if ($v >= 33) {
        return;
    }
    $db->beginTransaction();
    $db->prepare("UPDATE products SET price = 3200 WHERE sku = 'WF-LS-017' AND price = 1500")->execute();
    $db->exec("INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', '33')");
    $db->commit();
}

/**
 * Version 32: Stickpreise angehoben (Robert, Dez. 2026: kleiner Brust-Stick ca. 8–9 € für den Kunden, bei kleinen Mengen
 * lohnt sich Stick sonst nicht; Mengenrabatte kommen später). Netto in Øre, so gewählt, dass inkl. 25 % Moms runde Preise
 * herauskommen. Nur wenn noch der alte Standardpreis drinsteht,
 * selbst geänderte Preise bleiben.
 */
function wf_migrate_v32(PDO $db): void
{
    $v = (int)($db->query("SELECT value FROM meta WHERE key='schema_version'")->fetchColumn() ?: 0);
    if ($v >= 32) {
        return;
    }
    $db->beginTransaction();
    $byName = $db->prepare('UPDATE products SET price = ? WHERE name = ? AND price = ?');
    foreach ([
        ['Stick klein bis 5.000 Stiche (ca. 8 cm)', 3500, 5200],      // 65 kr inkl. Moms ≈ 8,70 €
        ['Stick mittel bis 10.000 Stiche (ca. 12 cm)', 5500, 6400],   // 80 kr inkl.
        ['Stick groß bis 20.000 Stiche (ca. 20 cm)', 9000, 9600],     // 120 kr inkl.
        ['Stick Name / Schriftzug (bis 15 Zeichen)', 4000, 4800],     // 60 kr inkl.
    ] as [$name, $old, $new]) {
        $byName->execute([$new, $name, $old]);
    }
    $db->prepare("UPDATE products SET price = 5200 WHERE sku = 'WF-LS-010' AND price = 5500")->execute();
    $db->exec("INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', '32')");
    $db->commit();
}

/** Version 31: Richtpreise für alle übrigen Katalogprodukte (siehe wf_catalog_prices), nur wo der Preis noch 0 ist. */
function wf_migrate_v31(PDO $db): void
{
    require_once __DIR__ . '/catalog.php';
    $db->beginTransaction();
    $up = $db->prepare('UPDATE products SET price = ? WHERE sku = ? AND price = 0');
    foreach (wf_catalog_prices() as $sku => $price) {
        $up->execute([$price, $sku]);
    }
    $db->exec("INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', '31')");
    $db->commit();
}

/**
 * Version 30: Preise für die Holzbretter aus dem Katalog (inkl. Gravur, Grundgröße, Buche/Akazie/Bambus).
 * Mittleres Marktniveau DK/DE (siehe pricing.php „brett“), netto so gewählt, dass inkl. 25 % Moms ein runder Preis
 * herauskommt. Nur wenn der Preis noch 0 ist; selbst eingetragene Preise bleiben.
 */
function wf_migrate_v30(PDO $db): void
{
    require_once __DIR__ . '/catalog.php';
    $db->beginTransaction();
    $up = $db->prepare('UPDATE products SET price = ? WHERE sku = ? AND price = 0');
    foreach (wf_catalog_prices() as $sku => $price) {
        $up->execute([$price, $sku]);
    }
    $db->exec("INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', '30')");
    $db->commit();
}

/**
 * Version 29: Spalte products.offer_text (Standardtext fürs Angebot, Fremdware-Klausel bei „Textilien vom Kunden
 * bereitgestellt“) und Preisliste Veredelung (mittleres Marktniveau, DKK ohne Moms) als Dienstleistungs-Produkte in der
 * Kategorie „Veredelung“, damit sie im Auftrag nur ausgewählt werden müssen. Einmalig: Produkte mit gleichem Namen
 * werden nicht doppelt angelegt, später geänderte Preise bleiben. Der Preis für „Textilien vom Kunden bereitgestellt“
 * wird nur gesetzt, wenn er noch 0 ist.
 */
function wf_migrate_v29(PDO $db): void
{
    require_once __DIR__ . '/sku.php';
    $list = [
        // Name, Einheit, Preis in Øre
        ['Punchen Stickdatei klein (bis 10.000 Stiche, z. B. Brustlogo)', 'stk', 35000],
        ['Punchen Stickdatei groß (bis 30.000 Stiche, z. B. Rücken)', 'stk', 75000],
        ['Stickdatei anpassen (bestehende Datei ändern)', 'stk', 15000],
        ['Grafikarbeit / Vektorisieren', 'timer', 45000],
        ['Siebdruck: Rahmen erstellen (je Farbe)', 'stk', 25000],
        ['Stick klein bis 5.000 Stiche (ca. 8 cm)', 'stk', 5200],
        ['Stick mittel bis 10.000 Stiche (ca. 12 cm)', 'stk', 6400],
        ['Stick groß bis 20.000 Stiche (ca. 20 cm)', 'stk', 9600],
        ['Stick Rücken bis 40.000 Stiche (ca. 30 cm)', 'stk', 16000],
        ['Stick Name / Schriftzug (bis 15 Zeichen)', 'stk', 4800],
        ['DTF-Druck klein bis 10 × 10 cm', 'stk', 2500],
        ['DTF-Druck A5 bis 15 × 21 cm', 'stk', 4000],
        ['DTF-Druck A4 bis 21 × 30 cm', 'stk', 6000],
        ['DTF-Druck A3 bis 30 × 42 cm', 'stk', 9000],
        ['Plot (Flex/Flock) klein bis 10 × 10 cm', 'stk', 3000],
        ['Plot (Flex/Flock) A5 bis 15 × 21 cm', 'stk', 4500],
        ['Plot (Flex/Flock) A4 bis 21 × 30 cm', 'stk', 7000],
        ['Plot (Flex/Flock) A3 bis 30 × 42 cm', 'stk', 11000],
        ['Siebdruck 1 Farbe je Stück (ab 25 Stück)', 'stk', 1800],
        ['Siebdruck jede weitere Farbe je Stück', 'stk', 800],
    ];
    $cols = array_column($db->query('PRAGMA table_info(products)')->fetchAll(PDO::FETCH_ASSOC), 'name');
    $db->beginTransaction();
    if ($cols && !in_array('offer_text', $cols, true)) {
        $db->exec("ALTER TABLE products ADD COLUMN offer_text TEXT NOT NULL DEFAULT ''");
    }
    $db->prepare("UPDATE products SET offer_text = ? WHERE name = 'Textilien vom Kunden bereitgestellt' AND offer_text = ''")->execute(['Wir behandeln deine angelieferten Textilien selbstverständlich mit größter Sorgfalt. Da uns die genaue Materialbeschaffenheit bei Fremdware jedoch nicht bekannt ist, erfolgt die Bestickung auf dein eigenes Risiko – ein Ersatz des Textilwerts bei produktionsbedingten Schäden ist ausgeschlossen.']);
    $cat = $db->query("SELECT id FROM product_categories WHERE name = 'Veredelung' AND parent_id IS NULL LIMIT 1")->fetchColumn();
    if (!$cat) {
        $db->exec("INSERT INTO product_categories (name, sort) VALUES ('Veredelung', 0)");
        $cat = (int)$db->lastInsertId();
    }
    $has = $db->prepare('SELECT COUNT(*) FROM products WHERE name = ?');
    $ins = $db->prepare("INSERT INTO products (name, unit, price, kind, active, sku, category_id, sort) VALUES (?, ?, ?, 'services', 1, ?, ?, ?)");
    foreach ($list as $n => [$name, $unit, $price]) {
        $has->execute([$name]);
        if ((int)$has->fetchColumn()) {
            continue;
        }
        $sku = '';
        try {
            $sku = wf_sku_for($db, (int)$cat, 'services');
        } catch (Throwable $e) {
        }
        $ins->execute([$name, $unit, $price, $sku, (int)$cat, $n + 1]);
    }
    $db->prepare("UPDATE products SET price = 1500, category_id = COALESCE(category_id, ?) WHERE name = 'Textilien vom Kunden bereitgestellt' AND price = 0")->execute([(int)$cat]);
    $db->exec("INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', '29')");
    $db->commit();
}

/**
 * Version 28: Produkt „Textilien vom Kunden bereitgestellt“ (Dienstleistung, Preis je Auftrag), damit es im Auftrag
 * nur ausgewählt werden muss. Einmalig; wird es später gelöscht oder umbenannt, kommt es nicht wieder.
 */
function wf_migrate_v28(PDO $db): void
{
    require_once __DIR__ . '/sku.php';
    $name = 'Textilien vom Kunden bereitgestellt';
    $db->beginTransaction();
    $has = $db->prepare('SELECT COUNT(*) FROM products WHERE name = ?');
    $has->execute([$name]);
    if (!(int)$has->fetchColumn()) {
        $sku = '';
        try {
            $sku = wf_sku_for($db, null, 'services');
        } catch (Throwable $e) {
        }
        $db->prepare("INSERT INTO products (name, unit, price, kind, active, sku) VALUES (?, 'stk', 0, 'services', 1, ?)")->execute([$name, $sku]);
    }
    $db->exec("INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', '28')");
    $db->commit();
}

/** Version 27: Notizen eines Auftrags wahlweise auf dem Angebot zeigen (notes_offer = 1). */
function wf_migrate_v27(PDO $db): void
{
    $cols = array_column($db->query('PRAGMA table_info(orders)')->fetchAll(PDO::FETCH_ASSOC), 'name');
    $db->beginTransaction();
    if ($cols && !in_array('notes_offer', $cols, true)) {
        $db->exec('ALTER TABLE orders ADD COLUMN notes_offer INTEGER NOT NULL DEFAULT 0');
    }
    $db->exec("INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', '27')");
    $db->commit();
}

/**
 * Version 26: Link zum Online-Angebot bleibt im Auftrag sichtbar (vorher nur einmal direkt nach dem Senden).
 * Die App ist nur mit Anmeldung erreichbar; der Kunde kommt weiterhin nur mit dem Link hinein (Abgleich über token_hash).
 */
function wf_migrate_v26(PDO $db): void
{
    $cols = array_column($db->query('PRAGMA table_info(order_confirmations)')->fetchAll(PDO::FETCH_ASSOC), 'name');
    $db->beginTransaction();
    if ($cols && !in_array('token', $cols, true)) {
        $db->exec('ALTER TABLE order_confirmations ADD COLUMN token TEXT');
    }
    $db->exec("INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', '26')");
    $db->commit();
}

/**
 * Version 25: Webshop verkauft fertige Ware. shop_custom = 1: Kunde kann Personalisierung (Druck/Stick, Logo, Text) wünschen,
 * erscheint zusätzlich in der Shop-Kategorie „Personalisiert“. shop_stock: vorrätige Stück (NULL = ohne Grenze).
 */
function wf_migrate_v25(PDO $db): void
{
    $cols = array_column($db->query('PRAGMA table_info(products)')->fetchAll(PDO::FETCH_ASSOC), 'name');
    $db->beginTransaction();
    if (!in_array('shop_custom', $cols, true)) {
        $db->exec('ALTER TABLE products ADD COLUMN shop_custom INTEGER NOT NULL DEFAULT 0');
    }
    if (!in_array('shop_stock', $cols, true)) {
        $db->exec('ALTER TABLE products ADD COLUMN shop_stock INTEGER');
    }
    $db->exec("INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', '25')");
    $db->commit();
}

/**
 * Version 24: Webshop. Produkte mit shop = 1 erscheinen im Shop der Webseite (shop.html liest sie direkt hier).
 * shop_texts: {"de":{"name":…,"desc":…},"da":{…},"en":{…}}; shop_badge: kurzer Hinweis (z. B. „Neu“); shop_min: Mindestmenge.
 */
function wf_migrate_v24(PDO $db): void
{
    $cols = array_column($db->query('PRAGMA table_info(products)')->fetchAll(PDO::FETCH_ASSOC), 'name');
    $db->beginTransaction();
    foreach (['shop' => 'INTEGER NOT NULL DEFAULT 0', 'shop_texts' => "TEXT NOT NULL DEFAULT '{}'", 'shop_badge' => "TEXT NOT NULL DEFAULT ''", 'shop_min' => 'INTEGER NOT NULL DEFAULT 1'] as $c => $def) {
        if (!in_array($c, $cols, true)) {
            $db->exec("ALTER TABLE products ADD COLUMN $c $def");
        }
    }
    $db->exec("INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', '24')");
    $db->commit();
}

/**
 * Version 23: Newsletter für Bestandskunden. nl_optout = Kunde widerspricht Werbe-Mails.
 * nl_notice_since: ab hier steht der Hinweis auf Werbe-Mails und das Widerspruchsrecht in Bestätigung und Rechnung –
 * nur Käufe ab diesem Tag zählen als Bestandskunde (§ 7 Abs. 3 UWG / markedsføringsloven § 10 stk. 2).
 */
function wf_migrate_v23(PDO $db): void
{
    $db->beginTransaction();
    $cols = array_column($db->query('PRAGMA table_info(customers)')->fetchAll(PDO::FETCH_ASSOC), 'name');
    if (!in_array('nl_optout', $cols, true)) {
        $db->exec('ALTER TABLE customers ADD COLUMN nl_optout INTEGER NOT NULL DEFAULT 0');
    }
    $db->exec("INSERT OR IGNORE INTO meta (key, value) VALUES ('nl_notice_since', datetime('now'))");
    $db->exec("INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', '23')");
    $db->commit();
}

/**
 * Version 22: Postfach. Mails aus dem eigenen Postfach (IMAP) und von hier gesendete Mails, je Kunde/Auftrag zugeordnet.
 * folder: 'in' (Posteingang) oder 'sent' (Gesendet). Anhänge liegen als Dateien unter uploads/ (stored_name).
 */
function wf_migrate_v22(PDO $db): void
{
    $db->beginTransaction();
    $db->exec("
    CREATE TABLE mail_msgs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      folder TEXT NOT NULL DEFAULT 'in',
      uid INTEGER,
      message_id TEXT NOT NULL DEFAULT '',
      in_reply_to TEXT NOT NULL DEFAULT '',
      refs TEXT NOT NULL DEFAULT '',
      thread TEXT NOT NULL DEFAULT '',
      from_addr TEXT NOT NULL DEFAULT '',
      from_name TEXT NOT NULL DEFAULT '',
      to_json TEXT NOT NULL DEFAULT '[]',
      cc_json TEXT NOT NULL DEFAULT '[]',
      subject TEXT NOT NULL DEFAULT '',
      sent_at TEXT NOT NULL DEFAULT (datetime('now')),
      snippet TEXT NOT NULL DEFAULT '',
      body_html TEXT NOT NULL DEFAULT '',
      body_text TEXT NOT NULL DEFAULT '',
      has_att INTEGER NOT NULL DEFAULT 0,
      seen INTEGER NOT NULL DEFAULT 0,
      seen_synced INTEGER NOT NULL DEFAULT 1,
      archived INTEGER NOT NULL DEFAULT 0,
      too_large INTEGER NOT NULL DEFAULT 0,
      customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
      order_id INTEGER REFERENCES orders(id) ON DELETE SET NULL,
      created_by TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX idx_mail_folder ON mail_msgs(folder, archived, sent_at);
    CREATE INDEX idx_mail_msgid ON mail_msgs(message_id);
    CREATE INDEX idx_mail_thread ON mail_msgs(thread);
    CREATE INDEX idx_mail_customer ON mail_msgs(customer_id);
    CREATE INDEX idx_mail_order ON mail_msgs(order_id);
    CREATE UNIQUE INDEX idx_mail_uid ON mail_msgs(folder, uid) WHERE uid IS NOT NULL;
    CREATE TABLE mail_atts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      msg_id INTEGER NOT NULL REFERENCES mail_msgs(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      mime TEXT NOT NULL,
      size INTEGER NOT NULL DEFAULT 0,
      cid TEXT NOT NULL DEFAULT '',
      inline INTEGER NOT NULL DEFAULT 0,
      stored_name TEXT NOT NULL
    );
    CREATE INDEX idx_mail_atts ON mail_atts(msg_id);
    INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', '22');
    ");
    $db->commit();
}

/**
 * Version 21: Artikelnummern nach SKU-Prinzip (WF-Kürzel-Nummer, siehe inc/sku.php) und Barcode (EAN/GTIN) je Produkt.
 * Vorhandene Artikelnummern, die nicht ins Schema passen, werden einmalig neu vergeben.
 */
function wf_migrate_v21(PDO $db): void
{
    require_once __DIR__ . '/sku.php';
    $db->beginTransaction();
    $db->exec("
    ALTER TABLE product_categories ADD COLUMN sku_code TEXT NOT NULL DEFAULT '';
    ALTER TABLE products ADD COLUMN barcode TEXT NOT NULL DEFAULT '';
    INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', '21');
    ");
    wf_sku_convert_all($db);
    $db->commit();
}

/**
 * Version 20: Versand. Gewicht und Maße je Produkt, eigene Kartons mit Innenmaßen,
 * je Auftrag ein von Hand gewählter Karton (sonst automatischer Vorschlag).
 * Maße in Millimetern, Gewichte in Gramm.
 */
function wf_migrate_v20(PDO $db): void
{
    $db->beginTransaction();
    $db->exec("
    ALTER TABLE products ADD COLUMN weight_g INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE products ADD COLUMN len_mm INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE products ADD COLUMN wid_mm INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE products ADD COLUMN hgt_mm INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE products ADD COLUMN foldable INTEGER NOT NULL DEFAULT 0;
    CREATE TABLE cartons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      len_mm INTEGER NOT NULL,
      wid_mm INTEGER NOT NULL,
      hgt_mm INTEGER NOT NULL,
      weight_g INTEGER NOT NULL DEFAULT 0,
      max_g INTEGER NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1,
      sort INTEGER NOT NULL DEFAULT 0
    );
    ALTER TABLE orders ADD COLUMN carton_id INTEGER;
    INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', '20');
    ");
    // Startwerte: übliche Versandkartons und eine Versandtasche für Textilien (Innenmaße) – in den Einstellungen änderbar
    $st = $db->prepare('INSERT INTO cartons (name, len_mm, wid_mm, hgt_mm, weight_g, max_g, sort) VALUES (?,?,?,?,?,?,?)');
    foreach ([
        ['Versandtasche', 350, 250, 40, 40, 2000],
        ['Karton S', 250, 175, 100, 150, 10000],
        ['Karton M', 350, 250, 150, 280, 20000],
        ['Karton L', 450, 350, 200, 450, 20000],
        ['Karton XL', 600, 400, 400, 800, 20000],
    ] as $i => $c) {
        $st->execute([$c[0], $c[1], $c[2], $c[3], $c[4], $c[5], $i]);
    }
    $db->commit();
}

/**
 * Version 19: Handy-App. Je Person ein Schlüssel; gekoppelt wird mit einem kurzen Code (15 Minuten gültig).
 */
function wf_migrate_v19(PDO $db): void
{
    $db->beginTransaction();
    $db->exec("
    CREATE TABLE app_tokens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      worker_id INTEGER,
      token_hash TEXT UNIQUE,
      pair_hash TEXT UNIQUE,
      pair_expires INTEGER,
      device TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      last_used_at TEXT,
      revoked_at TEXT
    );
    INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', '19');
    ");
    $db->commit();
}

/**
 * Version 18: Bezugsquelle je Produkt (Lieferant, Link, Hersteller-Artikelnummer) – nur intern, nie für Kunden.
 */
function wf_migrate_v18(PDO $db): void
{
    $db->beginTransaction();
    $db->exec("
    ALTER TABLE products ADD COLUMN supplier TEXT NOT NULL DEFAULT '';
    ALTER TABLE products ADD COLUMN supplier_url TEXT NOT NULL DEFAULT '';
    ALTER TABLE products ADD COLUMN supplier_sku TEXT NOT NULL DEFAULT '';
    INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', '18');
    ");
    $db->commit();
}

/**
 * Version 17: Artikelnummer und Eigenschaften je Produkt (Größen, Farben, Inhalt, Maße …).
 */
function wf_migrate_v17(PDO $db): void
{
    $db->beginTransaction();
    $db->exec("
    ALTER TABLE products ADD COLUMN sku TEXT NOT NULL DEFAULT '';
    ALTER TABLE products ADD COLUMN options TEXT NOT NULL DEFAULT '[]';
    INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', '17');
    ");
    $db->commit();
}

/**
 * Version 16: gemerkte Geräte. Nach einer Anmeldung über die Hauptseite bleibt die App auf dem Gerät angemeldet
 * (auch als installierte App), bis das Gerät in den Einstellungen abgemeldet wird.
 */
function wf_migrate_v16(PDO $db): void
{
    $db->beginTransaction();
    $db->exec("
    CREATE TABLE app_devices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      token_hash TEXT NOT NULL UNIQUE,
      admin_id TEXT NOT NULL,
      label TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      last_used_at TEXT
    );
    INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', '16');
    ");
    $db->commit();
}

/**
 * Version 15: Produkt-Kategorien mit Unterkategorien (zwei Ebenen) und Produktbilder.
 */
function wf_migrate_v15(PDO $db): void
{
    $db->beginTransaction();
    $db->exec("
    CREATE TABLE product_categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      parent_id INTEGER REFERENCES product_categories(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      sort INTEGER NOT NULL DEFAULT 0
    );
    ALTER TABLE products ADD COLUMN category_id INTEGER REFERENCES product_categories(id) ON DELETE SET NULL;
    CREATE TABLE product_images (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      original_name TEXT NOT NULL,
      stored_name TEXT NOT NULL UNIQUE,
      mime TEXT NOT NULL,
      size INTEGER NOT NULL,
      uploaded_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX idx_pimg ON product_images(product_id, id);
    INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', '15');
    ");
    $db->commit();
}

/**
 * Version 14: Verfolgungslink, Versand (Dienst, Sendungsnummer), Nachfrage-Mail, Abmeldung des Kunden.
 */
function wf_migrate_v14(PDO $db): void
{
    $db->beginTransaction();
    $db->exec("
    ALTER TABLE orders ADD COLUMN track_token TEXT;
    ALTER TABLE orders ADD COLUMN ship_mode TEXT NOT NULL DEFAULT '';
    ALTER TABLE orders ADD COLUMN carrier TEXT NOT NULL DEFAULT '';
    ALTER TABLE orders ADD COLUMN tracking_no TEXT NOT NULL DEFAULT '';
    ALTER TABLE orders ADD COLUMN shipped_at TEXT;
    ALTER TABLE orders ADD COLUMN followup_at TEXT;
    CREATE UNIQUE INDEX idx_orders_track ON orders(track_token);
    ALTER TABLE customers ADD COLUMN no_followup INTEGER NOT NULL DEFAULT 0;
    INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', '14');
    ");
    $db->commit();
}

/**
 * Version 13: Verfahren mit einmaliger Zeit je Position (z. B. Digitalisieren am PC) und neue Verfahren Digitalisieren, CNC-Fräsen.
 */
function wf_migrate_v13(PDO $db): void
{
    $db->beginTransaction();
    $db->exec("ALTER TABLE process_types ADD COLUMN per_order INTEGER NOT NULL DEFAULT 0");
    $sort = (int)$db->query('SELECT COALESCE(MAX(sort), 0) FROM process_types')->fetchColumn();
    $st = $db->prepare('INSERT OR IGNORE INTO process_types (key, name_de, name_da, color, capacity_min, sort, default_pp, per_order) VALUES (?,?,?,?,?,?,?,?)');
    $st->execute(['digitalisieren', 'Digitalisieren', 'Digitalisering', '#C084FC', 480, $sort + 1, 60, 1]);
    $st->execute(['cnc', 'CNC-Fräsen', 'CNC-fræsning', '#94A3B8', 480, $sort + 2, 15, 0]);
    $db->exec("INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', '13')");
    $db->commit();
}

/**
 * Version 12: Produkte mit Verfahren und Minuten je Stück, Standardminuten je Verfahren, Aufträge mit mehreren Positionen.
 */
function wf_migrate_v12(PDO $db): void
{
    $db->beginTransaction();
    $db->exec("
    ALTER TABLE products ADD COLUMN processes TEXT NOT NULL DEFAULT '[]';
    ALTER TABLE process_types ADD COLUMN default_pp INTEGER NOT NULL DEFAULT 10;
    ALTER TABLE orders ADD COLUMN items TEXT NOT NULL DEFAULT '[]';
    UPDATE process_types SET default_pp = 15 WHERE key = 'stick';
    UPDATE process_types SET default_pp = 5 WHERE key IN ('flex', 'sublimation');
    UPDATE process_types SET default_pp = 4 WHERE key = 'dtf';
    UPDATE process_types SET default_pp = 3 WHERE key = 'siebdruck';
    UPDATE process_types SET default_pp = 8 WHERE key = 'lasergravur';
    INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', '12');
    ");
    $db->commit();
}

/** Version 11: Archiv bei Dritten (E-Mail-Postfach): Warteschlange für Rechnungen, Belege und wöchentliche Sicherung. */
function wf_migrate_v11(PDO $db): void
{
    $db->beginTransaction();
    $db->exec("
    CREATE TABLE archive_queue (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,
      ref TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      attempts INTEGER NOT NULL DEFAULT 0,
      last_error TEXT NOT NULL DEFAULT '',
      sent_at TEXT,
      UNIQUE (type, ref)
    );
    INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', '11');
    ");
    $db->commit();
}

/**
 * Version 10: Momsangivelse.
 * - vat_returns: gemeldete Zeitraeume (mit den gemeldeten Zahlen); Rechnungen in gemeldeten Zeitraeumen koennen nicht mehr festgeschrieben werden
 * - expenses.vat_date: Momsdatum; liegt das Belegdatum in einem gemeldeten Zeitraum, zaehlt die Ausgabe im naechsten offenen Zeitraum
 */
function wf_migrate_v10(PDO $db): void
{
    $db->beginTransaction();
    $db->exec("
    CREATE TABLE vat_returns (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      period_from TEXT NOT NULL,
      period_to TEXT NOT NULL,
      data TEXT NOT NULL,
      momstilsvar INTEGER NOT NULL,
      reported_at TEXT NOT NULL DEFAULT (datetime('now')),
      reported_by TEXT NOT NULL DEFAULT '',
      UNIQUE (period_from, period_to)
    );
    CREATE TRIGGER vat_returns_lock_upd BEFORE UPDATE ON vat_returns BEGIN SELECT RAISE(ABORT, 'period_locked'); END;
    CREATE TRIGGER vat_returns_lock_del BEFORE DELETE ON vat_returns BEGIN SELECT RAISE(ABORT, 'period_locked'); END;
    ALTER TABLE expenses ADD COLUMN vat_date TEXT;
    UPDATE expenses SET vat_date = date WHERE status = 'final';
    DROP TRIGGER exp_lock_update;
    CREATE TRIGGER exp_lock_update BEFORE UPDATE ON expenses
    WHEN OLD.status = 'final' AND (
      NEW.status IS NOT OLD.status OR NEW.number IS NOT OLD.number OR NEW.date IS NOT OLD.date OR NEW.supplier IS NOT OLD.supplier
      OR NEW.supplier_country IS NOT OLD.supplier_country OR NEW.supplier_vat IS NOT OLD.supplier_vat OR NEW.doc_no IS NOT OLD.doc_no
      OR NEW.description IS NOT OLD.description OR NEW.category IS NOT OLD.category OR NEW.currency IS NOT OLD.currency
      OR NEW.rate IS NOT OLD.rate OR NEW.rate_date IS NOT OLD.rate_date OR NEW.gross IS NOT OLD.gross OR NEW.vat IS NOT OLD.vat
      OR NEW.vat_mode IS NOT OLD.vat_mode OR NEW.vat_share IS NOT OLD.vat_share OR NEW.gross_dkk IS NOT OLD.gross_dkk
      OR NEW.net_dkk IS NOT OLD.net_dkk OR NEW.vat_dkk IS NOT OLD.vat_dkk OR NEW.rc_vat_dkk IS NOT OLD.rc_vat_dkk
      OR NEW.deduct_dkk IS NOT OLD.deduct_dkk OR NEW.file_stored IS NOT OLD.file_stored OR NEW.no_receipt IS NOT OLD.no_receipt
      OR NEW.note IS NOT OLD.note OR NEW.reverses IS NOT OLD.reverses OR NEW.hash IS NOT OLD.hash
      OR NEW.approved_at IS NOT OLD.approved_at OR NEW.approved_by IS NOT OLD.approved_by OR NEW.created_at IS NOT OLD.created_at
      OR NEW.vat_date IS NOT OLD.vat_date)
    BEGIN SELECT RAISE(ABORT, 'expense_locked'); END;
    INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', '10');
    ");
    $db->commit();
}

/**
 * Version 9: Ausgaben mit Beleg (Bilag) und Kontoauszug.
 * - expenses: Entwurf frei, gebucht (status 'final') gesperrt; Korrektur nur per Storno-Gegenbuchung. Nur Zahlungsdaten bleiben aenderbar.
 * - bank_tx: importierte Kontobewegungen (Lunar-CSV), je Bewegung einmal, mit Zuordnung zu Rechnung/Ausgabe/Privat
 */
function wf_migrate_v9(PDO $db): void
{
    $db->beginTransaction();
    $db->exec("
    CREATE TABLE expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','final')),
      number INTEGER UNIQUE,
      date TEXT NOT NULL,
      supplier TEXT NOT NULL DEFAULT '',
      supplier_country TEXT NOT NULL DEFAULT 'DK',
      supplier_vat TEXT NOT NULL DEFAULT '',
      doc_no TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT 'misc',
      currency TEXT NOT NULL DEFAULT 'DKK',
      rate TEXT NOT NULL DEFAULT '1',
      rate_date TEXT,
      gross INTEGER NOT NULL DEFAULT 0,
      vat INTEGER NOT NULL DEFAULT 0,
      vat_mode TEXT NOT NULL DEFAULT 'dk' CHECK (vat_mode IN ('dk','none','eu_goods','rc_services')),
      vat_share INTEGER NOT NULL DEFAULT 100,
      gross_dkk INTEGER NOT NULL DEFAULT 0,
      net_dkk INTEGER NOT NULL DEFAULT 0,
      vat_dkk INTEGER NOT NULL DEFAULT 0,
      rc_vat_dkk INTEGER NOT NULL DEFAULT 0,
      deduct_dkk INTEGER NOT NULL DEFAULT 0,
      file_stored TEXT,
      file_mime TEXT,
      file_name TEXT,
      no_receipt TEXT NOT NULL DEFAULT '',
      note TEXT NOT NULL DEFAULT '',
      reverses INTEGER REFERENCES expenses(id),
      ai_model TEXT,
      hash TEXT,
      paid_date TEXT,
      pay_method TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      created_by TEXT NOT NULL DEFAULT '',
      approved_at TEXT,
      approved_by TEXT
    );
    CREATE INDEX idx_exp_date ON expenses(status, date);
    CREATE TRIGGER exp_lock_update BEFORE UPDATE ON expenses
    WHEN OLD.status = 'final' AND (
      NEW.status IS NOT OLD.status OR NEW.number IS NOT OLD.number OR NEW.date IS NOT OLD.date OR NEW.supplier IS NOT OLD.supplier
      OR NEW.supplier_country IS NOT OLD.supplier_country OR NEW.supplier_vat IS NOT OLD.supplier_vat OR NEW.doc_no IS NOT OLD.doc_no
      OR NEW.description IS NOT OLD.description OR NEW.category IS NOT OLD.category OR NEW.currency IS NOT OLD.currency
      OR NEW.rate IS NOT OLD.rate OR NEW.rate_date IS NOT OLD.rate_date OR NEW.gross IS NOT OLD.gross OR NEW.vat IS NOT OLD.vat
      OR NEW.vat_mode IS NOT OLD.vat_mode OR NEW.vat_share IS NOT OLD.vat_share OR NEW.gross_dkk IS NOT OLD.gross_dkk
      OR NEW.net_dkk IS NOT OLD.net_dkk OR NEW.vat_dkk IS NOT OLD.vat_dkk OR NEW.rc_vat_dkk IS NOT OLD.rc_vat_dkk
      OR NEW.deduct_dkk IS NOT OLD.deduct_dkk OR NEW.file_stored IS NOT OLD.file_stored OR NEW.no_receipt IS NOT OLD.no_receipt
      OR NEW.note IS NOT OLD.note OR NEW.reverses IS NOT OLD.reverses OR NEW.hash IS NOT OLD.hash
      OR NEW.approved_at IS NOT OLD.approved_at OR NEW.approved_by IS NOT OLD.approved_by OR NEW.created_at IS NOT OLD.created_at)
    BEGIN SELECT RAISE(ABORT, 'expense_locked'); END;
    CREATE TRIGGER exp_lock_delete BEFORE DELETE ON expenses WHEN OLD.status = 'final'
    BEGIN SELECT RAISE(ABORT, 'expense_locked'); END;

    CREATE TABLE bank_tx (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      uid TEXT NOT NULL UNIQUE,
      date TEXT NOT NULL,
      text TEXT NOT NULL DEFAULT '',
      amount INTEGER NOT NULL,
      imported_at TEXT NOT NULL DEFAULT (datetime('now')),
      match_type TEXT,
      match_id INTEGER,
      match_note TEXT NOT NULL DEFAULT '',
      matched_at TEXT,
      matched_by TEXT
    );
    CREATE INDEX idx_bank_date ON bank_tx(date);
    INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', '9');
    ");
    $db->commit();
}

/**
 * Version 8: Auftrag <-> Rechnung.
 * - invoices.purpose: '' normal, 'deposit' Anzahlungsrechnung, 'final' Schlussrechnung (zieht Anzahlungen ab); in die Sperre aufgenommen
 * - products: Produkt-/Preisliste fuer Rechnungszeilen
 * - order_confirmations: Auftragsbestaetigung per geheimem Link mit Unterschrift; der bestaetigte Inhalt wird eingefroren
 */
function wf_migrate_v8(PDO $db): void
{
    $db->beginTransaction();
    $db->exec("
    ALTER TABLE invoices ADD COLUMN purpose TEXT NOT NULL DEFAULT '';
    CREATE INDEX idx_inv_order ON invoices(order_id);
    DROP TRIGGER inv_lock_update;
    CREATE TRIGGER inv_lock_update BEFORE UPDATE ON invoices
    WHEN OLD.status = 'final' AND (
      NEW.status IS NOT OLD.status OR NEW.type IS NOT OLD.type OR NEW.number IS NOT OLD.number OR NEW.customer_id IS NOT OLD.customer_id
      OR NEW.order_id IS NOT OLD.order_id OR NEW.credit_of IS NOT OLD.credit_of OR NEW.issue_date IS NOT OLD.issue_date
      OR NEW.delivery_date IS NOT OLD.delivery_date OR NEW.due_date IS NOT OLD.due_date OR NEW.currency IS NOT OLD.currency
      OR NEW.rate IS NOT OLD.rate OR NEW.rate_date IS NOT OLD.rate_date OR NEW.rate_source IS NOT OLD.rate_source
      OR NEW.vat_scheme IS NOT OLD.vat_scheme OR NEW.scheme_manual IS NOT OLD.scheme_manual OR NEW.prices_incl IS NOT OLD.prices_incl
      OR NEW.lang IS NOT OLD.lang OR NEW.customer_snap IS NOT OLD.customer_snap OR NEW.seller_snap IS NOT OLD.seller_snap
      OR NEW.note IS NOT OLD.note OR NEW.net IS NOT OLD.net OR NEW.vat IS NOT OLD.vat OR NEW.total IS NOT OLD.total
      OR NEW.net_dkk IS NOT OLD.net_dkk OR NEW.vat_dkk IS NOT OLD.vat_dkk OR NEW.total_dkk IS NOT OLD.total_dkk
      OR NEW.hash IS NOT OLD.hash OR NEW.created_at IS NOT OLD.created_at OR NEW.created_by IS NOT OLD.created_by
      OR NEW.approved_at IS NOT OLD.approved_at OR NEW.approved_by IS NOT OLD.approved_by OR NEW.purpose IS NOT OLD.purpose)
    BEGIN SELECT RAISE(ABORT, 'invoice_locked'); END;

    CREATE TABLE products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      unit TEXT NOT NULL DEFAULT 'stk',
      price INTEGER NOT NULL DEFAULT 0,
      kind TEXT NOT NULL DEFAULT 'goods',
      active INTEGER NOT NULL DEFAULT 1,
      sort INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE order_confirmations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL UNIQUE,
      lang TEXT NOT NULL DEFAULT 'da',
      snapshot TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      created_by TEXT NOT NULL DEFAULT '',
      expires_at TEXT NOT NULL,
      revoked_at TEXT,
      viewed_at TEXT,
      signed_at TEXT,
      signer_name TEXT,
      signature TEXT,
      sign_ip TEXT,
      sign_ua TEXT
    );
    CREATE INDEX idx_conf_order ON order_confirmations(order_id);
    -- Unterschriebene Bestaetigung bleibt unveraendert (Beweis)
    CREATE TRIGGER conf_lock BEFORE UPDATE ON order_confirmations WHEN OLD.signed_at IS NOT NULL
    BEGIN SELECT RAISE(ABORT, 'confirmation_locked'); END;
    INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', '8');
    ");
    $db->commit();
}

/**
 * Version 7: Rechnungen und Gutschriften (Kreditnotas), rechtssicher:
 * - customers: Land, USt-/CVR-Nummer, Firma/Privat, Belegsprache, VIES-Pruefung
 * - invoices + invoice_lines: Entwurf frei aenderbar; festgeschrieben (status 'final') ist alles gesperrt (Trigger)
 * - invoice_payments: nur anhaengen, Korrektur per Gegenbuchung
 * - journal: Protokoll mit Hash-Kette, weder aenderbar noch loeschbar (Trigger)
 */
function wf_migrate_v7(PDO $db): void
{
    $db->beginTransaction();
    $db->exec("
    ALTER TABLE customers ADD COLUMN country TEXT NOT NULL DEFAULT 'DK';
    ALTER TABLE customers ADD COLUMN vat_id TEXT NOT NULL DEFAULT '';
    ALTER TABLE customers ADD COLUMN is_business INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE customers ADD COLUMN doc_lang TEXT NOT NULL DEFAULT '';
    ALTER TABLE customers ADD COLUMN vat_checked_at TEXT;
    ALTER TABLE customers ADD COLUMN vat_checked_name TEXT NOT NULL DEFAULT '';
    ALTER TABLE customers ADD COLUMN vat_valid INTEGER;

    CREATE TABLE invoices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL DEFAULT 'invoice' CHECK (type IN ('invoice','credit')),
      status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','final')),
      number INTEGER UNIQUE,
      customer_id INTEGER NOT NULL REFERENCES customers(id),
      order_id INTEGER,
      credit_of INTEGER REFERENCES invoices(id),
      issue_date TEXT NOT NULL,
      delivery_date TEXT,
      due_date TEXT NOT NULL,
      currency TEXT NOT NULL DEFAULT 'DKK',
      rate TEXT NOT NULL DEFAULT '1',
      rate_date TEXT,
      rate_source TEXT NOT NULL DEFAULT '',
      vat_scheme TEXT NOT NULL DEFAULT 'dk',
      scheme_manual INTEGER NOT NULL DEFAULT 0,
      prices_incl INTEGER NOT NULL DEFAULT 0,
      lang TEXT NOT NULL DEFAULT 'da',
      customer_snap TEXT NOT NULL DEFAULT '{}',
      seller_snap TEXT NOT NULL DEFAULT '{}',
      note TEXT NOT NULL DEFAULT '',
      net INTEGER NOT NULL DEFAULT 0,
      vat INTEGER NOT NULL DEFAULT 0,
      total INTEGER NOT NULL DEFAULT 0,
      net_dkk INTEGER NOT NULL DEFAULT 0,
      vat_dkk INTEGER NOT NULL DEFAULT 0,
      total_dkk INTEGER NOT NULL DEFAULT 0,
      hash TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      created_by TEXT NOT NULL DEFAULT '',
      approved_at TEXT,
      approved_by TEXT,
      sent_at TEXT
    );
    CREATE INDEX idx_inv_customer ON invoices(customer_id);
    CREATE INDEX idx_inv_status ON invoices(status, issue_date);
    CREATE TABLE invoice_lines (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_id INTEGER NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
      pos INTEGER NOT NULL,
      description TEXT NOT NULL,
      qty REAL NOT NULL DEFAULT 1,
      unit TEXT NOT NULL DEFAULT 'stk',
      unit_price INTEGER NOT NULL DEFAULT 0,
      discount REAL NOT NULL DEFAULT 0,
      kind TEXT NOT NULL DEFAULT 'goods' CHECK (kind IN ('goods','services')),
      amount INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX idx_lines_inv ON invoice_lines(invoice_id, pos);
    CREATE TABLE invoice_payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_id INTEGER NOT NULL REFERENCES invoices(id),
      date TEXT NOT NULL,
      amount INTEGER NOT NULL,
      method TEXT NOT NULL DEFAULT '',
      note TEXT NOT NULL DEFAULT '',
      reverses INTEGER REFERENCES invoice_payments(id),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      created_by TEXT NOT NULL DEFAULT ''
    );
    CREATE INDEX idx_pay_inv ON invoice_payments(invoice_id);
    CREATE TABLE journal (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      at TEXT NOT NULL DEFAULT (datetime('now')),
      user_name TEXT NOT NULL,
      kind TEXT NOT NULL,
      ref_id INTEGER,
      data TEXT NOT NULL,
      prev_hash TEXT NOT NULL,
      hash TEXT NOT NULL
    );

    -- Festgeschriebene Rechnungen: nur 'sent_at' darf sich noch aendern, loeschen unmoeglich.
    CREATE TRIGGER inv_lock_update BEFORE UPDATE ON invoices
    WHEN OLD.status = 'final' AND (
      NEW.status IS NOT OLD.status OR NEW.type IS NOT OLD.type OR NEW.number IS NOT OLD.number OR NEW.customer_id IS NOT OLD.customer_id
      OR NEW.order_id IS NOT OLD.order_id OR NEW.credit_of IS NOT OLD.credit_of OR NEW.issue_date IS NOT OLD.issue_date
      OR NEW.delivery_date IS NOT OLD.delivery_date OR NEW.due_date IS NOT OLD.due_date OR NEW.currency IS NOT OLD.currency
      OR NEW.rate IS NOT OLD.rate OR NEW.rate_date IS NOT OLD.rate_date OR NEW.rate_source IS NOT OLD.rate_source
      OR NEW.vat_scheme IS NOT OLD.vat_scheme OR NEW.scheme_manual IS NOT OLD.scheme_manual OR NEW.prices_incl IS NOT OLD.prices_incl
      OR NEW.lang IS NOT OLD.lang OR NEW.customer_snap IS NOT OLD.customer_snap OR NEW.seller_snap IS NOT OLD.seller_snap
      OR NEW.note IS NOT OLD.note OR NEW.net IS NOT OLD.net OR NEW.vat IS NOT OLD.vat OR NEW.total IS NOT OLD.total
      OR NEW.net_dkk IS NOT OLD.net_dkk OR NEW.vat_dkk IS NOT OLD.vat_dkk OR NEW.total_dkk IS NOT OLD.total_dkk
      OR NEW.hash IS NOT OLD.hash OR NEW.created_at IS NOT OLD.created_at OR NEW.created_by IS NOT OLD.created_by
      OR NEW.approved_at IS NOT OLD.approved_at OR NEW.approved_by IS NOT OLD.approved_by)
    BEGIN SELECT RAISE(ABORT, 'invoice_locked'); END;
    CREATE TRIGGER inv_lock_delete BEFORE DELETE ON invoices WHEN OLD.status = 'final'
    BEGIN SELECT RAISE(ABORT, 'invoice_locked'); END;
    CREATE TRIGGER line_lock_ins BEFORE INSERT ON invoice_lines
    WHEN (SELECT status FROM invoices WHERE id = NEW.invoice_id) = 'final'
    BEGIN SELECT RAISE(ABORT, 'invoice_locked'); END;
    CREATE TRIGGER line_lock_upd BEFORE UPDATE ON invoice_lines
    WHEN (SELECT status FROM invoices WHERE id = OLD.invoice_id) = 'final'
    BEGIN SELECT RAISE(ABORT, 'invoice_locked'); END;
    CREATE TRIGGER line_lock_del BEFORE DELETE ON invoice_lines
    WHEN (SELECT status FROM invoices WHERE id = OLD.invoice_id) = 'final'
    BEGIN SELECT RAISE(ABORT, 'invoice_locked'); END;
    CREATE TRIGGER pay_lock_upd BEFORE UPDATE ON invoice_payments BEGIN SELECT RAISE(ABORT, 'payment_locked'); END;
    CREATE TRIGGER pay_lock_del BEFORE DELETE ON invoice_payments BEGIN SELECT RAISE(ABORT, 'payment_locked'); END;
    CREATE TRIGGER pay_only_final BEFORE INSERT ON invoice_payments
    WHEN (SELECT status FROM invoices WHERE id = NEW.invoice_id) IS NOT 'final'
    BEGIN SELECT RAISE(ABORT, 'invoice_not_final'); END;
    CREATE TRIGGER journal_lock_upd BEFORE UPDATE ON journal BEGIN SELECT RAISE(ABORT, 'journal_locked'); END;
    CREATE TRIGGER journal_lock_del BEFORE DELETE ON journal BEGIN SELECT RAISE(ABORT, 'journal_locked'); END;

    INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', '7');
    ");
    $db->commit();
}

/**
 * Version 6: Dauer je Stueck (order_processes.per_piece; die Gesamtminuten = je Stueck x Menge) und Uebergabe-Bloecke
 * (order_days.kind = 'handover': eine Stunde am Abgabetag, an der die Person nicht arbeiten kann).
 */
function wf_migrate_v6(PDO $db): void
{
    $db->beginTransaction();
    $db->exec("
    ALTER TABLE order_processes ADD COLUMN per_piece INTEGER;
    ALTER TABLE order_days ADD COLUMN kind TEXT NOT NULL DEFAULT 'work';
    INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', '6');
    ");
    $db->commit();
}

/** Version 4: Startzeit je Verfahren (ab v5 nicht mehr genutzt) + Arbeitsbeginn. */
function wf_migrate_v4(PDO $db): void
{
    $db->beginTransaction();
    $db->exec("
    ALTER TABLE order_processes ADD COLUMN start_time TEXT;
    INSERT OR IGNORE INTO meta (key, value) VALUES ('day_start', '08:00');
    INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', '4');
    ");
    $db->commit();
}

/**
 * Version 5: Planung nach Person statt nach Maschine.
 * - workers: Ich + 3 Mitarbeiter (aktiv, sobald ein Name eingetragen ist), je mit Farbe und Tagesstunden
 * - orders: worker_id, start_time, total_min (Summe der Verfahrens-Dauer), finish_date
 * - order_days: die tatsaechlich eingeplanten Bloecke (Tag, Start, Minuten); Quelle fuer alle Kapazitaeten
 * Bestehende Auftraege werden dem Inhaber zugeordnet und mit einem Block am bisherigen Produktions-/Abgabetag uebernommen.
 */
function wf_migrate_v5(PDO $db): void
{
    $db->beginTransaction();
    $db->exec("
    CREATE TABLE workers (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL DEFAULT '',
      color TEXT NOT NULL,
      day_min INTEGER NOT NULL DEFAULT 480
    );
    INSERT INTO workers (id, name, color, day_min) VALUES
      (1, 'Ich', '#A855F7', 480), (2, '', '#38BDF8', 480), (3, '', '#34D399', 480), (4, '', '#F59E0B', 480);
    ALTER TABLE orders ADD COLUMN worker_id INTEGER NOT NULL DEFAULT 1;
    ALTER TABLE orders ADD COLUMN start_time TEXT;
    ALTER TABLE orders ADD COLUMN total_min INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE orders ADD COLUMN finish_date TEXT;
    CREATE TABLE order_days (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      date TEXT NOT NULL,
      start_time TEXT NOT NULL,
      minutes INTEGER NOT NULL
    );
    CREATE INDEX idx_order_days_date ON order_days(date);
    CREATE INDEX idx_order_days_order ON order_days(order_id);
    ");
    // Bestehende Aufträge übernehmen
    $dayStart = (int)substr((string)($db->query("SELECT value FROM meta WHERE key='day_start'")->fetchColumn() ?: '08:00'), 0, 2) * 60;
    $next = [];
    $ins = $db->prepare('INSERT INTO order_days (order_id, date, start_time, minutes) VALUES (?,?,?,?)');
    foreach ($db->query("SELECT id, COALESCE(plan_date, due_date) AS d FROM orders ORDER BY id")->fetchAll() as $o) {
        $total = (int)$db->query('SELECT COALESCE(SUM(minutes),0) FROM order_processes WHERE order_id = ' . (int)$o['id'])->fetchColumn();
        $first = $db->query('SELECT MIN(start_time) FROM order_processes WHERE order_id = ' . (int)$o['id'])->fetchColumn();
        $upd = $db->prepare('UPDATE orders SET total_min = ?, plan_date = ?, finish_date = ?, start_time = ? WHERE id = ?');
        if (!$o['d'] || $total <= 0) {
            $upd->execute([$total, null, null, null, $o['id']]);
            continue;
        }
        $a = $first ? (int)substr($first, 0, 2) * 60 + (int)substr($first, 3, 2) : ($next[$o['d']] ?? $dayStart);
        $next[$o['d']] = $a + $total;
        $hhmm = sprintf('%02d:%02d', intdiv($a, 60), $a % 60);
        $ins->execute([$o['id'], $o['d'], $hhmm, $total]);
        $upd->execute([$total, $o['d'], $o['d'], $hhmm, $o['id']]);
    }
    $db->exec("INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', '5')");
    $db->commit();
}

/** Version 3: Sperrtage mit Uhrzeit (Teilsperre). NULL = ganzer Tag. */
function wf_migrate_v3(PDO $db): void
{
    $db->beginTransaction();
    $db->exec("
    ALTER TABLE blocked_days ADD COLUMN time_from TEXT;
    ALTER TABLE blocked_days ADD COLUMN time_to TEXT;
    INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', '3');
    ");
    $db->commit();
}

/** Version 2: Sperrtage und Wochenend-Kapazitaet. */
function wf_migrate_v2(PDO $db): void
{
    $db->beginTransaction();
    $db->exec("
    CREATE TABLE IF NOT EXISTS blocked_days (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date_from TEXT NOT NULL,
      date_to TEXT NOT NULL,
      reason TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_blocked ON blocked_days(date_from, date_to);
    INSERT OR IGNORE INTO meta (key, value) VALUES ('weekend_min', '300');
    INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', '2');
    ");
    $db->commit();
}

function wf_migrate_v1(PDO $db): void
{
    $db->beginTransaction();
    $db->exec("
    CREATE TABLE users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      wf_admin_id TEXT UNIQUE,
      active INTEGER NOT NULL DEFAULT 1
    );
    CREATE TABLE customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      company TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT '',
      currency TEXT NOT NULL DEFAULT 'DKK',
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      anonymized_at TEXT
    );
    CREATE INDEX idx_customers_name ON customers(name);
    CREATE TABLE process_types (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      key TEXT NOT NULL UNIQUE,
      name_de TEXT NOT NULL,
      name_da TEXT NOT NULL,
      color TEXT NOT NULL DEFAULT '#A855F7',
      capacity_min INTEGER NOT NULL DEFAULT 480,
      sort INTEGER NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1
    );
    CREATE TABLE orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nr TEXT NOT NULL UNIQUE,
      customer_id INTEGER NOT NULL REFERENCES customers(id),
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      article TEXT NOT NULL DEFAULT '',
      qty INTEGER NOT NULL DEFAULT 1,
      price REAL NOT NULL DEFAULT 0,
      deposit REAL NOT NULL DEFAULT 0,
      currency TEXT NOT NULL DEFAULT 'DKK',
      pay_status TEXT NOT NULL DEFAULT 'open',
      status TEXT NOT NULL DEFAULT 'inquiry',
      due_date TEXT,
      plan_date TEXT,
      notes TEXT NOT NULL DEFAULT '',
      created_by INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      deleted_at TEXT
    );
    CREATE INDEX idx_orders_due ON orders(due_date);
    CREATE INDEX idx_orders_status ON orders(status);
    CREATE INDEX idx_orders_customer ON orders(customer_id);
    CREATE TABLE order_processes (
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      process_id INTEGER NOT NULL REFERENCES process_types(id),
      minutes INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (order_id, process_id)
    );
    CREATE TABLE order_files (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      original_name TEXT NOT NULL,
      stored_name TEXT NOT NULL UNIQUE,
      mime TEXT NOT NULL,
      size INTEGER NOT NULL,
      uploaded_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE status_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      user_name TEXT NOT NULL,
      what TEXT NOT NULL,
      at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE display_tokens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      label TEXT NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      revoked_at TEXT,
      last_used_at TEXT
    );
    CREATE TABLE rate_limit (
      ip TEXT NOT NULL,
      at INTEGER NOT NULL
    );
    CREATE INDEX idx_rate ON rate_limit(ip, at);
    ");

    $proc = [
        ['stick',   'Sticken',          'Broderi',          '#A855F7', 480],
        ['flex',    'Flex & Flock',     'Flex & Flock',     '#E879F9', 480],
        ['dtf',     'DTF-Druck',        'DTF-tryk',         '#38BDF8', 480],
        ['siebdruck', 'Siebdruck',      'Serigrafi',        '#F59E0B', 480],
        ['sublimation', 'Sublimation',  'Sublimering',      '#34D399', 480],
        ['lasergravur', 'Lasergravur',  'Lasergravering',   '#F87171', 480],
        ['laserschnitt', 'Laserschnitt', 'Laserskæring',     '#FB923C', 480],
    ];
    $st = $db->prepare('INSERT INTO process_types (key,name_de,name_da,color,capacity_min,sort) VALUES (?,?,?,?,?,?)');
    foreach ($proc as $i => $p) {
        $st->execute([$p[0], $p[1], $p[2], $p[3], $p[4], $i]);
    }
    $st = $db->prepare('INSERT INTO users (name) VALUES (?)');
    for ($i = 1; $i <= 5; $i++) {
        $st->execute(['Benutzer ' . $i]);
    }
    $db->exec("INSERT INTO meta (key,value) VALUES ('change_counter','1'),('schema_version','1')");
    $db->commit();
}
