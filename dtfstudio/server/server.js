/* DTFStudio – lokaler Helfer: liefert die Oberfläche aus und schickt Druckdaten roh an den Drucker.
   Start: node server/server.js   (Node.js 18+, keine Zusatzpakete)   → http://localhost:8095 */
'use strict';
const http = require('http');
const fs = require('fs');
const os = require('os');
const net = require('net');
const path = require('path');
const { execFile, spawn } = require('child_process');

const ROOT = path.join(__dirname, '..');
const PORT = +(process.env.PORT || 8095);
const DATA = process.env.DATA_DIR || path.join(ROOT, 'data');
const JOBS = path.join(DATA, 'jobs');
fs.mkdirSync(JOBS, { recursive: true });
const VERSION = JSON.parse(fs.readFileSync(path.join(ROOT, 'version.json'), 'utf8'));

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.wasm': 'application/wasm' };

function send(res, code, body, type = 'application/json; charset=utf-8') {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}
function readBody(req, limit = 4 << 30) {
  return new Promise((resolve, reject) => {
    const parts = []; let n = 0;
    req.on('data', (c) => { n += c.length; if (n > limit) { reject(new Error('zu groß')); req.destroy(); } else parts.push(c); });
    req.on('end', () => resolve(Buffer.concat(parts)));
    req.on('error', reject);
  });
}
const run = (cmd, args, opts = {}) => new Promise((resolve) => execFile(cmd, args, { maxBuffer: 16 << 20, windowsHide: true, ...opts }, (err, stdout, stderr) => resolve({ err, stdout: String(stdout || ''), stderr: String(stderr || '') })));

/* ---------- Drucker auflisten ---------- */
async function listPrinters() {
  if (process.platform === 'win32') {
    const ps = 'Get-Printer | Select-Object Name,DriverName,PortName,PrinterStatus | ConvertTo-Json -Compress';
    const r = await run('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', ps]);
    try { let list = JSON.parse(r.stdout || '[]'); if (!Array.isArray(list)) list = [list]; return list.map((p) => ({ name: p.Name, driver: p.DriverName, port: p.PortName })); } catch { return []; }
  }
  const r = await run('lpstat', ['-e']);
  return r.stdout.split('\n').filter(Boolean).map((n) => ({ name: n.trim(), driver: '', port: '' }));
}

/* ---------- Roh drucken ---------- */
async function printRaw(target, file) {
  if (target.startsWith('tcp:')) { // Netzwerkdrucker direkt (Port 9100)
    const [host, port] = target.slice(4).split(':');
    return new Promise((resolve) => {
      const sock = net.connect({ host, port: +(port || 9100) }, () => {
        fs.createReadStream(file).pipe(sock);
      });
      sock.setTimeout(120000, () => { sock.destroy(); resolve({ ok: false, error: 'Zeitüberschreitung beim Netzwerkdrucker' }); });
      sock.on('error', (e) => resolve({ ok: false, error: e.message }));
      sock.on('close', () => resolve({ ok: true }));
    });
  }
  if (target.startsWith('file:')) { // Testausgabe in eine Datei/Gerät (Linux: /dev/usb/lp0)
    fs.copyFileSync(file, target.slice(5)); return { ok: true };
  }
  if (process.platform === 'win32') {
    const r = await run('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(__dirname, 'rawprint.ps1'), '-Printer', target, '-File', file]);
    try { return JSON.parse(r.stdout.trim().split('\n').pop()); } catch { return { ok: false, error: (r.stderr || r.stdout || String(r.err)).slice(0, 500) }; }
  }
  const r = await run('lp', ['-d', target, '-o', 'raw', file]);
  return r.err ? { ok: false, error: r.stderr || String(r.err) } : { ok: true };
}

/* ---------- Gespeicherter Zustand (Einstellungen, Auftragsliste) ---------- */
const STATE = path.join(DATA, 'state.json');
function loadState() { try { return JSON.parse(fs.readFileSync(STATE, 'utf8')); } catch { return {}; } }
function saveState(obj) { const tmp = STATE + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(obj, null, 1)); fs.renameSync(tmp, STATE); }

