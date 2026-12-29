// Photo mode: the game holds still, you move the camera, choose a look, a frame and the light, and keep the picture.
// Everything happens on your device; a picture leaves it only if you press Share yourself.
import * as THREE from 'three/webgpu';
import type { Land } from './core/land.ts';
import type { Blocks } from './game/blocks.ts';
import { sees } from './game/view.ts';
export { mark } from './game/view.ts';
import type { Facts } from './game/shot.ts';
import type { Goal } from './snap.ts';
import { HOURS, type Hour } from './game/weather.ts';
import { icon } from './ui/icons.ts';
import { say, type Words } from './ui/text.ts';

type Op = ['saturate' | 'contrast' | 'brightness' | 'sepia', number];
/** each look is a short list of the browser's own colour steps, so the live view and the saved picture match */
export const LOOKS: Record<string, Op[]> = { plain: [], warm: [['sepia', 0.28], ['saturate', 1.3], ['contrast', 1.04]], vivid: [['saturate', 1.45], ['contrast', 1.12]], soft: [['contrast', 0.86], ['brightness', 1.08], ['saturate', 0.85]], old: [['sepia', 0.85], ['contrast', 0.92], ['brightness', 1.04]], mono: [['saturate', 0], ['contrast', 1.18]] };
export const FRAMES = ['full', 'square', 'card'] as const; export type Frame = typeof FRAMES[number];
export const css = (l: Op[]) => l.map(([k, v]) => `${k}(${v})`).join(' ') || 'none';
/** the same steps as one 3 by 4 table, from the formulas of the CSS filter standard */
export function table(l: Op[]): number[] {
  let m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]; for (const [k, v] of l) {
    const s = 1 - v, n = k === 'saturate' ? [0.213 + 0.787 * v, 0.715 - 0.715 * v, 0.072 - 0.072 * v, 0, 0.213 - 0.213 * v, 0.715 + 0.285 * v, 0.072 - 0.072 * v, 0, 0.213 - 0.213 * v, 0.715 - 0.715 * v, 0.072 + 0.928 * v, 0] : k === 'sepia' ? [0.393 + 0.607 * s, 0.769 - 0.769 * s, 0.189 - 0.189 * s, 0, 0.349 - 0.349 * s, 0.686 + 0.314 * s, 0.168 - 0.168 * s, 0, 0.272 - 0.272 * s, 0.534 - 0.534 * s, 0.131 + 0.869 * s, 0] : k === 'contrast' ? [v, 0, 0, 127.5 * s, 0, v, 0, 127.5 * s, 0, 0, v, 127.5 * s] : [v, 0, 0, 0, 0, v, 0, 0, 0, 0, v, 0];
    const o: number[] = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) o.push(n[r * 4] * m[c] + n[r * 4 + 1] * m[4 + c] + n[r * 4 + 2] * m[8 + c] + (c === 3 ? n[r * 4 + 3] : 0)); m = o;
  } return m;
}
/** the part of a w by h view that a frame keeps */
export function crop(w: number, h: number, f: Frame) { if (f === 'full') return { x: 0, y: 0, w, h }; const a = f === 'square' ? 1 : w >= h ? 1.5 : 1 / 1.5, cw = Math.min(w, h * a), ch = cw / a; return { x: (w - cw) / 2, y: (h - ch) / 2, w: cw, h: ch }; }
/** tall: metres from the ground to the top */
export type Mark = { id: string; name: string; x: number; y: number; z: number; tall: number };
/** which sights are in the picture: inside the frame, near enough to be more than a dot, and not behind a hill or a building */
export function inShot(L: Land, cam: THREE.PerspectiveCamera, marks: Mark[], keep: { w: number; h: number }, blocks: Blocks | null = null): Mark[] {
  const v = new THREE.Vector3(), e = cam.position, near = 1100 / Math.tan(cam.fov * Math.PI / 360) * 0.6; return marks.map(m => ({ m, d: Math.hypot(m.x - e.x, m.z - e.z) })).filter(({ m, d }) => {
    if (d > near) return false; v.set(m.x, m.y, m.z).applyMatrix4(cam.matrixWorldInverse); if (v.z > -2) return false; v.applyMatrix4(cam.projectionMatrix); if (Math.abs(v.x) > keep.w * 0.96 || Math.abs(v.y) > keep.h * 0.96) return false;
    return sees(L, blocks, e.x, e.y, e.z, m.x, m.z, m.tall);
  }).sort((a, b) => a.d - b.d).map(q => q.m);
}

