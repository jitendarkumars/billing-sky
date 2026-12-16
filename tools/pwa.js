// ---- install to phone and play offline: the web app manifest, the icons and the service worker ----
// Made by tools/build.js next to index.html, with no dependencies: the icons are painted here pixel by pixel (a
// paraglider over the Dhauladhar at dawn) and written as PNG with node's zlib. The game is one page that loads nothing
// else, so keeping that page is all it takes to fly offline; only the pilots server (multiplayer) needs the network.
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');

const NAME = 'Billing Sky', BG = '#10141f';
// what a shared link shows on X, WhatsApp and the like. Full addresses, as their readers ask for; icons/share.jpg is 1200 x 630
const SITE = 'https://depycfgeydzm3.cloudfront.net/', SHARE_T = 'Billing Sky: fly a paraglider across India',
  SHARE_D = 'A free game in your browser, on phone or computer. Launch from Billing, then land for gully cricket, kabaddi, chai and temples. No download.';
const SHARE_HEAD = [['name', 'description', SHARE_D], ['property', 'og:type', 'website'], ['property', 'og:site_name', NAME], ['property', 'og:url', SITE],
  ['property', 'og:title', SHARE_T], ['property', 'og:description', SHARE_D], ['property', 'og:image', SITE + 'icons/share.jpg'], ['property', 'og:image:type', 'image/jpeg'],
  ['property', 'og:image:width', '1200'], ['property', 'og:image:height', '630'], ['property', 'og:image:alt', 'A paraglider over a green Himalayan valley'],
  ['name', 'twitter:card', 'summary_large_image']].map(([k, n, v]) => '<meta ' + k + '="' + n + '" content="' + v + '">').join('\n');
// the head tags: the manifest, the theme colour, the icon iOS puts on the home screen
const PWA_HEAD = '<link rel="manifest" href="manifest.webmanifest">\n<meta name="theme-color" content="' + BG + '">\n' +
  '<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-title" content="' + NAME + '">\n' +
  '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">\n<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">\n<link rel="icon" type="image/png" sizes="192x192" href="icons/icon-192.png">';
const ICONS = [['icon-192.png', 192, 'any'], ['icon-512.png', 512, 'any'], ['maskable-512.png', 512, 'maskable'], ['apple-touch-icon.png', 180, 'apple']];

