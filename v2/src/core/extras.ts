// Famous places added by hand on top of the baked maps: where they stand, one true fact each, and what is solid.
// world/landmarks.ts draws them; the numbers here are shared, so what you see is what you bump into. No drawing here.
export type Extra = { id: string; name: string; note: string; kind: string; x: number; z: number; turn: number; r: number };
/** one solid block, in metres, seen from the landmark: middle x and z, foot y, width, height, depth, own turn */
export type Solid = [x: number, y: number, z: number, w: number, h: number, d: number, turn?: number];
export const EXTRA: Record<string, Extra[]> = {
  'gateway-of-india': [
    { id: 'antilia', name: 'Antilia', note: 'A private house 173 m high on Altamount Road, with only 27 very tall floors. It is a family home, so look at it from outside.', kind: 'skyline', x: -480, z: -1660, turn: 0.3, r: 46 },
    { id: 'worldone', name: 'World One', note: 'A glass tower of homes, 280 m high with 76 floors, finished in 2020. The first plan was 442 m, but planes need that sky.', kind: 'skyline', x: -450, z: -2460, turn: 0.4, r: 42 },
    { id: 'sealink', name: 'Bandra-Worli Sea Link', note: 'A road of about 5.6 km held over the sea by steel cables, open since 2009. Ride across it, or sail under it.', kind: 'seabridge', x: -1240, z: -2520, turn: 0, r: 0 },
    { id: 'rajabai', name: 'Rajabai Clock Tower', note: 'A clock tower 85 m high, finished in 1878. The banker who paid for it, Premchand Roychand, named it after his mother.', kind: 'tower', x: 110, z: -1060, turn: 0.5, r: 30 },
  ],
  'red-fort': [{ id: 'signature', name: 'Signature Bridge', note: 'A bridge hung from one leaning steel tower about 165 m high, twice the Qutub Minar. It opened over the Yamuna in 2018.', kind: 'seabridge', x: -700, z: -2050, turn: Math.PI / 2, r: 0 }],
  'dumas-beach': [{ id: 'bourse', name: 'Surat Diamond Bourse', note: 'The largest office building in the world: nine blocks of 15 floors on one long spine, made for the diamond trade.', kind: 'skyline', x: 1920, z: -980, turn: 0.35, r: 195 }],
  'hitec-city': [{ id: 'thub', name: 'T-Hub', note: 'A giant T of glass and steel with ten floors, opened in 2022, where new companies share one roof.', kind: 'skyline', x: -740, z: 345, turn: 0.2, r: 62 }],
  'howrah-bridge': [{ id: 'biswa', name: 'Biswa Bangla Gate', note: 'Two crossing arches 55 m high in New Town, with a glass ring hung between them where people eat above the road.', kind: 'skyline', x: 2200, z: 200, turn: 0.2, r: 62 }],
  bhimashankar: [{ id: 'gmrt', name: 'Giant Metrewave Radio Telescope', note: 'Thirty dishes, each 45 m wide, near Khodad. Spread over 25 km, they listen to space as one great ear.', kind: 'dish', x: 2800, z: -800, turn: 0, r: 175 }],
  'tso-moriri': [{ id: 'hanle', name: 'Hanle Observatory', note: 'Telescopes at about 4,500 m under some of the darkest skies in India, a reserve for starlight since 2022.', kind: 'dish', x: -1320, z: -420, turn: 0.6, r: 44 }],
  'pangong-tso': [{ id: 'magnetic', name: 'Magnetic Hill', note: 'Cars seem to roll uphill on this road near Leh. No magnet does it: hills hide the true horizon, so a gentle slope down looks like a slope up.', kind: 'pass', x: -3320, z: -880, turn: 0.4, r: 26 }],
  'bodh-gaya': [{ id: 'nalanda', name: 'Nalanda', note: 'Brick ruins of a great monastery and school begun in the 5th century, where monks from across Asia came to study.', kind: 'ruins', x: 3180, z: -1380, turn: 0, r: 92 }],
};
export const extras = (id: string) => EXTRA[id] ?? [];

