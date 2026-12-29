// Billing Sky 2 without internet. tools/offline.mjs fills in the list of files when the game is built.
// Every file is kept under its own fingerprint, so an update fetches only what changed and a wrong or half copy is never used.
// The store's name must not start with "billing-sky-": the first game's helper clears those.
'use strict';
const FILES = /*FILES*/{}, CORE = /*CORE*/[], STORE = 'bs2', BASE = new URL('./', self.location.href).href;
const key = p => BASE + p + '?h=' + FILES[p][0], known = p => Object.prototype.hasOwnProperty.call(FILES, p);
const print = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].slice(0, 6).map(v => v.toString(16).padStart(2, '0')).join('');
/** keeps a copy if it is exactly the file this version expects */
async function put(p, res) {
  const b = await res.arrayBuffer(); if (!res.ok || await print(b) !== FILES[p][0]) return false;
  await (await caches.open(STORE)).put(key(p), new Response(b, { headers: { 'content-type': res.headers.get('content-type') || 'application/octet-stream' } })); return true;
}
async function keep(list, must) {
  const c = await caches.open(STORE), have = new Set((await c.keys()).map(r => r.url)), todo = list.filter(p => known(p) && !have.has(key(p)));
  await Promise.all([0, 1, 2, 3].map(async () => { for (let p; (p = todo.shift()) !== undefined;) { try { if (!await put(p, await fetch(BASE + p, { cache: 'no-cache' })) && must) throw new Error('not the expected file: ' + p); } catch (e) { if (must) throw e; } } }));
}
self.addEventListener('install', e => e.waitUntil(keep(CORE.slice(), true)));
self.addEventListener('activate', e => e.waitUntil((async () => {
  const c = await caches.open(STORE), good = new Set(Object.keys(FILES).map(key)); await Promise.all((await c.keys()).filter(r => !good.has(r.url)).map(r => c.delete(r))); await self.clients.claim();
})()));
self.addEventListener('message', e => {
  const d = e.data || {}; if (Array.isArray(d.have)) e.waitUntil(keep(d.have.filter(p => typeof p === 'string'), false));
  // a new version takes over only when no other tab is still playing the old one
  if (d.go) e.waitUntil(self.clients.matchAll({ includeUncontrolled: true }).then(l => l.filter(w => w.url.startsWith(BASE)).length < 2 ? self.skipWaiting() : null));
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || !u.href.startsWith(BASE) || u.searchParams.has('keep')) return;
  let p = decodeURIComponent((u.origin + u.pathname).slice(BASE.length)); if (p === '') p = 'index.html';
  if (p === 'files.json') return e.respondWith(new Response(JSON.stringify(FILES), { headers: { 'content-type': 'application/json' } }));
  if (!known(p)) return;
  e.respondWith((async () => {
    const m = await caches.match(key(p), { cacheName: STORE }).catch(() => null); if (m) return m;
    const res = await fetch(r); if (res.ok && res.type === 'basic') { const copy = res.clone(); e.waitUntil(put(p, copy).catch(() => { /* full, or gone: play on */ })); } return res;
  })());
});
