// Makes Bir's land once, on the developer's computer: shapes the ridge, valley and high range, lets rain carve it,
// then packs heights and land-use masks into public/places/bir.bin.gz. The game only unpacks the result.
// The shapes are sculpted from Bir Billing's real layout (launch about 2,400 m, landing about 1,400 m, the
// Dhauladhar to the north), not measured heights.
import { writeFileSync, mkdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

export const N = 768, CELL = 32, X0 = -12288, Z0 = -14336, H0 = 900, HQ = 0.25;
export const LAUNCH = [0, 0], FIELD = [200, 4700], TOWN = [-750, 4250], COLONY = [1050, 4150], TEA = [-2300, 4300];

let seed = 90210;
const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * f * (f * (f * 6 - 15) + 10), v = g * g * g * (g * (g * 6 - 15) + 10);
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
// slopes at the corners instead of values, so ridges run every way and not along a grid; -1 to 1
const grad = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * f * (f * (f * 6 - 15) + 10), v = g * g * g * (g * (g * 6 - 15) + 10);
  const d = (a, b) => { const t = hash(i + a, j + b) * 6.2831853; return Math.cos(t) * (f - a) + Math.sin(t) * (g - b); };
  return ((d(0, 0) * (1 - u) + d(1, 0) * u) * (1 - v) + (d(0, 1) * (1 - u) + d(1, 1) * u) * v) * 1.5; };
const fbm = (x, y, o) => { let a = 0.5, s = 0, n = 0; for (let i = 0; i < o; i++) { s += a * noise(x, y); n += a; a *= 0.5; const t = x * 1.6 - y * 1.2; y = x * 1.2 + y * 1.6 + 17.3; x = t + 5.1; } return s / n; };
const ridged = (x, y, o) => { let a = 0.5, s = 0, n = 0, w = 1; for (let i = 0; i < o; i++) { let r = 1 - Math.min(1, Math.abs(grad(x, y)) * 1.35); r *= r; s += a * r * w; n += a; w = Math.min(1, r * 1.8); a *= 0.5; const t = x * 1.6 - y * 1.2; y = x * 1.2 + y * 1.6 + 9.7; x = t + 31.4; } return s / n; };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const wx = i => X0 + i * CELL, wz = j => Z0 + j * CELL;
const riverX = z => 2500 + 420 * Math.sin(z * 0.0009) + 160 * Math.sin(z * 0.0027 + 1);

function shape(x, z) {
  const far = ss(300, 1700, Math.abs(x)), crestZ = (520 * Math.sin(x * 0.00061 + 0.4) + 1500 * (fbm(x / 1900, 3.3, 4) - 0.5)) * far;
  const crest = 2390 + 760 * (fbm(x / 1500, 8.8, 4) - 0.46) * ss(250, 1400, Math.abs(x));
  const d = z - crestZ;
  const valley = 1400 - (z - 4500) * 0.022 + 60 * (fbm(x / 1800, z / 1800, 4) - 0.5) + 0.00002 * 0;
  let h;
  if (d >= 0) {
    const t = clamp(d / 3700), spur = ridged(x / 1500 + 0.9 * fbm(z / 1700, x / 4000, 2), z / 4300, 5);
    h = mix(valley, crest, Math.pow(1 - t, 1.45)) + (spur - 0.4) * 760 * Math.sin(Math.PI * Math.min(1, t * 1.15)) * ss(0, 0.12, t);
  } else {
    const q = -d, dip = 1 - 0.17 * ss(0, 1700, q), rise = ss(1500, 9500, q);
    const wxx = x + 1300 * (fbm(x / 2900 + 4, z / 2900, 3) - 0.5), wzz = z + 1300 * (fbm(x / 2900 + 40, z / 2900 + 9, 3) - 0.5);
    const big = 1 - Math.min(1, 1.3 * Math.abs(grad(wxx / 4300 + 2.3 + wzz / 9000, wzz / 5200 + 0.7))), fine = ridged(wxx / 1700 + 7, wzz / 1900, 5);   // long ridges, then the side ridges on them
    h = crest * dip + 1750 * Math.pow(rise, 1.1) + (big * big * 1250 * ss(1200, 7500, q) + (fine - 0.3) * mix(420, 1150, ss(600, 6500, q))) * ss(100, 1500, q);
  }
  const rx = Math.abs(x - riverX(z)), rk = ss(2600, 4200, z);
  h -= 16 * (1 - ss(18, 190, rx)) * rk;
  return h;
}

