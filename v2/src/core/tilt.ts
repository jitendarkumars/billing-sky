// Lean a phone left or right like a steering wheel, upright or flat, in portrait or landscape. The sums need no page, so tests can run them.
const DEAD = 4, FULL = 24, RAD = Math.PI / 180;
/** degrees of lean to the right of the screen, from the phone's beta and gamma and the way the screen is turned (0, 90, 180, 270) */
export function lean(beta: number, gamma: number, turned: number) { const b = beta * RAD, c = gamma * RAD, a = turned * RAD, x = Math.cos(b) * Math.sin(c), y = -Math.sin(b); return Math.asin(Math.max(-1, Math.min(1, x * Math.cos(a) - y * Math.sin(a)))) / RAD; }
/** a lean as steering, right is positive: nothing for a small wobble, then a smooth ramp */
export function steerOf(deg: number, flip = false) { const m = Math.abs(deg); if (m <= DEAD) return 0; const u = Math.min(1, (m - DEAD) / (FULL - DEAD)); return Math.sign(deg) * u * u * (3 - 2 * u) * (flip ? -1 : 1); }
export type TiltMode = 'off' | 'on' | 'flip';
export class Tilt {
  private mode: TiltMode = 'off'; private v = 0; private at = -1e9; private heard = false; private waiting = false; onRefused: () => void = () => { };
  private hear = (e: DeviceOrientationEvent) => { if (this.mode === 'off' || e.beta === null || e.gamma === null) return; const turned = screen.orientation?.angle ?? ((window as any).orientation + 360) % 360; this.v += (steerOf(lean(e.beta, e.gamma, turned || 0), this.mode === 'flip') - this.v) * 0.25; this.at = performance.now(); };
  /** an iPhone asks the player first, and only right after a tap */
  set(mode: TiltMode, tapped: boolean) {
    this.mode = mode; this.v = 0; if (mode === 'off' || this.heard) return; const D = (window as any).DeviceOrientationEvent; if (!D) return this.onRefused(); const listen = () => { if (!this.heard) addEventListener('deviceorientation', this.hear); this.heard = true; };
    if (typeof D.requestPermission !== 'function') return listen();
    const ask = () => { this.waiting = false; if (this.mode !== 'off') D.requestPermission().then((r: string) => r === 'granted' ? listen() : this.onRefused()).catch(() => this.onRefused()); };
    if (tapped) ask(); else if (!this.waiting) { this.waiting = true; addEventListener('click', ask, { once: true, capture: true }); }
  }
  /** a phone that stops answering lets go of the steering */
  get steer() { return this.mode !== 'off' && performance.now() - this.at < 500 ? this.v : 0; }
}
