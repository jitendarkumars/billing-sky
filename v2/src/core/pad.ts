// A game controller presses the same keys as the keyboard, so everything in the game works with it. In menus it moves from button to button.
/** what each button of a standard controller does while you play: A, B, X, Y, LB, RB, LT, RT (which is speed in the air), Back, Start, stick clicks, then the four arrows */
const PLAY: (string | null)[] = ['Space', 'KeyE', 'KeyF', 'KeyV', 'KeyR', 'KeyG', 'KeyS', 'KeyW', 'KeyC', 'KeyP', null, 'KeyT', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
export const codeOf = (i: number, how: string, picks: boolean): string | null => how === 'fly' && i === 7 ? 'ShiftLeft' : picks && i >= 12 && i <= 15 ? 'Digit' + [1, 3, 4, 2][i - 12] : (i === 4 || i === 5 || i === 2 || i === 11) && how !== 'walk' ? null : PLAY[i] ?? null;
export const soft = (v: number) => Math.abs(v) < 0.18 ? 0 : Math.sign(v) * (Math.abs(v) - 0.18) / 0.82;
type Box = { x: number; y: number };
/** the nearest button in the direction pushed; sideways distance counts double */
export function nearest(from: Box, all: Box[], dx: number, dy: number): number { let best = -1, top = 1e9; all.forEach((b, i) => { const x = b.x - from.x, y = b.y - from.y, on = x * dx + y * dy, off = Math.abs(x * dy) + Math.abs(y * dx); if (on < 6) return; const s = on + off * 2; if (s < top) { top = s; best = i; } }); return best; }
export function move(root: HTMLElement, dx: number, dy: number) {
  const l = [...root.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],input,[tabindex="0"]')].filter(e => e.offsetWidth), mid = (e: Element) => { const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, at = document.activeElement as HTMLElement;
  const e = l.includes(at) ? l[nearest(mid(at), l.map(mid), dx, dy)] : root.querySelector<HTMLElement>('.main:not(:disabled)') ?? l[0]; if (e) { root.classList.add('padded'); e.focus(); e.scrollIntoView({ block: 'nearest' }); }
}
export function press(root: HTMLElement) { const at = document.activeElement as HTMLElement; (root.contains(at) && at !== root ? at : root.querySelector<HTMLElement>('.main:not(:disabled)'))?.click(); }
