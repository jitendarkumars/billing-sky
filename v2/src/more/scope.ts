// The frame of the binoculars on the screen: a dark edge, a ring, and a card that says what is in the middle.
import { esc } from './part.ts';
export class Frame {
  private e: HTMLElement | null = null; private last = '';
  show(on: boolean) { document.body.classList.toggle('glassing', on); if (!on) { this.e?.remove(); this.e = null; this.last = ''; return; } if (this.e) return; const e = this.e = document.createElement('div'); e.id = 'glass'; e.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><circle class="b" cx="50" cy="50" r="44"/><circle class="p" cx="50" cy="50" r="44" pathLength="100"/></svg><div class="card" role="status" hidden><b></b><small></small><p></p></div>'; (document.getElementById('ui') ?? document.body).prepend(e); }
  /** part: how long you have held still, 0 to 1 */
  say(t: string, s: string, p: string, part = 0) { const e = this.e; if (!e) return; e.style.setProperty('--h', String(Math.round(part * 50) * 2)); const k = t + '|' + s + '|' + p; if (k === this.last) return; this.last = k; const c = e.querySelector<HTMLElement>('.card')!; c.hidden = !t; if (t) c.innerHTML = `<b>${esc(t)}</b><small>${esc(s)}</small>${p ? `<p>${esc(p)}</p>` : ''}`; }
}
