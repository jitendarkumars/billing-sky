#!/usr/bin/env node
// Fetches open map data for the places in real-list.mjs into a cache folder outside the game.
//   node tools/fetch-real.mjs <cache folder> [land|map] [place ids...]
// land: heights (Copernicus GLO-30) and land types (ESA WorldCover). map: roads, water, buildings (OpenStreetMap, ODbL).
import { writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { REAL, G, CELL, HALF, toLL } from './real-list.mjs';
const { openCog, cogTile } = createRequire(import.meta.url)('../../server/terrain.js');
async function cogPrep(C, lon0, lat0, lon1, lat1) {
  const c0 = Math.max(0, Math.floor((lon0 - C.x0) / C.px) - 2), c1 = Math.min(C.w - 1, Math.ceil((lon1 - C.x0) / C.px) + 2), r0 = Math.max(0, Math.floor((C.y1 - lat1) / C.py) - 2), r1 = Math.min(C.h - 1, Math.ceil((C.y1 - lat0) / C.py) + 2), want = [];
  for (let y = Math.floor(r0 / C.th); y <= Math.floor(r1 / C.th); y++) for (let x = Math.floor(c0 / C.tw); x <= Math.floor(c1 / C.tw); x++) want.push(y * C.across + x);
  const got = await Promise.all(want.map(i => cogTile(C, i))); C.ready = new Map(want.map((i, k) => [i, got[k]]));
}
const cogPx = (C, c, r) => { c = Math.max(0, Math.min(C.w - 1, c)); r = Math.max(0, Math.min(C.h - 1, r)); const t = C.ready.get(Math.floor(r / C.th) * C.across + Math.floor(c / C.tw)); return t ? t[(r % C.th) * C.tw + (c % C.tw)] : 0; };
const [dir, what = 'land', ...only] = process.argv.slice(2); mkdirSync(dir, { recursive: true });
const pad = (v, n) => String(v).padStart(n, '0'), list = REAL.filter(p => !only.length || only.includes(p.id));
const ns = la => (la < 0 ? 'S' : 'N') + pad(Math.abs(la), 2), ew = lo => (lo < 0 ? 'W' : 'E') + pad(Math.abs(lo), 3);
const demUrl = (la, lo) => { const id = `Copernicus_DSM_COG_10_${ns(la)}_00_${ew(lo)}_00_DEM`; return `https://copernicus-dem-30m.s3.amazonaws.com/${id}/${id}.tif`; };
const covUrl = (la, lo) => `https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_${ns(la)}${ew(lo)}_Map.tif`;
async function open(url, step, b) { const all = []; for (let la = Math.floor(b[0] / step) * step; la < b[2]; la += step) for (let lo = Math.floor(b[1] / step) * step; lo < b[3]; lo += step) { const C = await openCog(url(la, lo)); if (C) { await cogPrep(C, Math.max(b[1], lo), Math.max(b[0], la), Math.min(b[3], lo + step), Math.min(b[2], la + step)); all.push(C); } } return (la, lo) => all.find(C => lo >= C.x0 && lo < C.x1 && la > C.y0 && la <= C.y1); }
async function land(p) {
  if (existsSync(`${dir}/${p.id}.h`) && existsSync(`${dir}/${p.id}.c`)) return console.log(p.id, 'kept');
  const [n, w] = toLL(p, -HALF - 200, -HALF - 200), [s, e] = toLL(p, HALF + 200, HALF + 200), b = [s, w, n, e];
  const [dem, cov] = await Promise.all([open(demUrl, 1, b), open(covUrl, 3, b)]), h = new Float32Array(G * G), c = new Uint8Array(G * G * 9);
  const px = (C, i, j) => cogPx(C, i, j), H = (la, lo) => { const C = dem(la, lo); if (!C) return 0; const x = (lo - C.x0) / C.px - 0.5, y = (C.y1 - la) / C.py - 0.5, i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j; return (px(C, i, j) * (1 - u) + px(C, i + 1, j) * u) * (1 - v) + (px(C, i, j + 1) * (1 - u) + px(C, i + 1, j + 1) * u) * v; };
  for (let j = 0, k = 0; j < G; j++) for (let i = 0; i < G; i++, k++) {
    const x = i * CELL - HALF, z = j * CELL - HALF; h[k] = H(...toLL(p, x, z));
    for (let q = 0; q < 9; q++) { const [la, lo] = toLL(p, x + (q % 3 - 1) * 10.7, z + ((q / 3 | 0) - 1) * 10.7), C = cov(la, lo); c[k * 9 + q] = C ? px(C, Math.floor((lo - C.x0) / C.px), Math.floor((C.y1 - la) / C.py)) : 80; }
  }
  writeFileSync(`${dir}/${p.id}.h`, Buffer.from(h.buffer)); writeFileSync(`${dir}/${p.id}.c`, c);
  const t = {}; for (const v of c) t[v] = (t[v] || 0) + 1; console.log(p.id, 'land', Math.round(h.reduce((a, v) => Math.min(a, v), 1e9)), '-', Math.round(h.reduce((a, v) => Math.max(a, v), -1e9)), Object.entries(t).map(([k, v]) => k + ':' + (v / c.length * 100).toFixed(1) + '%').join(' '));
}
const wait = ms => new Promise(r => setTimeout(r, ms));
async function map(p) {
  const file = `${dir}/${p.id}.osm.json`; if (existsSync(file)) return console.log(p.id, 'kept');
  const [n, w] = toLL(p, -HALF, -HALF), [s, e] = toLL(p, HALF, HALF), B = [s, w, n, e].map(v => v.toFixed(5)).join();
  const q = `[out:json][timeout:90][bbox:${B}];(way[highway];way[building];relation[building];way[waterway];way[natural~"water|cliff|beach|sand|reef|wood"];relation[natural=water];way[railway];way[aeroway];way[historic];way[barrier=city_wall];node[tourism];node[historic];node[natural~"peak|spring|cave_entrance"];node[waterway=waterfall];node[place];node[amenity=place_of_worship];way[tourism];way[amenity];way[leisure];way[landuse~"farmland|orchard|forest"];);out geom;`;
  for (let k = 0; k < 6; k++) {
    try { const r = await fetch(['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter'][k % 2], { method: 'POST', body: new URLSearchParams({ data: q }), headers: { 'user-agent': 'game-map-builder/1.0' }, signal: AbortSignal.timeout(100000) }), t = await r.text(); if (!r.ok) throw new Error(r.status); const d = JSON.parse(t); if (d.remark) throw new Error(d.remark); if (!d.elements.length) throw new Error('empty'); writeFileSync(file, t);
      const c = f => d.elements.filter(e => e.tags && f(e.tags)).length; return console.log(p.id, 'map', (t.length / 1e6).toFixed(1) + ' MB', 'roads', c(t => t.highway), 'buildings', c(t => t.building), 'water', c(t => t.waterway || t.natural === 'water')); } catch (e) { console.log(p.id, 'try', k, String(e.message).slice(0, 80)); await wait(5000 + k * 4000); }
  } console.log(p.id, 'MISSING');
}
// two at a time: these are free public services
const jobs = list.slice(), job = async () => { for (let p; (p = jobs.shift());) { if (what === 'map') await map(p); else for (let k = 0; k < 5; k++) try { await land(p); break; } catch (e) { console.log(p.id, 'try', k, e.message); await wait(2000); } } };
await Promise.all([job(), job()]);
