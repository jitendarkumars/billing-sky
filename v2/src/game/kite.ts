// Kite flying on plain cotton string: steer through paper rings, and give way when birds come by. Nobody's string is cut.
export const LONG = 75, LOW = 14, HIGH = 82, REACH = 9, SHY = 12;
export type Ring = { x: number; y: number; t: number };
export class KiteRun {
  x = 0; y = 34; vx = 0; vy = 0; t = 0; got = 0; shy = 0; wide: number; ring: Ring; birds: { x: number; y: number; dir: number; up: number; scared: boolean } | null = null; warn: { y: number; dir: number } | null = null; private next = 12; private rnd: () => number; onRing: (n: number) => void = () => { }; onBirds: (k: 'soon' | 'close') => void = () => { };
  constructor(wide: number, rnd: () => number = Math.random) { this.wide = Math.max(12, Math.min(58, wide)); this.rnd = rnd; this.ring = this.hang(); }
  get done() { return this.t >= LONG; }
  get left() { return Math.max(0, LONG - this.t); }
  get gust() { return Math.sin(this.t * 0.7) + 0.6 * Math.sin(this.t * 1.9 + 1); }
  private hang(): Ring { let q = { x: 0, y: 50, t: 0 }; for (let i = 0; i < 12; i++) { q = { x: (this.rnd() * 2 - 1) * this.wide * 0.85, y: 24 + this.rnd() * 48, t: 0 }; if (Math.hypot(q.x - this.x, q.y - this.y) > 24) break; } return q; }
  /** steer: −1 left to 1 right. pull: 1 lets the kite climb, −1 brings it down */
  tick(dt: number, steer: number, pull: number) {
    if (this.done) return; this.t += dt; this.vx += (steer * 50 + this.gust * 5 - this.vx * 1.6) * dt; this.vy += (pull * 46 + this.gust * 3 - 1.5 - this.vy * 1.7) * dt; this.x += this.vx * dt; this.y += this.vy * dt;
    if (Math.abs(this.x) > this.wide) { this.x = Math.sign(this.x) * this.wide; this.vx *= -0.2; } if (this.y < LOW || this.y > HIGH) { this.y = Math.max(LOW, Math.min(HIGH, this.y)); this.vy *= -0.2; }
    this.ring.t += dt; if (Math.hypot(this.ring.x - this.x, this.ring.y - this.y) < REACH) { this.got++; this.onRing(this.got); this.ring = this.hang(); } else if (this.ring.t > 12) this.ring = this.hang();
    const b = this.birds; if (!b && !this.warn && this.t > this.next && this.left > 10) { this.warn = { y: 28 + this.rnd() * 40, dir: this.rnd() < 0.5 ? -1 : 1 }; this.next = this.t + 2.6; this.onBirds('soon'); } else if (this.warn && this.t > this.next) { this.birds = { x: -this.warn.dir * (this.wide + 22), y: this.warn.y, dir: this.warn.dir, up: 0, scared: false }; this.warn = null; }
    if (b) { b.x += b.dir * (this.wide * 2 + 44) / 7 * dt * (b.scared ? 1.6 : 1); if (b.scared) b.up += dt * 14; if (!b.scared && Math.hypot(b.x - this.x, b.y - this.y) < SHY) { b.scared = true; this.shy++; this.got = Math.max(0, this.got - 1); this.onBirds('close'); } if (Math.abs(b.x) > this.wide + 24) { this.birds = null; this.next = this.t + 11; } }
  }
  /** the third star is only for those who left the birds in peace */
  get stars() { const n = this.got >= 16 ? 3 : this.got >= 9 ? 2 : this.got >= 4 ? 1 : 0; return this.shy && n === 3 ? 2 : n; }
}
