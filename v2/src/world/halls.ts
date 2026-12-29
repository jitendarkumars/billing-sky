// The rooms inside forts, palaces and other famous places: walls and people, moving parts, mirrors that glint, and the camera.
import * as THREE from 'three/webgpu';
import type { Hall, Tour } from '../game/inside.ts';
import { DEEDS } from '../game/inside.ts';
import type { RiteBook } from '../game/rites.ts';
import { look, t } from './look.ts';
import { Layer, polish } from './sacred.ts';

type Three = [number, number, number];
/** bits of mirror, or a small gold glint: soft four-pointed stars that twinkle */
function stars(list: number[][], size: number, hex: number) {
  const g = new THREE.InstancedBufferGeometry(), power = t.uniform(0.3); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('ia', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((q, i) => [q[0], q[1], q[2], (i * 0.618) % 1])), 4)); g.instanceCount = list.length;
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), ia = t.attribute('ia', 'vec4'), q = t.positionGeometry.xy, tw = t.sin(look.time.mul(t.mix(t.float(1.1), t.float(3.2), ia.w)).add(ia.w.mul(40))).mul(0.5).add(0.5).pow(3), r = t.float(size).mul(tw.mul(0.8).add(0.3)), away = look.me.sub(ia.xyz).normalize().mul(0.06);
  m.positionNode = ia.xyz.add(away).add(look.right.mul(q.x.mul(r))).add(look.up.mul(q.y.mul(r))); const v = t.varying(q), a = v.abs(), c = new THREE.Color(hex), ray = t.float(0.05).div(a.x.mul(a.y).mul(14).add(0.05)).mul(t.smoothstep(1, 0.1, v.length())); m.colorNode = t.vec3(c.r, c.g, c.b); m.opacityNode = ray.mul(tw.mul(0.85).add(0.15)).mul(power).min(1);
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 6; return { o, power, drop() { g.dispose(); m.dispose(); } };
}
const LIGHT: Record<Hall['light'], [number, number, number, number, number]> = { warm: [0xfff2de, 0xa88f70, 1.35, 0xffecd0, 1.6], day: [0xe8f2ff, 0x9a8464, 1.5, 0xfff3dc, 2.3], dim: [0xf0dcc0, 0x55432f, 1.05, 0xffd9a6, 1.35], mirror: [0xfff4e4, 0x9a8a78, 1.35, 0xfff0dc, 1.4] };

