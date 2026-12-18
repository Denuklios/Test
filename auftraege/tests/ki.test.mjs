// KI-Büro: startet php -S mit leerer Test-Datenbank und einer nachgebauten Claude-Schnittstelle (keine echten KI-Kosten).
// Prüft Schalter, Postfach-, Angebots-, Social- und Ideen-Mitarbeiter, Marktpreis-Vorschlag, Ändern, Verwerfen und sichtbare Fehler.
// Aufruf: node auftraege/tests/ki.test.mjs
import { spawn, execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const data = mkdtempSync(join(tmpdir(), 'wf-ki-'));
const PORT = 8097, AI_PORT = 8096, B = `http://127.0.0.1:${PORT}`;

// --- nachgebaute Claude-Schnittstelle: Antwort je nach Mitarbeiter (erkannt am System-Text) ---
const aiCalls = [];
let productId = 0;
let denyHaiku = false;   // Schlüssel darf das kleine Modell nicht
const ai = createServer((req, res) => {
  let body = '';
  req.on('data', (c) => { body += c; });
  req.on('end', () => {
    const j = JSON.parse(body);
    aiCalls.push(j);
    if (denyHaiku && j.model === 'claude-haiku-5-5') {
      res.writeHead(403, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ type: 'error', error: { type: 'permission_error', message: 'Your API key does not have access to claude-haiku-5-5' } }));
      return;
    }
    let out;
    if (j.system.includes('Chatfenster')) {
      const want = j.messages[0].content.includes('schickt mir ein Angebot');
      const inChat = j.messages[0].content.includes('lieber hier im Chat');
      out = inChat
        ? { reply: 'Gern, mein Kollege Kalle stellt dir das Angebot zusammen – es erscheint hier im Chat.', lang: 'de', handoff: true, name: 'Ole', email: '', deliver: 'chat', request: '5 Hoodies mit Stick' }
        : want
        ? { reply: 'Super, Kalle macht dir das Angebot per Mail!', lang: 'de', handoff: true, name: 'Paul', email: 'paul@example.com', deliver: 'mail', request: '10 T-Shirts mit Logo-Stick' }
        : { reply: 'Hallo! Bestickte T-Shirts gibt es ab ca. 150 kr.', lang: 'de', handoff: false, name: '', email: '', deliver: '', request: '' };
    } else if (j.system.includes('Postfach-Mitarbeiter') && j.messages[0].content.includes('Schreibe eine Mail')) {
      out = { subject: 'Logo als Vektordatei', text: 'Hej Lars,\n\nkan du sende logoet som vektorfil?', summary_de: 'Bitte um Vektordatei' };
    } else if (j.system.includes('Postfach-Mitarbeiter')) {
      const spam = j.messages[0].content.includes('Rabatt-Newsletter');
      out = spam
        ? { category: 'newsletter_or_spam', language: 'da', customer_name: '', summary_de: 'Werbung', reply_needed: false, reply_subject: '', reply_text: '', offer_wanted: false, offer_request: '' }
        : { category: 'inquiry', language: 'da', customer_name: 'Mette Sørensen', summary_de: 'Will 20 T-Shirts mit Logo', reply_needed: true,
          reply_subject: 'Re: T-shirts med logo', reply_text: 'Hej Mette,\n\ntak for din forespørgsel. Du får et tilbud i dag.', offer_wanted: true, offer_request: '20 T-Shirts mit Logo-Druck' };
    } else if (j.system.includes('Angebots-Mitarbeiter') && j.messages[0].content.includes('BISHERIGER VORGANG')) {
      // Nachtrag des Kunden: KI „vergisst“ die bisherigen Positionen und nennt nur das Neue
      out = { title: '20 T-Shirts und 3 Tassen', note_customer: 'Opdateret tilbud.', open_questions: '', summary_de: 'Tassen ergänzt', new_case: false, removed: [],
        lines: [{ product_id: 0, name: 'Tasse mit Logo', qty: 3, unit_price: 0, note: '' }, { product_id: 0, name: 'Stick Brust links', qty: 1, unit_price: 65, note: '' }] };
    } else if (j.system.includes('Angebots-Mitarbeiter')) {
      out = { title: '20 T-Shirts mit Logo', note_customer: 'Her er dit tilbud.', open_questions: 'Größen fehlen', summary_de: '20 T-Shirts mit Druck',
        lines: [{ product_id: productId, name: 'T-Shirt bedruckt', qty: 20, unit_price: 99, note: 'Größen offen' },
          { product_id: 0, name: 'Einrichtung', qty: 1, unit_price: 150, note: '' }] };
    } else if (j.system.includes('Newsletter-Mitarbeiter')) {
      const l = (g) => ({ subject: g + ' Weihnachten', body: g + ' {name},\n\n## Geschenke\n\n[[Zum Shop|https://www.wunsch-fabrik.dk/shop.html]]' });
      out = { title_de: 'Weihnachtsgeschenke', idea_de: 'Letzte Geschenkideen', de: l('Hallo'), da: l('Hej'), en: l('Hi') };
    } else if (j.system.includes('Social-Media')) {
      out = { posts: [{ title_de: 'Namens-Kissen entsteht', format: 'video', platforms: ['instagram', 'tiktok'], caption_da: 'Se hvordan …', caption_de: 'Sieh, wie …', hashtags: '#broderi #gave', shots: 'Maschine nah', best_time: 'Fr 18:00', why_de: 'Weihnachten' }] };
    } else {
      out = { ideas: [{ title_de: 'Hundemarke graviert', description_de: 'Edelstahl mit Nummer', process: 'Laser', material_cost_dkk: 12, price_low_dkk: 99, price_high_dkk: 179, target: 'Hundebesitzer', why_de: 'Trend' }] };
    }
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ model: j.model, stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(out) }], usage: { input_tokens: 2000, output_tokens: 400 } }));
  });
});
await new Promise((r) => ai.listen(AI_PORT, r));

