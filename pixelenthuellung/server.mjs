// Pixel-Enthüllung – deckt ein Bild Feld für Feld auf: jedes TikTok-LIVE-Like = ein Pixel.
// Start: start.bat (Windows). Steuerung: http://localhost:7777  ·  Einblendung: http://localhost:7777/overlay
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { execFile, exec } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.join(ROOT, 'data');
const PUB = path.join(ROOT, 'public');
const STATE_FILE = path.join(DATA, 'stand.json');
const PORT = Number(process.env.PORT || 7777);
const VERSION = JSON.parse(fs.readFileSync(path.join(ROOT, 'version.json'), 'utf8'));
const UPDATE_BASE = process.env.UPDATE_BASE || 'https://www.wunsch-fabrik.dk/kalender/pixelenthuellung/';
const TEST_MODE = process.argv.includes('--test');

fs.mkdirSync(DATA, { recursive: true });

// ---------- Stand (wird nie durch Updates überschrieben: liegt in data/) ----------
const defaults = {
  likes: 0,
  ziel: 1000000,
  seed: crypto.randomInt(1, 2 ** 31),
  bild: null,          // Dateiname in data/
  bildVersion: 0,
  tiktok: '',
  autoVerbinden: true,
  titel: 'Wer ist das? Jedes Like = 1 Pixel!',
  raum: null,          // { id, gezaehlt } – damit ein Neustart im selben LIVE nicht doppelt zählt
};
let state = { ...defaults };
try { state = { ...defaults, ...JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')) }; } catch {}

let saveTimer = null;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, 400);
}
function saveNow() {
  clearTimeout(saveTimer);
  const tmp = STATE_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2));
  fs.renameSync(tmp, STATE_FILE);
}

// ---------- Live-Verbindung ----------
const live = { status: 'getrennt', meldung: '', letzter: null, zuschauer: 0 };
let conn = null;
let retryTimer = null;

function addLikes(n, wer) {
  if (!(n > 0)) return;
  state.likes += n;
  if (wer) live.letzter = { name: wer, anzahl: n, zeit: Date.now() };
  save();
  broadcast();
}

function onLikeEvent(data) {
  const roomId = String(conn?.roomId || live.raumId || '');
  const total = Number(data.totalLikeCount || 0);
  const wer = data.user?.nickname || data.user?.uniqueId || '';
  if (total > 0 && roomId) {
    if (!state.raum || state.raum.id !== roomId) state.raum = { id: roomId, gezaehlt: 0 };
    const delta = total - state.raum.gezaehlt;
    if (delta > 0) { state.raum.gezaehlt = total; addLikes(delta, wer); }
  } else {
    addLikes(Number(data.likeCount || 0), wer);
  }
}

async function connect() {
  clearTimeout(retryTimer);
  const name = (state.tiktok || '').replace(/^@/, '').trim();
  if (!name) { setLive('getrennt', 'Bitte TikTok-Namen eintragen.'); return; }
  if (conn) { try { conn.disconnect(); } catch {} conn = null; }
  setLive('verbinde', `Verbinde mit @${name} …`);
  try {
    const { TikTokLiveConnection, WebcastEvent, ControlEvent } = await import('tiktok-live-connector');
    const c = new TikTokLiveConnection(name, { processInitialData: false, enableExtendedGiftInfo: false });
    conn = c;
    c.on(WebcastEvent.LIKE, (d) => { if (conn === c) onLikeEvent(d); });
    c.on(WebcastEvent.ROOM_USER, (d) => { live.zuschauer = Number(d.viewerCount || 0); broadcast(); });
    c.on(WebcastEvent.STREAM_END, () => { if (conn === c) { setLive('getrennt', 'LIVE beendet. Stand ist gespeichert.'); conn = null; planRetry(); } });
    c.on(ControlEvent.DISCONNECTED, () => { if (conn === c) { setLive('getrennt', 'Verbindung getrennt – versuche es gleich wieder.'); conn = null; planRetry(); } });
    c.on(ControlEvent.ERROR, (e) => console.error('TikTok-Fehler:', e?.info || e?.message || e));
    const st = await c.connect();
    live.raumId = String(st?.roomId || c.roomId || '');
    setLive('verbunden', `Verbunden mit @${name} – Likes werden gezählt.`);
  } catch (e) {
    conn = null;
    const msg = String(e?.message || e);
    const offline = /offline|not live|isn't online|LIVE has ended|UserOffline/i.test(msg) || e?.constructor?.name === 'UserOfflineError';
    setLive('getrennt', offline ? `@${name} ist gerade nicht live. Ich versuche es alle 30 Sekunden.` : `Verbindung fehlgeschlagen: ${msg}`);
    planRetry();
  }
}
function planRetry() {
  clearTimeout(retryTimer);
  if (state.autoVerbinden && state.tiktok) retryTimer = setTimeout(connect, 30000);
}
function disconnect() {
  clearTimeout(retryTimer);
  const c = conn; conn = null;
  try { c?.disconnect(); } catch {}
  setLive('getrennt', 'Getrennt.');
}
function setLive(status, meldung) { live.status = status; live.meldung = meldung; broadcast(); }

