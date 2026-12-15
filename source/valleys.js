// ---- real ground along the two Himalayan routes: a square of measured relief around each named place (valleys-data.js),
// laid one after another up each route. Inside a square the ground is the real one at its real height (Copernicus GLO-30), the
// real rivers and lakes are where ESA WorldCover has them, and the places stand at their true spots. Each square fades
// out over its last VAL_FADE metres into the old procedural valley (noise.js corridorHeight), which fills the gaps between them.
// Mirrored in WGSL (wgsl.js valMix). The grids live inside DEM (dem.js fills them and sets VAL_O). ----
const VAL_FADE = 1800, VAL_GAP = 3000, VAL_HDR = 24, VAL_PADS = 3;   // VAL_GAP: made-up valley between two squares, so a high square and a low one meet by a gentle ramp, not a cliff
const VAL_START = [13000, -1600];   // south edge of the first square on each route (west: a few km past the Bhubu Jot pass)
const VALS = [];
let VAL_O = 0, VAL_GRID = 0;   // set by dem.js: start of the headers, start of the grids
(function () {
  const edge = VAL_START.slice();
  for (const M of VAL_META) {
    const V = Object.assign({}, M), H = V.H;
    V.gz = edge[V.e] + H; edge[V.e] = V.gz + H + VAL_GAP;
    V.gx = Math.round(V.e ? eastX(V.gz) : routeX(V.gz));
    V.cell = 2 * H / (V.N - 1); V.i = VALS.length;
    VALS.push(V);
  }
})();
const VAL_N = VALS.length ? VALS[0].N : 0, VAL_RN = 2 * VAL_N - 1, VAL_SZ = 2 * VAL_N * VAL_N + VAL_RN;
const VAL_END = [0, 1].map(e => Math.max(...VALS.filter(V => V.e === e).map(V => V.gz + V.H)));
// the routes now run as far as their last square; the made-up valley between and around the squares follows the real floors
// (the lowest sixth of each square's ground), and the cold desert begins past Rohtang and past Badrinath
ROUTE_END = VAL_END[0] - 1500; EROUTE_END = VAL_END[1] - 1500;
(function () {
  let raw; try { const t = atob(VAL_DEM_B64); raw = new Int16Array(t.length >> 1); for (let i = 0; i < raw.length; i++) raw[i] = t.charCodeAt(2 * i) | (t.charCodeAt(2 * i + 1) << 8); } catch (e) { return; }
  const nn = VAL_N * VAL_N, floor = VALS.map(V => { const a = Array.from(raw.subarray(V.i * nn, V.i * nn + nn)).sort((p, q) => p - q); return a[Math.floor(nn / 6)]; });
  const W = VALS.filter(V => V.e === 0), E = VALS.filter(V => V.e === 1);
  if (W.length === 5) { ROUTE_Z.splice(0, 7, 9000, 13000, ...W.map(V => V.gz)); ROUTE_FLOOR.splice(0, 7, 1400, 1800, ...W.map(V => floor[V.i])); ROUTE_DRY.splice(0, 7, 0, 0, 0.05, 0.75, 1, 1, 1); }
  if (E.length === 7) { EROUTE_Z.splice(0, 7, ...E.map(V => V.gz)); EROUTE_FLOOR.splice(0, 7, ...E.map(V => floor[V.i])); EROUTE_DRY.splice(0, 7, 0, 0, 0.1, 0.3, 1, 1, 1); }
})();
{ const k = valPlace('Mount Kailash'), v = valPlace('Mount Everest'); if (k) { KAILASH.x = k[0]; KAILASH.z = k[1]; } if (v) { EVEREST.x = v[0]; EVEREST.z = v[1]; } }
// a place's spot in the game: the square it is in, plus its true offset from the square's centre
function valPlace(name) { for (const V of VALS) { const p = V.places.find(q => q.name === name); if (p) return [V.gx + p.x, V.gz + p.z, V]; } return null; }
// weight of square i at (x, z): 1 inside, fading to 0 over the last VAL_FADE metres of each side
function valW(V, x, z) {
  const ax = Math.abs(x - V.gx), az = Math.abs(z - V.gz);
  if (ax >= V.H || az >= V.H) return 0;
  return (1 - smoothstep(V.H - VAL_FADE, V.H, ax)) * (1 - smoothstep(V.H - VAL_FADE, V.H, az));
}
function valZW(V, z) { const az = Math.abs(z - V.gz); return az >= V.H ? 0 : 1 - smoothstep(V.H - VAL_FADE, V.H, az); }
function valPost(o, N, ix, iz) { return DEM[o + Math.max(0, Math.min(N - 1, iz)) * N + Math.max(0, Math.min(N - 1, ix))]; }
// Catmull-Rom between the posts of square V's relief (metres above the sea)
function valRel(V, lx, lz) {
  const N = V.N, o = VAL_GRID + V.i * VAL_SZ;
  const gx = Math.max(0, Math.min(N - 1, (lx + V.H) / V.cell)), gz = Math.max(0, Math.min(N - 1, (lz + V.H) / V.cell));
  const ix = Math.floor(gx), iz = Math.floor(gz), tx = gx - ix, tz = gz - iz;
  const wx0 = tx * (-0.5 + tx * (1 - 0.5 * tx)), wx1 = 1 + tx * tx * (-2.5 + 1.5 * tx), wx2 = tx * (0.5 + tx * (2 - 1.5 * tx)), wx3 = tx * tx * (-0.5 + 0.5 * tx);
  const wz = [tz * (-0.5 + tz * (1 - 0.5 * tz)), 1 + tz * tz * (-2.5 + 1.5 * tz), tz * (0.5 + tz * (2 - 1.5 * tz)), tz * tz * (-0.5 + 0.5 * tz)];
  let r = 0;
  for (let j = 0; j < 4; j++) { const z = iz - 1 + j; r += (valPost(o, N, ix - 1, z) * wx0 + valPost(o, N, ix, z) * wx1 + valPost(o, N, ix + 1, z) * wx2 + valPost(o, N, ix + 2, z) * wx3) * wz[j]; }
  return r;
}
// metres to the nearest real water in square V (< 0 in it; thin rivers widened by 12 m so they still show)
function valWatD(V, lx, lz) {
  if (!(DEM[VAL_O + V.i * VAL_HDR + 4] > 0)) return 1e5;
  const N = V.N, o = VAL_GRID + V.i * VAL_SZ + N * N;
  const gx = Math.max(0, Math.min(N - 1.001, (lx + V.H) / V.cell)), gz = Math.max(0, Math.min(N - 1.001, (lz + V.H) / V.cell));
  const ix = Math.floor(gx), iz = Math.floor(gz), tx = gx - ix, tz = gz - iz, a = o + iz * N + ix;
  return (DEM[a] * (1 - tx) + DEM[a + 1] * tx) * (1 - tz) + (DEM[a + N] * (1 - tx) + DEM[a + N + 1] * tx) * tz - 12;
}
// the traced main river of square V at local z: its local x, or 1e5 where it has none
function valRiver(V, lz) {
  if (!(DEM[VAL_O + V.i * VAL_HDR + 5] > 0)) return 1e5;
  const o = VAL_GRID + V.i * VAL_SZ + 2 * V.N * V.N, f = Math.max(0, Math.min(VAL_RN - 1.001, (lz + V.H) / (V.cell / 2))), i = Math.floor(f), t = f - i;
  const a = DEM[o + i], b = DEM[o + i + 1];
  if (a > 9e4 || b > 9e4) return 1e5;
  return a + (b - a) * t;
}
// the ground of square V at world (x, z), before blending: relief, a little fine detail away from water, real water and
// the traced river let down a few metres, hubs' pads levelled
function valHeight(V, x, z) {
  const lx = x - V.gx, lz = z - V.gz, wd = valWatD(V, lx, lz);
  let h = valRel(V, lx, lz) + (fbm2(x * 0.004, z * 0.004, 3) - 0.5) * 12 * smoothstep(20, 160, wd);
  h -= 2.5 * (1 - smoothstep(-10, 30, wd));
  const rx = valRiver(V, lz);
  if (rx < 9e4) h -= 3 * (1 - smoothstep(6, 22, Math.abs(lx - rx)));
  for (let p = 0; p < VAL_PADS; p++) {
    const o = VAL_O + V.i * VAL_HDR + 8 + p * 5;
    if (!DEM[o + 2]) continue;
    const d = Math.max(Math.abs(lx - DEM[o]) - DEM[o + 2], Math.abs(lz - DEM[o + 1]) - DEM[o + 3]);
    if (d < 160) { const k = 1 - smoothstep(0, 160, d); h = h * (1 - k) + DEM[o + 4] * k; }
  }
  return h;
}
// how much of (x, z) on route e is real ground (valMixW) and that ground weighted (valMixH); the caller adds the rest
let valMixW = 0, valMixH = 0;
function valMix(x, z, e) {
  valMixW = 0; valMixH = 0;
  for (const V of VALS) {
    if (V.e !== e) continue;
    const w = valW(V, x, z);
    if (w > 0) { valMixW += w; valMixH += w * valHeight(V, x, z); }
  }
  return valMixW;
}
// real water at (x, z): metres to the nearest lake or river (< 0 in it), and how much of the spot is real ground
function valWater(x, z) {
  const e = x > 20000 ? 1 : 0; let d = 1e5;
  for (const V of VALS) {
    if (V.e !== e || valW(V, x, z) < 0.5) continue;
    const lx = x - V.gx, lz = z - V.gz, rx = valRiver(V, lz);
    d = Math.min(d, valWatD(V, lx, lz), rx < 9e4 ? Math.abs(lx - rx) - 7 : 1e5);
  }
  return d;
}
// the river's x on route e at z: the traced real river inside the squares, the procedural one between them
function valRiverX(z, e, proc) {
  let w = 0, s = 0;
  for (const V of VALS) {
    if (V.e !== e) continue;
    const k = valZW(V, z); if (k <= 0) continue;
    const rx = valRiver(V, z - V.gz);
    w += k; s += k * (rx < 9e4 ? V.gx + rx : proc);
  }
  return s + (1 - Math.min(1, w)) * proc;
}
// a square that is all lake (Chandra Taal, Pangong, Mansarovar): 1 well out on the water, 0 on the shore
function valLake(V, x, z) { const w = valW(V, x, z); return w > 0.5 ? 1 - smoothstep(-80, 0, valWatD(V, x - V.gx, z - V.gz)) : 0; }
// one pad per hub in a square (called once the hubs are placed)
let valPadsDone = false;
function valPadsInit() {
  if (valPadsDone) return; valPadsDone = true;
  const used = new Uint8Array(VALS.length);
  for (const Hb of HUBS) {
    if (Hb.w > 1) continue;
    const V = VALS.find(q => q.e === Hb.w && valW(q, Hb.x, Hb.z) > 0.99);
    if (!V || used[V.i] >= VAL_PADS) continue;
    const o = VAL_O + V.i * VAL_HDR + 8 + used[V.i]++ * 5;
    const hx = Hb.kind === HUB.AIR ? 110 : Hb.kind === HUB.RAIL ? 70 : 40, hz = Hb.kind === HUB.AIR ? 440 : Hb.kind === HUB.RAIL ? 200 : 40;
    const h = terrainHeight(Hb.x, Hb.z);
    DEM[o] = Hb.x - V.gx; DEM[o + 1] = Hb.z - V.gz; DEM[o + 2] = hx; DEM[o + 3] = hz; DEM[o + 4] = h;
  }
}