// ---- bridges: a line to follow, a deck at one height, and a slope at both ends ----
export type Way = { pts: [number, number][]; deck: number; ramp: number; wide: number };
export const WAY: Record<string, Way> = {
  sealink: { pts: [[668, 404], [500, 380], [330, 320], [150, 190], [40, 60], [0, -60], [30, -180], [130, -290], [260, -365], [400, -410], [520, -420]], deck: 12, ramp: 150, wide: 17 },
  signature: { pts: [[0, -330], [0, -200], [0, -60], [0, 60], [0, 200], [0, 330]], deck: 12, ramp: 150, wide: 17 },
};
export type Step = { x: number; z: number; a: number; s: number; y: number };
/** walks along a bridge in small steps: place, heading, metres from the start and height of the road over the ends */
export function along(w: Way, step: number, ends: [number, number] = [0, 0]): Step[] {
  const P = w.pts, fine: [number, number][] = []; for (let i = 0; i + 1 < P.length; i++) { const p = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]], c = (a: 0 | 1, k: number) => 0.5 * (2 * p[1][a] + (p[2][a] - p[0][a]) * k + (2 * p[0][a] - 5 * p[1][a] + 4 * p[2][a] - p[3][a]) * k * k + (3 * p[1][a] - p[0][a] - 3 * p[2][a] + p[3][a]) * k * k * k); for (let q = 0; q < 40; q++) fine.push([c(0, q / 40), c(1, q / 40)]); } fine.push(P[P.length - 1]);
  let len = 0; const at = [0]; for (let i = 1; i < fine.length; i++) at.push(len += Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1])); const n = Math.round(len / step), out: Step[] = []; let k = 0;
  for (let i = 0; i <= n; i++) { const s = i / n * len; while (k < fine.length - 2 && at[k + 1] < s) k++; const u = (s - at[k]) / Math.max(1e-6, at[k + 1] - at[k]), [ax, az] = fine[k], [bx, bz] = fine[k + 1], e = Math.min(1, Math.min(s, len - s) / w.ramp), g = s < len / 2 ? ends[0] : ends[1]; out.push({ x: ax + (bx - ax) * u, z: az + (bz - az) * u, a: Math.atan2(bx - ax, bz - az), s, y: g + (w.deck - g) * e }); } return out;
}
/** where the big towers of a bridge stand, in metres along it */
export const TOWERS: Record<string, { s: number; tall: number }[]> = { sealink: [{ s: 0.42, tall: 128 }, { s: 0.68, tall: 55 }], signature: [{ s: 0.42, tall: 165 }] };