const h = new Float64Array(N * N);
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) h[j * N + i] = shape(wx(i), wz(j)) / CELL;

// rain: each drop runs downhill, picks up soil where it speeds up and drops it where it slows (after Hans Theobald Beyer)
const DROPS = 520000, R = 2, brush = [];
{ let sum = 0; for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) { const w = Math.max(0, R + 0.5 - Math.hypot(a, b)); if (w > 0) { brush.push([a, b, w]); sum += w; } } for (const b of brush) b[2] /= sum; }
for (let n = 0; n < DROPS; n++) {
  let x = 3 + rnd() * (N - 7), y = 3 + rnd() * (N - 7), dx = 0, dy = 0, v = 1, water = 1, soil = 0;
  for (let s = 0; s < 48; s++) {
    const i = x | 0, j = y | 0, u = x - i, w = y - j, k = j * N + i, a = h[k], b = h[k + 1], c = h[k + N], d = h[k + N + 1];
    const gx = (b - a) * (1 - w) + (d - c) * w, gy = (c - a) * (1 - u) + (d - b) * u, h0 = a * (1 - u) * (1 - w) + b * u * (1 - w) + c * (1 - u) * w + d * u * w;
    dx = dx * 0.1 - gx * 0.9; dy = dy * 0.1 - gy * 0.9; const l = Math.hypot(dx, dy); if (l < 1e-9) break; dx /= l; dy /= l;
    x += dx; y += dy; if (x < 3 || y < 3 || x > N - 4 || y > N - 4) break;
    const i2 = x | 0, j2 = y | 0, u2 = x - i2, w2 = y - j2, k2 = j2 * N + i2;
    const h1 = h[k2] * (1 - u2) * (1 - w2) + h[k2 + 1] * u2 * (1 - w2) + h[k2 + N] * (1 - u2) * w2 + h[k2 + N + 1] * u2 * w2, dh = h1 - h0;
    const cap = Math.max(-dh, 0.01) * v * water * 4;
    if (soil > cap || dh > 0) { const q = dh > 0 ? Math.min(dh, soil) : (soil - cap) * 0.3; soil -= q; h[k] += q * (1 - u) * (1 - w); h[k + 1] += q * u * (1 - w); h[k + N] += q * (1 - u) * w; h[k + N + 1] += q * u * w; }
    else { const q = Math.min((cap - soil) * 0.22, -dh); for (const [p, r, ww] of brush) h[(j + r) * N + i + p] -= q * ww; soil += q; }
    v = Math.sqrt(Math.max(0, v * v - dh * 4)); water *= 0.985;
  }
}
// loose rock slides until no face is steeper than about 52 degrees, which also heals any pit a drop dug
for (let pass = 0; pass < 30; pass++) for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const k = j * N + i; for (const o of [1, N]) { const d = h[k + o] - h[k]; if (Math.abs(d) > 1.28) { const m = (Math.abs(d) - 1.28) * 0.5 * Math.sign(d); h[k] += m; h[k + o] -= m; } } }
{ const g = h.slice(); for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const k = j * N + i; h[k] = g[k] * 0.5 + (g[k - 1] + g[k + 1] + g[k - N] + g[k + N]) * 0.125; } }
for (let k = 0; k < h.length; k++) h[k] *= CELL;

// places people made level: the launch meadow, the landing field, the town and the colony
const at = (x, z) => { const fx = clamp((x - X0) / CELL, 0, N - 1.001), fz = clamp((z - Z0) / CELL, 0, N - 1.001), i = fx | 0, j = fz | 0, u = fx - i, w = fz - j, k = j * N + i; return h[k] * (1 - u) * (1 - w) + h[k + 1] * u * (1 - w) + h[k + N] * (1 - u) * w + h[k + N + 1] * u * w; };
const pad = (cx, cz, r0, r1, f) => { for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = wx(i), z = wz(j), d = Math.hypot(x - cx, z - cz); if (d < r1) h[j * N + i] = mix(f(x, z), h[j * N + i], ss(r0, r1, d)); } };
const fieldH = 1400;
pad(FIELD[0], FIELD[1], 210, 520, () => fieldH);
const th = at(...TOWN), ch = at(...COLONY);
pad(TOWN[0], TOWN[1], 330, 800, (x, z) => mix(at(x, z), th - (z - TOWN[1]) * 0.03, 0.85));
pad(COLONY[0], COLONY[1], 240, 620, (x, z) => mix(at(x, z), ch - (z - COLONY[1]) * 0.03, 0.9));
pad(LAUNCH[0], LAUNCH[1], 70, 330, (x, z) => 2400 - (z > 25 ? (z - 25) * 0.34 : (z - 25) * 0.05));   // a meadow that tips over to the south
const minH = Math.min(...Array.from({ length: N }, (_, j) => { let m = 1e9; for (let i = 0; i < N; i++) m = Math.min(m, h[j * N + i]); return m; }));

