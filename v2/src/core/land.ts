// The land of one place: heights and land use, unpacked from one small file. No drawing here, so tests can use it.
import { fillTown, TOWN_OF } from './city.ts';
import { addExtras, extras } from './extras.ts';
export const CELL = 32;
export let N = 768, X0 = -12288, Z0 = -14336;   // Bir's own size; other places set theirs when they load
/** where you take off (a: the way you run, 0 is south) and where you land. tow: flat country, so a winch pulls you up */
export const LAUNCH = { x: 0, z: 0, a: 0, tow: false }, FIELD = { x: 200, z: 4700, r: 210 };
export const TOWN = { x: -750, z: 4250 }, COLONY = { x: 1050, z: 4150 }, TEA = { x: -2300, z: 4300 };
export const FOREST = 0, FARM = 1, TEAS = 2, PEOPLE = 3;

/** buildings of every faith are cared for in the same way: nobody lands on, climbs or drives up to them */
const FAITH = /^(temple|hilltemple|gopuram|keralatemple|rocktemple|mosque|dargah|shoredargah|jain|church|gompa|gurudwara|stupa|lotus)$/, NOT = /^(Space Museum Thumba|Statue of Unity|McLeod Ganj|Nubra Valley|Spiti Valley|Gangtok)$/;   // a museum, a statesman's statue, and four towns
export const isHoly = (p: { name: string; kind: string; holy?: 1 }) => !!p.holy || (FAITH.test(p.kind) && !NOT.test(p.name));
/** places of prayer, mourning or remembrance that their kind alone does not give away */
export const QUIET = /bara kaman|jallianwala|memorial|memori|martyr|khooni|haldighati|azad park|batasia|peace park|matrimandir|kaivalya|norbulingka|kanha shanti|teppakulam|nalanda|sangam|haridwar|ramkund|pushkar|gopi talav|yarab|kotiteertha|gaurikund|theertham|satra|medaram|weiking|tsomgo|sangetsar|mansarovar|manasarovar|rakshas|chandra taal|badrinath|kedarnath|mount kailash|sacred|temple|mandir|nubra valley|gandhi|langza|wagah|living root|ashram|dargah|tapovan|triveni|ram setu|hari parbat|anjaneri|sanjhichhat|chandanwari|neel dhara|kanyakumari|allahabad fort|padmini|gaumukh|kheerganga|malana|kunda?\b|mana\b/i;
/** a place where people come to pray or to remember */
export const solemn = (p: { name: string; kind: string; holy?: 1 }) => isHoly(p) || QUIET.test(p.name) || (p.kind === 'ghat' && !/prinsep/i.test(p.name)) || /gomti ghat/i.test(p.name) || /tomb|memorial|cemetery/i.test(p.kind + ' ' + p.name);
export type Sight = { name: string; x: number; z: number; note: string; kind: string; holy?: 1; main?: 1 };
export type SiteHead = { id: string; name: string; sub: string; lat: number; lon: number; n: number; base: number; unit: number; low: number; high: number; launch: { x: number; z: number; a: number; tow?: 1 }; field: { x: number; z: number; r: number }; places: Sight[]; boxes: number; models: number; names: string[]; trees: number; dry: boolean; real?: 1; palms?: number; bloom?: number; falls?: { p: [number, number][]; top: number; foot: number; wet: number }[]; roads: [number, number][][]; town?: { from: number; city: boolean; streets: number; gone: (x: number, z: number) => boolean } };
type Nums = Int32Array | Uint16Array | Uint8Array;
/** everything about a place outside Bir: what it is, its colours and water, and what stands on it */
export type Site = SiteHead & { tint: Uint8Array; water: Uint8Array; box: { x: Nums; y: Nums; z: Nums; sx: Nums; sy: Nums; sz: Nums; turn: Nums; r: Nums; g: Nums; b: Nums; kind: Nums; use: Nums }; model: { x: Nums; y: Nums; z: Nums; sx: Nums; sy: Nums; sz: Nums; turn: Nums; r: Nums; g: Nums; b: Nums; name: Nums }; tree: { x: Nums; z: Nums; kind: Nums; size: Nums } };

