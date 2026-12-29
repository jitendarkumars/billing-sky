// Carries a story from the engine to the screen: who speaks, what the goal box says, where the player is put. Loaded only when needed.
import * as THREE from 'three/webgpu';
import { FIELD, type Land } from './core/land.ts';
import type { Sound } from './core/sound.ts';
import type { Car, Ride, RideId, Traffic } from './game/drive.ts';
import type { Air } from './game/air.ts';
import type { Landing, Pilot } from './game/flight.ts';
import type { GameId } from './game/games.ts';
import type { Quest, Save } from './game/quest.ts';
import { Story, type Actor, type Fail, type Ground, type Me } from './game/story.ts';
import { Tune } from './game/tune.ts';
import { TALES, WHO } from './tales/index.ts';
import type { Kind, Line, Step, Tale } from './tales/types.ts';
import { icon } from './ui/icons.ts';
import { num, say, type Words } from './ui/text.ts';
import type { UI } from './ui/ui.ts';
import { Cast } from './world/cast.ts';

export type Stage = {
  L: Land; air: Air; G: Ground; p: Pilot; quest: Quest; save: Save; ui: UI; sound: Sound; traffic: Traffic; R: THREE.WebGPURenderer; cam: THREE.PerspectiveCamera; scene: THREE.Scene; gompa: { x: number; z: number }; here: string;
  keep(): void; begin(): void; onFoot(): void; takeRide(k: RideId): void; startGame(id: GameId): void; travel(id: string, name: string): void; put(x: number, z: number, h: number): void; live(on?: boolean): boolean; busy(): boolean; ride(): Ride | null;
};
const PIC: Record<Kind, keyof typeof icon> = { meet: 'talk', look: 'eye', rite: 'diya', chase: 'fast', find: 'pin', ask: 'talk', choice: 'talk', tail: 'auto', air: 'wing', race: 'time', sky: 'wing', land: 'target', lead: 'talk', shot: 'camera', gain: 'thermal', dist: 'wing', drive: 'jeep', game: 'play', hark: 'ear', tune: 'note' };
const said = (l: Line[] | undefined): [string, [string, string]][] => (l ?? []).map(q => [q[0], [q[1], q[2]]]);
export class Teller {
  story: Story | null = null; private d: Stage; private cast: Cast; private wait: [string, [string, string]][] | null = null; private voices: [string, [string, string]][] = []; private voiceT = 0; private asking = false; private held = false; private face: Actor | null = null; private car: Car | null = null; private pick = 0; private dir = new THREE.Vector3(); private warned = ''; private tune: Tune | null = null; private lit = 0; private wayT = 0; private way = '';
  constructor(d: Stage) { this.d = d; this.cast = new Cast(d.L, WHO); d.scene.add(this.cast.group); d.ui.onLine = w => { this.cast.speaking = w; const p = d.p, S = this.story; this.face = w && S && (p.mode === 'walk' || p.mode === 'ready') && !d.ride() ? S.speaker(w, p.mode === 'walk') : null; if (w) d.sound.beep('tap', w.charCodeAt(0) % 5); }; }
  get on() { return !!this.story; }
  start(id: string) {
    const { save, ui } = this.d, t = TALES.find(q => q.id === id); if (!t) return; const step = save.story.at === id ? Math.min(save.story.step, t.steps.length - 1) : 0; save.story.at = id; save.story.step = step; this.d.keep();
    if (t.place !== this.d.here) { try { sessionStorage.setItem('billing-sky.v2.tale', id); } catch { /* it can be opened again from the list */ } return this.d.travel(t.place, ui.tx(t.where)); }
    this.stop(); const S = this.story = new Story(t, step, this.d.G, this.d.gompa); ui.telling = id; this.hook(S, t); void this.cast.warm(S, this.d.R, this.d.cam, this.d.scene); this.enter(true);
  }
  stop() { this.unled(); this.tune = null; this.d.sound.hark(null); this.d.ui.ear(null); this.story = null; this.wait = null; this.held = false; this.face = null; this.voices = []; this.asking = false; this.d.ui.telling = ''; this.d.ui.hush(); this.cast.speaking = ''; this.cast.update(null, this.d.cam.position, 0, 0); }
  private unled() { if (this.car) { this.d.traffic.leave(this.car); this.car = null; } this.d.traffic.quiet = null; }
  /** puts the player where the step can begin: at the launch, or a short walk from the spot */
  enter(near: boolean) {
    const S = this.story, d = this.d; if (!S || S.done) return; const s = S.step, first = S.tale.steps[S.i - 1]; this.unled(); this.warned = '';
    if (S.airy && s.k !== 'land' || s.at === 'launch' && s.k === 'meet') { if (near || d.p.mode !== 'fly') d.begin(); return; } if (s.k === 'land' && near && d.p.mode !== 'fly') return d.begin();
    const mid = (at: string | undefined) => Story.at(d.L, at, d.gompa) ?? [FIELD.x, FIELD.z] as [number, number]; let q: [number, number] | null = null, to = S.spot;
    if (s.from) q = d.G.open(...mid(s.from), 20, 500, 10, 5); else if (near) { if (s.k === 'race') q = d.G.open(...mid(first?.at), 20, 500, 10, 5); else if (s.k === 'ask' || s.k === 'choice' || s.k === 'tune' || s.k === 'game') { to = mid(first?.at); q = d.G.open(...to, 40, 500, 10, 4); } else if (s.k === 'hark' && s.snd !== 'hush') { const m = mid(s.at); q = d.G.open(...S.spot, 130, 250, 12, 4, Math.atan2(m[0] - S.spot[0], m[1] - S.spot[1])); /* from the sight's side, never across the river */ } else if (s.k === 'rite') { q = d.G.open(...S.spot, 40, 300, 10, 4); } else if (s.k === 'shot') { to = mid(s.id ?? s.at); q = s.id ? S.spot : d.G.open(...to, 90, 420, 14, 5); } else q = d.G.open(...S.spot, s.k === 'chase' ? 27 : 13, 90, 4, 3.4); }
    if (q) { d.onFoot(); d.put(q[0], q[1], Math.atan2(to[0] - q[0], to[1] - q[1])); }
    // on foot, turn towards what comes next, so a runner is never behind your back
    if (!q && !d.ride() && d.p.mode === 'walk') { const t = S.target; if (t && Math.hypot(t.x - d.p.x, t.z - d.p.z) > 3) d.put(d.p.x, d.p.z, Math.atan2(t.x - d.p.x, t.z - d.p.z)); }
    if (s.k === 'drive') d.takeRide((s.id ?? 'jeep') as RideId); else if (s.k === 'race' && !d.ride() || s.k === 'tail' && !d.ride()) { if (d.p.mode === 'walk' || near) d.takeRide(s.k === 'tail' ? 'jeep' : 'bike'); } else if (near && !q) d.onFoot();
  }
  private hook(S: Story, t: Tale) {
    const { ui, sound, save, quest, p } = this.d;
    S.onDone = (s, i) => {
      this.unled(); if (i + 1 < t.steps.length) save.story.step = i + 1; this.d.keep(); if (s.k === 'shot') { ui.flash(); sound.beep('hit'); } else if (s.k !== 'look' && s.k !== 'meet' && s.k !== 'ask' && s.k !== 'choice' && s.k !== 'tune') sound.bells(587, 784, 988);
      this.held = this.asking; const l = said(s.k === 'choice' ? s.then![this.pick] : s.say), air = p.mode === 'fly' && !this.asking; this.asking = false; if (air) { this.voices.push(...l); this.next(); } else this.wait = l;
    };
    S.onFail = (w: Fail, n) => { ui.toast(say(('f_' + w) as Words, n), icon.flare); sound.beep('bad'); if (w === 'late' && S.from) { const f = S.from, k = this.d.ride()?.kind; queueMicrotask(() => { this.d.onFoot(); this.d.put(f[0], f[1], Math.atan2(S.spot[0] - f[0], S.spot[1] - f[1])); if (k) this.d.takeRide(k); }); } };
    S.onItem = (_, n, of) => { ui.plus(say('st_got', n).replace('{m}', String(of))); sound.bells(700 + n * 70); };
    S.onTalk = k => { ui.radio([S.step.who!, [S.step.talk![k][1], S.step.talk![k][2]]]); this.cast.speaking = S.step.who!; this.voiceT = 7.3; sound.beep('tap', k); };
    S.onEnd = () => { const n = quest.tale(t.id, t.points); this.d.keep(); this.stop(); this.d.live(false); if (p.mode === 'fly') p.vy = 0; ui.chapter(t, n); sound.bells(523, 659, 784, 1047, 1319); };
  }
  private next() { const S = this.story; if (!S) return; S.next(); if (this.story === S) this.enter(false); }
  press() { const S = this.story; if (!S?.act) return; const s = S.step, w = S.who, p = this.d.p; if (S.act === 'play') return this.d.startGame(s.id as GameId); if (w && p.mode === 'walk') { p.heading = Math.atan2(w.x - p.x, w.z - p.z); p.speed = 0; } if (s.k === 'meet' && w) w.h = Math.atan2(p.x - w.x, p.z - w.z); S.press(); }
  landed(l: Landing) { this.story?.landed(l); }
  relaunch() { this.story?.relaunch(); }
  private me(): Me { const { p, cam } = this.d, r = this.d.ride(); cam.getWorldDirection(this.dir); return { x: p.x, y: p.y, z: p.z, mode: p.mode, agl: p.agl, helped: p.helped, speed: p.speed, ride: r?.kind ?? null, tow: p.tow, view: Math.atan2(this.dir.x, this.dir.z) }; }
  get target() { return this.wait || this.asking ? null : this.story?.target ?? null; }
  /** where the camera should be while someone speaks: beside you, looking at them */
  shot(eye: THREE.Vector3, aim: THREE.Vector3): boolean {
    const a = this.face, S = this.story, p = this.d.p; if (!a || !S) return false; const four = WHO[a.id].head === 'goat' || WHO[a.id].head === 'monkey', tall = four ? 0.85 : 1.55 * (WHO[a.id].size ?? 1), dx = p.x - a.x, dz = p.z - a.z, far = this.d.cam.aspect < 0.8 ? 4.4 : 3.3, r = Math.atan2(dx, dz); let best: [number, number] | null = null; const hides = (x: number, z: number) => [S.who, ...S.old].some(q => { if (!q || q.id === a.id || q.fly) return false; const ux = a.x - x, uz = a.z - z, n = ux * ux + uz * uz, k = ((q.x - x) * ux + (q.z - z) * uz) / n; return k > -0.1 && k < 1.05 && Math.hypot(x + ux * k - q.x, z + uz * k - q.z) < 0.75; });
    for (const o of [0.5, -0.5, 0.85, -0.85, 1.3, -1.3, 1.8, -1.8]) { const x = a.x + Math.sin(r + o) * far, z = a.z + Math.cos(r + o) * far; if (S.G.free(x, z, 0.4) && S.G.free((x + a.x) / 2, (z + a.z) / 2, 0.2)) { best ??= [x, z]; if (!hides(x, z)) { best = [x, z]; break; } } } if (!best) return false;
    eye.set(best[0], Math.max(this.d.L.height(...best) + 0.6, a.y + tall + 0.18), best[1]); aim.set(a.x, a.y + tall - (this.tune && innerHeight < 480 ? 1.25 : 0.42), a.z); return true;
  }
  update(time: number, dt: number) {
    const S = this.story, d = this.d, ui = d.ui; if (!S) return; const live = d.live() && !d.busy();
    if (live && this.wait && (this.held || d.p.mode === 'walk' || d.p.mode === 'ready')) { const l = this.wait, r = d.ride(); if (r) r.v = 0; d.live(false); ui.button(''); const go = () => { this.wait = null; this.held = false; d.live(true); this.next(); }; if (l.length) ui.talk(l, go); else go(); }
    else if (live && !this.wait) {
      const s = S.step; if ((s.k === 'ask' || s.k === 'choice') && !this.asking && !this.voices.length && this.voiceT <= 0 && d.p.mode !== 'crash') { this.asking = true; d.live(false); ui.button(''); ui.radio(null); ui.question(s.who!, s.q!, S.answers.map(([n, no]) => [n, s.a![n], no]), n => { this.pick = n; const ok = S.answer(n); if (ok) { d.sound.bells(659, 880); if (s.why) this.wait = [[s.who!, s.why], ...(this.wait ?? [])]; ui.hush(); d.live(true); } else d.sound.beep('bad'); return ok; }); }
      else if (s.k === 'tune' && !this.asking) { if (!this.voices.length && this.voiceT <= 0 && d.p.mode !== 'crash') { this.asking = true; d.live(false); ui.radio(null); this.tune = new Tune(s.notes!); ui.keys(s.who!, s.q!, s.a!, k => this.key(k), () => { this.tune?.replay(); this.tell('tu_listen'); }); this.tell('tu_listen'); } }
      else { S.update(this.me(), dt); if (this.story !== S) return; }
      if (S.car && !S.done) this.lead(S); if (!S.done) this.goal(S);
      // voices on the radio, one after another
      if (this.voiceT > 0) { this.voiceT -= dt; if (this.voiceT <= 0) { ui.radio(null); this.cast.speaking = ''; } } else if (this.voices.length) { const v = this.voices.shift()!; ui.radio(v); d.sound.beep('tap', 2); this.voiceT = 2.6 + v[1][0].length * 0.05; }
    }
    if (this.face && !this.face.fly) { const a = this.face, w = Math.atan2(d.p.x - a.x, d.p.z - a.z) - a.h; a.h += Math.atan2(Math.sin(w), Math.cos(w)) * Math.min(1, dt * 5); }
    if (this.tune) this.play(this.tune, dt); const h = live && !this.wait && !S.done && S.step.k === 'hark' ? S.step : null; d.sound.hark(h ? h.snd === 'hush' && !S.count ? null : h.snd! : null, S.loud, S.side); ui.ear(!h ? null : h.snd === 'hush' ? S.count ? Math.ceil((1 - S.count / h.n!) * 5) - 1 : null : S.loud > 0 ? Math.min(4, Math.floor(S.loud * 5)) : null);
    ui.button(live && !this.wait && !this.asking ? S.act ?? '' : ''); this.cast.update(S, d.cam.position, time, dt);
  }
  /** the tune game: the round is played, then the player's keys are checked */
  private play(T: Tune, dt: number) {
    const s = this.story!.step, k = T.step(dt), was = this.lit; if (k >= 0) { this.d.sound.key(s.deg![k], s.drum); this.d.ui.light(k); this.lit = Tune.BEAT * 0.7; } else if (this.lit > 0 && (this.lit -= dt) <= 0 && was > 0) this.d.ui.light(-1); this.d.ui.turn(!T.playing, T.help); if (!T.playing) this.tell('tu_turn', T.at + 1);
  }
  private tell(w: Words, n?: number) { const T = this.tune!; this.d.ui.prompt(say(w, n).replace('{m}', String(T.line.length)), say('tu_round', T.round + 1).replace('{m}', String(T.notes.length))); }
  private key(k: number) {
    const T = this.tune, S = this.story; if (!T || !S) return; const { sound, ui } = this.d, r = T.press(k); if (r === 'wait') return; if (r === 'miss') { sound.beep('bad'); this.tell('tu_miss'); return; } sound.key(S.step.deg![k], S.step.drum); ui.light(k); this.lit = 0.25; if (r === 'round') this.tell('tu_right'); if (r !== 'done') return;
    this.tune = null; ui.light(-1); S.answer(0); ui.hush(); this.d.live(true); sound.bells(659, 880, 1109);
  }
  private lead(S: Story) { const c = S.car!, T = this.d.traffic; if (!this.car || this.car.line !== c.line) { this.unled(); const like = T.cars.find(q => q.kind === c.kind), taxi = c.kind === 'taxi'; this.car = { kind: c.kind, long: like?.long ?? (taxi ? 2.1 : 1.35), wide: like?.wide ?? 0.8, tall: 1.8, tint: taxi ? 0xf6b51e : 0xffffff, way: c.way, s: c.s, v: 0, top: 9, hold: 0, on: false, x: 0, y: 0, z: 0, h: 0, pitch: 0, size: 1, line: c.line, id: 9999, led: true }; T.join(this.car); T.quiet = c.line; } this.car.s = c.s; this.car.way = c.way; this.car.hold = 0; }
  /** the goal box: what to do, and one short line on how it is going */
  private goal(S: Story) {
    const s: Step = S.step, ui = this.d.ui, p = this.d.p, t = S.target; let sub = '', name = ui.tx(s.goal); const got = say('st_got', S.count).replace('{m}', String(s.n ?? 0)), km = (n: number) => (n / 1000).toFixed(1) + ' km';
    if (s.k === 'hark') { this.wayT -= 1; if (this.wayT <= 0 || S.tip) { this.wayT = 14; this.way = S.tip === 'rec' ? say('ear_rec', Math.min(s.n!, Math.floor(S.count) + 1)).replace('{m}', String(s.n)) : S.tip === 'still' ? say('ear_still') : S.tip ? say(('t_' + S.tip) as Words) : s.snd === 'hush' ? say('h_look') : S.loud <= 0 ? t && Math.hypot(t.x - p.x, t.z - p.z) > 600 && p.mode === 'walk' && !this.d.ride() ? say('t_far') : say('h_hark') : say(S.ahead > 0.8 ? 'ear_front' : S.ahead < -0.8 ? 'ear_back' : S.side > 0 ? 'ear_right' : 'ear_left'); } sub = this.way; }
    else if (S.act === 'talk') sub = say('h_talk'); else if (S.tip) sub = say(S.tip === 'toLaunch' && p.mode === 'ready' ? 't_run' : ('t_' + S.tip) as Words); else if (s.k === 'race') sub = s.rival ? S.time > 4 ? say(S.count >= 0 ? 'st_ahead' : 'st_behind') : say('h_air') : S.left >= 0 ? say('st_time', Math.floor(S.left / 60) + ':' + String(Math.floor(S.left % 60)).padStart(2, '0')) : say('h_race'); else if (s.k === 'dist') sub = say('st_got', km(S.count)).replace('{m}', km(s.n!)); else if (s.k === 'gain') sub = say('st_got', num(S.count)).replace('{m}', num(s.n!) + ' m') + '. ' + say('h_gain'); else if (s.k === 'find' || s.k === 'sky') sub = got + '. ' + say(('h_' + s.k) as Words);
    else if (t && p.mode === 'walk' && !this.d.ride() && Math.hypot(t.x - p.x, t.z - p.z) > 350) sub = say('t_far'); else if (s.k !== 'game') sub = say(('h_' + s.k) as Words); const warn = S.tip === 'tooClose' || S.tip === 'tooFar' ? S.tip : ''; if (warn && warn !== this.warned) this.d.sound.beep('bad'); this.warned = warn;
    ui.aim(name, sub, PIC[s.k]);
  }
}