// land use, one byte each: forest, fields, tea, people (paths, yards, river beds share the last with their own range)
const M = [0, 1, 2, 3].map(() => new Float64Array(N * N));
for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
  const k = j * N + i, x = wx(i), z = wz(j), y = h[k], sl = Math.hypot(h[k + 1] - h[k - 1], h[k + N] - h[k - N]) / (2 * CELL);
  const dl = Math.hypot(x - LAUNCH[0], z - LAUNCH[1]), df = Math.hypot(x - FIELD[0], z - FIELD[1]), dt = Math.hypot(x - TOWN[0], z - TOWN[1]), dc = Math.hypot(x - COLONY[0], z - COLONY[1]), dT = Math.hypot((x - TEA[0]) * 0.75, z - TEA[1]);
  const town = Math.max(1 - ss(260, 470, dt + 120 * (noise(x / 130, z / 130) - 0.5)), 1 - ss(180, 340, dc)), river = (1 - ss(14, 60, Math.abs(x - riverX(z)))) * ss(2700, 3600, z);
  const open = Math.max(1 - ss(90, 190, dl), 1 - ss(230, 330, df), town, river);
  const tea = (1 - ss(560, 860, dT + 260 * (noise(x / 260, z / 260) - 0.5))) * (1 - ss(0.3, 0.5, sl)) * (1 - open);
  const farm = ss(3000, 3700, z + 500 * (noise(x / 500, z / 500) - 0.5)) * (1 - ss(0.16, 0.3, sl)) * (1 - ss(1520, 1640, y)) * (1 - open) * (1 - tea) * ss(0.4, 0.47, fbm(x / 700 + 50, z / 700, 4));
  const patch = fbm(x / 520 + 11, z / 520, 4);
  const forest = clamp(ss(0.36, 0.56, patch + 0.35 * ss(0.12, 0.5, sl) - 0.1 * ss(0.95, 1.4, sl)) * (1 - ss(3050, 3420, y + 260 * (patch - 0.5)))) * (1 - open) * (1 - tea) * (1 - farm);
  M[0][k] = forest; M[1][k] = farm; M[2][k] = tea; M[3][k] = river > 0.02 ? 0.5 + 0.5 * river : town * 0.45;
}

// pack: heights in quarter metres, each stored as the difference from what its neighbours predict; then the masks
const q = new Uint16Array(N * N); for (let k = 0; k < q.length; k++) q[k] = Math.round((h[k] - H0) / HQ);
const out = Buffer.alloc(N * N * 6), P = N * N;
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
  const k = j * N + i, a = i ? q[k - 1] : 0, b = j ? q[k - N] : 0, c = i && j ? q[k - N - 1] : 0, pred = i && j ? a + b - c : a + b;
  let d = (q[k] - pred) | 0; d = ((d << 1) ^ (d >> 31)) & 0xffff; out[k] = d & 255; out[P + k] = d >> 8;
  for (let m = 0; m < 4; m++) out[P * (2 + m) + k] = Math.round(M[m][k] * 15) * 17;
}
mkdirSync(new URL('../public/places/', import.meta.url), { recursive: true });
const gz = gzipSync(out, { level: 9 });
writeFileSync(new URL('../public/places/bir.bin.gz', import.meta.url), gz);
console.log('bir.bin.gz', (gz.length / 1024).toFixed(0), 'KB; heights', minH.toFixed(0), 'to', Math.max(...q.reduce((a, v) => { a[0] = Math.max(a[0], v); return a; }, [0])) * HQ + H0,
  '; launch', at(...LAUNCH).toFixed(1), 'field', at(...FIELD).toFixed(1), 'town', at(...TOWN).toFixed(1), 'colony', at(...COLONY).toFixed(1), 'tea', at(...TEA).toFixed(1));
