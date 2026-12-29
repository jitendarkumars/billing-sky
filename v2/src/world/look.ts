// Shared look: the light of a clear late afternoon over the Kangra valley, the haze, and helpers for drawing many copies.
import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { CELL, Land, N, X0, Z0, type Site } from '../core/land.ts';
import { curve, ROAD } from '../core/roads.ts';
/* The shading language's types are very strict about node kinds; the shaders are checked by drawing them instead. */
export const t = TSL as any;

export const SUN = new THREE.Vector3(-0.62, 0.5, 0.42).normalize();
export const look = {
  // up to four floors (game grounds) where no grass grows: middle x and z, half length, half width; and which way they run
  floors: [0, 1, 2, 3].map(() => ({ at: t.uniform(new THREE.Vector4(0, 0, -99, -99)), way: t.uniform(new THREE.Vector2(0, 1)) })),
  right: t.uniform(new THREE.Vector3(1, 0, 0)), up: t.uniform(new THREE.Vector3(0, 1, 0)),   // the camera's own axes, for things that always face you
  floor: t.uniform(1400),   // the height of the valley, where the haze is thickest
  me: t.uniform(new THREE.Vector3()), sun: t.uniform(SUN), wind: t.uniform(1), time: t.uniform(0),
  // the weather: evening light, grey cloud over the sky, haze (1 is a clear day), wet ground, green after rain or dry (1 to -1), where the snow starts, fresh snow on everything
  low: t.uniform(0), grey: t.uniform(0), thick: t.uniform(1), wet: t.uniform(0), green: t.uniform(0), snow: t.uniform(3500), white: t.uniform(0), ice: t.uniform(0), gloom: t.uniform(0), flash: t.uniform(0),   // a storm's dark sky and its lightning; and lakes frozen hard enough to skate on
  dusk: t.uniform(0), lamp: t.uniform(new THREE.Vector3()),   // 0 day to 1 night; and the light of lamps on people and walls after dark
};

const lin = (hex: number) => { const c = new THREE.Color(hex); return t.vec3(c.r, c.g, c.b); };
/** colour of the air in a direction: warm near the sun, cool away from it, deep blue overhead */
export const skyColor = t.Fn(([dir]: any[]) => {
  const y = dir.y.max(0), s = t.dot(dir, look.sun).max(0);
  const horizon = t.mix(lin(0xa9cbe4), lin(0xffdcae), s.pow(3).mul(0.85));
  const c = t.mix(horizon, lin(0x2b74c4), t.smoothstep(0, 0.62, y.pow(0.72)));
  const eve = t.mix(t.mix(lin(0xc9b3bd), lin(0xffa252), s.pow(2).mul(0.9)), t.mix(lin(0x3f6fae), lin(0x7f8fb4), s), t.smoothstep(0, 0.5, y.pow(0.72))), dull = t.mix(lin(0xb9c4ca), lin(0x8d9ba6), t.smoothstep(0, 0.5, y)).mul(look.gloom.mul(-0.5).add(1));
  const day = t.mix(t.mix(c, eve, look.low), dull, look.grey).add(lin(0xffc98a).mul(s.pow(24).mul(0.28)).mul(look.grey.oneMinus())), night = t.mix(lin(0x3d3a5e), lin(0x0b1230), t.smoothstep(0, 0.45, y)).add(lin(0xd9743a).mul(s.pow(5).mul(t.smoothstep(0.35, 0, y)).mul(0.35)));
  return t.mix(day, night, look.dusk).add(t.vec3(0.2, 0.21, 0.27).mul(look.flash));
});

export function hazeNode(site = false) {
  const v = t.positionWorld.sub(t.cameraPosition), d = v.length();
  const low = t.exp(t.positionWorld.y.sub(look.floor).max(0).mul(-0.00055));   // thick in the valley, thin on the peaks
  const f = t.float(1).sub(t.exp(d.mul(-0.000062).mul(look.thick).mul(low.mul(0.75).add(0.32)))).clamp(0, look.thick.mul(0.012).add(0.918).min(0.99));
  // the plain runs on past the edge of the map: let it melt into the sky before the edge shows
  const edge = (site ? t.positionWorld.xz.abs().x.max(t.positionWorld.z.abs()).sub(5200).div(2700) : t.positionWorld.z.sub(6300).div(3700).max(t.positionWorld.x.abs().sub(8600).div(3500))).clamp(0, 1), far = site ? t.smoothstep(1800, 5200, d) : t.smoothstep(5200, 10500, d), gone = f.max(edge.mul(edge).mul(far));
  const dir = v.normalize();
  return t.fog(skyColor(t.vec3(dir.x, dir.y.max(0.004), dir.z).normalize()), gone);
}