export class Land {
  readonly h: Float32Array; readonly site: Site | null = null;
  readonly masks: Uint8Array[] = [];
  constructor(raw: Uint8Array) {
    if (raw.length !== 768 * 768 * 6) { const r = readSite(raw); this.site = r.site; this.h = r.h; this.masks = r.masks; settle(this, r.site, r.masks); return; }
    this.h = new Float32Array(N * N);
    const P = N * N, q = new Uint16Array(P);
    if (raw.length !== P * 6) throw new Error('The map file is incomplete');
    for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) {
      const v = raw[k] | (raw[P + k] << 8), d = (v >>> 1) ^ -(v & 1);
      q[k] = d + (i ? q[k - 1] : 0) + (j ? q[k - N] : 0) - (i && j ? q[k - N - 1] : 0);
      this.h[k] = q[k] * 0.25 + 900;
    }
    for (let m = 0; m < 4; m++) this.masks.push(raw.subarray(P * (2 + m), P * (3 + m)));
  }
  static async load(url: string): Promise<Land> {
    const res = await fetch(url);
    if (!res.ok || !res.body) throw new Error('The map did not load (' + res.status + ')');
    const head = new Uint8Array(await res.arrayBuffer());
    // some servers unpack .gz files on the way, some do not: look at the first bytes
    if (head[0] !== 0x1f || head[1] !== 0x8b) return new Land(head);
    const plain = new Blob([head]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Land(new Uint8Array(await new Response(plain).arrayBuffer()));
  }
  private mixAt(a: ArrayLike<number>, x: number, z: number) {
    const fx = Math.min(N - 1.001, Math.max(0, (x - X0) / CELL)), fz = Math.min(N - 1.001, Math.max(0, (z - Z0) / CELL));
    const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * N + i;
    return (a[k] * (1 - u) + a[k + 1] * u) * (1 - v) + (a[k + N] * (1 - u) + a[k + N + 1] * u) * v;
  }
  height(x: number, z: number) { return this.mixAt(this.h, x, z); }
  mask(m: number, x: number, z: number) { return this.mixAt(this.masks[m], x, z) / 255; }
  wet(x: number, z: number) { return this.site ? this.mixAt(this.site.water, x, z) > 127 : false; }
  /** how much the ground rises for each metre east and south, felt over a wing's width */
  slope(x: number, z: number, d = 24): [number, number] {
    return [(this.height(x + d, z) - this.height(x - d, z)) / (2 * d), (this.height(x, z + d) - this.height(x, z - d)) / (2 * d)];
  }
}

