<?php
/**
 * Lizenz-Verwaltung (www.wunsch-fabrik.dk/software/lizenz/)
 * Anmeldung = Admin-Login des Shops (gleiche Sitzung, nur Rolle „admin“).
 * Lizenzen anlegen, per E-Mail schicken, suchen, sperren, Geräte freigeben, Updates verlängern, Offline-Codes.
 */
session_start();
require __DIR__ . '/lib.php';

$db = lic_db();

function lic_admin() {
    global $db;
    if (defined('LIC_TEST_ADMIN') && LIC_TEST_ADMIN) return ['name' => 'Test', 'role' => 'admin'];
    if (!$db || !function_exists('wf_admin_current')) return null;
    $u = wf_admin_current($db);
    return ($u && $u['role'] === 'admin') ? $u : null;
}

$a = $_GET['a'] ?? '';
if ($a !== '') {
    if (!$db) lic_json(['ok' => false, 'error' => 'Datenbank nicht erreichbar'], 503);
    $me = lic_admin();
    if (!$me) lic_json(['ok' => false, 'error' => 'Nicht angemeldet', 'auth' => false], 401);
    $b = json_decode(file_get_contents('php://input'), true) ?: [];
    try {
        switch ($a) {
            case 'list':
                $q = '%' . trim((string)($b['q'] ?? '')) . '%';
                $rows = lic_q("SELECT l.*, (SELECT COUNT(*) FROM lic_devices d WHERE d.license_id = l.id) AS used,
                    (SELECT MAX(last) FROM lic_devices d WHERE d.license_id = l.id) AS seen
                    FROM lic_licenses l WHERE l.lkey LIKE ? OR l.email LIKE ? OR l.name LIKE ? OR l.order_id LIKE ? OR l.note LIKE ?
                    ORDER BY l.created DESC LIMIT 500", 'sssss', $q, $q, $q, $q, $q);
                $stats = lic_q('SELECT product, COUNT(*) AS n, SUM(revoked = 0) AS active FROM lic_licenses GROUP BY product');
                lic_json(['ok' => true, 'rows' => $rows, 'stats' => $stats, 'me' => $me['name'] ?? '']);
            case 'get':
                $lic = lic_by_id($b['id'] ?? 0);
                if (!$lic) lic_json(['ok' => false, 'error' => 'Nicht gefunden'], 404);
                lic_json(['ok' => true, 'lic' => $lic, 'devices' => lic_devices($lic['id'])]);
            case 'create':
                $n = max(1, min(20, (int)($b['count'] ?? 1)));
                $out = [];
                for ($i = 0; $i < $n; $i++) {
                    $lic = lic_create($b['product'] ?? '', (string)($b['name'] ?? ''), (string)($b['email'] ?? ''), (int)($b['max'] ?? 2),
                        (string)($b['note'] ?? ''), (string)($b['order'] ?? ''), (string)($b['lang'] ?? ''));
                    $lic['mailed'] = (!empty($b['mail']) && $lic['email'] !== '') ? lic_mail_key($lic) : null;
                    $out[] = $lic;
                }
                lic_json(['ok' => true, 'created' => $out]);
            case 'update':
                $lic = lic_by_id($b['id'] ?? 0);
                if (!$lic) lic_json(['ok' => false, 'error' => 'Nicht gefunden'], 404);
                $name = isset($b['name']) ? mb_substr(trim($b['name']), 0, 200) : $lic['name'];
                $email = isset($b['email']) ? mb_strtolower(mb_substr(trim($b['email']), 0, 200)) : $lic['email'];
                $max = isset($b['max']) ? max(1, min(50, (int)$b['max'])) : (int)$lic['max_devices'];
                $note = isset($b['note']) ? mb_substr((string)$b['note'], 0, 2000) : (string)$lic['note'];
                $lang = isset($b['lang']) && (in_array($b['lang'], LIC_LANGS, true) || $b['lang'] === '') ? $b['lang'] : $lic['lang'];
                $rev = isset($b['revoked']) ? ($b['revoked'] ? ((int)$lic['revoked'] ?: lic_now()) : 0) : (int)$lic['revoked'];
                $upd = (int)$lic['updates_until'];
                if (!empty($b['addYear'])) $upd = max(lic_now(), $upd) + LIC_UPDATE_DAYS * LIC_DAY;
                if (!empty($b['updatesUntil']) && preg_match('/^\d{4}-\d{2}-\d{2}$/', $b['updatesUntil'])
                    && $b['updatesUntil'] !== date('Y-m-d', intdiv($upd, 1000))) $upd = strtotime($b['updatesUntil'] . ' 23:59:59') * 1000;
                lic_q('UPDATE lic_licenses SET name = ?, email = ?, max_devices = ?, note = ?, lang = ?, revoked = ?, updates_until = ?, upd_reminded = IF(updates_until <> ?, 0, upd_reminded) WHERE id = ?',
                    'ssissiiii', $name, $email, $max, $note, $lang, $rev, $upd, $upd, $lic['id']);
                if ($rev xor (int)$lic['revoked']) lic_log($rev ? 'gesperrt' : 'entsperrt', $lic['lkey']);
                if ($upd !== (int)$lic['updates_until']) lic_log('updates', $lic['lkey'] . ' bis ' . date('Y-m-d', intdiv($upd, 1000)));
                if (!empty($b['resetDevices'])) { lic_q('DELETE FROM lic_devices WHERE license_id = ?', 'i', $lic['id']); lic_log('geraete-frei', $lic['lkey']); }
                if (!empty($b['removeDevice'])) lic_q('DELETE FROM lic_devices WHERE license_id = ? AND id = ?', 'ii', $lic['id'], (int)$b['removeDevice']);
                $lic = lic_by_id($lic['id']);
                lic_json(['ok' => true, 'lic' => $lic, 'devices' => lic_devices($lic['id'])]);
            case 'mail':
                $lic = lic_by_id($b['id'] ?? 0);
                if (!$lic) lic_json(['ok' => false, 'error' => 'Nicht gefunden'], 404);
                if (!filter_var($lic['email'], FILTER_VALIDATE_EMAIL)) lic_json(['ok' => false, 'error' => 'Keine gültige E-Mail-Adresse hinterlegt']);
                lic_json(['ok' => lic_mail_key($lic), 'error' => 'E-Mail konnte nicht verschickt werden']);
            case 'offline':
                lic_json(['ok' => true, 'code' => lic_offline_grant($b['id'] ?? 0, $b['machine'] ?? '', (int)($b['days'] ?? 365))]);
            case 'delete':
                $lic = lic_by_id($b['id'] ?? 0);
                if (!$lic) lic_json(['ok' => false, 'error' => 'Nicht gefunden'], 404);
                lic_q('DELETE FROM lic_devices WHERE license_id = ?', 'i', $lic['id']);
                lic_q('DELETE FROM lic_licenses WHERE id = ?', 'i', $lic['id']);
                lic_log('geloescht', $lic['lkey']);
                lic_json(['ok' => true]);
            case 'orders':
                lic_json(['ok' => true, 'rows' => lic_q('SELECT o.*, l.lkey FROM lic_orders o LEFT JOIN lic_licenses l ON l.id = o.license_id ORDER BY o.done > 0, o.created DESC LIMIT 200')]);
            case 'acks':
                $q = '%' . trim((string)($b['q'] ?? '')) . '%';
                lic_json(['ok' => true, 'rows' => lic_q('SELECT * FROM lic_acks WHERE lkey LIKE ? OR machine LIKE ? OR install LIKE ? OR ip LIKE ? ORDER BY id DESC LIMIT 300', 'ssss', $q, $q, $q, $q)]);
            case 'usage':
                lic_json(['ok' => true] + lic_usage_stats((int)($b['days'] ?? 0)));
            case 'order_paid':
                $lic = lic_order_paid($b['id'] ?? 0);
                lic_json(['ok' => true, 'lic' => $lic]);
            case 'order_delete':
                lic_q('DELETE FROM lic_orders WHERE id = ? AND done = 0', 'i', (int)($b['id'] ?? 0));
                lic_json(['ok' => true]);
            case 'settings':
                if (isset($b['st_secret'])) lic_set_setting('st_secret', trim($b['st_secret']));
                if (isset($b['st_links'])) lic_set_setting('st_links', trim($b['st_links']));
                if (isset($b['st_renew_links'])) lic_set_setting('st_renew_links', trim($b['st_renew_links']));
                lic_json(['ok' => true, 'pem' => lic_public_pem(), 'st_secret_set' => lic_setting('st_secret') !== '',
                    'st_links' => lic_setting('st_links'), 'st_renew_links' => lic_setting('st_renew_links'),
                    'log' => lic_q('SELECT * FROM lic_log ORDER BY id DESC LIMIT 60')]);
        }
        lic_json(['ok' => false, 'error' => 'Unbekannte Aktion'], 400);
    } catch (Throwable $e) {
        lic_json(['ok' => false, 'error' => $e->getMessage()], 400);
    }
}

header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex');
$loggedIn = $db && lic_admin();
?><!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>Lizenzen · Wunsch-Fabrik Software</title>
<link rel="icon" href="../img/favicon.svg" type="image/svg+xml">
<style>
:root{--bg:#0b0c0d;--pan:#15171a;--pan2:#1c1f23;--line:#2a2e33;--tx:#e9e6df;--mut:#9a9890;--hot:#ff6a1a;--ok:#5fb37a;--bad:#e0553d;--stk:#5f7a64;--frs:#2f6fb0;--lsr:#d4571f}
*{box-sizing:border-box}html,body{margin:0;background:var(--bg);color:var(--tx);font:15px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
a{color:var(--hot)}button,input,select,textarea{font:inherit;color:inherit}
header{display:flex;align-items:center;gap:14px;padding:14px 22px;border-bottom:1px solid var(--line);position:sticky;top:0;background:rgba(11,12,13,.92);backdrop-filter:blur(8px);z-index:5}
.logo{display:flex;gap:4px}.logo i{width:7px;height:22px;border-radius:2px;display:block}.logo .a{background:var(--stk)}.logo .b{background:var(--frs)}.logo .c{background:var(--lsr)}
header b{font-size:17px;letter-spacing:.02em}header .sp{flex:1}header small{color:var(--mut)}
main{max-width:1180px;margin:0 auto;padding:22px}
.row{display:flex;gap:12px;flex-wrap:wrap;align-items:center}
.card{background:var(--pan);border:1px solid var(--line);border-radius:12px;padding:18px;margin-bottom:18px}
h2{font-size:15px;text-transform:uppercase;letter-spacing:.08em;color:var(--mut);margin:0 0 12px}
input,select,textarea{background:var(--pan2);border:1px solid var(--line);border-radius:8px;padding:9px 11px;min-width:0}
input:focus,select:focus,textarea:focus{outline:2px solid var(--hot);outline-offset:-1px}
label{display:flex;flex-direction:column;gap:4px;font-size:13px;color:var(--mut)}
label.chk{flex-direction:row;align-items:center;gap:8px;color:var(--tx)}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px}
.btn{background:var(--pan2);border:1px solid var(--line);border-radius:8px;padding:9px 15px;cursor:pointer;white-space:nowrap}
.btn:hover{border-color:var(--mut)}.btn.pri{background:var(--hot);border-color:var(--hot);color:#160800;font-weight:600}
.btn.bad{color:var(--bad)}.btn.sm{padding:5px 10px;font-size:13px}
table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:9px 8px;border-bottom:1px solid var(--line);vertical-align:top}
th{font-size:12px;color:var(--mut);text-transform:uppercase;letter-spacing:.06em;font-weight:500}
tr.l{cursor:pointer}tr.l:hover td{background:var(--pan2)}
.key{font-family:ui-monospace,Consolas,monospace;letter-spacing:.03em;white-space:nowrap}
.tag{display:inline-block;padding:2px 8px;border-radius:20px;font-size:12px;font-weight:600;color:#fff}
.tag.stick{background:var(--stk)}.tag.fraes{background:var(--frs)}.tag.laser{background:var(--lsr)}
.st-ok{color:var(--ok)}.st-bad{color:var(--bad)}.mut{color:var(--mut)}
.stats{display:flex;gap:12px;flex-wrap:wrap;margin-bottom:18px}.stat{background:var(--pan);border:1px solid var(--line);border-radius:12px;padding:12px 18px;min-width:150px}
.stat b{font-size:26px;display:block}
dialog{background:var(--pan);color:var(--tx);border:1px solid var(--line);border-radius:14px;max-width:760px;width:calc(100% - 24px);padding:0}
dialog::backdrop{background:rgba(0,0,0,.6)}dialog .in{padding:22px}dialog h3{margin:0 0 4px;font-size:20px}
pre{background:var(--pan2);border:1px solid var(--line);border-radius:8px;padding:10px;white-space:pre-wrap;word-break:break-all;font-size:12px;margin:0}
.toast{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);background:var(--pan2);border:1px solid var(--line);padding:10px 18px;border-radius:10px;opacity:0;transition:.25s;pointer-events:none;z-index:20}
.toast.on{opacity:1}.toast.err{border-color:var(--bad)}
.new{background:#1f1a12;border:1px solid var(--hot);border-radius:10px;padding:14px;margin-top:14px}
.login{max-width:380px;margin:12vh auto}
@media(max-width:700px){.hide-m{display:none}main{padding:14px}}
</style>
</head>
<body>
<header><span class="logo"><i class="a"></i><i class="b"></i><i class="c"></i></span><b>Lizenzen</b><span class="mut">StickStudio · FräsStudio · LaserStudio</span><span class="sp"></span><small id="me"></small></header>
<main>
<?php if (!$db): ?>
  <div class="card login"><h2>Fehler</h2><p>Die Datenbank des Shops ist nicht erreichbar.</p></div>
<?php elseif (!$loggedIn): ?>
  <form class="card login" id="login">
    <h2>Anmelden</h2>
    <p class="mut">Mit dem Admin-Zugang des Shops (nur Inhaber).</p>
    <div style="display:grid;gap:10px">
      <label>Benutzername<input name="username" autocomplete="username" required></label>
      <label>Passwort<input name="password" type="password" autocomplete="current-password" required></label>
      <button class="btn pri">Anmelden</button>
      <p id="lerr" class="st-bad" style="margin:0"></p>
    </div>
  </form>
  <script>
  document.getElementById('login').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target); fd.append('action', 'login');
    try {
      const r = await fetch('/admin_api.php', { method: 'POST', body: fd, credentials: 'same-origin' }).then((r) => r.json());
      if (r.ok) location.reload(); else document.getElementById('lerr').textContent = r.error || 'Anmeldung fehlgeschlagen';
    } catch (err) { document.getElementById('lerr').textContent = 'Anmeldung fehlgeschlagen'; }
  };
  </script>
<?php else: ?>
  <div class="stats" id="stats"></div>

  <div class="card">
    <div class="row" style="margin-bottom:10px"><h2 style="margin:0;flex:1">Downloads &amp; Installationen</h2>
      <select id="udays"><option value="7">letzte 7 Tage</option><option value="30" selected>letzte 30 Tage</option><option value="365">letztes Jahr</option><option value="0">gesamt</option></select></div>
    <p class="mut" style="margin-top:-4px">Downloads = Klicks auf „herunterladen“ auf der Website (Land vom Browser geschätzt, ohne IP-Adresse). Installationen = verschiedene Rechner, auf denen das Programm gestartet wurde (Testversion, gekauft oder Browser-Version). „Gekaufte Geräte benutzt“ = Geräte mit Lizenz, die sich im Zeitraum beim Lizenzserver gemeldet haben.</p>
    <div id="usage"></div>
  </div>

  <div class="card">
    <h2>Bestellungen von der Verkaufsseite</h2>
    <p class="mut" style="margin-top:-4px">Rechnung an den Kunden schicken. Wenn bezahlt ist: „Bezahlt – Schlüssel senden“. Die Lizenz wird angelegt und der Schlüssel per E-Mail verschickt.</p>
    <div style="overflow:auto"><table><thead><tr><th>Nr.</th><th>Programm</th><th>Kunde</th><th class="hide-m">Rechnungsadresse</th><th>Status</th></tr></thead><tbody id="orders"></tbody></table></div>
  </div>

  <div class="card">
    <div class="row" style="margin-bottom:10px"><h2 style="margin:0;flex:1">Sicherheitshinweise bestätigt</h2><input id="aq" placeholder="Suchen: Schlüssel, Gerät, IP" style="flex:1;min-width:220px"></div>
    <p class="mut" style="margin-top:-4px">Nachweis: Jede Bestätigung der Sicherheits- und Haftungshinweise vor dem Maschinenbetrieb, mit Zeitpunkt, Programmversion, Fassung der Hinweise, Lizenz bzw. Gerät und IP-Adresse.</p>
    <div style="overflow:auto;max-height:420px"><table><thead><tr><th>Zeitpunkt</th><th>Programm</th><th>Lizenz / Gerät</th><th class="hide-m">Fassung</th><th class="hide-m">Nicht mehr zeigen</th><th class="hide-m">IP</th></tr></thead><tbody id="acks"></tbody></table></div>
  </div>

  <div class="card">
    <h2>Neue Lizenz</h2>
    <form id="nf">
      <div class="grid">
        <label>Programm<select name="product"><option value="stick">StickStudio</option><option value="fraes">FräsStudio</option><option value="laser">LaserStudio</option></select></label>
        <label>Name<input name="name" placeholder="Käufer"></label>
        <label>E-Mail<input name="email" type="email" placeholder="kunde@…"></label>
        <label>Sprache<select name="lang"><option value="de">Deutsch</option><option value="en">English</option><option value="da">Dansk</option></select></label>
        <label>Geräte<input name="max" type="number" min="1" max="50" value="2"></label>
        <label>Anzahl<input name="count" type="number" min="1" max="20" value="1"></label>
        <label>Bestellung / Rechnung<input name="order" placeholder="optional"></label>
        <label>Notiz<input name="note" placeholder="optional"></label>
      </div>
      <div class="row" style="margin-top:12px">
        <label class="chk"><input type="checkbox" name="mail" checked> Schlüssel per E-Mail an den Käufer schicken</label>
        <span class="sp" style="flex:1"></span>
        <button class="btn pri">Lizenz erstellen</button>
      </div>
    </form>
    <div id="made"></div>
  </div>

  <div class="card">
    <div class="row" style="margin-bottom:10px"><h2 style="margin:0;flex:1">Alle Lizenzen</h2><input id="q" placeholder="Suchen: Schlüssel, Name, E-Mail, Bestellung" style="flex:1;min-width:220px"></div>
    <div style="overflow:auto"><table><thead><tr><th>Schlüssel</th><th>Programm</th><th>Käufer</th><th class="hide-m">Geräte</th><th class="hide-m">Updates bis</th><th>Status</th></tr></thead><tbody id="list"></tbody></table></div>
  </div>

  <details class="card" id="setup">
    <summary style="cursor:pointer"><h2 style="display:inline">Technik / Einrichtung</h2> <span class="mut">– nichts zu tun, nur für Technik</span></summary>
    <p>Adresse für die Programme (<code>licenseServer</code> in <code>desktop/settings.json</code>):</p>
    <pre id="srv"></pre>
    <p>Öffentlicher Schlüssel (<code>desktop/license-public.pem</code>, auch unter <a href="pubkey.php" target="_blank">pubkey.php</a>):</p>
    <pre id="pem"></pre>
    <details style="margin-top:14px"><summary>Stripe (automatisch bei Kauf, Sperre bei Rückbuchung)</summary>
      <p class="mut">Webhook-Adresse: <span class="key" id="wh"></span> – Ereignisse <b>checkout.session.completed</b>, <b>checkout.session.async_payment_succeeded</b>, <b>charge.refunded</b>, <b>charge.dispute.created</b>, <b>charge.dispute.closed</b>.</p>
      <form id="sf" class="grid">
        <label>Signing secret (whsec_…)<input name="st_secret" type="password" placeholder="(unverändert)"></label>
        <label>Kauf-Zahlungslinks (plink_…:programm, …)<input name="st_links" placeholder="plink_1:stick,plink_2:fraes,plink_3:laser"></label>
        <label>Verlängerungs-Zahlungslinks<input name="st_renew_links" placeholder="plink_4:stick,…"></label>
        <button class="btn" style="align-self:end">Speichern</button>
      </form>
    </details>
    <details style="margin-top:10px"><summary>Protokoll</summary><div id="log" style="max-height:320px;overflow:auto;margin-top:8px"></div></details>
  </details>

  <dialog id="dlg"><div class="in" id="dlgin"></div></dialog>
  <div class="toast" id="toast"></div>

  <script>
  const P = { stick: 'StickStudio', fraes: 'FräsStudio', laser: 'LaserStudio' };
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const day = (ms) => ms ? new Date(+ms).toLocaleDateString('de-DE') : '–';
  const dt = (ms) => ms ? new Date(+ms).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' }) : '–';
  const iso = (ms) => ms ? new Date(+ms).toISOString().slice(0, 10) : '';
  function toast(t, err) { const e = $('#toast'); e.textContent = t; e.className = 'toast on' + (err ? ' err' : ''); clearTimeout(e._t); e._t = setTimeout(() => e.className = 'toast', 2600); }
  async function api(a, body = {}) {
    const r = await fetch('admin.php?a=' + a, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), credentials: 'same-origin' });
    const d = await r.json().catch(() => ({ ok: false, error: 'Antwort ungültig' }));
    if (d.auth === false) location.reload();
    if (!d.ok) throw new Error(d.error || 'Fehler');
    return d;
  }
  const copy = (t) => navigator.clipboard.writeText(t).then(() => toast('Kopiert'));
  const status = (l) => +l.revoked ? '<span class="st-bad">gesperrt</span>' : (+l.updates_until < Date.now() ? '<span class="mut">aktiv · Updates abgelaufen</span>' : '<span class="st-ok">aktiv</span>');

  async function load() {
    const d = await api('list', { q: $('#q').value });
    $('#me').textContent = d.me ? 'angemeldet: ' + d.me : '';
    const by = Object.fromEntries(d.stats.map((s) => [s.product, s]));
    $('#stats').innerHTML = Object.keys(P).map((p) => `<div class="stat"><span class="tag ${p}">${P[p]}</span><b>${by[p] ? by[p].active : 0}</b><span class="mut">aktive Lizenzen</span></div>`).join('');
    $('#list').innerHTML = d.rows.map((l) => `<tr class="l" data-id="${l.id}"><td class="key">${esc(l.lkey)}</td><td><span class="tag ${l.product}">${P[l.product]}</span></td>
      <td>${esc(l.name || '')}<br><span class="mut">${esc(l.email || '')}</span></td><td class="hide-m">${l.used} / ${l.max_devices}</td><td class="hide-m">${day(l.updates_until)}</td><td>${status(l)}</td></tr>`).join('')
      || '<tr><td colspan="6" class="mut">Noch keine Lizenzen.</td></tr>';
  }
  const onr = (o) => 'WF-' + new Date(+o.created).getFullYear() + '-' + String(o.id).padStart(4, '0');
  async function orders() {
    const d = await api('orders');
    $('#orders').innerHTML = d.rows.map((o) => `<tr><td class="key" style="white-space:nowrap">${onr(o)}<br><span class="mut">${dt(o.created)}</span></td>
      <td><span class="tag ${o.product}">${P[o.product]}</span><br><b>${esc(o.price)}</b></td>
      <td>${esc(o.name)}${o.company ? '<br>' + esc(o.company) : ''}<br><a href="mailto:${esc(o.email)}?subject=${encodeURIComponent('Rechnung ' + onr(o))}">${esc(o.email)}</a>${o.vat ? '<br><span class="mut">USt/CVR: ' + esc(o.vat) + '</span>' : ''}</td>
      <td class="hide-m" style="white-space:pre-line">${esc(o.address)}${o.country ? '\n' + esc(o.country) : ''}</td>
      <td>${+o.done ? `<span class="st-ok">bezahlt · Schlüssel gesendet</span><br><span class="key mut">${esc(o.lkey || '')}</span>`
        : `<button class="btn sm pri" data-paid="${o.id}">Bezahlt – Schlüssel senden</button> <button class="btn sm" data-odel="${o.id}">Löschen</button>`}</td></tr>`).join('')
      || '<tr><td colspan="5" class="mut">Noch keine Bestellungen.</td></tr>';
  }
  $('#orders').onclick = async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    try {
      if (b.dataset.paid) { if (!confirm('Zahlung erhalten? Dann wird die Lizenz angelegt und der Schlüssel an den Kunden geschickt.')) return; b.disabled = true; const d = await api('order_paid', { id: +b.dataset.paid }); toast('Schlüssel gesendet: ' + d.lic.lkey); load(); }
      if (b.dataset.odel) { if (!confirm('Bestellung löschen?')) return; await api('order_delete', { id: +b.dataset.odel }); toast('Gelöscht'); }
      orders();
    } catch (err) { toast(err.message, true); b.disabled = false; }
  };
  orders().catch((e) => toast(e.message, true));
  async function usage() {
    const d = await api('usage', { days: +$('#udays').value });
    const by = (rows) => Object.fromEntries(rows.map((r) => [r.product, r]));
    const dl = by(d.downloads), ins = by(d.installs), used = by(d.used);
    let rn = null; try { rn = new Intl.DisplayNames(['de'], { type: 'region' }); } catch (e) { /* */ }
    const cn = (c) => !c ? 'unbekannt' : (rn ? rn.of(c) : c);
    const OS = { win: 'Windows', mac: 'Mac', linux: 'Linux', '': 'unbekannt' };
    const bar = (rows, label, total) => rows.map((r) => `<div class="row" style="gap:8px;margin:3px 0"><span style="width:150px">${esc(label(r))}</span>
      <span style="flex:1;background:var(--pan2);border-radius:4px;height:10px"><i style="display:block;height:10px;border-radius:4px;background:var(--hot);width:${total ? Math.max(2, Math.round(r.n * 100 / total)) : 0}%"></i></span><b style="width:48px;text-align:right">${r.n}</b></div>`).join('') || '<span class="mut">noch keine</span>';
    const tot = d.downloads.reduce((a, r) => a + +r.n, 0);
    $('#usage').innerHTML = `<div class="stats">${Object.keys(P).map((p) => `<div class="stat"><span class="tag ${p}">${P[p]}</span><b>${dl[p] ? dl[p].n : 0}</b><span class="mut">Downloads</span><br>
      <b>${ins[p] ? ins[p].n : 0}</b><span class="mut">Installationen</span><br><span class="mut" style="font-size:12px">${ins[p] ? `${ins[p].trial} Test · ${ins[p].licensed} gekauft${+ins[p].web ? ' · ' + ins[p].web + ' Browser' : ''}` : ''}</span><br>
      <b>${used[p] ? used[p].n : 0}</b><span class="mut">gekaufte Geräte benutzt</span></div>`).join('')}</div>
      <div class="row" style="align-items:flex-start;gap:28px;flex-wrap:wrap"><div style="flex:1;min-width:260px"><h3 style="margin:0 0 6px">Downloads nach Land</h3>${bar(d.countries, (r) => cn(r.country), tot)}</div>
      <div style="flex:1;min-width:260px"><h3 style="margin:0 0 6px">Downloads nach System</h3>${bar(d.os, (r) => OS[r.os] || r.os, tot)}
      <h3 style="margin:14px 0 6px">Installationen nach Programmsprache</h3>${bar(d.installLang, (r) => ({ de: 'Deutsch', en: 'Englisch', da: 'Dänisch' }[r.lang] || r.lang || 'unbekannt'), d.installLang.reduce((a, r) => a + +r.n, 0))}</div></div>`;
  }
  $('#udays').onchange = () => usage().catch((e) => toast(e.message, true));
  usage().catch((e) => toast(e.message, true));
  async function acks() {
    const d = await api('acks', { q: $('#aq').value });
    $('#acks').innerHTML = d.rows.map((a) => `<tr><td style="white-space:nowrap">${dt(a.at)}</td><td><span class="tag ${a.product}">${P[a.product] || esc(a.product)}</span><br><span class="mut">${esc(a.version)} · ${esc(a.lang)}</span></td>
      <td>${a.lkey ? `<span class="key">${esc(a.lkey)}</span>` : `<span class="mut">${esc(a.status === 'web' ? 'Browser-Version' : 'Testversion')}</span>`}<br><span class="mut key" style="font-size:11px">${esc((a.machine || a.install).slice(0, 16))}…</span></td>
      <td class="hide-m">${esc(a.text_version)}</td><td class="hide-m">${+a.dont_show ? 'ja' : 'nein'}</td><td class="hide-m mut">${esc(a.ip)}</td></tr>`).join('')
      || '<tr><td colspan="6" class="mut">Noch keine Bestätigungen.</td></tr>';
  }
  let aqt; $('#aq').oninput = () => { clearTimeout(aqt); aqt = setTimeout(acks, 250); };
  acks().catch((e) => toast(e.message, true));
  let qt; $('#q').oninput = () => { clearTimeout(qt); qt = setTimeout(load, 250); };
  $('#list').onclick = (e) => { const tr = e.target.closest('tr[data-id]'); if (tr) open(+tr.dataset.id); };

  $('#nf').onsubmit = async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target)); f.mail = !!e.target.mail.checked;
    try {
      const d = await api('create', f);
      $('#made').innerHTML = `<div class="new"><b>${d.created.length === 1 ? 'Lizenz erstellt' : d.created.length + ' Lizenzen erstellt'}</b>` + d.created.map((l) =>
        `<div class="row" style="margin-top:8px"><span class="key" style="font-size:18px">${esc(l.lkey)}</span><button class="btn sm" data-copy="${esc(l.lkey)}">Kopieren</button>
         ${l.mailed === true ? '<span class="st-ok">E-Mail verschickt</span>' : l.mailed === false ? '<span class="st-bad">E-Mail nicht verschickt</span>' : ''}</div>`).join('') + '</div>';
      e.target.reset(); load();
    } catch (err) { toast(err.message, true); }
  };
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-copy]'); if (b) copy(b.dataset.copy); });

  async function open(id) {
    const d = await api('get', { id });
    render(d.lic, d.devices);
    $('#dlg').showModal();
  }
  function render(l, devs) {
    $('#dlgin').innerHTML = `
      <div class="row"><h3 class="key" style="flex:1">${esc(l.lkey)}</h3><button class="btn sm" data-copy="${esc(l.lkey)}">Kopieren</button><button class="btn sm" id="x">Schließen</button></div>
      <p><span class="tag ${l.product}">${P[l.product]}</span> &nbsp; ${status(l)} &nbsp; <span class="mut">erstellt ${dt(l.created)}${l.order_id ? ' · Bestellung ' + esc(l.order_id) : ''}</span></p>
      <form id="ef" class="grid">
        <label>Name<input name="name" value="${esc(l.name)}"></label>
        <label>E-Mail<input name="email" type="email" value="${esc(l.email)}"></label>
        <label>Sprache<select name="lang">${['de', 'en', 'da'].map((x) => `<option ${l.lang === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
        <label>Geräte erlaubt<input name="max" type="number" min="1" max="50" value="${l.max_devices}"></label>
        <label>Updates bis<input name="updatesUntil" type="date" value="${iso(l.updates_until)}"></label>
        <label style="grid-column:1/-1">Notiz<textarea name="note" rows="2">${esc(l.note || '')}</textarea></label>
      </form>
      <div class="row" style="margin:12px 0 18px">
        <button class="btn pri" id="save">Speichern</button>
        <button class="btn" id="year">+1 Jahr Updates</button>
        <button class="btn" id="mail">Schlüssel per E-Mail schicken</button>
        <button class="btn ${+l.revoked ? '' : 'bad'}" id="rev">${+l.revoked ? 'Entsperren' : 'Sperren'}</button>
      </div>
      <h2>Geräte (${devs.length} / ${l.max_devices})</h2>
      <table><tbody>${devs.map((d) => `<tr><td>${esc(d.label || 'Gerät')}<br><span class="mut key" style="font-size:11px">${esc(d.machine.slice(0, 16))}…</span></td>
        <td class="mut">v${esc(d.version || '?')}<br>zuletzt ${dt(d.last)}</td><td style="text-align:right"><button class="btn sm" data-rm="${d.id}">Freigeben</button></td></tr>`).join('')
        || '<tr><td class="mut">Noch auf keinem Gerät aktiviert.</td></tr>'}</tbody></table>
      ${devs.length ? '<button class="btn sm" id="reset" style="margin-top:8px">Alle Geräte freigeben</button>' : ''}
      <h2 style="margin-top:20px">Offline-Freischaltung</h2>
      <p class="mut" style="margin-top:0">Für einen Rechner ohne Internet: Gerätecode aus dem Programm („Lizenz“ → „Offline“) eintragen, Code zurückgeben.</p>
      <div class="row"><input id="om" placeholder="Gerätecode" style="flex:2;min-width:200px"><input id="od" type="number" value="365" min="1" max="3650" style="width:90px" title="Tage"><button class="btn" id="og">Code erzeugen</button></div>
      <div id="oc" style="margin-top:8px"></div>
      <div class="row" style="margin-top:22px;justify-content:flex-end"><button class="btn sm bad" id="del">Lizenz löschen</button></div>`;
    const up = async (extra) => {
      try {
        const f = Object.fromEntries(new FormData($('#ef')));
        const d = await api('update', { id: l.id, ...f, ...extra });
        render(d.lic, d.devices); load(); toast('Gespeichert');
      } catch (err) { toast(err.message, true); }
    };
    $('#x').onclick = () => $('#dlg').close();
    $('#save').onclick = () => up({});
    $('#year').onclick = () => up({ addYear: true, updatesUntil: '' });
    $('#rev').onclick = () => { if (+l.revoked || confirm('Lizenz sperren? Das Programm hört beim nächsten Abgleich auf zu laufen.')) up({ revoked: !+l.revoked }); };
    $('#mail').onclick = async () => { try { await api('mail', { id: l.id }); toast('E-Mail verschickt'); } catch (err) { toast(err.message, true); } };
    $('#dlgin').querySelectorAll('[data-rm]').forEach((b) => b.onclick = () => up({ removeDevice: +b.dataset.rm }));
    if ($('#reset')) $('#reset').onclick = () => confirm('Alle Geräte freigeben?') && up({ resetDevices: true });
    $('#og').onclick = async () => {
      try { const d = await api('offline', { id: l.id, machine: $('#om').value, days: +$('#od').value });
        $('#oc').innerHTML = `<pre>${esc(d.code)}</pre><button class="btn sm" data-copy="${esc(d.code)}" style="margin-top:6px">Code kopieren</button>`;
      } catch (err) { toast(err.message, true); }
    };
    $('#del').onclick = async () => {
      if (!confirm('Lizenz ' + l.lkey + ' endgültig löschen? (Sperren ist meist besser.)')) return;
      try { await api('delete', { id: l.id }); $('#dlg').close(); load(); toast('Gelöscht'); } catch (err) { toast(err.message, true); }
    };
  }

  async function settings(body = {}) {
    const d = await api('settings', body);
    $('#pem').textContent = d.pem;
    $('#srv').textContent = location.origin + location.pathname.replace(/[^/]*$/, '').replace(/\/$/, '');
    $('#wh').textContent = location.origin + location.pathname.replace(/[^/]*$/, '') + 'webhook.php';
    const f = $('#sf'); f.st_secret.placeholder = d.st_secret_set ? '(gespeichert – leer lassen = unverändert)' : 'noch nicht eingetragen';
    f.st_links.value = d.st_links; f.st_renew_links.value = d.st_renew_links;
    $('#log').innerHTML = '<table>' + d.log.map((x) => `<tr><td class="mut" style="white-space:nowrap">${dt(x.at)}</td><td>${esc(x.what)}</td><td>${esc(x.info)}</td></tr>`).join('') + '</table>';
  }
  $('#sf').onsubmit = async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target)); if (!f.st_secret) delete f.st_secret;
    try { await settings(f); toast('Gespeichert'); } catch (err) { toast(err.message, true); }
  };
  load().catch((e) => toast(e.message, true));
  settings().catch((e) => toast(e.message, true));
  </script>
<?php endif; ?>
</main>
</body>
</html>
