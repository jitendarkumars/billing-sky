// The adventures: one list, one page for each, and the one that is going on now. Loaded a moment after the game has started.
import type { Landing } from '../game/flight.ts';
import type { Stage } from '../tell.ts';
import type { Hooks, Part } from './part.ts';
import { btn, icon, row, tx } from './part.ts';
import { Birds } from './birds.ts';
import { Today } from './today.ts';
import { Art } from './art.ts';
import { Course } from './course.ts';
import { TripPart } from './trip.ts';
import { RescuePart } from './rescue.ts';
import { Folk } from './folk.ts';
import { Food } from './food.ts';
import { KitePart } from './kite.ts';
import { Camp } from './camp.ts';
import { Diary } from './diary.ts';
import { RacePart } from './race.ts';
import { StarsPart } from './stars.ts';
import { SeedsPart } from './seeds.ts';
import { LookPart } from './look.ts';
import { WildPart } from './wild.ts';
import { TandemPart } from './tandem.ts';
import { HikePart } from './hike.ts';
import { PassportPart } from './passport.ts';

const W = { t: ['Adventures', 'रोमांच'], s: ['Things to do when you want more than a flight.', 'जब उड़ान से ज़्यादा कुछ करने का मन हो।'], all: ['All adventures', 'सारे रोमांच'], back: ['Back', 'वापस'], open: ['Open', 'खोलें'], stop: ['Stop this adventure', 'यह रोमांच रोकें'] } as const satisfies Record<string, readonly [string, string]>;
const w = (k: keyof typeof W) => tx(W[k] as unknown as [string, string]);
type Vec = { set(x: number, y: number, z: number): unknown };
export class Hub {
  parts: Part[]; page = ''; private d: Stage; private X: Hooks;
  constructor(d: Stage, X: Omit<Hooks, 'page' | 'close' | 'only' | 'stop' | 'record'>) {
    this.d = d; const H: Hooks = { ...X, page: id => { this.page = id; d.live(false); d.ui.hubPage(); }, close: () => { this.page = ''; d.ui.show('none'); d.live(true); }, only: p => { X.halt(); for (const q of this.parts) if (q !== p && q.on) q.stop?.(); }, stop: () => this.stop(), record: () => this.part<Diary>('diary')?.launched() }; this.X = H;
    this.parts = [new Birds(d, H), new Today(d, H), new PassportPart(d, H), new TandemPart(d, H), new HikePart(d, H), new WildPart(d, H), new LookPart(d, H), new RacePart(d, H), new Diary(d, H), new StarsPart(d, H), new SeedsPart(d, H), new Art(d, H), new Course(d, H), new TripPart(d, H), new RescuePart(d, H), new Folk(d, H), new Food(d, H), new KitePart(d, H), new Camp(d, H)];
  }
  part<T extends Part>(id: string) { return this.parts.find(p => p.id === id) as T | undefined; }
  get now(): Part | null { return this.parts.find(p => p.on) ?? null; }
  get on() { return !!this.now; }
  /** the list, or the page of one adventure */
  html(back: string, flags: string): string {
    const [id, ...a] = this.page.split(':'), p = this.part(id), arg = a.join(':'); if (p) return `<div class="sheet tales more m-${p.id}">${flags}<h2>${p.title?.(arg) ?? tx(p.name)}${p.badge ? `<em>${p.badge()}</em>` : ''}</h2><div class="list">${p.html(arg)}</div>${back}</div>`;
    return `<div class="sheet tales more">${flags}<h2>${w('t')}</h2><div class="list"><section><p class="note">${w('s')}</p>${this.now ? btn('stop', w('stop') + ': ' + tx(this.now.name), '', icon.close) : ''}<ol>${this.parts.map(p => row({ cls: p.on ? 'on' : '', ic: icon[p.icon], t: tx(p.name) + (p.badge ? ` <em>${p.badge()}</em>` : ''), s: tx(p.about), end: `<button class="btn go" data-do="more" data-v="open ${p.id}">${w('open')}</button>` })).join('')}</ol></section></div>${back}</div>`;
  }
  shown(e: HTMLElement) { const [id, ...a] = this.page.split(':'); for (const p of this.parts) p.hidden?.(); this.part(id)?.shown?.(e, a.join(':')); }
  hidden() { for (const p of this.parts) p.hidden?.(); }
  /** the back button inside a page goes to the list first */
  back(): boolean { if (!this.page) return false; this.page = ''; return true; }
  act(v: string) {
    if (v === 'stop') { this.stop(); this.settled(); return; } if (v.startsWith('open ')) { this.page = v.slice(5); this.d.ui.show('more'); return; }
    const i = v.indexOf(' '), p = this.part(v.slice(0, i)); p?.act?.(v.slice(i + 1));
  }
  run(token: string) { const i = token.indexOf(' '), p = this.part(i < 0 ? token : token.slice(0, i)); if (!p) return; if (p.run) p.run(i < 0 ? '' : token.slice(i + 1)); else this.X.page(p.id); }
  /** ends whatever is going on; what was reached stays saved */
  stop() { const was = this.on; for (const p of this.parts) if (p.on) p.stop?.(); return was; }
  /** the player went to something else: a game, a ride, a visit */
  leave() { for (const p of this.parts) p.left?.(); }
  settled: () => void = () => { };
  fresh() { for (const p of this.parts) p.fresh?.(); }
  launched() { for (const p of this.parts) p.launched?.(); }
  landed(l: Landing): boolean { let own = false; for (const p of this.parts) own = p.landed?.(l) || own; return own; }
  crashed() { for (const p of this.parts) p.crashed?.(); }
  press(): boolean { const n = this.now; return n ? !!n.press?.() : this.X.free() && this.parts.some(p => p.tool && p.press?.()); }
  /** the binoculars, unless something else is going on */
  glass() { const n = this.now, p = this.part<LookPart>('look')!; if (p.on || !n && this.X.free()) p.toggle(); }
  get still() { return !!this.now?.still; }
  get eyes() { return !!this.now?.eyes; }
  get drives() { return !!this.now?.drives; }
  get lens() { const n = this.now; return n?.still ? n.lens ?? 0 : 0; }
  pad(dt: number, i: { steer: number; go: number; brake: number }) { this.now?.pad?.(dt, i); }
  /** a finger or the mouse, moving the view while you stand and look */
  drag(x: number, y: number) { if (x || y) this.now?.drag?.(x, y); }
  shot(eye: Vec, aim: Vec) { return !!this.now?.shot?.(eye, aim); }
  private shown2 = ''; private lit = false;
  get target() { return this.now?.target ?? null; }
  update(time: number, dt: number) {
    for (const p of this.parts) p.update?.(time, dt); const n = this.now, q = !this.d.live() || this.d.ride() || this.d.busy() ? null : n ? n.tool : this.X.free() ? this.parts.find(p => p.tool)?.tool : null, k = q ? q.t : '';
    if (this.lit !== (!!n && this.d.live())) document.body.classList.toggle('quested', this.lit = !this.lit); if (k !== this.shown2) { this.shown2 = k; this.d.ui.tool(k, q?.i); }
  }
}
