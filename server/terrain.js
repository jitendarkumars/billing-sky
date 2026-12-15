// ---- real ground for a pilot's home: reads Copernicus GLO-30 elevation and ESA WorldCover water around a (rounded)
// home and bakes the same 14 km grids the game ships for the monument sites. No dependencies: a tiny reader for the
// tiled, deflate-compressed GeoTIFFs both datasets use, fetched with HTTP range requests from AWS open data. ----
// Copernicus DEM GLO-30: © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS
// by the European Union and ESA. ESA WorldCover 2021 v200: © ESA WorldCover project / Copernicus Sentinel data, CC BY 4.0.
'use strict';
const https = require('https'), zlib = require('zlib');

const N = 160, HALF = 7000, CELL = 2 * HALF / (N - 1);

function getRange(url, a, b) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: { Range: 'bytes=' + a + '-' + b }, timeout: 20000 }, res => {
      if (res.statusCode === 404 || res.statusCode === 403) { res.resume(); return resolve(null); }
      if (res.statusCode !== 206 && res.statusCode !== 200) { res.resume(); return reject(new Error('HTTP ' + res.statusCode)); }
      const parts = []; res.on('data', c => parts.push(c)); res.on('end', () => resolve(Buffer.concat(parts)));
    });
    req.on('timeout', () => req.destroy(new Error('timeout'))); req.on('error', reject);
  });
}

// a classic little-endian tiled GeoTIFF (what both datasets are), one band
async function openCog(url) {
  let head = await getRange(url, 0, 131071);
  if (!head) return null;
  const at = async (off, len) => (off + len <= head.length ? head.subarray(off, off + len) : getRange(url, off, off + len - 1));
  if (head.toString('latin1', 0, 2) !== 'II' || head.readUInt16LE(2) !== 42) throw new Error('not a classic little-endian TIFF');
  const ifd = head.readUInt32LE(4), n = (await at(ifd, 2)).readUInt16LE(0), ent = await at(ifd + 2, n * 12);
  const SZ = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 11: 4, 12: 8 }, tags = {};
  for (let i = 0; i < n; i++) {
    const o = i * 12, tag = ent.readUInt16LE(o), type = ent.readUInt16LE(o + 2), count = ent.readUInt32LE(o + 4), sz = (SZ[type] || 1) * count;
    const buf = sz <= 4 ? ent.subarray(o + 8, o + 12) : await at(ent.readUInt32LE(o + 8), sz), v = [];
    for (let k = 0; k < count && k < 1e6; k++) v.push(type === 3 ? buf.readUInt16LE(k * 2) : type === 4 ? buf.readUInt32LE(k * 4) : type === 12 ? buf.readDoubleLE(k * 8) : type === 1 ? buf[k] : 0);
    tags[tag] = v;
  }
  const C = { url, w: tags[256][0], h: tags[257][0], tw: tags[322][0], th: tags[323][0], off: tags[324], cnt: tags[325],
    comp: tags[259][0], pred: (tags[317] || [1])[0], bits: tags[258][0], fmt: (tags[339] || [1])[0], cache: new Map() };
  if (C.comp !== 8) throw new Error('compression ' + C.comp + ' not supported');
  const tie = tags[33922], sc = tags[33550];
  C.px = sc[0]; C.py = sc[1]; C.x0 = tie[3]; C.y1 = tie[4]; C.x1 = C.x0 + C.w * C.px; C.y0 = C.y1 - C.h * C.py;
  C.across = Math.ceil(C.w / C.tw);
  return C;
}
async function cogTile(C, i) {
  if (C.cache.has(i)) return C.cache.get(i);
  const p = (async () => {
    const raw = await getRange(C.url, C.off[i], C.off[i] + C.cnt[i] - 1);
    const b = new Uint8Array(zlib.inflateSync(raw)), bps = C.bits / 8, rowB = C.tw * bps;
    if (C.pred === 3) {   // floating-point predictor: undo byte differencing, then un-shuffle the byte planes
      const tmp = new Uint8Array(rowB);
      for (let r = 0; r < C.th; r++) {
        const o = r * rowB;
        for (let k = 1; k < rowB; k++) b[o + k] = (b[o + k] + b[o + k - 1]) & 255;
        tmp.set(b.subarray(o, o + rowB));
        for (let j = 0; j < C.tw; j++) for (let k = 0; k < bps; k++) b[o + j * bps + k] = tmp[(bps - k - 1) * C.tw + j];
      }
    } else if (C.pred === 2 && bps === 1) { for (let r = 0; r < C.th; r++) for (let k = 1; k < C.tw; k++) b[r * C.tw + k] = (b[r * C.tw + k] + b[r * C.tw + k - 1]) & 255; }
    return C.fmt === 3 && bps === 4 ? new Float32Array(b.buffer, b.byteOffset, C.tw * C.th) : b;
  })();
  C.cache.set(i, p);
  return p;
}
// load every tile a lon/lat box needs, then sample synchronously
async function cogPrep(C, lon0, lat0, lon1, lat1) {
  const c0 = Math.max(0, Math.floor((lon0 - C.x0) / C.px) - 2), c1 = Math.min(C.w - 1, Math.ceil((lon1 - C.x0) / C.px) + 2);
  const r0 = Math.max(0, Math.floor((C.y1 - lat1) / C.py) - 2), r1 = Math.min(C.h - 1, Math.ceil((C.y1 - lat0) / C.py) + 2);
  const want = [];
  for (let ty = Math.floor(r0 / C.th); ty <= Math.floor(r1 / C.th); ty++) for (let tx = Math.floor(c0 / C.tw); tx <= Math.floor(c1 / C.tw); tx++) want.push(ty * C.across + tx);
  const got = await Promise.all(want.map(i => cogTile(C, i)));
  C.ready = new Map(want.map((i, k) => [i, got[k]]));
}
function cogPx(C, c, r) {
  c = Math.max(0, Math.min(C.w - 1, c)); r = Math.max(0, Math.min(C.h - 1, r));
  const t = C.ready.get(Math.floor(r / C.th) * C.across + Math.floor(c / C.tw));
  return t ? t[(r % C.th) * C.tw + (c % C.tw)] : 0;
}

