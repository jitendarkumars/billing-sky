// The pilot's body and wing. No drawing and no page, so tests can fly it. Heading 0 looks south (+z); steering right turns west.
import { FIELD, FOREST, LAUNCH, Land } from '../core/land.ts';
import { Air, BREEZE } from './air.ts';
import type { Blocks } from './blocks.ts'; import type { Water, Waters } from './water.ts';

/** steer -1 left .. 1 right; go: run or speed up; brake: slow down, flare; up: climb, trading speed for height first; down: dive, then flare by itself near the ground; jump and run: on foot */
export type Input = { steer: number; go: number; brake: number; up?: number; down?: number; jump?: boolean; run?: boolean };
export type Mode = 'ready' | 'fly' | 'walk' | 'crash';
export type Solid = { x: number; z: number; r: number; top: number; holy?: boolean };
export type Landing = { vs: number; dist: number; onField: boolean; soft: boolean };
export type Why = 'hard' | 'tree' | 'roof' | 'water';
/** TRIM and BAR are a real wing's speeds, used by the flight school and near the ground. In open sky the game's wing is quicker: PACE more at rest, DASH more flat out, DIVE more going down, and CLIMB metres a second up */
export const TRIM = 17, BAR = 11, FEET = 0, PACE = 15, DASH = 24, DIVE = 16, CLIMB = 9;
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

export class Pilot {
  mode: Mode = 'ready'; x = 0; y = 0; z = 0; vx = 0; vy = 0; vz = 0; heading = 0; bank = 0; speed = 0; wing = 0; stride = 0; flare = 1; brake = 0; bar = 0; lift = 0;
  time = 0; best = 0; low = 1e9; gain = 0; path = 0; why: Why = 'hard'; tow = false; easy = false; up = 0; ears = 0; private hopV = 0; private drop = 0; /** the wing flies as a real one does, with no help going up */ real = false; /** how hard you pull up, 0 to 1; how fast that lifts you; and all the height it gave, which is not counted as height won from the air */ pull = 0; push = 0; helped = 0;   // up: how high a jump has carried you; ears: wing tips folded in to come down
  private hop = 0; private shutAt = 0;
  /** for the collapse drill at the flight school: how much of the wing is folded, and which side: -1 left, 1 right, 0 the front edge */
  fold = 0; side = 0; private pumped = false;
  collapse(side: number, much: number) { this.side = side; this.fold = much; this.pumped = true; }
  /** a folded wing turns you toward the fold. Steer away to stop the turn, then pump to blow it open; a folded front opens by itself with hands up */
  private tangled(dt: number, i: Input): Input {
    const pull = Math.max(i.brake, i.down ?? 0) > 0.5, hit = pull && !this.pumped; this.pumped = pull;
    if (!this.side) this.fold -= dt * (pull ? 0 : 0.5); else { if (hit && (Math.abs(this.bank) < 0.4 || i.steer * this.side < -0.3)) this.fold -= 0.36; } this.fold = this.fold < 0.03 ? 0 : this.fold;
    return { steer: i.steer + this.side * this.fold * 1.45, go: 0, brake: 0, up: 0, down: 0 };
  }
  /** straight into the air, for a lesson */
  aloft(x: number, y: number, z: number, h: number) { this.toLaunch(); this.mode = 'fly'; this.x = x; this.y = this.best = this.low = y; this.z = z; this.heading = h; this.speed = TRIM; this.wing = 1; this.time = 20; this.vy = -1.2; }
  onLaunch: () => void = () => { }; onLand: (l: Landing) => void = () => { }; onCrash: (w: Why) => void = () => { }; onRelease: () => void = () => { }; blocks: Blocks | null = null; /** what the water allows; without it every shore stops you */ water: Waters | null = null; /** 1 while swimming, eased for the picture */ swim = 0; wade = false; onEdge: (w: Water) => void = () => { };
  readonly L: Land; readonly air: Air; readonly solids: Solid[];
  constructor(L: Land, air: Air, solids: Solid[] = []) { this.L = L; this.air = air; this.solids = solids; this.toLaunch(); }
  toLaunch() {
    this.mode = 'ready'; this.x = LAUNCH.x; this.z = LAUNCH.z; this.y = this.L.height(this.x, this.z); this.vx = this.vy = this.vz = 0; this.heading = LAUNCH.a; this.tow = false; this.bank = 0; this.speed = 0; this.wing = 0; this.stride = 0; this.flare = 1;
    this.time = 0; this.best = this.y; this.low = this.y; this.gain = 0; this.path = 0; this.hop = 0; this.up = this.hopV = this.ears = this.drop = this.pull = this.push = this.helped = this.swim = 0; this.wade = false; this.brake = this.bar = this.lift = this.fold = 0;
  }
  get agl() { return this.y - this.L.height(this.x, this.z); }
  step(dt: number, i: Input) { if (this.mode === 'fly') this.fly(dt, i); else if (this.mode === 'crash') this.fall(dt); else this.foot(dt, i); }