// ---- PNG: 8-bit RGBA, no interlace ----
const CRC = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
function crc32(b) { let c = -1; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; }
function chunk(type, data) {
  const len = Buffer.alloc(4), td = Buffer.concat([Buffer.from(type, 'ascii'), data]), c = Buffer.alloc(4);
  len.writeUInt32BE(data.length); c.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, c]);
}
function png(w, h, rgba) {
  const stride = w * 4 + 1, raw = Buffer.alloc(stride * h);
  for (let y = 0; y < h; y++) { raw[y * stride] = 0; rgba.copy(raw, y * stride + 1, y * w * 4, (y + 1) * w * 4); }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

// ---- the picture: u right, v down, both 0..1. Returns [r, g, b] (0..1) ----
const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16) / 255);
const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * Math.max(0, Math.min(1, t)));
const SKY0 = hex('#141d38'), SKY1 = hex('#3b5687'), SKY2 = hex('#ffb36b'), SUN = hex('#ffe6b0'), BACK = hex('#58709e'), SNOW = hex('#eef2f8'), FRONT = hex('#232f4c'), WING = hex('#ff8a3c'), WING2 = hex('#e8572a'), LINE = hex('#f3ede4'), PILOT = hex('#e84a2a');
const bump = (u, c, w) => Math.exp(-(((u - c) / w) ** 2));
const backRidge = u => 0.62 - 0.08 * bump(u, 0.3, 0.12) - 0.11 * bump(u, 0.62, 0.1) - 0.05 * bump(u, 0.9, 0.09) + 0.012 * Math.sin(u * 40);
const frontRidge = u => 0.78 - 0.07 * bump(u, 0.12, 0.16) - 0.05 * bump(u, 0.8, 0.18) + 0.008 * Math.sin(u * 31 + 1);
function segDist(u, v, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((u - ax) * dx + (v - ay) * dy) / (dx * dx + dy * dy))); return Math.hypot(u - ax - dx * t, v - ay - dy * t); }
const PIL = [0.5, 0.665], RISERS = [[0.255, 0.475], [0.36, 0.37], [0.64, 0.37], [0.745, 0.475]];
function scene(u, v) {
  let c = v < 0.45 ? mix(SKY0, SKY1, v / 0.45) : mix(SKY1, SKY2, (v - 0.45) / 0.27);
  const ds = Math.hypot(u - 0.7, v - 0.62);
  c = mix(c, SUN, Math.max(0, 1 - ds / 0.2) ** 2 * 0.55);   // the glow
  if (ds < 0.075) c = SUN;
  const b = backRidge(u);
  if (v > b) c = v < 0.552 + 0.007 * Math.sin(u * 70) ? mix(SNOW, BACK, (v - b) / 0.09) : mix(BACK, FRONT, (v - b) / 0.5 * 0.6);   // snow above the snowline
  const f = frontRidge(u);
  if (v > f) c = mix(FRONT, hex('#161e33'), (v - f) / 0.2);
  // the lines, then the wing (an arc of cells), then the pilot under it
  for (const [x, y] of RISERS) if (segDist(u, v, x, y, PIL[0], PIL[1] - 0.012) < 0.0045) c = mix(c, LINE, 0.85);
  const ex = (u - 0.5) / 0.255, ey = (v - 0.475) / 0.135, e = ex * ex + ey * ey;
  if (v < 0.48 && e < 1 && e > 0.6) { const a = Math.atan2(ey, ex), cell = Math.floor((a + Math.PI) / (Math.PI / 11)); c = cell % 2 ? WING : WING2; if (e > 0.965 || e < 0.635) c = mix(c, hex('#7a2410'), 0.35); }
  if (Math.hypot(u - PIL[0], v - PIL[1]) < 0.024) c = PILOT;
  if (Math.hypot(u - PIL[0], v - PIL[1] + 0.032) < 0.012) c = hex('#ffd7a8');   // the helmet
  return c;
}
// one icon: 3 x 3 samples a pixel. 'any' is a rounded square with clear corners; 'maskable' and Apple's fill the square
// (the launcher or iOS cuts the shape; everything that matters sits inside the middle 80% circle)
function paint(size, kind) {
  const out = Buffer.alloc(size * size * 4), N = 3, rr = 0.2;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let r = 0, g = 0, b = 0, a = 0;
    for (let sy = 0; sy < N; sy++) for (let sx = 0; sx < N; sx++) {
      const u = (x + (sx + 0.5) / N) / size, v = (y + (sy + 0.5) / N) / size;
      if (kind === 'any') { const qx = Math.max(0, Math.abs(u - 0.5) - (0.5 - rr)), qy = Math.max(0, Math.abs(v - 0.5) - (0.5 - rr)); if (Math.hypot(qx, qy) > rr) continue; }
      const c = scene(u, v); r += c[0]; g += c[1]; b += c[2]; a++;
    }
    const o = (y * size + x) * 4, k = a || 1;
    out[o] = Math.round(r / k * 255); out[o + 1] = Math.round(g / k * 255); out[o + 2] = Math.round(b / k * 255); out[o + 3] = Math.round(a / (N * N) * 255);
  }
  return png(size, size, out);
}

// ---- the service worker: the page first from the network (so a new version is picked up), the kept copy when there is
// no network or it is slow; everything else of this site's own from the cache first. Nothing from other sites (the
// pilots server's WebSocket never passes through a service worker anyway). ----
function swSource(ver) {
  return `// Billing Sky offline: made by tools/pwa.js (build ${ver}). The game is one page; keep it so it opens with no network.
'use strict';
const CACHE = 'billing-sky-${ver}', PAGE = './index.html';
const CORE = ['./', PAGE, './manifest.webmanifest', ${ICONS.map(i => "'./icons/" + i[0] + "'").join(', ')}];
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
`;
}

function pwaWrite(root, html) {
  const ver = crypto.createHash('sha256').update(html).digest('hex').slice(0, 12);
  const dir = path.join(root, 'icons'); fs.mkdirSync(dir, { recursive: true });
  for (const [file, size, kind] of ICONS) fs.writeFileSync(path.join(dir, file), paint(size, kind === 'apple' ? 'maskable' : kind));
  const manifest = {
    id: './', name: NAME, short_name: NAME, description: 'A paraglider\'s yatra across India: fly from Billing over the Himalaya, Kashi and the heritage sites.',
    start_url: './', scope: './', display: 'standalone', display_override: ['fullscreen', 'standalone'], orientation: 'any',
    background_color: BG, theme_color: BG, lang: 'en', categories: ['games'],
    icons: ICONS.filter(i => i[2] !== 'apple').map(([file, size, kind]) => ({ src: 'icons/' + file, sizes: size + 'x' + size, type: 'image/png', purpose: kind })),
  };
  fs.writeFileSync(path.join(root, 'manifest.webmanifest'), JSON.stringify(manifest, null, 2) + '\n');
  fs.writeFileSync(path.join(root, 'sw.js'), swSource(ver));
  return ver;
}

module.exports = { PWA_HEAD, SHARE_HEAD, ICONS, pwaWrite, png, paint, swSource, crc32 };
