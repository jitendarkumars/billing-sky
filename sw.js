// Billing Sky offline: made by tools/pwa.js (build f67ea06bbcde). The game is one page; keep it so it opens with no network.
'use strict';
const CACHE = 'billing-sky-f67ea06bbcde', PAGE = './index.html';
const CORE = ['./', PAGE, './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png', './icons/apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('billing-sky-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const root = () => new URL('./', self.registration.scope).pathname;
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== self.location.origin) return;
  if (r.mode === 'navigate') {
    if (u.pathname !== root() && u.pathname !== root() + 'index.html') return;   // only the game's own page is kept
    const net = fetch(r), kept = caches.match(PAGE);
    // a good page from the network replaces the kept copy (cloned before the page starts reading it)
    const saved = net.then(res => res.ok ? caches.open(CACHE).then(k => k.put(PAGE, res.clone())) : null).catch(() => {});
    // the network, unless it fails, answers with an error, or takes more than 4 s while a kept copy exists
    e.respondWith(new Promise(done => {
      let over = false; const finish = x => { if (!over && x) { over = true; done(x); } };
      net.then(res => res.ok || res.type === 'opaqueredirect' ? finish(res) : kept.then(m => finish(m || res)),
        () => kept.then(m => finish(m || Response.error())));
      setTimeout(() => kept.then(m => finish(m)), 4000);
    }));
    e.waitUntil(saved);
    return;
  }
  e.respondWith(caches.match(r).then(m => m || fetch(r)));
});