// ---- parts shared by the drawing and the walls ----
/** Antilia: each block of floors as x, z, foot, width, height, depth */
export const ANTILIA: Solid[] = [[0, 0, 0, 44, 46, 26], [-2, 51, 0, 40, 9, 24], [2, 64, 1, 46, 14, 26], [-4, 82, 0, 36, 10, 24], [3, 96, -1, 44, 12, 25], [-3, 112, 0, 38, 16, 24], [3, 132, 1, 44, 12, 26], [0, 148, 0, 38, 14, 24], [-3, 164, 0, 30, 6, 20]];
/** the nine blocks of the diamond bourse, on both sides of the spine */
export const BOURSE: Solid[] = [...[-150, -75, 0, 75, 150].map((x): Solid => [x, 0, 46, 34, 62, 66]), ...[-112, -37, 38, 113].map((x): Solid => [x, 0, -46, 34, 62, 66])];
export const DISHES: [number, number][] = [[0, 0], [118, -46], [-104, -76], [56, 118], [-88, 92]];
/** the ruined brick walls of Nalanda: courts with a row of small rooms on every side */
export function nalanda(): Solid[] {
  const out: Solid[] = []; for (const [cx, cz] of [[34, -48], [34, 0], [34, 48]]) { const w = 46, d = 40;
    for (const sx of [-1, 1]) { out.push([cx + sx * w / 2, 0, cz, 1.6, 2.6, d + 1.6], [cx + sx * (w / 2 - 6), 0, cz, 1, 1.9, d - 12]); for (let i = -2; i <= 2; i++) out.push([cx + sx * (w / 2 - 3), 0, cz + i * 6.6, 6, 2, 0.9]); }
    out.push([cx, 0, cz - d / 2, w, 2.6, 1.6]); for (const sz of [-1, 1]) for (let i = -2; i <= 2; i++) if (sz < 0 || i) out.push([cx + i * 7, 0, cz + sz * (d / 2 - 3), 0.9, 2, 6]); for (const s of [-1, 1]) out.push([cx + s * 13.5, 0, cz + d / 2, 19, 2.4, 1.6]); }
  for (let k = 0; k < 6; k++) out.push([-46, k * 4, 0, 40 - k * 5, 4.2, 40 - k * 5]); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) out.push([-46 + x * 22, 0, z * 22, 6, 9, 6]);
  for (const z of [-56, 56]) for (let k = 0; k < 3; k++) out.push([-46, k * 3, z, 24 - k * 6, 3.1, 24 - k * 6]); return out;
}
/** everything solid about a landmark */
export function solids(id: string, ends?: [number, number]): Solid[] {
  if (WAY[id]) { const w = WAY[id], out: Solid[] = [], l = along(w, 2, ends), len = l[l.length - 1].s;
    for (let i = 0; i < l.length; i++) { const q = l[i], flat = q.y >= w.deck - 0.01; if (flat && i % 4) continue; const d = flat ? 9.4 : 2.5, low = q.y < 5; out.push([q.x, low ? q.y - 12 : q.y - 1.2, q.z, w.wide, low ? 12 : 1.2, d, q.a]); }
    for (let i = 2; i + 4 < l.length; i += 4) { const q = l[i]; for (const s of [-1, 1]) out.push([q.x + Math.cos(q.a) * s * w.wide / 2, q.y - 0.6, q.z - Math.sin(q.a) * s * w.wide / 2, 0.5, 1.9, 9, q.a]); }
    for (const T of TOWERS[id]) { const q = l[Math.round(T.s * (l.length - 1))]; for (const s of [-1, 1]) { const o = w.wide / 2 + 3.5; out.push([q.x + Math.cos(q.a) * s * o, -4, q.z - Math.sin(q.a) * s * o, 5, T.tall * 0.55, 8, q.a]); } out.push([q.x, T.tall * 0.55, q.z, 14, T.tall * 0.45, 8, q.a]); }
    for (let i = 0; i < l.length; i += 25) { const q = l[i]; if (q.y >= 5 && !TOWERS[id].some(T => Math.abs(T.s * len - q.s) < T.tall * 0.9)) out.push([q.x, -4, q.z, 9, q.y + 3, 3, q.a]); } return out; }
  switch (id) {
    case 'antilia': return ANTILIA;
    case 'worldone': return [0, 1, 2].map((k): Solid => { const a = k * 2.0944; return [Math.sin(a) * 9, 0, Math.cos(a) * 9, 23, 276, 23, a]; }).concat([[0, 0, 0, 52, 11, 52]]);
    case 'rajabai': return [[0, 0, 0, 12, 62, 12], [0, 62, 0, 7, 18, 7], [0, 0, 20, 14, 15, 30]];
    case 'bourse': return [...BOURSE, [0, 0, 0, 372, 66, 24]];
    case 'thub': return [[0, 0, 0, 34, 24, 46], [0, 22, 0, 104, 30, 52]];
    case 'biswa': { const out: Solid[] = []; for (const t of [0.785, -0.785]) for (let k = 0; k <= 16; k++) { const u = k / 8 - 1, x = u * 36, y = 53 * (1 - u * u); out.push([Math.cos(t) * x, Math.max(-1, y - 4), -Math.sin(t) * x, 4.6, 7, 4.6, t]); } for (let k = 0; k < 12; k++) { const a = k / 12 * 6.2832; out.push([Math.sin(a) * 15, 25, Math.cos(a) * 15, 8.6, 5, 5, a]); } out.push([0, 0, 0, 5, 26, 5]); return out; }
    case 'gmrt': return DISHES.flatMap(([x, z]): Solid[] => [[x, 0, z, 9, 17, 9], [x, 17, z, 34, 12, 34]]);
    case 'hanle': return [[0, 0, 0, 14, 7, 14], [0, 7, 0, 9, 7, 9], [20, 0, 6, 12, 4, 8], [-24, 0, 10, 6, 9, 6], [-24, 9, 10, 17, 9, 12], [8, 0, 24, 10, 3.6, 6]];
    case 'magnetic': return [[9, 0, 0, 0.6, 5, 7], [-9, 0, -14, 0.8, 1.6, 0.8], [-9, 0, 14, 0.8, 1.6, 0.8]];
    case 'nalanda': return nalanda();
  } return [];
}
/** puts the landmarks of a map into its lists: a sight each, and walls that are solid but not drawn (use 1) */
export function addExtras(head: { id: string; places: { name: string; x: number; z: number; note: string; kind: string }[]; boxes: number }, box: Record<string, any>, ground: (x: number, z: number) => number) {
  const list = extras(head.id); if (!list.length) return; const add: Record<string, number[]> = {}; for (const k in box) add[k] = [];
  for (const e of list) { head.places.push({ name: e.name, x: e.x, z: e.z, note: e.note, kind: e.kind }); const c = Math.cos(e.turn), s = Math.sin(e.turn), y0 = base(e, ground);
    for (const [x, y, z, w, h, d, t = 0] of solids(e.id, ends(e, ground))) { const X = e.x + x * c + z * s, Z = e.z - x * s + z * c, foot = y <= 0 ? 3 : 0, g = e.id === 'gmrt' || e.id === 'nalanda' ? ground(X, Z) : y0, turn = ((e.turn + t) % 6.283185 + 6.283185) % 6.283185, v: Record<string, number> = { x: X * 100, y: (g + y - foot) * 100, z: Z * 100, sx: w * 50, sy: (h + foot) * 50, sz: d * 50, turn: turn / 6.283185 * 65535, r: 0, g: 0, b: 0, kind: 0, use: 1 }; for (const k in box) add[k].push(Math.round(v[k] ?? 0)); } }
  const n = head.boxes, m = add.x.length; for (const k in box) { const T = box[k].constructor, j = new T(n + m); j.set(box[k].subarray(0, n)); j.set(add[k], n); box[k] = j; } head.boxes = n + m;
}
/** the height a landmark is built up from. A bridge is measured from the higher of its two banks */
export function base(e: Extra, ground: (x: number, z: number) => number) { return WAY[e.id] ? Math.max(...banks(e, ground)) : ground(e.x, e.z); }
const banks = (e: Extra, ground: (x: number, z: number) => number) => { const w = WAY[e.id], c = Math.cos(e.turn), s = Math.sin(e.turn); return [w.pts[0], w.pts[w.pts.length - 1]].map(([x, z]) => ground(e.x + x * c + z * s, e.z - x * s + z * c) + 0.14); };
/** how high the road starts and ends, measured from the base, so both ends meet the ground */
export function ends(e: Extra, ground: (x: number, z: number) => number): [number, number] | undefined { if (!WAY[e.id]) return; const [a, b] = banks(e, ground), y = Math.max(a, b); return [a - y, b - y]; }
