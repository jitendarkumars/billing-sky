// Today's flight: one place, one aim, and the real sky of that place at noon today.
import type { Landing } from '../game/flight.ts';
import { readReply } from '../game/live.ts';
import { AIMS, fairAim, keepDay, noonOf, noonUrl, starsFor, streakNow, todays, type Aim, type Day } from '../game/today.ts';
import type { Real } from '../game/live.ts';
import { skyNow, AUTO } from '../game/weather.ts';
import type { T2 } from '../tales/types.ts';
import { AIM, W } from '../tales/today.ts';
import { btn, clock, esc, icon, metres, num, put, stars, tx, type D, type Hooks, type Part } from './part.ts';
import { say, type Words } from '../ui/text.ts';

export class Today implements Part {
  readonly id = 'today'; readonly icon = 'today' as const; readonly name = W.name; readonly about = W.about; on = false; day: Day = todays(new Date()); aim: Aim = 'flowers'; real: Real | null = null; private d: D; private X: Hooks; private flowers = 0; private seen = 0; private wait = false; private got: { value: number; points: number; stars: number; better: boolean } | null = null; private from: [number, number] = [0, 0]; private far = 0; private note = ''; private asked = 0;
  constructor(d: D, X: Hooks) { this.d = d; this.X = X; }
  private get S() { return this.d.save.more.today; }
  badge() { const n = streakNow(this.S, todays(new Date()).day); return n ? `${icon.today}${n}` : ''; }
  private where() { return this.day.place === 'bir' ? tx(W.bir) : this.d.ui.names.get(this.day.place) ?? this.day.place.replace(/-/g, ' ').replace(/\b[a-z]/g, c => c.toUpperCase()); }
  private word(a: Aim, v: number) { return a === 'time' ? clock(v) : a === 'gain' ? num(v) + (metres(0).replace(/^\d+/, '')) : a === 'near' || a === 'far' ? metres(v) : String(v); }
  private goal(a: Aim) { return put(AIM[a].t, { a: this.word(a, AIMS[a][0]), b: this.word(a, AIMS[a][1]), c: this.word(a, AIMS[a][2]) }); }
  act(v: string) { if (v === 'start') void this.run(); else if (v === 'share') void this.send(); else if (v === 'on') this.X.resume(); }
  async run() {
    this.day = todays(new Date()); if (this.wait || !this.X.go(this.day.place, 'today')) return; this.wait = true; this.X.only(this); this.d.live(false); const s = this.X.spot;
    if (!this.real || this.asked !== this.day.day) { this.real = null; try { const r = await fetch(noonUrl(s.lat, s.lon, this.day.day), { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(5000) }); if (r.ok) { this.real = readReply(noonOf(await r.json()), s.id, Date.now()); this.asked = this.day.day; } } catch (e) { console.info('no weather for today', e); } }
    this.wait = false; const usual = skyNow(s, AUTO, new Date()), kind = this.real?.kind ?? usual.kind; this.aim = fairAim(this.day.aim, kind); this.on = true; this.X.lend({ season: usual.season, kind, hour: 'day' }); this.d.begin(); this.fresh();
    this.d.ui.toast(this.real ? put(W.sky, { k: say(('wk_' + kind) as Words), t: this.real.temp }) : tx(W.nosky), icon[kind === 'snow' ? 'flakes' : kind]);
  }
  fresh() { if (!this.on) return; const p = this.d.p; this.flowers = this.far = 0; this.from = [p.x, p.z]; this.seen = 0; this.got = null; this.near = new Set(); this.note = ''; }
  private near = new Set<number>();
  value(): number { const p = this.d.p; return this.aim === 'flowers' ? this.flowers : this.aim === 'gain' ? Math.max(0, Math.round(p.gain)) : this.aim === 'time' ? Math.floor(p.time) : this.aim === 'sights' ? this.seen : Math.round(this.far); }
  update() {
    if (!this.on || !this.d.live() || this.d.busy()) return; const { p, ui, quest, L } = this.d, a = this.aim; if (p.mode === 'fly') { this.flowers = quest.flowers.filter(f => f.got).length; this.far = Math.max(this.far, Math.hypot(p.x - this.from[0], p.z - this.from[1])); if (a === 'sights') { const l = L.site?.places ?? [quest.gompa]; l.forEach((s, i) => { if (Math.hypot(s.x - p.x, s.z - p.z) < 450) this.near.add(i); }); this.seen = this.near.size; } }
    if (p.mode === 'crash' || p.mode === 'walk') return; const v = this.value(), n = a === 'near' ? 0 : starsFor(a, v), next = AIMS[a][Math.min(2, n)], low = n ? AIMS[a][n - 1] : 0;
    ui.drill({ t: tx(W.name), s: a === 'near' ? this.goal(a) : n >= 3 ? tx(W.full) : `${put(AIM[a].s as T2, { n: this.word(a, v), m: this.word(a, next) })}`, i: AIM[a].i, n, of: 3, part: a === 'near' ? 0 : n >= 3 ? 1 : Math.max(0, Math.min(1, (v - low) / (next - low))) });
  }
  landed(l: Landing) { if (!this.on) return false; const v = this.aim === 'near' ? Math.round(l.dist) : this.value(), r = keepDay(this.S, this.day, this.aim, v); if (r.points) this.d.quest.earn(r.points); this.got = { value: v, ...r }; this.d.keep(); setTimeout(() => { if (!this.on || this.d.p.mode !== 'walk') return; this.d.ui.drill(null); if (r.stars) this.d.sound.bells(523, 659, 784, 1047); this.X.page('today:done'); }, 1100); return true; }
  stop() { if (!this.on) return; this.on = false; this.X.lend(null); this.d.ui.drill(null); this.X.stop(); }
  private async send() { const s = this.S, r = await this.X.share(put(W.share, { p: this.where(), s: '★'.repeat(s.stars) + '☆'.repeat(3 - s.stars), v: this.word(this.aim, s.value), g: tx(AIM[this.aim].t).split(':')[0] }), '?more=today'); this.note = r === 'copied' ? tx(W.copied) : ''; if (this.d.ui.panel === 'more') this.d.ui.show('more'); }
  title(a: string) { return a === 'done' && this.got ? tx(this.got.stars ? W.good : W.notyet) : tx(W.name); }
  html(a: string): string {
    const now = todays(new Date()), S = this.S, mine = S.day === now.day ? S : null, run = streakNow(S, now.day); if (!this.on) { this.day = now; this.aim = now.aim; }
    if (a === 'done' && this.got) { const g = this.got; return `<section class="won">${stars(g.stars)}<p class="lead">${this.where()}. ${put(AIM[this.aim].r, { n: this.word(this.aim, g.value) })}</p>${g.points ? `<p class="total">${icon.star}<b>+${g.points}</b> ${say('points')}</p>` : ''}${g.stars < 3 ? `<p class="note">${this.goal(this.aim)}</p>` : ''}<p class="note">${put(W.streak, { n: run })}</p>${btn('today start', tx(g.stars < 3 ? W.again : W.better), 'main', icon.wing)}${S.stars ? btn('today share', this.note || tx(W.tell), '', icon.share) : ''}${btn('stop', tx(W.done))}</section>`; }
    return `<section><p class="big2">${icon.pin}<b>${esc(this.where())}</b></p><p class="lead">${this.goal(this.aim)}</p>${mine && mine.stars ? `<p class="total">${stars(mine.stars)}<b class="w">${this.word(this.aim, mine.value)}</b></p>` : ''}<p class="note">${put(W.streak, { n: run })} ${tx(W.same)}</p>${btn('today start', this.day.place === this.d.here ? tx(mine?.stars ? W.better : W.start) : put(W.go, { n: esc(this.where()) }), 'main', icon.wing)}${mine?.stars ? btn('today share', this.note || tx(W.tell), '', icon.share) : ''}<p class="note">${tx(W.from)}</p></section>`;
  }
}
