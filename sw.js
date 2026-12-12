// MonBudget — fonctionnement hors ligne. Ne met en cache que le code de l'application et les actus publiques.
// Les données du budget ne passent jamais par ici : elles restent chiffrées dans le stockage du téléphone.
const CACHE = 'monbudget-v5';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Réseau d'abord (avec délai max), copie en cache pour le hors ligne
function networkFirst(req, cacheKey, timeoutMs) {
  return new Promise((resolve) => {
    let done = false;
    const fallback = () => caches.match(cacheKey || req, { ignoreSearch: true }).then((r) => r || caches.match('./index.html'));
    const timer = setTimeout(() => { if (!done) { done = true; fallback().then(resolve); } }, timeoutMs);
    fetch(req, { cache: 'no-store' }).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(cacheKey || req, copy)); }
      if (!done) { done = true; clearTimeout(timer); resolve(res); }
    }).catch(() => { if (!done) { done = true; clearTimeout(timer); fallback().then(resolve); } });
  });
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;

  // Page de l'appli : toujours la dernière version si le réseau répond en moins de 4 s
  if (req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('/index.html')) {
    e.respondWith(networkFirst(req, './index.html', 4000));
    return;
  }

  // Actus : réseau d'abord, copie en cache pour le hors ligne
  if (url.pathname.endsWith('/actus.json')) {
    e.respondWith(networkFirst(req, './actus.json', 8000));
    return;
  }

  // Icônes et manifeste : cache, mis à jour en arrière-plan
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then((cached) => {
      const network = fetch(req).then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      }).catch(() => cached);
      return cached || network;
    })
  );
});
