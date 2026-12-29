// Design your wing: five arts, three colour sets each, painted on the glider in the game.
import * as THREE from 'three/webgpu';
import { ART, W } from '../tales/art.ts';
import { drawWing, TONES, type ArtId } from '../world/art.ts';
import { btn, icon, tx, type D, type Hooks, type Part } from './part.ts';
export class Art implements Part {
  readonly id = 'art'; readonly icon = 'brush' as const; readonly name = W.name; readonly about = W.about; private d: D; private X: Hooks; private look: ArtId = 'madhubani'; private tone = 0; private tex: THREE.CanvasTexture | null = null;
  constructor(d: D, X: Hooks) { this.d = d; this.X = X; const S = d.save.more.art; if (S.style in ART) this.look = S.style as ArtId; else S.on = false; this.tone = S.tone % 3; S.tone = this.tone; }
  /** the painted cloth, or null for a plain wing */
  cloth(): THREE.Texture | null { const S = this.d.save.more.art; if (!S.on) return null; const small = this.X.touch; this.tex = new THREE.CanvasTexture(drawWing(S.style, S.tone, small ? 512 : 1024, small ? 128 : 256)); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4; return this.tex; }
  act(v: string) {
    const [k, a] = v.split(' '), S = this.d.save.more.art; if (k === 'style') { this.look = a as ArtId; this.tone = 0; } else if (k === 'tone') this.tone = +a; else if (k === 'on') { S.on = true; S.style = this.look; S.tone = this.tone; this.d.keep(); this.X.wing(); this.d.sound.bells(523, 659, 784); } else if (k === 'off') { S.on = false; this.d.keep(); this.X.wing(); } else if (k === 'fly') { this.d.begin(); return; }
    this.X.page('art');
  }
  html(): string {
    const S = this.d.save.more.art, a = ART[this.look], mine = S.on && S.style === this.look && S.tone === this.tone;
    return `<section><canvas class="wingart" width="640" height="190" role="img" aria-label="${tx(a.n)}"></canvas><div class="swatch" role="group" aria-label="${tx(W.colours)}">${TONES[this.look].map((t, i) => `<button data-do="more" data-v="art tone ${i}" aria-pressed="${i === this.tone}" aria-label="${tx(W.colours)} ${i + 1}"><i style="background:${t[0]}"></i><i style="background:${t[2]}"></i><i style="background:${t[3]}"></i><i style="background:${t[4] === t[3] ? t[0] : t[4]}"></i></button>`).join('')}</div>${mine ? btn('art fly', tx(W.fly), 'main', icon.wing) : btn('art on', tx(W.wear), 'main', icon.brush)}${S.on ? btn('art off', tx(W.plain)) : ''}</section><section><h3>${tx(a.n)}</h3><p class="note"><b>${tx(a.from)}</b> ${tx(a.about)}</p><div class="arts">${(Object.keys(ART) as ArtId[]).map(k => `<button data-do="more" data-v="art style ${k}" aria-pressed="${k === this.look}"><canvas width="220" height="66" data-art="${k}"></canvas><span>${tx(ART[k].n)}</span></button>`).join('')}</div><p class="note">${tx(W.only)}</p></section>`;
  }
  shown(e: HTMLElement) {
    const big = e.querySelector<HTMLCanvasElement>('.wingart'); if (!big) return; bow(big, drawWing(this.look, this.tone, 1024, 256)); e.querySelectorAll<HTMLCanvasElement>('[data-art]').forEach(c => bow(c, drawWing(c.dataset.art!, 0, 512, 128)));
  }
}
/** bends the flat painting into the shape of a wing seen from the front */
function bow(c: HTMLCanvasElement, art: HTMLCanvasElement) {
  const g = c.getContext('2d')!, W = c.width, H = c.height; g.clearRect(0, 0, W, H); for (let x = 0; x < W; x++) { const u = x / W * 2 - 1, k = Math.sqrt(Math.max(0, 1 - u * u * 0.94)), h = H * (0.18 + 0.42 * k), y = H * 0.94 - H * 0.88 * k + (H * 0.88 * 0.245) * 0; g.drawImage(art, x / W * art.width, 0, art.width / W, art.height, x, Math.max(2, y), 1.3, h); }
}
