// Looking through binoculars: where they point, how close they bring things, and what can be seen from here. No drawing.
export type Vec3 = readonly [number, number, number];
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** how wide the view is at each step, in degrees */
export const LENSES = [38, 17, 8];
export class Scope {
  az = 0; alt = 0; step = 0; private va = 0; private vb = 0;   // az: 0 is south and it falls as you turn right, like the glider's heading
  constructor(az = 0, alt = 0, step = 0) { this.az = az; this.alt = alt; this.step = step; }
  get lens() { return LENSES[this.step]; }
  /** slower the closer the view, and slower still when something is near the middle */
  move(dt: number, i: { steer: number; go: number; brake: number }, slow = false) { const sp = this.lens / 57.3 * 0.95 * (slow ? 0.4 : 1), k = 1 - Math.exp(-dt * 9); this.va += (-i.steer * sp - this.va) * k; this.vb += ((i.go - i.brake) * sp * 0.8 - this.vb) * k; this.az = wrap(this.az + this.va * dt); this.alt = clamp(this.alt + this.vb * dt, -1.25, 0.9); }
  /** a finger or the mouse: across the whole screen turns about one and a half views */
  drag(x: number, y: number) { const k = this.lens / 57.3 * 1.6; this.az = wrap(this.az - x * k); this.alt = clamp(this.alt - y * k, -1.25, 0.9); }
  get dir(): Vec3 { const c = Math.cos(this.alt); return [Math.sin(this.az) * c, Math.sin(this.alt), Math.cos(this.az) * c]; }
  /** degrees from the middle of the view to a point */
  off(eye: Vec3, p: Vec3) { const d = this.dir, x = p[0] - eye[0], y = p[1] - eye[1], z = p[2] - eye[2], l = Math.hypot(x, y, z) || 1; return Math.acos(clamp((x * d[0] + y * d[1] + z * d[2]) / l, -1, 1)) * 57.2958; }
  /** degrees to turn to face a point: more than 0 is to the right */
  side(eye: Vec3, p: Vec3) { return -wrap(Math.atan2(p[0] - eye[0], p[2] - eye[2]) - this.az) * 57.2958; }
}
/** is there open air between two points, or a hill? */
export function seen(height: (x: number, z: number) => number, a: Vec3, b: Vec3, room = 0): boolean {
  const l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(4, Math.min(260, Math.ceil(l / 24))); for (let i = 1; i < n; i++) { const k = i / n; if (l * (1 - k) < 20) break; if (height(a[0] + (b[0] - a[0]) * k, a[2] + (b[2] - a[2]) * k) + room > a[1] + (b[1] - a[1]) * k) return false; } return true;
}
