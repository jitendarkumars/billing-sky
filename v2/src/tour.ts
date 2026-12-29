// Takes one of the special rides from its rules to the screen: the shapes, the sounds, the words and the result. Loaded only when needed.
import * as THREE from 'three/webgpu';
import type { Land } from './core/land.ts';
import type { Sound } from './core/sound.ts';
import type { Input, Pilot } from './game/flight.ts';
import { nameOf, type TourId } from './game/offers.ts';
import type { Quest } from './game/quest.ts';
import { Coaster, makeTour, Raft, Safari, type Cue, type Tour } from './game/rides.ts';
import type { Ground } from './game/story.ts';
import type { Season } from './game/weather.ts';
import { CUE, MORE, NAME, RAPIDS, RIDE } from './tales/rides.ts';
import type { T2 } from './tales/types.ts';
import { icon } from './ui/icons.ts';
import { say } from './ui/text.ts';
import type { UI } from './ui/ui.ts';
import { look } from './world/look.ts';
import { PLACE, Stock, TourView, VIEW } from './world/tours.ts';

export type Host = { L: Land; G: Ground; W: ConstructorParameters<typeof Coaster>[0]; p: Pilot; quest: Quest; ui: UI; sound: Sound; R: THREE.WebGPURenderer; cam: THREE.PerspectiveCamera; scene: THREE.Scene; here: string; base: string; touch: boolean; keep(): void; shake(n: number): void; popped(f: { x: number; y: number; z: number }): void; ended(): void };
const LOUD: Cue[] = ['drop', 'rapid', 'snap'], WARN: Cue[] = ['holy', 'noland', 'high', 'edge', 'ran'];
export class Tours {
  tour: Tour | null = null; readonly view: TourView; private d: Host; private over = 0; private shown = false; private tick = 0; private was = { x: 0, y: 0, z: 0 }; private place = '';
  constructor(d: Host) { this.d = d; this.view = new TourView(d.L, d.base); d.scene.add(this.view.group); }
  private pick(k: 'tip' | 'fact', id: TourId): T2 { const w = RIDE[id]; return (k === 'fact' && w.at?.[this.d.here]) || w[k]; }
  /** the time of year this ride needs, if it is not that already */
  static season(k: TourId, now: Season): Season | null { return k === 'ski' || k === 'skate' ? now === 'winter' ? null : 'winter' : k === 'raft' && now === 'rains' ? 'autumn' : null; }
  /** lays the ride out and builds it; the screen is covered meanwhile */
  async make(kind: TourId): Promise<Tour | null> {
    const { L, G, W, p, R, cam, scene } = this.d, r = makeTour(kind, W, G, this.d.here, { x: p.x, z: p.z, h: p.heading }); if (!r) return null; await this.view.stock.fetch(kind, TourView.wildOf(r), this.d.here); this.view.open(r, this.d.here); this.view.group.visible = true; void L;
    try { await R.compileAsync(scene, cam); } catch (e) { console.info(e); } return r;
  }
  begin(r: Tour) {
    const { ui, sound } = this.d; this.tour = r; this.over = this.tick = 0; this.shown = false; this.was = { x: r.x, y: r.y, z: r.z }; this.place = this.d.here; r.onBump = hard => { this.d.shake(Math.min(0.5, hard * 0.04)); if (hard > 2) sound.thud(hard > 9); }; r.onCue = (c, n) => this.cue(c, n ?? 0);
    const w = RIDE[r.kind]; ui.riding([ui.tx(w.go), ui.tx(w.brake)], r.kind === 'heli' || r.kind === 'balloon' || r.kind === 'cable'); ui.task(say(nameOf(r.kind, this.d.here)), ui.tx(this.pick('tip', r.kind)) + (!this.d.touch && (r.kind === 'ski' || r.kind === 'skate') ? ' ' + say('hopTip') : ''), r.kind); if (r.kind === 'train') sound.whistle(); this.wear(); this.pose();
  }
  private cue(c: Cue, n: number) {
    const { ui, sound } = this.d, r = this.tour!; if (c === 'snap') { const s = r as Safari, a = s.wild[n]; sound.shutter(); return ui.shout(ui.tx(MORE.seen).replace('{n}', ui.tx(NAME[a.k] ?? NAME.chital)).replace('{k}', String(s.seen)).replace('{m}', String(s.wild.length)), true); }
    const t = ui.tx(c === 'rapid' ? RAPIDS[Math.min(n, RAPIDS.length - 1)] : CUE[c]); if (LOUD.includes(c)) { ui.shout(t, false); if (c === 'drop') sound.bells(988, 1319); } else ui.toast(t, icon[WARN.includes(c) ? c === 'holy' ? 'stupa' : 'height' : r.kind]); if (c === 'station') sound.whistle(); else if (c === 'middle' || c === 'home') sound.bells(660, 880); else if (c === 'rock') sound.thud(true);
  }
  /** snow under the skis and ice under the skates, whatever the weather just set */
  wear() { const r = this.tour; if (!r) return; if (r.kind === 'ski' && r.line) { let lo = 1e9; for (const p of r.line.p) lo = Math.min(lo, p[1]); const s = look.snow as any; s.value = Math.min(s.value, lo - 950); (look.white as any).value = Math.max((look.white as any).value, 0.55); } (look.ice as any).value = r.kind === 'skate' ? 1 : 0; }
  /** you go where the ride goes */
  private pose() { const { p } = this.d, r = this.tour!; p.x = r.x; p.y = r.y; p.z = r.z; p.heading = r.h; p.speed = Math.abs(r.v); p.bank = 0; }
  step(n: number, dt: number, i: Input) { const r = this.tour!; for (; n > 0; n--) r.step(dt, i); }
  after(dt: number) {
    const { p, quest, ui, sound } = this.d, r = this.tour!; this.pose(); const w = this.was; if (dt > 0) { p.vx = (r.x - w.x) / dt; p.vy = (r.y - w.y) / dt; p.vz = (r.z - w.z) / dt; if (Math.hypot(p.vx, p.vy, p.vz) > 90) p.vx = p.vy = p.vz = 0; } w.x = r.x; w.y = r.y; w.z = r.z; p.stride = 0;
    for (const f of r.flowers) if (!f.got && Math.hypot(f.x - r.x, f.z - r.z) < r.grab && Math.abs(f.y - r.y - 1) < r.grab + 1.5) { f.got = true; quest.pick(); this.d.popped(f); ui.plus('+10'); sound.bells(700 + 45 * (r.got % 9)); }
    if (r instanceof Coaster && r.v < 7 && r.aloft && (this.tick += dt) > 0.22) { this.tick = 0; sound.beep('tap', 1); }
    if (r.done && !this.shown && (this.over += dt) > 1.5) { this.shown = true; p.vx = p.vy = p.vz = 0; const k = r.kind, l = quest.ride(this.place + ':' + k, r.stars); this.d.keep(); sound.bells(523, 659, 784, 1047); this.d.ended(); ui.ridden({ kind: k, stars: r.stars, flowers: r.flowers.length ? [r.got, r.flowers.length] : r instanceof Safari ? [r.seen, r.wild.length] : null, points: l.points, record: l.record, line: ui.tx(RIDE[k].done), fact: ui.tx(this.pick('fact', k)) }); }
  }
  /** every picture: the shapes and the sound */
  draw(who: { group: THREE.Group; hands: number; sit: number }, dt: number, time: number, live: boolean) {
    const r = this.tour!, { sound, cam } = this.d, k = r.kind; this.view.update(r, who, dt, time, cam.position); const m: Partial<Record<TourId, [number, number]>> = { heli: [r.aloft ? 24 + r.busy * 5 : 9, 0.62], speed: [r.v * 1.3, 1.15], train: [r.v * 0.9, 0.7], safari: [r.v, 0.8], house: [r.v * 1.5, 0.6] }, e = m[k]; sound.engine(live && !!e, e?.[0], e?.[1]);
    if (!live) sound.hark(null); else if (k === 'raft') sound.hark('water', (r as Raft).rapid((r as Raft).s) >= 0 ? 0.95 : 0.5); else if (k === 'shikara' || k === 'house') sound.hark('water', 0.22); else if (k === 'balloon') sound.hark('fall', r.busy ? 0.6 : 0.01); else if (k === 'ski' || k === 'skate') sound.hark('fall', Math.min(0.3, r.v * 0.014) + 0.01); else sound.hark(null);
  }
  /** the camera's distance and height for this ride */
  frame(tall: boolean): [number, number, number, number] { const v = VIEW[this.tour!.kind]; return [v[0] * (tall ? 1.32 : 1), v[1], v[2], v[3] ?? 0]; }
  /** where you stand afterwards; null: not while you are in the air */
  exit() { const r = this.tour!; if (r.aloft && !r.done && r.kind !== 'cable') { this.d.ui.toast(this.d.ui.tx(MORE.wait), icon.height); return null; } return r.exit(); }
  private asked = new Set<TourId>();
  /** a friend's ride, seen from outside */
  shape(k: TourId) { if (!this.asked.has(k)) { this.asked.add(k); this.view.stock.fetch(k, [], this.d.here).catch(e => { this.asked.delete(k); console.info(e); }); } return { g: this.view.stock.get(Stock.beast(k, this.d.here)), seat: PLACE[k], high: k === 'heli' || k === 'balloon' || k === 'cable' || k === 'coaster' }; }
  stop() { if (!this.tour) return false; this.tour = null; this.view.close(); this.view.group.visible = false; (look.ice as any).value = 0; this.d.sound.hark(null); this.d.ui.riding(null, false); return true; }
}
