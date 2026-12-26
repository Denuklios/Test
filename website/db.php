<?php
/**
 * Wunsch-Fabrik.dk – Gemeinsame Datenbank-Konfiguration
 */

// Zugangsdaten liegen in db_config.php (Vorlage: db_config.example.php).
require_once __DIR__ . '/db_config.php';

function wf_db_connect() {
    $mysqli = @new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);
    if ($mysqli->connect_errno) {
        return null;
    }
    $mysqli->set_charset('utf8mb4');
    return $mysqli;
}

function wf_ensure_tables($mysqli) {
    // Besucher-Tracking (bereits durch track.php genutzt)
    $mysqli->query("
        CREATE TABLE IF NOT EXISTS visits (
            id INT AUTO_INCREMENT PRIMARY KEY,
            session_id VARCHAR(64) NOT NULL,
            last_seen DATETIME NOT NULL,
            first_seen DATETIME NOT NULL,
            country VARCHAR(100) DEFAULT NULL,
            country_code VARCHAR(8) DEFAULT NULL,
            region VARCHAR(100) DEFAULT NULL,
            city VARCHAR(100) DEFAULT NULL,
            INDEX idx_session (session_id),
            INDEX idx_last_seen (last_seen)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ");
    // Falls Tabelle bereits ohne Geo-Spalten existierte: nachrüsten
    $geoCols = ['country', 'country_code', 'region', 'city'];
    foreach ($geoCols as $col) {
        $colCheck = $mysqli->query("SHOW COLUMNS FROM visits LIKE '$col'");
        if ($colCheck && $colCheck->num_rows === 0) {
            $mysqli->query("ALTER TABLE visits ADD COLUMN $col VARCHAR(100) DEFAULT NULL");
        }
    }

    // Kontaktanfragen
    $mysqli->query("
        CREATE TABLE IF NOT EXISTS inquiries (
            id INT AUTO_INCREMENT PRIMARY KEY,
            created_at DATETIME NOT NULL,
            name VARCHAR(255) NOT NULL,
            email VARCHAR(255) NOT NULL,
            phone VARCHAR(64),
            product VARCHAR(255),
            qty VARCHAR(64),
            wish_date VARCHAR(64),
            message TEXT,
            file_name VARCHAR(255),
            lang VARCHAR(8) NOT NULL DEFAULT 'de',
            status VARCHAR(32) NOT NULL DEFAULT 'new',
            INDEX idx_created (created_at),
            INDEX idx_status (status)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ");
    // Falls Tabelle bereits ohne lang existierte: Spalte nachrüsten
    $colCheck = $mysqli->query("SHOW COLUMNS FROM inquiries LIKE 'lang'");
    if ($colCheck && $colCheck->num_rows === 0) {
        $mysqli->query("ALTER TABLE inquiries ADD COLUMN lang VARCHAR(8) NOT NULL DEFAULT 'de' AFTER file_name");
    }
    // Vorschau-Tool: Auswahl (JSON), Vorschaubild und Logo (Dateien in anfrage-vorschau/)
    foreach (['konfig' => 'TEXT NULL', 'preview_file' => 'VARCHAR(64) NULL', 'logo_file' => 'VARCHAR(64) NULL', 'logo_name' => 'VARCHAR(255) NULL', 'upload_file' => 'VARCHAR(64) NULL',
             // Webshop-Bestellungen: Positionen (JSON) und Rechnungs-/Lieferangaben
             'shop_items' => 'TEXT NULL', 'company' => 'VARCHAR(200) NULL', 'vat_id' => 'VARCHAR(40) NULL', 'address' => 'TEXT NULL', 'country' => 'CHAR(2) NULL', 'delivery' => 'VARCHAR(16) NULL',
             // Gutscheincode aus dem Shop (wird in der Auftrags-App geprüft und eingelöst)
             'voucher_code' => 'VARCHAR(20) NULL'] as $col => $def) {
        $c = $mysqli->query("SHOW COLUMNS FROM inquiries LIKE '$col'");
        if ($c && $c->num_rows === 0) {
            $mysqli->query("ALTER TABLE inquiries ADD COLUMN $col $def");
        }
    }

    // Admin-Benutzer
    $mysqli->query("
        CREATE TABLE IF NOT EXISTS admin_users (
            id INT AUTO_INCREMENT PRIMARY KEY,
            username VARCHAR(64) NOT NULL UNIQUE,
            password_hash VARCHAR(255) NOT NULL,
            created_at DATETIME NOT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ");

    // Shop-Produkte
    $mysqli->query("
        CREATE TABLE IF NOT EXISTS products (
            id INT AUTO_INCREMENT PRIMARY KEY,
            created_at DATETIME NOT NULL,
            updated_at DATETIME NOT NULL,
            name VARCHAR(255) NOT NULL,
            category VARCHAR(64) NOT NULL,
            description TEXT,
            price DECIMAL(10,2) NOT NULL DEFAULT 0,
            price_unit VARCHAR(64) DEFAULT 'DKK/Stück',
            price_from TINYINT(1) NOT NULL DEFAULT 1,
            image VARCHAR(255),
            badge VARCHAR(64),
            info TEXT,
            active TINYINT(1) NOT NULL DEFAULT 1,
            sort_order INT NOT NULL DEFAULT 0,
            INDEX idx_category (category),
            INDEX idx_active (active)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ");

    // Kundenbewertungen
    $mysqli->query("
        CREATE TABLE IF NOT EXISTS reviews (
            id INT AUTO_INCREMENT PRIMARY KEY,
            created_at DATETIME NOT NULL,
            name VARCHAR(255) NOT NULL,
            company VARCHAR(255) DEFAULT NULL,
            initials_only TINYINT(1) NOT NULL DEFAULT 0,
            text TEXT NOT NULL,
            status VARCHAR(32) NOT NULL DEFAULT 'pending',
            INDEX idx_status (status)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ");
    // Falls Tabelle bereits ohne company existierte: Spalte nachrüsten
    $colCheck = $mysqli->query("SHOW COLUMNS FROM reviews LIKE 'company'");
    if ($colCheck && $colCheck->num_rows === 0) {
        $mysqli->query("ALTER TABLE reviews ADD COLUMN company VARCHAR(255) DEFAULT NULL AFTER name");
    }

    // Werkstatt-Fotos ("Frisch aus der Werkstatt")
    $mysqli->query("
        CREATE TABLE IF NOT EXISTS workshop_photos (
            id INT AUTO_INCREMENT PRIMARY KEY,
            created_at DATETIME NOT NULL,
            image VARCHAR(255) NOT NULL,
            caption VARCHAR(255),
            sort_order INT NOT NULL DEFAULT 0,
            active TINYINT(1) NOT NULL DEFAULT 1,
            INDEX idx_active (active)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ");
    // Video-Support für Werkstatt-Fotos nachrüsten
    $colCheck = $mysqli->query("SHOW COLUMNS FROM workshop_photos LIKE 'media_type'");
    if ($colCheck && $colCheck->num_rows === 0) {
        $mysqli->query("ALTER TABLE workshop_photos ADD COLUMN media_type VARCHAR(10) NOT NULL DEFAULT 'image' AFTER image");
    }
    $colCheck = $mysqli->query("SHOW COLUMNS FROM workshop_photos LIKE 'video_thumb'");
    if ($colCheck && $colCheck->num_rows === 0) {
        $mysqli->query("ALTER TABLE workshop_photos ADD COLUMN video_thumb VARCHAR(255) DEFAULT NULL AFTER media_type");
    }

    // Referenz-Logos (Firmenkunden-Laufleiste)
    $mysqli->query("
        CREATE TABLE IF NOT EXISTS ref_logos (
            id INT AUTO_INCREMENT PRIMARY KEY,
            created_at DATETIME NOT NULL,
            name VARCHAR(255) NOT NULL,
            website VARCHAR(255) DEFAULT NULL,
            image_small VARCHAR(255) NOT NULL,
            image_full VARCHAR(255) NOT NULL,
            sort_order INT NOT NULL DEFAULT 0,
            active TINYINT(1) NOT NULL DEFAULT 1,
            INDEX idx_active (active)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ");
    // website-Spalte nachrüsten falls Tabelle schon existierte
    $colCheck = $mysqli->query("SHOW COLUMNS FROM ref_logos LIKE 'website'");
    if ($colCheck && $colCheck->num_rows === 0) {
        $mysqli->query("ALTER TABLE ref_logos ADD COLUMN website VARCHAR(255) DEFAULT NULL AFTER name");
    }
    // Bestehende Logos eintragen falls DB noch leer
    $rlCheck = $mysqli->query("SELECT COUNT(*) AS c FROM ref_logos");
    if ((int)($rlCheck->fetch_assoc()['c'] ?? 0) === 0) {
        $now = date('Y-m-d H:i:s');
        $existingLogos = [
            ['Dallmayr Catering',        'logo_dallmayr_catering.png',        'logo_dallmayr_catering_full.png'],
            ['Stück vom Glück',          'logo_stueck_vom_glueck.png',        'logo_stueck_vom_glueck_full.png'],
            ['SiMontagen',               'logo_simontagen.png',               'logo_simontagen_full.png'],
            ['ESMT Berlin GmbH',         'logo_esmt_berlin_gmbh.png',        'logo_esmt_berlin_gmbh_full.png'],
            ['Chromhelden UG',           'logo_chromhelden_ug.png',          'logo_chromhelden_ug_full.png'],
            ['Motor Kommunikation GmbH', 'logo_motor_kommunikation_gmbh.png','logo_motor_kommunikation_gmbh_full.png'],
            ['Motoo eG',                 'logo_motoo_eg.png',                'logo_motoo_eg_full.png'],
            ['Defence Lab',              'logo_defence_lab.png',             'logo_defence_lab_full.png'],
            ['DETA MED',                 'logo_deta_med.png',                'logo_deta_med_full.png'],
            ['Gerdt Architektur',        'logo_gerdt_architektur.png',       'logo_gerdt_architektur_full.png'],
            ['DB Bahnbau',               'logo_db_bahnbau.png',              'logo_db_bahnbau_full.png'],
            ['MP Print + Webdesign',     'logo_mp_print_plus_webdesign.png', 'logo_mp_print_plus_webdesign_full.png'],
            ['MR GmbH',                  'logo_mr_gmbh.png',                 'logo_mr_gmbh_full.png'],
            ["Delo's Smash Burger",      'logo_delos_smash_burger.png',      'logo_delos_smash_burger_full.png'],
            ['Kral Elektrotechnik GmbH', 'logo_kral_elektrotechnik_gmbh.png','logo_kral_elektrotechnik_gmbh_full.png'],
            ['Printec-Direkt',           'logo_printec_direkt.png',          'logo_printec_direkt_full.png'],
        ];
        $stmt = $mysqli->prepare("INSERT INTO ref_logos (created_at, name, image_small, image_full, sort_order, active) VALUES (?,?,?,?,?,1)");
        foreach ($existingLogos as $i => $logo) {
            $stmt->bind_param('ssssi', $now, $logo[0], $logo[1], $logo[2], $i);
            $stmt->execute();
        }
        $stmt->close();
    }

    // Impressionen (Portfolio-Bilder)
    $mysqli->query("
        CREATE TABLE IF NOT EXISTS impressionen (
            id INT AUTO_INCREMENT PRIMARY KEY,
            created_at DATETIME NOT NULL,
            image VARCHAR(255) NOT NULL,
            caption VARCHAR(255) DEFAULT NULL,
            sort_order INT NOT NULL DEFAULT 0,
            active TINYINT(1) NOT NULL DEFAULT 1,
            INDEX idx_active (active)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ");
    // Bestehende Bilder eintragen falls DB noch leer
    $impCheck = $mysqli->query("SELECT COUNT(*) AS c FROM impressionen");
    if ((int)($impCheck->fetch_assoc()['c'] ?? 0) === 0) {
        $now = date('Y-m-d H:i:s');
        $stmt = $mysqli->prepare("INSERT INTO impressionen (created_at, image, caption, sort_order, active) VALUES (?,?,?,?,1)");
        for ($i = 1; $i <= 12; $i++) {
            $img = "beispiel{$i}.jpg";
            $cap = "";
            $stmt->bind_param('sssi', $now, $img, $cap, $i);
            $stmt->execute();
        }
        $stmt->close();
    }

    // Video-Support für Impressionen nachrüsten
    $colCheck = $mysqli->query("SHOW COLUMNS FROM impressionen LIKE 'media_type'");
    if ($colCheck && $colCheck->num_rows === 0) {
        $mysqli->query("ALTER TABLE impressionen ADD COLUMN media_type VARCHAR(10) NOT NULL DEFAULT 'image' AFTER image");
    }
    $colCheck = $mysqli->query("SHOW COLUMNS FROM impressionen LIKE 'video_thumb'");
    if ($colCheck && $colCheck->num_rows === 0) {
        $mysqli->query("ALTER TABLE impressionen ADD COLUMN video_thumb VARCHAR(255) DEFAULT NULL AFTER media_type");
    }

    // Feste Referenzkunden-Bewertungen (die 3 großen im Slider)
    $mysqli->query("
        CREATE TABLE IF NOT EXISTS static_reviews (
            id INT AUTO_INCREMENT PRIMARY KEY,
            created_at DATETIME NOT NULL,
            updated_at DATETIME NOT NULL,
            name VARCHAR(255) NOT NULL,
            company VARCHAR(255) DEFAULT NULL,
            text TEXT NOT NULL,
            sort_order INT NOT NULL DEFAULT 0,
            active TINYINT(1) NOT NULL DEFAULT 1,
            INDEX idx_active (active)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ");
    // Rechtstexte: neues Impressum und neue Datenschutzerklärung (Stand Oktober 2026) einmalig übernehmen
    wf_legal_update_2026($mysqli);
    wf_legal_add_chat($mysqli);
    wf_legal_chat_2($mysqli);
    wf_legal_chat_3($mysqli);
    require_once __DIR__ . '/newsletter_lib.php';
    wf_nl_legal($mysqli);
    wf_brand_wunsch($mysqli);
    wf_ort_vilsbaek($mysqli);


    // Früher automatisch eingetragene Beispiel-Bewertungen entfernen (keine echten Kunden)
    $mysqli->query("DELETE FROM static_reviews WHERE (name, company) IN (('Michael H.','H&H Montage'),('Lena K.','Event Solutions GmbH'),('Thomas B.','Royal Events'))");

    // Live-Monitor / Push-Benachrichtigungs-Einstellungen
    $mysqli->query("
        CREATE TABLE IF NOT EXISTS notify_settings (
            id INT PRIMARY KEY DEFAULT 1,
            push_enabled TINYINT(1) NOT NULL DEFAULT 0,
            ntfy_topic VARCHAR(128) DEFAULT NULL,
            threshold INT NOT NULL DEFAULT 3,
            cooldown_minutes INT NOT NULL DEFAULT 15,
            last_notified_at DATETIME DEFAULT NULL,
            updated_at DATETIME NOT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ");
    $result = $mysqli->query("SELECT COUNT(*) AS cnt FROM notify_settings WHERE id = 1");
    if ((int)($result->fetch_assoc()['cnt'] ?? 0) === 0) {
        $now = date('Y-m-d H:i:s');
        $stmt = $mysqli->prepare("INSERT INTO notify_settings (id, push_enabled, ntfy_topic, threshold, cooldown_minutes, updated_at) VALUES (1, 0, NULL, 3, 15, ?)");
        $stmt->bind_param('s', $now);
        $stmt->execute();
        $stmt->close();
    }

    // Shop-Einstellungen (z.B. veröffentlicht ja/nein)
    $mysqli->query("
        CREATE TABLE IF NOT EXISTS shop_settings (
            id INT PRIMARY KEY DEFAULT 1,
            published TINYINT(1) NOT NULL DEFAULT 0,
            updated_at DATETIME NOT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ");
    $result = $mysqli->query("SELECT COUNT(*) AS cnt FROM shop_settings WHERE id = 1");
    if ((int)($result->fetch_assoc()['cnt'] ?? 0) === 0) {
        $now = date('Y-m-d H:i:s');
        $stmt = $mysqli->prepare("INSERT INTO shop_settings (id, published, updated_at) VALUES (1, 0, ?)");
        $stmt->bind_param('s', $now);
        $stmt->execute();
        $stmt->close();
    }
    $result = $mysqli->query("SELECT COUNT(*) AS cnt FROM admin_users");
    $cnt = (int)($result->fetch_assoc()['cnt'] ?? 0);
    if ($cnt === 0) {
        $defaultUser = 'admin';
        $defaultPass = 'wunschfabrik2026'; // BITTE NACH ERSTEM LOGIN ÄNDERN!
        $hash = password_hash($defaultPass, PASSWORD_DEFAULT);
        $now = date('Y-m-d H:i:s');
        $stmt = $mysqli->prepare("INSERT INTO admin_users (username, password_hash, created_at) VALUES (?, ?, ?)");
        $stmt->bind_param('sss', $defaultUser, $hash, $now);
        $stmt->execute();
        $stmt->close();
    }

    wf_ensure_team_tables($mysqli);
    wf_ensure_legal_texts_table($mysqli);
    wf_ensure_site_texts_table($mysqli);
    wf_ensure_popup_settings_table($mysqli);
    wf_ensure_xmas_settings_table($mysqli);
}

// ─── MITARBEITER / RECHTE ─────────────────────────────────────────

/**
 * Bereiche des Admin-Bereichs. Schlüssel = Reiter-Name in admin.html.
 * Der Inhaber (Rolle "admin") darf alles, Mitarbeiter nur die angehakten Bereiche.
 */
function wf_admin_areas() {
    return [
        'overview'     => 'Übersicht & Besucher',
        'inquiries'    => 'Anfragen',
        'auftraege'    => 'Aufträge & Rechnungen',
        'reviews'      => 'Bewertungen',
        'impressionen' => 'Impressionen',
        'logos'        => 'Kunden-Logos',
        'workshop'     => 'Werkstatt-Fotos',
        'shop'         => 'Shop',
        'sitetexts'    => 'Website-Texte',
        'legal'        => 'Rechtstexte',
        'popup'        => 'Popup',
        'xmas'         => 'Weihnachten',
        'spiele'       => 'Spiele & Gutscheine',
        'newsletter'   => 'Newsletter',
    ];
}

/** Standard-Rechte für neue Mitarbeiter. */
function wf_admin_default_perms() {
    return ['overview', 'inquiries', 'auftraege', 'workshop'];
}

function wf_ensure_team_tables($mysqli) {
    // admin_users um Mitarbeiter-Felder erweitern (einmalig)
    $have = [];
    $res = $mysqli->query("SHOW COLUMNS FROM admin_users");
    while ($res && ($c = $res->fetch_assoc())) $have[$c['Field']] = true;
    $add = [
        'display_name' => "VARCHAR(100) NOT NULL DEFAULT ''",
        'email'        => "VARCHAR(255) NOT NULL DEFAULT ''",
        'role'         => "VARCHAR(20) NOT NULL DEFAULT 'admin'",
        'perms'        => "TEXT NULL",
        'color'        => "VARCHAR(16) NOT NULL DEFAULT '#A855F7'",
        'active'       => "TINYINT(1) NOT NULL DEFAULT 1",
        'last_login'   => "DATETIME NULL",
        'created_by'   => "VARCHAR(100) NOT NULL DEFAULT ''",
    ];
    foreach ($add as $col => $def) {
        if (!isset($have[$col])) {
            $mysqli->query("ALTER TABLE admin_users ADD COLUMN $col $def");
        }
    }

    // Fehlversuche beim Login (Schutz gegen Passwort-Raten)
    $mysqli->query("
        CREATE TABLE IF NOT EXISTS admin_login_attempts (
            id INT AUTO_INCREMENT PRIMARY KEY,
            ip VARCHAR(64) NOT NULL,
            username VARCHAR(64) NOT NULL DEFAULT '',
            at DATETIME NOT NULL,
            INDEX idx_ip_at (ip, at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ");

    // Aktivitäten: wer hat wann was im Admin-Bereich gemacht
    $mysqli->query("
        CREATE TABLE IF NOT EXISTS admin_activity (
            id INT AUTO_INCREMENT PRIMARY KEY,
            at DATETIME NOT NULL,
            user_id INT NULL,
            user_name VARCHAR(100) NOT NULL DEFAULT '',
            area VARCHAR(32) NOT NULL DEFAULT '',
            what VARCHAR(255) NOT NULL,
            INDEX idx_at (at),
            INDEX idx_user (user_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ");
}

/** Angemeldeter Admin-Benutzer (aus der DB, damit Sperren sofort wirken) oder null. */
function wf_admin_current($mysqli) {
    static $cache = [];
    $id = (int)($_SESSION['wf_admin_id'] ?? 0);
    if ($id <= 0) return null;
    if (array_key_exists($id, $cache)) return $cache[$id];
    $stmt = $mysqli->prepare("SELECT id, username, display_name, role, perms, color, active FROM admin_users WHERE id = ?");
    if (!$stmt) return $cache[$id] = null;
    $stmt->bind_param('i', $id);
    $stmt->execute();
    $u = $stmt->get_result()->fetch_assoc();
    $stmt->close();
    if (!$u || !(int)$u['active']) {
        return $cache[$id] = null;
    }
    $u['perms'] = $u['role'] === 'admin' ? array_keys(wf_admin_areas()) : (json_decode((string)$u['perms'], true) ?: []);
    // Weihnachten gehört zum Popup: wer das Popup pflegt, darf auch die Weihnachts-Deko schalten
    if (in_array('popup', $u['perms'], true) && !in_array('xmas', $u['perms'], true)) $u['perms'][] = 'xmas';
    $u['name'] = $u['display_name'] !== '' ? $u['display_name'] : $u['username'];
    return $cache[$id] = $u;
}

/**
 * Darf der angemeldete Benutzer diesen Bereich bearbeiten?
 * Ohne $area: irgendein gültiger, aktiver Admin-Login.
 */
function wf_admin_can($area = null, $mysqli = null) {
    if (empty($_SESSION['wf_admin_id'])) return false;
    if (!$mysqli) $mysqli = wf_db_connect();
    if (!$mysqli) return false;
    $u = wf_admin_current($mysqli);
    if (!$u) return false;
    if ($area === null || $u['role'] === 'admin') return true;
    return in_array($area, $u['perms'], true);
}

/** Eintrag ins Aktivitäten-Protokoll. */
function wf_admin_log($mysqli, $area, $what) {
    $u = wf_admin_current($mysqli);
    $now = date('Y-m-d H:i:s');
    $uid = $u ? (int)$u['id'] : null;
    $name = $u ? $u['name'] : '';
    $what = mb_substr((string)$what, 0, 255);
    $stmt = $mysqli->prepare("INSERT INTO admin_activity (at, user_id, user_name, area, what) VALUES (?, ?, ?, ?, ?)");
    if ($stmt) {
        $stmt->bind_param('sisss', $now, $uid, $name, $area, $what);
        $stmt->execute();
        $stmt->close();
    }
}

/** Verbindung zur Datenbank der Auftrags-App (auftraege/) oder null, falls nicht vorhanden. */
function wf_orders_app_pdo() {
    $cfgFile = __DIR__ . '/auftraege/inc/config.php';
    if (!is_file($cfgFile) || !extension_loaded('pdo_sqlite')) return null;
    try {
        $cfg = require $cfgFile;
        $local = __DIR__ . '/auftraege/inc/config.local.php';
        if (is_file($local)) $cfg = array_replace($cfg, require $local);
        $dbFile = rtrim((string)$cfg['data_dir'], '/') . '/auftraege.sqlite';
        if (!is_file($dbFile)) return null;
        $pdo = new PDO('sqlite:' . $dbFile, null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
        $pdo->exec('PRAGMA busy_timeout = 5000');
        return $pdo;
    } catch (Throwable $e) {
        return null;
    }
}

/**
 * Google-Bewertungslink aus den Firmendaten der Auftrags-App (Einstellungen → E-Mails an Kunden).
 * So wird der Link nur an einer Stelle gepflegt. Leer, wenn keiner hinterlegt ist.
 */
function wf_google_review_url() {
    $pdo = wf_orders_app_pdo();
    if (!$pdo) return '';
    try {
        $raw = $pdo->query("SELECT value FROM meta WHERE key = 'company'")->fetchColumn();
        $c = $raw ? json_decode((string)$raw, true) : [];
        $u = trim((string)($c['review_url'] ?? ''));
        return preg_match('~^https://[^\s"<>]+$~i', $u) ? $u : '';
    } catch (Throwable $e) {
        return '';
    }
}

/**
 * $name = Anzeigename aus dem Admin-Bereich (leer = Namen in der App nicht ändern).
 * Überträgt einen Mitarbeiter in die Auftrags-App (auftraege/), damit dort bei
 * jedem Auftrag, jeder Rechnung und jedem Beleg der richtige Name steht.
 * Gesperrte Mitarbeiter oder solche ohne Recht "Aufträge" werden dort deaktiviert
 * und ihre gemerkten Geräte abgemeldet.
 */
function wf_orders_app_sync($adminId, $name, $enabled) {
    $cfgFile = __DIR__ . '/auftraege/inc/config.php';
    if (!is_file($cfgFile) || !extension_loaded('pdo_sqlite')) return false;
    try {
        $cfg = require $cfgFile;
        $local = __DIR__ . '/auftraege/inc/config.local.php';
        if (is_file($local)) $cfg = array_replace($cfg, require $local);
        $dbFile = rtrim((string)$cfg['data_dir'], '/') . '/auftraege.sqlite';
        if (!is_file($dbFile)) return false;   // App wurde noch nie geöffnet – legt den Benutzer selbst an
        $pdo = new PDO('sqlite:' . $dbFile, null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
        $pdo->exec('PRAGMA busy_timeout = 5000');
        $wid = (string)(int)$adminId;
        $name = mb_substr(trim((string)$name), 0, 60);
        $st = $pdo->prepare('SELECT id FROM users WHERE wf_admin_id = ?');
        $st->execute([$wid]);
        $uid = $st->fetchColumn();
        if ($uid && $name !== '') {
            $pdo->prepare('UPDATE users SET name = ?, active = ? WHERE id = ?')->execute([$name, $enabled ? 1 : 0, $uid]);
        } elseif ($uid) {
            // Noch kein Name im Admin-Bereich: den in der App eingetragenen Namen behalten
            $pdo->prepare('UPDATE users SET active = ? WHERE id = ?')->execute([$enabled ? 1 : 0, $uid]);
        } else {
            // Gesperrte bekommen einen inaktiven Eintrag, damit gemerkte Geräte nicht mehr reinkommen
            $pdo->prepare('INSERT INTO users (name, wf_admin_id, active) VALUES (?, ?, ?)')->execute([$name !== '' ? $name : 'Admin ' . $wid, $wid, $enabled ? 1 : 0]);
        }
        if (!$enabled) {
            $pdo->prepare('DELETE FROM app_devices WHERE admin_id = ?')->execute([$wid]);
        }
        return true;
    } catch (Throwable $e) {
        return false;
    }
}

// Kundenmails zu Anfragen (Eingang, in Bearbeitung, erledigt) – eigene Datei, damit auch das Auftragsprogramm sie nutzen kann
require_once __DIR__ . '/customer_mail.php';

/**
 * Ermittelt das Land eines Besuchers OHNE die IP-Adresse an Dritte zu schicken:
 * 1. Zeitzone des Browsers (Parameter tz, z. B. "Europe/Copenhagen") → Land
 * 2. sonst die Region aus der Browsersprache (Accept-Language, z. B. "de-AT" → AT)
 * Der Parameter $ip wird nicht mehr verwendet (früher: Abfrage bei ip-api.com).
 * Gibt ['country', 'country_code', 'region' => null, 'city' => null] zurück oder null.
 */
function wf_geolocate_ip($ip = null) {
    $code = null;
    $tz = (string)($_REQUEST['tz'] ?? '');
    if ($tz !== '' && preg_match('#^[A-Za-z_]+(/[A-Za-z0-9_+\-]+){1,2}$#', $tz)) {
        try {
            $loc = (new DateTimeZone($tz))->getLocation();
            if (!empty($loc['country_code']) && $loc['country_code'] !== '??') $code = strtoupper($loc['country_code']);
        } catch (Exception $e) {
            $code = null;
        }
    }
    if (!$code && preg_match('/^[a-z]{2,3}-([A-Z]{2})\b/i', (string)($_SERVER['HTTP_ACCEPT_LANGUAGE'] ?? ''), $m)) {
        $code = strtoupper($m[1]);
    }
    if (!$code) return null;
    return ['country' => wf_country_name($code), 'country_code' => $code, 'region' => null, 'city' => null];
}

/**
 * Löschfristen aus der Datenschutzerklärung umsetzen (läuft einmal pro Tag):
 * Besucherstatistik 14 Monate, Kontaktanfragen 12 Monate, IP-Adressen bei Spielen/Gutscheinen 30 Tage.
 */
function wf_privacy_cleanup($mysqli) {
    $mysqli->query("DELETE FROM visits WHERE last_seen < (NOW() - INTERVAL 14 MONTH)");
    // Dateien aus dem Vorschau-Tool mit der Anfrage löschen
    $old = $mysqli->query("SELECT preview_file, logo_file, upload_file FROM inquiries WHERE created_at < (NOW() - INTERVAL 12 MONTH) AND (preview_file IS NOT NULL OR logo_file IS NOT NULL OR upload_file IS NOT NULL)");
    if ($old) {
        while ($r = $old->fetch_assoc()) {
            foreach ([$r['preview_file'], $r['logo_file'], $r['upload_file']] as $f) {
                if ($f && preg_match('/^[0-9a-f]{24}\.[a-z]{2,4}$/', $f)) @unlink(__DIR__ . '/anfrage-vorschau/' . $f);
            }
        }
    }
    $mysqli->query("DELETE FROM inquiries WHERE created_at < (NOW() - INTERVAL 12 MONTH)");
    require_once __DIR__ . '/newsletter_lib.php';
    wf_nl_cleanup($mysqli);
    foreach (['game_draws', 'game_vouchers'] as $t) {
        if ($mysqli->query("SHOW TABLES LIKE '$t'")->num_rows) {
            $mysqli->query("UPDATE $t SET ip = NULL WHERE ip IS NOT NULL AND created_at < (NOW() - INTERVAL 30 DAY)");
        }
    }
}

/** Ländername (Deutsch) zum ISO-Code. */
function wf_country_name($code) {
    if (class_exists('Locale')) {
        $n = Locale::getDisplayRegion('-' . $code, 'de');
        if ($n && $n !== $code) return $n;
    }
    $map = ['DK' => 'Dänemark', 'DE' => 'Deutschland', 'AT' => 'Österreich', 'CH' => 'Schweiz', 'SE' => 'Schweden', 'NO' => 'Norwegen',
            'NL' => 'Niederlande', 'BE' => 'Belgien', 'PL' => 'Polen', 'FR' => 'Frankreich', 'GB' => 'Vereinigtes Königreich', 'US' => 'Vereinigte Staaten'];
    return $map[$code] ?? $code;
}

/**
 * Tages-Kennung eines Besuchers für die Statistik – ohne Cookie und ohne die IP zu speichern.
 * Aus IP + Browser + einem täglich neuen Zufallswert wird ein Hash gebildet. Der Zufallswert
 * des Vortags wird gelöscht, danach lässt sich der Hash keinem Menschen mehr zuordnen.
 */
function wf_visitor_hash($mysqli) {
    $mysqli->query("CREATE TABLE IF NOT EXISTS visit_salt (day DATE PRIMARY KEY, salt CHAR(64) NOT NULL) ENGINE=InnoDB");
    $today = date('Y-m-d');
    $mysqli->query("DELETE FROM visit_salt WHERE day < '$today'");
    $res = $mysqli->query("SELECT salt FROM visit_salt WHERE day = '$today'");
    $row = $res ? $res->fetch_assoc() : null;
    if (!$row) {
        $salt = bin2hex(random_bytes(32));
        $mysqli->query("INSERT IGNORE INTO visit_salt (day, salt) VALUES ('$today', '$salt')");
        wf_privacy_cleanup($mysqli);   // einmal am Tag: alte Daten löschen, wie in der Datenschutzerklärung zugesagt
        $res = $mysqli->query("SELECT salt FROM visit_salt WHERE day = '$today'");
        $row = $res ? $res->fetch_assoc() : ['salt' => $salt];
    }
    $ip = (string)($_SERVER['REMOTE_ADDR'] ?? '');
    $ua = substr((string)($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 300);
    return substr(hash('sha256', $row['salt'] . '|' . $ip . '|' . $ua), 0, 40);
}

/**
 * Sendet eine einfache Push-Benachrichtigung über ntfy.sh,
 * sofern Push aktiviert und ein Topic eingetragen ist.
 * Ignoriert Schwellenwert/Cooldown der Besucherzahl-Benachrichtigung
 * (wird z.B. für neue Bewertungen oder neue Anfragen genutzt).
 */
function wf_send_push($mysqli, $message, $title = 'Wunsch-Fabrik.dk', $tags = 'bell') {
    $result = $mysqli->query("SELECT push_enabled, ntfy_topic FROM notify_settings WHERE id = 1");
    $settings = $result ? $result->fetch_assoc() : null;
    if (!$settings) return;
    if (!(int)$settings['push_enabled']) return;
    if (empty($settings['ntfy_topic'])) return;

    $topic = $settings['ntfy_topic'];

    $ch = curl_init("https://ntfy.sh/" . rawurlencode($topic));
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_POSTFIELDS, $message);
    curl_setopt($ch, CURLOPT_HTTPHEADER, [
        'Title: ' . $title,
        'Priority: default',
        'Tags: ' . $tags,
    ]);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_TIMEOUT, 3);
    curl_setopt($ch, CURLOPT_CONNECTTIMEOUT, 2);
    @curl_exec($ch);
    curl_close($ch);
}

/**
 * Prüft, ob die aktuelle "Online jetzt"-Zahl den eingestellten
 * Schwellenwert überschreitet, und sendet bei Bedarf eine
 * Push-Benachrichtigung über ntfy.sh (mit Cooldown, um Spam zu vermeiden).
 */
function wf_check_push_notification($mysqli, $onlineCount) {
    $result = $mysqli->query("SELECT * FROM notify_settings WHERE id = 1");
    $settings = $result ? $result->fetch_assoc() : null;
    if (!$settings) return;

    if (!(int)$settings['push_enabled']) return;
    if (empty($settings['ntfy_topic'])) return;
    if ($onlineCount < (int)$settings['threshold']) return;

    // Cooldown prüfen: nicht öfter als alle X Minuten benachrichtigen
    $cooldown = (int)$settings['cooldown_minutes'];
    if (!empty($settings['last_notified_at'])) {
        $lastNotified = strtotime($settings['last_notified_at']);
        $secondsSince = time() - $lastNotified;
        if ($secondsSince < ($cooldown * 60)) return;
    }

    // Push senden
    $topic = $settings['ntfy_topic'];
    $threshold = (int)$settings['threshold'];
    $title = 'Wunsch-Fabrik.dk';
    $message = "🔥 $onlineCount Besucher gleichzeitig online! (Schwelle: $threshold)";

    $ch = curl_init("https://ntfy.sh/" . rawurlencode($topic));
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_POSTFIELDS, $message);
    curl_setopt($ch, CURLOPT_HTTPHEADER, [
        'Title: ' . $title,
        'Priority: high',
        'Tags: chart_with_upwards_trend',
    ]);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_TIMEOUT, 3);
    curl_setopt($ch, CURLOPT_CONNECTTIMEOUT, 2);
    @curl_exec($ch);
    curl_close($ch);

    // Cooldown-Zeitpunkt speichern
    $now = date('Y-m-d H:i:s');
    $stmt = $mysqli->prepare("UPDATE notify_settings SET last_notified_at = ? WHERE id = 1");
    $stmt->bind_param('s', $now);
    $stmt->execute();
    $stmt->close();
}

// ─── Rechtstexte (Impressum, AGB, Datenschutz) ──────────────────────
// DE ist der Master-Text (vom Kunden im Admin editiert), DA/EN werden
// per DeepL automatisch übersetzt und hier als Cache mitgespeichert.
/**
 * Übernimmt einmalig Impressum, Datenschutzerklärung und AGB aus legal_texts_2026.php
 * und ersetzt in allen Rechtstexten die Telefonnummer durch das Bild ([TELEFON])
 * sowie den Platzhalter der CVR-Nummer in den AGB. Danach nie wieder (Merker in wf_meta).
 */
function wf_legal_update_2026($mysqli) {
    $mysqli->query("CREATE TABLE IF NOT EXISTS wf_meta (k VARCHAR(64) PRIMARY KEY, v VARCHAR(255) NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    if (!$mysqli->query("SHOW TABLES LIKE 'legal_texts'")->num_rows) return;
    $file = __DIR__ . '/legal_texts_2026.php';
    if (!is_file($file)) return;
    $texts = require $file;
    // Jeder Text wird genau einmal übernommen (Merker je Text), spätere Änderungen im Admin bleiben erhalten
    $pending = [];
    foreach ($texts as $type => $t) {
        $done = $mysqli->query("SELECT v FROM wf_meta WHERE k = 'legal_2026_" . $mysqli->real_escape_string($type) . "'");
        if (!($done && $done->num_rows)) $pending[$type] = $t;
    }
    $old = $mysqli->query("SELECT v FROM wf_meta WHERE k = 'legal_2026'");
    if ($old && $old->num_rows) {
        // Frühere Version hat Impressum und Datenschutz schon übernommen
        unset($pending['impressum'], $pending['datenschutz']);
    }
    if (!$pending) return;
    foreach ($pending as $type => $t) {
        $stmt = $mysqli->prepare("UPDATE legal_texts SET title_de = ?, content_de = ?, title_da = ?, content_da = ?, title_en = ?, content_en = ? WHERE type = ?");
        $stmt->bind_param('sssssss', $t['title_de'], $t['content_de'], $t['title_da'], $t['content_da'], $t['title_en'], $t['content_en'], $type);
        $stmt->execute();
        $stmt->close();
    }
    foreach (['content_de', 'content_da', 'content_en'] as $col) {
        foreach (['+45 939 00 939', '+45 93900939', '+4593900939'] as $num) {
            $mysqli->query("UPDATE legal_texts SET $col = REPLACE($col, '$num', '[TELEFON]')");
        }
        $mysqli->query("UPDATE legal_texts SET $col = REPLACE($col, '[CVR-NUMMER EINTRAGEN]', '46733428')");
    }
    foreach (array_keys($pending) as $type) {
        $k = 'legal_2026_' . $mysqli->real_escape_string($type);
        $mysqli->query("INSERT IGNORE INTO wf_meta (k, v) VALUES ('$k', NOW())");
    }
}

/**
 * Einmalig: Absatz „Chat mit Lina (KI-Assistentin)“ in die gespeicherte Datenschutzerklärung (de/da/en) einfügen –
 * vor dem Abschnitt „WhatsApp“, sonst ans Ende. Im Admin geänderte Texte bleiben ansonsten unverändert.
 */
function wf_legal_add_chat($mysqli) {
    $mysqli->query("CREATE TABLE IF NOT EXISTS wf_meta (k VARCHAR(64) PRIMARY KEY, v VARCHAR(255) NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    $done = $mysqli->query("SELECT v FROM wf_meta WHERE k = 'legal_chat_1'");
    if ($done && $done->num_rows) return;
    if (!$mysqli->query("SHOW TABLES LIKE 'legal_texts'")->num_rows) return;
    $add = ['content_de' => 'Chat mit Lina (KI-Assistentin)
Unten rechts auf der Seite kannst du mit Lina chatten. Lina ist eine KI-Assistentin, kein Mensch; ihre Antworten sind unverbindlich. Damit Lina antworten kann, werden deine Nachrichten an unseren KI-Dienstleister Anthropic (Anthropic PBC, USA) übertragen und dort verarbeitet. Anthropic verarbeitet die Daten in unserem Auftrag und nutzt sie nicht zum Training seiner KI; die Übermittlung in die USA erfolgt auf Grundlage der EU-Standardvertragsklauseln. Wir speichern den Chatverlauf und – zum Schutz vor Missbrauch – eine täglich wechselnde Prüfsumme deiner IP-Adresse (nicht die IP selbst) und löschen beides nach 90 Tagen. Nennst du Lina deinen Namen und deine E-Mail-Adresse und möchtest ein Angebot, verarbeiten wir die Angaben wie bei einer Anfrage über das Kontaktformular (Art. 6 Abs. 1 lit. b DSGVO); sonst ist die Rechtsgrundlage unser berechtigtes Interesse, Fragen schnell zu beantworten (Art. 6 Abs. 1 lit. f DSGVO). Bis du den Tab schließt, liegt der Chat außerdem im Sitzungsspeicher deines Browsers; Cookies werden nicht gesetzt. Bitte gib im Chat keine sensiblen Daten ein.',
        'content_da' => 'Chat med Lina (KI-assistent)
Nederst til højre på siden kan du chatte med Lina. Lina er en KI-assistent, ikke et menneske, og hendes svar er uforpligtende. For at Lina kan svare, sendes dine beskeder til vores KI-leverandør Anthropic (Anthropic PBC, USA) og behandles der. Anthropic behandler oplysningerne på vores vegne og bruger dem ikke til at træne sin KI; overførslen til USA sker på grundlag af EU\'s standardkontraktbestemmelser. Vi gemmer chatforløbet og – for at beskytte mod misbrug – en daglig skiftende kontrolsum af din IP-adresse (ikke selve IP-adressen) og sletter begge dele efter 90 dage. Giver du Lina dit navn og din e-mail og ønsker et tilbud, behandler vi oplysningerne som ved en henvendelse via kontaktformularen (art. 6, stk. 1, litra b, GDPR); ellers er retsgrundlaget vores legitime interesse i at besvare spørgsmål hurtigt (art. 6, stk. 1, litra f, GDPR). Indtil du lukker fanen, ligger chatten desuden i din browsers sessionslager; der sættes ingen cookies. Skriv venligst ingen følsomme oplysninger i chatten.',
        'content_en' => 'Chat with Lina (AI assistant)
At the bottom right of the page you can chat with Lina. Lina is an AI assistant, not a human, and her answers are not binding. So that Lina can reply, your messages are sent to and processed by our AI provider Anthropic (Anthropic PBC, USA). Anthropic processes the data on our behalf and does not use it to train its AI; the transfer to the USA is based on the EU Standard Contractual Clauses. We store the chat history and – to prevent abuse – a daily changing checksum of your IP address (not the IP address itself) and delete both after 90 days. If you give Lina your name and email address and would like a quote, we process this information as with a request via the contact form (Art. 6(1)(b) GDPR); otherwise the legal basis is our legitimate interest in answering questions quickly (Art. 6(1)(f) GDPR). Until you close the tab, the chat is also kept in your browser\'s session storage; no cookies are set. Please do not enter sensitive data in the chat.'];
    $res = $mysqli->query("SELECT content_de, content_da, content_en FROM legal_texts WHERE type = 'datenschutz'");
    $row = $res ? $res->fetch_assoc() : null;
    if (!$row) return;
    foreach ($add as $col => $txt) {
        $cur = (string)$row[$col];
        if ($cur === '' || strpos($cur, 'Lina') !== false) continue;
        $cur = str_replace("\r\n", "\n", $cur);
        $pos = strpos($cur, "\n\nWhatsApp\n");
        $new = $pos !== false ? substr($cur, 0, $pos) . "\n\n" . $txt . substr($cur, $pos) : rtrim($cur) . "\n\n" . $txt;
        $stmt = $mysqli->prepare("UPDATE legal_texts SET $col = ? WHERE type = 'datenschutz'");
        $stmt->bind_param('s', $new);
        $stmt->execute();
        $stmt->close();
    }
    $mysqli->query("INSERT IGNORE INTO wf_meta (k, v) VALUES ('legal_chat_1', NOW())");
}

/**
 * Einmalig: Chat-Absatz der Datenschutzerklärung an das Angebot im Chat anpassen (Chat 14 Tage im Browser, Angebot auch ohne E-Mail).
 */
function wf_legal_chat_2($mysqli) {
    $done = $mysqli->query("SELECT v FROM wf_meta WHERE k = 'legal_chat_2'");
    if (!$done || $done->num_rows) return;
    foreach ([
        ['Bis du den Tab schließt, liegt der Chat außerdem im Sitzungsspeicher deines Browsers; Cookies werden nicht gesetzt.', 'Damit du den Chat beim nächsten Besuch fortsetzen und ein Angebot dort abrufen kannst, bleibt er außerdem bis zu 14 Tage im Speicher deines Browsers (mit „Neuer Chat“ löschst du ihn sofort); Cookies werden nicht gesetzt.'],
        ['Nennst du Lina deinen Namen und deine E-Mail-Adresse und möchtest ein Angebot,', 'Möchtest du über Lina ein Angebot (per E-Mail oder direkt im Chat),'],
        ['Indtil du lukker fanen, ligger chatten desuden i din browsers sessionslager; der sættes ingen cookies.', 'For at du kan fortsætte chatten ved dit næste besøg og hente et tilbud dér, gemmes den desuden i op til 14 dage i din browsers lager (med „Ny chat“ sletter du den med det samme); der sættes ingen cookies.'],
        ['Giver du Lina dit navn og din e-mail og ønsker et tilbud,', 'Ønsker du et tilbud via Lina (på mail eller direkte i chatten),'],
        ['Until you close the tab, the chat is also kept in your browser\'s session storage; no cookies are set.', 'So that you can continue the chat on your next visit and pick up a quote there, it is also kept in your browser\'s storage for up to 14 days (“New chat” deletes it immediately); no cookies are set.'],
        ['If you give Lina your name and email address and would like a quote,', 'If you request a quote via Lina (by email or directly in the chat),']
    ] as [$old, $new]) {
        foreach (['content_de', 'content_da', 'content_en'] as $col) {
            $stmt = $mysqli->prepare("UPDATE legal_texts SET $col = REPLACE($col, ?, ?) WHERE type = 'datenschutz'");
            $stmt->bind_param('ss', $old, $new);
            $stmt->execute();
            $stmt->close();
        }
    }
    $mysqli->query("INSERT IGNORE INTO wf_meta (k, v) VALUES ('legal_chat_2', NOW())");
}

/** Einmalig: Datenschutz – Linas Stimme (Vorlesen vom eigenen Rechner) und Mikrofon (Spracherkennung des Browsers). */
function wf_legal_chat_3($mysqli) {
    $done = $mysqli->query("SELECT v FROM wf_meta WHERE k = 'legal_chat_3'");
    if (!$done || $done->num_rows) return;
    foreach ([
        ['content_de', 'Bitte gib im Chat keine sensiblen Daten ein.', 'Sprechen (freiwillig): Schaltest du den Lautsprecher ein, liest Lina ihre Antworten mit einer Computerstimme vor; den Ton erzeugen wir auf unserem eigenen Rechner aus dem Antworttext, er wird nicht an Dritte gegeben und nach 24 Stunden gelöscht. Tippst du auf das Mikrofon, wandelt die Spracherkennung deines Browsers deine Sprache in Text um – je nach Browser schickt dieser die Aufnahme dazu an seinen Anbieter (z. B. Google bei Chrome, Apple bei Safari, Microsoft bei Edge); wir selbst erhalten nur den fertigen Text, keine Aufnahme. Das Mikrofon ist nur aktiv, solange der Knopf rot leuchtet. Bitte gib im Chat keine sensiblen Daten ein.'],
        ['content_da', 'Skriv venligst ingen følsomme oplysninger i chatten.', 'Tale (frivilligt): Slår du højttaleren til, læser Lina sine svar op med en computerstemme; lyden laver vi på vores egen computer ud fra svarteksten, den gives ikke videre og slettes efter 24 timer. Trykker du på mikrofonen, omsætter din browsers talegenkendelse din tale til tekst – afhængigt af browseren sendes optagelsen til dens udbyder (fx Google ved Chrome, Apple ved Safari, Microsoft ved Edge); vi modtager kun den færdige tekst, ingen optagelse. Mikrofonen er kun aktiv, så længe knappen lyser rødt. Skriv venligst ingen følsomme oplysninger i chatten.'],
        ['content_en', 'Please do not enter sensitive data in the chat.', 'Voice (optional): If you switch on the speaker, Lina reads her answers aloud with a computer voice; we generate the audio on our own computer from the answer text, it is not passed on and is deleted after 24 hours. If you tap the microphone, your browser\'s speech recognition turns your speech into text – depending on the browser, the recording is sent to its provider for this (e.g. Google for Chrome, Apple for Safari, Microsoft for Edge); we only receive the finished text, never a recording. The microphone is only active while the button glows red. Please do not enter sensitive data in the chat.'],
    ] as [$col, $old, $new]) {
        $stmt = $mysqli->prepare("UPDATE legal_texts SET $col = REPLACE($col, ?, ?) WHERE type = 'datenschutz' AND $col NOT LIKE '%Spracherkennung%' AND $col NOT LIKE '%talegenkendelse%' AND $col NOT LIKE '%speech recognition%'");
        $stmt->bind_param('ss', $old, $new);
        $stmt->execute();
        $stmt->close();
    }
    $mysqli->query("INSERT IGNORE INTO wf_meta (k, v) VALUES ('legal_chat_3', NOW())");
}

/**
 * Einmalig: Ort überall „Vilsbæk“ statt „Padborg“ (Adresse „Teglgård 1, 6330 Vilsbæk“) in gespeicherten Texten
 * (Rechtstexte, Seitentexte, Popup, Newsletter-Entwürfe).
 */
function wf_ort_vilsbaek($mysqli) {
    $mysqli->query("CREATE TABLE IF NOT EXISTS wf_meta (k VARCHAR(64) PRIMARY KEY, v VARCHAR(255) NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    $r = $mysqli->query("SELECT v FROM wf_meta WHERE k = 'ort_vilsbaek'");
    if (!$r || $r->num_rows) return;
    $pairs = [['Teglgård 1, Vilsbæk, 6330 Padborg', 'Teglgård 1, 6330 Vilsbæk'], ['Teglgård 1 · Vilsbæk · 6330 Padborg', 'Teglgård 1 · 6330 Vilsbæk'],
              ['Teglgård 1, 6330 Padborg', 'Teglgård 1, 6330 Vilsbæk'], ['Vilsbæk bei Padborg', 'Vilsbæk'], ['Vilsbæk ved Padborg', 'Vilsbæk'], ['Vilsbæk near Padborg', 'Vilsbæk'],
              ['6330 Padborg', '6330 Vilsbæk'], ['Padborg', 'Vilsbæk']];
    $rep = function ($col) use ($pairs) {
        $e = $col;
        foreach ($pairs as [$a, $b]) $e = "REPLACE($e, '$a', '$b')";
        return $e;
    };
    $tables = [
        'legal_texts' => ['title_de', 'content_de', 'title_da', 'content_da', 'title_en', 'content_en'],
        'site_texts' => ['content_de', 'content_da', 'content_en'],
        'popup_settings' => ['titel', 'text', 'button_text'],
        'newsletters' => ['title', 'subject_de', 'subject_da', 'subject_en', 'body_de', 'body_da', 'body_en'],
    ];
    foreach ($tables as $t => $cols) {
        if (!$mysqli->query("SHOW TABLES LIKE '$t'")->num_rows) continue;
        $have = [];
        $cr = $mysqli->query("SHOW COLUMNS FROM $t");
        while ($c = $cr->fetch_assoc()) $have[] = $c['Field'];
        $cols = array_values(array_intersect($cols, $have));
        if (!$cols) continue;
        $set = implode(', ', array_map(fn($c) => "$c = " . $rep($c), $cols));
        $mysqli->query("UPDATE $t SET $set" . ($t === 'newsletters' ? " WHERE status IN ('draft', 'scheduled', 'cancelled')" : ''));
    }
    $mysqli->query("INSERT IGNORE INTO wf_meta (k, v) VALUES ('ort_vilsbaek', NOW())");
}

/**
 * Einmalig: „Ønske-Fabrik(.dk)“ in gespeicherten Texten durch „Wunsch-Fabrik(.dk)“ ersetzen –
 * die Webseite heißt immer Wunsch-Fabrik.dk (die ø-Domain gibt es nicht).
 */
function wf_brand_wunsch($mysqli) {
    $mysqli->query("CREATE TABLE IF NOT EXISTS wf_meta (k VARCHAR(64) PRIMARY KEY, v VARCHAR(255) NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    $r = $mysqli->query("SELECT v FROM wf_meta WHERE k = 'brand_wunsch'");
    if (!$r || $r->num_rows) return;
    $rep = function ($col) {
        return "REPLACE(REPLACE(REPLACE(REPLACE($col, 'Wunsch-Fabrik.dk / Ønske-Fabrik.dk', 'Wunsch-Fabrik.dk'), 'Ønske-Fabrik.dk', 'Wunsch-Fabrik.dk'), 'ØNSKE-FABRIK.DK', 'WUNSCH-FABRIK.DK'), 'Ønske-Fabrik', 'Wunsch-Fabrik')";
    };
    $tables = [
        'legal_texts' => ['title_de', 'content_de', 'title_da', 'content_da', 'title_en', 'content_en'],
        'site_texts' => ['content_de', 'content_da', 'content_en'],
        'popup_settings' => ['titel', 'text', 'button_text'],
        'newsletters' => ['title', 'subject_de', 'subject_da', 'subject_en', 'body_de', 'body_da', 'body_en'],
    ];
    foreach ($tables as $t => $cols) {
        if (!$mysqli->query("SHOW TABLES LIKE '$t'")->num_rows) continue;
        $set = implode(', ', array_map(fn($c) => "$c = " . $rep($c), $cols));
        $mysqli->query("UPDATE $t SET $set" . ($t === 'newsletters' ? " WHERE status IN ('draft', 'scheduled', 'cancelled')" : ''));
    }
    $mysqli->query("INSERT IGNORE INTO wf_meta (k, v) VALUES ('brand_wunsch', NOW())");
}

function wf_ensure_legal_texts_table($mysqli) {
    $mysqli->query("
        CREATE TABLE IF NOT EXISTS legal_texts (
            id INT AUTO_INCREMENT PRIMARY KEY,
            type VARCHAR(20) NOT NULL UNIQUE,
            title_de VARCHAR(255) NOT NULL,
            content_de MEDIUMTEXT NOT NULL,
            title_da VARCHAR(255),
            content_da MEDIUMTEXT,
            title_en VARCHAR(255),
            content_en MEDIUMTEXT,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ");

    // Einmalig mit den bisherigen fest codierten Texten befüllen, falls leer
    $check = $mysqli->query("SELECT COUNT(*) AS c FROM legal_texts");
    if ((int)($check->fetch_assoc()['c'] ?? 0) === 0) {
        $seed = [
            [
                'type' => 'impressum',
                'title_de' => 'Impressum',
                'content_de' => "Angaben\nWunsch-Fabrik.dk\nTeglgård 1, 6330 Vilsbæk, Dänemark\n\nKontakt\nTel: +45 939 00 939\nE-Mail: hej@wunsch-fabrik.dk\n\nCVR-Nr.\n[CVR-NUMMER EINTRAGEN]\n\nVerantwortlich\nJeannine Fuhlbrügge, Teglgård 1, 6330 Vilsbæk\n\nHaftungsausschluss\nTrotz sorgfältiger Kontrolle übernehmen wir keine Haftung für externe Links. Für den Inhalt verlinkter Seiten sind ausschließlich deren Betreiber verantwortlich.",
                'title_da' => 'Impressum',
                'content_da' => "Oplysninger\nWunsch-Fabrik.dk\nTeglgård 1, 6330 Vilsbæk, Danmark\n\nKontakt\nTlf: +45 939 00 939\nE-mail: hej@wunsch-fabrik.dk\n\nCVR-nr.\n[CVR-NUMMER INDSÆT]\n\nAnsvarlig\nJeannine Fuhlbrügge, Teglgård 1, 6330 Vilsbæk\n\nAnsvarsfraskrivelse\nPå trods af omhyggelig kontrol påtager vi os intet ansvar for indholdet af eksterne links. Indholdet af linkede sider er udelukkende operatørernes ansvar.",
                'title_en' => 'Legal Notice',
                'content_en' => "Company Details\nWunsch-Fabrik.dk\nTeglgård 1, 6330 Vilsbæk, Denmark\n\nContact\nPhone: +45 939 00 939\nEmail: hej@wunsch-fabrik.dk\n\nCVR No.\n[CVR NUMBER TO BE ADDED]\n\nResponsible for content\nJeannine Fuhlbrügge, Teglgård 1, 6330 Vilsbæk\n\nDisclaimer\nDespite careful checks, we accept no liability for the content of external links. The operators of linked pages are solely responsible for their content.",
            ],
            [
                'type' => 'agb',
                'title_de' => 'Allgemeine Geschäftsbedingungen',
                'content_de' => "1. Anbieter\nWunsch-Fabrik.dk\nInhaber: Jeannine Fuhlbrügge (Einzelunternehmen)\nTeglgård 1, 6330 Vilsbæk, Dänemark\nE-Mail: hej@wunsch-fabrik.dk · Tel: +45 939 00 939\nCVR: [CVR-NUMMER EINTRAGEN]\n\n2. Geltungsbereich\nDiese AGB gelten für alle Bestellungen und Verträge zwischen Wunsch-Fabrik.dk und Privatkunden sowie Unternehmen innerhalb der Europäischen Union.\n\n3. Leistungen und Produkte\nWir bieten insbesondere folgende Leistungen an: Stickerei · Plotten/Textilveredelung · DTF-Druck · Siebdruck · Lasergravuren · Sublimationsdruck · Personalisierte Produkte und Sonderanfertigungen. Alle Angebote sind freibleibend.\n\n4. Vertragsschluss\nDie Präsentation von Produkten oder Dienstleistungen stellt kein verbindliches Angebot dar. Ein Vertrag kommt erst zustande durch: schriftliche Auftragsbestätigung · Produktionsfreigabe · Versand der Ware · oder Beginn der Produktion.\n\n5. Preise und Zahlung\nAlle Preise verstehen sich in der jeweils angegebenen Währung. Akzeptierte Zahlungsarten: Überweisung · PayPal · MobilePay. Die Produktion kann erst nach Zahlungseingang oder gesonderter Vereinbarung beginnen.\n\n6. Gestaltung, Dateien und Freigaben\nDer Kunde ist verantwortlich für hochgeladene Dateien, Logos, Schriftarten, Bildrechte und Markenrechte. Der Kunde bestätigt, dass die Nutzung der übermittelten Daten zulässig ist. Produktionsfreigaben gelten als verbindlich. Nach Freigabe übernommene Fehler gehen nicht zu Lasten von Wunsch-Fabrik.dk.\n\n7. Personalisierte Produkte / Widerrufsausschluss\nPersonalisierte, individuell angefertigte oder kundenspezifisch produzierte Produkte sind vom Widerrufsrecht ausgeschlossen. Ein Umtausch oder eine Rückgabe ist ausgeschlossen, sofern kein Produktionsfehler oder nachweisbarer Fehler unsererseits vorliegt.\n\n8. Lieferzeiten und Versand\nWir liefern EU-weit. Lieferzeiten sind unverbindlich, sofern nicht ausdrücklich anders vereinbart. Verzögerungen durch Lieferanten, Versanddienstleister, höhere Gewalt oder fehlerhafte Kundendaten verlängern die Lieferzeit entsprechend.\n\n9. Reklamationen\nReklamationen müssen unverzüglich nach Erhalt gemeldet werden. Folgende Punkte stellen keinen Mangel dar: geringe Farbabweichungen · leichte Positionsabweichungen · materialbedingte Unterschiede · Abweichungen zwischen Bildschirm und Endprodukt.\n\n10. Haftung\nWir haften nur für Vorsatz und grobe Fahrlässigkeit. Für vom Kunden gelieferte Dateien, Logos oder Inhalte übernehmen wir keine Haftung.\n\n11. Eigentumsvorbehalt\nDie Ware bleibt bis zur vollständigen Bezahlung Eigentum von Wunsch-Fabrik.dk.\n\n12. Anwendbares Recht\nEs gilt dänisches Recht. Zwingende Verbraucherschutzrechte des Wohnsitzlandes des Kunden bleiben unberührt.",
                'title_da' => 'Handelsbetingelser',
                'content_da' => "1. Udbyder\nWunsch-Fabrik.dk\nIndehaver: Jeannine Fuhlbrügge (enkeltmandsvirksomhed)\nTeglgård 1, 6330 Vilsbæk, Danmark\nE-mail: hej@wunsch-fabrik.dk · Tlf: +45 939 00 939\nCVR: [CVR-NUMMER INDSÆT]\n\n2. Anvendelsesområde\nDisse betingelser gælder for alle ordrer og kontrakter mellem Wunsch-Fabrik.dk og privatkunder samt virksomheder inden for Den Europæiske Union.\n\n3. Ydelser og produkter\nVi tilbyder bl.a.: Broderi · Plotning/tekstilforædling · DTF-tryk · Silketryk · Lasergravering · Sublimationstryk · Personaliserede produkter og specialfremstilling. Alle tilbud er uforpligtende.\n\n4. Aftaleindgåelse\nPræsentation af produkter eller ydelser udgør ikke et bindende tilbud. En aftale indgås først ved: skriftlig ordrebekræftelse · produktionsgodkendelse · afsendelse af varen · eller påbegyndelse af produktion.\n\n5. Priser og betaling\nAlle priser er i den angivne valuta. Accepterede betalingsmetoder: Bankoverførsel · PayPal · MobilePay. Produktionen kan først påbegyndes efter betaling eller særskilt aftale.\n\n6. Design, filer og godkendelser\nKunden er ansvarlig for uploadede filer, logoer, skrifttyper, billedrettigheder og varemærkerettigheder. Kunden bekræfter, at brugen af de indsendte data er lovlig. Produktionsgodkendelser er bindende. Fejl opstået efter godkendelse er ikke Wunsch-Fabrik.dk's ansvar.\n\n7. Personaliserede produkter / fortrydelsesret\nPersonaliserede, individuelt fremstillede eller kundespecifikke produkter er undtaget fra fortrydelsesretten. Ombytning eller returnering er udelukket, medmindre der foreligger en produktionsfejl eller dokumenteret fejl fra vores side.\n\n8. Leveringstider og forsendelse\nVi leverer i hele EU. Leveringstider er vejledende, medmindre andet er udtrykkeligt aftalt. Forsinkelser pga. leverandører, forsendelsestjenester, force majeure eller fejlagtige kundeoplysninger forlænger leveringstiden tilsvarende.\n\n9. Reklamationer\nReklamationer skal meldes straks efter modtagelse. Følgende betragtes ikke som mangler: mindre farveuoverensstemmelser · lettere positionsafvigelser · materialebestemte forskelle · afvigelser mellem skærmbillede og slutprodukt.\n\n10. Ansvar\nVi hæfter kun for forsæt og grov uagtsomhed. Vi påtager os intet ansvar for filer, logoer eller indhold leveret af kunden.\n\n11. Ejendomsforbehold\nVaren forbliver Wunsch-Fabrik.dk's ejendom, indtil fuld betaling er modtaget.\n\n12. Lovvalg\nDansk ret er gældende. Ufravigelige forbrugerrettigheder i kundens bopælsland forbliver uberørte.",
                'title_en' => 'Terms & Conditions',
                'content_en' => "1. Provider\nWunsch-Fabrik.dk\nOwner: Jeannine Fuhlbrügge (sole trader)\nTeglgård 1, 6330 Vilsbæk, Denmark\nEmail: hej@wunsch-fabrik.dk · Phone: +45 939 00 939\nCVR: [CVR NUMBER TO BE ADDED]\n\n2. Scope\nThese terms apply to all orders and contracts between Wunsch-Fabrik.dk and private customers as well as businesses within the European Union.\n\n3. Services & Products\nWe offer in particular: Embroidery · Plotting/textile finishing · DTF printing · Screen printing · Laser engraving · Sublimation printing · Personalised products and custom orders. All offers are non-binding.\n\n4. Contract Formation\nThe presentation of products or services does not constitute a binding offer. A contract is only concluded upon: written order confirmation · production approval · dispatch of goods · or commencement of production.\n\n5. Prices & Payment\nAll prices are in the stated currency. Accepted payment methods: Bank transfer · PayPal · MobilePay. Production can only begin after receipt of payment or separate agreement.\n\n6. Design, Files & Approvals\nThe customer is responsible for uploaded files, logos, fonts, image rights and trademark rights. The customer confirms that the use of submitted data is lawful. Production approvals are binding. Errors accepted after approval are not the responsibility of Wunsch-Fabrik.dk.\n\n7. Personalised Products / Right of Withdrawal\nPersonalised, individually manufactured or customer-specific products are excluded from the right of withdrawal. Returns or exchanges are excluded unless a production error or verifiable fault on our part is present.\n\n8. Delivery Times & Shipping\nWe deliver throughout the EU. Delivery times are non-binding unless expressly agreed otherwise. Delays caused by suppliers, shipping services, force majeure or incorrect customer data will extend delivery times accordingly.\n\n9. Complaints\nComplaints must be reported immediately upon receipt. The following do not constitute defects: minor colour deviations · slight positional variations · material-related differences · deviations between screen display and final product.\n\n10. Liability\nWe are only liable for intent and gross negligence. We accept no liability for files, logos or content provided by the customer.\n\n11. Retention of Title\nGoods remain the property of Wunsch-Fabrik.dk until full payment has been received.\n\n12. Governing Law\nDanish law applies. Mandatory consumer protection rights of the customer's country of residence remain unaffected.",
            ],
            [
                'type' => 'datenschutz',
                'title_de' => 'Datenschutzerklärung',
                'content_de' => "1. Verantwortliche Stelle\nJeannine Fuhlbrügge, Wunsch-Fabrik.dk\nTeglgård 1, 6330 Vilsbæk\nhej@wunsch-fabrik.dk · +45 939 00 939\n\n2. Datenerhebung\nWir erheben personenbezogene Daten nur bei freiwilliger Kontaktaufnahme (Name, E-Mail, Nachricht) zur Bearbeitung deiner Anfrage.\n\n3. Kontaktformular\nNachrichten werden über Formspree (formspree.io) verarbeitet und an unsere E-Mail weitergeleitet. Weitere Infos: formspree.io/legal/privacy-policy\n\n4. Cookies\nKeine Tracking-Cookies. Der localStorage speichert nur deine Spracheinstellung und Bilder – diese Daten verlassen nicht deinen Browser.\n\n5. Deine Rechte\nAuskunft, Berichtigung, Löschung: hej@wunsch-fabrik.dk\n\n6. Externe Dienste\nGoogle Fonts und flagcdn.com übertragen deine IP-Adresse. Mehr: policies.google.com/privacy\n\n7. Beschwerderecht\nDatatilsynet, Danmark – dt.dk",
                'title_da' => 'Privatlivspolitik',
                'content_da' => "1. Dataansvarlig\nJeannine Fuhlbrügge, Wunsch-Fabrik.dk\nTeglgård 1, 6330 Vilsbæk\nhej@wunsch-fabrik.dk · +45 939 00 939\n\n2. Indsamling af data\nVi indsamler kun personoplysninger, når du frivilligt kontakter os (navn, e-mail, besked) med henblik på at behandle din henvendelse.\n\n3. Kontaktformular\nBeskeder behandles via Formspree (formspree.io) og videresendes til vores e-mailadresse. Mere info: formspree.io/legal/privacy-policy\n\n4. Cookies\nVi anvender ingen tracking-cookies. localStorage gemmer kun dine sprogindstillinger og billeder – disse data forlader ikke din browser.\n\n5. Dine rettigheder\nIndsigt, berigtigelse, sletning: hej@wunsch-fabrik.dk\n\n6. Eksterne tjenester\nGoogle Fonts og flagcdn.com modtager din IP-adresse. Mere: policies.google.com/privacy\n\n7. Klageadgang\nDatatilsynet, Danmark – dt.dk",
                'title_en' => 'Privacy Policy',
                'content_en' => "1. Data Controller\nJeannine Fuhlbrügge, Wunsch-Fabrik.dk\nTeglgård 1, 6330 Vilsbæk\nhej@wunsch-fabrik.dk · +45 939 00 939\n\n2. Data Collection\nWe only collect personal data when you voluntarily contact us (name, email, message) to process your enquiry.\n\n3. Contact Form\nMessages are processed via Formspree (formspree.io) and forwarded to our email. More info: formspree.io/legal/privacy-policy\n\n4. Cookies\nNo tracking cookies are used. localStorage only stores your language preference and images – this data never leaves your browser.\n\n5. Your Rights\nAccess, correction, deletion: hej@wunsch-fabrik.dk\n\n6. External Services\nGoogle Fonts and flagcdn.com receive your IP address. More: policies.google.com/privacy\n\n7. Complaints\nDatatilsynet, Denmark – dt.dk",
            ],
        ];
        $stmt = $mysqli->prepare("INSERT INTO legal_texts (type, title_de, content_de, title_da, content_da, title_en, content_en) VALUES (?,?,?,?,?,?,?)");
        foreach ($seed as $row) {
            $stmt->bind_param('sssssss', $row['type'], $row['title_de'], $row['content_de'], $row['title_da'], $row['content_da'], $row['title_en'], $row['content_en']);
            $stmt->execute();
        }
        $stmt->close();
    }
}

// ─── Produktvorlagen für Preis-Kalkulator ───────────────────────────
function wf_ensure_templates_table($mysqli) {
    $mysqli->query("
        CREATE TABLE IF NOT EXISTS product_templates (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(255) NOT NULL UNIQUE,
            description TEXT,
            fixed_items JSON,           
            var_items JSON,              
            hour_rate DECIMAL(10,2),
            setup_min INT,
            prod_min INT,
            margin_mode VARCHAR(20),     
            margin_pct DECIMAL(10,2),
            min_margin_pct DECIMAL(10,2),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            INDEX idx_name (name)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ");
}

// ─── Website-Haupttexte (Startbereich, Willkommens-Text, Abschnitte, Kontakt) ──
// DE ist der Master-Text (vom Kunden im Admin editiert), DA/EN werden per DeepL
// automatisch übersetzt und hier als Cache mitgespeichert. text_key entspricht
// dem data-i18n-Attribut in index.html, group_key gruppiert die Admin-Tabs.
function wf_ensure_site_texts_table($mysqli) {
    $mysqli->query("
        CREATE TABLE IF NOT EXISTS site_texts (
            id INT AUTO_INCREMENT PRIMARY KEY,
            group_key VARCHAR(30) NOT NULL,
            text_key VARCHAR(60) NOT NULL UNIQUE,
            content_de MEDIUMTEXT NOT NULL,
            content_da MEDIUMTEXT,
            content_en MEDIUMTEXT,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            INDEX idx_group (group_key)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ");

    // Vollständige DE/DA/EN-Werte, identisch zu den ursprünglich fest im
    // JS-Code hinterlegten Standardtexten. Wird sowohl für den Erst-Seed
    // (leere Tabelle) als auch für die Migration bestehender Zeilen mit
    // leerem content_da/content_en genutzt.
    $seed = [
        ['group_key' => 'hero', 'text_key' => 'hero_copy_1',
            'de' => 'Damit', 'da' => 'Så', 'en' => 'So'],
        ['group_key' => 'hero', 'text_key' => 'hero_copy_3',
            'de' => 'kein Wunsch bleiben muss.', 'da' => 'ikke forbliver et ønske.', 'en' => 'doesn\'t stay just a wish.'],
        ['group_key' => 'hero', 'text_key' => 'hero_cta',
            'de' => 'Los geht\'s', 'da' => 'Kom i gang', 'en' => 'Let\'s go'],
        ['group_key' => 'welcome', 'text_key' => 'services_label',
            'de' => 'Was wir für dich tun', 'da' => 'Hvad vi gør for dig', 'en' => 'What we do for you'],
        ['group_key' => 'welcome', 'text_key' => 'services_title',
            'de' => 'Hallo! 👋<br>Schön, dass<br>du da bist.', 'da' => 'Hej! 👋<br>Godt at se dig!', 'en' => 'Hello! 👋<br>Great to<br>have you here.'],
        ['group_key' => 'welcome', 'text_key' => 'services_sub',
            'de' => 'Hinter jedem Stück, das unsere Werkstatt verlässt, steckt mehr als eine Maschine – da stecken wir drin. Mit Liebe zum Detail, echtem Herzblut und dem Anspruch, dass du am Ende sagst: <em style="color: var(--purple-bright); font-style: italic;">Genau so hab ich mir das vorgestellt.</em>',
            'da' => 'Bag hvert stykke, der forlader vores værksted, er der mere end en maskine – der er os. Med kærlighed til detaljen, ægte hjerteblod og kravet om, at du til sidst siger: <em style="color: var(--purple-bright); font-style: italic;">Præcis som jeg forestillede mig det.</em>',
            'en' => 'Behind every piece that leaves our workshop, there\'s more than just a machine – there\'s us. With love for the details, real passion, and the promise that you\'ll say: <em style="color: var(--purple-bright); font-style: italic;">That\'s exactly what I had in mind.</em>'],
        ['group_key' => 'welcome', 'text_key' => 'usp1_title',
            'de' => 'Mit Liebe gemacht', 'da' => 'Lavet med kærlighed', 'en' => 'Made with love'],
        ['group_key' => 'welcome', 'text_key' => 'usp1_text',
            'de' => 'Jedes Stück, das wir anfertigen, behandeln wir so, als wäre es unser eigenes. Kein Auftrag ist bei uns einfach nur ein Auftrag.',
            'da' => 'Hvert stykke vi laver, behandler vi som om det var vores eget. Ingen opgave er bare en opgave hos os.',
            'en' => 'Every piece we create, we treat as if it were our own. No order is ever just an order with us.'],
        ['group_key' => 'welcome', 'text_key' => 'usp2_title',
            'de' => 'Immer für dich da', 'da' => 'Altid her for dig', 'en' => 'Always here for you'],
        ['group_key' => 'welcome', 'text_key' => 'usp2_text',
            'de' => 'Du hast eine Idee, aber noch keinen Plan? Kein Problem. Wir denken mit dir zusammen – von der ersten Skizze bis zum fertigen Ergebnis.',
            'da' => 'Har du en idé, men ingen plan? Ingen problem. Vi tænker med dig – fra første skitse til færdigt resultat.',
            'en' => 'Got an idea but no plan yet? No problem. We think it through with you – from first sketch to finished result.'],
        ['group_key' => 'welcome', 'text_key' => 'usp3_title',
            'de' => 'Hoher Anspruch, ehrliche Arbeit', 'da' => 'Høje krav, ærligt arbejde', 'en' => 'High standards, honest work'],
        ['group_key' => 'welcome', 'text_key' => 'usp3_text',
            'de' => 'Wir geben erst Ruhe, wenn du rundum zufrieden bist. Das ist kein Versprechen – das ist einfach, wie wir arbeiten.',
            'da' => 'Vi giver ikke op, før du er helt tilfreds. Det er ikke et løfte – det er bare sådan, vi arbejder.',
            'en' => 'We don\'t rest until you\'re completely satisfied. That\'s not a promise – it\'s just how we work.'],
        ['group_key' => 'sections', 'text_key' => 'portfolio_label',
            'de' => 'Unsere Arbeit', 'da' => 'Vores arbejde', 'en' => 'Our work'],
        ['group_key' => 'sections', 'text_key' => 'portfolio_title',
            'de' => 'Impressionen', 'da' => 'Impressioner', 'en' => 'Impressions'],
        ['group_key' => 'sections', 'text_key' => 'ref_label',
            'de' => 'Was andere über uns sagen', 'da' => 'Hvad andre siger om os', 'en' => 'What others say about us'],
        ['group_key' => 'sections', 'text_key' => 'ref_title',
            'de' => 'Worte, die uns<br>mit Stolz erfüllen ❤️', 'da' => 'Ord, der<br>fylder os med stolthed ❤️', 'en' => 'Words that<br>fill us with pride ❤️'],
        ['group_key' => 'sections', 'text_key' => 'workshop_label',
            'de' => 'Aus der Werkstatt', 'da' => 'Fra værkstedet', 'en' => 'From the workshop'],
        ['group_key' => 'sections', 'text_key' => 'workshop_title',
            'de' => 'Frisch aus der Werkstatt', 'da' => 'Friskt fra værkstedet', 'en' => 'Fresh from the workshop'],
        ['group_key' => 'sections', 'text_key' => 'faq_label',
            'de' => 'Häufige Fragen', 'da' => 'Ofte stillede spørgsmål', 'en' => 'Frequently Asked Questions'],
        ['group_key' => 'sections', 'text_key' => 'faq_title',
            'de' => 'FAQ', 'da' => 'FAQ', 'en' => 'FAQ'],
        ['group_key' => 'contact', 'text_key' => 'contact_label',
            'de' => 'Lass uns reden', 'da' => 'Lad os tale', 'en' => 'Let\'s talk'],
        ['group_key' => 'contact', 'text_key' => 'contact_title',
            'de' => 'Schreib uns einfach.', 'da' => 'Skriv til os.', 'en' => 'Just write to us.'],
        ['group_key' => 'contact', 'text_key' => 'contact_sub',
            'de' => 'Keine Formulare, die ewig dauern – nur ein kurzes Hallo reicht. Wir melden uns schnell zurück und schauen gemeinsam, was wir für dich tun können.',
            'da' => 'Ingen lange formularer – bare et hurtigt hej. Vi vender hurtigt tilbage og finder ud af, hvad vi kan gøre for dig.',
            'en' => 'No long forms – just a quick hello is enough. We\'ll get back to you quickly and figure out what we can do together.'],
    ];

    $check = $mysqli->query("SELECT COUNT(*) AS c FROM site_texts");
    if ((int)($check->fetch_assoc()['c'] ?? 0) === 0) {
        // Erst-Seed: komplette Tabelle war leer
        $stmt = $mysqli->prepare("INSERT INTO site_texts (group_key, text_key, content_de, content_da, content_en) VALUES (?,?,?,?,?)");
        foreach ($seed as $row) {
            $stmt->bind_param('sssss', $row['group_key'], $row['text_key'], $row['de'], $row['da'], $row['en']);
            $stmt->execute();
        }
        $stmt->close();
    } else {
        // Migration: bestehende Zeilen, deren content_da/content_en noch leer sind
        // (z.B. weil sie vor diesem Fix angelegt wurden, bevor DA/EN mitgespeichert
        // wurden), werden mit den Standard-Übersetzungen nachträglich befüllt.
        // Vom Admin bereits selbst gepflegte Übersetzungen bleiben unangetastet.
        $stmt = $mysqli->prepare("
            UPDATE site_texts
            SET content_da = ?, content_en = ?
            WHERE text_key = ? AND (content_da IS NULL OR content_da = '' OR content_en IS NULL OR content_en = '')
        ");
        foreach ($seed as $row) {
            $stmt->bind_param('sss', $row['da'], $row['en'], $row['text_key']);
            $stmt->execute();
        }
        $stmt->close();
    }
}

// ─── Weihnachten: Schnee, Tannenbäume, Weihnachtsgrüße-Popup ─────────
// Ein Datensatz (id=1), im Admin-Bereich unter „Weihnachten“ gesteuert.
function wf_ensure_xmas_settings_table($mysqli) {
    $mysqli->query("
        CREATE TABLE IF NOT EXISTS xmas_settings (
            id INT PRIMARY KEY DEFAULT 1,
            snow TINYINT(1) NOT NULL DEFAULT 0,
            trees TINYINT(1) NOT NULL DEFAULT 0,
            popup TINYINT(1) NOT NULL DEFAULT 0,
            titel_de VARCHAR(255) DEFAULT '',
            text_de TEXT,
            titel_da VARCHAR(255) DEFAULT '',
            text_da TEXT,
            titel_en VARCHAR(255) DEFAULT '',
            text_en TEXT,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ");
    // Erweiterung Dez. 2026: versteckte Geschenke + Wichtel. Beim ersten Mal werden auch
    // die Weihnachtsgrüße eingeschaltet (vom Kunden so gewünscht).
    $col = $mysqli->query("SHOW COLUMNS FROM xmas_settings LIKE 'gifts'");
    if ($col && $col->num_rows === 0) {
        $mysqli->query("ALTER TABLE xmas_settings ADD COLUMN gifts TINYINT(1) NOT NULL DEFAULT 1, ADD COLUMN elves TINYINT(1) NOT NULL DEFAULT 1");
        $mysqli->query("UPDATE xmas_settings SET popup = 1 WHERE id = 1");
    }
    // Erweiterung: Lichterketten (oben am Balken, am Logo, im Startbereich, am Fuß der Seite)
    $col = $mysqli->query("SHOW COLUMNS FROM xmas_settings LIKE 'lights'");
    if ($col && $col->num_rows === 0) {
        $mysqli->query("ALTER TABLE xmas_settings ADD COLUMN lights TINYINT(1) NOT NULL DEFAULT 1");
    }
    // Erweiterung: Silvester-Fontänen am Logo
    $col = $mysqli->query("SHOW COLUMNS FROM xmas_settings LIKE 'ny_fountains'");
    if ($col && $col->num_rows === 0) {
        $mysqli->query("ALTER TABLE xmas_settings ADD COLUMN ny_fountains TINYINT(1) NOT NULL DEFAULT 0");
    }
    // Erweiterung: Silvester-Girlanden statt Lichterketten
    $col = $mysqli->query("SHOW COLUMNS FROM xmas_settings LIKE 'ny_garlands'");
    if ($col && $col->num_rows === 0) {
        $mysqli->query("ALTER TABLE xmas_settings ADD COLUMN ny_garlands TINYINT(1) NOT NULL DEFAULT 0");
    }
    // Erweiterung: Belohnungstext, wenn alle Geschenke gefunden sind (leer = nur Glückwunsch)
    $col = $mysqli->query("SHOW COLUMNS FROM xmas_settings LIKE 'reward_de'");
    if ($col && $col->num_rows === 0) {
        $mysqli->query("ALTER TABLE xmas_settings ADD COLUMN reward_de TEXT, ADD COLUMN reward_da TEXT, ADD COLUMN reward_en TEXT");
    }
    // Erweiterung: Silvester (Feuerwerk, Countdown, Neujahrsgrüße) – startet ausgeschaltet
    $col = $mysqli->query("SHOW COLUMNS FROM xmas_settings LIKE 'ny_fireworks'");
    if ($col && $col->num_rows === 0) {
        $mysqli->query("ALTER TABLE xmas_settings
            ADD COLUMN ny_fireworks TINYINT(1) NOT NULL DEFAULT 0, ADD COLUMN ny_countdown TINYINT(1) NOT NULL DEFAULT 0,
            ADD COLUMN ny_popup TINYINT(1) NOT NULL DEFAULT 0,
            ADD COLUMN ny_titel_de VARCHAR(255) DEFAULT '', ADD COLUMN ny_text_de TEXT,
            ADD COLUMN ny_titel_da VARCHAR(255) DEFAULT '', ADD COLUMN ny_text_da TEXT,
            ADD COLUMN ny_titel_en VARCHAR(255) DEFAULT '', ADD COLUMN ny_text_en TEXT");
        $st = $mysqli->prepare("UPDATE xmas_settings SET ny_titel_de=?, ny_text_de=?, ny_titel_da=?, ny_text_da=?, ny_titel_en=?, ny_text_en=? WHERE id = 1");
        if ($st) {
            $a = 'Frohes neues Jahr!';
            $b = "Danke für Dein Vertrauen im vergangenen Jahr!\nWir wünschen Dir ein gesundes, glückliches und kreatives neues Jahr – wir freuen uns auf viele neue Wünsche mit Dir.\n\nDein Team von Wunsch-Fabrik.dk";
            $c = 'Godt nytår!';
            $d = "Tak for din tillid i det forgangne år!\nVi ønsker dig et sundt, lykkeligt og kreativt nytår – vi glæder os til mange nye ønsker sammen med dig.\n\nDit team hos Wunsch-Fabrik.dk";
            $e = 'Happy New Year!';
            $f = "Thank you for your trust over the past year!\nWe wish you a healthy, happy and creative New Year – we look forward to many new wishes with you.\n\nYour team at Wunsch-Fabrik.dk";
            $st->bind_param('ssssss', $a, $b, $c, $d, $e, $f);
            $st->execute();
            $st->close();
        }
    }
    $check = $mysqli->query("SELECT COUNT(*) AS c FROM xmas_settings");
    if ($check && (int)($check->fetch_assoc()['c'] ?? 0) === 0) {
        $stmt = $mysqli->prepare("INSERT INTO xmas_settings (id, snow, trees, popup, titel_de, text_de, titel_da, text_da, titel_en, text_en) VALUES (1, 1, 1, 0, ?, ?, ?, ?, ?, ?)");
        if ($stmt) {
            $td = 'Frohe Weihnachten!';
            $xd = "Danke für Dein Vertrauen in diesem Jahr!\nWir wünschen Dir und Deinen Liebsten frohe Weihnachten und einen guten Rutsch ins neue Jahr.\n\nDein Team von Wunsch-Fabrik.dk";
            $ta = 'Glædelig jul!';
            $xa = "Tak for din tillid i år!\nVi ønsker dig og dine kære en glædelig jul og et godt nytår.\n\nDit team hos Wunsch-Fabrik.dk";
            $te = 'Merry Christmas!';
            $xe = "Thank you for your trust this year!\nWe wish you and your loved ones a merry Christmas and a happy New Year.\n\nYour team at Wunsch-Fabrik.dk";
            $stmt->bind_param('ssssss', $td, $xd, $ta, $xa, $te, $xe);
            $stmt->execute();
            $stmt->close();
        }
    }
}

// ─── Website-Popup (Sonderangebote, Urlaubshinweis etc.) ────────────
// Ein einzelner Datensatz (id=1), den der Kunde im Admin-Bereich pflegt.
// aktiv=0 -> Popup wird nirgends angezeigt, unabhängig von den anderen Feldern.
function wf_ensure_popup_settings_table($mysqli) {
    $mysqli->query("
        CREATE TABLE IF NOT EXISTS popup_settings (
            id INT PRIMARY KEY DEFAULT 1,
            aktiv TINYINT(1) NOT NULL DEFAULT 0,
            titel VARCHAR(255) DEFAULT '',
            text MEDIUMTEXT DEFAULT '',
            bild VARCHAR(255) DEFAULT NULL,
            button_aktiv TINYINT(1) NOT NULL DEFAULT 0,
            button_text VARCHAR(100) DEFAULT '',
            button_link VARCHAR(500) DEFAULT '',
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ");
    $check = $mysqli->query("SELECT COUNT(*) AS c FROM popup_settings");
    if ((int)($check->fetch_assoc()['c'] ?? 0) === 0) {
        $mysqli->query("INSERT INTO popup_settings (id, aktiv) VALUES (1, 0)");
    }
}
