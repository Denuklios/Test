// Service Worker der Web-Version (iPhone, Computer): App startet auch ohne Netz.
// Immer zuerst das Netz fragen (damit Updates sofort da sind), bei Funkloch den gespeicherten Stand nehmen.
// Schnittstelle (api.php, /api/) und Kartenkacheln werden nicht gespeichert.
const CACHE = 'gassirunde-v1';
const SHELL = [
  './', 'index.html', 'style.css', 'manifest.webmanifest', 'icon.svg', 'fonts/fonts.css',
  'js/app.js', 'js/backend.js', 'js/core.js', 'js/i18n.js', 'js/legal.js', 'js/wf-ad.js',
  'img/wf-logo.png', 'img/apple-touch-icon.png', 'data/demo-routes.json',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).catch(() => {}).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const own = url.origin === location.origin;
  const leaflet = url.hostname === 'unpkg.com' && url.pathname.includes('leaflet');
  if (!own && !leaflet) return;                                   // Kacheln, Wetter usw. direkt
  if (own && (url.pathname.endsWith('api.php') || url.pathname.includes('/api/') || url.pathname.endsWith('.apk'))) return;
  e.respondWith(
    fetch(req).then((res) => {
      if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || (req.mode === 'navigate' ? caches.match('index.html') : Response.error()))),
  );
});
