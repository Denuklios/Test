<?php
declare(strict_types=1);
require_once __DIR__ . '/../inc/grosshandel.php';
$db = gh_db();
$tab = (string)($_GET['tab'] ?? 'meine');
if (!in_array($tab, ['meine', 'liste', 'profil'], true)) $tab = 'meine';
$now = date('c');

function gh_get(PDO $db, int $id): ?array {
    $st = $db->prepare('SELECT * FROM gh_suppliers WHERE id = ?'); $st->execute([$id]);
    return $st->fetch() ?: null;
}
function gh_insert(PDO $db, array $r): int {
    if ($r['catalog_key'] !== '') {
        $st = $db->prepare('SELECT id FROM gh_suppliers WHERE catalog_key = ?'); $st->execute([$r['catalog_key']]);
        if ($id = (int)$st->fetchColumn()) return $id;
    }
    $host = preg_replace('/^www\./', '', (string)parse_url($r['url'], PHP_URL_HOST));
    if ($host !== '') foreach ($db->query('SELECT id, url FROM gh_suppliers') as $x)
        if (preg_replace('/^www\./', '', (string)parse_url($x['url'], PHP_URL_HOST)) === $host) return (int)$x['id'];
    $db->prepare('INSERT INTO gh_suppliers (name, url, country, what, reg_url, email, catalog_key, created, updated) VALUES (?,?,?,?,?,?,?,?,?)')
       ->execute([$r['name'], $r['url'], $r['country'], $r['what'], $r['reg_url'], $r['email'], $r['catalog_key'], date('c'), date('c')]);
    return (int)$db->lastInsertId();
}
/* Anfrage per E-Mail – true, wenn der Server die Mail angenommen hat */
function gh_send(array $s, string $lang): bool {
    $p = gh_profile();
    if (!filter_var($s['email'], FILTER_VALIDATE_EMAIL) || !filter_var($p['email'], FILTER_VALIDATE_EMAIL)) return false;
    [$subj, $body] = gh_mail_text($p, $s, $lang);
    $head = "Content-Type: text/plain; charset=utf-8\r\nFrom: " . preg_replace('/[\r\n<>"]/', '', $p['company']) . ' <' . $p['email'] . ">\r\nReply-To: " . $p['email'] . "\r\nBcc: " . $p['email'];
    return @mail($s['email'], '=?UTF-8?B?' . base64_encode($subj) . '?=', $body, $head);
}
function gh_mailto(array $s, string $lang): string {
    [$subj, $body] = gh_mail_text(gh_profile(), $s, $lang);
    return 'mailto:' . rawurlencode($s['email']) . '?subject=' . rawurlencode($subj) . '&body=' . rawurlencode($body);
}

