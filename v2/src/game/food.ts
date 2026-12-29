// Three small kitchen skills: put things in the right order, stop the heat at the right moment, and pour just enough.
export type Skill = { k: 'order'; n: number } | { k: 'stop'; mid: number; wide: number; speed: number; times: number } | { k: 'pour'; line: number; speed: number };
export const good = (s: Skill, v: number) => s.k === 'stop' ? Math.abs(v - s.mid) <= s.wide : s.k === 'pour' ? Math.abs(v - s.line) <= 0.07 : false;
/** the needle swings from side to side */
export const needle = (t: number, speed: number) => { const k = (t * speed) % 2; return k < 1 ? k : 2 - k; };
export class Cook {
  readonly skills: Skill[]; at = 0; slips = 0; t = 0; got = 0; fill = 0; pouring = false; picked: number[] = []; readonly mix: number[][]; done = false;
  constructor(skills: Skill[], rnd: () => number = Math.random) { this.skills = skills; this.mix = skills.map(s => { if (s.k !== 'order') return []; const a = Array.from({ length: s.n }, (_, i) => i); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } if (a.every((v, i) => v === i)) a.reverse(); return a; }); }
  get skill() { return this.skills[this.at]; }
  private next() { this.at++; this.got = this.t = this.fill = 0; this.pouring = false; this.picked = []; if (this.at >= this.skills.length) this.done = true; }
  tick(dt: number): boolean { if (this.done) return false; this.t += dt; const s = this.skill; if (s.k === 'pour' && this.pouring) { this.fill = Math.min(1.1, this.fill + dt * s.speed); if (this.fill >= 1.1) { this.press(); return true; } } return false; }
  /** the one big button; true when it went well */
  press(): boolean { const s = this.skill; if (this.done || !s) return false; if (s.k === 'stop') { const ok = good(s, needle(this.t, s.speed)); if (ok) { if (++this.got >= s.times) this.next(); } else this.slips++; return ok; } if (s.k === 'pour') { if (!this.pouring) { this.pouring = true; this.fill = 0; return true; } const ok = good(s, this.fill); if (ok) this.next(); else { this.slips++; this.pouring = false; this.fill = 0; } return ok; } return false; }
  pick(i: number): boolean { const s = this.skill; if (this.done || s?.k !== 'order' || this.picked.includes(i)) return false; if (i !== this.picked.length) { this.slips++; return false; } this.picked.push(i); if (this.picked.length === s.n) this.next(); return true; }
  get stars() { return !this.done ? 0 : this.slips === 0 ? 3 : this.slips <= 2 ? 2 : 1; }
}
