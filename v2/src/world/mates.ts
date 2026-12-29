// Friends in the world: the nearest ones drawn like you, the others as a simple wing or a small figure.
import * as THREE from 'three/webgpu';
import type { Land } from '../core/land.ts';
import { rideOf } from '../game/friends.ts';
import type { RideId } from '../game/drive.ts'; import { STAND } from './play.ts';
import type { Friends, Mate } from '../game/friends.ts';
import { WINGS } from '../game/quest.ts';
import { paint, Shape } from './look.ts';
import { lineShape, PilotView, wingShape, type Body } from './pilot.ts';
import { SEAT, type PlayView } from './play.ts'; import { TOURS, type TourId } from '../game/offers.ts';
/** a friend on a special ride: its shape and the seat, or no seat when they are inside */
export type Special = { g: THREE.BufferGeometry | null; seat: readonly number[] | null; high: boolean };

export const COLOURS = [0x2f6fbf, 0x3b8f4c, 0x8a3fa0, 0x159098, 0xd8a21a, 0xc7315a];   // jackets, and the same colour beside the name
type Close = { view: PilotView; body: Body; who: string; wing: number }; type Simple = { g: THREE.Group; wing: THREE.Mesh; lines: THREE.LineSegments; man: THREE.Mesh; colour: number; kind: number };
export type Seen = { m: Mate; x: number; y: number; z: number; d: number; colour: number };
export class MatesView {
  readonly group = new THREE.Group(); seen: Seen[] = []; private L: Land; private play: PlayView; private close: Close[] = []; private far: Simple[] = []; private cars: THREE.Mesh[] = []; private most: number; private mat = paint(); private two = paint(); private wings = new Map<number, THREE.BufferGeometry>(); private men = new Map<string, THREE.BufferGeometry>(); private slots = new Map<string, number>();
  special: (k: TourId) => Special | null = () => null;   // set by the game; the shapes come when a friend first needs them
  private strings = lineShape(false); private string = new THREE.LineBasicNodeMaterial({ color: 0x3a3f46, transparent: true, opacity: 0.45 });
  constructor(L: Land, play: PlayView, most: number) { this.L = L; this.play = play; this.most = most; this.two.side = THREE.DoubleSide; }
  /** each friend keeps one colour while they are in the room */
  colour(id: string) { let n = this.slots.get(id); if (n === undefined) { const used = new Set(this.slots.values()); n = 0; while (used.has(n)) n++; this.slots.set(id, n); } return COLOURS[n % COLOURS.length]; }
  private wing(n: number) { let g = this.wings.get(n); if (!g) this.wings.set(n, g = wingShape(WINGS[n].colors, false)); return g; }
  private man(hex: number, up: boolean) {
    const k = hex + '|' + up; let g = this.men.get(k); if (g) return g; const at = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z), s = new Shape().ball(0.17, 0, up ? 1.66 : 1.55, 0.02, 0xb77b56).ball(0.19, 0, up ? 1.72 : 1.61, -0.02, 0xf6f1e6, 0.8);
    if (up) { s.add(new THREE.CapsuleGeometry(0.21, 0.36, 3, 8), hex, at(0, 1.2, 0)); for (const x of [-0.1, 0.1]) s.add(new THREE.CapsuleGeometry(0.085, 0.68, 3, 6), 0x27364d, at(x, 0.45, 0)).add(new THREE.CapsuleGeometry(0.06, 0.45, 3, 6), hex, at(x * 2.8, 1.12, 0.02)); } else s.add(new THREE.CapsuleGeometry(0.3, 1, 4, 8).rotateX(1.35), 0x222c3a, at(0, 0.8, 0.3)).ball(0.27, 0, 1.1, 0, hex, 1.3);
    g = s.build(); this.men.set(k, g); return g;
  }
  /** shapes for the first friends, made before they are needed so the picture does not stop when one arrives */
  prepare(n: number) { while (this.close.length < Math.min(this.most, n)) { const i = this.close.length, view = new PilotView(WINGS[0].colors, COLOURS[i % COLOURS.length]); view.group.visible = false; this.group.add(view.group); this.close.push({ view, who: '', wing: 0, body: { x: 0, y: 0, z: 0, heading: 0, speed: 0, mode: 'walk', bank: 0, brake: 0, bar: 0, wing: 1, stride: 0 } }); } while (this.far.length < n) this.simple(); }
  /** the shaders too, below the ground where nobody sees it */
  warm(R: THREE.WebGPURenderer, cam: THREE.Camera, scene: THREE.Scene) { this.prepare(Math.min(3, this.most)); const all = [...this.close.map(c => c.view.group), ...this.far.map(s => s.g)], was = this.group.visible; this.group.visible = true; for (const g of all) { g.visible = true; g.position.y = -900; } R.compileAsync(this.group, cam, scene).catch(e => console.info(e)); this.group.visible = was; for (const g of all) g.visible = false; }
  private simple() { const g = new THREE.Group(), wing = new THREE.Mesh(this.wing(0), this.two), lines = new THREE.LineSegments(this.strings, this.string), man = new THREE.Mesh(this.man(COLOURS[0], true), this.mat); man.castShadow = true; g.rotation.order = 'YXZ'; g.add(wing, lines, man); g.visible = false; this.group.add(g); this.far.push({ g, wing, lines, man, colour: -1, kind: -1 }); }
  update(F: Friends, place: string, eye: THREE.Vector3, time: number, dt: number, playing: boolean) {
    const l = this.seen; l.length = 0; const t = F.shown; for (const id of this.slots.keys()) if (!F.mates.has(id)) this.slots.delete(id);
    for (const m of F.mates.values()) { const c = this.colour(m.id); if (m.place !== place || m.doing === 'away' || m.doing === 'rite' || playing && m.doing === 'game') continue; const n = m.at(t, dt); if (m.doing !== 'fly' && m.doing !== 'game' && m.doing !== 'ride') { const g = this.L.height(n.x, n.z); if (n.y < g + 0.3) n.y = g; } l.push({ m, x: n.x, y: n.y, z: n.z, d: Math.hypot(n.x - eye.x, n.y - eye.y, n.z - eye.z), colour: c }); }
    l.sort((a, b) => a.d - b.d); this.prepare(l.length); for (const c of this.close) c.view.group.visible = false; for (const s of this.far) s.g.visible = false; for (const c of this.cars) c.visible = false;
    const near = l.filter(s => s.d < 170).slice(0, this.most); for (const c of this.close) if (!near.some(s => s.m.id === c.who)) c.who = ''; let f = 0, car = 0;
    for (const s of l) {
      const m = s.m, n = m.now, fly = m.doing === 'fly', ride: RideId | null = rideOf(m.doing, m.last?.r ?? 0), on = ride ? STAND[ride] ?? 0 : 0, tour = m.doing === 'ride' ? this.special(TOURS[Math.round((m.last?.r ?? 0) * 10)] ?? 'ski') : null, wing = Math.min(m.wing, WINGS.length - 1); if (s.d > 9000 || !fly && s.d > (tour?.high ? 6000 : 1600)) continue; let pitch = 0;
      if (ride || tour) { if (ride || !tour!.high) { const a = Math.sin(n.h), b = Math.cos(n.h); pitch = Math.atan2(this.L.height(n.x + a * 1.2, n.z + b * 1.2) - this.L.height(n.x - a * 1.2, n.z - b * 1.2), 2.4); if (Math.abs(n.y - this.L.height(n.x, n.z)) > 1) pitch = 0; }
        const g = ride ? this.play.shape(ride, s.colour) : tour!.g; if (g) { let q = this.cars[car]; if (!q) { q = new THREE.Mesh(g, this.two); q.castShadow = true; q.rotation.order = 'YXZ'; this.group.add(q); this.cars.push(q); } car++; q.geometry = g; q.visible = true; q.position.set(n.x, n.y, n.z); q.rotation.set(-pitch, n.h, 0); } }
      if (tour && !tour.seat) continue; const S = ride ? SEAT[ride] : tour?.seat ?? null;
      if (near.includes(s)) {
        // the same body stays with the same friend, so nobody changes jacket when two of them cross
        let c = this.close.find(q => q.who === m.id); if (!c) { c = this.close.find(q => !q.who)!; c.who = m.id; c.view.tint(s.colour); } if (c.wing !== wing) { c.wing = wing; c.view.paintWing(WINGS[wing].colors); }
        const b = c.body; b.x = n.x; b.y = n.y; b.z = n.z; b.heading = n.h; b.speed = S ? 0 : n.v; b.bank = fly ? n.r : 0; b.mode = fly ? 'fly' : m.doing === 'ready' ? 'ready' : 'walk'; b.wing = 1; b.stride = m.walked * 1.9; c.view.group.visible = true; c.view.hands = -1; c.view.sit = c.view.stand = 0; c.view.pedal = ride === 'cycle' ? m.walked * 0.85 : -1;
        if (S) { c.view.sit = on ? 0 : S[4] ?? 1; c.view.stand = on; c.view.crouch = 0.3; c.view.hands = S[3]; c.view.update(b, dt, time, 0); this.e.set(-pitch, n.h, 0, 'YXZ'); this.M.makeRotationFromEuler(this.e).setPosition(n.x, n.y, n.z); this.v.set(S[0], S[1] - (on ? 0 : 0.92), S[2]).applyMatrix4(this.M); c.view.group.position.copy(this.v); c.view.group.rotation.set(-pitch, n.h, 0); } else { c.view.group.rotation.set(0, n.h, 0); c.view.update(b, dt, time, 0); }
      } else {
        const q = this.far[f++], kind = fly || m.doing === 'ready' ? wing : -2; if (q.kind !== kind || q.colour !== s.colour) { q.kind = kind; q.colour = s.colour; q.wing.visible = q.lines.visible = kind >= 0; if (kind >= 0) q.wing.geometry = this.wing(kind); q.man.geometry = this.man(s.colour, !fly); } q.g.visible = true; q.g.position.set(n.x, n.y, n.z); q.g.rotation.set(0, n.h, fly ? n.r : 0);
        if (S) q.g.position.y += S[1] - (on ? 0 : 0.92);
      }
    }
  }
  private e = new THREE.Euler(); private M = new THREE.Matrix4(); private v = new THREE.Vector3();
}
