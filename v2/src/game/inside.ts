// Going inside forts, palaces and other famous places. You walk freely, look at each thing in any order, and then the
// guide asks one question. Nothing can be failed. No drawing, so tests can use it.
import { Nav, type Pile } from './rites.ts';

export type Two = [string, string];
export type Kind = 'fort' | 'palace' | 'tomb' | 'cave' | 'well' | 'memorial' | 'church' | 'museum' | 'station' | 'silent' | 'tower' | 'rock' | 'office' | 'gompa' | 'dargah' | 'mosque' | 'stupa' | 'sun';
/** places where you stay quiet: soft sounds only, and nothing hidden to hunt for */
export const HUSHED = ['tomb', 'silent', 'memorial', 'church', 'gompa', 'cave', 'dargah', 'mosque', 'stupa', 'sun'];
export type Inside = { id: string; n: string; p: string; i: number; in: string; kind: Kind; sees: number; enter: Two; /** the same place on another map */ also?: [string, number][] };
export type Deed = 'echo' | 'candle' | 'water' | 'cell' | 'rocket' | 'chime' | 'quiet' | 'wind' | 'notes' | 'stamp' | 'wheel' | 'roses' | 'qawwali' | 'tea';
export type See = { id: string; t: Two; x: Two; act?: Deed };
export type Move = { hide: number; every: number; frames: Pile[]; rest: Pile };
export type Hall = Pile & { words: { kind: Kind; nophoto?: 1; /** cover your head */ head?: 1; enter: Two; see: See[]; find?: Two; q: Two; a: Two[]; why: Two }; sky: 0 | 1; light: 'warm' | 'day' | 'dim' | 'mirror'; moves: Record<string, Move>; tiles: number[][]; walk: number[][]; block: number[][]; H: number; fl: number[] | null; spot: Record<string, number[]>; find: number[]; view: Record<string, number[]>; wall: number };
export const IN_POINTS = { see: 30, find: 60, right: 100, wrong: 30 } as const;
/** how long each small thing you can do lasts, and when it sounds */
export const DEEDS: Record<Deed, { secs: number; every: number; beats: number }> = {
  echo: { secs: 4.6, every: 0.55, beats: 7 }, candle: { secs: 8, every: 9, beats: 1 }, water: { secs: 3, every: 9, beats: 1 }, cell: { secs: 3.4, every: 9, beats: 1 }, rocket: { secs: 6.4, every: 1, beats: 4 }, chime: { secs: 6.4, every: 0.8, beats: 7 }, quiet: { secs: 6, every: 9, beats: 1 }, wind: { secs: 6, every: 9, beats: 1 }, notes: { secs: 5, every: 0.6, beats: 7 }, stamp: { secs: 3.4, every: 9, beats: 1 }, wheel: { secs: 5, every: 0.8, beats: 6 }, roses: { secs: 5, every: 1, beats: 4 }, qawwali: { secs: 9, every: 0.55, beats: 15 }, tea: { secs: 4, every: 9, beats: 1 },
};
const SPEED = 2.5, REACH = 1.5, FOUND = 1.25;
export type Pad = { x: number; y: number; tap: boolean; yaw: number };

