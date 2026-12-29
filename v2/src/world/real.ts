// Waterfalls: one moving sheet that follows the real edge of the rock, white water at its foot, and a little spray.
import * as THREE from 'three/webgpu';
import type { Land } from '../core/land.ts';
import { look, t, type LandTex } from './look.ts';

/** p: the lip of the fall as [east, south] points; wet: how much of its width has water */
export type Fall = { p: [number, number][]; top: number; foot: number; wet: number };
export class Falls {
  readonly group = new THREE.Group(); private at: { x: number; z: number; r: number }[] = [];
  constructor(L: Land, tex: LandTex, puffs: number) {
    for (const F of L.site?.falls ?? []) {
      const along = [0]; for (let i = 1; i < F.p.length; i++) along.push(along[i - 1] + Math.hypot(F.p[i][0] - F.p[i - 1][0], F.p[i][1] - F.p[i - 1][1]));
      const long = along[along.length - 1], tall = F.top - F.foot, pos: number[] = [], uv: number[] = [], ix: number[] = [], rows = [[-42, 0.45, 0], [-30, 0.45, 0.012], [-6, 0.45, 0.014], [1.6, 0.2, 0.02], [2.8, -0.9, 0.06], [3.8, -tall * 0.35, 0.36], [4.6, -tall * 0.7, 0.7], [5.4, -tall + 0.3, 1], [20, -tall + 0.35, 1.5]], cols = Math.max(8, Math.ceil(long / 7));
      const point = (s: number): [number, number, number, number] => { let i = 1; while (i < along.length - 1 && along[i] < s) i++; const k = (s - along[i - 1]) / (along[i] - along[i - 1]), [ax, az] = F.p[i - 1], [bx, bz] = F.p[i], d = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / d, nz = (bx - ax) / d, e = nx > 0 ? -1 : 1; return [ax + (bx - ax) * k, az + (bz - az) * k, nx * e, nz * e]; };
      for (let c = 0; c <= cols; c++) { const [x, z, nx, nz] = point(long * c / cols); for (const [out, y, v] of rows) { pos.push(x + nx * out, F.top + y, z + nz * out); uv.push(long * c / cols, v); } }
      for (let c = 0; c < cols; c++) for (let r = 0; r < rows.length - 1; r++) { const a = c * rows.length + r, b = a + rows.length; ix.push(a, a + 1, b, b, a + 1, b + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
      const m = new THREE.MeshLambertNodeMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false }), q = t.uv(), run = look.time.mul(0.42);
      const fine = t.texture(tex.grain, t.vec2(q.x.div(19), q.y.mul(0.32).sub(run))).x, wide = t.texture(tex.grain, t.vec2(q.x.div(74), q.y.mul(0.11).sub(run.mul(0.6)))).y, gaps = t.texture(tex.grain, t.vec2(q.x.div(260), 0.37)).x;
      const ends = t.smoothstep(0, 9, q.x).mul(t.smoothstep(long, long - 9, q.x)), open = t.smoothstep(1 - F.wet - 0.12, 1 - F.wet + 0.1, gaps.mul(0.8).add(wide.mul(0.2)).add(0.12)), fall = t.smoothstep(0, 0.012, q.y), base = t.smoothstep(0.75, 1, q.y), away = t.smoothstep(1.5, 1.05, q.y);
      m.colorNode = t.mix(t.vec3(0.55, 0.68, 0.7), t.vec3(0.96, 0.98, 1), fine.mul(0.75).add(base.mul(0.5)).clamp(0, 1)); m.emissiveNode = t.vec3(0.16, 0.18, 0.2).mul(look.dusk.oneMinus());
      m.opacityNode = ends.mul(open).mul(fall).mul(away).mul(t.mix(fine.mul(0.75).add(wide.mul(0.7)).add(0.1), t.smoothstep(0.3, 0.75, fine.add(wide.mul(0.4))), t.smoothstep(1, 1.12, q.y))).clamp(0, 0.95);
      const mesh = new THREE.Mesh(g, m); mesh.renderOrder = 2; this.group.add(mesh);
      // spray: soft discs that rise and fade, always facing you
      const n = Math.max(4, Math.min(puffs, 14)), sp = new THREE.InstancedBufferGeometry(), disc = new THREE.PlaneGeometry(1, 1), ia = new Float32Array(n * 4); sp.index = disc.index; sp.setAttribute('position', disc.attributes.position); sp.setAttribute('uv', disc.attributes.uv);
      for (let i = 0; i < n; i++) { const [x, z, nx, nz] = point(long * (i + 0.5) / n); ia.set([x + nx * 11, F.foot + tall * 0.2, z + nz * 11, i * 0.618 % 1], i * 4); }
      sp.setAttribute('ia', new THREE.InstancedBufferAttribute(ia, 4)); sp.instanceCount = n;
      const s = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }), a = t.attribute('ia', 'vec4'), life = t.fract(look.time.mul(0.11).add(a.w)), size = life.mul(0.9).add(0.7).mul(Math.max(14, tall * 0.9)), pg = t.positionGeometry;
      s.positionNode = a.xyz.add(look.right.mul(pg.x.mul(size))).add(look.up.mul(pg.y.mul(size))).add(t.vec3(0, life.mul(tall * 0.7), 0)); const r = t.uv().sub(0.5).length();
      s.colorNode = t.mix(t.vec3(0.9, 0.94, 0.97), t.vec3(0.12, 0.14, 0.22), look.dusk); s.opacityNode = t.smoothstep(0.5, 0.05, r).mul(t.sin(life.mul(Math.PI))).mul(0.2);
      const mist = new THREE.Mesh(sp, s); mist.frustumCulled = false; mist.renderOrder = 3; this.group.add(mist);
      const [mx, mz] = point(long / 2); this.at.push({ x: mx, z: mz, r: 3200 });
    }
  }
  /** far away the falls are smaller than a few dots, so they are not drawn */
  update(x: number, z: number) { this.at.forEach((a, i) => { const d = Math.hypot(a.x - x, a.z - z); this.group.children[i * 2].visible = d < a.r; this.group.children[i * 2 + 1].visible = d < a.r * 0.4; }); }
}