  private foot(dt: number, i: Input) {
    const ready = this.mode === 'ready', swims = this.wade && !ready, top = swims ? i.run ? 4.8 : 3.1 : ready ? 8.2 : i.run ? 7.8 : 5.2; this.y -= this.up;   // walls and steps are met with your feet on the ground, so a jump never gets you over or onto anything new
    if (i.jump && !swims && !this.up && this.speed < 8 && (!ready || this.speed < 3)) this.hopV = 4.9; if (this.hopV || this.up) { this.up += this.hopV * dt; this.hopV -= 12 * dt; if (this.up <= 0) this.up = this.hopV = 0; }
    const want = i.go > 0 ? i.go * top : i.brake > 0 && !ready ? -1.4 * i.brake : 0;
    this.speed += (want - this.speed) * (1 - Math.exp(-dt * (ready ? 1.25 : 7)));
    this.heading -= i.steer * dt * (ready ? 0.5 : 2.3); this.bank *= Math.exp(-dt * 6);
    this.wing = ready ? clamp(this.wing + dt * (this.speed > 1.2 ? 0.75 : -0.6), 0, 1) : Math.max(0, this.wing - dt * 1.4);
    let nx = this.x + Math.sin(this.heading) * this.speed * dt, nz = this.z + Math.cos(this.heading) * this.speed * dt;
    for (const s of this.solids) { const d = Math.hypot(nx - s.x, nz - s.z), r = s.r + 0.45; if (d < r && this.y < s.top) { const k = r / Math.max(d, 0.01); nx = s.x + (nx - s.x) * k; nz = s.z + (nz - s.z) * k; } }
    if (this.L.site && !ready) { const B = this.blocks, W = this.water, h0 = this.L.height(this.x, this.z), shut = (x: number, z: number) => { if (!this.L.wet(x, z)) return false; if (!W) return true; const w = W.at(x, z); if (w === 'bridge') return false; if (w !== 'open') { if (!this.shutAt) this.onEdge(w); this.shutAt = 4; return true; } return this.L.height(x, z) - h0 > 0.7 * Math.hypot(x - this.x, z - this.z) + 0.02; }, bad = (x: number, z: number) => shut(x, z) || !!B?.wall(x, z, this.y); this.shutAt = Math.max(0, this.shutAt - dt);
      if (swims && B && this.speed > 0.5 && B.wall(nx, nz, this.y)) { const X = nx + Math.sin(this.heading) * 0.7, Z = nz + Math.cos(this.heading) * 0.7, t = B.ledge(X, Z, this.y, 3.4); if (t !== null) { this.x = X; this.z = Z; this.y = t; this.wade = false; this.speed = 1; this.vx = this.vy = this.vz = 0; return; } }   // out of the water, onto a ledge
      if (bad(nx, nz) && !bad(this.x, this.z)) { if (!bad(nx, this.z)) nz = this.z; else if (!bad(this.x, nz)) nx = this.x; else { nx = this.x; nz = this.z; } } }
    const y0 = this.y, floor = Math.max(this.L.height(nx, nz), ready ? -1e9 : this.blocks?.floor(nx, nz, this.y) ?? -1e9); this.vx = (nx - this.x) / dt; this.vz = (nz - this.z) / dt; this.x = nx; this.z = nz; this.y = ready || !this.blocks ? floor : Math.max(this.L.height(nx, nz), floor > y0 ? Math.min(floor, y0 + dt * 9) : Math.max(floor, y0 - dt * 9)); this.y += this.up; this.vy = this.up ? this.hopV : (this.y - y0) / dt; if (!this.up) this.stride += Math.abs(this.speed) * dt * 1.9;
    this.wade = !ready && !!this.water && this.L.wet(this.x, this.z) && this.y - this.up < this.L.height(this.x, this.z) + 0.3 && this.water.at(this.x, this.z) !== 'bridge'; if (this.wade) this.up = this.hopV = 0; this.swim += ((this.wade ? 1 : 0) - this.swim) * (1 - Math.exp(-dt * 5));
    if (!ready) return;
    this.hop = this.speed > 6.1 && this.wing >= 1 ? this.hop + dt : 0;
    if (this.hop > 0.25) { this.mode = 'fly'; this.up = this.hopV = 0; this.y += 0.6; this.speed = 12.5; this.vy = 1.6; this.low = this.best = this.y; this.time = 0; this.gain = 0; this.tow = LAUNCH.tow; this.onLaunch(); }
  }