const pad2 = (v, n) => String(Math.abs(v)).padStart(n, '0');
const demUrl = (la, lo) => { const id = 'Copernicus_DSM_COG_10_' + (la >= 0 ? 'N' : 'S') + pad2(la, 2) + '_00_' + (lo >= 0 ? 'E' : 'W') + pad2(lo, 3) + '_00_DEM'; return 'https://copernicus-dem-30m.s3.amazonaws.com/' + id + '/' + id + '.tif'; };
const wcUrl = (la, lo) => 'https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_' + (la >= 0 ? 'N' : 'S') + pad2(la, 2) + (lo >= 0 ? 'E' : 'W') + pad2(lo, 3) + '_Map.tif';

// exact Euclidean distance transform (Felzenszwalb), distances in cells to the nearest set cell
function edt(mask, n) {
  const g = new Float64Array(n * n), f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
  const pass = () => {
    let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20;
    for (let q = 1; q < n; q++) {
      let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      while (s <= z[k]) { k--; s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
      k++; v[k] = q; z[k] = s; z[k + 1] = 1e20;
    }
    k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) * (q - v[k]) + f[v[k]]; }
  };
  for (let i = 0; i < n * n; i++) g[i] = mask[i] ? 0 : 1e12;
  for (let x = 0; x < n; x++) { for (let y = 0; y < n; y++) f[y] = g[y * n + x]; pass(); for (let y = 0; y < n; y++) g[y * n + x] = d[y]; }
  for (let y = 0; y < n; y++) { for (let x = 0; x < n; x++) f[x] = g[y * n + x]; pass(); for (let x = 0; x < n; x++) g[y * n + x] = Math.sqrt(d[x]); }
  return g;
}

