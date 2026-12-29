// People near the landing fields: a hello, a small favour, then food, a word of their language, and a tune.
import { FIELD } from '../core/land.ts';
import type { Landing } from '../game/flight.ts';
import { india } from '../game/weather.ts';
import { FOLK, LOOKS, W, type Friend } from '../tales/folk.ts';
import { Cast } from '../world/cast.ts';
import { face } from '../ui/ui.ts';
import { btn, clock, dot, esc, icon, put, row, town, tx, type D, type Hooks, type Part } from './part.ts';
const LEVEL = [W.l0, W.l1, W.l2, W.l3];
export class Folk implements Part {
  readonly id = 'folk'; readonly icon = 'home' as const; readonly name = W.name; readonly about = W.about; private d: D; private X: Hooks; private cast: Cast | null = null; private f: Friend | null = null; spot: { x: number; y: number; z: number; h: number } | null = null; private at = 0; private part: 'hi' | 'ask' | 'wait' | 'thanks' | 'eat' | 'word' | 'song' | 'bye' = 'hi'; private near = false; private timers: number[] = []; private seen = false; private wave = 0;
  constructor(d: D, X: Hooks) { this.d = d; this.X = X; }
  private get S() { return this.d.save.more; }
  badge() { return `${icon.home}${FOLK.filter(f => (this.S.folk[f.id]?.n ?? 0) > 1).length}/${FOLK.length}`; }
  /** a dry level place near the field, once per visit to this part of the world */
  fresh() {
    if (this.f) return; const f = FOLK.find(q => q.place === this.d.here); if (!f) return; const a = Math.atan2(this.d.L.height(FIELD.x + 40, FIELD.z) - this.d.L.height(FIELD.x - 40, FIELD.z), 5), q = this.d.G.open(FIELD.x + Math.cos(a) * 30, FIELD.z + 24, 0, 160, 5, 2.5); if (!q) return; this.f = f; const y = this.d.G.top(q[0], q[1]); this.spot = { x: q[0], y, z: q[1], h: Math.atan2(FIELD.x - q[0], FIELD.z - q[1]) }; this.cast = new Cast(this.d.L, LOOKS); this.cast.update(null, this.d.cam.position, 0, 0); this.d.scene.add(this.cast.group);
  }
  get tool() { return this.near && this.f ? { t: put(W.hello, { n: tx(this.f.look.name) }), i: 'talk' as const } : null; }
  press() { if (!this.tool || !this.f) return false; this.meet(this.f); return true; }
  update(time: number, dt: number) {
    const s = this.spot, { p, cam } = this.d; if (!s || !this.f || !this.cast) return; const d = Math.hypot(p.x - s.x, p.z - s.z), show = Math.hypot(cam.position.x - s.x, cam.position.z - s.z) < 500 && !this.d.busy(); this.cast.group.visible = show; this.near = this.d.live() && p.mode === 'walk' && d < 6 && !this.d.ride(); this.wave += ((d < 26 && d > 5 ? 1 : 0) - this.wave) * Math.min(1, dt * 4); if (show) { if (d < 26) { const to = Math.atan2(p.x - s.x, p.z - s.z); s.h += Math.atan2(Math.sin(to - s.h), Math.cos(to - s.h)) * Math.min(1, dt * 4); } this.cast.stand(this.f.id, s.x, s.y, s.z, s.h, time, this.wave); }
    if (this.f && this.S.favour?.who === this.f.id && !this.S.favour.n && p.mode === 'fly' && this.d.live()) { const [k, n] = this.need(this.f); if (k === 'sight') { for (const q of this.d.L.site?.places ?? [this.d.gompa]) if (Math.hypot(q.x - p.x, q.z - p.z) < 450) this.seen = true; if (this.seen) this.finish(); } else if (k === 'flowers' && this.d.quest.flowers.filter(q => q.got).length >= n) this.finish(); else if (k === 'time' && p.time >= n) this.finish(); }
  }
  private need(f: Friend) { return f.ask[Math.min(2, Math.max(0, (this.S.folk[f.id]?.n ?? 1) - 1))]; }
  private finish() { const v = this.S.favour, f = this.f; if (!v || v.n || !f) return; v.n = 1; this.d.keep(); this.d.sound.bells(659, 880); this.d.ui.toast(put(W.done, { n: tx(f.look.name) }), icon.check); }
  launched() { this.seen = false; }
  landed(l: Landing) { const f = this.f; if (f && this.S.favour?.who === f.id && !this.S.favour.n) { const [k, n] = this.need(f); if (k === 'near' && l.dist <= n) this.finish(); } return false; }
  private meet(f: Friend) {
    const R = this.S.folk, day = india(new Date()).day, r = R[f.id]; this.part = 'hi'; this.at = r ? day - r.day : -1; if (!r) { R[f.id] = { n: 1, day }; this.d.quest.earn(20); } else r.day = day; if (this.S.favour?.who === f.id) this.part = this.S.favour.n ? 'thanks' : 'wait'; this.d.keep(); this.d.sound.beep('tap', 2); this.X.page('folk:' + f.id);
  }
  private tune(f: Friend) { this.quiet(); f.song.forEach((n, i) => this.timers.push(window.setTimeout(() => this.d.sound.key(n), i * 330))); }
  private quiet() { for (const t of this.timers) clearTimeout(t); this.timers = []; }
  hidden() { this.quiet(); }
  act(v: string) {
    const f = this.f; if (v.startsWith('go ')) { const id = v.slice(3), q = FOLK.find(x => x.id === id); if (q && this.X.go(q.place, 'folk ' + id)) this.run(); return; } if (!f) return; const r = this.S.folk[f.id];
    if (v === 'next') { const lv = r?.n ?? 1; this.part = this.part === 'hi' ? lv >= 4 ? 'eat' : 'ask' : this.part === 'thanks' ? lv === 2 ? 'eat' : lv === 3 ? 'word' : 'song' : this.part === 'eat' && lv >= 4 ? 'word' : this.part === 'word' && lv >= 4 ? 'song' : 'bye'; if (this.part === 'song') this.tune(f); this.X.page('folk:' + f.id); }
    else if (v === 'yes') { this.S.favour = { who: f.id, n: 0 }; this.seen = false; this.d.keep(); this.part = 'wait'; this.X.page('folk:' + f.id); } else if (v === 'up') { this.d.begin(); } else if (v === 'play') this.tune(f); else if (v === 'bye') this.X.resume();
    else if (v === 'give') { if (this.S.favour?.who !== f.id || !this.S.favour.n || !r) return; this.S.favour = null; r.n = Math.min(4, r.n + 1); this.d.quest.earn(50); this.d.keep(); this.d.sound.bells(523, 659, 784); this.act('next'); }
  }
  /** puts you on the grass a few steps away */
  run() { this.fresh(); const s = this.spot; if (!s) { this.X.page('folk'); return; } this.d.onFoot(); const q = this.d.G.open(s.x, s.z, 9, 30, 2, 3) ?? [s.x + 9, s.z]; this.d.put(q[0], q[1], Math.atan2(s.x - q[0], s.z - q[1]) + 0.42); this.d.ui.toast(put(W.hello, { n: tx(this.f!.look.name) }), icon.talk); }
  title(a: string) { const f = FOLK.find(q => q.id === a); return f ? tx(f.look.name) : tx(W.name); }
  html(a: string): string {
    const f = FOLK.find(q => q.id === a); if (f && f === this.f) {
      const box = (t: string) => `<div class="convo">${face(f.look)}<div><b>${tx(f.look.name)}</b><p>${esc(t)}</p></div></div>`, r = this.S.folk[f.id], lv = r?.n ?? 1, n = this.need(f), p = this.part, nx = btn('folk next', tx(W.next), 'main');
      if (p === 'hi') return `<section class="duo">${box(this.at < 0 ? tx(f.hi) : `${f.word}! ${tx(this.at > 6 ? W.long : W.back)}`)}<p class="word"><b>${f.word}</b><br>${put(W.means, { l: tx(f.lang), m: tx(f.mean) })}</p>${nx}</section>`;
      if (p === 'ask') return `<section class="duo">${box(tx(n[2]))}${btn('folk yes', tx(W.yes), 'main', icon.check)}${btn('folk bye', tx(W.bye))}</section>`;
      if (p === 'wait') { const got = n[0] === 'flowers' ? put(W.pr, { a: Math.min(n[1], this.d.quest.flowers.filter(q => q.got).length), b: n[1] }) : n[0] === 'time' ? clock(n[1]) : ''; return `<section class="duo">${box(tx(n[2]))}${got ? `<p class="note">${put(W.wait, { t: got })}</p>` : ''}${btn('folk up', tx(W.up), 'main', icon.wing)}${btn('folk bye', tx(W.bye))}</section>`; }
      if (p === 'thanks') return `<section class="duo">${box(tx(W.did))}<p class="total">${icon.star}<b>+50</b></p>${btn('folk give', tx(W.next), 'main')}</section>`;
      if (p === 'eat') return `<section class="duo">${box(tx(W.eat))}<p class="word">${tx(f.food)}</p>${nx}</section>`; if (p === 'word') return `<section class="duo">${box(tx(W.word))}<p class="word"><b>${tx(f.say)}</b><br>${tx(f.sayS)}</p>${nx}</section>`;
      if (p === 'song') return `<section class="duo">${box(tx(W.song))}${btn('folk play', tx(W.play), '', icon.note)}${nx}</section>`; return `<section class="duo">${box(tx(f.bye))}<p class="note">${tx(LEVEL[Math.min(3, lv - 1)])}</p>${btn('folk bye', tx(W.bye), 'main')}</section>`;
    }
    return `<section><p class="note">${tx(W.how)}</p><ol>${FOLK.map(q => { const r = this.S.folk[q.id], fav = this.S.favour?.who === q.id; return row({ cls: r && r.n > 1 ? 'done' : '', ic: r && r.n > 1 ? icon.check : icon.talk, t: tx(q.look.name) + (r ? ` <em>${tx(LEVEL[Math.min(3, r.n - 1)])}</em>` : ''), s: `${esc(this.town(q.place))}${dot()} ${fav ? tx(this.need(q)[2]) : r ? `${q.word}: ${tx(q.mean)}` : tx(W.new)}`, end: `<button class="btn${r ? '' : ' go'}" data-do="more" data-v="folk go ${q.id}">${q.place === this.d.here ? tx(W.walk) : put(W.go, { n: esc(this.town(q.place)) })}</button>` }); }).join('')}</ol></section>`;
  }
  private town(id: string) { return town(this.d, id); }
}
