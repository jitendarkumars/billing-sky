// Keys and touch both end up as the same few wishes: steer, go, brake, come down, jump, run.
import type { Input } from '../game/flight.ts';
import { codeOf, soft } from './pad.ts';
export class Controls {
  readonly now: Input = { steer: 0, go: 0, brake: 0 }; private keys = new Set<string>(); private stick = { id: -1, x: 0, y: 0, dx: 0, dy: 0 }; private hold = { go: false, brake: false, up: false }; private soft = 0; dragX = 0; dragY = 0; private look = { id: -1, x: 0, y: 0 };
  onKey: (code: string) => void = () => { }; onStick: (on: boolean, x: number, y: number, dx: number, dy: number) => void = () => { }; /** what the keys mean now: in the air, on foot, in something you drive, on skis or skates, or in something that rises */
  how: 'fly' | 'walk' | 'ride' | 'hop' | 'lift' = 'walk'; private hopTill = 0; private taps = 0; private down = false; gaming = false;
  /** how far the view is asked to move out (above 1) or in since last time: the wheel, or two fingers */
  zoom = 1; tilt: () => number = () => 0; private two = { id: -1, x: 0, y: 0 }; private was: boolean[] = []; private ax = { x: 0, y: 0 }; private seeing = false; private heldBy = new Map<number, string>(); private menuAt = 0; pads = false;
  constructor(canvas: HTMLElement) {
    addEventListener('keydown', e => { if ((e.target as HTMLElement).closest?.('button') && (e.code === 'Enter' || e.code === 'Space')) return; if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); if (e.repeat || e.metaKey || e.ctrlKey) return; this.press(e.code); });   // a Mac never says when a letter pressed with Cmd is let go
    canvas.addEventListener('wheel', e => { e.preventDefault(); this.zoom *= Math.exp(Math.max(-60, Math.min(60, e.deltaMode ? e.deltaY * 20 : e.deltaY)) * (e.ctrlKey ? 0.01 : 0.0022)); }, { passive: false });
    addEventListener('keyup', e => this.keys.delete(e.code)); addEventListener('blur', () => this.clear()); document.addEventListener('visibilitychange', () => { if (document.hidden) this.clear(); });
    canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); if (e.pointerType !== 'mouse' && e.clientX < innerWidth * 0.55 && this.stick.id < 0) { this.stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; this.onStick(true, e.clientX, e.clientY, 0, 0); } else if (this.look.id < 0) this.look = { id: e.pointerId, x: e.clientX, y: e.clientY }; else if (this.two.id < 0) this.two = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
    canvas.addEventListener('pointermove', e => { const T = this.two, K = this.look; if (T.id >= 0 && K.id >= 0 && (e.pointerId === T.id || e.pointerId === K.id)) { const far = () => Math.max(20, Math.hypot(T.x - K.x, T.y - K.y)), d = far(), q = e.pointerId === T.id ? T : K; q.x = e.clientX; q.y = e.clientY; this.zoom *= d / far(); return; } if (e.pointerId === this.stick.id) { const s = this.stick, r = 56; let dx = (e.clientX - s.x) / r, dy = (e.clientY - s.y) / r; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } s.dx = dx; s.dy = dy; this.onStick(true, s.x, s.y, dx, dy); } else if (e.pointerId === this.look.id) { this.dragX += (e.clientX - this.look.x) / innerWidth; this.dragY += (e.clientY - this.look.y) / innerHeight; this.look.x = e.clientX; this.look.y = e.clientY; } });
    const up = (e: PointerEvent) => { if (e.pointerId === this.stick.id) { this.stick.id = -1; this.stick.dx = this.stick.dy = 0; this.onStick(false, 0, 0, 0, 0); } if (e.pointerId === this.two.id) this.two.id = -1; if (e.pointerId === this.look.id) { this.look = this.two; this.two = { id: -1, x: 0, y: 0 }; } };
    for (const k of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) canvas.addEventListener(k, up); canvas.addEventListener('contextmenu', e => e.preventDefault());
  }
  private press(c: string) { if (c === 'Space') this.hop(); this.keys.add(c); if (this.gaming && (c === 'Space' || c === 'Enter')) this.taps++; this.onKey(c); }
  /** reads a game controller, once a picture. In a menu its moves go to the menu instead of the game */
  poll(dt: number, menu: { move(dx: number, dy: number): void; press(): void; back(): void } | null, picks: boolean) {
    const g = [...(navigator.getGamepads?.() ?? [])].find(q => q?.connected && q.mapping === 'standard'); this.pads = !!g; if (!g) { if (this.was.length) { for (const c of this.heldBy.values()) this.keys.delete(c); this.heldBy.clear(); this.was = []; this.ax.x = this.ax.y = 0; this.seeing = false; } return; }
    const on = g.buttons.map(b => b.pressed || b.value > 0.4), hit = (i: number) => on[i] && !this.was[i], x = soft(g.axes[0] ?? 0), y = soft(g.axes[1] ?? 0); on.forEach((v, i) => { if (!v && this.heldBy.has(i)) { this.keys.delete(this.heldBy.get(i)!); this.heldBy.delete(i); } });
    if (menu) {
      this.ax.x = this.ax.y = 0; this.seeing = false; const now = performance.now(), dx = on[15] ? 1 : on[14] ? -1 : Math.abs(x) > 0.5 && Math.abs(x) > Math.abs(y) ? Math.sign(x) : 0, dy = dx ? 0 : on[13] ? 1 : on[12] ? -1 : Math.abs(y) > 0.5 ? Math.sign(y) : 0;
      if (!dx && !dy) this.menuAt = 0; else if (now > this.menuAt) { this.menuAt = now + (this.menuAt ? 160 : 380); menu.move(dx, dy); } const w = this.was; this.was = on; if (on[0] && !w[0]) menu.press(); else if (on[1] && !w[1]) menu.back(); else if (on[9] && !w[9]) this.onKey('KeyP'); return;
    }
    this.ax.x = x; this.ax.y = y; const rx = soft(g.axes[2] ?? 0), ry = soft(g.axes[3] ?? 0); this.seeing = !!(rx || ry); this.dragX += rx * dt * 0.55; this.dragY += ry * dt * 0.55; const go = on.map((_, i) => hit(i)); this.was = on; go.forEach((v, i) => { const c = v ? codeOf(i, this.how, picks) : null; if (c) { this.heldBy.set(i, c); this.press(c); } });
  }
  /** a knock you can feel, on a controller or a phone */
  buzz(power: number, ms: number) { try { const g = [...(navigator.getGamepads?.() ?? [])].find(q => q?.connected) as any; if (g) void g.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: power, weakMagnitude: power * 0.6 })?.catch?.(() => { }); else if (matchMedia('(pointer: coarse)').matches) navigator.vibrate?.(ms * Math.min(1, power + 0.3)); } catch { /* it is only a nicety */ } }
  /** a jump, remembered for a moment so a press just before you land still counts */
  private hop() { this.hopTill = performance.now() + 160; }
  button(el: HTMLElement, k: 'go' | 'brake' | 'up') { const set = (v: boolean) => { this.hold[k] = v; if (v && (k === 'brake' || k === 'up')) this.hop(); el.classList.toggle('down', v); }; el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); e.preventDefault(); set(true); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) el.addEventListener(n, () => set(false)); el.addEventListener('contextmenu', e => e.preventDefault()); }
  /** a button that acts the moment it is touched */
  tapper(el: HTMLElement) { el.addEventListener('pointerdown', e => { e.preventDefault(); this.taps++; this.down = true; el.classList.add('down'); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave'] as const) el.addEventListener(n, () => { this.down = false; el.classList.remove('down'); }); el.addEventListener('contextmenu', e => e.preventDefault()); }
  /** for the ground games: right, forward, and whether the action was pressed since last time */
  pad() { const k = (...c: string[]) => c.some(q => this.keys.has(q)) ? 1 : 0, c = (v: number) => Math.abs(v) < 0.12 ? 0 : v, lim = (v: number) => Math.max(-1, Math.min(1, v)), tap = this.taps > 0; this.taps = 0; return { x: lim(k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') + c(this.stick.dx) + this.ax.x), y: lim(k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown') - c(this.stick.dy) - this.ax.y), tap }; }
  /** the action button or its keys, held down */
  get held() { return this.down || ['Space', 'Enter', 'KeyW', 'ArrowUp'].some(k => this.keys.has(k)); }
  clear() { this.taps = this.hopTill = 0; this.down = false; this.keys.clear(); this.hold.go = this.hold.brake = this.hold.up = false; this.stick.id = -1; this.stick.dx = this.stick.dy = 0; this.look.id = this.two.id = -1; this.heldBy.clear(); this.ax.x = this.ax.y = 0; this.onStick(false, 0, 0, 0, 0); document.querySelectorAll('.down').forEach(e => e.classList.remove('down')); }
  get looking() { return this.look.id >= 0 || this.seeing; }
  read(dt: number): Input {
    const k = (...c: string[]) => c.some(q => this.keys.has(q)), q = this.stick, s = { dx: Math.max(-1, Math.min(1, q.dx + this.ax.x)), dy: Math.max(-1, Math.min(1, q.dy + this.ax.y)) }, want = (k('KeyD', 'ArrowRight') ? 1 : 0) - (k('KeyA', 'ArrowLeft') ? 1 : 0); this.soft += (want - this.soft) * Math.min(1, dt * 7);
    const curve = Math.sign(s.dx) * Math.pow(Math.abs(s.dx), 1.4); this.now.steer = Math.max(-1, Math.min(1, this.soft + curve + (want || curve ? 0 : this.tilt())));
    const n = this.now, on = (v: boolean) => v ? 1 : 0, up = k('KeyW', 'ArrowUp') || this.hold.go, back = k('KeyS', 'ArrowDown'), space = k('Space'), shift = k('ShiftLeft', 'ShiftRight'), pad = this.hold.brake; n.up = n.down = 0; n.jump = n.run = false;
    if (this.how === 'fly') { const pull = (v: number) => Math.max(0, Math.min(1, (v - 0.35) / 0.5)); n.go = on(shift || this.hold.go); n.brake = on(space); n.up = k('KeyW', 'ArrowUp') || this.hold.up ? 1 : pull(-s.dy); n.down = back || pad ? 1 : pull(s.dy); }   // up is up and down is down; a little slack, so steering alone never costs height
    else if (this.how === 'walk') { n.go = up ? 1 : Math.max(0, -s.dy); n.brake = back ? 1 : Math.max(0, s.dy); n.run = shift || this.hold.go; n.jump = performance.now() < this.hopTill; }
    else if (this.how === 'lift') { n.go = up || space ? 1 : Math.max(0, -s.dy); n.brake = back || shift || pad ? 1 : Math.max(0, s.dy); }
    else { n.go = up ? 1 : Math.max(0, -s.dy); n.brake = back || pad || space && this.how === 'ride' ? 1 : Math.max(0, s.dy); n.jump = this.how === 'hop' && (space || this.hold.up) && performance.now() < this.hopTill; }
    return this.now;
  }
}