export class Halls {
  readonly scene = new THREE.Scene(); readonly eye: Three = [0, 2, -4]; readonly aim: Three = [0, 1.4, 3]; yaw = 0; tilt = 0; near = 0.1; fov = 60;
  private mat = polish(); private layers: Layer[] = []; private moves = new Map<string, { rest: Layer; frames: Layer[]; every: number }>(); private tiles: ReturnType<typeof stars> | null = null; private glint: ReturnType<typeof stars> | null = null; private pins = new Map<string, THREE.Mesh>(); private guidePin!: THREE.Mesh; private ring: THREE.Mesh; private sky: THREE.HemisphereLight; private sun: THREE.DirectionalLight; private flame: THREE.PointLight; private hall: Hall; private wall: THREE.Color; private gem = new THREE.OctahedronGeometry(0.13); private gold = new THREE.MeshPhongNodeMaterial({ color: 0xf6a821, emissive: 0x8a4e00, shininess: 60 }); private base = [1, 1, 1];
  private constructor(hall: Hall) {
    this.hall = hall; const [a, b, k, c, d] = LIGHT[hall.light], s = this.scene; this.wall = hall.sky ? new THREE.Color(0x9cc8ee) : new THREE.Color(hall.wall).multiplyScalar(hall.light === 'dim' ? 0.05 : 0.2); s.background = this.wall.clone(); this.sky = new THREE.HemisphereLight(a, b, k); this.sun = new THREE.DirectionalLight(c, d); this.sun.position.set(4, hall.H + 8, -6); this.sun.target.position.set(0, 0, 8); this.flame = new THREE.PointLight(0xffb060, 0, 16, 1.5); s.add(this.sky, this.sun, this.sun.target, this.flame); this.base = [k, d, 1];
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.56, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicNodeMaterial({ color: 0xf6a821, transparent: true, opacity: 0.9, depthWrite: false })); this.ring.renderOrder = 5; s.add(this.ring);
  }
  static async open(base: string, hall: Hall, book: RiteBook, T: Tour) {
    const H = new Halls(hall), put = async (P: Hall | Hall['moves'][string]['rest']) => { const l = await Layer.make(base, P, H.mat, book); H.layers.push(l); H.scene.add(l.group); return l; }; await put(hall);
    for (const [id, m] of Object.entries(hall.moves)) { const rest = await put(m.rest), frames: Layer[] = []; for (const f of m.frames) { const l = await put(f); l.group.visible = false; frames.push(l); } H.moves.set(id, { rest, frames, every: m.every }); }
    if (hall.tiles.length) { H.tiles = stars(hall.tiles, 0.13, 0xfff1d0); H.scene.add(H.tiles.o); } if (T.glint && !T.found) { H.glint = stars([[hall.find[0], hall.find[1] + 0.12, hall.find[2]]], 0.34, 0xffd76a); (H.glint.power as any).value = 1; H.scene.add(H.glint.o); }
    for (const s of hall.words.see) { const p = T.spot(s.id), m = new THREE.Mesh(H.gem, H.gold); m.position.set(p[0], T.nav.floor(p[1]) + 1.95, p[1]); H.pins.set(s.id, m); H.scene.add(m); } H.guidePin = new THREE.Mesh(H.gem, H.gold); H.guidePin.position.set(hall.spot.guide[0], T.nav.floor(hall.spot.guide[1]) + 2.15, hall.spot.guide[1]); H.scene.add(H.guidePin); return H;
  }
  /** the picture of one sight, measured from the floor below each end */
  private shot(T: Tour, tall: boolean) { const v = this.hall.view[T.at!.id], a = T.nav.floor(v[2]), b = T.nav.floor(v[5]); const e = this.eye, l = this.aim; e[0] = v[0]; e[1] = a + v[1]; e[2] = v[2]; l[0] = v[3]; l[1] = b + v[4]; l[2] = v[5];
    const c = Math.cos(this.yaw * 0.5), s = Math.sin(this.yaw * 0.5), dx = l[0] - e[0], dz = l[2] - e[2]; l[0] = e[0] + dx * c + dz * s; l[2] = e[2] + dz * c - dx * s; l[1] += this.tilt * Math.hypot(dx, dz) * 0.6; this.fov = tall ? 78 : 60; }
  /** where to stand to face the guide: from your side, or round to the side with room for a good step back */
  private seat: { x: number; z: number; k: number } | null = null;
  private talk(T: Tour, tall: boolean) {
    const m = T.me, g = this.hall.spot.guide, want = tall ? 3 : 2.7, a0 = Math.atan2(m.x - g[0], m.z - g[1]);
    if (!this.seat) { for (const da of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.7, -1.7]) { const x = Math.sin(a0 + da), z = Math.cos(a0 + da); let k = 0.7; while (k < want && T.nav.free(g[0] + x * (k + 0.1), g[1] + z * (k + 0.1))) k += 0.1; if (!this.seat || k > this.seat.k + 0.3) this.seat = { x, z, k }; if (k >= want) break; } }
    const q = this.seat!, e = this.eye, l = this.aim, y = T.nav.floor(g[1]); e[0] = g[0] + q.x * q.k; e[2] = g[1] + q.z * q.k; e[1] = Math.max(y, T.nav.floor(e[2])) + 1.6; l[0] = g[0]; l[1] = y + (tall ? 0.95 : 0.85); l[2] = g[1]; this.fov = q.k < 2.2 ? 78 : tall ? 66 : 58;
  }
  private follow(T: Tour, tall: boolean) {
    const m = T.me, d = tall ? 3.7 : 3.2, sx = -Math.sin(this.yaw), sz = -Math.cos(this.yaw), low = Math.max(-0.35, Math.min(0.75, 0.2 + this.tilt)); let k = 0.3; for (; k < d; k += 0.12) if (!T.nav.free(m.x + sx * k, m.z + sz * k)) break; k = Math.max(0.55, k - 0.1); const near = 1 - k / d;
    const g = T.nav.floor(m.z + sz * k), y = Math.max(m.y, g) + 1.55 + Math.sin(low) * k + near * 0.55, e = this.eye, l = this.aim; e[0] = m.x + sx * k; e[1] = Math.min(y, this.hall.H - 0.3 + Math.min(0, m.y)); e[2] = m.z + sz * k; l[0] = m.x - sx * 1.6; l[1] = m.y + 1.42 - this.tilt * 0.9; l[2] = m.z - sz * 1.6; this.fov = tall ? 72 : 62;
  }
  update(T: Tour, time: number, dt: number, tall: boolean) {
    const act = T.ph === 'deed' ? T.at!.act! : null, night = act === 'candle' ? Math.min(1, T.t * 1.4, Math.max(0, (DEEDS.candle.secs - T.t) * 1.2)) : 0, dark = 1 - 0.9 * night; this.sky.intensity = this.base[0] * dark; this.sun.intensity = this.base[1] * dark; (this.scene.background as THREE.Color).copy(this.wall).multiplyScalar(dark);
    const c = T.spot(T.at?.id ?? this.hall.words.see[0].id); this.flame.position.set(c[0], T.nav.floor(c[1]) + 1.3, c[1]); this.flame.intensity = night * 9 * (1 + Math.sin(time * 12) * 0.06); if (this.tiles) (this.tiles.power as any).value = 0.6 + night * 1.1;
    for (const l of this.layers) l.update(0.5 - 0.5 * Math.cos(time * 0.8), 0, 0); for (const [id, m] of this.moves) { const on = act && T.at!.id === id, k = on ? Math.min(m.frames.length - 1, Math.floor(T.t / m.every)) : -1; m.rest.group.visible = !on; m.frames.forEach((f, i) => { f.group.visible = i === k; }); }
    const walk = T.ph === 'walk', n = T.next; for (const [id, m] of this.pins) { m.visible = walk && !T.seen.has(id); m.rotation.y = time * 1.6; m.scale.setScalar(n?.id === id ? 1.25 + Math.sin(time * 4) * 0.12 : 0.8); } this.guidePin.visible = walk && T.all; this.guidePin.rotation.y = time * 1.6; this.guidePin.scale.setScalar(1.25);
    const a = T.aim; this.ring.visible = walk; this.ring.position.set(a[0], T.nav.floor(a[1]) + 0.03, a[1]); this.ring.scale.setScalar(1 + Math.sin(time * 4) * 0.08); if (this.glint) this.glint.o.visible = !T.found; if ((T.ph === 'look' || act) && T.at) this.shot(T, tall); else if (T.ph === 'ask' || T.ph === 'over') this.talk(T, tall); else { this.seat = null; this.follow(T, tall); }
  }
  drop() { for (const l of this.layers) l.drop(); this.tiles?.drop(); this.glint?.drop(); this.gem.dispose(); this.gold.dispose(); this.ring.geometry.dispose(); (this.ring.material as THREE.Material).dispose(); this.mat.dispose(); this.scene.clear(); }
}
