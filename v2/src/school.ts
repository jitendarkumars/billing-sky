// Carries the flight school from its rules to the screen: Tara's voice, the hint box, smoke, arrows, and Pema's glider. Loaded only when needed.
import * as THREE from 'three/webgpu';
import type { Stage } from './tell.ts';
import { FIELD } from './core/land.ts';
import { BREEZE } from './game/air.ts';
import type { Input, Landing, Why } from './game/flight.ts';
import { LESSONS, opened } from './game/lessons.ts';
import { CIRCUIT, Lesson, RIDGE, type End } from './game/school.ts';
import { CALLS, FAILS, MARKS, TEACH } from './tales/lessons.ts';
import type { T2 } from './tales/types.ts';
import { icon } from './ui/icons.ts';
import { Many, Shape, t } from './world/look.ts';
import { PilotView, type Body } from './world/pilot.ts';

const ICONS = { launch: 'wing', turns: 'wing', speed: 'fast', thermal: 'thermal', circuit: 'target', folds: 'wing', ridge: 'height' } as const satisfies Record<string, keyof typeof icon>;
/** jump: the camera and plants go straight to a new place; jolt: a knock you can feel */
export type Tools = { halt(): void; jump(): void; jolt(n: number): void };
export class School {
  lesson: Lesson | null = null; private d: Stage; private X: Tools; private wait = 0; private voiceT = 0; private smoke: Many; private arrows: Many; private pema: PilotView; private body: Body; private group = new THREE.Group(); private fold = false; private path: { x: number; y: number; z: number; h: number; leg: number }[] = [];
  constructor(d: Stage, X: Tools) {
    this.d = d; this.X = X; const puff = new Shape().ball(1, 0, 0, 0, 0xff8a1f).build(), bright = (k: number) => { const m = new THREE.MeshLambertNodeMaterial(); m.emissiveNode = t.attribute('color', 'vec3').mul(k); return m; }; const haze = bright(0.35); haze.transparent = true; haze.opacity = 0.42; haze.depthWrite = false; this.smoke = new Many(puff, 60, { material: haze });
    const a = new Shape(); for (const s of [-1, 1]) a.add(new THREE.BoxGeometry(0.42, 0.16, 1.7), 0xffc22e, new THREE.Matrix4().makeRotationY(-s * 0.72).setPosition(s * 0.52, 0, 0)); this.arrows = new Many(a.build(), 40, { material: bright(0.6) });
    this.pema = new PilotView([0x7a3fa0, 0xffd45a, 0xf4ecd8], 0x7a3fa0); this.body = { x: 0, y: 0, z: 0, heading: 0, speed: 12, mode: 'fly', bank: 0, brake: 0, bar: 0, wing: 1, stride: 0 }; this.pema.group.visible = false; this.group.add(this.smoke.mesh, this.arrows.mesh, this.pema.group); this.group.visible = false; d.scene.add(this.group);
    const g = d.L.height(FIELD.x, FIELD.z), H = CIRCUIT.high, put = (x: number, z: number, y: number, h: number, leg: number) => this.path.push({ x, y: Math.max(g + y, d.L.height(x, z) + 5), z, h, leg });
    for (let i = 0; i < 8; i++) put(CIRCUIT.x, CIRCUIT.from - 90 - i * 78, H - 10 - i * 5.4, Math.PI, 0); for (let i = 0; i < 4; i++) put(CIRCUIT.x - 60 - i * 72, CIRCUIT.base - 40, H - 54 - i * 6, -Math.PI / 2, 1); for (let i = 0; i < 6; i++) put(FIELD.x, CIRCUIT.base + 20 + i * 68, H - 78 - i * 12, 0, 2);
  }
  get on() { return !!this.lesson; }
  start(i: number) {
    const { save, ui, p } = this.d; if (!LESSONS[i] || !opened(save.school, i)) return; if (this.d.here !== 'bir') { try { sessionStorage.setItem('billing-sky.v2.lesson', String(i + 1)); } catch { /* it can be opened again from the list */ } return this.d.travel('bir', ui.names.get('bir') ?? 'Bir'); }
    this.X.halt(); this.d.begin(); this.d.live(false); const T = this.lesson = new Lesson(i, this.d.L, this.d.air); this.wait = 0; this.fold = false; ui.drilling = true; document.body.classList.add('lesson');
    T.onStep = n => { const s = TEACH[T.id].steps[n].say; if (n) this.d.sound.bells(784, 988); if (s) this.speak(s); }; T.onWord = k => { this.d.sound.beep('bad'); this.speak(CALLS[k]); }; T.onEnd = e => this.over(e);
    T.begin(p); ui.mode(p.mode === 'fly' ? 'fly' : 'ready'); this.X.jump(); void this.warm(); this.show(); ui.talk(TEACH[T.id].brief.map((q): [string, T2] => ['tara', q]), () => { if (this.lesson === T) this.d.live(true); });
  }
  again() { if (this.lesson) this.start(this.lesson.i); }
  /** the smoke, arrows and glider get their shaders while Tara talks */
  private async warm() { const { R, cam, scene } = this.d; this.group.visible = this.pema.group.visible = true; try { await R.compileAsync(scene, cam); } catch (e) { console.info(e); } }
  /** ends the lesson on screen and gives the usual breeze back */
  stop() { const T = this.lesson; if (!T) return; T.close(); this.lesson = null; this.wait = this.voiceT = 0; this.d.p.fold = 0; this.d.p.real = false; this.group.visible = false; this.d.ui.drilling = false; this.d.ui.hush(); this.d.ui.drill(null); document.body.classList.remove('lesson'); }
  private speak(l: T2) { this.voiceT = 2.6 + this.d.ui.tx(l).length * 0.062; this.d.ui.radio(['tara', l]); }
  tick(dt: number, i: Input) { this.lesson?.tick(dt, this.d.p, i); }
  landed(l: Landing) { this.lesson?.landed(l); }
  crashed(w: Why) { this.lesson?.crashed(w); }
  private over(e: End) { this.wait = e.why === 'crash' ? 1.3 : 1.1; if (e.pass) this.d.sound.bells(523, 659, 784, 1047); else this.d.sound.beep('bad'); }
  private report(T: Lesson, e: End) {
    const { ui, quest, keep } = this.d, tx = (q: T2, n = 0) => ui.tx(q).replace('{n}', String(n)), r = e.pass ? quest.lesson(T.id, e.stars) : { points: 0, done: false }; if (e.pass) keep(); this.d.live(false); this.voiceT = 0; ui.radio(null);
    ui.graded({ i: T.i, title: tx(TEACH[T.id].t), pass: e.pass, stars: e.stars, line: e.pass ? tx(TEACH[T.id].out) : tx(FAILS[e.why!], T.value), marks: e.marks.map(m => [m.ok, tx(MARKS[m.k], m.n)]), points: r.points, done: r.done, next: e.pass && LESSONS[T.i + 1] ? tx(TEACH[LESSONS[T.i + 1].id].t) : '', air: this.d.p.mode === 'fly' });
  }
  private show() { const T = this.lesson!, u = this.d.ui, s = TEACH[T.id].steps[T.step], q = u.touch ? T.half && s.c2 || s.c : T.half && s.k2 || s.k; u.drill({ t: u.tx(s.t), s: u.tx(q).replace('{n}', String(T.value)), i: ICONS[T.id], n: T.step, of: LESSONS[T.i].steps, part: T.part }); }
  /** the marker goes where the step goes */
  get target() { return this.lesson?.target ?? null; }
  update(time: number, dt: number) {
    const T = this.lesson, { p, cam } = this.d; if (!T) return; const live = this.d.live();
    if (live && this.voiceT > 0 && (this.voiceT -= dt) <= 0) this.d.ui.radio(null);
    if (T.end) { if (this.wait > 0 && live && (this.wait -= dt) <= 0) this.report(T, T.end); } else if (live) this.show();
    if (p.fold > 0 && !this.fold) { this.X.jolt(0.4); this.d.sound.thud(false); } this.fold = p.fold > 0;
    this.group.visible = true; this.smoke.clear(); this.arrows.clear();
    if (T.id === 'thermal') { const q = T.thermal, g = this.d.L.height(q.x, q.z); this.column(q.x, g, q.z, 44, 15, 9, time, 0); } if (T.id === 'ridge') for (const x of [RIDGE.west, RIDGE.east]) this.column(x, this.d.L.height(x, RIDGE.z), RIDGE.z, 22, 7, 5, time, BREEZE.z);
    if (T.id === 'circuit') for (const a of this.path) if (a.leg >= Math.min(2, T.step)) { const d = Math.hypot(a.x - cam.position.x, a.y - cam.position.y, a.z - cam.position.z), k = Math.min(1, Math.max(0, (d - 14) / 26)); if (k > 0) this.arrows.add(a.x, a.y + Math.sin(time * 1.6 + a.z * 0.02) * 0.8, a.z, (4.5 + Math.min(5, d / 130)) * k, a.h); }
    this.smoke.done(); this.arrows.done(); const P = T.pema, v = this.pema.group; v.visible = !!P && P.x > p.x - 900; if (P && v.visible) { const b = this.body; b.x = P.x; b.y = P.y; b.z = P.z; b.heading = P.h; this.pema.update(b, live ? dt : 0, time, 0); }
  }
  /** a column of round puffs, wider as it rises, leaning with the wind */
  private column(x: number, y: number, z: number, n: number, gap: number, size: number, time: number, wind: number) { for (let i = 0; i < n; i++) { const h = (i + time * 0.22) % n, k = h / n; const r = size * (0.3 + k) * 0.9; this.smoke.add(x + Math.sin(i * 2.4) * r, y + 2 + h * gap + Math.sin(i * 5.1) * gap * 0.4, z + wind * h * 0.9 + Math.cos(i * 1.7) * r, size * (0.45 + k) * (0.75 + 0.45 * Math.abs(Math.sin(i * 3.7))) * Math.min(1, (1 - k) * 5), i); } }
}