export function makeRng(seed: number) {
  return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** unpacks a place made by tools/bake-places.cjs, and makes it the current one */
/** the halls round the holy pool in Amritsar stand on an open arcade: gives them the pillars that hold them up */
function arcade(head: SiteHead, box: Record<string, any>, ground: (x: number, z: number) => number) {
  const halls: number[] = []; for (let i = 0; i < head.boxes; i++) { const up = box.y[i] / 100 - ground(box.x[i] / 100, box.z[i] / 100); if (box.kind[i] < 10 && box.sx[i] > 850 && box.sx[i] < 950 && box.sz[i] > 850 && box.sz[i] < 950 && up > 2.5 && up < 5.5) halls.push(i); }
  const add: Record<string, number[]> = {}; for (const k in box) add[k] = [];
  for (const i of halls) { const a = box.turn[i] / 65535 * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); for (const u of [-1, 0, 1]) for (const v of [-1, 1]) { const p = u * (box.sx[i] - 70), q = v * (box.sz[i] - 70), x = box.x[i] + p * c + q * s, z = box.z[i] - p * s + q * c, y = Math.round(ground(x / 100, z / 100) * 100) - 60; for (const k in box) add[k].push(box[k][i]); const e = add.x.length - 1; add.x[e] = Math.round(x); add.z[e] = Math.round(z); add.y[e] = y; add.sx[e] = add.sz[e] = 60; add.sy[e] = Math.max(10, Math.round((box.y[i] - y) / 2)); } }
  for (const k in box) { const T = box[k].constructor, j = new T(box[k].length + add[k].length); j.set(box[k].subarray(0, head.boxes)); j.set(add[k], head.boxes); box[k] = j; } head.boxes += add.x.length;
}
function readSite(raw: Uint8Array) {
  const v = new DataView(raw.buffer, raw.byteOffset, raw.byteLength), len = raw.length > 8 ? v.getUint32(0, true) : 0; if (!len || len > raw.length) throw new Error('The map file is incomplete');
  const head = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + len))) as SiteHead, n = head.n, P = n * n; let at = 4 + len;
  // always its own memory: a slice of a Node Buffer shares it, and the numbers below would be read from the wrong place
  const bytes = (k: number) => { if (at + k > raw.length) throw new Error('The map file is incomplete'); const a = new Uint8Array(k); a.set(raw.subarray(at, at + k)); at += k; return a; }, plane = () => bytes(P), lo = plane(), hi = plane(), masks = [plane(), plane(), plane(), plane()], water = plane(), tint = bytes(P * 3);
  const h = new Float32Array(P), q = new Int32Array(P);
  for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) { const w = lo[k] | (hi[k] << 8), d = (w >>> 1) ^ -(w & 1); q[k] = d + (i ? q[k - 1] : 0) + (j ? q[k - n] : 0) - (i && j ? q[k - n - 1] : 0); h[k] = q[k] * head.unit + head.base; }
  const even = (k: number) => (k + 3) & ~3, I = (k: number) => new Int32Array(bytes(k * 4).buffer), U = (k: number) => new Uint16Array(bytes(even(k * 2)).buffer, 0, k), B = (k: number) => bytes(even(k)).subarray(0, k), b = head.boxes, m = head.models, t = head.trees;
  const box = { x: I(b), y: I(b), z: I(b), sx: U(b), sy: U(b), sz: U(b), turn: U(b), r: B(b), g: B(b), b: B(b), kind: B(b), use: B(b) }, model = { x: I(m), y: I(m), z: I(m), sx: I(m), sy: I(m), sz: I(m), turn: U(m), r: B(m), g: B(m), b: B(m), name: B(m) }, tree = { x: I(t), z: I(t), kind: B(t), size: B(t) };
  N = n; X0 = Z0 = -n * CELL / 2; Object.assign(LAUNCH, { x: head.launch.x, z: head.launch.z, a: head.launch.a, tow: !!head.launch.tow }); Object.assign(FIELD, head.field);
  for (const p of head.places) if (isHoly(p)) p.holy = 1;
  if (head.id === 'golden-temple') arcade(head, box, (x, z) => { const i = Math.min(n - 1, Math.max(0, Math.round((x - X0) / CELL))), j = Math.min(n - 1, Math.max(0, Math.round((z - Z0) / CELL))); return h[j * n + i]; });
  addExtras(head, box, (x, z) => { const fx = Math.min(n - 1.001, Math.max(0, (x - X0) / CELL)), fz = Math.min(n - 1.001, Math.max(0, (z - Z0) / CELL)), i = fx | 0, j = fz | 0, u = fx - i, w = fz - j, k = j * n + i; return (h[k] * (1 - u) + h[k + 1] * u) * (1 - w) + (h[k + n] * (1 - u) + h[k + n + 1] * u) * w; });
  return { h, masks, site: { ...head, tint, water, box, model, tree } as Site };
}

