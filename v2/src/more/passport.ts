// The passport's pages: a stamp for each place, drawn in code, by region, and where to go next.
import type { Landing } from '../game/flight.ts';
import { ALL, FIELD_HIT, LANDED, mark, nextPlaces, rank, REGIONS, regionOf, SOFT } from '../game/passport.ts';
import { india } from '../game/weather.ts';
import { PASS as W, RANK, REGION } from '../tales/outing.ts';
import { BIR, loadAtlas, type Spot } from '../ui/atlas.ts';
import { esc, icon, put, row, town, tx, type D, type Hooks, type Part } from './part.ts';
const INK = ['#f0708c', '#62b0ec', '#6cc07c', '#f0a04a', '#c08be0', '#4fc3c9'];
const PIC: Record<string, keyof typeof icon> = { hills: 'snow', water: 'shikara', holy: 'diya', plain: 'leaf' };
export class PassportPart implements Part {
  readonly id = 'passport'; readonly icon = 'stamp' as const; readonly name = W.name; readonly about = W.about; spots: Spot[] = []; private d: D; private bad = false;
  constructor(d: D, _: Hooks) { this.d = d; }
  private get S() { return this.d.save.more.pass; }
  private get n() { return Object.keys(this.S).length; }
  badge() { return `${icon.check}${this.n}${this.spots.length ? '/' + this.spots.length : ''}`; }
  private sights() { const s = this.d.L.site, sv = this.d.save; return s ? (sv.seen[s.id]?.length ?? 0) >= s.places.length : sv.found.length >= BIR.n; }
  landed(l: Landing) {
    const id = this.d.here, r = mark(this.S, id, india(new Date()).day, l, this.sights()); this.d.keep(); if (!r.points) return false; this.d.quest.earn(r.points); const p = town(this.d, id); setTimeout(() => { this.d.ui.toast(put(r.full ? W.full : W.got, { p }) + ' +' + r.points, icon.stamp); this.d.sound.beep('great', 2); }, 600); return false;
  }
  shown() { if (this.spots.length || this.bad) return; loadAtlas().then(a => { this.spots = a.spots; this.redraw(); }).catch(() => { this.bad = true; this.redraw(); }); }
  private redraw() { if (document.querySelector('.m-passport')) this.d.ui.hubPage(); }
  act(v: string) { if (v.startsWith('go ')) { const s = this.spots.find(q => q.id === v.slice(3)); if (s && s.id !== this.d.here) this.d.travel(s.id, s.name); } }
  private seal(s: Spot, i: number) {
    const q = this.S[s.id], m = q?.m ?? 0, c = INK[(s.name.length + i) % INK.length], dots = [LANDED, SOFT, FIELD_HIT, ALL].map((b, k) => `<circle cx="${29 + k * 14}" cy="80" r="4" fill="${m & b ? c : 'none'}" stroke="${c}" stroke-width="2"/>`).join(''), day = q?.day ? new Date(q.day * 864e5).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit', timeZone: 'UTC' }) : '', here = s.id === this.d.here;
    return `<button class="seal${q ? ' got' : ''}${here ? ' here' : ''}" data-do="more" data-v="passport go ${s.id}" ${here ? 'disabled' : ''} style="--c:${c};--r:${(i * 37 % 9) - 4}deg"><svg viewBox="0 0 100 100" aria-hidden="true">${q ? `<circle cx="50" cy="50" r="46" fill="none" stroke="${c}" stroke-width="3"${m === 15 ? '' : ' stroke-dasharray="7 4"'}/><circle cx="50" cy="50" r="40" fill="${c}" opacity="${m === 15 ? 0.2 : 0.07}"/><text x="50" y="21" text-anchor="middle" font-size="9.5" font-weight="700" fill="#f6f1e6">${day}</text>${dots}` : '<circle cx="50" cy="50" r="45" fill="none" stroke="#7d8f8a" stroke-width="2" stroke-dasharray="3 6"/>'}</svg><i>${icon[PIC[s.k] ?? 'pin']}</i><b>${esc(town(this.d, s.id))}</b></button>`;
  }
  title() { return tx(W.name); }
  html(): string {
    const m = this.S[this.d.here]?.m ?? 0, bit = (b: number, t: string) => `<span class="${m & b ? 'y' : ''}">${icon[m & b ? 'check' : 'close']}${t}</span>`, top = `<section><p class="lead">${tx(RANK[rank(this.n)])}</p><p class="note">${tx(W.how)}</p><h3>${tx(W.here)}: ${esc(town(this.d, this.d.here))}</h3><p class="bits">${bit(LANDED, tx(W.land))}${bit(SOFT, tx(W.soft))}${bit(FIELD_HIT, tx(W.field))}${bit(ALL, tx(W.all))}</p>${m ? '' : `<p class="note">${tx(W.empty)}</p>`}</section>`;
    if (!this.spots.length) return top + `<p class="note">${tx(this.bad ? W.fail : W.load)}</p>`; const near = nextPlaces(this.spots, this.d.here, this.S);
    return `${top}<section><h3>${tx(W.next)}</h3>${near.length ? `<ol>${near.map(q => row({ ic: icon.pin, t: esc(town(this.d, q.id)), s: put(W.km, { n: q.km }), end: `<button class="btn go" data-do="more" data-v="passport go ${q.id}">${tx(W.go)}</button>` })).join('')}</ol>` : `<p class="note">${tx(W.done)}</p>`}</section>` + REGIONS.map(r => { const l = this.spots.filter(s => regionOf({ id: s.id, lat: s.lat, lon: s.lon, high: s.h }) === r); return `<section><h3>${tx(REGION[r])} <em>${l.filter(s => this.S[s.id]).length}/${l.length}</em></h3><div class="seals">${l.map((s, i) => this.seal(s, i)).join('')}</div></section>`; }).join('');
  }
}