export type LandTex = { height: THREE.DataTexture; ground: THREE.DataTexture; use: THREE.DataTexture; grain: THREE.DataTexture; tint: THREE.DataTexture | null };
export function landTextures(L: Land): LandTex {
  const P = N * N, ground = new Uint8Array(P * 4), use = new Uint8Array(P * 4), h = L.h;
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) {
    const a = h[i ? k - 1 : k], b = h[i < N - 1 ? k + 1 : k], c = h[j ? k - N : k], d = h[j < N - 1 ? k + N : k];
    const nx = (a - b) / (2 * CELL), nz = (c - d) / (2 * CELL), l = 1 / Math.hypot(nx, 1, nz), o = k * 4;
    ground[o] = (nx * l * 0.5 + 0.5) * 255; ground[o + 1] = (nz * l * 0.5 + 0.5) * 255; ground[o + 2] = L.masks[0][k]; ground[o + 3] = L.masks[1][k];
    use[o] = L.masks[2][k]; use[o + 1] = L.masks[3][k];
    use[o + 2] = Math.max(0, Math.min(255, 128 + (a + b + c + d - 4 * h[k]) * 2.2)); use[o + 3] = L.site ? L.site.water[k] : 0;   // hollows darker, crests lighter
  }
  const mk = (d: any, n: number, f: THREE.PixelFormat, ty: THREE.TextureDataType, smooth: boolean, wrap = false) => {
    const x = new THREE.DataTexture(d, n, n, f, ty); x.minFilter = smooth ? THREE.LinearMipmapLinearFilter : THREE.NearestFilter; x.magFilter = smooth ? THREE.LinearFilter : THREE.NearestFilter;
    x.generateMipmaps = smooth; if (wrap) x.wrapS = x.wrapT = THREE.RepeatWrapping; if (smooth) x.anisotropy = 4; x.needsUpdate = true; return x;
  };
  // a noise picture that repeats without seams: fine, medium and coarse grain, and speckle
  const G = 256, grain = new Uint8Array(G * G * 4), H = (x: number, y: number, s: number) => { let q = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695) | 0; q = Math.imul(q ^ (q >>> 13), 1274126177); return ((q ^ (q >>> 16)) >>> 0) / 4294967296; };
  const tile = (x: number, y: number, c: number, s: number) => { const X = x * c / G, Y = y * c / G, i = X | 0, j = Y | 0, f = X - i, g = Y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), w = (a: number, b: number) => H((i + a) % c, (j + b) % c, s); return (w(0, 0) * (1 - u) + w(1, 0) * u) * (1 - v) + (w(0, 1) * (1 - u) + w(1, 1) * u) * v; };
  for (let y = 0, o = 0; y < G; y++) for (let x = 0; x < G; x++, o += 4) for (let m = 0; m < 4; m++) {
    const c = [64, 16, 4, 128][m]; grain[o + m] = 255 * (tile(x, y, c, m) * 0.55 + tile(x, y, Math.min(256, c * 2), m + 9) * 0.3 + tile(x, y, Math.min(256, c * 4), m + 19) * 0.15);
  }
  let tint: THREE.DataTexture | null = null; if (L.site) { const T = L.site.tint, c = new Uint8Array(P * 4); for (let k = 0; k < P; k++) { c[k * 4] = T[k]; c[k * 4 + 1] = T[k + P]; c[k * 4 + 2] = T[k + 2 * P]; c[k * 4 + 3] = 255; } tint = mk(c, N, THREE.RGBAFormat, THREE.UnsignedByteType, true); }
  return { tint, height: mk(h, N, THREE.RedFormat, THREE.FloatType, false), ground: mk(ground, N, THREE.RGBAFormat, THREE.UnsignedByteType, true), use: mk(use, N, THREE.RGBAFormat, THREE.UnsignedByteType, true), grain: mk(grain, G, THREE.RGBAFormat, THREE.UnsignedByteType, true, true) };
}
/** the ground's height inside a shader, worked out exactly as Land.height does */
export function heightNode(tex: LandTex, xz: any) {
  const g = xz.sub(t.vec2(X0, Z0)).div(CELL).clamp(0, N - 1.001).toVar(), i = t.floor(g).toVar(), f = g.sub(i).toVar();
  const at = (a: number, b: number) => t.textureLoad(tex.height, t.ivec2(i.add(t.vec2(a, b))), t.int(0)).x;
  return t.mix(t.mix(at(0, 0), at(1, 0), f.x), t.mix(at(0, 1), at(1, 1), f.x), f.y);
}
export const landUv = (xz: any) => xz.sub(t.vec2(X0, Z0)).div(CELL).add(0.5).div(N);