// ---------- Server-Sent Events ----------
const clients = new Set();
function snapshot() {
  return {
    likes: state.likes, ziel: state.ziel, seed: state.seed, titel: state.titel,
    bild: state.bild ? `/bild?v=${state.bildVersion}` : null,
    tiktok: state.tiktok, autoVerbinden: state.autoVerbinden,
    live: { status: live.status, meldung: live.meldung, letzter: live.letzter, zuschauer: live.zuschauer },
    version: VERSION.version, update: upd,
  };
}
let bcTimer = null;
function broadcast() {
  if (bcTimer) return;
  bcTimer = setTimeout(() => {
    bcTimer = null;
    const msg = `data: ${JSON.stringify(snapshot())}\n\n`;
    for (const res of clients) res.write(msg);
  }, 60);
}

// ---------- Automatische Updates ----------
const upd = { status: 'ok', meldung: '', neu: null, download: UPDATE_BASE };
function getText(url, redirects = 5) {
  return new Promise((resolve, reject) => {
    import(url.startsWith('http:') ? 'node:http' : 'node:https').then(({ default: client }) => {
      client.get(url, { headers: { 'User-Agent': 'Pixel-Enthuellung' }, timeout: 30000 }, (r) => {
        if (r.statusCode >= 300 && r.statusCode < 400 && r.headers.location && redirects > 0) {
          r.resume(); resolve(getText(new URL(r.headers.location, url).href, redirects - 1)); return;
        }
        if (r.statusCode !== 200) { r.resume(); reject(new Error(`HTTP ${r.statusCode}`)); return; }
        const chunks = []; r.on('data', (c) => chunks.push(c)); r.on('end', () => resolve(Buffer.concat(chunks)));
      }).on('error', reject).on('timeout', function () { this.destroy(new Error('Zeitüberschreitung')); });
    });
  });
}
function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    if (e.name === 'data' || e.name === 'node_modules') continue; // Daten nie überschreiben
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    if (e.isDirectory()) copyDir(s, d); else fs.copyFileSync(s, d);
  }
}
function unzip(zip, dir) {
  return new Promise((resolve, reject) => {
    if (process.platform === 'win32') {
      execFile('powershell', ['-NoProfile', '-Command', `Expand-Archive -LiteralPath '${zip}' -DestinationPath '${dir}' -Force`], (e) => e ? reject(e) : resolve());
    } else execFile('unzip', ['-oq', zip, '-d', dir], (e) => e ? reject(e) : resolve());
  });
}
async function checkUpdate({ install = true } = {}) {
  if (TEST_MODE) return;
  upd.status = 'pruefe'; upd.meldung = 'Suche nach Updates …'; broadcast();
  try {
    const info = JSON.parse((await getText(UPDATE_BASE + 'version.json?t=' + Date.now())).toString('utf8'));
    upd.download = UPDATE_BASE + (info.file || 'pixelenthuellung.zip');
    if (!(Number(info.versionCode) > Number(VERSION.versionCode))) {
      upd.status = 'ok'; upd.meldung = `Version ${VERSION.version} ist aktuell.`; upd.neu = null; broadcast(); return;
    }
    upd.neu = info.version;
    if (!install || live.status === 'verbunden') {
      upd.status = 'wartet'; upd.meldung = `Version ${info.version} ist da – wird nach dem LIVE installiert.`; broadcast(); return;
    }
    upd.status = 'laedt'; upd.meldung = `Lade Version ${info.version} …`; broadcast();
    const zipBuf = await getText(upd.download);
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pixelenth-'));
    const zip = path.join(tmp, 'u.zip'); fs.writeFileSync(zip, zipBuf);
    const ex = path.join(tmp, 'x'); await unzip(zip, ex);
    let src = ex; const inner = fs.readdirSync(ex);
    if (inner.length === 1 && fs.statSync(path.join(ex, inner[0])).isDirectory()) src = path.join(ex, inner[0]);
    if (!fs.existsSync(path.join(src, 'server.mjs'))) throw new Error('Update-Datei unvollständig');
    const oldPkg = fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8');
    copyDir(src, ROOT);
    const newPkg = fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8');
    fs.rmSync(tmp, { recursive: true, force: true });
    if (oldPkg !== newPkg) await new Promise((r) => exec('npm install --omit=dev --no-audit --no-fund', { cwd: ROOT }, () => r()));
    upd.status = 'neustart'; upd.meldung = `Version ${info.version} installiert – startet neu …`; broadcast();
    saveNow();
    setTimeout(() => process.exit(3), 1500); // start.bat startet neu
  } catch (e) {
    upd.status = 'fehler'; upd.meldung = `Update-Prüfung fehlgeschlagen: ${e.message}`; broadcast();
  }
}