/* ---------- Aktionen ---------- */
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    csrf_check();
    $act = (string)($_POST['act'] ?? '');
    $id = (int)($_POST['id'] ?? 0);
    $txt = fn(string $k, int $max = 200) => mb_substr(trim((string)($_POST[$k] ?? '')), 0, $max);

    if ($act === 'profil') {
        foreach (['gh_contact' => 80, 'gh_company' => 120, 'gh_country' => 40, 'gh_website' => 200] as $k => $m) set_setting($k, $txt($k, $m));
        foreach (['da', 'de', 'en'] as $l) set_setting('gh_about_' . $l, $txt('gh_about_' . $l, 1200));
        flash('Firmendaten gespeichert.');
        redirect('grosshaendler&tab=profil');
    }
    if ($act === 'analyse') {
        $url = $txt('url', 300);
        if ($url === '') redirect('grosshaendler');
        $_SESSION['gh_analyse'] = gh_analyze($url) + ['input' => $url];
        redirect('grosshaendler#analyse');
    }
    if ($act === 'add_analyse') {
        $a = $_SESSION['gh_analyse'] ?? null;
        unset($_SESSION['gh_analyse']);
        if (!$a || empty($a['ok'])) redirect('grosshaendler');
        $id = gh_insert($db, ['name' => $txt('name', 80) ?: $a['name'], 'url' => $a['url'], 'country' => $txt('country', 2), 'what' => $txt('what', 300),
            'reg_url' => $txt('reg_url', 500), 'email' => strtolower($txt('email', 120)), 'catalog_key' => '']);
        flash('Großhändler übernommen.');
        redirect('grosshaendler#gh' . $id);
    }
    if ($act === 'add_catalog') {
        $n = 0; $cat = gh_catalog();
        foreach ((array)($_POST['keys'] ?? []) as $k) {
            if (!isset($cat[$k])) continue;
            [$name, $country, , $what, $url, $reg, $mail] = $cat[$k];
            gh_insert($db, ['name' => $name, 'url' => $url, 'country' => $country, 'what' => $what, 'reg_url' => $reg, 'email' => $mail, 'catalog_key' => $k]);
            $n++;
        }
        flash($n ? $n . ' Großhändler auf deine Liste gesetzt – noch nichts angefragt.' : 'Bitte mindestens einen Großhändler ankreuzen.', $n ? 'ok' : 'err');
        redirect($n ? 'grosshaendler' : 'grosshaendler&tab=liste');
    }
    if ($act === 'mail' || $act === 'mail_all') {
        $miss = gh_profile_missing(gh_profile());
        if ($miss) { flash('Erst die Firmendaten vervollständigen: ' . implode(', ', $miss) . '.', 'err'); redirect('grosshaendler&tab=profil'); }
        $rows = $act === 'mail' ? array_filter([gh_get($db, $id)])
            : $db->query("SELECT * FROM gh_suppliers WHERE status = 'neu' AND email <> ''")->fetchAll();
        $ok = 0; $bad = [];
        foreach ($rows as $s) {
            $lang = $act === 'mail' && isset(GH_LANGS[$_POST['lang'] ?? '']) ? $_POST['lang'] : gh_lang_for($s['country']);
            if (gh_send($s, $lang)) {
                $db->prepare("UPDATE gh_suppliers SET status = 'angefragt', requested = ?, updated = ?, note = TRIM(note || ?) WHERE id = ?")
                   ->execute([$now, $now, "\n" . date('d.m.Y') . ': Anfrage per E-Mail an ' . $s['email'] . ' (' . GH_LANGS[$lang] . ')', $s['id']]);
                $ok++;
            } else $bad[] = $s['name'];
        }
        if ($bad) flash(($ok ? $ok . ' Anfrage(n) verschickt. ' : '') . 'Nicht verschickt: ' . implode(', ', $bad) . ' – der Server hat die Mail abgelehnt. Bitte über „Im Mailprogramm öffnen“ senden.', 'err');
        else flash($ok ? $ok . ' Anfrage(n) verschickt. Eine Kopie geht als Blindkopie an eure eigene Adresse.' : 'Keine offenen Großhändler mit E-Mail-Adresse.', $ok ? 'ok' : 'err');
        redirect('grosshaendler' . ($act === 'mail' ? '#gh' . $id : ''));
    }
    if ($act === 'sent') {     // Online-Formular wurde abgeschickt
        $db->prepare("UPDATE gh_suppliers SET status = 'angefragt', requested = ?, updated = ?, note = TRIM(note || ?) WHERE id = ? AND status = 'neu'")
           ->execute([$now, $now, "\n" . date('d.m.Y') . ': Online-Formular abgeschickt', $id]);
        flash('Als angefragt vermerkt.');
        redirect('grosshaendler#gh' . $id);
    }
    if ($act === 'save' && ($s = gh_get($db, $id))) {
        $st = isset(GH_STATUS[$_POST['status'] ?? '']) ? $_POST['status'] : $s['status'];
        $email = strtolower($txt('email', 120));
        if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) { flash('Die E-Mail-Adresse ist nicht gültig.', 'err'); redirect('grosshaendler#gh' . $id); }
        $reg = $txt('reg_url', 500);
        if ($reg !== '' && !preg_match('#^https?://#i', $reg)) $reg = 'https://' . $reg;
        $db->prepare('UPDATE gh_suppliers SET name = ?, status = ?, customer_no = ?, email = ?, reg_url = ?, note = ?, requested = CASE WHEN ? = \'angefragt\' AND requested = \'\' THEN ? ELSE requested END, updated = ? WHERE id = ?')
           ->execute([$txt('name', 80) ?: $s['name'], $st, $txt('customer_no', 80), $email, $reg, $txt('note', 3000), $st, $now, $now, $id]);
        flash('Gespeichert.');
        redirect('grosshaendler#gh' . $id);
    }
    if ($act === 'recheck' && ($s = gh_get($db, $id))) {
        $a = gh_analyze($s['url']);
        if (!$a['ok']) { flash('Seite nicht erreichbar: ' . $a['error'], 'err'); redirect('grosshaendler#gh' . $id); }
        $reg = $s['reg_url'] ?: ($a['reg'][0]['url'] ?? '');
        $mail = $s['email'] ?: ($a['emails'][0] ?? '');
        $db->prepare('UPDATE gh_suppliers SET reg_url = ?, email = ?, what = CASE WHEN what = \'\' THEN ? ELSE what END, updated = ? WHERE id = ?')->execute([$reg, $mail, $a['desc'], $now, $id]);
        flash(($reg !== $s['reg_url'] || $mail !== $s['email']) ? 'Neu gefunden: ' . trim(($reg !== $s['reg_url'] ? 'Händlerseite ' : '') . ($mail !== $s['email'] ? 'E-Mail ' . $mail : '')) : 'Nichts Neues gefunden.');
        redirect('grosshaendler#gh' . $id);
    }
    if ($act === 'delete') {
        $db->prepare('DELETE FROM gh_suppliers WHERE id = ?')->execute([$id]);
        flash('Entfernt.');
        redirect('grosshaendler');
    }
    if ($act === 'clear') { unset($_SESSION['gh_analyse']); redirect('grosshaendler'); }
    redirect('grosshaendler');
}