/** many copies of one shape in one draw: a = x, y, z, size; b = turn, tint, extra, phase */
export class Many {
  readonly mesh: THREE.Mesh; readonly a: THREE.InstancedBufferAttribute; readonly b: THREE.InstancedBufferAttribute; n = 0;
  readonly max: number; private geo: THREE.InstancedBufferGeometry;
  constructor(shape: THREE.BufferGeometry, max: number, o: { fade?: number; from?: number; sway?: number; material?: any; tint?: (color: any, b: any) => any } = {}) {
    this.max = max;
    const g = this.geo = new THREE.InstancedBufferGeometry(); g.index = shape.index; for (const k in shape.attributes) g.setAttribute(k, shape.attributes[k]);
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4);
    this.a.setUsage(THREE.DynamicDrawUsage); this.b.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('ia', this.a); g.setAttribute('ib', this.b); g.instanceCount = 0;
    const m = o.material ?? new THREE.MeshLambertNodeMaterial(), ia = t.attribute('ia', 'vec4'), ib = t.attribute('ib', 'vec4');
    const c = t.cos(ib.x), s = t.sin(ib.x), turn = (p: any) => t.vec3(p.x.mul(c).add(p.z.mul(s)), p.y, p.z.mul(c).sub(p.x.mul(s)));
    let size: any = ia.w;
    if (o.fade) { const d = ia.xz.sub(look.me.xz).length(); size = size.mul(t.float(1).sub(t.smoothstep(o.fade * 0.86, o.fade, d))); if (o.from) size = size.mul(t.smoothstep(o.from * 0.93, o.from, d)); }
    let p: any = turn(t.positionGeometry).mul(size);
    if (o.sway) p = p.add(t.vec3(t.sin(look.time.mul(1.3).add(ib.w)), 0, t.cos(look.time.mul(1.1).add(ib.w.mul(1.7)))).mul(t.positionGeometry.y.max(0).pow(1.5).mul(o.sway).mul(ia.w)));
    m.positionNode = p.add(ia.xyz); m.normalNode = t.transformNormalToView(turn(t.normalGeometry)).normalize();
    const base = t.attribute('color', 'vec3'); m.colorNode = o.tint ? weathered(o.tint(base, ib), turn(t.normalGeometry).y) : base.mul(ib.y);
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false;
  }
  clear() { this.n = 0; return this; }
  add(x: number, y: number, z: number, size: number, turn = 0, tint = 1, extra = 0, phase = 0) {
    if (this.n >= this.max) return; const o = this.n++ * 4, a = this.a.array as Float32Array, b = this.b.array as Float32Array;
    a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = size; b[o] = turn; b[o + 1] = tint; b[o + 2] = extra; b[o + 3] = phase;
  }
  done() { for (const q of [this.a, this.b]) { q.clearUpdateRanges(); q.addUpdateRange(0, this.n * 4); q.needsUpdate = true; } this.geo.instanceCount = this.n; this.mesh.visible = this.n > 0; return this; }
}

/** fresh snow lies on what faces up, and rain darkens everything a little */
export const weathered = (c: any, up: any) => t.mix(c.mul(look.wet.mul(-0.16).add(1)), t.vec3(0.86, 0.91, 0.98), t.smoothstep(0.25, 0.8, up).mul(look.white).mul(0.9));
/** builds one coloured shape out of simple solids */
export class Shape {
  private p: number[] = []; private n: number[] = []; private c: number[] = []; private col = new THREE.Color();
  add(g: THREE.BufferGeometry, hex: number, m?: THREE.Matrix4, shade?: (x: number, y: number, z: number) => number) {
    const q = g.index ? g.toNonIndexed() : g; if (m) q.applyMatrix4(m); const P = q.attributes.position, R = q.attributes.normal; this.col.set(hex);
    for (let i = 0; i < P.count; i++) { const k = shade ? shade(P.getX(i), P.getY(i), P.getZ(i)) : 1; this.p.push(P.getX(i), P.getY(i), P.getZ(i)); this.n.push(R.getX(i), R.getY(i), R.getZ(i)); this.c.push(this.col.r * k, this.col.g * k, this.col.b * k); }
    return this;
  }
  box(w: number, h: number, d: number, x: number, y: number, z: number, hex: number, ry = 0) { return this.add(new THREE.BoxGeometry(w, h, d), hex, new THREE.Matrix4().makeRotationY(ry).setPosition(x, y + h / 2, z)); }
  cyl(r0: number, r1: number, h: number, x: number, y: number, z: number, hex: number, seg = 8, ry = 0) { return this.add(new THREE.CylinderGeometry(r1, r0, h, seg), hex, new THREE.Matrix4().makeRotationY(ry).setPosition(x, y + h / 2, z)); }
  ball(r: number, x: number, y: number, z: number, hex: number, sy = 1) { return this.add(new THREE.IcosahedronGeometry(r, 1).scale(1, sy, 1), hex, new THREE.Matrix4().makeTranslation(x, y, z)); }
  /** a pitched roof: w along the ridge, d across */
  roof(w: number, h: number, d: number, x: number, y: number, z: number, hex: number, ry = 0) {
    const a = w / 2, b = d / 2, v = [[-a, 0, -b], [a, 0, -b], [a, 0, b], [-a, 0, b], [-a, h, 0], [a, h, 0]], f = [[3, 2, 5], [3, 5, 4], [1, 0, 4], [1, 4, 5], [0, 3, 4], [2, 1, 5], [0, 1, 2], [0, 2, 3]];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(f.flat().flatMap(i => v[i]), 3)); g.computeVertexNormals();
    return this.add(g, hex, new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z));
  }
  build() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); return g; }
}
export const paint = () => { const m = new THREE.MeshLambertNodeMaterial(); m.vertexColors = true; return m; };