export class Tour {
  readonly hall: Hall; readonly nav: Nav; readonly me: { x: number; y: number; z: number; h: number; v: number; walked: number };
  /** walk: go where you like; look: at one thing; deed: something small happens; ask: the guide's question; over: all done */
  ph: 'walk' | 'look' | 'deed' | 'ask' | 'over' = 'walk'; t = 0; time = 0; at: See | null = null; readonly seen = new Set<string>(); found = false; answered: number | null = null; beats = 0; pose: 'stand' | 'namaste' = 'stand';
  /** the answers in the order they are shown; the first of the list is the right one */
  readonly order: number[]; private way: [number, number][] = []; private still = 0;
  onSee: (s: See) => void = () => { }; onFind: () => void = () => { }; onAnswer: (right: boolean) => void = () => { }; onBeat: (d: Deed, n: number) => void = () => { }; onStep: () => void = () => { };
  private spots = new Map<string, [number, number]>(); readonly guide: [number, number]; readonly glint: [number, number] | null;
  constructor(hall: Hall, done: { seen?: string[]; found?: boolean } = {}, turn = 0) {
    this.hall = hall; const S = hall.spot, W = hall.words, people = (hall.p ?? []).map(p => [p[0] - 0.12, p[2] - 0.12, p[0] + 0.12, p[2] + 0.12]); this.nav = new Nav(hall.walk, [...hall.block, ...people], hall.fl);
    // only what can be walked to from the door counts, so nothing is ever out of reach
    const d = this.nav.near(S.door[0], S.door[1]), reach = this.nav.from(d), to = (p: number[]): [number, number] => this.nav.near(p[0], p[1], reach);
    for (const s of W.see) this.spots.set(s.id, to(S[s.id])); const g = S.guide, a = Math.atan2(d[0] - g[0], 6 - g[1]); this.guide = to([g[0] + Math.sin(a) * 1.1, g[1] + Math.cos(a) * 1.1]); this.glint = W.find ? to([hall.find[0], hall.find[2]]) : null;
    this.me = { x: d[0], y: this.nav.floor(d[1]), z: d[1], h: 0, v: 0, walked: 0 }; for (const k of done.seen ?? []) if (this.spots.has(k)) this.seen.add(k); this.found = !!done.found || !W.find; this.order = [0, 1, 2, 3].map(i => (i + turn) % 4);
  }
  spot(id: string) { return this.spots.get(id)!; }
  private far(p: [number, number]) { return Math.hypot(p[0] - this.me.x, p[1] - this.me.z); }
  get all() { return this.seen.size >= this.hall.words.see.length; }
  /** the thing to look at next: what you stand at, or else the nearest you have not seen */
  get next(): See | null { let best: See | null = null, d = 1e9; for (const s of this.hall.words.see) { if (this.seen.has(s.id)) continue; const e = this.far(this.spot(s.id)); if (e < d) { d = e; best = s; } } return best; }
  /** what the button does now: look, pick up, talk to the guide, or walk there for you */
  get can(): 'look' | 'pick' | 'talk' | 'go' | 'going' {
    if (!this.found && this.glint && this.far(this.glint) < FOUND) return 'pick'; const n = this.next; if (n) return this.far(this.spot(n.id)) < REACH ? 'look' : this.way.length ? 'going' : 'go'; return this.far(this.guide) < REACH ? 'talk' : this.way.length ? 'going' : 'go';
  }
  get aim(): [number, number] { const n = this.next; return n ? this.spot(n.id) : this.guide; }
  private set(ph: Tour['ph']) { this.ph = ph; this.t = 0; this.beats = 0; this.way = []; this.me.v = 0; this.onStep(); }
  /** look at one thing again, or for the first time */
  look(s: See) { this.at = s; this.set('look'); if (!this.seen.has(s.id)) { this.seen.add(s.id); this.onSee(s); } }
  press() {
    if (this.t < 0.35 && this.ph !== 'walk') return; if (this.ph === 'ask') return this.finish();
    if (this.ph === 'look') { if (this.at?.act && !this.did) { this.did = true; this.set('deed'); } else { this.did = false; this.at = null; this.set('walk'); } return; } if (this.ph !== 'walk') return;
    const c = this.can; if (c === 'pick') { this.found = true; this.way = []; this.onFind(); this.onStep(); } else if (c === 'look') this.look(this.next!); else if (c === 'talk') { this.at = null; this.set('ask'); } else if (c === 'going') { this.way = []; this.onStep(); } else { this.way = this.nav.path([this.me.x, this.me.z], this.aim); this.still = 0; this.onStep(); }
  }
  private did = false;
  /** the small thing you can do here, while it waits to be done */
  get deed(): Deed | null { return this.ph === 'look' && !this.did ? this.at?.act ?? null : null; }
  /** k is the place in the list as shown */
  answer(k: number) { if (this.ph !== 'ask' || this.answered !== null) return; this.answered = k; this.t = 0; this.onAnswer(this.order[k] === 0); this.onStep(); }
  finish() { if (this.ph === 'ask' && this.answered !== null) this.set('over'); }
  step(dt: number, pad: Pad) {
    this.time += dt; this.t += dt; const m = this.me; if (pad.tap) this.press();
    if (this.ph === 'deed') { const d = DEEDS[this.at!.act!]; while (this.beats < d.beats && this.t >= this.beats * d.every) this.onBeat(this.at!.act!, this.beats++); if (this.t >= d.secs) { this.set('look'); this.t = 0.4; } return; }
    if (this.ph !== 'walk') { m.v = 0; return; }
    let vx = 0, vz = 0; const push = Math.hypot(pad.x, pad.y);
    if (push > 0.12) { if (this.way.length) { this.way = []; this.onStep(); } const k = Math.min(1, push) / push * SPEED, c = Math.cos(pad.yaw), s = Math.sin(pad.yaw); vx = (s * pad.y - c * pad.x) * k; vz = (c * pad.y + s * pad.x) * k; }
    else if (this.way.length) { const [x, z] = this.way[0], d = Math.hypot(x - m.x, z - m.z); if (d < 0.14) { this.way.shift(); if (!this.way.length) { if (this.can === 'look' || this.can === 'talk') { this.press(); return; } this.onStep(); } } else { const v = Math.min(SPEED, d / dt); vx = (x - m.x) / d * v; vz = (z - m.z) / d * v; } }
    const x = m.x, z = m.z; if (this.nav.free(m.x + vx * dt, m.z + vz * dt)) { m.x += vx * dt; m.z += vz * dt; } else if (this.nav.free(m.x + vx * dt, m.z)) m.x += vx * dt; else if (this.nav.free(m.x, m.z + vz * dt)) m.z += vz * dt;
    const g = Math.hypot(m.x - x, m.z - z), v = g / dt; m.v += (v - m.v) * Math.min(1, dt * 10); m.walked += g; if (this.way.length && v < 0.2 && (this.still += dt) > 0.7) { this.way = this.nav.path([m.x, m.z], this.aim); this.still = 0; }
    if (g > 0.0005) { let d = Math.atan2(m.x - x, m.z - z) - m.h; d = Math.atan2(Math.sin(d), Math.cos(d)); m.h += d * Math.min(1, dt * 9); } m.y += (this.nav.floor(m.z) - m.y) * Math.min(1, dt * 12);
  }
}