/** how close each corner of the map is to something that was built: 1 on it, 0 far away */
function around(built: [number, number][]) { const near = new Float32Array(N * N); for (const [x, z] of built) { const i0 = (x - X0) / CELL, j0 = (z - Z0) / CELL; for (let j = Math.max(0, Math.floor(j0 - 4)); j <= Math.min(N - 1, j0 + 4); j++) for (let i = Math.max(0, Math.floor(i0 - 4)); i <= Math.min(N - 1, i0 + 4); i++) { const v = Math.min(1, Math.max(0, 1.75 - Math.hypot(i - i0, j - j0) / 2.2)), k = j * N + i; if (v > near[k]) near[k] = v; } } return near; }
const WILD = /lake|falls|garden|beach|safari|wetland|grove|dunes|caves|bird|tea|ruins|pass|geysers|camp|cenotaphs|bay|buddha/;
/** builds the made-up streets and homes round the sights of a place (see city.ts) and adds them to its walls, roads and trees */
function settle(L: Land, S: Site, masks: Uint8Array[]) {
  if (S.real || !TOWN_OF[S.id]) return; const B = S.box as Record<string, Nums>, M = S.model, own = extras(S.id), house = S.names.map(n => /^house\d$/.test(n));
  const keep = [{ x: FIELD.x, z: FIELD.z, r: FIELD.r + 45 }, { x: LAUNCH.x, z: LAUNCH.z, r: 80 }, ...S.places.map(p => ({ x: p.x, z: p.z, r: Math.max((own.find(e => e.name === p.name)?.r ?? 0) + 16, isHoly(p) ? 210 : solemn(p) ? 170 : WILD.test(p.kind) ? 130 : /market|village|station/.test(p.kind) ? 40 : 75) }))];
  // a city grows over the lone cottages that stood on the open land; the ones beside a sight stay
  const city = TOWN_OF[S.id][1] > 3, spare = (x: number, z: number) => city && !keep.some(k => Math.hypot(k.x - x, k.z - z) < k.r + 25), lone = new Map<number, number[]>(), sq = (x: number, z: number) => Math.floor(z / 24) * 4096 + Math.floor(x / 24);
  for (let i = 0; i < S.models; i++) { const x = M.x[i] / 100, z = M.z[i] / 100; if (!house[M.name[i]] || !spare(x, z)) continue; const k = sq(x, z), l = lone.get(k) ?? []; l.push(x, z, Math.max(M.sx[i], M.sz[i]) / 2000); lone.set(k, l); }
  /** does this belong to a lone cottage: its walls, its roof, its tank or its plants? w is half its longer side */
  const of = (x: number, z: number, w: number) => { for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const l = lone.get(sq(x + i * 24, z + j * 24)); if (l) for (let k = 0; k < l.length; k += 3) if (w < l[k + 2] + 2 && Math.hypot(l[k] - x, l[k + 1] - z) < l[k + 2]) return [l[k], l[k + 1]]; } return null; }, boxOf = (i: number) => of(B.x[i] / 100, B.z[i] / 100, Math.max(B.sx[i], B.sz[i]) / 100);
  const fill = fillTown({
    id: S.id, ground: (x, z) => L.height(x, z), wet: (x, z) => L.wet(x, z), roads: S.roads, dry: S.dry, field: FIELD, launch: LAUNCH, sights: S.places,
    keep,
    stands: each => { for (let i = 0; i < S.boxes; i++) { const a = B.sx[i] / 100, b = B.sz[i] / 100; if (boxOf(i)) continue; if (Math.max(a, b) < 400 || Math.min(a, b) < 40) each(B.x[i] / 100, B.z[i] / 100, a, b, B.turn[i] / 65535 * 6.283185); } for (let i = 0; i < S.models; i++) { const h = house[M.name[i]]; if (h && of(M.x[i] / 100, M.z[i] / 100, 0)) continue; const k = h ? 0.0005 : 0.005; each(M.x[i] / 100, M.z[i] / 100, Math.min(60, M.sx[i] * k), Math.min(60, M.sz[i] * k), M.turn[i] / 65535 * 6.283185); } },
  }); if (!fill) return;
  const join = (o: Record<string, Nums>, more: Record<string, number[]>, n: number, keep?: (i: number) => boolean) => { const at: number[] = []; for (let i = 0; i < n; i++) if (!keep || keep(i)) at.push(i); const m = more.x.length; for (const k in o) { const j = new (o[k].constructor as any)(at.length + m) as Nums; for (let i = 0; i < at.length; i++) j[i] = o[k][at[i]]; j.set(more[k], at.length); o[k] = j; } return at.length + m; };
  const near = around(fill.built), under = (x: number, z: number) => fill.gone(x, z) || near[Math.max(0, Math.min(N - 1, Math.round((z - Z0) / CELL))) * N + Math.max(0, Math.min(N - 1, Math.round((x - X0) / CELL)))] > 0.45, stays = (at: number[] | null) => !at || !under(at[0], at[1]);   // a cottage stays or goes as one piece
  const none: Record<string, number[]> = {}; for (const k in M) none[k] = []; S.models = join(M as Record<string, Nums>, none, S.models, i => !house[M.name[i]] || stays(of(M.x[i] / 100, M.z[i] / 100, 0)));
  const streets = S.roads.length, T = S.tree as Record<string, Nums>, before = S.boxes; let from = 0; const good = (i: number) => stays(boxOf(i)); for (let i = 0; i < before; i++) if (good(i)) from++;
  S.boxes = join(B, fill.box, before, good); S.trees = join(T, fill.tree, S.trees, i => !fill.gone(T.x[i] / 100, T.z[i] / 100)); S.roads = S.roads.concat(fill.roads); S.town = { from, city, streets, gone: fill.gone };
  // bare trodden ground under the town, and no forest or fields among the houses
  const P = N * N;
  for (let k = 0; k < P; k++) if (near[k]) { const v = near[k] * (S.water[k] > 60 ? 0 : 1); for (let c = 0; c < 3; c++) S.tint[k + c * P] += (fill.soil[c] - S.tint[k + c * P]) * v * 0.86; for (const m of [FOREST, FARM]) masks[m][k] *= 1 - v; }
}
