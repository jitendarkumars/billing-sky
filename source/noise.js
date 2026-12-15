// ---- terrain height: mirrored in WGSL (wgsl.js). Keep formulas in sync. ----
function hash1(n) { // deterministic lattice hash in [0,1)
  const s = Math.sin(n) * 43758.5453123;
  return s - Math.floor(s);
}
// integer lattice hash: bit-exact in JS (Math.imul) and WGSL (u32), so the drawn ground and the physics ground agree
function ihash(ix, iy) {
  let h = (Math.imul(ix | 0, 374761393) + Math.imul(iy | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967296;
}
function vnoise2(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = ihash(ix, iy), b = ihash(ix + 1, iy), c = ihash(ix, iy + 1), d = ihash(ix + 1, iy + 1);
  return (a + (b - a) * ux) + ((c + (d - c) * ux) - (a + (b - a) * ux)) * uy;
}
function fbm2(x, y, oct) {
  let v = 0, amp = 0.5, s = 1;
  for (let i = 0; i < oct; i++) { v += amp * vnoise2(x * s, y * s); s *= 2.03; amp *= 0.5; }
  return v; // ~[0,1)
}
// seeded PRNG (mulberry32): deterministic, well distributed
function makeRng(seed) {
  let a = Math.floor(seed * 1000003) >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function smoothstep(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

const LAUNCH = { x: 0, z: 40, h: 2400 };
const FIELD = { x: 150, z: 4500, h: 1400, r: 320 };
const FIELD_R = 320;

// river centre line (also used by the terrain shader: keep in sync)
function riverX(z) { return 820 + Math.sin(z * 0.0035) * 220 + Math.cos(z * 0.0011) * 140; }

// ---- the long corridor north: Kangra -> Kullu/Manali -> Lahaul -> Spiti -> Ladakh (mirrored in WGSL) ----
const ROUTE_Z = [9000, 15000, 24000, 30000, 40000, 54000, 66000];
const ROUTE_FLOOR = [1400, 2000, 2600, 3300, 3700, 3500, 3600];
const ROUTE_WALL = [1200, 1900, 1900, 1800, 1300, 1500, 1400];
const ROUTE_HALF = [1500, 1000, 900, 1300, 1800, 2600, 3000];
const ROUTE_DRY = [0, 0, 0.3, 0.6, 1, 1, 1];      // 0 green monsoon valleys .. 1 cold desert
let ROUTE_END = 66000, EROUTE_END = 66000;   // where each route ends (valleys.js sets them from the real squares)
// the eastern route (map travel): Rishikesh -> Garhwal -> Kedarnath -> Badrinath -> Mansarovar / Kailash -> Everest
const EAST_X = 40000;
const EROUTE_Z = [0, 12000, 24000, 34000, 46000, 56000, 66000];
const EROUTE_FLOOR = [380, 800, 2900, 3100, 4600, 4700, 5100];
const EROUTE_WALL = [700, 1500, 2300, 2400, 1000, 1200, 2200];
const EROUTE_HALF = [1300, 700, 600, 700, 4500, 3000, 1500];
const EROUTE_DRY = [0, 0, 0.1, 0.4, 1, 1, 1];
function routeLerp(arr, z, Z) {
  Z = Z || (arr === EROUTE_FLOOR || arr === EROUTE_WALL || arr === EROUTE_HALF || arr === EROUTE_DRY ? EROUTE_Z : ROUTE_Z);
  if (z <= Z[0]) return arr[0];
  for (let i = 1; i < 7; i++) {
    if (z < Z[i]) { const t = (z - Z[i - 1]) / (Z[i] - Z[i - 1]); return arr[i - 1] + (arr[i] - arr[i - 1]) * t; }
  }
  return arr[6];
}
function routeX(z) { const q = z - 9000; return 700 * Math.sin(q * 0.00012) + 1100 * Math.sin(q * 0.00004); }
function eastX(z) { return EAST_X + 900 * Math.sin(z * 0.0001) + 600 * Math.sin(z * 0.00027); }
// centre line of whichever route (x,z) is on
function routeCX(x, z) { return x < -80000 ? SITES[siteIdx(x, z)].cx + 200 : x < -25000 ? kashiGX(z) - 40 : x > 20000 ? eastX(z) : z < 9000 ? 300 : routeX(z); }
function routeRiverProc(z, e) { return (e ? eastX(z) : routeX(z)) + Math.sin(z * 0.003) * 140 + Math.sin(z * 0.0011) * 90; }
// the river's line: the real traced river inside the real squares (valleys.js), the made-up one between them
function routeRiverX(z, e) { return valRiverX(z, e, routeRiverProc(z, e)); }
// the high lakes, all real water in their squares (valleys.js): route (0 west, 1 east), the place, how far from it the lake reaches
const LAKES = [[0, 'Chandra Taal', 1100], [0, 'Pangong Tso', 1e9], [1, 'Mansarovar', 1e9]];
function lakeK(x, z, i) {
  const L = LAKES[i], P = valPlace(L[1]);
  if (!P || Math.hypot(x - P[0], z - P[1]) > L[2]) return 0;
  return valLake(P[2], x, z);
}
// the two great peaks of the eastern route
// the two great peaks of the eastern route: real ground now (valleys.js puts them where their squares are)
const KAILASH = { x: 0, z: 0, r: 1500, top: 6638 };
const EVEREST = { x: 0, z: 0, r: 5000, top: 8849 };
// the ground of a route: the real squares where they are, the made-up valley around and between them
function corridorHeight(x, z, e) {
  const w = valMix(x, z, e);
  if (w >= 0.999) return valMixH / w;
  const h = valMixH;
  return h + (1 - w) * corridorProc(x, z, e);
}
function corridorProc(x, z, e) {
  const c = e ? eastX(z) : routeX(z), d = Math.abs(x - c);
  const Z = e ? EROUTE_Z : ROUTE_Z;
  const F = routeLerp(e ? EROUTE_FLOOR : ROUTE_FLOOR, z, Z), W = routeLerp(e ? EROUTE_WALL : ROUTE_WALL, z, Z), V = routeLerp(e ? EROUTE_HALF : ROUTE_HALF, z, Z);
  const wk = smoothstep(V, V + 2600, d);
  let h = F + (fbm2(x * 0.0008, z * 0.0008, 3) - 0.5) * 120 * (1 - wk);
  h += W * wk * (0.6 + 0.8 * fbm2(x * 0.0005 + 1.7, z * 0.0005, 4));
  const rq = 2 * fbm2(x * 0.0021, z * 0.0021, 3) - 1, rn = 1 - Math.abs(rq);
  h += rn * rn * 420 * wk;
  h += (fbm2(x * 0.004, z * 0.004, 3) - 0.5) * 40;
  h -= (1 - smoothstep(10, 40, Math.abs(x - routeRiverProc(z, e)))) * 8 * (1 - wk);
  return h;
}

// ---- Kashi (Varanasi): a separate world far to the west. The Ganga sweeps north in a crescent; ghats climb
// from the water to the old city on the west bank, flat sand on the east bank, fields all round. ----
const KASHI = { x: -60000, z: 0, wl: 1400, hw: 260, alt: 1320 };   // wl: water level; alt: shown altitude offset (80 m)
function kashiGX(z) { return KASHI.x + 400 + 0.00004 * z * z; }
function kashiHeight(x, z) {
  const d = x - kashiGX(z), W = KASHI.wl, hw = KASHI.hw;
  if (Math.abs(d) < hw) return W;
  const plain = W + 9 + (fbm2(x * 0.0009, z * 0.0009, 3) - 0.5) * 8;
  if (d < 0) { const t = smoothstep(-hw, -hw - 70, d); return W + t * 16 + (plain - W - 9) * smoothstep(-hw - 300, -hw - 1500, d); }
  return W + 0.5 + smoothstep(hw, hw + 900, d) * (plain - W - 0.5);
}
// ---- Jyotirlinga sites: ten small worlds on a grid far to the west (x < -80000), one per temple. Each has a
// terrain recipe: hills, flat-topped basalt mesas, a cliff, a river, an island in the river, or the sea. ----
// p: [cx, cz, base, alt] [hillAmp, hillF, mesaH, rOff] [rHalf, seaX, islR, padR] [soil r, g, b, canopy] [fields, rock r, g, b] [cliffX, cliffH, 0, 0]
const NONE = 1e5;
const SITES = [
  { j: 1, name: 'Somnath', p: [[0, 0, 1400, 1394], [6, 0.0008, 0, NONE], [0, 330, 0, 160], [0.50, 0.50, 0.33, 0.22], [0.5, 0.52, 0.46, 0.38], [NONE, 0, 0, 0]] },
  { j: 2, name: 'Mallikarjuna', p: [[0, 0, 1400, 940], [120, 0.0011, 0, 900], [90, NONE, 0, 220], [0.46, 0.36, 0.25, 0.85], [0.1, 0.45, 0.35, 0.30], [NONE, 0, 0, 0]] },
  { j: 3, name: 'Mahakaleshwar', p: [[0, 0, 1400, 910], [8, 0.0008, 0, 520], [45, NONE, 0, 230], [0.40, 0.35, 0.28, 0.2], [0.9, 0.30, 0.28, 0.26], [NONE, 0, 0, 0]] },
  { j: 4, name: 'Omkareshwar', p: [[0, 0, 1400, 1220], [60, 0.0012, 0, 0], [140, NONE, 380, 60], [0.50, 0.44, 0.32, 0.4], [0.3, 0.40, 0.38, 0.35], [NONE, 0, 0, 0]] },
  { j: 6, name: 'Bhimashankar', p: [[0, 0, 1400, 400], [150, 0.0009, 120, NONE], [0, NONE, 0, 200], [0.40, 0.34, 0.24, 0.95], [0.0, 0.22, 0.21, 0.20], [NONE, 0, 0, 0]] },
  { j: 8, name: 'Trimbakeshwar', p: [[0, 0, 1400, 680], [30, 0.0009, 220, -700], [20, NONE, 0, 220], [0.36, 0.33, 0.28, 0.25], [0.6, 0.24, 0.22, 0.21], [NONE, 0, 0, 0]] },
  { j: 9, name: 'Vaidyanath', p: [[0, 0, 1400, 1150], [25, 0.0007, 0, -800], [40, NONE, 0, 220], [0.56, 0.42, 0.30, 0.35], [0.8, 0.45, 0.35, 0.28], [NONE, 0, 0, 0]] },
  { j: 10, name: 'Nageshwar', p: [[0, 0, 1400, 1394], [5, 0.0008, 0, NONE], [0, 1100, 0, 260], [0.60, 0.54, 0.38, 0.12], [0.3, 0.55, 0.50, 0.42], [NONE, 0, 0, 0]] },
  { j: 11, name: 'Rameshwaram', p: [[0, 0, 1400, 1394], [4, 0.0008, 0, NONE], [0, 520, 0, 260], [0.56, 0.54, 0.38, 0.4], [0.05, 0.60, 0.55, 0.45], [NONE, 0, 0, 0]] },
  { j: 12, name: 'Grishneshwar', p: [[0, 0, 1400, 800], [20, 0.0009, 0, NONE], [0, NONE, 0, 200], [0.32, 0.28, 0.24, 0.2], [0.8, 0.42, 0.30, 0.26], [-900, 70, 0, 0]] },
  // the Monument Trail (p[5][2]: island height, for the Golden Temple in its pool)
  { m: 0, name: 'Taj Mahal', p: [[0, 0, 1400, 1230], [6, 0.0008, 0, 330], [110, NONE, 0, 260], [0.46, 0.50, 0.28, 0.3], [0.6, 0.60, 0.50, 0.40], [NONE, 0, 0, 0]] },
  { m: 1, name: 'Red Fort', p: [[0, 0, 1400, 1185], [5, 0.0008, 0, 900], [120, NONE, 0, 500], [0.50, 0.46, 0.34, 0.25], [0.5, 0.50, 0.45, 0.40], [NONE, 0, 0, 0]] },
  { m: 2, name: 'Hawa Mahal', p: [[0, 0, 1400, 970], [90, 0.0007, 0, NONE], [0, NONE, 0, 700], [0.66, 0.52, 0.38, 0.15], [0.3, 0.55, 0.42, 0.34], [NONE, 0, 0, 0]] },
  { m: 3, name: 'Golden Temple', p: [[0, 0, 1400, 1166], [4, 0.0008, 0, NONE], [90, NONE, 24, 300], [0.45, 0.48, 0.28, 0.15], [0.95, 0.50, 0.45, 0.40], [NONE, 0, 8, 0]] },
  { m: 4, name: 'Gateway of India', p: [[0, 0, 1400, 1394], [4, 0.0008, 0, NONE], [0, 70, 0, 200], [0.50, 0.48, 0.40, 0.2], [0.1, 0.50, 0.46, 0.40], [NONE, 0, 0, 0]] },
  { m: 5, name: 'Charminar', p: [[0, 0, 1400, 860], [25, 0.0012, 0, NONE], [0, NONE, 0, 500], [0.58, 0.48, 0.36, 0.15], [0.3, 0.55, 0.50, 0.45], [NONE, 0, 0, 0]] },
  { m: 6, name: 'Hampi', p: [[0, 0, 1400, 933], [70, 0.0035, 0, 700], [60, NONE, 0, 180], [0.62, 0.46, 0.32, 0.3], [0.4, 0.62, 0.52, 0.44], [NONE, 0, 0, 0]] },
  { m: 7, name: 'Konark Sun Temple', p: [[0, 0, 1400, 1394], [5, 0.0008, 0, NONE], [0, 2300, 0, 250], [0.50, 0.50, 0.32, 0.45], [0.5, 0.40, 0.36, 0.32], [NONE, 0, 0, 0]] },
  { m: 8, name: 'Meenakshi Temple', p: [[0, 0, 1400, 1265], [6, 0.0008, 0, 1000], [50, NONE, 0, 350], [0.60, 0.50, 0.38, 0.35], [0.6, 0.50, 0.45, 0.40], [NONE, 0, 0, 0]] },
  { m: 9, name: 'Jaisalmer Fort', p: [[0, 0, 1400, 1175], [45, 0.0022, 0, NONE], [0, NONE, 0, 260], [0.84, 0.68, 0.44, 0], [0, 0.70, 0.56, 0.36], [NONE, 0, 0, 0]] },
  // the Northeast and the islands
  { m: 10, name: 'Kaziranga', p: [[0, 0, 1400, 1330], [6, 0.0009, 0, 900], [280, NONE, 0, 220], [0.40, 0.50, 0.20, 0.35], [0.25, 0.45, 0.43, 0.40], [NONE, 0, 0, 0]] },
  // (no made-up river here: the streams run down the real valleys, rootBridge in monuments.js)
  { m: 11, name: 'Living Root Bridges', p: [[0, 0, 1400, 100], [170, 0.0014, 0, NONE], [0, NONE, 0, 160], [0.26, 0.34, 0.16, 0.95], [0.0, 0.32, 0.33, 0.30], [-1300, 60, 0, 0]] },
  { m: 12, name: 'Andaman Islands', p: [[0, 0, 1400, 1394], [14, 0.0012, 0, NONE], [0, 260, 0, 200], [0.42, 0.50, 0.26, 0.85], [0.0, 0.40, 0.38, 0.34], [NONE, 0, 0, 0]] },
  { m: 13, name: 'Pangong Tso', p: [[0, 0, 1400, -2850], [320, 0.0006, 0, 700], [420, NONE, 0, 260], [0.58, 0.50, 0.40, 0], [0.0, 0.52, 0.46, 0.42], [NONE, 0, 0, 0]] },
  // your own launch hill (the 25th cell of the site grid): green hills, your house, a windsock — named after your home city
  { home: 1, name: 'Home ground', p: [[0, 0, 1400, 640], [150, 0.0010, 0, NONE], [0, NONE, 0, 260], [0.36, 0.50, 0.22, 0.55], [0.45, 0.46, 0.42, 0.36], [NONE, 0, 0, 0]] },
  // ISRO's launch sites (a sixth row of the grid): flat sandy coast, scrub and casuarina, the launch pad at the centre
  { isro: 1, name: 'Sriharikota', p: [[0, 0, 1400, 1394], [3, 0.0008, 0, NONE], [0, NONE, 0, 240], [0.70, 0.64, 0.46, 0.3], [0.0, 0.66, 0.60, 0.48], [NONE, 0, 0, 0]] },
  { isro: 2, name: 'Thumba', p: [[0, 0, 1400, 1394], [8, 0.0010, 0, NONE], [0, NONE, 0, 200], [0.62, 0.52, 0.36, 0.8], [0.0, 0.55, 0.48, 0.40], [NONE, 0, 0, 0]] },
  { isro: 3, name: 'Kulasekarapattinam', p: [[0, 0, 1400, 1394], [4, 0.0008, 0, NONE], [0, NONE, 0, 220], [0.74, 0.62, 0.44, 0.25], [0.0, 0.66, 0.58, 0.46], [NONE, 0, 0, 0]] },
  // more of India's wild places (places.js): the white salt desert, the backwaters, the mangrove delta, the sea of milk
  { m: 14, name: 'Rann of Kutch', p: [[0, 0, 1400, 1394], [2, 0.0008, 0, NONE], [0, NONE, 0, 260], [0.93, 0.92, 0.88, 0], [0.0, 0.88, 0.86, 0.82], [NONE, 0, 0, 0]] },
  { m: 15, name: 'Kerala Backwaters', p: [[0, 0, 1400, 1394], [3, 0.0008, 0, NONE], [0, NONE, 0, 160], [0.30, 0.46, 0.18, 0.9], [0.7, 0.42, 0.40, 0.34], [NONE, 0, 0, 0]] },
  { m: 16, name: 'Sundarbans', p: [[0, 0, 1400, 1394], [3, 0.0008, 0, NONE], [0, NONE, 0, 160], [0.34, 0.40, 0.22, 0.95], [0.1, 0.38, 0.36, 0.32], [NONE, 0, 0, 0]] },
  { m: 17, name: 'Dudhsagar Falls', p: [[0, 0, 1400, 860], [40, 0.0010, 0, NONE], [0, NONE, 0, 70], [0.36, 0.32, 0.22, 0.95], [0.0, 0.30, 0.28, 0.26], [NONE, 0, 0, 0]] },
  // a cliff coast (p[5][3] = -1: the sea lies west, p[5][1] = the cliff over the sea): red laterite over the Arabian Sea,
  // a beach under it, and the sea breeze blowing straight onto the face in the afternoon (coast.js)
  { m: 18, name: 'Varkala Cliff', coast: 1, p: [[0, 0, 1400, 1365], [6, 0.0010, 0, NONE], [0, 200, 0, 60], [0.54, 0.36, 0.24, 0.6], [0.1, 0.60, 0.30, 0.20], [NONE, 35, 0, -1]] },
  // the eastern hills and the cold desert: Darjeeling's tea slopes on their ridge at about 2,050 m, and the Spiti valley
  // at about 3,800 m under bare peaks, Key monastery on its hill (its sky is among the darkest in India)
  { m: 19, name: 'Darjeeling Hills', p: [[0, 0, 1400, -650], [900, 0.0007, 120, NONE], [0, NONE, 0, 180], [0.22, 0.38, 0.14, 0.8], [0.0, 0.36, 0.33, 0.28], [NONE, 0, 0, 2]] },   // p[5][3] = 2: tea gardens (wgsl.js)
  { m: 20, name: 'Spiti Valley', p: [[0, 0, 1400, -2400], [900, 0.0005, 300, NONE], [0, NONE, 0, 240], [0.60, 0.52, 0.42, 0], [0.12, 0.54, 0.47, 0.41], [NONE, 0, 0, 0]] },
  // the popular places of North India (places.js hillModel), each on its real ground: the hill stations, the Kashmir valleys,
  // the high lakes and valleys of Ladakh, and the holy places of the Ganga
  { m: 21, name: 'Shimla', p: [[0, 0, 1400, 0], [500, 0.0006, 0, NONE], [0, NONE, 0, 200], [0.30, 0.36, 0.20, 0.8], [0.0, 0.42, 0.40, 0.36], [NONE, 0, 0, 0]] },
  { m: 22, name: 'McLeod Ganj', p: [[0, 0, 1400, 0], [700, 0.0006, 0, NONE], [0, NONE, 0, 170], [0.32, 0.38, 0.20, 0.75], [0.0, 0.44, 0.42, 0.40], [NONE, 0, 0, 0]] },
  { m: 23, name: 'Kasol', p: [[0, 0, 1400, 0], [700, 0.0006, 0, NONE], [0, NONE, 0, 170], [0.30, 0.36, 0.20, 0.8], [0.1, 0.42, 0.40, 0.38], [NONE, 0, 0, 0]] },
  { m: 24, name: 'Khajjiar', p: [[0, 0, 1400, 0], [400, 0.0006, 0, NONE], [0, NONE, 0, 240], [0.28, 0.46, 0.17, 0.7], [0.2, 0.40, 0.38, 0.34], [NONE, 0, 0, 0]] },
  { m: 25, name: 'Nainital', p: [[0, 0, 1400, 0], [500, 0.0006, 0, NONE], [0, NONE, 0, 170], [0.30, 0.38, 0.20, 0.75], [0.1, 0.44, 0.42, 0.38], [NONE, 0, 0, 0]] },
  { m: 26, name: 'Mussoorie', p: [[0, 0, 1400, 0], [500, 0.0006, 0, NONE], [0, NONE, 0, 180], [0.32, 0.38, 0.22, 0.7], [0.1, 0.44, 0.42, 0.38], [NONE, 0, 0, 0]] },
  { m: 27, name: 'Auli', p: [[0, 0, 1400, 0], [800, 0.0006, 0, NONE], [0, NONE, 0, 200], [0.40, 0.46, 0.26, 0.4], [0.0, 0.50, 0.48, 0.46], [NONE, 0, 0, 0]] },
  { m: 28, name: 'Haridwar', p: [[0, 0, 1400, 0], [80, 0.0006, 0, NONE], [0, NONE, 0, 220], [0.46, 0.46, 0.28, 0.4], [0.6, 0.48, 0.44, 0.38], [NONE, 0, 0, 0]] },
  { m: 29, name: 'Gulmarg', p: [[0, 0, 1400, 0], [600, 0.0006, 0, NONE], [0, NONE, 0, 240], [0.30, 0.48, 0.20, 0.5], [0.1, 0.46, 0.44, 0.42], [NONE, 0, 0, 0]] },
  { m: 30, name: 'Dal Lake', p: [[0, 0, 1400, 0], [300, 0.0006, 0, NONE], [0, NONE, 0, 200], [0.36, 0.44, 0.24, 0.4], [0.5, 0.46, 0.42, 0.38], [NONE, 0, 0, 0]] },
  { m: 31, name: 'Pahalgam', p: [[0, 0, 1400, 0], [700, 0.0006, 0, NONE], [0, NONE, 0, 220], [0.30, 0.42, 0.20, 0.6], [0.1, 0.46, 0.44, 0.42], [NONE, 0, 0, 0]] },
  { m: 32, name: 'Vaishno Devi', p: [[0, 0, 1400, 0], [500, 0.0006, 0, NONE], [0, NONE, 0, 170], [0.42, 0.40, 0.26, 0.6], [0.0, 0.48, 0.42, 0.36], [NONE, 0, 0, 0]] },
  { m: 33, name: 'Nubra Valley', p: [[0, 0, 1400, 0], [800, 0.0006, 0, NONE], [0, NONE, 0, 240], [0.62, 0.56, 0.44, 0.05], [0.15, 0.56, 0.50, 0.44], [NONE, 0, 0, 0]] },
  { m: 34, name: 'Tso Moriri', p: [[0, 0, 1400, 0], [700, 0.0006, 0, NONE], [0, NONE, 0, 220], [0.60, 0.52, 0.42, 0], [0.0, 0.54, 0.48, 0.42], [NONE, 0, 0, 0]] },
  { m: 35, name: 'Prayagraj Sangam', p: [[0, 0, 1400, 0], [6, 0.0006, 0, NONE], [0, NONE, 0, 240], [0.56, 0.52, 0.36, 0.25], [0.7, 0.52, 0.48, 0.40], [NONE, 0, 0, 0]] },
  // 15 places across India (places.js hillModel), each on its real ground: the southern hills and temples, the west's lakes,
  // ridges and caves, the Chandela and Satpura country, Puri and Bodh Gaya, and Sikkim and Arunachal in the east
  { m: 36, name: 'Munnar', p: [[0, 0, 1400, 0], [600, 0.0006, 0, NONE], [0, NONE, 0, 170], [0.24, 0.40, 0.16, 0.85], [0.0, 0.40, 0.38, 0.34], [NONE, 0, 0, 0]] },
  { m: 37, name: 'Ooty', p: [[0, 0, 1400, 0], [400, 0.0006, 0, NONE], [0, NONE, 0, 190], [0.28, 0.40, 0.20, 0.75], [0.1, 0.42, 0.40, 0.36], [NONE, 0, 0, 0]] },
  { m: 38, name: 'Mysuru Palace', p: [[0, 0, 1400, 0], [60, 0.0006, 0, NONE], [0, NONE, 0, 240], [0.52, 0.36, 0.24, 0.45], [0.6, 0.50, 0.44, 0.38], [NONE, 0, 0, 0]] },
  { m: 39, name: 'Kanyakumari', p: [[0, 0, 1400, 0], [6, 0.0006, 0, NONE], [0, NONE, 0, 200], [0.62, 0.52, 0.36, 0.4], [0.2, 0.52, 0.46, 0.40], [NONE, 0, 0, 0]] },
  { m: 40, name: 'Mahabalipuram', p: [[0, 0, 1400, 0], [4, 0.0006, 0, NONE], [0, NONE, 0, 200], [0.74, 0.66, 0.50, 0.4], [0.2, 0.60, 0.52, 0.44], [NONE, 0, 0, 0]] },
  { m: 41, name: 'Udaipur', p: [[0, 0, 1400, 0], [120, 0.0006, 0, NONE], [0, NONE, 0, 200], [0.54, 0.44, 0.30, 0.3], [0.3, 0.52, 0.46, 0.40], [NONE, 0, 0, 0]] },
  { m: 42, name: 'Kamshet', p: [[0, 0, 1400, 0], [200, 0.0006, 0, NONE], [0, NONE, 0, 220], [0.46, 0.36, 0.24, 0.6], [0.4, 0.40, 0.36, 0.32], [NONE, 0, 0, 0]] },
  { m: 43, name: 'Mount Abu', p: [[0, 0, 1400, 0], [400, 0.0006, 0, NONE], [0, NONE, 0, 170], [0.44, 0.38, 0.26, 0.5], [0.1, 0.52, 0.44, 0.38], [NONE, 0, 0, 0]] },
  { m: 44, name: 'Ajanta Caves', p: [[0, 0, 1400, 0], [150, 0.0006, 0, NONE], [0, NONE, 0, 170], [0.46, 0.38, 0.26, 0.55], [0.3, 0.46, 0.40, 0.34], [NONE, 0, 0, 0]] },
  { m: 45, name: 'Khajuraho', p: [[0, 0, 1400, 0], [40, 0.0006, 0, NONE], [0, NONE, 0, 240], [0.54, 0.46, 0.30, 0.4], [0.6, 0.62, 0.52, 0.40], [NONE, 0, 0, 0]] },
  { m: 46, name: 'Pachmarhi', p: [[0, 0, 1400, 0], [300, 0.0006, 0, NONE], [0, NONE, 0, 190], [0.38, 0.36, 0.20, 0.85], [0.1, 0.56, 0.44, 0.34], [NONE, 0, 0, 0]] },
  { m: 47, name: 'Puri', p: [[0, 0, 1400, 0], [4, 0.0006, 0, NONE], [0, NONE, 0, 220], [0.70, 0.64, 0.50, 0.4], [0.3, 0.58, 0.52, 0.44], [NONE, 0, 0, 0]] },
  { m: 48, name: 'Bodh Gaya', p: [[0, 0, 1400, 0], [40, 0.0006, 0, NONE], [0, NONE, 0, 240], [0.54, 0.50, 0.34, 0.45], [0.7, 0.50, 0.46, 0.40], [NONE, 0, 0, 0]] },
  { m: 49, name: 'Gangtok', p: [[0, 0, 1400, 0], [700, 0.0006, 0, NONE], [0, NONE, 0, 170], [0.26, 0.38, 0.18, 0.85], [0.0, 0.42, 0.40, 0.38], [NONE, 0, 0, 0]] },
  { m: 50, name: 'Tawang', p: [[0, 0, 1400, 0], [800, 0.0006, 0, NONE], [0, NONE, 0, 190], [0.30, 0.38, 0.22, 0.6], [0.1, 0.46, 0.44, 0.42], [NONE, 0, 0, 0]] },
  // 10 more (places.js hillModel, m 51 to 60): the tech hubs of Hyderabad, Gurugram and Bengaluru, Chennai's Marina,
  // and the Western Ghats and southern hills: Lonavala, Coorg, Kodaikanal, Mahabaleshwar, Goa's beaches and Jog Falls
  { m: 51, name: 'HITEC City', p: [[0, 0, 1400, 0], [60, 0.0006, 0, NONE], [0, NONE, 0, 240], [0.56, 0.44, 0.32, 0.35], [0.0, 0.56, 0.48, 0.42], [NONE, 0, 0, 0]] },
  { m: 52, name: 'Cyber City Gurugram', p: [[0, 0, 1400, 0], [30, 0.0006, 0, NONE], [0, NONE, 0, 240], [0.62, 0.54, 0.40, 0.25], [0.0, 0.58, 0.52, 0.44], [NONE, 0, 0, 0]] },
  { m: 53, name: 'Electronic City', p: [[0, 0, 1400, 0], [40, 0.0006, 0, NONE], [0, NONE, 0, 240], [0.50, 0.40, 0.30, 0.45], [0.0, 0.54, 0.46, 0.40], [NONE, 0, 0, 0]] },
  { m: 54, name: 'Marina Beach', p: [[0, 0, 1400, 0], [4, 0.0006, 0, NONE], [0, NONE, 0, 220], [0.74, 0.68, 0.54, 0.3], [0.1, 0.62, 0.56, 0.46], [NONE, 0, 0, 0]] },
  { m: 55, name: 'Lonavala', p: [[0, 0, 1400, 0], [400, 0.0006, 0, NONE], [0, NONE, 0, 190], [0.36, 0.40, 0.20, 0.8], [0.2, 0.40, 0.36, 0.32], [NONE, 0, 0, 0]] },
  { m: 56, name: 'Coorg', p: [[0, 0, 1400, 0], [400, 0.0006, 0, NONE], [0, NONE, 0, 170], [0.24, 0.38, 0.16, 0.9], [0.1, 0.42, 0.36, 0.30], [NONE, 0, 0, 0]] },
  { m: 57, name: 'Kodaikanal', p: [[0, 0, 1400, 0], [600, 0.0006, 0, NONE], [0, NONE, 0, 170], [0.28, 0.40, 0.20, 0.8], [0.0, 0.44, 0.42, 0.38], [NONE, 0, 0, 0]] },
  { m: 58, name: 'Mahabaleshwar', p: [[0, 0, 1400, 0], [500, 0.0006, 0, NONE], [0, NONE, 0, 190], [0.50, 0.30, 0.20, 0.75], [0.3, 0.46, 0.30, 0.24], [NONE, 0, 0, 0]] },
  { m: 59, name: 'Goa Beaches', p: [[0, 0, 1400, 0], [6, 0.0006, 0, NONE], [0, NONE, 0, 200], [0.66, 0.56, 0.40, 0.5], [0.2, 0.52, 0.40, 0.30], [NONE, 0, 0, 0]] },
  { m: 60, name: 'Jog Falls', p: [[0, 0, 1400, 0], [300, 0.0006, 0, NONE], [0, NONE, 0, 170], [0.26, 0.40, 0.18, 0.9], [0.0, 0.40, 0.38, 0.34], [NONE, 0, 0, 0]] },
  // 13 more (places.js hillModel, m 61 to 73): the forts and tigers of Rajasthan, Sanchi, the Statue of Unity, Dholavira, Puducherry,
  // Chilika, Gokarna, and the North-east and forests: Majuli, Loktak, Ziro and Jim Corbett
  { m: 61, name: 'Chittorgarh', p: [[0, 0, 1400, 0], [200, 0.0006, 0, NONE], [0, NONE, 0, 220], [0.54, 0.44, 0.30, 0.35], [0.4, 0.52, 0.46, 0.40], [NONE, 0, 0, 0]] },
  { m: 62, name: 'Kumbhalgarh', p: [[0, 0, 1400, 0], [500, 0.0006, 0, NONE], [0, NONE, 0, 190], [0.46, 0.40, 0.26, 0.55], [0.2, 0.50, 0.44, 0.38], [NONE, 0, 0, 0]] },
  { m: 63, name: 'Ranthambore Fort', p: [[0, 0, 1400, 0], [250, 0.0006, 0, NONE], [0, NONE, 0, 190], [0.50, 0.42, 0.28, 0.6], [0.2, 0.52, 0.44, 0.36], [NONE, 0, 0, 0]] },
  { m: 64, name: 'Sanchi', p: [[0, 0, 1400, 0], [80, 0.0006, 0, NONE], [0, NONE, 0, 230], [0.50, 0.42, 0.28, 0.45], [0.6, 0.56, 0.48, 0.40], [NONE, 0, 0, 0]] },
  { m: 65, name: 'Statue of Unity', p: [[0, 0, 1400, 0], [100, 0.0006, 0, NONE], [0, NONE, 0, 200], [0.46, 0.40, 0.26, 0.6], [0.3, 0.50, 0.44, 0.38], [NONE, 0, 0, 0]] },
  { m: 66, name: 'Dholavira Citadel', p: [[0, 0, 1400, 0], [20, 0.0006, 0, NONE], [0, NONE, 0, 240], [0.72, 0.66, 0.54, 0.1], [0.0, 0.66, 0.60, 0.50], [NONE, 0, 0, 0]] },
  { m: 67, name: 'Puducherry', p: [[0, 0, 1400, 0], [4, 0.0006, 0, NONE], [0, NONE, 0, 220], [0.70, 0.62, 0.48, 0.45], [0.3, 0.58, 0.52, 0.44], [NONE, 0, 0, 0]] },
  { m: 68, name: 'Chilika', p: [[0, 0, 1400, 0], [4, 0.0006, 0, NONE], [0, NONE, 0, 220], [0.62, 0.58, 0.44, 0.5], [0.3, 0.54, 0.50, 0.42], [NONE, 0, 0, 0]] },
  { m: 69, name: 'Gokarna', p: [[0, 0, 1400, 0], [60, 0.0006, 0, NONE], [0, NONE, 0, 190], [0.56, 0.44, 0.30, 0.7], [0.2, 0.48, 0.36, 0.28], [NONE, 0, 0, 0]] },
  { m: 70, name: 'Majuli', p: [[0, 0, 1400, 0], [6, 0.0006, 0, NONE], [0, NONE, 0, 240], [0.52, 0.50, 0.36, 0.6], [0.7, 0.50, 0.46, 0.40], [NONE, 0, 0, 0]] },
  { m: 71, name: 'Loktak Lake', p: [[0, 0, 1400, 0], [20, 0.0006, 0, NONE], [0, NONE, 0, 220], [0.40, 0.44, 0.26, 0.6], [0.5, 0.46, 0.42, 0.36], [NONE, 0, 0, 0]] },
  { m: 72, name: 'Ziro', p: [[0, 0, 1400, 0], [300, 0.0006, 0, NONE], [0, NONE, 0, 200], [0.34, 0.40, 0.22, 0.8], [0.5, 0.44, 0.40, 0.34], [NONE, 0, 0, 0]] },
  { m: 73, name: 'Jim Corbett', p: [[0, 0, 1400, 0], [300, 0.0006, 0, NONE], [0, NONE, 0, 190], [0.30, 0.38, 0.20, 0.9], [0.0, 0.46, 0.42, 0.36], [NONE, 0, 0, 0]] },
  // 15 more (places.js hillModel, m 74 to 88): haunted legends, amusement parks, giant statues, great bridges and famous wonders
  { m: 74, name: 'Bhangarh Fort', p: [[0, 0, 1400, 0], [300, 0.0006, 0, NONE], [0, NONE, 0, 200], [0.54, 0.46, 0.32, 0.5], [0.3, 0.52, 0.46, 0.40], [NONE, 0, 0, 0]] },
  { m: 75, name: 'Agrasen ki Baoli', p: [[0, 0, 1400, 0], [15, 0.0006, 0, NONE], [0, NONE, 0, 240], [0.56, 0.50, 0.38, 0.45], [0.0, 0.56, 0.52, 0.46], [NONE, 0, 0, 0]] },
  { m: 76, name: 'Dumas Beach', p: [[0, 0, 1400, 0], [4, 0.0006, 0, NONE], [0, NONE, 0, 220], [0.34, 0.31, 0.28, 0.5], [0.3, 0.50, 0.46, 0.40], [NONE, 0, 0, 0]] },
  { m: 77, name: 'Wonderla', p: [[0, 0, 1400, 0], [80, 0.0006, 0, NONE], [0, NONE, 0, 200], [0.58, 0.42, 0.30, 0.55], [0.4, 0.50, 0.44, 0.38], [NONE, 0, 0, 0]] },
  { m: 78, name: 'Imagicaa', p: [[0, 0, 1400, 0], [300, 0.0006, 0, NONE], [0, NONE, 0, 200], [0.50, 0.40, 0.28, 0.7], [0.3, 0.46, 0.40, 0.34], [NONE, 0, 0, 0]] },
  { m: 79, name: 'EsselWorld', p: [[0, 0, 1400, 0], [15, 0.0006, 0, NONE], [0, NONE, 0, 220], [0.56, 0.50, 0.38, 0.6], [0.2, 0.50, 0.46, 0.40], [NONE, 0, 0, 0]] },
  { m: 80, name: 'Statue of Equality', p: [[0, 0, 1400, 0], [60, 0.0006, 0, NONE], [0, NONE, 0, 220], [0.60, 0.48, 0.34, 0.45], [0.4, 0.56, 0.50, 0.44], [NONE, 0, 0, 0]] },
  { m: 81, name: 'Adiyogi', p: [[0, 0, 1400, 0], [400, 0.0006, 0, NONE], [0, NONE, 0, 200], [0.46, 0.40, 0.26, 0.8], [0.2, 0.46, 0.42, 0.36], [NONE, 0, 0, 0]] },
  { m: 82, name: 'Statue of Belief', p: [[0, 0, 1400, 0], [150, 0.0006, 0, NONE], [0, NONE, 0, 200], [0.52, 0.44, 0.30, 0.45], [0.3, 0.52, 0.46, 0.40], [NONE, 0, 0, 0]] },
  { m: 83, name: 'Howrah Bridge', p: [[0, 0, 1400, 0], [4, 0.0006, 0, NONE], [0, NONE, 0, 230], [0.54, 0.50, 0.40, 0.5], [0.0, 0.56, 0.52, 0.46], [NONE, 0, 0, 0]] },
  { m: 84, name: 'Atal Setu', p: [[0, 0, 1400, 0], [10, 0.0006, 0, NONE], [0, NONE, 0, 230], [0.54, 0.50, 0.40, 0.4], [0.0, 0.56, 0.52, 0.46], [NONE, 0, 0, 0]] },
  { m: 85, name: 'Bogibeel Bridge', p: [[0, 0, 1400, 0], [6, 0.0006, 0, NONE], [0, NONE, 0, 230], [0.50, 0.50, 0.36, 0.7], [0.6, 0.50, 0.46, 0.40], [NONE, 0, 0, 0]] },
  { m: 86, name: 'Rock Garden', p: [[0, 0, 1400, 0], [120, 0.0006, 0, NONE], [0, NONE, 0, 210], [0.52, 0.46, 0.34, 0.6], [0.3, 0.52, 0.48, 0.42], [NONE, 0, 0, 0]] },
  { m: 87, name: 'Gol Gumbaz', p: [[0, 0, 1400, 0], [40, 0.0006, 0, NONE], [0, NONE, 0, 230], [0.50, 0.42, 0.32, 0.35], [0.5, 0.52, 0.48, 0.42], [NONE, 0, 0, 0]] },
  { m: 88, name: 'Lepakshi', p: [[0, 0, 1400, 0], [80, 0.0006, 0, NONE], [0, NONE, 0, 220], [0.56, 0.46, 0.32, 0.4], [0.4, 0.54, 0.48, 0.42], [NONE, 0, 0, 0]] },
];
SITES.forEach((S, i) => { S.i = i; S.p[0][0] = -95000 - Math.floor(i / 5) * 30000; S.p[0][1] = -75000 + (i % 5) * 30000; S.cx = S.p[0][0]; S.cz = S.p[0][1]; S.wl = S.p[0][2] - (S.p[5][3] < 0 ? S.p[5][1] : 6); S.alt = S.p[0][3]; });
// the grid: five sites a row along z, rows every 30 km further west (row 0 centred on x = -95000)
let siteGate = null;   // while the sites are still being built behind the menu: finishes them before anything can ask about one (game.js)
function siteIdx(x, z) { if (siteGate !== null) siteGate(); return Math.min(SITES.length - 1, (x < -110000 ? (Math.floor((-110000 - x) / 30000) + 1) * 5 : 0) + Math.max(0, Math.min(4, Math.floor((z + 90000) / 30000)))); }
function siteRiverX(S, lz) { return S.p[1][3] + Math.sin(lz * 0.0006) * 300; }
// with real ground, the game's own river (kept for the ghats and tasks by the landmark) only runs where the land is at the
// landmark's level, and fades out 2 km up and down stream, leaving the real rivers
function siteRiverK(h, base, lz) { return (1 - smoothstep(8, 20, Math.abs(h - base))) * (1 - smoothstep(1800, 2600, Math.abs(lz))); }
function siteProc(S, x, z) {   // the site's own hills, mesas and cliff, before any measured ground
  const P = S.p;
  let h = P[0][2] + P[1][0] * (fbm2(x * P[1][1], z * P[1][1], 4) - 0.45) * 2;
  if (P[1][2] > 0) h += P[1][2] * smoothstep(0.52, 0.58, fbm2(x * 0.0006 + 5.0, z * 0.0006, 3));
  if (P[5][0] < NONE) h += P[5][1] * smoothstep(P[5][0], P[5][0] - 35, x - S.cx);
  return h;
}
// metres inside the beach of the nearest made island (circuits.js), or below 0 outside them all
const ISLE_BEACH = 45, ISLE_SIDE = 70;
function siteIsle(s, lx, lz) {
  let d = -1; for (let o = s * DEM_HDR + DEM_ISLE, e = o + DEM[s * DEM_HDR + 4] * 4; o < e; o += 4) d = Math.max(d, DEM[o + 2] + ISLE_BEACH - Math.hypot(lx - DEM[o], lz - DEM[o + 1]));
  return d;
}
function siteHeight(x, z) {
  const S = SITES[siteIdx(x, z)], P = S.p, lx = x - S.cx, lz = z - S.cz, base = P[0][2], wl = base - 6;
  const pd = Math.sqrt(lx * lx + lz * lz), kp = 1 - smoothstep(P[2][3], P[2][3] * 2.2, pd);
  let h = base;
  if (kp < 1) {   // (on the landmark's plateau the land is level: no need to work out what it replaces)
    h = siteProc(S, x, z);
    if (S.dem) h = demLand(S.i, lx, lz, base, h);   // the real ground (dem.js)
    h = h * (1 - kp) + base * kp;
  }
  if (S.dem) {
    h = demPads(S.i, lx, lz, h);
    const wr = demWaterD(S.i, lx, lz, kp);   // real coast or lake
    if (wr < 1e4) h -= 2.5 * (1 - smoothstep(-10, 30, wr));
  }
  if (P[2][0] > 0) {
    const dr = Math.abs(lx - siteRiverX(S, lz));
    const c = dr < P[2][0] ? wl : h * smoothstep(P[2][0], P[2][0] + 180, dr) + (wl + 1.5) * (1 - smoothstep(P[2][0], P[2][0] + 180, dr));
    const fw = S.dem ? siteRiverK(h, base, lz) : 1;
    h = h * (1 - fw) + c * fw;
  }
  if (P[2][1] < NONE) {
    const sx = (P[5][3] < 0 ? -lx : lx) - P[2][1] - Math.sin(lz * 0.0004) * 200;
    if (P[5][3] < 0) h = coastH(h, sx, base - P[5][1]);
    else h = sx > 0 ? wl : h * (1 - smoothstep(-250, 0, sx)) + (wl + 1) * smoothstep(-250, 0, sx);
  }
  if (P[2][2] > 0 && pd < P[2][2] + P[2][0]) h = pd < P[2][2] ? wl + 3 + (P[5][2] || 40) * smoothstep(P[2][2], P[2][2] * 0.35, pd) : wl;
  if (S.dem) for (let o = S.i * DEM_HDR + DEM_ISLE, e = o + DEM[S.i * DEM_HDR + 4] * 4; o < e; o += 4) { const t = 1 - smoothstep(DEM[o + 2], DEM[o + 2] + ISLE_SIDE, Math.hypot(lx - DEM[o], lz - DEM[o + 1])); h = Math.max(h, h * (1 - t) + DEM[o + 3] * t); }
  return h;
}
// a cliff coast, from the sea inland (sx: metres into the sea, negative on land; ws: sea level): the beach, 70 m of sand
// rising gently from the tide line, then the cliff, near vertical over 28 m, up to the land on top
const COAST_BEACH = 70, COAST_FACE = 28;
function coastH(h, sx, ws) {
  if (sx > 0) return ws;
  if (sx > -COAST_BEACH) return ws + 1.2 - 1.3 * sx / COAST_BEACH;
  const t = smoothstep(-COAST_BEACH - COAST_FACE, -COAST_BEACH, sx);
  return h * (1 - t) + (ws + 2.5) * t;
}
function siteWater(x, z) {   // true where a site's river or sea is
  const S = SITES[siteIdx(x, z)], P = S.p, lx = x - S.cx, lz = z - S.cz, pd = Math.hypot(lx, lz);
  if (P[2][2] > 0 && pd < P[2][2]) return false;
  if (S.dem && DEM[S.i * DEM_HDR + 4] > 0 && siteIsle(S.i, lx, lz) > 0) return false;
  if (S.dem && demWaterD(S.i, lx, lz, 1 - smoothstep(P[2][3], P[2][3] * 2.2, pd)) < 0) return true;
  if (P[2][0] > 0 && Math.abs(lx - siteRiverX(S, lz)) < P[2][0] && (!S.dem || (Math.abs(siteHeight(x, z) - P[0][2]) < 10 && Math.abs(lz) < 2200))) return true;
  if (P[2][1] < NONE && (P[5][3] < 0 ? -lx : lx) - P[2][1] - Math.sin(lz * 0.0004) * 200 > 0) return true;
  return P[2][2] > 0 && pd < P[2][2] + P[2][0];
}
function altOffset(x, z) { return x < -80000 ? SITES[siteIdx(x, z)].alt : x < -25000 ? KASHI.alt : 0; }
function terrainHeight(x, z) {
  if (x < -80000) return siteHeight(x, z);
  if (x < -20000) {
    const k = smoothstep(-20000, -30000, x);
    if (k >= 1) return kashiHeight(x, z);
    return terrainHeightH(x, z) * (1 - k) + kashiHeight(x, z) * k;
  }
  return terrainHeightH(x, z);
}
// the launch spur (mirrored in WGSL): the meadow sits on the end of a level shoulder off the ridge. Its north half is
// the launch slope (about 17°, so a pilot running north is soon clear of the grass), then the spur rolls over and
// steepens down to the valley floor (about 30° below the launch, 40° lower down) instead of the meadow standing on a
// 500 m pillar. Joined to the terrain with a smooth max, so it only ever adds ground
const LAUNCH_SLOPE = 0.3;
function launchSpur(x, z, h, detail) {
  const a = z - LAUNCH.z, b = Math.abs(x - LAUNCH.x);
  const top = a > 0 ? LAUNCH.h - LAUNCH_SLOPE * a - 0.25 * (a - 90 * (1 - Math.exp(-a / 90))) - (a > 250 ? 0.3 * ((a - 250) - 300 * (1 - Math.exp(-(a - 250) / 300))) : 0)
    : LAUNCH.h - 0.3 * Math.max(0, -a - 450);
  const cb = Math.max(0, b - 150), dl = Math.hypot(x - LAUNCH.x, a);
  const sp = top - 0.7 * (cb - 80 * (1 - Math.exp(-cb / 80))) + detail * 25 * smoothstep(80, 400, dl);
  const k = 60, m = Math.max(k - Math.abs(sp - h), 0) / k;
  return Math.max(h, sp) + m * m * k / 4;
}
function terrainHeightH(x, z) {
  if (x > 20000) return corridorHeight(x, z, 1);
  if (z > 13500) return corridorHeight(x, z, 0);
  const dd = (z - 11500) / 2800;
  const colX = (x - 300) / 2200;
  const dhaul = 3200 * Math.exp(-dd * dd) * (0.75 + 0.5 * fbm2(x * 0.0006, 7.3, 3)) * (1 - 0.6 * Math.exp(-colX * colX));
  const rg = (z + 600) / 750; // crest south of launch: ground falls away to the north
  const ridge = Math.exp(-rg * rg) * (0.85 + 0.3 * fbm2(x * 0.0009, 3.7, 3));
  let h = 1400 + dhaul + 1050 * ridge;
  // foothill walls east and west: the valley is a basin between forested spurs
  const side = smoothstep(2300, 5200, Math.abs(x - 200)) * smoothstep(-1500, 1200, z);
  h += side * (620 + 380 * fbm2(x * 0.0007 + 2.1, z * 0.0007, 3));
  const detail = (fbm2(x * 0.0016, z * 0.0016, 5) - 0.5) * 2;
  h += detail * (20 + 70 * ridge + 180 * dhaul / 3200);
  // spurs and gullies running down the Billing face and the side walls (ridged noise along the fall line)
  const face = smoothstep(-300, 300, z) * (1 - smoothstep(2000, 3300, z));
  const rq = 2 * fbm2(x * 0.0030, z * 0.0011, 2) - 1;
  const rn = 1 - Math.sqrt(rq * rq + 0.02);
  h += (rn - 0.5) * 95 * Math.min(1, face + side * 0.45);
  // rolling valley floor (Bir sits on gentle terraced slopes, not a table)
  h += (fbm2(x * 0.0011 + 8.0, z * 0.0011, 3) - 0.42) * 90 * (1 - ridge) * smoothstep(800, 1800, z);
  // river: a stony bed cut along the valley east of the landing field
  const dr = Math.abs(x - riverX(z));
  h -= (1 - smoothstep(10, 45, dr)) * 10 * smoothstep(600, 1800, z);
  h = launchSpur(x, z, h, detail);
  if (z < -1800) { // southern plains
    const k = smoothstep(-1800, -3200, z);
    h = h * (1 - k) + (1400 + 60 * fbm2(x * 0.0008, z * 0.0008, 3)) * k;
  }
  // flat launch meadow: flat all round, but the north edge (flight direction) falls away sharply
  const dxl = x - LAUNCH.x, dzl = z - LAUNCH.z;
  const dl = Math.sqrt(dxl * dxl + dzl * dzl);
  const northFace = smoothstep(LAUNCH.z + 10, LAUNCH.z + 60, z);
  const kl = (1 - smoothstep(60, 240, dl)) * (1 - northFace);
  h = h * (1 - kl) + (LAUNCH.h - LAUNCH_SLOPE * Math.max(0, dzl)) * kl;   // the north half slopes down: the launch run
  // flat landing field
  const dxf = x - FIELD.x, dzf = z - FIELD.z;
  const df = Math.sqrt(dxf * dxf + dzf * dzf);
  const kf = 1 - smoothstep(120, FIELD_R, df);
  h = h * (1 - kf) + FIELD.h * kf;
  if (z > 9500) { const kc = smoothstep(9500, 13500, z); h = h * (1 - kc) + corridorHeight(x, z, 0) * kc; }
  return h;
}

// ---- land cover, mirrored from the terrain shader so props sit on matching ground ----
const VILLAGES = [ // x, z, radius: Bir town, the Tibetan colony by the monastery, two hamlets
  { x: 420, z: 3700, r: 430, n: 170 }, { x: -430, z: 2900, r: 280, n: 70 },
  { x: 1550, z: 2350, r: 200, n: 45 }, { x: -1350, z: 4300, r: 230, n: 55 },
];
function slopeAt(x, z) {
  const e = 6;
  const hx = (terrainHeight(x + e, z) - terrainHeight(x - e, z)) / (2 * e);
  const hz = (terrainHeight(x, z + e) - terrainHeight(x, z - e)) / (2 * e);
  return 1 - 1 / Math.sqrt(hx * hx + hz * hz + 1);
}
function farmMask(x, z, h, slope) {
  return (1 - smoothstep(1560, 1720, h)) * (1 - smoothstep(0.22, 0.40, slope)) *
    smoothstep(0.42, 0.50, fbm2(x * 0.0009 + 3.3, z * 0.0009, 3));
}
function teaMask(x, z, h, slope) {
  return smoothstep(0.56, 0.62, fbm2(x * 0.0013 + 5.2, z * 0.0013, 3)) * (1 - smoothstep(1560, 1660, h)) *
    smoothstep(1405, 1430, h) * (1 - smoothstep(0.35, 0.5, slope));
}
function villageMask(x, z) {
  let v = 0;
  for (const c of VILLAGES) v = Math.max(v, 1 - smoothstep(c.r * 0.55, c.r, Math.hypot(x - c.x, z - c.z)));
  return v;
}
// forest mask: 1 where pines stand (same formula as the terrain shader's forest)
function forestMask(x, z) {
  const h = terrainHeight(x, z);
  if (h < 1330 || h > 3100) return 0;
  if (Math.hypot(x - FIELD.x, z - FIELD.z) < FIELD_R + 60) return 0;
  if (Math.hypot(x - LAUNCH.x, z - LAUNCH.z) < 260) return 0;
  if (Math.abs(x - riverX(z)) < 40) return 0;
  const slope = slopeAt(x, z);
  const farm = farmMask(x, z, h, slope);
  const fv = fbm2(x * 0.0021 + 13.7, z * 0.0021, 4) + slope * 0.55 + smoothstep(1650, 2000, h) * 0.15 - farm * 0.35;
  return smoothstep(0.44, 0.52, fv) * (1 - smoothstep(2850, 3150, h)) * smoothstep(1330, 1380, h) *
    (1 - teaMask(x, z, h, slope)) * (1 - villageMask(x, z));
}

// thermals: fixed seeded columns in the valley, the ones vultures/dust mark
const THERMALS = [];
(function () {
  let s = 12.345;
  const rnd = makeRng(s);
  for (let i = 0; i < 9; i++) {
    const x = (rnd() - 0.5) * 2600;
    const z = 1200 + rnd() * 3800;
    THERMALS.push({ x, z, r: 130 + rnd() * 120, str: 2.2 + rnd() * 2.2, top: 2600 + rnd() * 900, marked: i % 3 });
  }
  for (const S of SITES) for (let i = 0; i < 3; i++) {   // the sites: lift off sunny ground around each temple
    const a = i * 2.1 + S.i, x = S.cx + Math.cos(a) * (900 + rnd() * 900), z = S.cz + Math.sin(a) * (900 + rnd() * 900);
    THERMALS.push({ x, z, r: 160 + rnd() * 80, str: 2.6 + rnd() * 1.4, top: 2200 + rnd() * 250, marked: 2 });
  }
  for (let i = 0; i < 7; i++) {   // Kashi: lift off the hot city and the sand bank
    const z = -4000 + i * 1300 + rnd() * 400, x = kashiGX(z) + (i % 2 ? -700 - rnd() * 400 : 600 + rnd() * 300);
    THERMALS.push({ x, z, r: 160 + rnd() * 80, str: 2.4 + rnd() * 1.5, top: 2200 + rnd() * 250, marked: 2 });
  }
})();

// the day's thermals (weather.js sets these from the briefing's plan): strength, and metres added to the valley's tops
let thermalK = 1, thermalTopD = 0;
function thermalLift(x, y, z) {
  if (thermalK <= 0) return 0;
  let lift = 0;
  for (let i = 0; i < THERMALS.length; i++) {
    const t = THERMALS[i];
    const dx = x - t.x, dz = z - t.z;
    const d2 = dx * dx + dz * dz;
    const fall = Math.exp(-d2 / (t.r * t.r));
    const vert = 1 - Math.min(1, Math.max(0, (y - t.top - (i < 9 ? thermalTopD : 0)) / 400));
    lift += t.str * fall * vert;
  }
  return lift * thermalK;
}

// ---- the ground as it is DRAWN: the finest clipmap ring samples terrainHeight on a 20 m grid and splits each cell
// along the (x+1, z)-(x, z+1) diagonal. Anything that stands on, rolls along or floats over the ground uses this, so
// it sits exactly on the surface you see (narrow river channels, for example, are smoothed out by the mesh).
const DRAWN_CELL = 20;
// While the actors are written for drawing (drawnCam = [camera x, z]), a far actor sits on the COARSER ring it is drawn
// with: past 1.3 km the mesh has 80 m cells, then 320 m and 1280 m (game.js RINGS, 64 cells each side of the camera,
// snapped to the cell). Without this, people, animals and vehicles far off sank into a ridge or floated over a hollow.
const DRAWN_RINGS = [20, 80, 320, 1280];
let drawnCam = null;
function drawnCell(x, z) {
  if (!drawnCam) return DRAWN_CELL;
  for (const c of DRAWN_RINGS) { const h = c * 64; if (Math.abs(x - Math.round(drawnCam[0] / c) * c) < h && Math.abs(z - Math.round(drawnCam[1] / c) * c) < h) return c; }
  return DRAWN_RINGS[DRAWN_RINGS.length - 1];
}
function drawnHeight(x, z) {
  const C = drawnCell(x, z);
  const fx = x / C, fz = z / C, ix = Math.floor(fx), iz = Math.floor(fz), u = fx - ix, v = fz - iz;
  const x0 = ix * C, z0 = iz * C;
  const hb = terrainHeight(x0 + C, z0), hc = terrainHeight(x0, z0 + C);
  if (u + v <= 1) { const ha = terrainHeight(x0, z0); return ha + (hb - ha) * u + (hc - ha) * v; }
  const hd = terrainHeight(x0 + C, z0 + C);
  return hd + (hc - hd) * (1 - u) + (hb - hd) * (1 - v);
}
