// Fills the open land round the famous places with made-up streets, homes, shops and towers in the style of each region.
// The landmarks are real; what is added here is not a map of the real city. It is worked out from fixed numbers while a
// place loads, so nothing is downloaded and every player sees the same town. No drawing here: core/land.ts adds the result
// to the walls and roads of the place, so it is solid, lit at night and drivable like everything else.

type RGB = [number, number, number];
/** how a region builds: wall and roof colours, floors, how many towers, glass and shops, and what the ground looks like */
export type Style = { walls: number[]; tiles?: number[]; gable?: number; thatch?: number; floors: [number, number]; towers?: number; high?: [number, number]; glass?: number; shops: number; soil: RGB; tree?: 0 | 1 | 2; green: number; tank?: number; tarp?: number; balcony?: number };
const TIN = [0x3f7f5f, 0xa8473a, 0x3d6f94, 0x8a8f90], CLAY = [0xb5573a, 0xa64d33, 0xc0684a];
export const STYLE: Record<string, Style> = {
  // old flats with balconies, pastel Art Deco fronts, bazaars, low homes under blue sheets, and towers over all of it
  mumbai: { walls: [0xe9dcc0, 0xd8c3a0, 0xc9d4cf, 0xe6c9b4, 0xb9c7d2, 0xefe7d6, 0xd9a98a, 0xcfc7b4], tiles: [0x9a4a35], gable: 0.05, floors: [3, 8], towers: 0.26, high: [18, 46], glass: 0.35, shops: 0.6, soil: [130, 131, 138], tree: 2, green: 0.6, tank: 0.75, tarp: 0.12, balcony: 0.7 },
  delhi: { walls: [0xd9b48f, 0xc98f6c, 0xe8dcc4, 0xb9694c, 0xefe6d4, 0xcfb08a], floors: [2, 5], towers: 0.05, high: [10, 20], glass: 0.3, shops: 0.6, soil: [142, 135, 126], tree: 1, green: 0.65, tank: 0.8, balcony: 0.45 },
  tech: { walls: [0xe9e6de, 0xd8dde0, 0xe3d3bd, 0xc7cfd4, 0xf0ede6], floors: [3, 7], towers: 0.3, high: [12, 30], glass: 0.65, shops: 0.4, soil: [130, 134, 136], tree: 1, green: 0.75, tank: 0.4, balcony: 0.6 },
  kolkata: { walls: [0xe3c98f, 0xcd8a68, 0xe0d6b8, 0xbf7258, 0xeae0c4, 0xb3bd9c], floors: [2, 5], towers: 0.05, high: [12, 24], glass: 0.25, shops: 0.6, soil: [134, 132, 128], tree: 1, green: 0.6, tank: 0.5, balcony: 0.6 },
  south: { walls: [0xf0d9a0, 0xe8b7a0, 0xa9d0c2, 0xf3efe2, 0xb9c6e0, 0xf2c98a, 0xd9a0a8], tiles: CLAY, gable: 0.25, floors: [1, 4], towers: 0.03, high: [8, 14], glass: 0.2, shops: 0.55, soil: [168, 140, 108], tree: 2, green: 0.6, tank: 0.6, balcony: 0.4 },
  deccan: { walls: [0xe8d9b8, 0xd8c09a, 0xbfd0c4, 0xefe6d4, 0xd9a585, 0xc8b8d0], tiles: CLAY, gable: 0.2, floors: [1, 3], shops: 0.45, soil: [160, 134, 102], tree: 1, green: 0.55, tank: 0.6, balcony: 0.35 },
  pink: { walls: [0xd98a6a, 0xcf7b5e, 0xe09a7c, 0xc96f55, 0xe6ab8e], floors: [2, 4], shops: 0.65, soil: [186, 150, 116], tree: 1, green: 0.35, tank: 0.6, balcony: 0.55 },
  gold: { walls: [0xd9b16c, 0xcfa35c, 0xe3c080, 0xc89a55], floors: [1, 3], shops: 0.45, soil: [206, 176, 124], tree: 1, green: 0.12, tank: 0.3, balcony: 0.5 },
  white: { walls: [0xf4efe4, 0xece2d0, 0xe3ddd2, 0xf0e4cc, 0xd9e2e6], floors: [2, 4], shops: 0.5, soil: [176, 154, 122], tree: 1, green: 0.4, tank: 0.5, balcony: 0.55 },
  punjab: { walls: [0xc97c55, 0xe8d6b0, 0xf0e8d8, 0xd9a878, 0xb9d0c0, 0xe0b8a8], floors: [2, 4], towers: 0.02, high: [8, 12], glass: 0.3, shops: 0.6, soil: [160, 144, 110], tree: 1, green: 0.55, tank: 0.8, balcony: 0.5 },
  planned: { walls: [0xc86f4c, 0xd8d4c8, 0xe8e4da, 0xb9b4a8], floors: [2, 4], shops: 0.3, soil: [140, 146, 106], tree: 1, green: 1, tank: 0.4, balcony: 0.5 },
  goa: { walls: [0xf2c14e, 0xe8745a, 0x5fa8c8, 0xf4efe2, 0x8fc09a, 0xd98ab0], tiles: CLAY, gable: 0.9, floors: [1, 2], shops: 0.35, soil: [176, 132, 96], tree: 2, green: 0.95, balcony: 0.3 },
  french: { walls: [0xf2c55c, 0xf6f1e4, 0xe8b04a, 0xe9dcc8, 0xd98f78], tiles: CLAY, gable: 0.3, floors: [1, 3], shops: 0.4, soil: [178, 148, 112], tree: 1, green: 0.8, tank: 0.3, balcony: 0.5 },
  kerala: { walls: [0xf4efe2, 0xe8c9a0, 0xbfd8c0, 0xd8b0a0, 0xf0dca0], tiles: CLAY, gable: 0.92, floors: [1, 2], shops: 0.3, soil: [150, 118, 80], tree: 2, green: 1 },
  hill: { walls: [0xf0e6d2, 0xd8c8a8, 0xb8d0c8, 0xe0b8a0, 0xc8d0e0, 0xf2efe6], tiles: TIN, gable: 0.85, floors: [1, 4], shops: 0.45, soil: [130, 128, 92], tree: 0, green: 0.5, balcony: 0.4 },
  ladakh: { walls: [0xf0ebe0, 0xe6dcc8, 0xd8c8a8, 0xece4d6], floors: [1, 2], shops: 0.2, soil: [178, 160, 130], tree: 1, green: 0.25 },
  village: { walls: [0xe6d2ac, 0xd0a878, 0xf0e8d6, 0xb9cdd8, 0xc89868], tiles: CLAY, gable: 0.45, thatch: 0.12, floors: [1, 2], shops: 0.18, soil: [170, 146, 104], tree: 1, green: 0.8, tank: 0.15 },
  assam: { walls: [0xe8dcc0, 0xc8a878, 0xb89468, 0xd8e0d0], tiles: [0x8a8f90, 0x9a6a4a, 0x3f7f5f], gable: 0.8, thatch: 0.35, floors: [1, 1], shops: 0.15, soil: [140, 134, 92], tree: 1, green: 1 },
  kutch: { walls: [0xe0c8a0, 0xf0e4cc, 0xc89868, 0xd8a070], thatch: 0.6, floors: [1, 1], shops: 0.12, soil: [200, 178, 138], tree: 1, green: 0.2 },
};
/** which style each place has, and how big its town is: 1 a hamlet or two, 2 villages, 3 a town, 4 a city, 5 a great city. Places drawn from real map data have their own houses, and the high wild ones stay empty */
export const TOWN_OF: Record<string, [style: string, size: 1 | 2 | 3 | 4 | 5, turn?: number, open?: number]> = {
  'gateway-of-india': ['mumbai', 5, 0.18], 'atal-setu': ['mumbai', 4], esselworld: ['mumbai', 3], 'red-fort': ['delhi', 5], 'agrasen-ki-baoli': ['delhi', 5], 'hitec-city': ['tech', 5, 0.2], 'cyber-city-gurugram': ['tech', 5], 'electronic-city': ['tech', 5], 'howrah-bridge': ['kolkata', 5], 'dumas-beach': ['mumbai', 4], charminar: ['deccan', 5], 'marina-beach': ['south', 5],
  'taj-mahal': ['delhi', 4], 'hawa-mahal': ['pink', 4, 0], 'golden-temple': ['punjab', 4], 'rock-garden': ['planned', 5, 0], 'meenakshi-temple': ['south', 4], 'mysuru-palace': ['south', 4], udaipur: ['white', 4], 'gol-gumbaz': ['deccan', 4], mahakaleshwar: ['white', 4], haridwar: ['delhi', 3], 'prayagraj-sangam': ['delhi', 4], puri: ['south', 3], puducherry: ['french', 4, 0], 'jaisalmer-fort': ['gold', 3], 'dal-lake': ['hill', 4],
  somnath: ['white', 3], vaidyanath: ['village', 3], rameshwaram: ['south', 3], kanyakumari: ['south', 3], mahabalipuram: ['south', 3], trimbakeshwar: ['deccan', 3], omkareshwar: ['white', 3], mallikarjuna: ['deccan', 2], bhimashankar: ['village', 2], nageshwar: ['white', 2], grishneshwar: ['deccan', 2], chittorgarh: ['white', 3], 'statue-of-belief': ['white', 3], 'statue-of-equality': ['tech', 3], 'mount-abu': ['white', 2], lonavala: ['deccan', 3], kamshet: ['village', 2], imagicaa: ['deccan', 2], wonderla: ['south', 3], adiyogi: ['south', 2], 'statue-of-unity': ['village', 2], 'bogibeel-bridge': ['assam', 3], 'bodh-gaya': ['delhi', 3],
  hampi: ['village', 2], 'konark-sun-temple': ['village', 2], khajuraho: ['village', 2], 'ajanta-caves': ['village', 2], sanchi: ['village', 2], lepakshi: ['village', 2], kumbhalgarh: ['white', 2], 'ranthambore-fort': ['village', 2], 'bhangarh-fort': ['village', 2], pachmarhi: ['village', 2], 'jog-falls': ['kerala', 2], sriharikota: ['south', 2], kulasekarapattinam: ['south', 2], thumba: ['kerala', 3], 'kerala-backwaters': ['kerala', 3], 'varkala-cliff': ['kerala', 3], gokarna: ['goa', 2], 'goa-beaches': ['goa', 3], 'dudhsagar-falls': ['goa', 1], coorg: ['kerala', 2], munnar: ['kerala', 2], 'andaman-islands': ['goa', 2], chilika: ['village', 2],
  'rann-of-kutch': ['kutch', 1], 'dholavira-citadel': ['kutch', 1], sundarbans: ['assam', 1], majuli: ['assam', 2], kaziranga: ['assam', 1], 'loktak-lake': ['assam', 2], ziro: ['assam', 2], 'living-root-bridges': ['assam', 1], 'jim-corbett': ['village', 1],
  shimla: ['hill', 4], mussoorie: ['hill', 3], nainital: ['hill', 3], 'darjeeling-hills': ['hill', 4], gangtok: ['hill', 4], 'mcleod-ganj': ['hill', 3], kasol: ['hill', 2], khajjiar: ['hill', 1], auli: ['hill', 2], gulmarg: ['hill', 1], pahalgam: ['hill', 2], 'vaishno-devi': ['hill', 2], tawang: ['hill', 2], ooty: ['hill', 3, 0.2, 0], kodaikanal: ['hill', 3], mahabaleshwar: ['hill', 2], 'nubra-valley': ['ladakh', 1], 'spiti-valley': ['ladakh', 1], 'pangong-tso': ['ladakh', 1], 'tso-moriri': ['ladakh', 1], leh: ['ladakh', 3], kaza: ['ladakh', 1], manali: ['hill', 2], rishikesh: ['hill', 2], varanasi: ['delhi', 4],
};
/** for each size: most grid squares, how far it reaches from the middle and from each other sight, and the share of road fronts built up */
const SIZE = [null, { cells: 14, reach: 900, sight: 260, front: 0.2 }, { cells: 80, reach: 1300, sight: 330, front: 0.35 }, { cells: 330, reach: 1900, sight: 420, front: 0.6 }, { cells: 720, reach: 2700, sight: 520, front: 0.8 }, { cells: 1250, reach: 3600, sight: 700, front: 0.9 }];