// ---------- HTTP ----------
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml' };
function send(res, code, body, type = 'application/json; charset=utf-8') {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}
function readBody(req, limit = 60 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = []; let n = 0;
    req.on('data', (c) => { n += c.length; if (n > limit) { reject(new Error('zu groß')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks))); req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;
  try {
    if (p === '/events') {
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' });
      res.write(`data: ${JSON.stringify(snapshot())}\n\n`);
      clients.add(res); req.on('close', () => clients.delete(res));
      return;
    }
    if (p === '/api/stand') return send(res, 200, snapshot());
    if (p === '/bild') {
      if (!state.bild) return send(res, 404, 'kein Bild', 'text/plain');
      const f = path.join(DATA, state.bild);
      return send(res, 200, fs.readFileSync(f), MIME[path.extname(f).toLowerCase()] || 'application/octet-stream');
    }
    if (req.method === 'POST') {
      if (p === '/api/bild') {
        const buf = await readBody(req);
        const ext = { 'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp', 'image/gif': '.gif' }[req.headers['content-type']] || '.jpg';
        for (const f of fs.readdirSync(DATA)) if (f.startsWith('bild.')) fs.rmSync(path.join(DATA, f));
        state.bild = 'bild' + ext; state.bildVersion = Date.now();
        state.seed = crypto.randomInt(1, 2 ** 31); // neue Reihenfolge für ein neues Bild
        fs.writeFileSync(path.join(DATA, state.bild), buf);
        saveNow(); broadcast(); return send(res, 200, { ok: true });
      }
      const body = JSON.parse((await readBody(req, 1e6)).toString('utf8') || '{}');
      if (p === '/api/einstellungen') {
        if (typeof body.tiktok === 'string') state.tiktok = body.tiktok.replace(/^@/, '').trim();
        if (typeof body.titel === 'string') state.titel = body.titel.slice(0, 120);
        if (typeof body.autoVerbinden === 'boolean') state.autoVerbinden = body.autoVerbinden;
        if (Number(body.ziel) >= 100) state.ziel = Math.min(10_000_000, Math.round(Number(body.ziel)));
        saveNow(); broadcast(); return send(res, 200, { ok: true });
      }
      if (p === '/api/verbinden') { connect(); return send(res, 200, { ok: true }); }
      if (p === '/api/trennen') { disconnect(); return send(res, 200, { ok: true }); }
      if (p === '/api/likes') {   // Test oder Korrektur
        if (Number.isFinite(body.setzen)) state.likes = Math.max(0, Math.round(body.setzen));
        else if (Number.isFinite(body.plus)) { addLikes(Math.round(body.plus), body.wer || 'Test'); return send(res, 200, { ok: true }); }
        save(); broadcast(); return send(res, 200, { ok: true });
      }
      if (p === '/api/neustart') { // von vorne: Zähler 0, neue Reihenfolge
        state.likes = 0; state.raum = null; state.seed = crypto.randomInt(1, 2 ** 31); live.letzter = null;
        saveNow(); broadcast(); return send(res, 200, { ok: true });
      }
      if (p === '/api/update') { checkUpdate({ install: true }); return send(res, 200, { ok: true }); }
      return send(res, 404, { fehler: 'unbekannt' });
    }
    let file = p === '/' ? 'steuerung.html' : p === '/overlay' ? 'overlay.html' : p.slice(1);
    const full = path.normalize(path.join(PUB, file));
    if (!full.startsWith(PUB) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) return send(res, 404, 'Nicht gefunden', 'text/plain');
    return send(res, 200, fs.readFileSync(full), MIME[path.extname(full)] || 'application/octet-stream');
  } catch (e) {
    console.error(e);
    return send(res, 500, { fehler: String(e.message || e) });
  }
});

server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') {
    console.log(`Pixel-Enthüllung läuft schon – öffne http://localhost:${PORT}`);
    openBrowser(); setTimeout(() => process.exit(0), 500);
  } else { console.error(e); process.exit(1); }
});
function openBrowser() {
  if (TEST_MODE || process.argv.includes('--kein-browser')) return;
  const u = `http://localhost:${PORT}/`;
  if (process.platform === 'win32') exec(`start "" "${u}"`); else if (process.platform === 'darwin') exec(`open "${u}"`);
}

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Pixel-Enthüllung ${VERSION.version}`);
  console.log(`  Steuerung:   http://localhost:${PORT}/`);
  console.log(`  Einblendung: http://localhost:${PORT}/overlay   (in OBS / TikTok LIVE Studio als Browser-Quelle 1080x1920)`);
  openBrowser();
  checkUpdate({ install: true });                                  // bei jedem Start
  setInterval(() => checkUpdate({ install: true }), 24 * 3600e3);  // und täglich
  if (state.autoVerbinden && state.tiktok && !TEST_MODE) connect();
});
process.on('SIGINT', () => { saveNow(); process.exit(0); });
