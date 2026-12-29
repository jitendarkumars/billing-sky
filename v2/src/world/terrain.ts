// The ground: one small grid drawn many times in one call, finer near you. Each patch slides smoothly into the next
// size, so there are no cracks and no popping (the method is Filip Strugar's CDLOD).
import * as THREE from 'three/webgpu';
import { CELL, Land, N, X0, Z0 } from '../core/land.ts';
import { heightNode, landUv, look, skyColor, t, type LandTex, roadNode } from './look.ts';

const LEAF = 256, LEVELS = 6, REACH = 4.5;
export class Terrain {
  readonly mesh: THREE.Mesh; patches = 0; readonly line: number;   // line: where the snow usually starts
  private lo: Float32Array[] = []; private hi: Float32Array[] = []; private geo: THREE.InstancedBufferGeometry; private inst: THREE.InstancedBufferAttribute;
  private box = new THREE.Box3(); private fr = new THREE.Frustum(); private pm = new THREE.Matrix4(); private cam = new THREE.Vector3();
  constructor(L: Land, tex: LandTex, quads: number) {
    for (let l = 0; l < LEVELS; l++) {   // lowest and highest ground of every patch, for hiding what is out of view
      const n = N * CELL / (LEAF << l), lo = new Float32Array(n * n).fill(1e9), hi = new Float32Array(n * n).fill(-1e9), c = (LEAF << l) / CELL;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const k = j * n + i;
        if (!l) for (let b = 0; b <= c; b++) for (let a = 0; a <= c; a++) { const y = L.h[Math.min(N - 1, j * c + b) * N + Math.min(N - 1, i * c + a)]; if (y < lo[k]) lo[k] = y; if (y > hi[k]) hi[k] = y; }
        else for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) { const q = (j * 2 + b) * n * 2 + i * 2 + a; lo[k] = Math.min(lo[k], this.lo[l - 1][q]); hi[k] = Math.max(hi[k], this.hi[l - 1][q]); }
      }
      this.lo.push(lo); this.hi.push(hi);
    }
    const g = this.geo = new THREE.InstancedBufferGeometry(), pos: number[] = [], ix: number[] = [];
    for (let j = 0; j <= quads; j++) for (let i = 0; i <= quads; i++) pos.push(i, 0, j);
    for (let j = 0; j < quads; j++) for (let i = 0; i < quads; i++) { const a = j * (quads + 1) + i, b = a + 1, c = a + quads + 1, d = c + 1; if ((i + j) & 1) ix.push(a, c, b, b, c, d); else ix.push(a, c, d, a, d, b); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix);
    this.inst = new THREE.InstancedBufferAttribute(new Float32Array(400 * 4), 4); this.inst.setUsage(THREE.DynamicDrawUsage); g.setAttribute('tileAt', this.inst);

    const m = new THREE.MeshLambertNodeMaterial(), pt = t.attribute('tileAt', 'vec4'), gp = t.positionGeometry.xz, step = pt.z.div(quads);
    const w0 = pt.xy.add(gp.mul(step)), h0 = heightNode(tex, w0), d = t.vec3(w0.x, h0, w0.y).sub(look.me).length();
    const morph = d.div(pt.z.mul(REACH)).sub(0.82).div(0.16).clamp(0, 1), odd = t.fract(gp.mul(0.5)).mul(2);
    const w = pt.xy.add(gp.sub(odd.mul(morph)).mul(step)).toVar();
    m.positionNode = t.vec3(w.x, heightNode(tex, w), w.y);

    const xz = t.positionWorld.xz, y = t.positionWorld.y, uv = landUv(xz), G = t.texture(tex.ground, uv), U = t.texture(tex.use, uv);
    const near = t.texture(tex.grain, xz.div(37)), mid = t.texture(tex.grain, xz.div(410)), big = t.texture(tex.grain, xz.div(5300));
    const nx = G.x.mul(2).sub(1), nz = G.y.mul(2).sub(1), ny = t.sqrt(t.float(1).sub(nx.mul(nx)).sub(nz.mul(nz)).max(0.01));
    const dist = t.positionWorld.sub(t.cameraPosition).length(), close = t.exp(dist.mul(-0.0035)), rough = t.vec2(near.x.sub(0.5), near.y.sub(0.5)).mul(close.mul(0.55)).add(t.vec2(mid.x.sub(0.5), mid.y.sub(0.5)).mul(0.5));
    const steep = t.smoothstep(0.62, 0.84, ny.oneMinus().mul(1.55).add(mid.x.mul(0.35)));
    m.normalNode = t.transformNormalToView(t.vec3(nx.add(rough.x.mul(steep.mul(0.7).add(0.3))), ny, nz.add(rough.y.mul(steep.mul(0.7).add(0.3)))).normalize());
    const C = (hex: number) => { const c = new THREE.Color(hex); return t.vec3(c.r, c.g, c.b); };
    const S = L.site, line = this.line = !S ? 3500 : S.lat < 26.5 ? 20000 : S.dry ? 5500 : 4300, high = t.smoothstep(line - 800, line - 100, y.add(mid.y.mul(500)));
    let c: any = t.mix(C(0x668f38), C(0x92a34c), mid.y.mul(0.7).add(near.x.mul(0.3)));                 // hill grass
    c = t.mix(c, C(0xa79a63), t.smoothstep(0.45, 0.7, big.y).mul(0.6));                                 // drier, sunburnt slopes
    let own: any = null, sea: any = null, deep: any = C(0x1d5f6b).mul(0.75);
    if (S) {   // the place's own ground colour, with the same grain and sunburnt patches as Bir
      own = t.texture(tex.tint!, uv).xyz.pow(2.2).toVar(); if (S.real) deep = own.mul(mid.y.mul(0.24).add(0.76)).toVar(); own = own.mul(mid.y.mul(0.42).add(near.x.mul(0.3)).add(big.y.mul(0.3)).add(0.55)).mul(t.vec3(1.08, 1.03, 0.9)); c = own;
      sea = t.smoothstep(0.42, 0.56, U.w).toVar();
    }
    c = c.mul(t.mix(t.vec3(1), t.mix(t.vec3(1.14, 1, 0.78), t.vec3(0.68, 1.02, 0.6), t.step(0, look.green)), look.green.abs().mul(S?.dry ? 0.25 : 1)));   // green after the rains, straw before them
    c = t.mix(c, C(0x9a8b62), high.mul(S ? 0.35 : 0.7));
    c = t.mix(c, t.mix(C(0x234a2a), C(0x3c6a35), mid.x.mul(0.8).add(near.y.mul(0.35))), G.z.mul(0.93));   // forest floor and far forest
    // small fields: each plot has its own crop, with a grass bank round it
    const fw = xz.add(mid.xy.sub(0.5).mul(46)), cell = fw.div(t.vec2(54, 38)), id = t.floor(cell), e = t.fract(cell), pick = t.fract(t.sin(t.dot(id, t.vec2(12.9898, 78.233))).mul(43758.5453));
    const bank = t.smoothstep(0, 0.07, e.x.min(e.y).min(e.x.oneMinus()).min(e.y.oneMinus()));
    let crop: any = t.mix(C(0x8fae3e), C(0xd9b84e), t.step(0.34, pick)); crop = t.mix(crop, C(0x5e9a3f), t.step(0.6, pick)); crop = t.mix(crop, C(0xb79a68), t.step(0.84, pick));
    const furrow = t.sin(t.select(pick.greaterThan(0.5), xz.x, xz.y).mul(3.1)).mul(0.07).mul(close).add(1);
    const plain = t.smoothstep(250, 3000, dist);   // far plots are smaller than a dot: blend them to one soft colour, or they sparkle
    const patches = t.mix(C(0x93a84a), C(0xc2ad5c), t.smoothstep(0.35, 0.65, mid.x.mul(0.5).add(big.x.mul(0.5))));
    c = t.mix(c, t.mix(t.mix(C(0x6d8a3b), crop.mul(near.x.mul(0.25).add(0.86)).mul(furrow), bank), patches, plain.mul(0.92)), G.w);
    // tea: clipped rows that follow the hill
    const row = t.sin(xz.y.add(t.sin(xz.x.mul(0.02)).mul(14)).mul(2.6)).mul(0.5).add(0.5), rows = t.mix(t.float(0.66), t.smoothstep(0.05, 0.55, row).mul(0.75).add(0.25), t.exp(dist.mul(-0.0042)));
    c = t.mix(c, t.mix(C(0x41602c), C(0x78a93f), rows).mul(near.y.mul(0.3).add(0.85)), U.x);
    const water = t.smoothstep(0.72, 0.86, U.y), yard = U.y.mul(2).clamp(0, 1).mul(t.smoothstep(0.5, 0.42, U.y).add(t.smoothstep(0.5, 0.75, U.y)));
    c = t.mix(c, t.mix(C(0xb3a078), C(0x8c9a55), t.smoothstep(0.35, 0.6, mid.x)), yard.mul(0.75));        // trodden yards and river stones
    // the road down from the hill: town street, on to the landing field and the colony
    let road: any = roadNode(xz);
    road = road.add(mid.x.sub(0.5).mul(S?.town?.city ? 0.5 : 3)); const paved = !!S?.town?.city; c = t.mix(c, C(paved ? 0xa9a59c : 0xb9a077), t.smoothstep(paved ? 7.2 : 6.5, paved ? 6.4 : 4, road).mul(paved ? 0.9 : 0.8)); c = t.mix(c, C(paved ? 0x55575b : 0x6a6a6c), t.smoothstep(paved ? 4.6 : 3.4, paved ? 4.1 : 2.7, road).mul(0.92));   // in a city: tar from kerb to kerb and a pavement
    let rock: any = t.mix(C(0x6f665c), C(0xa3978a), near.x.mul(0.5).add(mid.y.mul(0.5))); if (S) rock = t.mix(rock, own.mul(0.8), 0.45);
    c = t.mix(c, rock, steep.mul(t.float(0.35).add(high.mul(0.6))));
    c = c.mul(look.wet.mul(-0.22).add(1)); const snow = t.smoothstep(look.snow, look.snow.add(450), y.add(mid.x.sub(0.5).mul(900)).add(nz.mul(-260))).mul(t.smoothstep(0.42, 0.62, ny.add(mid.y.mul(0.12))));
    c = t.mix(c, C(0xf4f8ff), snow); c = t.mix(c, C(0x4f8fa8), water); c = c.mul(U.z.mul(0.9).add(0.5)).mul(near.z.mul(0.16).add(0.92));
    if (S) {   // water: dark below, sky on top, wet sand at the edge
      const shore = t.smoothstep(0.12, 0.42, U.w).mul(sea.oneMinus()), eye = t.positionWorld.sub(t.cameraPosition).normalize(), tm = look.time.mul(0.9), rip = t.vec2(t.sin(xz.x.mul(0.21).add(xz.y.mul(0.13)).add(tm)), t.cos(xz.y.mul(0.19).sub(xz.x.mul(0.11)).add(tm.mul(1.2)))).mul(0.012).add(t.vec2(t.sin(xz.x.mul(0.043).sub(xz.y.mul(0.071)).add(tm.mul(0.6))), t.sin(xz.y.mul(0.052).add(xz.x.mul(0.027)).sub(tm.mul(0.5)))).mul(0.012)).add(near.xy.sub(0.5).mul(0.15)).add(mid.xy.sub(0.5).mul(0.1)).mul(t.exp(dist.mul(-0.0016)));
      const wn = t.vec3(rip.x, 1, rip.y).normalize(), back = t.reflect(eye, wn), up = t.vec3(back.x, back.y.abs().max(0.02), back.z).normalize(), fr = t.float(0.06).add(t.float(0.94).mul(t.float(1).sub(eye.y.negate().max(0)).pow(5))), glint = t.dot(up, look.sun).max(0).pow(180).mul(1.6);
      c = c.mul(shore.mul(-0.3).add(1)); const crack = t.smoothstep(0.035, 0, mid.x.sub(0.5).abs()).add(t.smoothstep(0.02, 0, near.y.sub(0.5).abs()).mul(0.4)), ice = t.mix(C(0x9cc4d4), C(0xe6f1f5), t.smoothstep(0.3, 0.7, big.x.mul(0.5).add(mid.y.mul(0.5)))).mul(crack.mul(0.35).add(0.92));
      c = t.mix(c, t.mix(deep, ice, look.ice), sea); m.emissiveNode = skyColor(up).mul(fr).add(t.vec3(1, 0.86, 0.6).mul(glint)).mul(sea).mul(look.ice.mul(-0.8).add(1));
    }
    m.colorNode = c;
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.receiveShadow = true;
  }
  update(cam: THREE.Camera) {
    this.pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this.fr.setFromProjectionMatrix(this.pm, (cam as any).coordinateSystem, (cam as any).reversedDepth); this.cam.setFromMatrixPosition(cam.matrixWorld);
    this.patches = 0; const top = LEVELS - 1, n = N * CELL / (LEAF << top); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) this.visit(top, i, j);
    this.inst.clearUpdateRanges(); this.inst.addUpdateRange(0, this.patches * 4); this.inst.needsUpdate = true; this.geo.instanceCount = this.patches;
  }
  private visit(l: number, i: number, j: number) {
    const s = LEAF << l, n = N * CELL / s, k = j * n + i, x = X0 + i * s, z = Z0 + j * s, c = this.cam;
    this.box.min.set(x, this.lo[l][k] - 1, z); this.box.max.set(x + s, this.hi[l][k] + 1, z + s);
    if (!this.fr.intersectsBox(this.box)) return;
    if (l && this.box.distanceToPoint(c) < s * 0.5 * REACH) { for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) this.visit(l - 1, i * 2 + a, j * 2 + b); return; }
    if (this.patches >= 400) return; const a = this.inst.array as Float32Array, o = this.patches++ * 4; a[o] = x; a[o + 1] = z; a[o + 2] = s; a[o + 3] = l;
  }
}