/* ---------- Automatische Updates (bei jedem Start + Knopf) ---------- */
const UPDATE_URL = process.env.UPDATE_URL || 'https://www.wunsch-fabrik.dk/kalender/dtfstudio/';
function fetchBuf(url) {
  return new Promise((resolve, reject) => {
    require('https').get(url, { headers: { 'User-Agent': 'DTFStudio' } }, (r) => {
      if (r.statusCode >= 300 && r.statusCode < 400 && r.headers.location) return resolve(fetchBuf(new URL(r.headers.location, url).href));
      if (r.statusCode !== 200) { r.resume(); return reject(new Error('HTTP ' + r.statusCode)); }
      const parts = []; r.on('data', (c) => parts.push(c)); r.on('end', () => resolve(Buffer.concat(parts)));
    }).on('error', reject);
  });
}
async function checkUpdate() {
  try {
    const remote = JSON.parse((await fetchBuf(UPDATE_URL + 'version.json?' + Date.now())).toString('utf8'));
    return { ok: true, current: VERSION, remote, available: +remote.versionCode > +VERSION.versionCode };
  } catch (e) { return { ok: false, current: VERSION, error: 'Update-Prüfung fehlgeschlagen: ' + e.message }; }
}
async function applyUpdate() {
  const c = await checkUpdate();
  if (!c.ok) return c;
  if (!c.available) return { ok: true, updated: false };
  try {
    const zip = path.join(os.tmpdir(), 'dtfstudio-update.zip');
    fs.writeFileSync(zip, await fetchBuf(UPDATE_URL + (c.remote.file || 'DTFStudio.zip')));
    const tmp = path.join(os.tmpdir(), 'dtfstudio-update');
    fs.rmSync(tmp, { recursive: true, force: true });
    const r = process.platform === 'win32'
      ? await run('powershell.exe', ['-NoProfile', '-Command', `Expand-Archive -Force -LiteralPath '${zip}' -DestinationPath '${tmp}'`])
      : await run('unzip', ['-o', '-q', zip, '-d', tmp]);
    if (r.err) return { ok: false, error: 'Entpacken fehlgeschlagen: ' + (r.stderr || r.err) };
    // Programmdateien ersetzen, Daten (data/) bleiben unberührt
    let src = tmp; if (fs.existsSync(path.join(tmp, 'dtfstudio'))) src = path.join(tmp, 'dtfstudio');
    for (const d of ['web', 'engine', 'server', 'tools', 'version.json', 'start-dtfstudio.bat', 'start-dtfstudio.command', 'README.md']) {
      const from = path.join(src, d); if (!fs.existsSync(from)) continue;
      fs.cpSync(from, path.join(ROOT, d), { recursive: true, force: true });
    }
    return { ok: true, updated: true, version: c.remote.version, restart: true };
  } catch (e) { return { ok: false, error: 'Update fehlgeschlagen: ' + e.message }; }
}

const safeName =(s) => String(s || 'auftrag').replace(/[^\w\-. äöüÄÖÜß]/g, '_').slice(0, 80);

