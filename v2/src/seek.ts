// Carries a treasure hunt from its rules to the screen: the clue box, the warmth, the hidden box and its lid. Loaded only when needed.
import * as THREE from 'three/webgpu';
import type { Stage } from './tell.ts';
import { compass, PAY, placeOf, riddles, today, Trail, type Goal } from './game/hunt.ts';
import { DAILY, HUNTS, THINGS, WINDS, type Hunt } from './tales/hunts.ts';
import type { T2 } from './tales/types.ts';
import { search, within, type Zone } from './game/guide.ts';
import { wayTo } from './ui/area.ts';
import { icon } from './ui/icons.ts';
import { getLang, say, type Words } from './ui/text.ts';
import { paint, Shape } from './world/look.ts';

export type Seen = { i: number; of: number; text: string; hinted: boolean; name: string; title: string; way: string };
export class Seeker {
  trail: Trail | null = null; hunt: Hunt | null = null; private day = 0; private d: Stage; private halt: () => void; private bare: (l: { x: number; z: number; r: number }[] | null) => void; private stood: [number, number] | null = null; private group = new THREE.Group(); private lid: THREE.Mesh; private ring: THREE.Mesh; private open = 0; private shown: Goal | null = null; private wait = 0; private after: (() => void) | null = null; private dir = new THREE.Vector3(); private told = '';
  constructor(d: Stage, halt: () => void, bare: (l: { x: number; z: number; r: number }[] | null) => void) {
    this.d = d; this.halt = halt; this.bare = bare; const wood = 0x9a5a2c, dark = 0x6d3c1c, gold = 0xffb52e, mat = paint(), low = new Shape(), top = new Shape();
    low.box(1.1, 0.5, 0.7, 0, 0, 0, wood).box(1.14, 0.07, 0.74, 0, 0, 0, dark).box(1.13, 0.06, 0.73, 0, 0.45, 0, gold).box(0.98, 0.06, 0.58, 0, 0.47, 0, 0xffd45a); for (const x of [-0.4, 0.4]) low.box(0.1, 0.5, 0.74, x, 0, 0, gold); for (const [x, z, c] of [[-0.25, 0.1, 0xffe08a], [0.1, -0.1, 0xffc93c], [0.3, 0.12, 0xffe08a], [-0.05, 0.14, 0xe8543f], [0.2, 0, 0x23b3a1]]) low.ball(0.1, x, 0.53, z, c, 0.6);
    top.add(new THREE.CylinderGeometry(0.35, 0.35, 1.1, 12, 1, false, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2), wood, new THREE.Matrix4().makeTranslation(0, 0, 0.35)); for (const x of [-0.4, 0.4]) top.box(0.1, 0.36, 0.5, x, 0.01, 0.35, gold); top.box(1.1, 0.05, 0.7, 0, -0.01, 0.35, dark).box(0.16, 0.2, 0.06, 0, -0.1, 0.71, gold);
    const base = new THREE.Mesh(low.build(), mat); this.lid = new THREE.Mesh(top.build(), mat); this.lid.position.set(0, 0.52, -0.35); base.castShadow = this.lid.castShadow = true; this.ring = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.06, 6, 32).rotateX(Math.PI / 2), new THREE.MeshBasicNodeMaterial({ color: gold })); this.group.add(base, this.lid, this.ring); this.group.visible = false; d.scene.add(this.group);
  }
  get on() { return !!this.trail; }
  /** the place whose hunt is everyone's today */
  static today() { return placeOf(today(new Date()), DAILY); }
  /** a riddle hunt by its id, or '@place' for today's compass hunt there */
  start(id: string) {
    const { save, ui, G, L } = this.d, H = save.hunt, day = today(new Date()), here = this.d.here, R = HUNTS.find(q => q.id === id) ?? null, place = R ? R.place : id.slice(1); if (!R && (id[0] !== '@' || place !== here && !DAILY.includes(place))) return;
    if (H.day !== day) { H.day = day; H.paid = []; if (H.at[0] === '@') H.at = ''; } if (H.at !== id) { H.at = id; H.step = 0; H.hint = false; H.bag = 0; } this.d.keep();
    if (place !== here) { try { sessionStorage.setItem('billing-sky.v2.hunt', id); } catch { /* it can be opened again from the list */ } return this.d.travel(place, R ? ui.tx(R.where) : ui.names.get(place) ?? place); }
    let goals: Goal[] = []; try { if (L.site) goals = R ? riddles(G, L.site, R) : compass(G, L.site, day); } catch (e) { console.error(e); } if (goals.length < (R ? 1 : 2)) { H.at = ''; this.d.keep(); return ui.toast(say('hu_none'), icon.chest); }
    this.halt(); this.stop(); this.hunt = R; this.day = day; const T = this.trail = new Trail(id, goals, H.step, H.hint, G); this.hook(T); this.bare(this.boxes); document.body.classList.add('hunt');
    const b = T.i ? goals[T.i - 1].box : null, q = b && G.open(...b, 3, 80, 4, 3.4); if (q) { this.d.onFoot(); this.d.put(q[0], q[1], Math.atan2(q[0] - b[0], q[1] - b[1])); } else this.d.begin();
    this.d.live(false); void this.warm(); ui.openClue();
  }
  /** the box's shaders are made ready before anyone is near it */
  private async warm() { const { R, cam, scene } = this.d; this.group.visible = true; try { await R.compileAsync(scene, cam); } catch (e) { console.info(e); } }
  /** ends it on screen; what was found stays saved until another hunt begins */
  stop() { if (!this.trail) return; const { p, ui, L } = this.d; if (p.mode === 'walk' && !this.d.ride()) ui.task(say('footT'), say(L.site?.launch.tow ? 'footTip2' : 'footTip'), 'wing'); this.bare(null); this.trail = null; this.hunt = null; this.shown = null; this.after = null; this.stood = null; this.open = this.wait = 0; this.told = ''; this.group.visible = false; this.d.ui.heat(-1); document.body.classList.remove('hunt'); }
  /** where no tree or bush may stand while the hunt is on */
  get boxes() { return this.trail ? this.trail.goals.map(g => ({ x: g.box[0], z: g.box[1], r: 3 })) : null; }
  /** while a lid opens the camera looks from the side, so the box is not behind you */
  shot(eye: THREE.Vector3, aim: THREE.Vector3): boolean {
    const g = this.shown, { p, G, L, cam } = this.d; if (!g || !this.open) return false; const [x, z] = g.box, a = Math.atan2(p.x - x, p.z - z), far = cam.aspect < 0.8 ? 6 : 4.8, y = G.top(x, z); if (!this.stood) for (const o of [1.9, -1.9, 1.4, -1.4, 2.5, -2.5]) { const X = x + Math.sin(a + o) * far, Z = z + Math.cos(a + o) * far; if (G.free(X, Z, 0.4) && G.free((X + x) / 2, (Z + z) / 2, 0.2)) { this.stood = [X, Z]; break; } } if (!this.stood) return false;
    eye.set(this.stood[0], Math.max(L.height(...this.stood) + 0.7, y + 2), this.stood[1]); aim.set((x * 2 + p.x) / 3, y + 0.8, (z * 2 + p.z) / 3); return true;
  }
  quit() { this.d.save.hunt.at = ''; this.d.keep(); this.stop(); }
  hint() { const T = this.trail; if (!T || T.done || T.hinted) return; T.hinted = this.d.save.hunt.hint = true; this.d.keep(); this.d.sound.bells(660, 880); }
  /** puts you a short walk away; only once the answer has been given */
  closer() { const T = this.trail, d = this.d; if (!T || T.done || !T.hinted) return; const g = T.goal, q = d.G.open(g.x, g.z, 60, 700, 14, 4) ?? d.G.open(...g.box, 8, 90, 4, 4); if (!q) return; d.onFoot(); d.put(q[0], q[1], Math.atan2(g.x - q[0], g.z - q[1])); }
  private hook(T: Trail) {
    const { ui, sound, save, quest, p } = this.d, R = this.hunt;
    T.onThere = () => { ui.toast(say(T.goal.shore ? 'hu_shore' : p.mode === 'fly' ? 'hu_land' : this.d.ride() ? 'hu_out' : 'hu_here'), icon.chest); sound.bells(587, 784); };
    T.onFind = (g, i, last) => {
      const H = save.hunt, again = R ? H.done.includes(R.id) : H.paid.includes(T.id.slice(1)), n = R ? T.hinted ? PAY.hint : PAY.find : T.hinted ? PAY.chint : PAY.cfind; H.bag += again ? 0 : n; H.step = i + 1; H.hint = false; let star = 0, total = 0;
      if (last) { star = !again && T.id === '@' + placeOf(this.day, DAILY) ? PAY.star : 0; total = again ? 0 : H.bag + (R ? PAY.chest : PAY.cchest) + star; quest.hunt(T.id, total); }
      this.d.keep(); this.shown = g; this.wait = 1.7; p.speed = 0; p.heading = Math.atan2(g.box[0] - p.x, g.box[1] - p.z); sound.bells(...(last ? [523, 659, 784, 1047, 1319] : [587, 784, 988])); const sight = this.d.L.site!.places.find(q => q.name === g.name), bag = again ? 0 : H.bag;
      this.after = () => { this.d.live(false); const f = g.clue ? ui.tx(g.clue.f) : sight?.note ?? ''; if (last) this.stop(); ui.unlocked({ name: g.name, fact: f, bag, last, total, star, i, of: T.goals.length, title: R ? ui.tx(R.title) : '' }); };
    };
  }
  /** the clue in the player's language */
  text(): string { const T = this.trail; if (!T || T.done) return ''; const g = T.goal, ui = this.d.ui; if (g.clue) return ui.tx(g.clue.c); const km = getLang() === 'hi' ? '\u00a0किमी' : '\u00a0km'; return say(T.i ? 'hu_box' : 'hu_first', g.d < 950 ? Math.round(g.d / 50) * 50 + (getLang() === 'hi' ? '\u00a0मीटर' : '\u00a0m') : (g.d / 1000).toFixed(1) + km).replace('{d}', ui.tx(WINDS[g.dir])).replace('{k}', ui.tx(THINGS[g.kind] as T2)); }
  get seen(): Seen | null { const T = this.trail; return !T || T.done ? null : { i: T.i, of: T.goals.length, text: this.text(), hinted: T.hinted, name: T.goal.name, title: this.hunt ? this.d.ui.tx(this.hunt.title) : say('hu_compass'), way: this.way() }; }
  /** the circle to search; once the answer is given the marker shows the spot, so it is gone */
  get zone(): Zone | null { const T = this.trail; return !T || T.done || this.wait > 0 || T.hinted ? null : search(T.goal, T.there); }
  private way() { const q = this.zone, p = this.d.p; return !q ? '' : within(q, p.x, p.z) ? say('a_in2') + (this.trail?.there && this.trail.goal.shore ? ' ' + say('hu_shore') : '') : say('hu_way').replace('{w}', wayTo(q.x - p.x, q.z - p.z)); }
  /** the way to the circle, or with the answer, to the spot itself */
  get target() { const T = this.trail, q = this.zone, p = this.d.p; if (q) return within(q, p.x, p.z) ? null : { x: q.x, y: this.d.L.height(q.x, q.z) + 30, z: q.z }; if (!T || T.done || this.wait > 0) return null; const g = T.goal; return T.there ? { x: g.box[0], y: T.y + 1.6, z: g.box[1] } : { x: g.x, y: this.d.L.height(g.x, g.z) + 14, z: g.z }; }
  update(time: number, dt: number) {
    const T = this.trail, d = this.d, { p, ui, cam } = d; if (!T) return; const busy = d.busy();
    if (this.wait > 0) { this.open = Math.min(1, this.open + dt * 1.4); ui.heat(4); ui.aim(say('hu_got'), '', 'chest'); if ((this.wait -= dt) <= 0) { const f = this.after; this.after = null; f?.(); if (!this.trail) return; } }
    else if (d.live() && !busy) { this.shown = null; this.stood = null; this.open = 0; T.update({ x: p.x, y: p.y, z: p.z, walk: p.mode === 'walk' && !d.ride() }); }
    const g = this.shown ?? (T.done ? null : T.goal), show = !!g && !busy && Math.hypot(g.box[0] - cam.position.x, g.box[1] - cam.position.z) < 420; this.group.visible = show;
    if (g && show) { this.group.position.set(g.box[0], d.G.top(...g.box) - 0.03, g.box[1]); this.group.rotation.y = this.stood ? Math.atan2(this.stood[0] - g.box[0], this.stood[1] - g.box[1]) : g.box[0] % 6.28; const e = 1 - (1 - this.open) ** 3; this.lid.rotation.x = -1.9 * e; this.ring.visible = T.heat >= 2 || !!this.shown; this.ring.position.y = 0.12 + Math.sin(time * 2.4) * 0.05; const k = 1 + e * 0.7; this.ring.scale.set(k, 1, k); }
    if (this.wait > 0) return; const talk = d.live() && !busy && !p.tow && !T.done && this.wait <= 0 && p.mode !== 'ready' && p.mode !== 'crash'; ui.heat(talk ? T.heat : -1); if (!talk) return;
    cam.getWorldDirection(this.dir); ui.north(-Math.atan2(this.dir.x, -this.dir.z)); const at = T.there ? say(p.mode === 'fly' ? 'hu_land' : d.ride() ? 'hu_out' : 'hu_look') : this.text();
    ui.aim(say('hu_n', T.i + 1).replace('{m}', String(T.goals.length)) + ': ' + say(('ht_' + T.heat) as Words), at, 'chest'); const k = T.i + '|' + T.heat; if (this.told && this.told !== k && this.told.split('|')[0] === String(T.i)) { const up = T.heat > +this.told.split('|')[1]; if (T.there || up) d.sound.beep('tap', up ? 2 + T.heat : 0); } this.told = k;
  }
}
