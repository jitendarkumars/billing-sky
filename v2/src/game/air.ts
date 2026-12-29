// The air: a sea breeze up the valley, lift where it meets the ridge, and columns of warm air under the clouds.
import { FIELD, LAUNCH, Land, makeRng } from '../core/land.ts';
import type { Storm } from './storm.ts';
export type Thermal = { x: number; z: number; r: number; k: number; top: number; base: number };
export const BREEZE = { x: 0.4, z: -3.2 };   // blowing north, up the launch slope

/** the same for any other place: three on the way down from the launch, the rest over warm dry ground, none over water */
function siteThermals(L: Land): Thermal[] {
  const list: Thermal[] = [], S = L.site!, rnd = makeRng(4 + S.name.length * 31), up = Math.max(900, Math.min(1500, (S.high - S.low) * 0.45 + 800)), sn = Math.sin(LAUNCH.a), cs = Math.cos(LAUNCH.a), start = L.height(LAUNCH.x, LAUNCH.z);
  const put = (x: number, z: number, r: number, k: number, top: number) => { const base = L.height(x, z); list.push({ x, z, r, k, base, top: Math.max(base + 700, top) }); }, far = LAUNCH.tow ? 900 : Math.hypot(FIELD.x - LAUNCH.x, FIELD.z - LAUNCH.z);
  for (const [f, s, r, k] of [[0.24, 330, 210, 5.2], [0.5, -420, 200, 4.8], [0.8, 520, 210, 4.6]]) put(LAUNCH.x + sn * far * f + cs * s, LAUNCH.z + cs * far * f - sn * s, r, k, start + up * 0.8);
  for (let i = 0; i < 4000 && list.length < 22; i++) {
    const x = (rnd() - 0.5) * 12500, z = (rnd() - 0.5) * 12500; if (L.wet(x, z) || Math.hypot(x - FIELD.x, z - FIELD.z) < 700 || Math.hypot(x - LAUNCH.x, z - LAUNCH.z) < 500 || list.some(q => Math.hypot(q.x - x, q.z - z) < 1350)) continue;
    put(x, z, 170 + rnd() * 90, 3.6 + rnd() * 2, L.height(x, z) + up * (0.85 + rnd() * 0.4));
  }
  return list;
}
export function makeThermals(L: Land): Thermal[] {
  if (L.site) { BREEZE.x = -Math.sin(LAUNCH.a) * 3.2; BREEZE.z = -Math.cos(LAUNCH.a) * 3.2; return siteThermals(L); }
  // the first is placed where every new pilot will meet it, just off the launch; the rest over ground the sun has warmed
  const list: Thermal[] = [], put = (x: number, z: number, r: number, k: number, top: number) => list.push({ x, z, r, k, top, base: L.height(x, z) });
  put(-420, 760, 210, 5.4, 3050); put(720, 1750, 200, 4.8, 2850); put(-1500, 2300, 210, 4.6, 2800);
  const rnd = makeRng(4);
  for (let i = 0; i < 4000 && list.length < 26; i++) {
    const x = (rnd() - 0.5) * 17000, z = -4200 + rnd() * 12500, [sx, sz] = L.slope(x, z, 90), sunny = sz * -0.6 + sx * 0.5;   // facing south or west
    if (sunny < (z > 3600 ? -0.05 : 0.12) || Math.hypot(x - FIELD.x, z - FIELD.z) < 1500 || Math.hypot(x - LAUNCH.x, z - LAUNCH.z) < 900) continue;
    if (list.some(q => Math.hypot(q.x - x, q.z - z) < 1500)) continue;
    put(x, z, 170 + rnd() * 90, 3.4 + rnd() * 2.2, (z < 0 ? 3500 : 2750) + rnd() * 450);
  }
  return list;
}
export class Air {
  readonly L: Land; readonly thermals: Thermal[]; k = 1; ridge = 1; storm: Storm | null = null;   // k: how strongly today's sun drives the warm air
  constructor(L: Land, thermals = makeThermals(L)) { this.L = L; this.thermals = thermals; }
  /** the thermal you are in or nearest to, and how far its middle is */
  near(x: number, z: number) { let b = this.thermals[0], d = 1e9; for (const q of this.thermals) { const e = Math.hypot(q.x - x, q.z - z); if (e < d) { d = e; b = q; } } return { q: b, d }; }
  /** metres a second the air itself is rising */
  lift(x: number, y: number, z: number) {
    let w = 0;
    for (const q of this.thermals) {
      const d = Math.hypot(q.x - x, q.z - z); if (d > q.r * 2.2 || y > q.top + 60) continue;
      const h = Math.min(1, Math.max(0, (y - q.base) / 90)) * Math.min(1, Math.max(0, (q.top - y) / 160)), e = d / q.r;
      w += q.k * h * (Math.exp(-e * e * 1.6) - 0.1 * Math.exp(-(e - 1.5) * (e - 1.5) * 5));
    }
    w *= this.k; const agl = y - this.L.height(x, z);
    if (agl < 700) { const [sx, sz] = this.L.slope(x, z, 80), up = BREEZE.x * sx + BREEZE.z * sz; w += Math.max(-1.1, Math.min(3, up * 1.7)) * this.ridge * Math.exp(-Math.max(0, agl) / 230); }
    return this.storm ? w + this.storm.lift(x, y, z) : w;
  }
}
