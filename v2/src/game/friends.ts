// Playing with friends: a room with a 4-letter code, where everyone is, eight fixed signals, and games on the same level.
// It talks to the first game's room server and needs nothing new there. Nothing is drawn here, so tests can play it.
// Places are sent with a "v2:" in front: the two versions have different ground, so they must never mix in one sky.
import { GAMES, type GameId } from './games.ts';
import type { RideId } from './drive.ts';

export const SERVER = 'wss://vavn47k5wg.execute-api.ap-southeast-2.amazonaws.com/prod';   // stack billing-sky-mp (server/aws/template.yaml)
/** what a friend is doing. Sent as one number: the place in this list, and the wing after the point */
export const DOING = ['walk', 'fly', 'bike', 'auto', 'jeep', 'ready', 'game', 'rite', 'away', 'ride'] as const;
export type Doing = typeof DOING[number];
/** the newer rides travel as an older one plus a tenth or more in the lean number, so the room server needs no change */
const AS: [RideId, Doing, number][] = [['board', 'bike', 0.1], ['cycle', 'bike', 0.2], ['scoot', 'bike', 0.3], ['hover', 'bike', 0.4], ['car', 'jeep', 0.1]];
export const asOld = (k: RideId): [Doing, number] => { const q = AS.find(a => a[0] === k); return q ? [q[1], q[2]] : [k as Doing, 0]; };
export const rideOf = (d: Doing, r: number): RideId | null => d !== 'bike' && d !== 'auto' && d !== 'jeep' ? null : AS.find(a => a[1] === d && Math.abs(a[2] - r) < 0.04)?.[0] ?? d;
export type Pose = { place: string; x: number; y: number; z: number; h: number; r: number; doing: Doing; wing: number };
export const SIGNS = ['hello', 'lift', 'follow', 'wait', 'ok', 'landing', 'glide', 'home'] as const;   // the server's numbers 0 to 7
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', CODE = /^[A-HJ-NP-Z2-9]{4}$/, PLACE = /^v2:([a-z0-9-]{2,36})$/;
/** a room code as someone typed it, or '' if it cannot be one */
export const tidy = (s: unknown) => { const c = String(s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return CODE.test(c) ? c : ''; };
const bytes = (n: number) => crypto.getRandomValues(new Uint8Array(n)), hex = (n: number) => Array.from(bytes(n), b => b.toString(16).padStart(2, '0')).join('');
export const newCode = () => Array.from(bytes(4), b => LETTERS[b % 32]).join('');
const BIRDS = ['Monal', 'Himalayan Kite', 'Hornbill', 'Bulbul', 'Kingfisher', 'Sarus', 'Falcon', 'Myna', 'Barbet', 'Hoopoe'];
export const someName = () => { const b = bytes(2); return BIRDS[b[0] % BIRDS.length] + ' ' + (10 + b[1] % 90); };
/** a name as the server keeps it */
export const tidyName = (s: string) => s.replace(/[\u0000-\u001f<>&"'`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 18);
/** a place as a number, for the server's games */
export const placeNo = (id: string) => { let h = 7; for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 99991; return h; };

type Mark = { t: number; x: number; y: number; z: number; h: number; r: number; n: number };
export type Now = { x: number; y: number; z: number; h: number; r: number; v: number; vy: number };
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), LAG = 1500, AHEAD = 1200;
/** one friend. Places come about once a second, so they are drawn a moment late and smoothly between two of them */
export class Mate {
  readonly id: string; name = ''; place = ''; doing: Doing = 'away'; wing = 0; sign = -1; signTill = 0; walked = 0; readonly now: Now = { x: 0, y: 0, z: 0, h: 0, r: 0, v: 0, vy: 0 }; private marks: Mark[] = [];
  constructor(id: string) { this.id = id; }
  get last() { return this.marks[this.marks.length - 1]; }
  /** true if this is news */
  add(m: Mark, place: string): boolean {
    const l = this.last; if (l && m.t <= l.t) return false; const s = l ? (m.t - l.t) / 1000 : 0;
    // another place, a jump, or a long silence: start again there and do not slide across the map
    if (l && (place !== this.place || s > 6 || Math.hypot(m.x - l.x, m.z - l.z) > 25 + s * 70)) this.marks = []; this.place = place; this.marks.push(m); if (this.marks.length > 6) this.marks.shift(); return true;
  }
  /** where they are at server time t */
  at(t: number, dt: number) {
    const M = this.marks, N = this.now; if (!M.length) return N; let i = M.length - 1; while (i > 0 && M[i].t > t) i--; const a = M[i], b = M[i + 1], x0 = N.x, z0 = N.z;
    const pace = (k: number) => { const p = M[Math.max(0, k - 1)], q = M[Math.min(M.length - 1, k + 1)], s = Math.max(0.2, (q.t - p.t) / 1000); return p === q ? [0, 0, 0] : [(q.x - p.x) / s, (q.y - p.y) / s, (q.z - p.z) / s]; };
    if (b && t >= a.t) {
      const s = (b.t - a.t) / 1000, k = (t - a.t) / (b.t - a.t), A = pace(i), B = pace(i + 1), k2 = k * k, k3 = k2 * k, on = (p: number, q: number, u: number, w: number) => (2 * k3 - 3 * k2 + 1) * p + (k3 - 2 * k2 + k) * s * u + (3 * k2 - 2 * k3) * q + (k3 - k2) * s * w, still = Math.hypot(b.x - a.x, b.z - a.z) < 0.3;
      N.x = still ? a.x + (b.x - a.x) * k : on(a.x, b.x, A[0], B[0]); N.y = still ? a.y + (b.y - a.y) * k : on(a.y, b.y, A[1], B[1]); N.z = still ? a.z + (b.z - a.z) * k : on(a.z, b.z, A[2], B[2]); N.h = a.h + turn(b.h - a.h) * k; N.r = a.r + (b.r - a.r) * k; N.v = Math.hypot(b.x - a.x, b.z - a.z) / s; N.vy = (b.y - a.y) / s;
    } else { // news is late: carry on the same way for a moment, then stand still
      const A = pace(i), e = Math.max(0, Math.min(AHEAD, t - a.t)) / 1000, go = t - a.t < AHEAD && t >= a.t; N.x = a.x + A[0] * e; N.y = a.y + A[1] * e; N.z = a.z + A[2] * e; N.h = a.h; N.r = a.r; N.v = go ? Math.hypot(A[0], A[2]) : 0; N.vy = go ? A[1] : 0;
    }
    if (dt > 0) { const d = Math.hypot(N.x - x0, N.z - z0); if (d < 5) this.walked += d; } return N;
  }
}
/** a game played on the same level by a room: s holds the seed and the level */
export type Row = { name: string; a: number; b: number; d: boolean };
export type Dare = { g: GameId; p: number; s: number; from: string; name: string; place: string; till: number; rows: Map<string, Row> };
export type Me = { id: string; token: string; name: string; room: string; at: number };
export type Store = { get(k: string): string | null; set(k: string, v: unknown): void };
type Sock = { readyState: number; send(s: string): void; close(): void; onopen: any; onmessage: any; onclose: any; onerror: any };
const KEY = 'billing-sky.v2.me', STAY = 6 * 3600e3;   // a room is joined again for six hours, so a new place or a reload does not lose it

export class Friends {
  me: Me; mates = new Map<string, Mate>(); state: 'off' | 'joining' | 'on' | 'lost' = 'off'; offer: Dare | null = null; dare: Dare | null = null;
  onChange: () => void = () => { }; onJoin: (m: Mate) => void = () => { }; onLeft: (m: Mate) => void = () => { }; onSign: (m: Mate, k: number) => void = () => { }; onDare: (d: Dare) => void = () => { }; onScore: () => void = () => { }; onNoName: () => void = () => { };
  private store: Store; private open: () => Sock; private clock: () => number; private ws: Sock | null = null; private hi = false; private tries = 0; private next = 0; private due = 0; private lag = Infinity; private signAt = -1e9; private mine: { a: number; b: number; d: boolean } | null = null; private told = ''; private scoreAt = 0; private asleep = 0; private first = true; private since = 0; private heard = 0;
  constructor(store: Store, open: () => Sock, clock: () => number = Date.now) {
    this.store = store; this.open = open; this.clock = clock; let m: any = null; try { m = JSON.parse(store.get(KEY) ?? 'null'); } catch { /* damaged: begin again */ }
    const ok = m && /^v2-[a-f0-9]{24}$/.test(m.id) && /^[a-f0-9]{32,}$/.test(m.token); this.me = { id: ok ? m.id : 'v2-' + hex(12), token: ok ? m.token : hex(24), name: ok && typeof m.name === 'string' ? tidyName(m.name) : '', room: ok ? tidy(m.room) : '', at: ok && Number.isFinite(m.at) ? m.at : 0 };
    if (this.me.room && (clock() - this.me.at > STAY || !this.me.name)) this.me.room = '';
  }
  private keep() { this.store.set(KEY, this.me); }
  get room() { return this.me.room; }
  get list() { return [...this.mates.values()].sort((a, b) => a.name.localeCompare(b.name) || (a.id < b.id ? -1 : 1)); }
  join(code: string, name: string): boolean { const c = tidy(code), n = tidyName(name); if (!c || n.length < 2) return false; const same = c === this.me.room && n === this.me.name; Object.assign(this.me, { room: c, name: n, at: this.clock() }); this.keep(); if (same && this.ws) return true; this.shut(); this.first = true; this.since = this.clock(); this.tries = this.next = 0; this.state = 'joining'; this.onChange(); return true; }
  leave() { this.me.room = ''; this.keep(); this.shut(); this.state = 'off'; this.offer = this.dare = null; this.onChange(); }
  /** the page is closing or asleep: tell the others at once */
  private shut() { const w = this.ws; this.ws = null; this.hi = false; this.mates.clear(); this.lag = Infinity; if (w) { w.onopen = w.onmessage = w.onclose = w.onerror = null; try { if (w.readyState === 1) w.send('{"t":"bye"}'); w.close(); } catch { /* already gone */ } } }
  bye() { this.shut(); }
  private send(o: object) { if (this.ws?.readyState !== 1) return false; this.ws.send(JSON.stringify(o)); return true; }
  private connect() {
    let w: Sock; this.next = this.clock() + 15000; this.heard = this.clock(); try { w = this.open(); } catch { return; } this.ws = w; const lost = () => { if (this.ws !== w) return; this.ws = null; this.hi = false; this.state = 'lost'; this.next = this.clock() + Math.min(30000, 2000 * 2 ** this.tries++); this.onChange(); };
    w.onopen = () => this.send({ t: 'hello', id: this.me.id, token: this.me.token, name: this.me.name }); w.onclose = lost; w.onerror = () => { }; w.onmessage = (e: { data: string }) => { let m; try { m = JSON.parse(e.data); } catch { return; } if (m && typeof m === 'object') this.hear(m); };
  }
  /** call a few times a second. pose is only asked for when it is time to send */
  tick(pose: () => Pose, hidden = false) {
    const t = this.clock(); if (!this.me.room) return; if (hidden) { this.asleep ||= t; if (t - this.asleep > 180000) { if (this.ws) { this.shut(); this.state = 'lost'; this.onChange(); } return; } } else { if (this.asleep && !this.ws) this.next = 0; this.asleep = 0; }
    if (!this.ws) { if (t >= this.next) this.connect(); return; } if (t - this.heard > 20000) { this.shut(); this.state = 'lost'; this.next = t; this.onChange(); return; }   // a line that went dead without saying so
    if (!this.hi) return; if (t >= this.due) {
      const p = pose(), f = (n: number, k: number) => Math.round(n * k) / k; if (this.send({ t: 'pos', w: 'v2:' + p.place, x: f(p.x, 10), y: f(p.y, 10), z: f(p.z, 10), h: f(turn(p.h), 1000), r: f(p.r, 1000), m: hidden ? 8 + p.wing / 10 : DOING.indexOf(p.doing) + p.wing / 10, room: this.me.room }))
        // often only when someone is there to see it: less data, less battery
        this.due = t + (hidden ? 8000 : this.list.some(m => m.place === p.place && m.doing !== 'away') ? 1000 : this.mates.size ? 2000 : 3000);
      if (t - this.me.at > 600000) { this.me.at = t; this.keep(); }
    }
    this.sendScore(t);
  }
  /** the server's time that friends are drawn at */
  get shown() { return this.clock() - (this.lag < Infinity ? this.lag : 0) - LAG; }
  private hear(m: any) {
    const t = this.clock(); this.heard = t; if (m.t === 'welcome') { this.hi = true; this.tries = 0; this.due = 0; this.state = 'on'; if (m.nameNo) { this.me.name = 'Pilot'; this.keep(); this.onNoName(); } this.onChange(); }
    else if (m.t === 'error') { if (!this.hi && this.tries++ < 1) { this.me.id = 'v2-' + hex(12); this.me.token = hex(24); this.keep(); this.shut(); this.next = 0; } }   // someone else holds this id: take a new one, once
    else if (m.t === 'snap' && Array.isArray(m.pilots)) this.snap(m.pilots, t);
    else if (m.t === 'sig') { const q = this.mates.get(m.id); if (q && Number.isInteger(m.k) && m.k >= 0 && m.k < SIGNS.length) { q.sign = m.k; q.signTill = t + 8000; this.onSign(q, m.k); } }
    else if (m.t === 'khel') this.khel(m, t); else if (m.t === 'khelNo') this.told = '';
  }
  private snap(l: any[], t: number) {
    const seen = new Set<string>(); let news = false;
    for (const p of l) { const w = PLACE.exec(String(p?.w ?? p?.world ?? '')); if (!p || p.mate !== 1 || !w || typeof p.id !== 'string' || ![p.x, p.y, p.z, p.h, p.r, p.m, p.t].every(Number.isFinite)) continue; seen.add(p.id);
      let q = this.mates.get(p.id); const born = !q; if (!q) this.mates.set(p.id, q = new Mate(p.id)); const was = q.name + q.place + q.doing; q.name = tidyName(String(p.name ?? '')) || 'Pilot'; const k = Math.floor(p.m + 1e-6);
      if (q.add({ t: p.t, x: p.x, y: p.y, z: p.z, h: p.h, r: p.r, n: 0 }, w[1])) { q.doing = DOING[k] ?? 'away'; q.wing = Math.min(9, Math.round((p.m - k) * 10)); const lag = t - p.t; this.lag = lag < this.lag ? lag : this.lag + (lag - this.lag) * 0.01; } if (born) q.at(this.shown, 0);
      if (born || was !== q.name + q.place + q.doing) news = true; if (born && !(this.first && t - this.since < 6000)) this.onJoin(q); }
    for (const [id, q] of this.mates) if (!seen.has(id)) { this.mates.delete(id); news = true; this.onLeft(q); } if (l.length || t - this.since > 6000) this.first = false; if (news) this.onChange();
  }
  signal(k: number): boolean { const t = this.clock(); if (!this.hi || t - this.signAt < 1600) return false; this.signAt = t; return this.send({ t: 'sig', k }); }
  // ----- the same game for the whole room -----
  /** ask the room to play the same level as you */
  challenge(g: GameId, place: string, lvl: number): Dare { const s = Math.floor(Math.random() * 1e5) * 10 + Math.min(9, Math.max(0, lvl)), d: Dare = { g, p: placeNo(place), s, from: this.me.id, name: this.me.name, place, till: 0, rows: new Map() }; this.play(d); this.send({ t: 'khel', op: 'start', g: GAMES.indexOf(g), p: d.p, s }); this.scoreAt = this.clock(); return d; }
  /** play a level someone offered */
  play(d: Dare) { this.dare = d; this.offer = null; this.mine = null; this.told = ''; }
  end() { const d = this.dare, m = this.mine; if (d && m?.d && this.told !== m.a + '|' + m.b + '|true') this.owed = this.line(d, m); this.dare = null; this.mine = null; }   // the last score still goes out
  private owed: object | null = null; private line(d: Dare, m: { a: number; b: number; d: boolean }) { return { t: 'khel', op: 'score', g: GAMES.indexOf(d.g), p: d.p, s: d.s, a: m.a, b: m.b, d: m.d ? 1 : 0 }; }
  score(a: number, b: number, d: boolean) { const lim = (n: number) => Math.max(0, Math.min(99999, Math.round(n))); if (this.dare) this.mine = { a: lim(a), b: lim(b), d }; }
  private sendScore(t: number) { if (this.owed && t - this.scoreAt > 900) { this.send(this.owed); this.owed = null; this.scoreAt = t; return; } const d = this.dare, m = this.mine; if (!d || !m || t - this.scoreAt < 1500) return; const k = m.a + '|' + (m.d ? m.b : '') + '|' + m.d; if (k === this.told) return; if (this.send(this.line(d, m))) { this.told = k; this.scoreAt = t; } }
  private khel(m: any, t: number) {
    const g = GAMES[m.g], q = this.mates.get(m.id); if (!g || !q || !Number.isInteger(m.p) || !Number.isInteger(m.s)) return;
    if (m.op === 'start') { if (placeNo(q.place) !== m.p) return; this.offer = { g, p: m.p, s: m.s, from: q.id, name: q.name, place: q.place, till: t + 90000, rows: new Map() }; this.onDare(this.offer); }
    else if (m.op === 'score') for (const d of [this.dare, this.offer]) if (d && d.s === m.s && d.p === m.p && d.g === g && Number.isFinite(m.a) && Number.isFinite(m.b)) { d.rows.set(q.id, { name: q.name, a: m.a, b: m.b, d: m.d === 1 }); this.onScore(); }
  }
  /** everyone's score, best first: more is better, then less of the second number (balls, points against, seconds) */
  table(you: string): (Row & { me: boolean })[] { const d = this.dare; if (!d) return []; const l = [...d.rows.values()].map(r => ({ ...r, me: false })); if (this.mine) l.push({ name: you, ...this.mine, me: true }); return l.sort((x, y) => y.a - x.a || x.b - y.b); }
}
/** the two numbers a game is compared by */
export const marks = (g: any): [number, number] => { const id: GameId = g.g.id; return id === 'cricket' ? [g.n, g.ball] : id === 'kabaddi' ? [g.n, g.them] : id === 'sky' ? [g.hi, g.t] : [g.n, 0]; };
