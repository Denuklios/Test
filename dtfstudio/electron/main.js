// DTFStudio als echtes Windows-Programm (Electron). Startet den eingebauten Server und zeigt die Oberfläche im eigenen Fenster.
const { app, BrowserWindow, shell, Menu } = require('electron');
const path = require('path'), http = require('http');
const PORT = 8095;
const ROOT = path.join(__dirname, 'dtfstudio');
const portableDir = path.dirname(process.execPath);
process.env.DATA_DIR = process.env.DATA_DIR || path.join(portableDir, 'data');
process.chdir(ROOT);

if (!app.requestSingleInstanceLock()) { app.exit(0); }
let win;
// Server beendet sich mit Code 3 nach einem Update -> Programm neu starten
const realExit = process.exit.bind(process);
process.exit = (code) => { if (code === 3) { app.relaunch(); app.exit(0); } else { app.exit(code || 0); } };

function waitServer(cb, n = 0) {
  http.get({ host: '127.0.0.1', port: PORT, path: '/', timeout: 800 }, (r) => { r.resume(); cb(); })
    .on('error', () => { if (n < 80) setTimeout(() => waitServer(cb, n + 1), 250); else cb(); });
}
function createWindow() {
  Menu.setApplicationMenu(null);
  win = new BrowserWindow({ width: 1500, height: 920, minWidth: 1000, minHeight: 650, title: 'DTFStudio', backgroundColor: '#eef0f1', autoHideMenuBar: true, show: false, webPreferences: { contextIsolation: true } });
  win.once('ready-to-show', () => win.show());
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('page-title-updated', (e) => e.preventDefault());
  win.loadURL('http://localhost:' + PORT + '/');
  win.on('closed', () => { win = null; });
}
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.whenReady().then(() => {
  require(path.join(ROOT, 'server', 'server.js'));
  waitServer(createWindow);
});
app.on('window-all-closed', () => app.quit());