/** here the main sight stands in the wild, and people live by the other ones */
const AWAY = new Set(['ranthambore-fort', 'jim-corbett', 'kaziranga', 'sundarbans', 'kumbhalgarh', 'dudhsagar-falls', 'jog-falls', 'ajanta-caves']);
export type Spot = { x: number; z: number; r: number };
export type Fill = { box: Record<string, number[]>; roads: [number, number][][]; tree: { x: number[]; z: number[]; kind: number[]; size: number[] }; built: [number, number][]; gone: (x: number, z: number) => boolean; soil: RGB };
export type Plot = {
  id: string; ground: (x: number, z: number) => number; wet: (x: number, z: number) => boolean; roads: [number, number][][]; dry: boolean;
  /** middle x and z, half sides and turn of everything that already stands here */
  stands: (each: (x: number, z: number, a: number, b: number, turn: number) => void) => void;
  /** ground nobody builds on */
  keep: Spot[]; sights: { x: number; z: number }[]; field: Spot; launch: { x: number; z: number; a: number };
};
export const FLOOR = 3.2, U = 112, V = 78, LANE = 7;   // U and V: metres from street to street
const Q = 4, HALF = 4600, W = HALF * 2 / Q;
const rngOf = (seed: number) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** wall looks, read by world/town.ts: plain, flats with balconies, glass, and shops at street level */
export const PLAIN = 0, FLATS = 1, GLASS = 2, SHOPS = 3, BLANK = 6, GABLE = 20, PEAK = 40, SOFT = 60;   // SOFT: seen, but nothing you can bump into

