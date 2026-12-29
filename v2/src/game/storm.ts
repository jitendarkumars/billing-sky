// One thunderstorm, as pilots meet it: seen far off, gusts that run ahead of the rain, strong lift at its edge that pulls
// toward the cloud, hard sinking air in the rain, and thunder that comes later the farther the flash is. No drawing here.
import { FIELD, LAUNCH, Land, makeRng } from '../core/land.ts';
/** 0 no storm near, 1 building in the distance, 2 close: time to land, 3 its gusts are here */
export type Level = 0 | 1 | 2 | 3;
export type Bolt = { x: number; z: number; seed: number; at: number };
const FAR = 6000, PACE = 13, GAP = 240, step = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const SOUND = 340;   // metres a second

export class Storm {
  on = false; x = 0; z = 0; r = 1300; base = 0; age = 0; power = 0; level: Level = 0; edge = 1e9; leaving = false;   // edge: metres from you to the rain
  /** what it does where you are, each 0 to 1 */
  rain = 0; dark = 0; gust = 0; inside = 0; flash = 0;
  bolt: Bolt | null = null; onLevel: (l: Level, was: Level) => void = () => { }; onThunder: (metres: number) => void = () => { }; onPassed: () => void = () => { };
  private hx = 0; private hz = 0; private rnd = makeRng(1); private next = 0; private rumble: { t: number; d: number }[] = []; private rest = 0; private n = 0; private t = 0;
  readonly L: Land; private seed: number;
  constructor(L: Land) { this.L = L; this.seed = [...(L.site?.name ?? 'Bir')].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7) >>> 0; }
  /** a new storm on the western sky, heading for the middle of the flying ground */
  begin() {
    this.rnd = makeRng(this.seed + this.n++ * 977); for (let i = 0; i < 4; i++) this.rnd(); const a = -Math.PI / 2 + (this.rnd() - 0.65) * 0.9, mx = (LAUNCH.x + FIELD.x) / 2, mz = (LAUNCH.z + FIELD.z) / 2, sx = Math.sin(a), sz = Math.cos(a);
    this.x = mx + sx * FAR; this.z = mz + sz * FAR; this.hx = -sx * PACE; this.hz = -sz * PACE; this.r = 1150 + this.rnd() * 300; this.base = Math.max(this.L.height(FIELD.x, FIELD.z) + 1000, this.L.height(LAUNCH.x, LAUNCH.z) + 420);
    this.on = true; this.age = this.t = 0; this.power = 0.5; this.level = 0; this.edge = 1e9; this.leaving = false; this.rain = this.dark = this.gust = this.inside = this.flash = 0; this.bolt = null; this.next = 6; this.rumble.length = 0; this.rest = 0;
  }
  stop() { this.on = false; this.power = this.rain = this.dark = this.gust = this.inside = this.flash = 0; this.level = 0; this.edge = 1e9; this.bolt = null; this.rumble.length = 0; this.rest = 0; }
  /** you have started again from the launch: so does the storm, once it has moved at all */
  again() { if (this.on && this.age > 1 || this.rest > 0) { this.n--; this.begin(); } }
  /** the sky after a storm stays quiet for a few minutes before the next one builds */
  get quiet() { return this.rest > 0; }
  step(dt: number, x: number, y: number, z: number) {
    this.flash = Math.max(0, this.flash - dt * 2.2); this.t += dt;
    for (let i = this.rumble.length - 1; i >= 0; i--) if ((this.rumble[i].t -= dt) <= 0) this.onThunder(this.rumble.splice(i, 1)[0].d);
    if (this.rest > 0) { this.fade(dt); if ((this.rest -= dt) <= 0) this.begin(); return; } if (!this.on) return;
    this.age += dt; this.x += this.hx * dt; this.z += this.hz * dt; const gone = this.age * PACE - FAR; this.power = (0.5 + 0.5 * step(0, 90, this.age)) * (1 - step(4200, 6200, gone));
    const d = Math.hypot(x - this.x, z - this.z), r = this.r, p = this.power, k = 1 - Math.exp(-dt * 0.7); this.edge = Math.max(0, d - r); this.leaving = (x - this.x) * this.hx + (z - this.z) * this.hz < 0 && d > r * 0.6;
    this.rain += (p * step(r * 1.25, r * 0.7, d) - this.rain) * k; this.dark += (p * step(r * 3.6, r, d) - this.dark) * k; this.gust += (p * step(r * 2.6, r * 1.1, d) - this.gust) * k; this.inside += ((y > this.base ? step(r * 1.5, r * 1.1, d) : 0) - this.inside) * k;
    if (p > 0.55 && (this.next -= dt) <= 0) this.strike(x, z);
    if (gone > 6200) { this.on = false; this.rest = GAP; this.set(0); this.edge = 1e9; this.onPassed(); return; }
    const e = this.edge, was = this.level, far = this.leaving ? 0.55 : 1;   // a storm that is moving away lets go sooner
    this.set(e < 750 * far ? 3 : e < 2300 * far ? 2 : e < 5600 * far ? 1 : was && e < 5900 * far ? was : 0);
  }
  private fade(dt: number) { const k = Math.exp(-dt * 0.7); this.rain *= k; this.dark *= k; this.gust *= k; this.inside *= k; }
  private set(l: Level) { if (l === this.level) return; const was = this.level; this.level = l; this.onLevel(l, was); }
  /** a flash under the cloud, never closer to you than 500 m; never more than one in five seconds, so the light cannot flicker */
  private strike(x: number, z: number) {
    this.next = 5 + this.rnd() * 9; let bx = this.x, bz = this.z; for (let i = 0; i < 6; i++) { const a = this.rnd() * 6.283, q = Math.sqrt(this.rnd()) * this.r * 0.85; bx = this.x + Math.cos(a) * q; bz = this.z + Math.sin(a) * q; if (Math.hypot(bx - x, bz - z) > 500) break; if (i === 5) return; }
    const d = Math.hypot(bx - x, bz - z); this.bolt = { x: bx, z: bz, seed: Math.floor(this.rnd() * 1e6), at: this.age }; this.flash = Math.max(0.25, 1 - d / 7000); this.rumble.push({ t: d / SOUND, d });
  }
  /** rising or sinking air, metres a second */
  lift(x: number, y: number, z: number) {
    if (!this.on) return 0; const d = Math.hypot(x - this.x, z - this.z), r = this.r, p = this.power; if (d > r * 2.8) return 0;
    const ring = Math.exp(-(((d - r * 1.35) / (r * 0.4)) ** 2)), high = Math.min(1.3, Math.max(0.35, 1 - (this.base - y) / 2400)) * (y > this.base + 250 ? 0.15 : 1);
    return p * (4.6 * ring * high - 5 * Math.exp(-(d * d) / (r * r * 0.4)) + (Math.sin(this.t * 1.9) + Math.sin(this.t * 3.1 + 1)) * 0.9 * step(r * 2.4, r * 1.2, d));
  }
  /** the cold air that falls with the rain spreads out along the ground as gusts, away from the storm: wind to the east and south */
  windX(x: number, z: number) { return this.blow(x, z) * (x - this.x); }
  windZ(x: number, z: number) { return this.blow(x, z) * (z - this.z); }
  private blow(x: number, z: number) { if (!this.on) return 0; const d = Math.hypot(x - this.x, z - this.z); return d < 1 ? 0 : this.power * step(this.r * 2.6, this.r * 1.2, d) * (6 + 2.5 * Math.sin(this.t * 0.8)) / d; }
  /** how much the gusts rock the wing */
  rock() { return this.on ? this.gust * (Math.sin(this.t * 1.7) + Math.sin(this.t * 2.9 + 2)) * 0.07 : 0; }
}