  private fly(dt: number, i: Input) {
    if (this.fold > 0) i = this.tangled(dt, i);
    const agl = this.agl; this.time += dt; const wish = i.down ?? 0, real = this.real, sky = real ? 0 : clamp((agl - 15) / 70, 0, 1), high = clamp((agl - 12) / (real ? 22 : 60), 0, 1); this.drop += (wish - this.drop) * (1 - Math.exp(-dt * (real ? 3 : 5))); this.pull += ((real ? 0 : Math.max(0, (i.up ?? 0) - wish)) - this.pull) * (1 - Math.exp(-dt * 5)); this.ears = this.drop * high; this.brake += (Math.max(i.brake, wish * (1 - high)) - this.brake) * (1 - Math.exp(-dt * 6)); this.bar += (i.go - this.bar) * (1 - Math.exp(-dt * (real ? 3 : 5)));
    const most = 0.72 + 0.36 * this.bar;   // speed bar and full turn together make a steep spiral, the quick way down
    this.bank += (i.steer * most - this.bank) * (1 - Math.exp(-dt * 2.7));
    const pace = PACE * sky * (1 - 0.6 * Math.min(1, Math.abs(this.bank) / 0.72));   // quick when flying straight, and slower in a turn, so that circles stay small enough for the warm air
    const want = TRIM + pace + (BAR + (real ? 0 : DASH * (0.3 + 0.7 * sky))) * this.bar * (1 - 0.45 * this.pull) - (6.5 + 0.8 * pace) * this.brake + DIVE * this.drop * (real ? 0 : high) - 4 * this.pull * sky, ahead = this.speed - want; this.speed -= ahead * (1 - Math.exp(-dt * (real ? 1.15 : ahead > 0 && this.pull > 0.3 ? 0.9 : 2)));   // pulled up, the wing gives its speed away slowly and turns it into height
    this.heading -= 9.81 * Math.tan(this.bank) / Math.max(10, this.speed * (real ? 1 : Math.pow(TRIM / (TRIM + pace), 1.6))) * dt;   // quicker, but it still turns as smartly
    const over = Math.max(0, this.speed - 15 - pace), tight = Math.pow(1 / Math.cos(this.bank), 1.5) - 1;
    let sink = 1.15 + (real ? 0.02 : 0.0036) * over * over * (1 - 0.8 * this.drop * high) + tight * (2.1 + 2.6 * this.bar) + (real ? 9 : 22) * this.ears + (this.side ? 3 : 7) * this.fold; if (this.easy && !this.drop) sink *= 0.78;   // easy flying: a longer glide, and a bump only sets you down
    if (agl < 14 && this.brake > 0.35 && this.flare > 0) { const k = clamp((14 - agl) / 8, 0, 1) * this.brake; sink = sink * (1 - 0.92 * k); this.flare -= dt * 0.42 * k; }   // a flare swaps speed for a soft touch, once
    else if (this.brake < 0.1) this.flare = Math.min(1, this.flare + dt * 0.35);
    const top = this.L.site ? Math.max(this.L.site.high + 700, this.L.site.low + 2600) : 5200, room = clamp((top - this.y) / 150, 0, 1); this.push = this.pull > 0.01 ? this.pull * (CLIMB * room + 0.85 * sink) + clamp(ahead * 0.8, 0, 12) * this.pull * room : 0;
    if (this.tow) this.push = 0; this.lift = this.air.lift(this.x, this.y, this.z) * (1 - 0.75 * this.drop); const near = clamp(agl / 25, 0, 1);
    const away = this.time < 16 && Math.hypot(this.x - LAUNCH.x, this.z - LAUNCH.z) < 400 ? 4 * Math.min(1, (16 - this.time) / 4) * clamp((40 - agl) / 20, 0, 1) : 0;   // wind up the launch slope carries you clear, even in a turn
    this.vy += (this.lift * near + away + this.push - sink - this.vy) * (1 - Math.exp(-dt * (real ? 2.4 : 3.2))); this.helped += this.push * dt;
    // far from Bir the wing turns itself gently for home
    const out = this.L.site ? 0 : Math.max(Math.abs(this.x) - 9300, Math.abs(this.z - 700) - 8300, 0);
    if (out > 0) { const home = Math.atan2(-this.x, 1500 - this.z), a = Math.atan2(Math.sin(home - this.heading), Math.cos(home - this.heading)); this.heading += clamp(a, -1, 1) * dt * Math.min(1, out / 400); }
    if (this.L.site) { const e = Math.max(Math.abs(this.x), Math.abs(this.z)) - 6800; if (e > 0) { const home = Math.atan2(-this.x, -this.z), a = Math.atan2(Math.sin(home - this.heading), Math.cos(home - this.heading)); this.heading += clamp(a, -1, 1) * dt * Math.min(1.2, e / 300); } }
    if (this.tow) {   // the winch only lifts: you steer as you like, pulling up goes faster, and going down lets the line drop
      this.vy += ((16 + 6 * this.pull) * Math.min(1, this.time / 5) - this.vy) * (1 - Math.exp(-dt * 9)); this.helped += Math.max(0, this.vy) * dt;
      if (agl > 430 || this.time > 62 || wish > 0.5) { this.tow = false; this.onRelease(); }
    }
    const St = this.air.storm; if (St?.on && !this.tow) this.heading += St.rock() * dt * near * (this.easy ? 0.3 : 1);
    this.vx = Math.sin(this.heading) * this.speed + (BREEZE.x + (St?.windX(this.x, this.z) ?? 0)) * near; this.vz = Math.cos(this.heading) * this.speed + (BREEZE.z + (St?.windZ(this.x, this.z) ?? 0)) * near;
    this.x += this.vx * dt; this.z += this.vz * dt; this.y = Math.min(top, this.y + this.vy * dt); this.path += this.speed * dt;
    this.best = Math.max(this.best, this.y); const won = this.y - this.helped; this.low = Math.min(this.low, won); this.gain = Math.max(this.gain, won - this.low);
    for (const s of this.solids) { const d = Math.hypot(this.x - s.x, this.z - s.z); if (d < s.r + 1 && this.y < s.top) { if (s.holy) { const k = (s.r + 1.2) / Math.max(d, 0.1); this.x = s.x + (this.x - s.x) * k; this.z = s.z + (this.z - s.z) * k; this.y = Math.max(this.y, s.top); this.vy = 2.5; } else if (this.easy) { this.y = Math.max(this.y, s.top); this.vy = Math.max(this.vy, 3); } else return this.crash('roof'); } }
    const hit = this.blocks?.hit(this.x, this.y, this.z);
    if (hit) {   // a holy building is never touched: the wing swings away from it
      if (!hit.holy && !this.easy) return this.crash('roof'); this.x -= this.vx * dt * 2; this.z -= this.vz * dt * 2; const away = Math.atan2(this.x - hit.x, this.z - hit.z), a = Math.atan2(Math.sin(away - this.heading), Math.cos(away - this.heading)); this.heading += clamp(a, -1, 1) * dt * 5; this.vy = Math.max(this.vy, 5); this.y += dt * 8;
    }
    const g = this.L.height(this.x, this.z), under = this.y - g;
    if (under < 7 && under > 0.8 && this.L.mask(FOREST, this.x, this.z) > 0.55 && this.time > 4 && !this.easy) return this.crash('tree');
    if (under > 0) return;
    this.y = g; const [sx, sz] = this.L.slope(this.x, this.z, 12), l = Math.hypot(sx, 1, sz), into = (this.vx * sx - this.vy + this.vz * sz) / l;
    if (this.L.wet(this.x, this.z)) { if (!this.easy) return this.crash('water'); const home = Math.atan2(FIELD.x - this.x, FIELD.z - this.z), a = Math.atan2(Math.sin(home - this.heading), Math.cos(home - this.heading)); this.heading += clamp(a, -0.06, 0.06); this.y = g + 0.4; this.vy = 4; return; }   // skims over the water toward the landing field
    if (into > 7.2 && !this.easy) return this.crash('hard');
    const dist = Math.hypot(this.x - FIELD.x, this.z - FIELD.z); this.mode = 'walk'; this.ears = this.drop = this.pull = this.push = this.up = this.hopV = 0; this.speed = Math.min(4.5, this.speed * 0.4); this.bank = 0; this.vy = 0;
    const vs = this.easy ? Math.min(into, 3) : into; this.onLand({ vs, dist, onField: dist < FIELD.r, soft: vs < 2.4 });
  }
  private crash(w: Why) { this.why = w; this.mode = 'crash'; this.vx *= 0.25; this.vz *= 0.25; this.vy = 0; this.onCrash(w); }
  private fall(dt: number) {
    const g = this.L.height(this.x, this.z) + (this.why === 'tree' ? 4 : 0); this.wing = Math.max(0.25, this.wing - dt); this.bank *= Math.exp(-dt * 3); this.speed *= Math.exp(-dt * 3); this.vx *= Math.exp(-dt * 3); this.vz *= Math.exp(-dt * 3);
    this.vy -= 7 * dt; this.x += this.vx * dt; this.z += this.vz * dt; this.y = Math.max(g, this.y + this.vy * dt); if (this.y <= g) this.vy = 0;
  }
}