export type Studio = { L: Land; blocks: Blocks | null; R: any; cam: THREE.PerspectiveCamera; scene: THREE.Scene; me: { x: number; y: number; z: number; heading: number; mode: string }; place: string; id: string; marks: Mark[]; hide(on: boolean): void; light(h: Hour | null): void; size(): void; click(): void; took(m: Mark[], f: Facts): [string, number, number]; sky(): Pick<Facts, 'kind' | 'season'>; goal(f: Facts): Goal | null; dare(f: Facts): string; done(): void; wall(x: number, y: number, z: number): boolean; hour(): Hour };
export class Booth {
  on = false; private S: Studio; private el: HTMLElement; private yaw = 0; private tilt = 0.2; private dist = 8; private zoom = 55; private up = 0; private side = 0; private look = 'plain'; private frame: Frame = 'full'; private hour: Hour = 'day'; private tab: 'look' | 'frame' | 'light' = 'look'; private hid = false; private shot: { blob: Blob; url: string; note: string; stars: number; f: Facts } | null = null; private fingers = new Map<number, [number, number]>(); private busy = false; private said = ''; private look2 = 0;
  constructor(S: Studio) {
    this.S = S; const e = this.el = document.createElement('section'); e.id = 'photo'; e.hidden = true; document.getElementById('ui')!.after(e); e.addEventListener('click', q => { const b = (q.target as HTMLElement).closest<HTMLElement>('[data-p]'); if (b) this.act(b.dataset.p!, b.dataset.v ?? ''); });
    e.addEventListener('input', q => { const r = q.target as HTMLInputElement; if (r.type === 'range') this.zoom = 100 - +r.value; });
    const pad = (q: PointerEvent) => (q.target as HTMLElement).id === 'pcatch';
    e.addEventListener('pointerdown', q => { if (!pad(q)) return; (q.target as HTMLElement).setPointerCapture(q.pointerId); this.fingers.set(q.pointerId, [q.clientX, q.clientY]); });
    e.addEventListener('pointermove', q => { const f = this.fingers.get(q.pointerId); if (!f) return; const dx = q.clientX - f[0], dy = q.clientY - f[1], w = Math.min(innerWidth, innerHeight), o = [...this.fingers].find(([id]) => id !== q.pointerId)?.[1];
      if (o) { const a = Math.hypot(f[0] - o[0], f[1] - o[1]), b = Math.hypot(q.clientX - o[0], q.clientY - o[1]); if (a > 10 && b > 10) this.far(this.dist * a / b); this.slide(dx / w * 0.5, dy / w * 0.5); } else if (q.shiftKey || q.buttons === 2) this.slide(dx / w, dy / w); else this.turn(dx / w * 3.6, dy / w * 2.6); f[0] = q.clientX; f[1] = q.clientY; });
    for (const k of ['pointerup', 'pointercancel'] as const) e.addEventListener(k, q => { this.fingers.delete((q as PointerEvent).pointerId); }); e.addEventListener('contextmenu', q => q.preventDefault()); e.addEventListener('wheel', q => { if (pad(q as any)) this.far(this.dist * Math.exp(q.deltaY * 0.0012)); }, { passive: true });
    addEventListener('keydown', q => { if (!this.on) return; q.stopImmediatePropagation(); if (q.code === 'Escape' || q.code === 'KeyV') { if (this.shot) this.again(); else this.close(); } else if (this.shot) return; else if (q.code === 'Space' && !(q.target as HTMLElement).closest?.('button,input')) { q.preventDefault(); void this.take(); } else if ((q.target as HTMLElement).tagName !== 'INPUT') { const k = { ArrowLeft: [-0.1, 0], ArrowRight: [0.1, 0], ArrowUp: [0, 0.07], ArrowDown: [0, -0.07] }[q.code]; if (k) this.turn(k[0], k[1]); else if (q.code === 'Equal') this.far(this.dist * 0.9); else if (q.code === 'Minus') this.far(this.dist / 0.9); } }, true);
  }
  private turn(a: number, b: number) { this.yaw -= a; this.tilt = Math.max(-0.45, Math.min(1.45, this.tilt + b)); }
  private far(d: number) { this.dist = Math.max(1.6, Math.min(70, d)); }
  private slide(a: number, b: number) { const r = this.dist * 1.4; this.side = Math.max(-r, Math.min(r, this.side - a * this.dist * 1.5)); this.up = Math.max(-r, Math.min(r, this.up + b * this.dist * 1.5)); }
  open() {
    const S = this.S, c = S.cam.position, me = S.me, air = me.mode === 'fly' || me.mode === 'ready'; this.on = true; this.high = air ? 3 : 1.2; const dx = c.x - me.x, dy = c.y - me.y - this.high, dz = c.z - me.z; this.dist = Math.max(2, Math.min(70, Math.hypot(dx, dy, dz))); this.yaw = Math.atan2(dx, dz); this.tilt = Math.asin(Math.max(-0.4, Math.min(0.95, dy / this.dist))); this.zoom = Math.round(S.cam.fov); this.up = this.side = 0; this.hid = false; this.hour = S.hour(); this.tab = 'look'; this.said = ''; document.body.classList.add('photo'); this.el.hidden = false; this.draw(); this.paint();
  }
  private high = 1.2;
  close() { if (!this.on) return; this.on = false; this.drop(); this.fingers.clear(); this.el.hidden = true; this.el.innerHTML = ''; document.body.classList.remove('photo'); document.getElementById('view')!.style.filter = ''; this.S.hide(false); this.S.light(null); this.S.done(); }
  private drop() { if (this.shot) URL.revokeObjectURL(this.shot.url); this.shot = null; }
  private paint() { document.getElementById('view')!.style.filter = this.look === 'plain' ? '' : css(LOOKS[this.look]); const c = crop(innerWidth, innerHeight, this.frame), m = this.el.querySelector<HTMLElement>('#pmask'); if (m) { m.hidden = this.frame === 'full'; Object.assign(m.style, { left: c.x + 'px', top: c.y + 'px', width: c.w + 'px', height: c.h + 'px' }); m.className = this.frame; } }
  resize() { if (this.on && !this.shot) this.paint(); }
  /** everything a challenge asks about the picture in the frame */
  facts(): Facts {
    const S = this.S, c = S.cam, e = c.position, d = c.getWorldDirection(new THREE.Vector3()), g = crop(innerWidth, innerHeight, this.frame), keep = { w: g.w / innerWidth, h: g.h / innerHeight }, me = S.me, v = new THREE.Vector3(me.x, me.y + 1.1, me.z), near = v.distanceTo(e), w = v.clone().applyMatrix4(c.matrixWorldInverse); v.project(c);
    return { place: S.id, x: e.x, y: e.y, z: e.z, yaw: Math.atan2(d.x, d.z), pitch: Math.asin(Math.max(-1, Math.min(1, d.y))), fov: c.fov, wide: Math.max(0.35, Math.min(3, innerWidth / innerHeight)), look: this.look as Facts['look'], frame: this.frame, ...S.sky(), hour: this.hour, mx: me.x, my: me.y, mz: me.z, air: me.mode === 'fly', up: e.y - S.L.height(e.x, e.z),
      seen: inShot(S.L, c, S.marks, keep, S.blocks).map(m => ({ id: m.id, d: Math.hypot(m.x - e.x, m.z - e.z) })), pilot: !this.hid && w.z < 0 && near < 75 && Math.abs(v.x) < keep.w * 0.96 && Math.abs(v.y) < keep.h * 0.96 };
  }
  /** what is asked for, ticked off as you aim */
  private ask() {
    const now = performance.now(); if (this.shot || this.busy || now - this.look2 < 200) return; const e = this.el.querySelector<HTMLElement>('#pask'); if (!e) return; this.look2 = now; const g = this.S.goal(this.facts()), k = g ? g.title + g.pct + g.list.map(q => +q[1]).join('') + this.tab : ''; if (k === this.said && e.innerHTML) return; const same = this.said.startsWith(g?.title ?? '-') && !!e.innerHTML; this.said = k; e.hidden = !g; if (!g) return;
    if (!same || !g.pic) { e.innerHTML = `${g.pic ? '<img alt="">' : ''}<div><b></b>${g.pct >= 0 ? '<meter min="0" max="100" low="45" high="68" optimum="100"></meter><strong></strong>' : `<ul>${g.list.map(q => `<li class="${q[1] ? 'ok' : ''}">${q[1] ? icon.check : '<i></i>'}<span></span></li>`).join('')}</ul>`}</div>`; e.querySelector('b')!.textContent = g.title; e.querySelectorAll('li span').forEach((s, i) => { s.textContent = g.list[i][0]; }); const im = e.querySelector('img'); if (im) { im.src = g.pic; im.style.filter = g.tint; } }
    if (g.pct >= 0) { e.querySelector('meter')!.value = g.pct; e.querySelector('strong')!.textContent = say('ph_pct', g.pct); }
  }
  private draw() {
    const row = this.tab === 'look' ? Object.keys(LOOKS).map(k => ['look', k, say(('pl_' + k) as Words), this.look === k]) : this.tab === 'frame' ? FRAMES.map(k => ['frame', k, say(('pf_' + k) as Words), this.frame === k]) : HOURS.map(k => ['hour', k, say(('wh_' + k) as Words), this.hour === k]);
    this.said = ''; this.look2 = 0; this.el.innerHTML = `<div id="pcatch" aria-hidden="true"></div><div id="pmask" hidden></div><div id="pask" hidden></div><button class="round" data-p="hide" aria-pressed="${this.hid}" aria-label="${say('p_hide')}">${icon.person}</button><button class="round" data-p="close" aria-label="${say('close')}">${icon.close}</button><div id="pbar"><div class="tabs" role="group">${(['look', 'frame', 'light'] as const).map(k => `<button data-p="tab" data-v="${k}" aria-pressed="${this.tab === k}">${say(('pt_' + k) as Words)}</button>`).join('')}</div><div class="opts" role="group">${row.map(([a, v, n, on]) => `<button data-p="${a}" data-v="${v}" aria-pressed="${on}">${n}</button>`).join('')}</div><label><span>${say('p_zoom')}</span><input type="range" min="20" max="88" value="${100 - this.zoom}"></label><button id="pgo" data-p="take" aria-label="${say('st_shot')}">${icon.camera}</button></div>`;
  }
  private act(a: string, v: string) {
    if (a === 'close') this.close(); else if (a === 'hide') { this.hid = !this.hid; this.S.hide(this.hid); this.draw(); this.paint(); } else if (a === 'tab') { this.tab = v as any; this.draw(); this.paint(); } else if (a === 'look') { this.look = v; this.draw(); this.paint(); } else if (a === 'frame') { this.frame = v as Frame; this.draw(); this.paint(); } else if (a === 'hour') { this.hour = v as Hour; this.S.light(this.hour); this.draw(); this.paint(); }
    else if (a === 'dare' && this.shot) void this.dare(); else if (a === 'take') void this.take(); else if (a === 'again') this.again(); else if (a === 'save' && this.shot) { const l = document.createElement('a'); l.href = this.shot.url; l.download = this.file; l.click(); } else if (a === 'share' && this.shot) navigator.share({ files: [new File([this.shot.blob], this.file, { type: 'image/jpeg' })] }).catch(() => { /* closed without sharing */ });
  }
  private get file() { return 'billing-sky-' + this.S.place.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.jpg'; }
  /** sends a friend the numbers of this photo as a link; the picture itself stays here */
  private async dare() {
    const url = this.S.dare(this.shot!.f), text = say('ph_send'), told = (t: string) => { const s = this.el.querySelector('[data-p=dare] span'); if (s) { s.textContent = t; setTimeout(() => { if (s.isConnected) s.textContent = say('ph_dare'); }, 2500); } };
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ text, url }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(text + ' ' + url); told(say('linkCopied')); } catch { const i = this.el.querySelector<HTMLInputElement>('#plink'); if (i) { i.hidden = false; i.value = url; i.focus(); i.select(); } }
  }
  private again() { this.drop(); this.draw(); this.paint(); }
  /** where the camera stands now; it stays above the ground and out of walls */
  place() {
    const S = this.S, c = S.cam, me = S.me, sx = Math.cos(this.yaw), sz = -Math.sin(this.yaw), ax = me.x + sx * this.side, ay = me.y + this.high + this.up, az = me.z + sz * this.side; let d = this.dist; const at = (k: number) => [ax + Math.sin(this.yaw) * Math.cos(this.tilt) * k, ay + Math.sin(this.tilt) * k, az + Math.cos(this.yaw) * Math.cos(this.tilt) * k];
    if (S.wall(ax, ay, az) === false) for (let k = 0.6; k < this.dist; k += Math.max(0.4, this.dist / 40)) { const [x, y, z] = at(k); if (S.wall(x, y, z)) { d = Math.max(0.6, k - 0.7); break; } }
    const [x, y, z] = at(d), aimY = Math.max(ay, S.L.height(ax, az) + 0.3); c.position.set(x, Math.max(y, S.L.height(x, z) + 0.45), z); c.lookAt(ax, aimY, az); if (c.fov !== this.zoom) c.fov = this.zoom; c.updateProjectionMatrix(); c.updateMatrixWorld(); this.ask();
  }
  /** draws the view once at the size of a good photo, then trims, tints and frames it */
  async take() {
    if (this.busy || this.shot) return; this.busy = true; const S = this.S, W = innerWidth, H = innerHeight, k = Math.min(2048 / Math.max(W, H), 3), g = crop(W, H, this.frame), card = this.frame === 'card';
    try {
      S.click(); const w = Math.round(g.w * k), h = Math.round(g.h * k), b = card ? Math.round(Math.min(w, h) * 0.05) : 0, foot = card ? Math.round(Math.min(w, h) * 0.15) : 0, out = document.createElement('canvas'); out.width = w + b * 2; out.height = h + b + foot; const x = out.getContext('2d', { willReadFrequently: true })!;
      S.R.setPixelRatio(k); S.R.setSize(W, H, false); S.R.render(S.scene, S.cam); const cv = S.R.domElement as HTMLCanvasElement, r = cv.width / W; x.drawImage(cv, g.x * r, g.y * r, g.w * r, g.h * r, b, b, w, h); S.size();
      if (LOOKS[this.look].length) { const q = x.getImageData(b, b, w, h), p = q.data, m = table(LOOKS[this.look]); for (let i = 0; i < p.length; i += 4) { const R = p[i], G = p[i + 1], B = p[i + 2]; p[i] = m[0] * R + m[1] * G + m[2] * B + m[3]; p[i + 1] = m[4] * R + m[5] * G + m[6] * B + m[7]; p[i + 2] = m[8] * R + m[9] * G + m[10] * B + m[11]; } x.putImageData(q, b, b); }
      const seen = inShot(S.L, S.cam, S.marks, { w: g.w / W, h: g.h / H }, S.blocks), title = seen[0]?.name ?? S.place, u = Math.min(w, h); x.textBaseline = 'middle';
      if (card) {
        x.globalCompositeOperation = 'destination-over'; x.fillStyle = '#fbf5e8'; x.fillRect(0, 0, out.width, out.height); x.globalCompositeOperation = 'source-over'; const y = b + h + foot * 0.5; let s = foot * 0.46; x.fillStyle = '#122b35'; do { x.font = `800 ${s}px "Baloo 2 Variable",sans-serif`; s *= 0.94; } while (x.measureText(title).width > w * 0.66 && s > 8); x.fillText(title, b, y + s * 0.08);
        ['#2f6fbf', '#d9d2c2', '#d2402f', '#3b8f4c', '#f0b92f'].forEach((c, i) => { const f = foot * 0.2, l = b + w - (5 - i) * f * 1.18; x.fillStyle = c; x.beginPath(); x.moveTo(l, y - f * 0.95); x.lineTo(l + f, y - f * 0.95); x.lineTo(l + f, y + f * 0.35); x.lineTo(l + f / 2, y + f * 0.1); x.lineTo(l, y + f * 0.35); x.fill(); }); x.fillStyle = '#5a6d74'; x.font = `600 ${foot * 0.17}px "Baloo 2 Variable",sans-serif`; x.textAlign = 'right'; x.fillText('Billing Sky', b + w, y + foot * 0.27);
      } else { x.font = `700 ${u * 0.032}px "Baloo 2 Variable",sans-serif`; x.textAlign = 'right'; x.shadowColor = '#0008'; x.shadowBlur = u * 0.01; x.fillStyle = '#fffd'; x.fillText('Billing Sky', w - u * 0.025, h - u * 0.035); }
      const blob = await new Promise<Blob>((ok, no) => out.toBlob(q => q ? ok(q) : no(new Error('The picture could not be made')), 'image/jpeg', 0.92)); if (!this.on) return; const f = this.facts(), [note, , stars] = S.took(seen, f); this.shot = { blob, url: URL.createObjectURL(blob), note, stars, f }; this.show();
    } catch (e) { console.error(e); S.size(); const m = this.el.querySelector('#pbar'); m?.setAttribute('data-oops', say('p_fail')); } finally { this.busy = false; }
  }
  private show() {
    const s = this.shot!; let can = false; try { can = !!navigator.canShare?.({ files: [new File([s.blob], this.file, { type: 'image/jpeg' })] }); } catch { /* this browser cannot share pictures */ }
    this.el.innerHTML = `<div id="pshow" role="dialog" aria-label="${say('p_yours')}"><img alt="${say('p_yours')}"><div>${s.stars >= 0 ? `<span class="stars" role="img" aria-label="${s.stars}/3">${[0, 1, 2].map(i => `<i class="${i < s.stars ? 'y' : ''}">${icon.star}</i>`).join('')}</span>` : ''}<p role="status"></p><div class="row"><button class="btn main" data-p="save">${icon.save}<span>${say('p_save')}</span></button>${can ? `<button class="btn" data-p="share">${icon.share}<span>${say('p_share')}</span></button>` : ''}<button class="btn" data-p="dare">${icon.friends}<span>${say('ph_dare')}</span></button><button class="btn" data-p="again">${icon.camera}<span>${say('p_again')}</span></button><button class="btn plain" data-p="close"><span>${say('done3')}</span></button></div><input id="plink" readonly hidden aria-label="${say('ph_dare')}"><small>${say('p_own')} ${say('ph_own')}</small></div></div>`;
    (this.el.querySelector('img') as HTMLImageElement).src = s.url; this.el.querySelector('p')!.textContent = s.note; this.el.querySelector<HTMLElement>('.main')!.focus({ preventScroll: true });
  }
}