const roadLine = curve(ROAD);
let RX = -3400, RZ = 3500, RW = 1440, RH = 448, roadMap: Uint8Array, roadTex: THREE.DataTexture; const RC = 4;   // eighths of a metre to the middle, in four-metre cells
function drawRoads(line: [number, number][]) {
roadMap = new Uint8Array(RW * RH).fill(255);
for (const [x, z] of line) { const a = Math.floor((x - RX) / RC), b = Math.floor((z - RZ) / RC); for (let j = Math.max(0, b - 8); j <= Math.min(RH - 1, b + 8); j++) for (let i = Math.max(0, a - 8); i <= Math.min(RW - 1, a + 8); i++) { const d = Math.hypot(RX + (i + 0.5) * RC - x, RZ + (j + 0.5) * RC - z) * 8, k = j * RW + i; if (d < roadMap[k]) roadMap[k] = d; } }
roadTex = new THREE.DataTexture(roadMap as any, RW, RH, THREE.RedFormat, THREE.UnsignedByteType); roadTex.minFilter = THREE.LinearMipmapLinearFilter; roadTex.magFilter = THREE.LinearFilter; roadTex.generateMipmaps = true; roadTex.anisotropy = 4; roadTex.needsUpdate = true;
}
/** lays the roads of the current place; call it before anything is drawn */
export function layRoads(S: Site | null) {
  if (!S) return drawRoads(roadLine); const pts: [number, number][] = [];
  for (const l of S.roads) for (let i = 0; i + 1 < l.length; i++) { const p = [l[Math.max(0, i - 1)], l[i], l[i + 1], l[Math.min(l.length - 1, i + 2)]], n = Math.ceil(Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1]) / 2.5), c = (a: number, k: number) => 0.5 * (2 * p[1][a] + (p[2][a] - p[0][a]) * k + (2 * p[0][a] - 5 * p[1][a] + 4 * p[2][a] - p[3][a]) * k * k + (3 * p[1][a] - p[0][a] - 3 * p[2][a] + p[3][a]) * k * k * k); for (let q = 0; q < n; q++) pts.push([c(0, q / n), c(1, q / n)]); }
  if (!pts.length) { RX = RZ = 0; RW = RH = 16; return drawRoads([]); }
  let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, z] of pts) { a = Math.min(a, x); b = Math.min(b, z); c = Math.max(c, x); d = Math.max(d, z); }
  RX = Math.max(-5200, a) - 60; RZ = Math.max(-5200, b) - 60; RW = Math.min(2600, Math.ceil((c + 60 - RX) / RC / 8) * 8); RH = Math.min(2600, Math.ceil((d + 60 - RZ) / RC / 8) * 8); drawRoads(pts);
}
/** metres to the middle of the road (32 or more reads as 32), in a shader; `level` 0 where the shader has no pixels to judge by */
export const roadNode = (p: any, level?: number) => { const uv = p.sub(t.vec2(RX, RZ)).div(t.vec2(RW * RC, RH * RC)); return (level === undefined ? t.texture(roadTex, uv) : t.texture(roadTex, uv, level)).x.mul(255 / 8); };
/** the same, for placing things */
export const roadAt = (x: number, z: number) => { const i = Math.floor((x - RX) / RC), j = Math.floor((z - RZ) / RC); return i < 0 || j < 0 || i >= RW || j >= RH ? 32 : roadMap[j * RW + i] / 8; };
