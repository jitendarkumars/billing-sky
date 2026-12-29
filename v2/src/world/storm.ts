// The thundercloud you can see from far away: one solid heap of cloud with a flat dark base and a spread-out top, a curtain
// of rain under it, and a flash of lightning. Three draws in all, and solid cloud instead of stacked glass, so phones stay cool.
import * as THREE from 'three/webgpu';
import { look, skyColor, t } from './look.ts';
import { Land, makeRng } from '../core/land.ts';
import type { Bolt, Storm } from '../game/storm.ts';

const SEG = 20, BR = 9, dimmed = () => look.dusk.mul(-0.78).add(1);
/** soft lumps heaped into a tower: one unit is the width of the rain, the flat base is at zero */
function heap(): THREE.BufferGeometry {
  const rnd = makeRng(58), pos: number[] = [], nor: number[] = [], ball = new THREE.IcosahedronGeometry(1, 3), P = ball.getAttribute('position'), v = new THREE.Vector3(), lumps: [number, number, number, number, number][] = [[0, 0.75, 0, 1.15, 0.85], [0, 1.7, 0, 0.95, 0.95], [0.1, 2.6, 0, 0.85, 0.9], [0, 3.35, 0, 1.5, 0.42]];
  for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283 + rnd() * 0.4; lumps.push([Math.cos(a) * 0.85, 0.35 + rnd() * 0.35, Math.sin(a) * 0.85, 0.42 + rnd() * 0.24, 0.8]); }
  for (let i = 0; i < 15; i++) { const a = i * 2.4, h = i / 15; lumps.push([Math.cos(a) * (0.78 - h * 0.2), 0.95 + h * 2, Math.sin(a) * (0.78 - h * 0.2), 0.38 + rnd() * 0.22, 0.95]); }
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + rnd() * 0.3; lumps.push([Math.cos(a) * 1.35 + 0.3, 3.4 + rnd() * 0.12, Math.sin(a) * 1.35, 0.6 + rnd() * 0.3, 0.34]); }
  for (const [x, y, z, s, f] of lumps) for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i); const b = 1 + 0.07 * Math.sin(v.x * 7 + s * 9) * Math.sin(v.y * 6 + x * 5) + 0.05 * Math.sin(v.z * 11 + y * 3); pos.push(x + v.x * s * b, Math.max(0, y + v.y * s * f * b), z + v.z * s * b); v.y /= f; v.normalize(); nor.push(v.x, v.y, v.z);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g;
}

