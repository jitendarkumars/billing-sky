// The birds of the place you are in: they fly in the world all the time, and the notebook remembers whom you have met.
import { BIRDS, birdsNow, Flock, SEEN, type BirdId } from '../game/birds.ts';
import { BIRD, FEEL, W } from '../tales/birds.ts';
import { FlockView } from '../world/flock.ts';
import { btn, dot, icon, put, row, tx, type D, type Hooks, type Part } from './part.ts';

const PLACE: Record<string, [string, string]> = { bir: ['Bir', 'बीड़'], 'red-fort': ['Red Fort', 'लाल क़िला'], 'goa-beaches': ['Goa', 'गोवा'], 'andaman-islands': ['Andaman', 'अंडमान'], 'jaisalmer-fort': ['Jaisalmer', 'जैसलमेर'], 'loktak-lake': ['Loktak Lake', 'लोकटक झील'], 'rann-of-kutch': ['Kutch', 'कच्छ'] };
export class Birds implements Part {
  readonly id = 'birds'; readonly icon = 'bird' as const; readonly name = W.name; readonly about = W.about; flocks: { f: Flock; v: FlockView }[] = []; private d: D; private X: Hooks; private key = ''; private paid = new Set<BirdId>(); private wait = 0;
  /** hidden while something else needs your eyes */
  shy = false;
  constructor(d: D, X: Hooks) { this.d = d; this.X = X; }
  private get S() { return this.d.save.more.birds; }
  badge() { return `${icon.bird}${this.S.friends.length}/${BIRDS.length}`; }
  /** the right birds for the season, the weather and the hour */
  private settle() {
    const w = this.X.now(), l = birdsNow(this.X.spot, w.season, w.kind, w.hour), key = l.map(b => b.id).join(); if (key === this.key) return; this.key = key; for (const q of this.flocks) q.v.close();
    this.flocks = l.map(s => { const f = new Flock(s, this.d.L, this.d.air), v = new FlockView(f); this.X.air.add(v.mesh); f.onTrust = () => this.trusted(s.id); f.onScare = () => { if (this.X.free()) this.d.sound.beep('bad'); }; return { f, v }; });
  }
  private trusted(id: BirdId) { const n = { n: tx(BIRD[id].n) }, first = !this.S.friends.includes(id); if (first) this.S.friends.push(id); this.meet(id, true); if (first || !this.paid.has(id)) { this.paid.add(id); this.d.quest.earn(first ? 60 : 10); } this.d.keep(); this.d.ui.toast(first && this.S.friends.length === BIRDS.length ? tx(W.all) : put(W.trust, n) + ` +${first ? 60 : 10}`, icon.bird); this.d.sound.bells(659, 784, 988, 1319); }
  private meet(id: BirdId, quiet = false) { if (this.S.seen.includes(id)) return; this.S.seen.push(id); this.d.quest.earn(20); this.d.keep(); if (!quiet) { this.d.ui.toast(put(W.saw, { n: tx(BIRD[id].n) }) + ' +20', icon.bird); this.d.sound.bells(784, 988); } }
  fresh() { this.settle(); for (const q of this.flocks) q.f.place(); }
  update(time: number, dt: number) {
    if ((this.wait -= dt) <= 0) { this.wait = 1; this.settle(); } const { p, ui } = this.d, fly = this.d.live() && p.mode === 'fly' && !this.d.busy() && !this.d.ride(), free = fly && this.X.free(); let best: Flock | null = null;
    for (const { f, v } of this.flocks) { f.tick(Math.min(dt, 0.05), free ? p : null); v.update(time, dt); if (free && f.near < SEEN && !(f.feel === 'far')) { if (!best || f.near < best.near) best = f; if (f.near < SEEN * 0.8) this.meet(f.s.id); } }
    const k = best && best.feel !== 'far' && !this.shy ? best.feel : null; ui.flock(k && best ? { n: tx(BIRD[best.s.id].n), t: tx(FEEL[k]), p: best.trust, k } : null);
  }
  act(v: string) { if (v === 'fly') { this.d.begin(); return; } this.X.go(v, 'birds'); }
  run() { this.d.begin(); }
  html(): string {
    const S = this.S, here = this.flocks.map(q => q.f.s.id), line = (id: BirdId, end = '') => { const b = BIRD[id], met = S.seen.includes(id), fr = S.friends.includes(id); return row({ cls: fr ? 'done' : '', ic: fr ? icon.check : icon.bird, t: tx(b.n), s: `<span class="${fr ? 'ok' : ''}">${tx(fr ? W.friend : met ? W.met : W.unseen)}</span>${dot()} ${tx(b.where)}${met ? `<br>${tx(b.fact)}` : ''}`, end }); };
    return `<section><p class="note">${tx(W.how)}</p><h3>${tx(W.here)}</h3>${here.length ? `<ol>${here.map(i => line(i)).join('')}</ol>${btn('birds fly', tx(W.fly), 'main', icon.wing)}` : `<p class="note">${tx(W.none)}</p>`}</section><section><h3>${tx(W.book)}</h3><ol>${BIRDS.filter(b => !here.includes(b.id)).map(b => line(b.id, b.best === this.d.here || !PLACE[b.best] ? '' : btn('birds ' + b.best, put(W.go, { n: tx(PLACE[b.best]) })))).join('')}</ol><p class="note">${tx(W.care)}</p></section>`;
  }
}