/* ---------- HTTP ---------- */
/* ---------- Wartungs-Automatik (läuft, solange der Helfer läuft) ---------- */
const escp2 = require('../engine/escp2');
const AUTO = path.join(DATA, 'automaint.json');
const loadAuto = () => { try { const a = JSON.parse(fs.readFileSync(AUTO, 'utf8')); a.last ||= {}; a.log ||= []; return a; } catch { return { last: {}, log: [] }; } };
async function autoMaintTick() {
  try {
    const st = loadState(), am = st.autoMaint; if (!am) return;
    const target = st.netIp ? 'tcp:' + String(st.netIp).trim() + ':9100' : st.printer; if (!target) return;
    const a = loadAuto(), now = Date.now(); let changed = false;
    for (const [kind, on, hours, fn, label] of [['nozzle', am.nozzleOn, am.nozzleH, 'nozzleCheck', 'Düsentest (automatisch)'], ['clean', am.cleanOn, am.cleanH, 'cleanHead', 'Kopfreinigung (automatisch)']]) {
      if (!on) { continue; }
      if (!a.last[kind]) { a.last[kind] = now; changed = true; continue; }
      if (now - a.last[kind] < Math.max(1, +hours || 72) * 36e5) continue;
      const f = path.join(os.tmpdir(), `dtf-auto-${kind}.prn`); fs.writeFileSync(f, Buffer.from(escp2.maintenance[fn]()));
      const r = await printRaw(target, f); fs.rm(f, () => {});
      a.last[kind] = now; changed = true;
      a.log.unshift({ at: now, kind, txt: r.ok ? label : label + ' – Fehler: ' + (r.error || '') }); a.log = a.log.slice(0, 50);
    }
    if (changed) fs.writeFileSync(AUTO, JSON.stringify(a));
  } catch { /* nächster Versuch in einer Minute */ }
}
setInterval(autoMaintTick, 60000);

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    const p = url.pathname;
    // Nur lokal erreichbar (Schutz vor fremden Webseiten)
    const origin = req.headers.origin;
    const AUFTRAG_ORIGIN = /^https:\/\/(www\.)?wunsch-fabrik\.dk$/;
    if (p === '/api/auftrag' && origin && AUFTRAG_ORIGIN.test(origin)) {   // nur das Auftragsprogramm darf Aufträge schicken
      res.setHeader('Access-Control-Allow-Origin', origin); res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type'); res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
      res.setHeader('Access-Control-Allow-Private-Network', 'true');
      if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
    } else if (origin && !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return send(res, 403, { error: 'nicht erlaubt' });
    // Auftragsprogramm -> DTF: {nr, kunde, qty, wMm, name, ext, data(base64)} landet im Hotfolder mit Zusatzdatei (.json)
    if (p === '/api/auftrag') {
      if (req.method === 'GET') return send(res, 200, { ok: true, version: VERSION.version });
      if (req.method !== 'POST') return send(res, 405, { error: 'POST' });
      const chunks = []; let n = 0;
      for await (const c of req) { n += c.length; if (n > 60 << 20) return send(res, 413, { error: 'Datei zu groß' }); chunks.push(c); }
      let j; try { j = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { return send(res, 400, { error: 'JSON ungültig' }); }
      const nr = String(j.nr || '').replace(/[^\w.\-]/g, '').slice(0, 40), ext = String(j.ext || 'png').toLowerCase().replace(/[^a-z0-9]/g, '');
      if (!nr || !/^(png|jpe?g|webp|svg|gif|bmp|pdf)$/.test(ext) || !j.data) return send(res, 400, { error: 'nr, ext, data nötig' });
      const HOT = path.join(DATA, 'hotfolder'); fs.mkdirSync(HOT, { recursive: true });
      const base = nr + '__' + Date.now(), meta = { nr, kunde: String(j.kunde || '').slice(0, 80), qty: Math.max(1, Math.min(500, +j.qty || 1)), wMm: +j.wMm > 0 ? +j.wMm : 0, maxWMm: +j.maxWMm > 0 ? +j.maxWMm : 0, maxHMm: +j.maxHMm > 0 ? +j.maxHMm : 0, name: String(j.name || '').slice(0, 80) };
      fs.writeFileSync(path.join(HOT, base + '.json'), JSON.stringify(meta));
      fs.writeFileSync(path.join(HOT, base + '.' + ext), Buffer.from(String(j.data), 'base64'));
      return send(res, 200, { ok: true, id: base });
    }

    if (p === '/api/version') return send(res, 200, VERSION);
    if (p === '/api/update/check') return send(res, 200, await checkUpdate());
    if (p === '/api/update/apply' && req.method === 'POST') return send(res, 200, await applyUpdate());
    if (p === '/api/restart' && req.method === 'POST') { send(res, 200, { ok: true }); setTimeout(() => process.exit(3), 300); return; }
    if (p === '/api/printers') return send(res, 200, { platform: process.platform, printers: await listPrinters() });
    if (p === '/api/state' && req.method === 'GET') return send(res, 200, loadState());
    if (p === '/api/state' && req.method === 'POST') { saveState(JSON.parse((await readBody(req, 50 << 20)).toString('utf8'))); return send(res, 200, { ok: true }); }

    if (p === '/api/print' && req.method === 'POST') {
      const target = url.searchParams.get('printer') || '';
      if (!target) return send(res, 400, { ok: false, error: 'Kein Drucker gewählt' });
      const name = safeName(url.searchParams.get('name'));
      const keep = url.searchParams.get('keep') === '1';
      const file = path.join(keep ? JOBS : os.tmpdir(), `${Date.now()}-${name}.prn`);
      const out = fs.createWriteStream(file);
      await new Promise((resolve, reject) => { req.pipe(out); out.on('finish', resolve); out.on('error', reject); req.on('error', reject); });
      const r = await printRaw(target, file);
      if (!keep) fs.rm(file, () => {});
      return send(res, 200, Object.assign(r, keep ? { saved: path.basename(file) } : {}));
    }
    if (p === '/api/automaint') return send(res, 200, loadAuto());
    if (p === '/api/jobs' && req.method === 'GET') {
      const list = fs.readdirSync(JOBS).filter((f) => f.endsWith('.prn')).map((f) => ({ file: f, size: fs.statSync(path.join(JOBS, f)).size })).sort((a, b) => (a.file < b.file ? 1 : -1));
      return send(res, 200, list);
    }
    if (p === '/api/reprint' && req.method === 'POST') {
      const f = path.join(JOBS, path.basename(url.searchParams.get('file') || ''));
      if (!fs.existsSync(f)) return send(res, 404, { ok: false, error: 'Datei fehlt' });
      return send(res, 200, await printRaw(url.searchParams.get('printer') || '', f));
    }
    if (p === '/api/jobs/delete' && req.method === 'POST') {
      const f = path.join(JOBS, path.basename(url.searchParams.get('file') || ''));
      fs.rmSync(f, { force: true }); return send(res, 200, { ok: true });
    }

    // Skripte für Photoshop / Illustrator: exportieren das Dokument als PNG in den Hotfolder
    if (p === '/api/script') {
      const HOTP = path.join(DATA, 'hotfolder'); fs.mkdirSync(HOTP, { recursive: true });
      const ai = url.searchParams.get('app') === 'ai', hp = HOTP.replace(/\\/g, '/');
      if (url.searchParams.get('app') === 'atn') { res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Disposition': 'attachment; filename="DTFStudio-Knockout.atn"' }); return fs.createReadStream(path.join(ROOT, 'integration', 'DTFStudio-Knockout.atn')).pipe(res); }
      if (url.searchParams.get('app') === 'psknock') { res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8', 'Content-Disposition': 'attachment; filename="DTFStudio-Knockout.jsx"' }); return res.end(fs.readFileSync(path.join(ROOT, 'integration', 'DTFStudio-Knockout.jsx'), 'utf8').replace('__HOT__', hp)); }
      const src = ai
        ? `#target illustrator\nvar HOT = "${hp}";\nvar d = app.activeDocument, f = new File(HOT + "/" + d.name.replace(/\\.[^.]+$/, "") + ".png");\nvar o = new ExportOptionsPNG24(); o.transparency = true; o.artBoardClipping = true; o.antiAliasing = true; o.horizontalScale = 416.67; o.verticalScale = 416.67;\nd.exportFile(f, ExportType.PNG24, o);\nalert("An DTFStudio gesendet: " + f.name);\n`
        : `#target photoshop\nvar HOT = "${hp}";\nvar d = app.activeDocument, f = new File(HOT + "/" + d.name.replace(/\\.[^.]+$/, "") + ".png");\nvar o = new PNGSaveOptions(); o.interlaced = false;\nd.saveAs(f, o, true, Extension.LOWERCASE);\nalert("An DTFStudio gesendet: " + f.name);\n`;
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8', 'Content-Disposition': `attachment; filename="An-DTFStudio-${ai ? 'Illustrator' : 'Photoshop'}.jsx"` });
      return res.end(src);
    }
    // Hotfolder: Bilder in data/hotfolder werden von der Oberfläche übernommen
    if (p.startsWith('/api/hotfolder')) {
      const HOT = path.join(DATA, 'hotfolder'); fs.mkdirSync(path.join(HOT, 'erledigt'), { recursive: true });
      const nm = path.basename(url.searchParams.get('name') || '');
      if (p === '/api/hotfolder') return send(res, 200, { path: HOT, files: fs.readdirSync(HOT).filter((f) => /\.(png|jpe?g|webp|svg|gif|bmp|pdf)$/i.test(f)) });
      if (p === '/api/hotfolder/file') { const f = path.join(HOT, nm); if (!nm || !fs.existsSync(f)) return send(res, 404, { error: 'fehlt' }); res.writeHead(200, { 'Content-Type': 'application/octet-stream' }); return fs.createReadStream(f).pipe(res); }
      if (p === '/api/hotfolder/meta') { const f = path.join(HOT, nm.replace(/\.[^.]+$/, '') + '.json'); return send(res, 200, fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {}); }
      if (p === '/api/hotfolder/done' && req.method === 'POST') { const f = path.join(HOT, nm); if (nm && fs.existsSync(f)) { fs.renameSync(f, path.join(HOT, 'erledigt', Date.now() + '-' + nm)); const jf = path.join(HOT, nm.replace(/\.[^.]+$/, '') + '.json'); if (fs.existsSync(jf)) fs.renameSync(jf, path.join(HOT, 'erledigt', Date.now() + '-' + path.basename(jf))); } return send(res, 200, { ok: true }); }
    }
    // Statische Dateien: web/ und engine/
    let rel = p === '/' ? '/web/index.html' : p;
    if (!rel.startsWith('/web/') && !rel.startsWith('/engine/')) rel = '/web' + rel;
    const file = path.normalize(path.join(ROOT, rel));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return send(res, 404, 'nicht gefunden', 'text/plain');
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    fs.createReadStream(file).pipe(res);
  } catch (e) {
    send(res, 500, { ok: false, error: e.message });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  const url = `http://localhost:${PORT}`;
  console.log(`DTFStudio ${VERSION.version} läuft: ${url}`);
  if (process.argv.includes('--open')) {
    const cmd = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]];
    spawn(cmd[0], cmd[1], { detached: true, stdio: 'ignore' }).unref();
  }
});
server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') { console.log(`DTFStudio läuft bereits auf Port ${PORT}.`); process.exit(0); }
  throw e;
});
