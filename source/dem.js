// ---- real ground for the site worlds: 14 km of Copernicus elevation around each site's true lat/lon ----
// 160 x 160 posts 88 m apart (dem-data.js), smoothed with Catmull-Rom between posts, 1:1 in height.
// The landmark keeps its flat plateau, the game's own rivers and seas are still cut in, and the relief fades
// back to the old procedural hills past the 7 km edge. Hubs (station, airport, helipad) get levelled pads.
// Your home ground gets the same, baked by the pilots server around your rounded home and kept on this device.
const DEM_N = 160, DEM_HALF = 7000, DEM_CELL = 2 * DEM_HALF / (DEM_N - 1);
const DEM_HDR = 48;   // per-site header: [on, centre metres, lowK, has real water, islands, sea-blue water, -, -, pads (3 x [x, z, hx, hz, h, 0, 0, 0]), islands (4 x [x, z, radius, top])]
const DEM_PADS = 3, DEM_ISLE = 32, DEM_ISLES = 4;
const DEM_HOME_KEY = 'billing-sky.home-terrain.v1';   // your home's grids, fetched once from the pilots server
const b64bytes = b => { const t = atob(b), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; };
// fill one site's grids: dem(i) = metres above sea, wat(i) = signed distance to water in 4 m units
function demFill(f, s, dem, wat) {
  const n = DEM_N * DEM_N, ns = SITES.length, S = SITES[s], o = s * n, c = dem((DEM_N >> 1) * DEM_N + (DEM_N >> 1));
  let any = 0;
  for (let i = 0; i < n; i++) { f[ns * DEM_HDR + o + i] = dem(i) - c; any |= dem(i); }
  if (!any) return;
  f[s * DEM_HDR] = 1; f[s * DEM_HDR + 1] = c;
  f[s * DEM_HDR + 2] = c < 60 ? 4.5 / Math.max(c, 1) : 0;   // coastal sites: real land from sea level up to the centre squeezed into the 6 m above the water
  // real water (ESA WorldCover): distance to the nearest river, lake or sea, metres, < 0 in it
  const wo = ns * DEM_HDR + ns * n + o;
  let wet = 0;
  for (let i = 0; i < n; i++) { const v = wat(i); f[wo + i] = v * 4; if (v < 0) wet++; }
  if (wet) { f[s * DEM_HDR + 3] = 1; f[s * DEM_HDR + 5] = c < 60 || f[wo + (DEM_N >> 1) * DEM_N + (DEM_N >> 1)] < 0 ? 1 : 0; }   // 5: sea-blue (coasts, Pangong)
  // very flat places (deltas, backwaters, salt flats): whole-metre posts would show as terraces, so soften them
  let lo = 1e9, hi = -1e9; for (let i = 0; i < n; i++) { const v = f[ns * DEM_HDR + o + i]; if (v < lo) lo = v; if (v > hi) hi = v; }
  if (hi - lo < 160) demBlur(f, ns * DEM_HDR + o, 3);
  S.alt = S.p[0][3] = 1400 - c;   // the altimeter reads real metres above the sea
  if (S.home) S.p[2][3] = Math.max(S.p[2][3], 450);   // your mohalla spreads ~800 m: keep it level and dry on the real ground
  S.dem = 1;
}
// a few passes of a 5 x 5 box blur over one site's relief grid (in place)
function demBlur(f, o, passes) {
  const N = DEM_N, t = new Float32Array(N * N);
  for (let p = 0; p < passes; p++) {
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      let a = 0, k = 0;
      for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) { const jj = j + dj, ii = i + di; if (jj < 0 || ii < 0 || jj >= N || ii >= N) continue; a += f[o + jj * N + ii]; k++; }
      t[j * N + i] = a / k;
    }
    f.set(t, o);
  }
}
// the saved home grids, if they are for the home this device has marked (a rounded point, as other pilots see it)
function demHomeSaved() {
  try {
    const t = JSON.parse(localStorage.getItem(DEM_HOME_KEY)), me = JSON.parse(localStorage.getItem('billing-sky.pilot.v1'));
    const h = me && me.home;
    return t && h && t.lat === h.lat && t.lon === h.lon && t.dem && t.wat ? t : null;
  } catch (e) { return null; }
}
const DEM = (() => {
  const n = DEM_N * DEM_N, ns = SITES.length, vo = ns * DEM_HDR + 2 * ns * n;
  const f = new Float32Array(vo + VALS.length * (VAL_HDR + VAL_SZ));   // header, relief grids, water distance grids; then the Himalayan squares (valleys.js)
  VAL_O = vo; VAL_GRID = vo + VALS.length * VAL_HDR;
  valFill(f);
  let raw, wb;
  try { raw = new Int16Array(b64bytes(DEM_B64).buffer); wb = new Int8Array(b64bytes(WATER_B64).buffer); } catch (e) { return f; }   // no data: every site stays procedural
  for (let s = 0; s < ns && (s + 1) * n <= raw.length; s++) {
    if (SITES[s].home) continue;   // the shipped data has no home: each pilot's home comes from the server (below)
    const o = s * n;
    demFill(f, s, i => raw[o + i], i => wb[o + i]);
  }
  const H = demHomeSaved(), hs = SITES.findIndex(q => q.home);
  if (H && hs >= 0) try { const d = new Int16Array(b64bytes(H.dem).buffer), w = new Int8Array(b64bytes(H.wat).buffer); if (d.length === n && w.length === n) demFill(f, hs, i => d[i], i => w[i]); } catch (e) { }
  return f;
})();
const DEM_GRID = SITES.length * DEM_HDR;
// the Himalayan squares' grids into f (valleys-data.js): header, relief (metres), water distance (metres), traced river
function valFill(f) {
  let dem, wat; try { dem = new Int16Array(b64bytes(VAL_DEM_B64).buffer); wat = new Int8Array(b64bytes(VAL_WAT_B64).buffer); } catch (e) { return; }
  const nn = VAL_N * VAL_N;
  for (const V of VALS) {
    const h = VAL_O + V.i * VAL_HDR, o = VAL_GRID + V.i * VAL_SZ;
    let wet = 0;
    for (let k = 0; k < nn; k++) { f[o + k] = dem[V.i * nn + k]; f[o + nn + k] = wat[V.i * nn + k] * 4; if (wat[V.i * nn + k] < 0) wet = 1; }
    for (let k = 0; k < VAL_RN; k++) { const r = V.river ? V.river[k] : 32767; f[o + 2 * nn + k] = r === 32767 ? 1e5 : r; }
    f[h] = V.gx; f[h + 1] = V.gz; f[h + 2] = V.H; f[h + 3] = V.cell; f[h + 4] = wet; f[h + 5] = V.river ? 1 : 0; f[h + 6] = V.e;
  }
}
function demPost(o, ix, iz) { return DEM[o + Math.max(0, Math.min(DEM_N - 1, iz)) * DEM_N + Math.max(0, Math.min(DEM_N - 1, ix))]; }
// relief (metres from the site's centre) at local lx, lz
function demRel(s, lx, lz) {
  const o = DEM_GRID + s * DEM_N * DEM_N;
  const gx = Math.max(0, Math.min(DEM_N - 1, (lx + DEM_HALF) / DEM_CELL)), gz = Math.max(0, Math.min(DEM_N - 1, (lz + DEM_HALF) / DEM_CELL));
  const ix = Math.floor(gx), iz = Math.floor(gz), tx = gx - ix, tz = gz - iz;
  const wx0 = tx * (-0.5 + tx * (1 - 0.5 * tx)), wx1 = 1 + tx * tx * (-2.5 + 1.5 * tx), wx2 = tx * (0.5 + tx * (2 - 1.5 * tx)), wx3 = tx * tx * (-0.5 + 0.5 * tx);
  if (ix > 0 && iz > 0 && ix < DEM_N - 2 && iz < DEM_N - 2) {   // all sixteen posts are on the grid: nothing to clamp
    const a = o + (iz - 1) * DEM_N + ix, b = a + DEM_N, c = b + DEM_N, d = c + DEM_N;
    return (DEM[a - 1] * wx0 + DEM[a] * wx1 + DEM[a + 1] * wx2 + DEM[a + 2] * wx3) * (tz * (-0.5 + tz * (1 - 0.5 * tz)))
      + (DEM[b - 1] * wx0 + DEM[b] * wx1 + DEM[b + 1] * wx2 + DEM[b + 2] * wx3) * (1 + tz * tz * (-2.5 + 1.5 * tz))
      + (DEM[c - 1] * wx0 + DEM[c] * wx1 + DEM[c + 1] * wx2 + DEM[c + 2] * wx3) * (tz * (0.5 + tz * (2 - 1.5 * tz)))
      + (DEM[d - 1] * wx0 + DEM[d] * wx1 + DEM[d + 1] * wx2 + DEM[d + 2] * wx3) * (tz * tz * (-0.5 + 0.5 * tz));
  }
  const wz = [tz * (-0.5 + tz * (1 - 0.5 * tz)), 1 + tz * tz * (-2.5 + 1.5 * tz), tz * (0.5 + tz * (2 - 1.5 * tz)), tz * tz * (-0.5 + 0.5 * tz)];
  let r = 0;
  for (let j = 0; j < 4; j++) {
    const z = iz - 1 + j;
    r += (demPost(o, ix - 1, z) * wx0 + demPost(o, ix, z) * wx1 + demPost(o, ix + 1, z) * wx2 + demPost(o, ix + 2, z) * wx3) * wz[j];
  }
  return r;
}
// blend weight of the real ground: 1 inside the 14 km window, fading to the procedural hills just past it
function demK(s, lx, lz) { return DEM[s * DEM_HDR] > 0 ? 1 - smoothstep(6600, 8200, Math.max(Math.abs(lx), Math.abs(lz))) : 0; }
// the land itself (before water and pads): real relief over a whisper of the procedural noise
function demLand(s, lx, lz, base, proc) {
  const k = demK(s, lx, lz);
  if (k <= 0) return proc;
  let r = demRel(s, lx, lz);
  const lowK = DEM[s * DEM_HDR + 2];
  if (lowK > 0 && r < 0) r = Math.max(r, -DEM[s * DEM_HDR + 1]) * lowK;
  return (base + r + (proc - base) * 0.05) * k + proc * (1 - k);
}
// level a pad under a hub so runways, platforms and helipads sit flat; h is the ground there before levelling
function demPads(s, lx, lz, h) {
  for (let p = 0; p < DEM_PADS; p++) {
    const o = s * DEM_HDR + 8 + p * 8;
    if (!DEM[o + 2]) continue;
    const d = Math.max(Math.abs(lx - DEM[o]) - DEM[o + 2], Math.abs(lz - DEM[o + 1]) - DEM[o + 3]);
    if (d < 160) { const k = 1 - smoothstep(0, 160, d); h = h * (1 - k) + DEM[o + 4] * k; }
  }
  return h;
}
// called once the hubs are placed: one pad per site hub (local coordinates)
let demPadsDone = false;
function demPadsInit() {
  if (demPadsDone) return; demPadsDone = true;
  const used = new Uint8Array(SITES.length);
  for (const H of HUBS) {
    if (H.x > -80000) continue;
    const s = siteIdx(H.x, H.z), S = SITES[s];
    if (!S.dem || used[s] >= DEM_PADS) continue;
    const o = s * DEM_HDR + 8 + used[s]++ * 8, lx = H.x - S.cx, lz = H.z - S.cz;
    const hx = H.kind === HUB.AIR ? 110 : H.kind === HUB.RAIL ? 70 : 40, hz = H.kind === HUB.AIR ? 440 : H.kind === HUB.RAIL ? 200 : 40;
    const h = terrainHeight(H.x, H.z);
    DEM[o] = lx; DEM[o + 1] = lz; DEM[o + 2] = hx; DEM[o + 3] = hz; DEM[o + 4] = h;
  }
}
const DEM_WAT = SITES.length * DEM_HDR + SITES.length * DEM_N * DEM_N;
// distance to real water (metres, < 0 in the water; rivers widened by 18 m so thin ones still show), 1e5 where a site has none;
// kp keeps the landmark's plateau dry
function demWaterD(s, lx, lz, kp) {
  if (!(DEM[s * DEM_HDR + 3] > 0)) return 1e5;
  const k = demK(s, lx, lz);
  if (k <= 0) return 1e5;
  const o = DEM_WAT + s * DEM_N * DEM_N;
  const gx = Math.max(0, Math.min(DEM_N - 1.001, (lx + DEM_HALF) / DEM_CELL)), gz = Math.max(0, Math.min(DEM_N - 1.001, (lz + DEM_HALF) / DEM_CELL));
  const ix = Math.floor(gx), iz = Math.floor(gz), tx = gx - ix, tz = gz - iz, a = o + iz * DEM_N + ix;
  const d = (DEM[a] * (1 - tx) + DEM[a + 1] * tx) * (1 - tz) + (DEM[a + DEM_N] * (1 - tx) + DEM[a + DEM_N + 1] * tx) * tz;
  return d - 18 + (1 - k) * 3000 + kp * 400;
}
