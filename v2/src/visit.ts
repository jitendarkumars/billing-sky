// Runs a visit inside a famous place: joins the rules, the room, the sounds and the screen. Loaded the first time you go in.
import type * as THREE from 'three/webgpu';
import type { Controls } from './core/input.ts';
import type { Sound } from './core/sound.ts';
import { HUSHED, IN_POINTS, Tour, type Deed, type Hall, type Inside } from './game/inside.ts';
import type { Quest } from './game/quest.ts';
import type { Narrator } from './narrator.ts';
import type { RiteBook } from './game/rites.ts';
import type { UI } from './ui/ui.ts';
import { Halls } from './world/halls.ts';
import type { PilotView } from './world/pilot.ts';

export type Base = { cam: THREE.PerspectiveCamera; view: PilotView; quest: Quest; ui: UI; sound: Sound; input: Controls; base: string; keep(): void; ready(s: THREE.Scene): Promise<void>; ended(): void; calm: boolean; guide: Narrator | null };
export class Visit {
  readonly I: Inside; readonly T: Tour; readonly halls: Halls; private B: Base; private left = 0; private time = 0; private eye = [0, 0, 0]; private aim = [0, 0, 0]; private snap = true; private won = 0; private tail = 0; private bare: boolean; private hum = 0;
  private constructor(B: Base, I: Inside, T: Tour, halls: Halls) { this.B = B; this.I = I; this.T = T; this.halls = halls; this.bare = /shoes|socks/i.test(T.hall.words.enter[0]); }
  static async open(B: Base, I: Inside, book: RiteBook) {
    const r = await fetch(new URL('./insides/' + I.id + '.json', B.base).href); if (!r.ok) throw new Error('This room did not load (' + r.status + ')'); const hall = await r.json() as Hall, done = B.quest.halls(I.id), T = new Tour(hall, { found: done.includes('*') }, Math.floor(Math.random() * 4)), halls = await Halls.open(B.base, hall, book, T), v = new Visit(B, I, T, halls);
    halls.scene.add(B.view.group); await B.ready(halls.scene); v.wire(); return v;
  }
  private pay(k: string, n: number) { const got = this.B.quest.hall(this.I.id, k, n); this.won += got; if (got) this.B.keep(); return got; }
  private wire() {
    const { sound, ui } = this.B, T = this.T, still = HUSHED.includes(this.I.kind);
    T.onSee = s => { this.pay(s.id, IN_POINTS.see); if (still) sound.soft(); else sound.bells(659, 880); }; T.onFind = () => { this.pay('*', IN_POINTS.find); sound.bells(784, 988, 1175); ui.hall(T); }; T.onAnswer = ok => { this.pay('?', ok ? IN_POINTS.right : IN_POINTS.wrong); if (still) sound.soft(); else if (ok) sound.bells(523, 659, 784, 1047); else sound.beep('tap', 0); };
    T.onStep = () => { this.halls.tilt = 0; if (T.ph === 'look' || T.ph === 'deed') this.halls.yaw = 0; else if (T.ph === 'walk' && T.t === 0) { this.halls.yaw = T.me.h; this.snap = this.B.calm; } }; T.onBeat = (d, n) => this.beat(d, n);
  }
  private beat(d: Deed, n: number) {
    const s = this.B.sound; if (d === 'echo') s.beep('tap', 0); else if (d === 'chime') s.bells(1047); else if (d === 'notes') s.key([0, 2, 4, 5, 7, 9, 11][n]); else if (d === 'wheel') s.bells(784); else if (d === 'rocket') { if (n < 3) s.beep('tap', n); else { s.thud(true); this.hum = 2.6; } } else if (d === 'stamp' || d === 'cell') s.thud(false); else if (d === 'qawwali') s.key([0, 2, 4, 4, 5, 4, 2, 4, 5, 6, 5, 4, 2, 1, 0][n]); else if (d === 'candle' || d === 'quiet' || d === 'roses' || d === 'tea') s.soft(); else this.hum = 3;
  }
  private told = '';
  /** the narrator: the place, each thing you look at, the question and its answer, goodbye */
  retell() { this.told = ''; }
  private narrate() {
    const G = this.B.guide, T = this.T, W = T.hall.words, k = [T.ph === 'deed' ? 'look' : T.ph, T.at?.id, T.answered].join(); if (!G) return; if (T.ph === 'deed') { if (G.T.hallHush(T.at?.act) && G.state.now) G.hush(); return; } if (k === this.told) return; const first = !this.told; this.told = k;
    if (T.ph === 'look') G.tell(G.T.hallSees(W, T.at!.id)); else if (T.ph === 'ask') G.tell(T.answered === null ? G.T.hallAsks(W) : G.T.hallTells(W, T.order[T.answered] === 0)); else if (T.ph === 'over') G.tell(G.T.hallEnds(this.I.kind)); else if (first && !T.seen.size) G.tell(G.T.hallOpens(this.I, W), { fresh: true });
  }
  get scene() { return this.halls.scene; }
  run(dt: number, live: boolean) {
    const { input, cam, view, ui, sound } = this.B, T = this.T, H = this.halls, tall = cam.aspect < 0.8, walk = T.ph === 'walk'; this.time += dt;
    H.yaw -= input.dragX * (walk ? 4.4 : 2); H.tilt = Math.max(-0.7, Math.min(0.9, H.tilt + input.dragY * (walk ? 2.2 : 1.4))); input.dragX = input.dragY = 0;
    if (live) { const pad = { ...input.pad(), yaw: H.yaw }; this.left = Math.min(this.left + dt, 0.1); while (this.left >= 1 / 120) { T.step(1 / 120, pad); pad.tap = false; this.left -= 1 / 120; } if (T.ph === 'over' && (this.tail += dt) > 0.3) { this.narrate(); this.B.ended(); ui.halled(this.I.id, this.won); } }
    if (walk && !input.looking && T.me.v > 0.5) { const a = T.me.h - H.yaw, d = Math.atan2(Math.sin(a), Math.cos(a)); H.yaw += d * (1 - Math.exp(-dt * (Math.abs(d) > 2.4 ? 0.3 : 1.5))); H.tilt *= Math.exp(-dt); }
    this.hum = Math.max(0, this.hum - dt); const act = T.ph === 'deed' ? T.at?.act : null; sound.hark(this.hum > 0 ? act === 'water' ? 'water' : 'wave' : null, this.hum > 0 ? 0.4 : 0, 0);
    H.update(T, this.time, dt, tall); const m = T.me, still = T.ph === 'deed' && act === 'quiet'; view.place(m.x, m.y, m.z, m.h, live ? m.v : 0, m.walked, { pose: still ? 'sit' : 'stand', act: { secs: 6, times: 1, id: '' }, t: T.t, time: this.time, beatAt: -9, bare: this.bare, veiled: !!T.hall.words.head, mark: '' } as any, dt, this.time);
    const f = this.snap ? 1 : 1 - Math.exp(-dt * (walk ? 7 : 3.4)); this.snap = false; for (let i = 0; i < 3; i++) { this.eye[i] += (H.eye[i] - this.eye[i]) * f; this.aim[i] += (H.aim[i] - this.aim[i]) * f; } const [x, y, z] = this.eye; cam.position.set(x, y, z); cam.lookAt(this.aim[0], this.aim[1], this.aim[2]); if (Math.abs(cam.fov - H.fov) > 0.05 || cam.near !== H.near) { cam.near = H.near; cam.fov += (H.fov - cam.fov) * (f > 0.99 ? 1 : f); cam.updateProjectionMatrix(); } cam.updateMatrixWorld();
    // you never stand in front of what you came to see
    const close = Math.hypot(m.x - x, m.z - z), ux = this.aim[0] - x, uz = this.aim[2] - z, L = Math.hypot(ux, uz) || 1, along = ((m.x - x) * ux + (m.z - z) * uz) / L, side = Math.abs((m.x - x) * uz - (m.z - z) * ux) / L; view.group.visible = walk ? close > 0.7 : T.ph !== 'ask' && T.ph !== 'over' && !(close < 2.4 || along > 0 && along < L && side < 1.1); if (live) { ui.hall(T); this.narrate(); }
  }
  drop() { this.B.sound.hark(null); this.B.view.group.visible = true; this.halls.scene.remove(this.B.view.group); this.halls.drop(); }
}