// the grids: Int16 metres above sea (160 x 160 posts, rows south to north) and Int8 signed distance to water (4 m units)
async function bakeHome(lat, lon) {
  const mLat = 110574, mLon = 111320 * Math.cos(lat * Math.PI / 180);
  // elevation
  const dLa = (HALF + CELL) / mLat, dLo = (HALF + CELL) / mLon, dem = new Int16Array(N * N);
  const demT = [];
  for (let la = Math.floor(lat - dLa); la <= Math.floor(lat + dLa); la++) for (let lo = Math.floor(lon - dLo); lo <= Math.floor(lon + dLo); lo++) {
    const C = await openCog(demUrl(la, lo)); if (C) { await cogPrep(C, lon - dLo, lat - dLa, lon + dLo, lat + dLa); demT.push(C); }
  }
  const height = (la, lo) => {
    for (const C of demT) {
      if (lo < C.x0 || lo >= C.x1 || la < C.y0 || la >= C.y1) continue;
      const fx = (lo - C.x0) / C.px - 0.5, fy = (C.y1 - la) / C.py - 0.5, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
      const g = (c, r) => { const v = cogPx(C, c, r); return v < -1000 || !isFinite(v) ? 0 : v; };
      return (g(x0, y0) * (1 - tx) + g(x0 + 1, y0) * tx) * (1 - ty) + (g(x0, y0 + 1) * (1 - tx) + g(x0 + 1, y0 + 1) * tx) * ty;
    }
    return 0;
  };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const lx = -HALF + i * CELL, lz = -HALF + j * CELL; let a = 0;
    for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) a += height(lat + (lz + v * CELL / 3) / mLat, lon + (lx + u * CELL / 3) / mLon);
    dem[j * N + i] = Math.round(a / 9);
  }
  // water: a 10 m mask, then its signed distance sampled at the posts
  const PX = 10, M = Math.ceil(2 * (HALF + 600) / PX), H = M * PX / 2, wet = new Uint8Array(M * M);
  const lat0 = lat - H / mLat, lat1 = lat + H / mLat, lon0 = lon - H / mLon, lon1 = lon + H / mLon;
  for (let la = Math.floor(lat0 / 3) * 3; la <= Math.floor(lat1 / 3) * 3; la += 3) for (let lo = Math.floor(lon0 / 3) * 3; lo <= Math.floor(lon1 / 3) * 3; lo += 3) {
    const C = await openCog(wcUrl(la, lo)); if (!C) continue;
    await cogPrep(C, lon0, lat0, lon1, lat1);
    for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) {
      const la2 = lat0 + (y + 0.5) * PX / mLat, lo2 = lon0 + (x + 0.5) * PX / mLon;
      if (la2 < C.y0 || la2 >= C.y1 || lo2 < C.x0 || lo2 >= C.x1) continue;
      if (cogPx(C, Math.floor((lo2 - C.x0) / C.px), Math.floor((C.y1 - la2) / C.py)) === 80) wet[y * M + x] = 1;
    }
  }
  const wat = new Int8Array(N * N).fill(127);
  if (wet.some(v => v)) {
    const dOut = edt(wet, M), dIn = edt(wet.map(v => 1 - v), M);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = Math.max(0, Math.min(M - 1, Math.round((-HALF + i * CELL + H) / PX - 0.5))), y = Math.max(0, Math.min(M - 1, Math.round((-HALF + j * CELL + H) / PX - 0.5)));
      wat[j * N + i] = Math.max(-127, Math.min(127, Math.round((dOut[y * M + x] - dIn[y * M + x]) * PX / 4)));
    }
  }
  return { dem: Buffer.from(dem.buffer).toString('base64'), wat: Buffer.from(wat.buffer).toString('base64') };
}

// one bake per rounded home, shared by everyone asking for it
const done = new Map();
function homeTerrain(lat, lon) {
  const k = lat.toFixed(1) + ',' + lon.toFixed(1);
  if (!done.has(k)) { const p = bakeHome(lat, lon); done.set(k, p); p.catch(() => done.delete(k)); }
  return done.get(k);
}
module.exports = { homeTerrain, openCog, cogTile, N };