export class StormView {
  readonly group = new THREE.Group(); private cloud: THREE.Mesh; private rain: THREE.Mesh; private bolt: THREE.Mesh; private at: THREE.BufferAttribute; private glow = t.uniform(0); private wet = t.uniform(0); private thin = t.uniform(0); private hot = t.uniform(0); private last: Bolt | null = null; private lit = 0; private flick = new THREE.Vector3(); private L: Land;
  constructor(L: Land) {
    this.L = L; const far = t.positionWorld.sub(t.cameraPosition), dist = far.length(), way = far.normalize(), air = skyColor(t.vec3(way.x, way.y.max(0.004), way.z).normalize());
    const cm = new THREE.MeshBasicNodeMaterial({ fog: false } as any), n = t.varying(t.normalLocal).normalize(), up = t.varying(t.positionLocal.y), sun = n.dot(look.sun).mul(0.5).add(0.5), rim = n.dot(way).abs(), base = t.smoothstep(0.9, 0, up);
    const body = t.mix(t.vec3(0.27, 0.33, 0.43), t.vec3(1.04, 1, 0.95), sun.mul(0.75).add(n.y.mul(0.25)).clamp(0, 1).mul(t.smoothstep(0, 2.2, up).mul(0.75).add(0.25))).mul(t.mix(t.vec3(1), t.vec3(1.06, 0.82, 0.7), look.low));
    const shade = t.mix(body, t.vec3(0.07, 0.09, 0.13), base.mul(0.94)).mul(dimmed()).add(t.vec3(0.62, 0.66, 0.85).mul(this.glow).mul(t.smoothstep(2.6, 0.2, up)));
    cm.colorNode = t.mix(shade, air, t.smoothstep(0.42, 0.02, rim).mul(0.55).mul(t.smoothstep(0.3, 1.1, up)).max(t.float(1).sub(t.exp(dist.mul(-0.000055)))).max(this.thin));
    this.cloud = new THREE.Mesh(heap(), cm); this.cloud.renderOrder = -5;
    const rm = new THREE.MeshBasicNodeMaterial({ fog: false, transparent: true, depthWrite: false, side: THREE.DoubleSide } as any), q = t.uv(), stripe = t.sin(q.x.mul(170)).mul(t.sin(q.x.mul(61).add(1.3))).mul(0.5).add(0.5), fall = t.sin(q.y.mul(9).add(look.time.mul(2.6)).add(q.x.mul(40))).mul(0.12).add(0.88);
    rm.colorNode = t.mix(t.vec3(0.17, 0.21, 0.275).mul(dimmed()).add(t.vec3(0.4, 0.43, 0.55).mul(this.glow)), air, t.float(1).sub(t.exp(dist.mul(-0.00007)))); rm.opacityNode = stripe.mul(0.4).add(0.45).mul(fall).mul(t.smoothstep(0, 0.18, q.y)).mul(this.wet).mul(t.smoothstep(0.08, 0.55, t.varying(t.normalLocal).dot(way).abs()));
    this.rain = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.74, 1, 40, 1, true), rm); this.rain.renderOrder = 4;
    const g = new THREE.BufferGeometry(), count = (SEG + BR * 2) * 4, idx: number[] = []; for (let i = 0; i < SEG + BR * 2; i++) { const o = i * 4; idx.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); } this.at = new THREE.BufferAttribute(new Float32Array(count * 3), 3); this.at.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', this.at); g.setIndex(idx);
    const bm = new THREE.MeshBasicNodeMaterial({ fog: false, transparent: true, depthWrite: false, side: THREE.DoubleSide } as any); bm.colorNode = t.vec3(2.4, 2.5, 3.1); bm.opacityNode = this.hot; this.bolt = new THREE.Mesh(g, bm); this.bolt.renderOrder = 6;
    for (const m of [this.cloud, this.rain, this.bolt]) { m.frustumCulled = false; this.group.add(m); } this.group.visible = false;
  }
  /** a crooked path from the cloud to the ground with two short branches, facing the camera */
  private draw(b: Bolt, S: Storm, cam: THREE.Camera) {
    const rnd = makeRng(b.seed), low = this.L.height(b.x, b.z), high = S.base + 90, a = this.at.array as Float32Array, side = this.flick.set(cam.position.z - b.z, 0, b.x - cam.position.x).normalize(); let o = 0; const path: number[][] = [];
    const leg = (x: number, y: number, z: number, n: number, dy: number, lean: number, w: number, keep: boolean) => { for (let i = 0; i < n; i++) { const s = (rnd() - 0.5) * 150 + lean, nx = x + side.x * s, nz = z + side.z * s, ny = y - dy, w0 = w * (keep ? 1 : 1 - i / n), w1 = w * (keep ? 1 : 1 - (i + 1) / n); for (const [px, py, pz, h] of [[x, y, z, -w0], [x, y, z, w0], [nx, ny, nz, -w1], [nx, ny, nz, w1]]) { a[o++] = px + side.x * h; a[o++] = py; a[o++] = pz + side.z * h; } if (keep) path.push([nx, ny, nz]); x = nx; y = ny; z = nz; } };
    const dy = (high - low) / SEG, far = Math.max(4, Math.min(11, Math.hypot(b.x - cam.position.x, b.z - cam.position.z) * 0.0022)); leg(b.x, high, b.z, SEG, dy, 0, far, true); for (const [i, l] of [[5, 70], [10, -80]]) { const q = path[i]; leg(q[0], q[1], q[2], BR, dy * 0.7, l, far * 0.5, false); } this.at.needsUpdate = true;
  }
  update(S: Storm, cam: THREE.Camera, dt: number, title: boolean) {
    this.group.visible = S.on && (S.power > 0.02 || title); if (!this.group.visible) return; const p = S.power, r = S.r, low = this.L.height(S.x, S.z) - 60, d = Math.hypot(cam.position.x - S.x, cam.position.z - S.z);
    this.cloud.position.set(S.x, S.base, S.z); this.cloud.scale.set(r * (0.75 + 0.25 * p), r * (0.35 + 0.75 * p), r * (0.75 + 0.25 * p)); this.cloud.rotation.y = 0.6; this.thin.value = Math.max(Math.max(0, 0.7 - p * 1.6), S.inside);
    this.cloud.visible = S.inside < 0.9; this.rain.position.set(S.x, (S.base + 80 + low) / 2, S.z); this.rain.scale.set(r, S.base + 80 - low, r); this.wet.value = Math.max(0, p * 1.25 - 0.45) * Math.min(1, Math.max(0, (d - r * 0.95) / (r * 0.35))); this.rain.visible = this.wet.value > 0.01;
    if (S.bolt !== this.last) { this.last = S.bolt; if (S.bolt) { this.draw(S.bolt, S, cam); this.lit = 1; } } this.lit = Math.max(0, this.lit - dt * 2.4); this.hot.value = Math.min(1, this.lit * 1.6); this.bolt.visible = this.lit > 0; this.glow.value = this.lit * 0.55;
  }
}