const srv = spawn('php', ['-S', `127.0.0.1:${PORT}`, '-t', root], {
  env: { ...process.env, WF_TEST_DATA_DIR: data, WF_AI_URL: `http://127.0.0.1:${AI_PORT}/v1/messages` }, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));

let cookie = '', csrf = '';
async function call(file, a, body) {
  const h = { cookie };
  const opt = { headers: h };
  if (body !== undefined) { opt.method = 'POST'; h['content-type'] = 'application/json'; h['x-csrf-token'] = csrf; opt.body = JSON.stringify(body); }
  const r = await fetch(`${B}/${file}?a=${a}`, opt);
  const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0];
  return { status: r.status, j: await r.json() };
}
const ki = (a, body) => call('ki.php', a, body);
// SQL direkt in der Test-Datenbank (Mails „empfangen“)
const sql = (q) => execFileSync('php', ['-r', `$p=new PDO('sqlite:${data}/auftraege.sqlite');$p->exec(${JSON.stringify(q)});`]);

let passed = 0;
const ok = (name, fn) => fn().then(() => { passed++; console.log('  ✓', name); }).catch((e) => { console.error('  ✗', name, '\n', e.stack); process.exitCode = 1; });

try {
  await ok('ohne Login: 401', async () => { assert.equal((await ki('state')).status, 401); });
  await ok('Login, Grundzustand: alles aus, kein Schlüssel', async () => {
    const r0 = await fetch(`${B}/api.php?a=me&dev=7`); cookie = r0.headers.get('set-cookie').split(';')[0];
    const r = await ki('state'); assert.equal(r.status, 200); csrf = r.j.csrf;
    assert.equal(r.j.settings.master, false); assert.equal(r.j.has_key, false); assert.equal(r.j.settings.model, 'claude-haiku-5-5');
    assert.equal(r.j.settings.areas.mail.auto, false); assert.equal(r.j.settings.areas.offers.auto, false);
  });
  await ok('POST ohne CSRF: 403', async () => {
    const r = await fetch(`${B}/ki.php?a=settings`, { method: 'POST', headers: { cookie, 'content-type': 'application/json' }, body: '{"master":true}' }); assert.equal(r.status, 403);
  });
  await ok('Hauptschalter aus: Durchlauf macht nichts', async () => {
    const r = await ki('run', { force: true }); assert.equal(r.j.off, true); assert.equal(aiCalls.length, 0);
  });
  await ok('Schlüssel prüfen und speichern', async () => {
    assert.equal((await ki('key', { key: 'falsch' })).j.error, 'bad_key');
    assert.equal((await ki('key', { key: 'sk-ant-test0123456789abcdefghij' })).j.has_key, true);
  });
  await ok('Produkt ohne Preis anlegen (für Marktpreis-Vorschlag)', async () => {
    const r = await call('api.php', 'product_save', { name: 'T-Shirt', price: '0', unit: 'stk' });
    assert.equal(r.status, 200, JSON.stringify(r.j)); productId = r.j.id || r.j.product?.id; assert.ok(productId);
  });
  await ok('Einschalten setzt Startzeit; Mails davor bleiben unberührt', async () => {
    sql("INSERT INTO mail_msgs (folder, from_addr, from_name, subject, body_text, created_at) VALUES ('in','alt@kunde.dk','Alt','Alte Mail','gammel', datetime('now','-3 days'))");
    const r = await ki('settings', { master: true }); assert.equal(r.j.settings.master, true);
  });
  await ok('Postfach + Angebote: Anfrage → Antwort-Entwurf + Angebot mit Marktpreis', async () => {
    sql("INSERT INTO mail_msgs (folder, from_addr, from_name, subject, body_text) VALUES ('in','mette@kunde.dk','Mette Sørensen','T-shirts med logo','Hej, kan I lave 20 t-shirts med vores logo?')");
    sql("INSERT INTO mail_msgs (folder, from_addr, from_name, subject, body_text) VALUES ('in','shop@werbung.dk','Werbung','Rabatt-Newsletter','Rabatt-Newsletter 50%')");
    sql("INSERT INTO mail_msgs (folder, from_addr, from_name, subject, body_text) VALUES ('in','noreply@post.dk','Post','Paket','Ihr Paket')");
    const r = await ki('run', { force: true }); assert.equal(r.j.ok, true, JSON.stringify(r.j));
    const s = (await ki('state')).j;
    const mail = s.items.find((i) => i.area === 'mail'), offer = s.items.find((i) => i.area === 'offers');
    assert.ok(mail, 'Antwort-Entwurf'); assert.equal(mail.data.to, 'mette@kunde.dk'); assert.match(mail.data.text, /tilbud/);
    assert.ok(offer, 'Angebot'); assert.equal(offer.flag, 'price_check');
    const shirt = offer.data.lines[0];
    assert.equal(shirt.price_src, 'market', 'kein eigener Preis → Marktpreis-Mittel'); assert.ok(shirt.price > 0); assert.ok(shirt.price_range);
    assert.equal(offer.data.lines[1].price_src, 'market', 'Einrichtung steht in der Marktpreis-Tabelle');
    assert.equal(s.items.filter((i) => i.area === 'mail').length, 1, 'Werbung, noreply und alte Mail: kein Entwurf');
    assert.ok(!aiCalls.some((c) => c.messages[0].content.includes('gammel')), 'alte Mail nicht an die KI');
    assert.ok(aiCalls.every((c) => c.model === 'claude-haiku-5-5' && !c.fallbacks), 'kleines Modell ohne Ausweichmodell');
    assert.equal(s.stats.mail.waiting, 1); assert.ok(s.usage.calls_today >= 3); assert.ok(s.usage.usd_today > 0);
  });
  await ok('Social + Ideen: einmal am Tag, zweiter Durchlauf ohne neue Aufrufe', async () => {
    const s = (await ki('state')).j;
    assert.equal(s.items.filter((i) => i.area === 'social').length, 1); assert.equal(s.items.filter((i) => i.area === 'ideas').length, 1);
    const n = aiCalls.length; await ki('run', { force: false }); assert.equal(aiCalls.length, n, 'kurz danach: übersprungen');
  });
  await ok('Newsletter: Entwurf in drei Sprachen; ohne Webseiten-Datenbank sichtbarer Fehler', async () => {
    const s = (await ki('state')).j; const nl = s.items.find((i) => i.area === 'newsletter');
    assert.ok(nl, 'Newsletter-Entwurf'); assert.equal(nl.data.da.subject, 'Hej Weihnachten'); assert.match(nl.data.de.body, /\{name\}/);
    assert.ok(aiCalls.some((c) => c.system.includes('Newsletter-Mitarbeiter') && c.system.includes('[[Knopftext|')), 'Format der Webseite erklärt');
    const r = await ki('send', { id: nl.id }); assert.equal(r.j.ok, false); assert.match(r.j.error, /Datenbank der Webseite/);
    assert.equal((await ki('state')).j.items.find((i) => i.id === nl.id).status, 'error');
  });
  await ok('Bereich aus: kein Aufruf für diesen Bereich', async () => {
    await ki('settings', { areas: { social: { on: false }, ideas: { on: false } } });
    const n = aiCalls.length; await ki('run', { force: true });
    assert.ok(!aiCalls.slice(n).some((c) => c.system.includes('Social-Media') || c.system.includes('Ideen-Mitarbeiter')));
  });
  await ok('Angebot ändern: Preis eingetragen → kein „Preis prüfen“ mehr', async () => {
    const offer = (await ki('state')).j.items.find((i) => i.area === 'offers');
    const lines = offer.data.lines.map((l) => ({ name: l.name, qty: l.qty, price: '120,00', extra: l.extra }));
    const r = await ki('edit', { id: offer.id, data: { lines } });
    assert.equal(r.j.item.flag, ''); assert.equal(r.j.item.data.total, 20 * 120 + 120);
  });
  await ok('Angebot senden ohne Mail-Absender: Auftrag angelegt, Fehler sichtbar, kein zweiter Auftrag beim Wiederholen', async () => {
    const offer = (await ki('state')).j.items.find((i) => i.area === 'offers');
    const r = await ki('send', { id: offer.id }); assert.equal(r.j.ok, false); assert.match(r.j.error, /ist angelegt/);
    const s = (await ki('state')).j; const it = s.items.find((i) => i.id === offer.id);
    assert.equal(it.status, 'error'); assert.ok(it.order_id);
    const o = (await call('api.php', 'order', undefined)); // nur Login prüfen
    await ki('send', { id: offer.id });
    const cnt = execFileSync('php', ['-r', `$p=new PDO('sqlite:${data}/auftraege.sqlite');echo $p->query("SELECT COUNT(*) FROM orders")->fetchColumn();`]).toString();
    assert.equal(cnt, '1');
    const items = execFileSync('php', ['-r', `$p=new PDO('sqlite:${data}/auftraege.sqlite');echo $p->query("SELECT items FROM orders")->fetchColumn();`]).toString();
    assert.equal(JSON.parse(items).length, 2); assert.equal(JSON.parse(items)[0].price, 120);
  });
  await ok('Mail senden ohne Absender: Fehler sichtbar im Vorschlag', async () => {
    const mail = (await ki('state')).j.items.find((i) => i.area === 'mail');
    const r = await ki('send', { id: mail.id }); assert.equal(r.j.ok, false); assert.match(r.j.error, /Absender|Versand/);
    assert.equal((await ki('state')).j.items.find((i) => i.id === mail.id).status, 'error');
  });
  await ok('Nachtrag des Kunden: dasselbe Angebot (Vorgangsnummer) wird aktualisiert, nichts geht verloren', async () => {
    const before = (await ki('state')).j.items.filter((i) => i.area === 'offers');
    assert.equal(before.length, 1); const first = before[0]; assert.match(first.data.case, /^A-\d{4}$/);
    const draft = (await ki('state')).j.items.find((i) => i.area === 'mail');
    assert.ok(draft.data.subject.includes(first.data.case), 'Vorgangsnummer im Betreff der Antwort');
    sql(`INSERT INTO mail_msgs (folder, from_addr, from_name, subject, body_text) VALUES ('in','mette@kunde.dk','Mette Sørensen','Re: T-shirts med logo [${first.data.case}]','Størrelser: 10 M, 10 L. Og 3 krus med logo.')`);
    const n = aiCalls.length;
    await ki('run', { force: true });
    assert.ok(aiCalls.slice(n).some((c) => c.system.includes('Postfach-Mitarbeiter') && c.messages[0].content.includes('OFFENER VORGANG')), 'Postfach kennt den Vorgang');
    const mc = aiCalls.slice(n).find((c) => c.system.includes('Postfach-Mitarbeiter'));
    assert.ok(mc.messages[0].content.includes('BISHERIGE MAILS ZU DIESEM VORGANG') && mc.messages[0].content.includes('20 t-shirts med vores logo'), 'Postfach kennt die erste Mail des Kunden');
    assert.ok(mc.system.includes('NIE nach SVG'), 'keine Rückfrage nach Vektordatei');
    const offers = (await ki('state')).j.items.filter((i) => i.area === 'offers');
    assert.equal(offers.length, 1, 'kein zweites Angebot');
    const o = offers[0]; assert.equal(o.id, first.id); assert.equal(o.data.case, first.data.case); assert.equal(o.data.version, 2);
    const names = o.data.lines.map((l) => l.name);
    assert.ok(names.includes('Tasse mit Logo'), 'neues Produkt drin'); assert.ok(names.includes('T-Shirt bedruckt'), 'bisheriges Produkt nicht vergessen');
    assert.ok(!names.includes('Einrichtung'), 'Leistungen werden nicht aus dem alten Angebot doppelt übernommen'); assert.equal(o.status, 'pending'); assert.ok(o.order_id, 'derselbe Auftrag');
    assert.match(o.data.request, /Nachtrag/); assert.match(o.data.open_questions, /übernommen/);
  });
  await ok('Antwort neu schreiben lassen: alter Entwurf weg, neuer Entwurf zur selben Mail', async () => {
    const it = (await ki('state')).j.items.find((i) => i.area === 'mail' && i.kind === 'reply' && i.status === 'pending');
    assert.ok(it, 'offener Entwurf');
    const r = await ki('redo', { id: it.id }); assert.equal(r.j.ok, true, JSON.stringify(r.j)); assert.notEqual(r.j.id, it.id);
    const s = (await ki('state')).j;
    assert.ok(!s.items.some((i) => i.id === it.id)); assert.equal(s.items.filter((i) => i.area === 'mail' && i.mail_id === it.mail_id).length, 1);
    assert.equal(s.items.filter((i) => i.area === 'offers' && i.data.email === 'mette@kunde.dk').length, 1, 'weiterhin ein Angebot');
  });
  await ok('Angebot neu berechnen: ohne alte Positionen, gleiche Vorgangsnummer, nächste Version', async () => {
    const o = (await ki('state')).j.items.find((i) => i.area === 'offers' && i.data.email === 'mette@kunde.dk');
    const n = aiCalls.length;
    const r = await ki('recalc', { id: o.id }); assert.equal(r.j.ok, true, JSON.stringify(r.j));
    const call = aiCalls.slice(n).find((c) => c.system.includes('Angebots-Mitarbeiter'));
    assert.ok(call.messages[0].content.includes('komplett neu berechnet') && !call.messages[0].content.includes('T-Shirt bedruckt'), 'alte Positionen nicht vorgegeben');
    assert.ok(call.system.includes('KEINE zusätzliche Druck'), 'Tassen inkl. Druck erklärt');
    const o2 = (await ki('state')).j.items.find((i) => i.id === o.id);
    assert.equal(o2.data.case, o.data.case); assert.equal(o2.data.version, o.data.version + 1); assert.equal(o2.data.request, o.data.request);
  });
  await ok('Neue Anfrage von derselben Adresse ohne Vorgangsnummer = neuer Vorgang; gleiche Unterhaltung = alter Vorgang', async () => {
    const old = (await ki('state')).j.items.find((i) => i.area === 'offers' && i.data.email === 'mette@kunde.dk');
    sql("UPDATE mail_msgs SET thread = 't-mette' WHERE from_addr = 'mette@kunde.dk'");
    sql("INSERT INTO mail_msgs (folder, from_addr, from_name, subject, body_text, thread) VALUES ('in','mette@kunde.dk','Mette Sørensen','Skærebræt','Hej, jeg vil gerne have et skærebræt med tekst. Hilsen Paul','t-paul')");
    let n = aiCalls.length;
    await ki('run', { force: true });
    const mc = aiCalls.slice(n).find((c) => c.system.includes('Postfach-Mitarbeiter'));
    assert.ok(!mc.messages[0].content.includes('OFFENER VORGANG'), 'nicht dem alten Vorgang zugeordnet');
    assert.ok(mc.system.includes('Vorrang vor dem Namen im Absenderfeld'), 'Anrede nach Unterschrift');
    let offers = (await ki('state')).j.items.filter((i) => i.area === 'offers' && i.data.email === 'mette@kunde.dk');
    assert.equal(offers.length, 2, 'zweites Angebot');
    const neu = offers.find((i) => i.id !== old.id); assert.notEqual(neu.data.case, old.data.case);
    assert.equal(offers.find((i) => i.id === old.id).data.version, old.data.version, 'altes Angebot unverändert');
    // Antwort in der alten Unterhaltung (ohne Nummer im Betreff) → alter Vorgang
    sql("INSERT INTO mail_msgs (folder, from_addr, from_name, subject, body_text, thread) VALUES ('in','mette@kunde.dk','Mette Sørensen','Re: T-shirts','Og 2 krus mere.','t-mette')");
    n = aiCalls.length;
    await ki('run', { force: true });
    assert.ok(aiCalls.slice(n).find((c) => c.system.includes('Postfach-Mitarbeiter')).messages[0].content.includes('OFFENER VORGANG'), 'gleiche Unterhaltung erkannt');
    offers = (await ki('state')).j.items.filter((i) => i.area === 'offers' && i.data.email === 'mette@kunde.dk');
    assert.equal(offers.length, 2); assert.equal(offers.find((i) => i.id === old.id).data.version, old.data.version + 1);
  });
  await ok('Mail schreiben lassen', async () => {
    assert.equal((await ki('compose', { to: 'kaputt', topic: 'x', lang: 'da' })).j.error, 'compose_failed');
    const r = await ki('compose', { to: 'lars@kunde.dk', topic: 'Vektordatei anfragen', lang: 'da' }); assert.equal(r.j.ok, true);
    const it = (await ki('state')).j.items.find((i) => i.id === r.j.id); assert.equal(it.data.subject, 'Logo als Vektordatei');
  });
  await ok('Merken und Verwerfen', async () => {
    const s = (await ki('state')).j; const idea = s.items.find((i) => i.area === 'ideas'), post = s.items.find((i) => i.area === 'social');
    await ki('decide', { id: idea.id, status: 'saved' }); await ki('decide', { id: post.id, status: 'discarded' });
    const s2 = (await ki('state')).j; assert.ok(s2.saved.some((i) => i.id === idea.id)); assert.ok(!s2.items.some((i) => i.id === post.id));
  });
  await ok('Kleines Modell nicht freigeschaltet: nimmt automatisch das nächste und merkt es sich', async () => {
    denyHaiku = true;
    await ki('settings', { areas: { ideas: { on: true } } });
    const r = await ki('run', { force: true }); assert.equal(r.j.ok, true, JSON.stringify(r.j));
    const s = (await ki('state')).j;
    assert.equal(s.settings.model, 'claude-sonnet-5-5');
    assert.ok(s.log.some((l) => /nicht freigeschaltet.*does not have access/.test(l.text)), 'Grund im Protokoll');
    denyHaiku = false; await ki('settings', { model: 'claude-haiku-5-5', areas: { ideas: { on: false } } });
  });
  await ok('Fehlersuche ohne richtiges Prüfwort: 403', async () => {
    assert.equal((await fetch(`${B}/ki.php?a=diag`)).status, 403);
    assert.equal((await fetch(`${B}/ki.php?a=diag&t=falsch`)).status, 403);
  });
  await ok('Tageslimit stoppt weitere KI-Aufrufe mit sichtbarer Meldung', async () => {
    await ki('settings', { daily_limit: 5, areas: { ideas: { on: true } } });
    const r = await ki('run', { force: true }); assert.equal(r.j.ok, false); assert.match(r.j.error, /Tageslimit/);
    assert.match((await ki('state')).j.error, /Tageslimit/);
  });
  await ok('Zahnrad-Einstellungen je Mitarbeiter: Werte werden geprüft', async () => {
    const st0 = (await ki('state')).j.settings.areas;
    assert.equal(st0.mail.per_run, 10); assert.equal(st0.mail.interval, 15); assert.equal(st0.ideas.count, 3); assert.equal(st0.newsletter.every, 7);
    const r = await ki('settings', { daily_limit: 80, areas: { mail: { interval: 10, per_run: 99 }, ideas: { count: 5, every: 2 }, newsletter: { every: 5 } } });
    const a = r.j.settings.areas;
    assert.equal(a.mail.interval, 10); assert.equal(a.mail.per_run, 25, 'auf Höchstwert begrenzt'); assert.equal(a.ideas.count, 5); assert.equal(a.ideas.every, 2);
    assert.equal(a.newsletter.every, 7, 'ungültiger Wert → Standard');
    assert.equal(typeof a.mail.on, 'boolean');
  });
  await ok('Einmalig: doppelte Angebote an dieselbe Adresse werden zusammengeführt, Kleinmengenzuschlag bei < 5 Teilen', async () => {
    const d1 = JSON.stringify({ email: 'test@andere.dk', name: 'Robert', lang: 'de', title: 'Hoodies', total: 0, request: 'Hoodie mit Stick', lines: [
      { product_id: null, sku: '', name: 'Hoodie', qty: 1, price: 200, price_src: 'own', extra: '' }, { product_id: null, sku: '', name: 'Stick Brust links', qty: 1, price: 55, price_src: 'own', extra: '' }] });
    const d2 = JSON.stringify({ email: 'test@andere.dk', name: 'Robert', lang: 'de', title: 'Tassen', total: 0, request: 'Dazu 3 Tassen', lines: [{ product_id: null, sku: '', name: 'Tasse', qty: 3, price: 100, price_src: 'own', extra: '' }] });
    sql(`INSERT INTO ki_items (area, kind, title, data) VALUES ('offers','offer','A1','${d1}'); INSERT INTO ki_items (area, kind, title, data) VALUES ('offers','offer','A2','${d2}'); DELETE FROM meta WHERE key = 'ki_offer_merge1';`);
    await ki('run', { force: true });
    const offers = (await ki('state')).j.items.filter((i) => i.area === 'offers' && i.data.email === 'test@andere.dk');
    assert.equal(offers.length, 1, 'nur noch ein Angebot');
    const o = offers[0]; assert.match(o.data.case, /^A-\d{4}$/); assert.equal(o.data.version, 2);
    const names = o.data.lines.map((l) => l.name);
    assert.ok(names.includes('Hoodie') && names.includes('Stick Brust links') && names.includes('Tasse mit Logo'), names.join(','));
    const z = o.data.lines.find((l) => l.auto === 'small_qty'); assert.ok(z, 'Kleinmengenzuschlag'); assert.equal(z.price, 188);
    const n = aiCalls.length; await ki('run', { force: true });
    assert.equal((await ki('state')).j.items.filter((i) => i.area === 'offers' && i.data.email === 'test@andere.dk').length, 1, 'läuft nur einmal');
  });
  await ok('Anstoß ohne Login: nur wenn Arbeit fällig ist, dann arbeitet das Postfach', async () => {
    const p1 = await (await fetch(`${B}/ki.php?a=ping`)).json(); assert.equal(p1.ok, true); assert.equal(p1.due, false, 'gerade erst gelaufen');
    sql("INSERT INTO mail_msgs (folder, from_addr, from_name, subject, body_text) VALUES ('in','lars@kunde.dk','Lars','Hue med navn','Hej, kan I brodere et navn på en hue?')");
    sql("UPDATE meta SET value = '0' WHERE key = 'ki_mail_last'");
    const before = (await ki('state')).j.items.filter((i) => i.area === 'mail').length;
    const p2 = await (await fetch(`${B}/ki.php?a=ping`)).json(); assert.equal(p2.due, true);
    let after = before; for (let i = 0; i < 30 && after === before; i++) { await new Promise((r) => setTimeout(r, 200)); after = (await ki('state')).j.items.filter((x) => x.area === 'mail').length; }
    assert.equal(after, before + 1, 'Antwort-Entwurf nach dem Anstoß');
    const p3 = await (await fetch(`${B}/ki.php?a=ping`)).json(); assert.equal(p3.due, false, 'danach erst wieder nach 10 Minuten');
  });
  await ok('Website-Chat: Lina antwortet, Grenzen greifen, Anfrage geht an Kalle', async () => {
    await ki('settings', { master: true, daily_limit: 500, areas: { offers: { on: true } } });
    const chat = (sid, text) => fetch(`${B}/chat.php`, { method: 'POST', headers: { 'content-type': 'application/json', origin: B }, body: JSON.stringify({ sid, text, lang: 'de', page: '/' }) })
      .then(async (r) => ({ status: r.status, cookie: r.headers.get('set-cookie'), j: await r.json() }));
    const sid = 'a'.repeat(32);
    const r1 = await chat(sid, 'Was kostet ein besticktes T-Shirt?');
    assert.equal(r1.j.ok, true); assert.match(r1.j.reply, /150 kr/); assert.equal(r1.j.handoff, false); assert.equal(r1.cookie, null, 'kein Cookie');
    assert.equal((await chat('kurz', 'Hallo')).status, 400, 'ungültige Chat-Kennung');
    const fremd = await fetch(`${B}/chat.php`, { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://boese.example' }, body: JSON.stringify({ sid, text: 'x' }) });
    assert.equal(fremd.status, 403, 'nur von der eigenen Seite');
    const r2 = await chat(sid, 'Ich heiße Paul, paul@example.com – schickt mir ein Angebot für 10 Shirts');
    assert.equal(r2.j.handoff, true);
    let st, c; for (let i = 0; i < 50; i++) { await new Promise((r) => setTimeout(r, 200)); st = (await ki('state')).j; c = st.chats.find((x) => x.email === 'paul@example.com'); if (c && c.handoff > 1) break; }
    assert.ok(c, 'Chat im KI-Büro sichtbar'); assert.equal(c.name, 'Paul'); assert.equal(c.handoff, 2, 'an Kalle übergeben');
    const off = st.items.find((i) => i.id === c.offer_item); assert.ok(off, 'Angebot aus dem Chat'); assert.equal(off.data.source, 'chat');
    assert.ok(st.usage.chat_today >= 2, 'Chat-Nachrichten extra gezählt');
    // Angebot ohne E-Mail: erscheint nach dem Senden im Chat (Abfrage per GET)
    const sid2 = 'c'.repeat(32);
    const r4 = await chat(sid2, 'Ich bin Ole, die Mail gebe ich nicht so gern – lieber hier im Chat');
    assert.equal(r4.j.handoff, true, 'Übergabe auch ohne E-Mail');
    let c2; for (let i = 0; i < 50; i++) { await new Promise((r) => setTimeout(r, 200)); c2 = (await ki('state')).j.chats.find((x) => x.name === 'Ole'); if (c2 && c2.handoff > 1) break; }
    assert.equal(c2.handoff, 2); assert.equal(c2.email, '');
    let off2 = (await ki('state')).j.items.find((i) => i.id === c2.offer_item);
    assert.equal(off2.data.chat_id, c2.id, 'Angebot kennt seinen Chat');
    const lines2 = off2.data.lines.map((l) => ({ ...l, price: l.price > 0 ? l.price : 100 }));
    await ki('edit', { id: off2.id, data: { lines: lines2 } });
    const sent = await ki('send', { id: off2.id });
    assert.equal(sent.j.ok, true, JSON.stringify(sent.j));
    const poll = await (await fetch(`${B}/chat.php?sid=${sid2}`)).json();
    assert.equal(poll.ok, true); assert.equal(poll.waiting, false);
    assert.match(poll.msgs.at(-1).t, /bestaetigung\.php\?t=[a-f0-9]+/, 'Link zum Angebot im Chat');
    assert.match(poll.msgs.at(-1).t, /meinem Kollegen Kalle/);
    const link = poll.msgs.at(-1).t.match(/(http\S+)/)[1].replace(/^https?:\/\/[^/]+/, B).replace('/auftraege/', '/');
    assert.equal((await fetch(link)).status, 200, 'Angebotsseite öffnet');
    assert.equal((await fetch(`${B}/chat.php?sid=${'f'.repeat(32)}`)).status, 404);
    // Grenze je Chat
    await ki('settings', { areas: { chat: { per_chat: 5 } } });
    const chatCalls = () => aiCalls.filter((x) => x.system.includes('Chatfenster')).length;
    const n = chatCalls(); let last;
    for (let i = 0; i < 5; i++) last = await chat(sid, 'Noch eine Frage ' + i);
    assert.match(last.j.reply, /hej@wunsch-fabrik\.dk/); assert.equal(chatCalls() - n, 3, 'nach 5 Nachrichten keine KI-Aufrufe mehr');
    // Chat ausgeschaltet
    await ki('settings', { areas: { chat: { on: false } } });
    const n2 = chatCalls(); const r3 = await chat('b'.repeat(32), 'Hallo?');
    assert.match(r3.j.reply, /Pause/); assert.equal(chatCalls(), n2);
    await ki('settings', { areas: { chat: { on: true, per_chat: 20 } } });
  });
  await ok('Linas Stimme: PC holt Auftrag ab, liefert Sätze, Chatfenster spielt sie; ohne PC nur Text', async () => {
    const chat = (sid, text, voice) => fetch(`${B}/chat.php`, { method: 'POST', headers: { 'content-type': 'application/json', origin: B }, body: JSON.stringify({ sid, text, lang: 'de', page: '/', voice }) }).then((r) => r.json());
    const K = { 'x-stimme-key': 'testschluessel' };
    const sid = 'd'.repeat(32);
    assert.equal((await (await fetch(`${B}/tts.php?a=on`)).json()).voice, false, 'PC noch nie da');
    assert.equal((await chat(sid, 'Was kostet ein besticktes T-Shirt?', true)).tts, 0, 'ohne PC kein Ton');
    assert.equal((await fetch(`${B}/tts.php?a=next&wait=0`, { headers: { 'x-stimme-key': 'falsch' } })).status, 403);
    const leer = await (await fetch(`${B}/tts.php?a=next&wait=0`, { headers: K })).json();
    assert.equal(leer.ok, true); assert.equal(leer.job, null);
    assert.equal((await (await fetch(`${B}/tts.php?a=on`)).json()).voice, true, 'PC ist jetzt an');
    const r = await chat(sid, 'Was kostet ein besticktes T-Shirt?', true);
    assert.ok(r.tts > 0, 'Auftrag für die Stimme');
    assert.equal((await chat(sid, 'Und ein Hoodie?', false)).tts, 0, 'Lautsprecher aus: kein Ton');
    const job = (await (await fetch(`${B}/tts.php?a=next&wait=0`, { headers: K })).json()).job;
    assert.equal(job.id, r.tts); assert.doesNotMatch(job.text, /kr\./, '„kr.“ ausgeschrieben'); assert.match(job.text, /Kronen/);
    const wav = Buffer.alloc(100); wav.write('RIFF', 0); wav.write('WAVE', 8);
    const put = (part, last, body = wav) => fetch(`${B}/tts.php?a=put&id=${job.id}&part=${part}&last=${last}`, { method: 'POST', headers: K, body });
    assert.equal((await put(0, 0, Buffer.from('kein Ton'))).status, 400, 'nur WAV');
    assert.equal((await put(0, 0)).status, 200);
    let s = await (await fetch(`${B}/tts.php?a=st&sid=${sid}&id=${job.id}`)).json();
    assert.equal(s.parts, 1); assert.equal(s.done, false);
    assert.equal((await put(1, 1)).status, 200);
    s = await (await fetch(`${B}/tts.php?a=st&sid=${sid}&id=${job.id}`)).json();
    assert.equal(s.parts, 2); assert.equal(s.done, true);
    const g = await fetch(`${B}/tts.php?a=get&sid=${sid}&id=${job.id}&part=1`);
    assert.equal(g.status, 200); assert.equal(g.headers.get('content-type'), 'audio/wav');
    assert.equal((await fetch(`${B}/tts.php?a=get&sid=${'e'.repeat(32)}&id=${job.id}&part=0`)).status, 404, 'fremder Chat bekommt keinen Ton');
    assert.equal((await put(2, 1)).status, 400, 'fertig ist fertig');
    await ki('settings', { areas: { chat: { voice: false } } });
    assert.equal((await chat(sid, 'Noch was?', true)).tts, 0, 'Stimme im KI-Büro aus');
    assert.equal((await ki('state')).j.tts.online, true);
    await ki('settings', { areas: { chat: { voice: true } } });
  });
  await ok('Hauptschalter aus: nichts läuft mehr', async () => {
    await ki('settings', { master: false, daily_limit: 80 });
    const n = aiCalls.length; const r = await ki('run', { force: true }); assert.equal(r.j.off, true); assert.equal(aiCalls.length, n);
  });
} finally {
  srv.kill(); ai.close();
  rmSync(data, { recursive: true, force: true });
  console.log(`\n${passed} Tests bestanden`);
}