/* ---------- Anzeige ---------- */
$p = gh_profile();
$missing = gh_profile_missing($p);
$mine = $db->query("SELECT * FROM gh_suppliers ORDER BY CASE status WHEN 'neu' THEN 0 WHEN 'angefragt' THEN 1 WHEN 'aktiv' THEN 2 ELSE 3 END, name COLLATE NOCASE")->fetchAll();
$taken = array_column($mine, 'id', 'catalog_key');
$openMail = count(array_filter($mine, fn($s) => $s['status'] === 'neu' && $s['email'] !== ''));

page_start('grosshaendler', 'Großhändler');
?>
<style>
.gh-tabs { display: flex; gap: 6px; flex-wrap: wrap; margin: 0 0 16px; }
.gh-tabs a { padding: 8px 16px; border-radius: 999px; border: 1px solid var(--line); text-decoration: none; color: inherit; font-weight: 700; }
.gh-tabs a.on { background: var(--red); border-color: var(--red); color: #fff; }
.gh-item { display: grid; gap: 8px; }
.gh-item h3 { margin: 0; font-size: 1.1rem; display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.gh-item details > summary { cursor: pointer; font-weight: 700; color: var(--red); }
.gh-item details .form { margin-top: 10px; }
.gh-list .gh-pick { display: grid; grid-template-columns: auto 1fr; gap: 8px 12px; align-items: start; padding: 12px 0; border-top: 1px solid var(--line); }
.gh-list .gh-pick > input { margin-top: 5px; width: 22px; height: 22px; }
.gh-list .gh-pick > label { cursor: pointer; display: block; margin: 0; font-weight: normal; }
.gh-list .gh-meta { grid-column: 2; }
.gh-list .gh-pick[hidden] { display: none; }
.gh-count { font-weight: 700; margin: 4px 0 0; scroll-margin-top: 90px; }
.gh-filter { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 8px; }
.gh-filter button { border: 1px solid var(--line); background: var(--card); border-radius: 999px; padding: 6px 12px; cursor: pointer; font: inherit; }
.gh-filter button.on { background: var(--gold); color: #fff; border-color: var(--gold); }
.gh-bm { display: inline-block; padding: 10px 18px; border-radius: 10px; background: var(--green); color: #fff !important; font-weight: 800; text-decoration: none; cursor: grab; }
.gh-sticky { position: sticky; bottom: 0; background: var(--card); padding: 10px 0; border-top: 1px solid var(--line); }
.gh-links { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
.gh-links form.inline { display: inline-flex; gap: 6px; align-items: center; margin: 0; }
.gh-links select { width: auto; min-height: 36px; padding: 4px 8px; margin: 0; }
</style>

<nav class="gh-tabs" aria-label="Großhändler">
  <a href="./?p=grosshaendler" class="<?= $tab === 'meine' ? 'on' : '' ?>">Meine Großhändler (<?= count($mine) ?>)</a>
  <a href="./?p=grosshaendler&tab=liste" class="<?= $tab === 'liste' ? 'on' : '' ?>">Auswahlliste</a>
  <a href="./?p=grosshaendler&tab=profil" class="<?= $tab === 'profil' ? 'on' : '' ?>">Firmendaten &amp; Ausfüll-Knopf<?= $missing ? ' ⚠️' : '' ?></a>
</nav>

<?php if ($missing && $tab !== 'profil'): ?>
<div class="flash err">Für die Anmeldung fehlen noch: <strong><?= h(implode(', ', $missing)) ?></strong>. <a href="./?p=grosshaendler&tab=profil">Jetzt ergänzen</a></div>
<?php endif; ?>

<?php if ($tab === 'profil'): ?>
<form method="post" class="card form">
  <?= csrf_field() ?><input type="hidden" name="act" value="profil">
  <p class="muted">Diese Angaben stehen in jeder Anfrage und werden vom Ausfüll-Knopf in die Formulare der Großhändler eingetragen.
    Adresse, CVR, E-Mail und Telefon kommen aus <a href="./?p=kontakt">Kontakt &amp; Adresse</a>.</p>
  <fieldset><legend>Aus „Kontakt &amp; Adresse“</legend>
    <p><?= h($p['street'] ?: '– Straße fehlt –') ?>, <?= h(trim($p['zip'] . ' ' . $p['city']) ?: '– Ort fehlt –') ?><br>
       CVR: <?= h($p['cvr'] ?: '– fehlt –') ?><?= $p['vat'] ? ' · USt-IdNr./VAT: ' . h($p['vat']) : '' ?><br>
       <?= h($p['email'] ?: '– E-Mail fehlt –') ?> · <?= h($p['phone'] ?: '– Telefon fehlt –') ?></p>
  </fieldset>
  <fieldset><legend>Nur für Großhändler</legend>
    <label>Firmenname, wie er bei Großhändlern stehen soll<input name="gh_company" maxlength="120" value="<?= h(setting('gh_company')) ?>" placeholder="<?= h($p['company']) ?>"></label>
    <label>Ansprechpartner (Vor- und Nachname)<input name="gh_contact" maxlength="80" value="<?= h(setting('gh_contact')) ?>" required></label>
    <div class="row2">
      <label>Land<input name="gh_country" maxlength="40" value="<?= h(setting('gh_country')) ?>" placeholder="Danmark"></label>
      <label>Website<input name="gh_website" maxlength="200" value="<?= h(setting('gh_website')) ?>" placeholder="https://julekontor.dk"></label>
    </div>
  </fieldset>
  <fieldset><legend>Wer seid ihr? (optional – sonst steht ein Standardsatz in der Anfrage)</legend>
    <label>Dänisch<textarea name="gh_about_da" rows="3" maxlength="1200" placeholder="Vi driver Julekontor – en gammeldags julebutik …"><?= h(setting('gh_about_da')) ?></textarea></label>
    <label>Deutsch<textarea name="gh_about_de" rows="3" maxlength="1200" placeholder="Wir betreiben das Julekontor – einen nostalgischen Weihnachtsladen …"><?= h(setting('gh_about_de')) ?></textarea></label>
    <label>Englisch<textarea name="gh_about_en" rows="3" maxlength="1200" placeholder="We run Julekontor – a traditional Christmas shop …"><?= h(setting('gh_about_en')) ?></textarea></label>
  </fieldset>
  <div class="actions"><button class="btn" type="submit">Speichern</button></div>
</form>

<div class="card mt">
  <h2>Ausfüll-Knopf für Anmeldeformulare</h2>
  <p>Zieh diesen Knopf einmal in die Lesezeichenleiste deines Browsers (am PC: Strg+Umschalt+B blendet sie ein):</p>
  <p><a class="gh-bm" href="<?= h(gh_bookmarklet($p)) ?>" onclick="alert('Nicht hier klicken – in die Lesezeichenleiste ziehen. Dann auf der Anmeldeseite des Großhändlers anklicken.');return false">🎄 Julekontor ausfüllen</a></p>
  <p class="hint">Auf der Anmeldeseite eines Großhändlers auf das Lesezeichen klicken: Firma, Name, Adresse, CVR/USt-IdNr., E-Mail, Telefon und Website werden eingetragen und grün umrandet.
    Danach nur noch prüfen, Passwort und Pflicht-Häkchen setzen, „Ich bin kein Roboter“ bestätigen und absenden.
    Nach dem Ändern der Firmendaten den Knopf neu in die Leiste ziehen.</p>
  <details><summary>Am Handy oder Tablet</summary>
    <p class="hint">Ein beliebiges Lesezeichen anlegen, dann bearbeiten und als Adresse den Inhalt dieses Feldes einfügen. Auf der Anmeldeseite in die Adresszeile den Namen des Lesezeichens tippen und es antippen.</p>
    <div class="copy-row"><input readonly value="<?= h(gh_bookmarklet($p)) ?>" onclick="this.select()"><button type="button" class="btn small" onclick="var i=this.previousElementSibling;i.select();navigator.clipboard&&navigator.clipboard.writeText(i.value);this.textContent='Kopiert ✓'">Kopieren</button></div>
  </details>
</div>

<?php elseif ($tab === 'liste'): $cat = gh_catalog(); ?>
<form method="post" class="card gh-list">
  <?= csrf_field() ?><input type="hidden" name="act" value="add_catalog">
  <p class="muted">Ankreuzen, was zu euch passt, und unten auf eure Liste setzen. Angefragt wird erst, wenn ihr in „Meine Großhändler“ selbst auf „Per E-Mail anfragen“ drückt.</p>
  <div class="gh-filter" data-f="c"><button type="button" class="on" data-v="">Alle Länder</button>
    <?php foreach (GH_COUNTRIES as $k => $v): if (!array_filter($cat, fn($x) => $x[1] === $k)) continue; ?><button type="button" data-v="<?= h($k ?: 'xx') ?>"><?= h($v) ?></button><?php endforeach; ?></div>
  <div class="gh-filter" data-f="t"><button type="button" class="on" data-v="">Alles</button>
    <?php foreach (GH_CATS as $k => $v): ?><button type="button" data-v="<?= h($k) ?>"><?= h($v) ?></button><?php endforeach; ?></div>
  <p class="gh-count" id="gh-count"><?= count($cat) ?> Großhändler</p>
  <?php foreach ($cat as $k => [$name, $country, $cats, $what, $url, $reg, $mail]): $have = isset($taken[$k]); ?>
  <div class="gh-pick" data-c="<?= h($country ?: 'xx') ?>" data-t="<?= h(implode(' ', $cats)) ?>">
    <input type="checkbox" id="pick-<?= h($k) ?>" name="keys[]" value="<?= h($k) ?>" <?= $have ? 'disabled checked' : '' ?>>
    <label for="pick-<?= h($k) ?>"><strong><?= h($name) ?></strong> <span class="muted small"><?= h(GH_COUNTRIES[$country] ?? $country) ?></span>
      <?php if ($have): ?><span class="pill">auf meiner Liste</span><?php endif; ?><br>
      <?= h($what) ?><br>
      <span class="small"><?php foreach ($cats as $c) echo '<span class="pill">' . h(GH_CATS[$c]) . '</span> '; ?>
      · <?= $mail ? '✉️ Anfrage per E-Mail möglich' : ($reg ? '📝 Online-Formular' : '🔎 Händlerseite wird beim Übernehmen gesucht') ?></span></label>
    <div class="gh-meta gh-links">
      <a class="btn small ghost" href="<?= h($url) ?>" target="_blank" rel="noopener">🌐 Website ansehen</a>
      <?php if ($reg !== '' && $reg !== $url): ?><a class="btn small ghost" href="<?= h($reg) ?>" target="_blank" rel="noopener">📝 Händlerseite</a><?php endif; ?>
    </div>
  </div>
  <?php endforeach; ?>
  <div class="gh-sticky actions"><button class="btn" type="submit">Auf meine Liste setzen</button><span class="hint">Es wird noch nichts angefragt oder verschickt.</span>
    <button class="btn ghost small" type="button" onclick="document.querySelectorAll('.gh-pick:not([hidden]) input:not(:disabled)').forEach(function(i){i.checked=true})">Alle sichtbaren ankreuzen</button></div>
</form>
<script>
(function(){var f={c:'',t:''};
document.querySelectorAll('.gh-filter').forEach(function(bar){bar.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;
bar.querySelectorAll('button').forEach(function(x){x.classList.toggle('on',x===b)});f[bar.dataset.f]=b.dataset.v;
var n=0;document.querySelectorAll('.gh-pick').forEach(function(l){l.hidden=!!((f.c&&l.dataset.c!==f.c)||(f.t&&(' '+l.dataset.t+' ').indexOf(' '+f.t+' ')<0));if(!l.hidden)n++});
var c=document.getElementById('gh-count');c.textContent=n?n+' Großhändler':'Keine Großhändler für diese Auswahl';c.scrollIntoView({behavior:'smooth',block:'start'})})})})();
</script>

<?php else: $a = $_SESSION['gh_analyse'] ?? null; ?>
<form method="post" class="card form" id="analyse">
  <?= csrf_field() ?><input type="hidden" name="act" value="analyse">
  <label>Seite eines Großhändlers eingeben<input name="url" inputmode="url" placeholder="z. B. goodwill.be" required value="<?= h($a['input'] ?? '') ?>"></label>
  <p class="hint">Das Tool sucht die Seite „Händler werden“ / „Bliv forhandler“ und die E-Mail-Adresse. Oder Großhändler aus der <a href="./?p=grosshaendler&tab=liste">Auswahlliste</a> nehmen.</p>
  <div class="actions"><button class="btn" type="submit">Seite prüfen</button></div>
</form>

<?php if ($a): ?>
<div class="card mt">
<?php if (empty($a['ok'])): ?>
  <div class="flash err">Die Seite <?= h($a['input']) ?> ließ sich nicht abrufen (<?= h($a['error']) ?>). Adresse prüfen oder später noch einmal versuchen.</div>
  <form method="post"><?= csrf_field() ?><button class="btn ghost small" name="act" value="clear">Schließen</button></form>
<?php else: ?>
  <form method="post" class="form">
    <?= csrf_field() ?><input type="hidden" name="act" value="add_analyse">
    <h2>Gefunden auf <?= h($a['host']) ?></h2>
    <?php if ($a['desc']): ?><p class="muted"><?= h($a['desc']) ?></p><?php endif; ?>
    <div class="row2">
      <label>Name<input name="name" maxlength="80" value="<?= h($a['name']) ?>"></label>
      <label>Land<select name="country"><?php $tld = strtoupper((string)preg_replace('/^.*\./', '', $a['host'])); foreach (GH_COUNTRIES as $k => $v): ?>
        <option value="<?= h($k) ?>" <?= ($k === $tld || ($tld === 'UK' && $k === 'GB')) ? 'selected' : '' ?>><?= h($v) ?></option><?php endforeach; ?></select></label>
    </div>
    <label>Was sie machen<input name="what" maxlength="300" value="<?= h($a['desc']) ?>"></label>
    <label>Händler-/Anmeldeseite
      <select name="reg_url"><?php foreach ($a['reg'] as $c): ?><option value="<?= h($c['url']) ?>"><?= h(($c['text'] ?: 'Link') . ' – ' . $c['url']) ?></option><?php endforeach; ?>
        <option value="">– keine gefunden / später eintragen –</option></select></label>
    <label>E-Mail für die Anfrage
      <input name="email" list="gh-mails" maxlength="120" value="<?= h($a['emails'][0] ?? '') ?>"><datalist id="gh-mails"><?php foreach ($a['emails'] as $e): ?><option value="<?= h($e) ?>"><?php endforeach; ?></datalist></label>
    <?php if (!$a['reg'] && !$a['emails']): ?><p class="hint">Weder Händlerseite noch E-Mail gefunden. Du kannst ihn trotzdem übernehmen und die Angaben später eintragen.</p><?php endif; ?>
    <div class="actions"><button class="btn" type="submit">Zu meinen Großhändlern</button>
      <button class="btn ghost small" type="submit" name="act" value="clear" formnovalidate>Verwerfen</button></div>
  </form>
<?php endif; ?>
</div>
<?php endif; ?>

<?php if (!$mine): ?>
<div class="card empty mt"><div class="big">🏭</div><h2>Noch keine Großhändler</h2>
  <p class="muted">Oben eine Seite eingeben oder in der <a href="./?p=grosshaendler&tab=liste">Auswahlliste</a> ankreuzen.</p></div>
<?php else: ?>
<?php if ($openMail): ?>
<form method="post" class="card mt" onsubmit="return confirm('An <?= $openMail ?> Großhändler jetzt eine Händleranfrage per E-Mail schicken?')">
  <?= csrf_field() ?><input type="hidden" name="act" value="mail_all">
  <strong>✉️ <?= $openMail ?> Großhändler können sofort per E-Mail angefragt werden.</strong>
  <p class="hint">Jeder bekommt die Anfrage in seiner Sprache (Dänisch, Deutsch oder Englisch) mit allen Firmendaten. Antworten kommen an <?= h($p['email'] ?: 'eure E-Mail') ?>.</p>
  <div class="actions"><button class="btn green" type="submit" <?= $missing ? 'disabled' : '' ?>>Alle jetzt anfragen</button></div>
</form>
<?php endif; ?>
<?php foreach ($mine as $s): [$stTxt, $stCls] = GH_STATUS[$s['status']] ?? [$s['status'], '']; $lang = gh_lang_for($s['country']); ?>
<div class="card gh-item mt" id="gh<?= (int)$s['id'] ?>">
  <h3><?= h($s['name']) ?> <span class="muted small"><?= h(GH_COUNTRIES[$s['country']] ?? $s['country']) ?></span>
    <span class="pill <?= h($stCls) ?>"><?= h($stTxt) ?></span>
    <?php if ($s['customer_no'] !== ''): ?><span class="pill">Kd.-Nr. <?= h($s['customer_no']) ?></span><?php endif; ?></h3>
  <?php if ($s['what'] !== ''): ?><div class="muted"><?= h($s['what']) ?></div><?php endif; ?>
  <?php if ($s['requested'] !== ''): ?><div class="small muted">Angefragt am <?= h(fmt_dt($s['requested'])) ?></div><?php endif; ?>
  <div class="gh-links">
    <?php if ($s['reg_url'] !== ''): ?>
      <a class="btn small" href="<?= h($s['reg_url']) ?>" target="_blank" rel="noopener">📝 Anmeldeformular öffnen</a>
      <?php if ($s['status'] === 'neu'): ?>
      <form method="post" class="inline"><?= csrf_field() ?><input type="hidden" name="act" value="sent"><input type="hidden" name="id" value="<?= (int)$s['id'] ?>">
        <button class="btn small ghost" type="submit">✓ Formular abgeschickt</button></form>
      <?php endif; ?>
    <?php endif; ?>
    <?php if ($s['email'] !== ''): ?>
      <form method="post" class="inline" onsubmit="return confirm('Händleranfrage an <?= h($s['email']) ?> schicken?')">
        <?= csrf_field() ?><input type="hidden" name="act" value="mail"><input type="hidden" name="id" value="<?= (int)$s['id'] ?>">
        <select name="lang" aria-label="Sprache"><?php foreach (GH_LANGS as $k => $v): ?><option value="<?= $k ?>" <?= $k === $lang ? 'selected' : '' ?>><?= h($v) ?></option><?php endforeach; ?></select>
        <button class="btn small green" type="submit" <?= $missing ? 'disabled' : '' ?>>✉️ Per E-Mail anfragen</button>
      </form>
      <a class="btn small ghost" href="<?= h(gh_mailto($s, $lang)) ?>">Im Mailprogramm öffnen</a>
    <?php endif; ?>
    <?php if ($s['reg_url'] === '' || $s['email'] === ''): ?>
      <form method="post" class="inline"><?= csrf_field() ?><input type="hidden" name="act" value="recheck"><input type="hidden" name="id" value="<?= (int)$s['id'] ?>">
        <button class="btn small ghost" type="submit">🔎 Händlerseite/E-Mail suchen</button></form>
    <?php endif; ?>
    <a class="small" href="<?= h($s['url']) ?>" target="_blank" rel="noopener">Website ↗</a>
  </div>
  <?php if ($s['reg_url'] !== ''): ?><p class="hint">Im Formular auf das Lesezeichen „🎄 Julekontor ausfüllen“ klicken (<a href="./?p=grosshaendler&tab=profil">einrichten</a>).</p><?php endif; ?>
  <details><summary>Status, Kundennummer, Notizen</summary>
    <form method="post" class="form">
      <?= csrf_field() ?><input type="hidden" name="act" value="save"><input type="hidden" name="id" value="<?= (int)$s['id'] ?>">
      <div class="row2">
        <label>Status<select name="status"><?php foreach (GH_STATUS as $k => [$t]): ?><option value="<?= $k ?>" <?= $k === $s['status'] ? 'selected' : '' ?>><?= h($t) ?></option><?php endforeach; ?></select></label>
        <label>Kundennummer / Login<input name="customer_no" maxlength="80" value="<?= h($s['customer_no']) ?>"></label>
      </div>
      <div class="row2">
        <label>E-Mail für Anfragen<input name="email" type="email" maxlength="120" value="<?= h($s['email']) ?>"></label>
        <label>Anmeldeseite<input name="reg_url" maxlength="500" inputmode="url" value="<?= h($s['reg_url']) ?>"></label>
      </div>
      <label>Name<input name="name" maxlength="80" value="<?= h($s['name']) ?>"></label>
      <label>Notizen (Mindestbestellung, Konditionen, Vertreter …)<textarea name="note" rows="3" maxlength="3000"><?= h($s['note']) ?></textarea></label>
      <div class="actions"><button class="btn small" type="submit">Speichern</button>
        <button class="btn small ghost" type="submit" name="act" value="delete" onclick="return confirm('<?= h($s['name']) ?> entfernen?')">Entfernen</button></div>
    </form>
  </details>
</div>
<?php endforeach; ?>
<?php endif; ?>
<?php endif; ?>
<?php page_end();
