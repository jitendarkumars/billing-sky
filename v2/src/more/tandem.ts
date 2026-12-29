// A tandem flight in the world: a guest in front of you, their wishes, and how they feel.
import type { Landing } from '../game/flight.ts';
import { GUESTS, pickSight, Tandem, type GuestId, type Wish } from '../game/tandem.ts';
import { GUEST, TANDEM as W, WISH } from '../tales/outing.ts';
import { WORSHIP } from '../tales/towns.ts';
import { PilotView } from '../world/pilot.ts';
import { btn, esc, getLang, icon, put, row, stars, tx, type D, type Hooks, type Icon, type Part } from './part.ts';
const PIC: Record<Wish, Icon> = { calm: 'wing', sight: 'eye', far: 'wing', climb: 'thermal', swing: 'wing', soft: 'target' };
export class TandemPart implements Part {
  readonly id = 'tandem'; readonly icon = 'duo' as const; readonly name = W.name; readonly about = W.about; on = false; T: Tandem | null = null; private d: D; private X: Hooks; private v: PilotView | null = null; private who: GuestId = 'kamla'; private end: { id: GuestId; r: ReturnType<Tandem['end']>; pts: number } | null = null; private over = false;
  constructor(d: D, X: Hooks) { this.d = d; this.X = X; }
  private get S() { return this.d.save.more.tandem; }
  badge() { const n = GUESTS.reduce((a, g) => a + (this.S[g.id] ?? 0), 0); return n ? `${icon.star}${n}/${GUESTS.length * 3}` : ''; }
  private get open() { return !WORSHIP.has(this.d.here); }
  act(v: string) { const [k, a] = v.split(' '); if (k === 'fly') this.run('fly ' + a); else if (k === 'bir' && this.X.go('bir', 'tandem')) this.run(''); }
  run(v: string) { const g = GUESTS.find(q => 'fly ' + q.id === v); if (!g || !this.open) { this.X.page('tandem'); return; } this.X.only(this); this.d.begin(); this.who = g.id; if (!this.v) { this.v = new PilotView([0xffffff, 0xffffff, 0xffffff], 0x2f7fc1); this.d.scene.add(this.v.group); } this.v.tint(g.coat); this.on = true; this.X.lend({ kind: 'clear', hour: 'day' }); this.make(); this.d.ui.toast(tx(W.run), icon.duo); }
  private make() { const T = this.T = new Tandem(this.who, pickSight(this.d.L)), n = tx(GUEST[this.who].n); this.over = false; T.onWish = (_, i) => { this.d.sound.beep('great', i % 5); this.d.ui.toast(put(W.thanks, { n }), icon.check); }; T.onWorry = () => { this.d.sound.beep('bad'); this.d.ui.toast(put(W.worry, { n }), icon.duo); }; }
  fresh() { if (this.on) this.make(); }
  private words(w: Wish) { return put(WISH[w], { s: this.T?.sight?.name ?? '' }); }
  private feel(e: number) { return tx(e >= 75 ? W.f3 : e >= 55 ? W.f2 : e >= 30 ? W.f1 : W.f0); }
  get target() { const T = this.T, p = this.d.p; if (!this.on || !T || p.mode !== 'fly') return null; if (T.wish === 'sight' && T.sight) return { x: T.sight.x, y: this.d.L.height(T.sight.x, T.sight.z) + 20, z: T.sight.z }; if (T.wish === 'climb') { const { q } = this.d.air.near(p.x, p.z); return { x: q.x, y: Math.max(p.y, q.base + 200), z: q.z }; } return null; }
  update(time: number, dt: number) {
    const T = this.T, { p, ui, cam } = this.d; if (!this.on || !T || !this.v) return; const v = this.v, live = this.d.live(); if (live && !this.over) T.tick(dt, p); const f = p.mode === 'fly' ? 0.86 : 0.74, g = v.group, close = Math.hypot(cam.position.x - p.x, cam.position.y - p.y - 1.6, cam.position.z - p.z) < 2.6;
    v.update({ ...p, x: p.x + Math.sin(p.heading) * f, y: p.y - (p.mode === 'fly' ? 0.12 : 0), z: p.z + Math.cos(p.heading) * f, agl: p.agl } as typeof p, dt, time, 0); g.children[1].visible = false; g.visible = !close && this.X.view.group.visible;
    if (live && !this.over && p.mode !== 'crash' && p.mode !== 'walk') ui.drill({ t: p.mode === 'ready' ? tx(GUEST[this.who].n) : this.words(T.wish), s: p.mode === 'ready' ? tx(W.run) : put(W.happy, { f: this.feel(T.ease) }), i: p.mode === 'ready' ? 'duo' : PIC[T.wish], n: T.at, of: T.wants.length, part: T.part(p) });
  }
  landed(l: Landing) {
    const T = this.T; if (!this.on || !T || this.over) return false; this.over = true; const r = T.end(l.soft), was = this.S[this.who] ?? 0, pts = 20 + Math.max(0, r.stars - was) * 40; if (r.stars > was) this.S[this.who] = r.stars; this.d.quest.earn(pts); this.d.keep(); this.end = { id: this.who, r, pts };
    setTimeout(() => { if (!this.on || this.T !== T) return; this.stop(); this.d.sound.bells(523, 659, 784); this.X.page('tandem:end'); }, 1200); return true;
  }
  crashed() { this.stop(); } left() { this.stop(); }
  stop() { if (!this.on) return; this.on = false; this.T = null; if (this.v) this.v.group.visible = false; this.X.lend(null); this.d.ui.drill(null); this.X.stop(); }
  title(a: string) { const e = this.end; return a === 'end' && e ? put([W.res1, W.res2, W.res3][e.r.stars - 1], { n: tx(GUEST[e.id].n) }) : tx(W.name); }
  html(a: string): string {
    const rule = `<section><h3>${tx(W.rule)}</h3><p class="note">${tx(W.why)}</p></section>`, e = this.end, ck = (ok: boolean, t: string, s = '') => row({ cls: ok ? 'done' : '', ic: ok ? icon.check : icon.close, t, s });
    if (a === 'end' && e) return `<section class="won">${stars(e.r.stars)}<ol>${ck(e.r.wishes >= e.r.of, tx(W.wishes), `${e.r.wishes}/${e.r.of}`)}${ck(e.r.soft, tx(W.soft))}${ck(e.r.happy, tx(W.calm))}</ol><p class="total">${icon.star}<b>+${e.pts}</b></p>${btn('open', tx(W.again), 'main', icon.duo).replace('data-v="open"', 'data-v="open tandem"')}</section>${rule}`;
    if (!this.open) return `<section><p class="lead">${tx(W.holy)}</p>${btn('tandem bir', tx(W.bir), 'main', icon.duo)}</section>${rule}`;
    const s = pickSight(this.d.L); return `<section><p class="note">${tx(W.how)}</p><h3>${tx(W.who)}</h3><ol>${GUESTS.map(g => row({ cls: this.S[g.id] ? 'done' : '', ic: icon.person, t: tx(GUEST[g.id].n), s: [tx(GUEST[g.id].s), ...g.wants.filter(w => w !== 'soft').map(w => w === 'sight' && !s ? tx(WISH.far) : put(WISH[w], { s: esc(s?.name ?? '') }))].join(getLang() === 'hi' ? '। ' : '. '), end: (this.S[g.id] ? stars(this.S[g.id]) : '') + `<button class="btn go" data-do="more" data-v="tandem fly ${g.id}">${tx(W.fly)}</button>` })).join('')}</ol></section>${rule}`;
  }
}