export function fillTown(P: Plot): Fill | null {
  const who = TOWN_OF[P.id]; if (!who) return null; const S = STYLE[who[0]], big = who[1], Z = SIZE[big]!; let seed = 7; for (const c of P.id) seed = Math.imul(seed, 31) + c.charCodeAt(0) | 0;
  const R = rngOf(seed), pick = <T>(l: T[]) => l[Math.floor(R() * l.length)], between = (a: number, b: number) => a + R() * (b - a), turn = who[2] ?? (R() - 0.5) * 0.9, ct = Math.cos(turn), st = Math.sin(turn);
  const out: Fill = { box: { x: [], y: [], z: [], sx: [], sy: [], sz: [], turn: [], r: [], g: [], b: [], kind: [], use: [] }, roads: [], tree: { x: [], z: [], kind: [], size: [] }, built: [], gone: () => false, soil: S.soil };
  // ---- a rough map of what is taken: 1 kept clear or built on, 2 a side street, 3 a road that was here before ----
  const map = new Uint8Array(W * W), cell = (v: number) => Math.floor((v + HALF) / Q), get = (x: number, z: number) => { const i = cell(x), j = cell(z); return i < 0 || j < 0 || i >= W || j >= W ? 1 : map[j * W + i]; };
  const mark = (x: number, z: number, a: number, b: number, t: number, v: number) => { const c = Math.cos(t), s = Math.sin(t), rx = Math.abs(a * c) + Math.abs(b * s), rz = Math.abs(a * s) + Math.abs(b * c); for (let j = Math.max(0, cell(z - rz)); j <= Math.min(W - 1, cell(z + rz)); j++) for (let i = Math.max(0, cell(x - rx)); i <= Math.min(W - 1, cell(x + rx)); i++) { const dx = (i + 0.5) * Q - HALF - x, dz = (j + 0.5) * Q - HALF - z; if (Math.abs(dx * c - dz * s) <= a && Math.abs(dx * s + dz * c) <= b && (v === 1 || !map[j * W + i])) map[j * W + i] = v; } };
  const disc = (q: Spot) => { for (let j = Math.max(0, cell(q.z - q.r)); j <= Math.min(W - 1, cell(q.z + q.r)); j++) for (let i = Math.max(0, cell(q.x - q.r)); i <= Math.min(W - 1, cell(q.x + q.r)); i++) if (Math.hypot((i + 0.5) * Q - HALF - q.x, (j + 0.5) * Q - HALF - q.z) < q.r) map[j * W + i] = 1; };
  const line = (l: [number, number][], half: number, v: number) => { for (let i = 1; i < l.length; i++) { const [ax, az] = l[i - 1], [bx, bz] = l[i], d = Math.hypot(bx - ax, bz - az); mark((ax + bx) / 2, (az + bz) / 2, half, d / 2 + 2, Math.atan2(bx - ax, bz - az), v); } };
  P.stands((x, z, a, b, t) => { if (Math.abs(x) < HALF && Math.abs(z) < HALF) mark(x, z, a + 5, b + 5, t, 1); }); P.keep.forEach(disc);
  { const { x, z, a } = P.launch; mark(x + Math.sin(a) * 330, z + Math.cos(a) * 330, 60, 330, a, 1); }   // the way you run and climb out
  for (const l of P.roads) line(l, 9, 3);
  const steep = big === 5 || big === 4 || who[0] === 'goa' ? 0.2 : 0.26, rise = (x: number, z: number, r: number) => { const a = P.ground(x + r, z), b = P.ground(x - r, z), c = P.ground(x, z + r), d = P.ground(x, z - r); return Math.hypot(a - b, c - d) / (2 * r); };
  /** how close to the middle of things: 1 at a sight, 0 where the town ends */
  const away = AWAY.has(P.id), gap = who[3], near = (x: number, z: number) => { const c = Math.hypot(x, z); if (away && c < 950 || gap !== undefined && c > 60 && c < 1900 && Math.cos(Math.atan2(x, z) - gap) > 0.75) return 0; let v = away ? 0 : 1 - c / Z.reach; for (const p of P.sights) v = Math.max(v, 0.85 - Math.hypot(p.x - x, p.z - z) / Z.sight * 0.85); return Math.max(0, v); };
  /** buildings by the landing field and under the climb stay low */
  const lid = (x: number, z: number) => { const d = Math.hypot(x - P.field.x, z - P.field.z) - P.field.r, e = Math.hypot(x - P.launch.x, z - P.launch.z); return Math.max(9, Math.min((d - 40) * 0.12, (e - 60) * 0.13)); };

  // ---- the squares of the street plan ----
  const at = (u: number, v: number): [number, number] => [u * ct + v * st, -u * st + v * ct], key = (i: number, j: number) => (i + 200) * 500 + j + 200, chosen = new Map<number, { i: number; j: number; v: number }>(), all: { i: number; j: number; v: number }[] = [], far = Math.min(HALF - 200, Z.reach + 1200);
  for (let i = -Math.ceil(far / U); i <= far / U; i++) for (let j = -Math.ceil(far / V); j <= far / V; j++) {
    const [x, z] = at((i + 0.5) * U, (j + 0.5) * V), v = near(x, z); if (v <= 0 || rise(x, z, 34) > steep) continue; let ok = 0; for (const a of [-0.36, 0, 0.36]) for (const b of [-0.34, 0, 0.34]) { const [p, q] = at((i + 0.5 + a) * U, (j + 0.5 + b) * V); if (get(p, q) !== 1 && !P.wet(p, q)) ok++; } if (ok >= 5) all.push({ i, j, v: v + (R() - 0.5) * (big < 3 ? 0.5 : 0.12) });
  }
  all.sort((a, b) => b.v - a.v); for (const c of all.slice(0, Z.cells)) chosen.set(key(c.i, c.j), c);
  // villages are a few knots of houses with fields between them
  if (big < 3) for (const [k, c] of [...chosen]) { let n = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (chosen.has(key(c.i + a, c.j + b))) n++; if (!n) chosen.delete(k); }

  // ---- streets run between the squares, and stop at water, walls and landmarks ----
  const free = (x: number, z: number) => get(x, z) !== 1 && !P.wet(x, z) && !P.wet(x + 9, z) && !P.wet(x - 9, z) && !P.wet(x, z + 9) && !P.wet(x, z - 9) && rise(x, z, 8) < 0.3;
  const lay = (pts: [number, number][]) => {   // cut where it cannot go, or where it would only run beside an older road
    let run: [number, number][] = [], beside = 0; const end = () => { if (run.length > 5) { const l = run.filter((_, i) => i % 4 === 0 || i === run.length - 1); out.roads.push(l); } run = []; beside = 0; };
    for (const p of pts) { if (!free(p[0], p[1])) { end(); continue; } beside = get(p[0], p[1]) === 3 ? beside + 1 : 0; run.push(p); if (beside > 4) { run.length -= Math.min(run.length, beside - 1); end(); } } end();
  };
  const lines = (n: 0 | 1) => { const seen = new Map<number, Set<number>>(); for (const { i, j } of chosen.values()) for (const e of [0, 1]) { const k = (n ? j : i) + e; if (!seen.has(k)) seen.set(k, new Set()); seen.get(k)!.add(n ? i : j); }
    for (const [k, set] of [...seen].sort((a, b) => a[0] - b[0])) { if (!n && big < 5 && k % 2) continue; const l = [...set].sort((a, b) => a - b); for (let s = 0, e = 0; s < l.length; s = e + 1) { e = s; while (e + 1 < l.length && l[e + 1] === l[e] + 1) e++; const len = n ? U : V, pts: [number, number][] = [], from = l[s] * len, to = (l[e] + 1) * len; for (let d = from; d <= to + 0.1; d += len / Math.round(len / 9)) pts.push(n ? at(d, k * V) : at(k * U, d)); lay(pts); } } };
  lines(1); lines(0); for (const l of out.roads) line(l, LANE, 2);

  // ---- putting things down ----
  const put = (x: number, y: number, z: number, w: number, h: number, d: number, t: number, hex: number, kind = PLAIN) => { const B = out.box, a = ((t % 6.283185) + 6.283185) % 6.283185; B.x.push(Math.round(x * 100)); B.y.push(Math.round(y * 100)); B.z.push(Math.round(z * 100)); B.sx.push(Math.round(w * 50)); B.sy.push(Math.round(h * 50)); B.sz.push(Math.round(d * 50)); B.turn.push(Math.round(a / 6.283185 * 65535)); B.r.push(hex >> 16); B.g.push(hex >> 8 & 255); B.b.push(hex & 255); B.kind.push(kind); B.use.push(0); };
  const open = (x: number, z: number, w: number, d: number, t: number) => { const c = Math.cos(t), s = Math.sin(t), n = Math.max(1, Math.ceil(w / 3.5)), m = Math.max(1, Math.ceil(d / 3.5)); for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const a = (i / n - 0.5) * w, b = (j / m - 0.5) * d, X = x + a * c + b * s, Y = z - a * s + b * c; if (get(X, Y)) return false; } for (const a of [-0.5, 0, 0.5]) for (const b of [-0.5, 0, 0.5]) if (P.wet(x + (a * c * w + b * s * d) * 1.6, z + (-a * s * w + b * c * d) * 1.6)) return false; return true; };
  const plant = (x: number, z: number, size = 1, kind: number = S.tree === 2 && big > 3 && R() < 0.6 ? 1 : S.tree ?? 1) => { if (get(x, z) || P.wet(x, z)) return; out.tree.x.push(Math.round(x * 100)); out.tree.z.push(Math.round(z * 100)); out.tree.kind.push(kind); out.tree.size.push(Math.round(Math.min(250, 60 * size * between(0.7, 1.15)))); };
  const dark = (h: number, k: number) => (Math.round((h >> 16) * k) << 16) | (Math.round((h >> 8 & 255) * k) << 8) | Math.round((h & 255) * k), AWN = [0xd8452f, 0x2f7fb0, 0xf0b92f, 0x3f9a62, 0xe07a2c, 0xf2efe6, 0x8a4a9a];
  /** one building; its front looks along +z of its own turn */
  const house = (x: number, z: number, w: number, d: number, t: number, o: { n?: number; glass?: boolean; tall?: boolean; shop?: boolean } = {}) => {
    if (!open(x, z, w, d, t)) return false; const c = Math.cos(t), s = Math.sin(t), X = (a: number, b: number) => x + a * c + b * s, Y = (a: number, b: number) => z - a * s + b * c; let lo = 1e9, hi = -1e9; for (const a of [-0.5, 0, 0.5]) for (const b of [-0.5, 0, 0.5]) { const g = P.ground(X(a * w, b * d), Y(a * w, b * d)); lo = Math.min(lo, g); hi = Math.max(hi, g); } if (hi - lo > (S.gable && big !== 5 ? 5.5 : 3.6)) return false;
    const top = lid(x, z), v = near(x, z), lim = S.floors[0] + (S.floors[1] - S.floors[0]) * Math.min(1, 0.35 + v), n = Math.max(1, Math.min(Math.floor(top / FLOOR), o.n ?? Math.round(between(S.floors[0], lim)))), wall = pick(S.walls), H = n * FLOOR + 0.5, y = hi, foot = hi - lo + 0.8;
    mark(x, z, w / 2 + 0.8, d / 2 + 0.8, t, 1); const add = (a: number, up: number, b: number, W2: number, h: number, D2: number, hex: number, kind = PLAIN) => put(X(a, b), y + up, Y(a, b), W2, h, D2, t, hex, kind);
    if (S.thatch && n === 1 && R() < S.thatch) { const hut = Math.min(w, d, 7.5); add(0, -foot, 0, hut, 2.5 + foot, hut, wall, BLANK); add(0, 2.4, 0, hut + 2, 2.7, hut + 2, pick([0xb99a5c, 0xa88a50, 0xc7a868]), PEAK); add(0, 0, hut / 2 + 0.05, 1.1, 1.9, 0.16, 0x6a4a30, SOFT); return true; }
    if (o.glass) { const hex = pick([0x6f9fb4, 0x7fb0bf, 0x5f8fa8, 0x86a8a8, 0x9fb8c4]); add(0, -foot, 0, w, 4.4 + foot, d, 0xd9d5ca, SHOPS); add(0, 4.4, 0, w - 1.4, H - 4.4, d - 1.4, hex, GLASS); add(0, H, 0, w * 0.5, 3, d * 0.5, 0xb9bec0, BLANK); if (n > 12) add(0, H + 3, 0, 0.4, 9, 0.4, 0xc3c9cc, SOFT); return true; }
    const shop = o.shop && !o.tall, tiled = !o.tall && n < 5 && S.gable && R() < S.gable, look = shop ? SHOPS : n > 2 && R() < (S.balcony ?? 0) ? FLATS : PLAIN;
    if (o.tall) { add(0, -foot, 0, w + 5, 6.5 + foot, d + 5, dark(wall, 0.92), SHOPS); add(0, 6.5, 0, w, H - 6.5, d, wall, FLATS); if (n > 22) add(0, 6.5, 0, w * 0.55, H - 2, d + 2.4, dark(wall, 0.9), FLATS); add(0, H, 0, w * 0.6, 3.4, d * 0.6, 0xc9c5ba, BLANK); add(0, H + 3.4, 0, w * 0.32, 2.2, d * 0.32, 0xd8d4c8, BLANK); return true; }
    add(0, -foot, 0, w, H + foot, d, wall, look); if (tiled) add(0, H - 0.1, 0, w + 1.4, Math.min(3.6, d * 0.3), d + 1.4, pick(S.tiles ?? CLAY), GABLE);
    else { if (R() < 0.55) add((R() - 0.5) * w * 0.4, H, -d * 0.24, w * 0.34, 2.5, d * 0.34, dark(wall, 0.94), BLANK); if (R() < (S.tank ?? 0)) { const a = (R() < 0.5 ? -1 : 1) * w * 0.3; add(a, H, d * 0.18, 1.7, 1.9, 1.7, pick([0x26292c, 0x26292c, 0xe8e4da, 0x2f6f9a]), SOFT); } if (S.tarp && n < 3 && R() < S.tarp * 4) add(0, H, 0, w + 0.8, 0.22, d + 0.8, 0x2f6fb0, SOFT); }
    if (shop && w > 6) { const k = Math.max(1, Math.round(w / 6.5)); for (let i = 0; i < k; i++) if (R() < 0.7) add((i + 0.5) / k * w - w / 2, 2.75, d / 2 + 0.95, w / k - 0.7, 0.16, 1.9, pick(AWN), SOFT); }
    return true;
  };
  const stall = (x: number, z: number, t: number) => { if (!open(x, z, 3.4, 3, t)) return; const y = P.ground(x, z); put(x, y - 0.3, z, 2.6, 1.2, 1.3, t, pick([0x8a5f3c, 0x9a7048]), BLANK); put(x, y + 2.3, z, 3.4, 0.16, 3, t, pick(AWN), SOFT); put(x, y + 0.9, z, 2.2, 0.32, 0.9, t, pick([0xe08a2c, 0x6aa84a, 0xc8402f, 0xf0c84a]), SOFT); mark(x, z, 1.8, 1.6, t, 1); };
  const pump = (x: number, z: number, t: number) => { if (!open(x, z, 22, 16, t)) return false; const c = Math.cos(t), s = Math.sin(t), y = P.ground(x, z), a = (u: number, v: number, up: number, w: number, h: number, d: number, hex: number, k = BLANK) => put(x + u * c + v * s, y + up, z - u * s + v * c, w, h, d, t, hex, k); for (const u of [-7, 7]) a(u, 0, -1, 0.6, 6.4, 0.6, 0xe8e4da); a(0, 0, 5.4, 20, 1, 11, 0xf0ede4); a(0, 0, 5.55, 20.3, 0.7, 11.3, pick([0xe0702c, 0x2f6fb0, 0xd8452f]), SOFT); for (const u of [-4, 4]) a(u, 0, -0.2, 1, 1.9, 0.7, 0xd8452f); a(0, -7, -0.6, 10, 4.4, 3.4, 0xefe9dc, SHOPS); mark(x, z, 11, 8, t, 1); return true; };
  const tower = (x: number, z: number) => { if (!open(x, z, 9, 9, 0)) return; const y = P.ground(x, z); for (const [a, b] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) put(x + a, y - 1, z + b, 0.7, 13, 0.7, 0, 0xcfcabd, BLANK); put(x, y + 11.6, z, 8, 4.4, 8, 0, 0xe4e0d4, BLANK); put(x, y + 16, z, 8.6, 1.7, 8.6, 0, 0xb9c7cc, PEAK); mark(x, z, 5, 5, 0, 1); };   // the water tank on legs that every small town has
  const board = (x: number, z: number, t: number) => { if (!open(x, z, 9, 2, t)) return; const y = P.ground(x, z); put(x, y - 1, z, 0.6, 9, 0.6, t, 0x6a7074, BLANK); put(x, y + 7.6, z, 9, 4.6, 0.4, t, 0x4a5054, SOFT); put(x, y + 7.9, z, 8.5, 4, 0.6, t, pick(AWN), SOFT); mark(x, z, 4.5, 1, t, 1); };

  // ---- along the older roads: shops and homes with their fronts to the traffic ----
  for (const l of P.roads) { let s = between(4, 16); for (let i = 1, base = 0; i < l.length; i++) { const [ax, az] = l[i - 1], [bx, bz] = l[i], len = Math.hypot(bx - ax, bz - az), h = Math.atan2(bx - ax, bz - az); while (s < base + len) { const k = (s - base) / len, x = ax + (bx - ax) * k, z = az + (bz - az) * k, v = near(x, z), go = between(12, 19); if (v > 0.02 && R() < Z.front * Math.min(1, 0.35 + v * 1.3)) for (const e of [-1, 1]) { const w = go - between(1.2, 4), d = between(8.5, 13), off = 12.5 + d / 2; if (R() < 0.12) { plant(x + Math.cos(h) * e * 13, z - Math.sin(h) * e * 13); continue; } house(x + Math.cos(h) * e * off, z - Math.sin(h) * e * off, w, d, h - e * Math.PI / 2, { shop: R() < S.shops * (0.5 + v) }); } s += go; } base += len; } }

  // ---- and square by square ----
  let count = 0; for (const c of chosen.values()) {
    const cu = (c.i + 0.5) * U, cv = (c.j + 0.5) * V, [x, z] = at(cu, cv), v = near(x, z), a = U - LANE * 2 - 3, b = V - LANE * 2 - 3, was = out.box.x.length, roll = R(), room = lid(x, z), place = (u: number, w: number) => at(cu + u, cv + w); count++;
    const trees = (n: number) => { for (let k = 0; k < n; k++) { const [p, q] = place((R() - 0.5) * a, (R() - 0.5) * b); plant(p, q, 1); } };
    if (roll < (big > 2 ? 0.05 : 0.02)) { trees(12); out.built.push([x, z]); continue; }   // a park
    if (roll < 0.085 && big > 2) { for (const w of [-14, -5, 5, 14]) for (let u = -a / 2 + 5; u < a / 2 - 3; u += 5.2) if (R() < 0.8) { const [p, q] = place(u, w); stall(p, q, turn + (w < 0 === (Math.abs(w) > 9) ? 0 : Math.PI)); } }   // a street market
    else if (roll < 0.11 && big > 1) { const [p, q] = place(0, -b / 2 + 8); house(p, q, 52, 11, turn, { n: Math.min(3, S.floors[1] + 1) }); const [p2, q2] = place(-a / 2 + 8, 6); house(p2, q2, 11, 30, turn, { n: 2 }); trees(7); }   // a school with its yard
    else if (roll < 0.13 && big > 2) { const [p, q] = place(-a / 4, b / 2 - 11); pump(p, q, turn); }
    else if (S.towers && roll > 1 - S.towers * (0.55 + v * 0.8) && room > 34) {   // towers with gardens round them
      const high = S.high!, m = R() < 0.5 ? 2 : 3; for (let k = 0; k < m; k++) { const glass = R() < (S.glass ?? 0), w = between(17, 24), d = between(16, 21), n = Math.floor(Math.min(room / FLOOR, between(high[0], high[1]) * (0.6 + v * 0.5))), [p, q] = place(((k + 0.5) / m - 0.5) * a, (R() - 0.5) * 14); house(p, q, w, d, turn, { n, glass, tall: !glass }); } trees(9);
    }
    // two rows of plots, back to back
    const wide = big === 5 ? 14.5 : big === 4 ? 14 : 15, thin = big < 3 ? 0.55 : big > 3 ? 0.8 + Math.min(0.17, v * 0.4) : 0.62 + Math.min(0.33, v * 0.8), low = S.tarp && R() < S.tarp;
    if (low) { for (let u = -a / 2 + 4; u < a / 2 - 3; u += 7.4) for (let w = -b / 2 + 4; w < b / 2 - 3; w += 7.8) { const [p, q] = place(u, w); house(p, q, 6, 6, turn + (R() - 0.5) * 0.12, { n: R() < 0.3 ? 2 : 1 }); } }   // small homes close together
    else for (const e of [-1, 1]) for (let u = -a / 2; u < a / 2 - 7;) { const w = Math.min(wide * between(0.72, 1.4), a / 2 - u), d = big > 3 ? between(15, 27) : between(10, 16); if (w > 6.5 && R() < thin) { const [p, q] = place(u + w / 2, e * (b / 2 - d / 2 - (S.green > 0.7 ? 3 : 0.6))); house(p, q, w - between(0.6, 2.6), d, turn + (e > 0 ? 0 : Math.PI), { shop: R() < S.shops * (0.25 + v) }); } else if (R() < S.green) { const [p, q] = place(u + w / 2, e * (b / 2 - 5)); plant(p, q); } u += w; }
    if (R() < S.green) trees(big > 3 ? 6 : 5); if (big < 4 && count % 23 === 9) tower(...place(0, 0)); if (big > 3 && R() < 0.1) { const [p, q] = place(a / 2 - 6, b / 2 - 1.5); board(p, q, turn); }
    if (out.box.x.length > was || big > 2) out.built.push([x, z]);
  }
  // shade along the side streets
  for (const l of out.roads) for (let i = 1; i < l.length; i++) if (R() < S.green * (big > 3 ? 1.1 : 0.75)) { const [ax, az] = l[i - 1], [bx, bz] = l[i], h = Math.atan2(bx - ax, bz - az), e = R() < 0.5 ? -1 : 1, k = R(); plant(ax + (bx - ax) * k + Math.cos(h) * e * 9.6, az + (bz - az) * k - Math.sin(h) * e * 9.6, 0.8); }
  const kept = new Uint8Array(map); for (const q of P.keep) for (let j = Math.max(0, cell(q.z - q.r)); j <= Math.min(W - 1, cell(q.z + q.r)); j++) for (let i = Math.max(0, cell(q.x - q.r)); i <= Math.min(W - 1, cell(q.x + q.r)); i++) if (Math.hypot((i + 0.5) * Q - HALF - q.x, (j + 0.5) * Q - HALF - q.z) < q.r) kept[j * W + i] = 0;
  const lanes = kept; out.gone = (x, z) => { const i = cell(x), j = cell(z); return i >= 0 && j >= 0 && i < W && j < W && (lanes[j * W + i] === 2 || built.has(j * W + i)); };
  const built = new Set<number>(); for (let i = 0; i < out.box.x.length; i++) { const bx = out.box.x[i] / 100, bz = out.box.z[i] / 100, a = out.box.sx[i] / 100 + 2, b = out.box.sz[i] / 100 + 2, t = out.box.turn[i] / 65535 * 6.283185, c = Math.cos(t), s = Math.sin(t); if (a < 2.6 || b < 2.6) continue; for (let u = -a; u <= a; u += Math.min(3, a)) for (let w = -b; w <= b; w += Math.min(3, b)) built.add(cell(bz - u * s + w * c) * W + cell(bx + u * c + w * s)); }
  return out;
}
