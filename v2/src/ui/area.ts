// The map of the place you are in: the small round one while you play, and the big one with every sight.
import { CELL, FARM, FOREST, N, PEOPLE, TEAS, X0, Z0, type Land } from '../core/land.ts';
import type { Roads } from '../core/roads.ts';
import { EIGHT, eighth, onDial, span, upright, within, type Item, type Way, type Zone } from '../game/guide.ts';
import { esc } from './atlas.ts';
import { icon } from './icons.ts';
import { getLang, say } from './text.ts';

export type AreaData = { paper: Paper; items: Item[]; me: { x: number; z: number; look: number }; goal: Way | null; zone: Zone | null; /** what the clue says */ clue: string; pick: string; /** an adventure is showing the way */ busy: boolean; guide(i: Item | null): void };
type Box = { x0: number; z0: number; x1: number; z1: number };
const GOLD = '#ffb52e', INK = '#122b35', SNOW = '#fff8ea', UP = '#8fe07a';
export const wayTo = (dx: number, dz: number) => { const hi = getLang() === 'hi'; return say('a_way', span(Math.hypot(dx, dz), hi)).replace('{d}', EIGHT[eighth(dx, dz)][hi ? 1 : 0]); };

/** the land as a picture, painted once and a few rows at a time, with roads and houses drawn over it as lines so they stay sharp */
export class Paper {
  readonly pic = document.createElement('canvas'); done = false; onDone: () => void = () => { }; private L: Land; private lines: { p: Path2D; b: Box; lane: boolean }[] = []; private homes: Map<number, Path2D> | null = null; private begun = false;
  constructor(L: Land, roads: Roads) {
    this.L = L; const side = new Set(L.site?.town ? L.site.roads.slice(L.site.town.streets) : []); for (const l of roads.lines) { const p = new Path2D(), b = { x0: 1e9, z0: 1e9, x1: -1e9, z1: -1e9 }; l.p.forEach(([x, z], i) => { i ? p.lineTo(x, z) : p.moveTo(x, z); b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.z0 = Math.min(b.z0, z); b.z1 = Math.max(b.z1, z); }); this.lines.push({ p, b, lane: side.has(l.p) }); }
  }
  start() {
    if (this.begun) return; this.begun = true; const { L } = this, n = N, c = this.pic, g = c.getContext('2d')!, T = L.site?.tint, W = L.site?.water, [fo, fa, te, pe] = [FOREST, FARM, TEAS, PEOPLE].map(k => L.masks[k]), P = n * n; c.width = c.height = n; let j = 0;
    const rows = () => {
      const t = performance.now(), from = j; const I = g.createImageData(n, Math.min(24, n - j)); while (j < n && j - from < 24) {
        for (let i = 0; i < n; i++) {
          const k = j * n + i, o = ((j - from) * n + i) * 4; let r = 186, q = 190, b = 134; const mix = (m: number, R: number, G: number, B: number) => { r += (R - r) * m; q += (G - q) * m; b += (B - b) * m; };
          if (T) mix(0.45, T[k], T[k + P], T[k + 2 * P]); mix(fa[k] / 255 * 0.5, 204, 200, 122); mix(fo[k] / 255 * 0.8, 92, 146, 92); mix(te[k] / 255 * 0.8, 122, 178, 92); mix(pe[k] / 255 * 0.6, 222, 206, 172);
          const e = i + 1 < n ? k + 1 : k, s = j + 1 < n ? k + n : k, f = Math.max(0.62, Math.min(1.22, 1 + (L.h[e] - L.h[k] + L.h[s] - L.h[k]) / CELL * 0.55)); r *= f; q *= f; b *= f; if (W && W[k] > 100) { const m = Math.min(1, (W[k] - 100) / 55); mix(m, 86, 164, 200); }
          I.data[o] = r; I.data[o + 1] = q; I.data[o + 2] = b; I.data[o + 3] = 255;
        } j++;
      } g.putImageData(I, 0, from); if (j < n) return void setTimeout(rows, Math.min(40, 4 + (performance.now() - t) * 1.5)); this.done = true; this.onDone();
    }; setTimeout(rows, 0);
  }
  /** draws the land round a point: s is pixels for one metre, turn is in radians */
  draw(g: CanvasRenderingContext2D, w: number, h: number, dpr: number, cx: number, cz: number, s: number, turn: number) {
    this.start(); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#8fae86'; g.fillRect(0, 0, w, h); g.translate(w / 2, h / 2); g.rotate(turn); g.scale(s, s); g.translate(-cx, -cz); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(this.pic, X0 - CELL / 2, Z0 - CELL / 2, N * CELL, N * CELL);
    const R = Math.hypot(w, h) / 2 / s, near = this.lines.filter(({ b }) => b.x1 > cx - R && b.x0 < cx + R && b.z1 > cz - R && b.z0 < cz + R); g.lineJoin = g.lineCap = 'round';
    for (const [c, m, px, lane] of [['#5b514366', 8, 1.6, true], ['#efe3c4', 6, 0.9, true], ['#5b5143', 9, 3, false], ['#fff3d2', 6, 1.6, false]] as const) { if (lane && s < 0.045) continue; g.strokeStyle = c; g.lineWidth = Math.max(m, px / s); for (const l of near) if (l.lane === lane) g.stroke(l.p); }   // side streets first and thinner, so the main roads stay easy to follow
    if (!this.L.site || s < 0.07) return; const H = this.homes ??= this.plans(), C = Paper.SQ; g.fillStyle = '#a4553a'; for (let j = Math.floor((cz - R) / C); j <= Math.floor((cz + R) / C); j++) for (let i = Math.floor((cx - R) / C); i <= Math.floor((cx + R) / C); i++) { const p = H.get(j * 4096 + i); if (p) g.fill(p, 'nonzero'); }
  }
  private static SQ = 256;
  /** the outline of every house, kept by squares so the small map only touches the ones it shows */
  private plans() {
    const S = this.L.site!, B = S.box, H = new Map<number, Path2D>(); for (let i = 0; i < S.boxes; i++) { const x = B.x[i] / 100, z = B.z[i] / 100, a = B.sx[i] / 100, b = B.sz[i] / 100; if (B.kind[i] > 50 || Math.min(a, b) < 1.2 || Math.max(a, b) > 160) continue; const k = Math.floor(z / Paper.SQ) * 4096 + Math.floor(x / Paper.SQ), t = B.turn[i] / 65535 * 2 * Math.PI, c = Math.cos(t), q = Math.sin(t); let g = H.get(k); if (!g) H.set(k, g = new Path2D()); g.moveTo(x + a * c + b * q, z - a * q + b * c); g.lineTo(x - a * c + b * q, z + a * q + b * c); g.lineTo(x - a * c - b * q, z + a * q - b * c); g.lineTo(x + a * c - b * q, z - a * q - b * c); g.closePath(); } return H;
  }
}
const ring = (g: CanvasRenderingContext2D, x: number, y: number, r: number) => { g.beginPath(); g.arc(x, y, r, 0, 6.2832); };
const arrow = (g: CanvasRenderingContext2D, x: number, y: number, a: number, r: number, fill: string) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, -r); g.lineTo(r * 0.72, r * 0.8); g.lineTo(0, r * 0.38); g.lineTo(-r * 0.72, r * 0.8); g.closePath(); g.lineWidth = 3; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke(); g.fillStyle = fill; g.fill(); g.restore(); };

/** the small one. What you look at is up, you are in the middle, and gold shows where to go */
export class Mini {
  private el: HTMLElement | null = null; private c!: HTMLCanvasElement; private b!: HTMLElement; private was = ''; private root: HTMLElement; private paper: Paper; private size = 0;
  constructor(root: HTMLElement, paper: Paper) { this.root = root; this.paper = paper; paper.onDone = () => { this.was = ''; }; }
  draw(on: boolean, x: number, z: number, look: number, reach: number, items: Item[], goal: Way | null, zone: Zone | null) {
    if (!this.el?.isConnected) { this.el = this.root.querySelector<HTMLElement>('#mini'); if (!this.el) return; this.c = this.el.querySelector('canvas')!; this.b = this.el.querySelector('b')!; this.was = ''; this.size = 0; } if (this.el.hidden === on) { this.el.hidden = !on; this.was = ''; this.size = 0; } if (!on) return;
    const at = zone ?? goal, inside = !!zone && within(zone, x, z), k = [Math.round(x), Math.round(z), Math.round(look * 60), reach, at ? Math.round(at.x) + ',' + Math.round(at.z) : '', zone?.r, items.length && items.filter(i => i.seen).length].join(); if (k === this.was) return; this.was = k;
    const dpr = Math.min(2, devicePixelRatio || 1), w = this.size ||= this.c.clientWidth; if (!w) { this.was = ''; return; } if (this.c.width !== Math.round(w * dpr)) this.c.width = this.c.height = Math.round(w * dpr); const g = this.c.getContext('2d')!, m = w / 2, s = m / reach, rim = m - 10;
    this.paper.draw(g, w, w, dpr, x, z, s, upright(look)); g.setTransform(dpr, 0, 0, dpr, m * dpr, m * dpr);
    if (zone) { const q = onDial(zone.x - x, zone.z - z, look, s, 1e9); ring(g, q.x, q.y, zone.r * s); g.fillStyle = '#ffb52e55'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = GOLD; g.stroke(); }
    for (const i of items) { const q = onDial(i.x - x, i.z - z, look, s, 1e9); if (Math.hypot(q.x, q.y) > m) continue; ring(g, q.x, q.y, 3.6); g.lineWidth = 2; g.strokeStyle = INK; g.fillStyle = i.seen ? UP : SNOW; g.stroke(); g.fill(); }
    if (at && !inside) { const q = onDial(at.x - x, at.z - z, look, s, rim); if (q.edge) arrow(g, q.x, q.y, Math.atan2(q.x, -q.y), 9, GOLD); else if (!zone) { ring(g, q.x, q.y, 6); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); g.fillStyle = GOLD; g.fill(); } }
    const n = onDial(0, -1e6, look, 1, m - 9); ring(g, n.x, n.y, 7.5); g.fillStyle = INK; g.fill(); g.fillStyle = '#ff8f6b'; g.font = "700 11px 'Baloo 2 Variable',system-ui,sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(getLang() === 'hi' ? 'उ' : 'N', n.x, n.y + 0.5); arrow(g, 0, 0, 0, 8, SNOW);
    const t = !at ? '' : inside ? say('a_look') : span(Math.hypot(at.x - x, at.z - z), getLang() === 'hi'); if (this.b.textContent !== t) this.b.textContent = t;
  }
}

/** the big one */
export class AreaMap {
  private el: HTMLElement; private D: AreaData; private c: HTMLCanvasElement; private pins: HTMLElement; private x = 0; private z = 0; private s = 0.1; private w = 0; private h = 0; private due = 0; private sel = ''; private hold = new Map<number, { x: number; y: number }>(); private watch: ResizeObserver; private fitted = false;
  constructor(el: HTMLElement, D: AreaData) {
    this.el = el; this.D = D; const { me } = D, by = (i: Item) => Math.hypot(i.x - me.x, i.z - me.z), items = [...D.items].sort((a, b) => by(a) - by(b)), pic = (i: Item) => i.kind === 'field' ? icon.target : i.kind === 'launch' ? icon.wing : i.seen ? icon.check : i.kind === 'holy' ? icon.diya : icon.pin;
    el.innerHTML = `<div class="plan"><canvas aria-hidden="true"></canvas><div class="pins">${items.map(i => `<button data-id="${i.id}" class="${i.kind}${i.seen ? ' got' : ''}" aria-label="${esc(i.name)}"><i>${pic(i)}</i><span>${esc(i.name)}</span></button>`).join('')}</div><div class="near2"><button data-z="1.6" aria-label="${say('a_in')}">+</button><button data-z="0.625" aria-label="${say('a_out')}">−</button><button data-z="me" aria-label="${say('hereNow')}">${icon.person}</button></div></div><div class="side"><div class="go" aria-live="polite"></div><ul class="list">${items.map(i => `<li><button data-id="${i.id}"><i class="${i.seen ? 'all' : ''}"></i><b>${esc(i.name)}</b><small>${wayTo(i.x - me.x, i.z - me.z)}</small>${i.into ? `<em class="into" title="${esc(i.into)}">${icon.diya}</em>` : ''}</button></li>`).join('')}</ul></div>`;
    this.c = el.querySelector('canvas')!; this.pins = el.querySelector('.pins')!; const plan = el.querySelector<HTMLElement>('.plan')!;
    el.addEventListener('click', e => { const t = e.target as HTMLElement, b = t.closest<HTMLElement>('[data-id]'), z = t.closest<HTMLElement>('[data-z]')?.dataset.z, a = t.closest<HTMLElement>('[data-a]')?.dataset.a; if (b) this.choose(b.dataset.id!, !!b.closest('.list')); else if (z === 'me') { this.x = me.x; this.z = me.z; this.s = Math.max(this.s, 0.12); this.ask(); } else if (z) this.zoom(+z, this.w / 2, this.h / 2); else if (a) D.guide(a === 'go' ? D.items.find(i => i.id === this.sel)! : null); });
    plan.addEventListener('wheel', e => { e.preventDefault(); const r = plan.getBoundingClientRect(); this.zoom(Math.exp(-Math.max(-60, Math.min(60, e.deltaMode ? e.deltaY * 20 : e.deltaY)) * (e.ctrlKey ? 0.012 : 0.004)), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
    this.c.addEventListener('pointerdown', e => { this.c.setPointerCapture(e.pointerId); this.hold.set(e.pointerId, { x: e.clientX, y: e.clientY }); });
    this.c.addEventListener('pointermove', e => { const q = this.hold.get(e.pointerId); if (!q) return; const o = [...this.hold.entries()].find(([k]) => k !== e.pointerId)?.[1], was = o && Math.hypot(q.x - o.x, q.y - o.y); this.x -= (e.clientX - q.x) / this.s / this.hold.size; this.z -= (e.clientY - q.y) / this.s / this.hold.size; q.x = e.clientX; q.y = e.clientY; if (o && was) { const r = plan.getBoundingClientRect(); this.zoom(Math.max(20, Math.hypot(q.x - o.x, q.y - o.y)) / Math.max(20, was), (q.x + o.x) / 2 - r.left, (q.y + o.y) / 2 - r.top); } this.ask(); });
    for (const k of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) this.c.addEventListener(k, e => this.hold.delete((e as PointerEvent).pointerId));
    const was = D.paper.onDone; D.paper.onDone = () => { was(); this.ask(); }; D.paper.start();
    this.watch = new ResizeObserver(() => { if (!el.isConnected) return this.watch.disconnect(); this.w = plan.clientWidth; this.h = plan.clientHeight; if (!this.w || !this.h) return; if (!this.fitted) { this.fitted = true; this.fit(); } this.ask(); }); this.watch.observe(plan);
    const first = D.items.find(i => i.id === D.pick) ?? (D.busy ? null : items.find(i => !i.seen && (i.kind === 'sight' || i.kind === 'holy'))); if (first) this.choose(first.id, false, false); else this.card();
  }
  /** shows you and where you are going, with room around */
  private fit() { const { me, goal, zone } = this.D, i = this.D.items.find(q => q.id === this.sel), t = zone ?? goal ?? i, r = zone?.r ?? 200, m = Math.min(this.w, this.h) / 2; if (!t) { this.x = me.x; this.z = me.z; this.s = m / 1500; } else { this.x = (me.x + t.x) / 2; this.z = (me.z + t.z) / 2; this.s = m / Math.max(500, Math.hypot(t.x - me.x, t.z - me.z) / 2 + r + 150); } this.bound(); }
  private bound() { const all = N * CELL, m = Math.min(this.w, this.h); this.s = Math.max(m / all, Math.min(1.2, this.s)); const lim = (v: number, o: number) => Math.max(o, Math.min(o + all, v)); this.x = lim(this.x, X0); this.z = lim(this.z, Z0); }
  private zoom(k: number, px: number, py: number) { const s = this.s, dx = px - this.w / 2, dy = py - this.h / 2; this.s *= k; this.bound(); this.x += dx / s - dx / this.s; this.z += dy / s - dy / this.s; this.ask(); }
  private ask() { if (!this.due) this.due = requestAnimationFrame(() => { this.due = 0; if (this.el.isConnected) this.paint(); }); }
  private paint() {
    this.bound(); const { w, h, s, D } = this, dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(w * dpr), H = Math.round(h * dpr); if (!w || !h) return; if (this.c.width !== W || this.c.height !== H) { this.c.width = W; this.c.height = H; } const g = this.c.getContext('2d')!, X = (x: number) => (x - this.x) * s + w / 2, Y = (z: number) => (z - this.z) * s + h / 2; D.paper.draw(g, w, h, dpr, this.x, this.z, s, 0); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const { me, goal, zone } = D, to = zone && !within(zone, me.x, me.z) ? zone : zone ? null : goal ?? D.items.find(i => i.id === this.sel) ?? null; if (to) { g.beginPath(); g.moveTo(X(me.x), Y(me.z)); g.lineTo(X(to.x), Y(to.z)); g.setLineDash([3, 9]); g.lineCap = 'round'; g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); g.lineWidth = 3.5; g.strokeStyle = GOLD; g.stroke(); g.setLineDash([]); }
    if (zone) { ring(g, X(zone.x), Y(zone.z), zone.r * s); g.fillStyle = '#ffb52e4d'; g.fill(); g.lineWidth = 4; g.strokeStyle = GOLD; g.stroke(); } else if (goal && !D.pick) { ring(g, X(goal.x), Y(goal.z), 9); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); g.fillStyle = GOLD; g.fill(); }
    ring(g, X(me.x), Y(me.z), 17); g.fillStyle = '#122b35b0'; g.fill(); arrow(g, X(me.x), Y(me.z), Math.PI - me.look, 12, SNOW);
    // a name is written only where it does not run into another one; the chosen place and the nearest ones go first
    const taken: number[][] = [[X(me.x) - 18, Y(me.z) - 18, X(me.x) + 18, Y(me.z) + 18]], P = [...this.pins.children] as HTMLElement[]; P.sort((a, b) => +(b.dataset.id === this.sel) - +(a.dataset.id === this.sel)); for (const e of P) { const i = D.items.find(q => q.id === e.dataset.id)!, x = X(i.x), y = Y(i.z), off = x < 4 || y < 4 || x > w - 4 || y > h - 4; e.hidden = off; if (off) continue; e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; const n = Math.min(150, 14 + i.name.length * 7.4), left = x + n + 18 > w - (y > h - 172 ? 58 : 0) && x > n + 18, b = left ? [x - n - 14, y - 11, x + 13, y + 11] : [x - 13, y - 11, x + n + 14, y + 11], ok = b[0] > 0 && !taken.some(q => q[0] < b[2] && q[2] > b[0] && q[1] < b[3] && q[3] > b[1]); e.classList.toggle('quiet', !ok); e.classList.toggle('left', left); taken.push(ok ? b : [x - 13, y - 13, x + 13, y + 13]); }
  }
  private choose(id: string, move: boolean, draw = true) {
    this.sel = id; const i = this.D.items.find(q => q.id === id)!; this.el.querySelectorAll<HTMLElement>('[data-id]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.id === id))); if (move) { this.x = i.x; this.z = i.z; } else if (draw) { const b = this.el.querySelector<HTMLElement>(`.list [data-id="${CSS.escape(id)}"]`)!, u = b.closest('ul')!; u.scrollTop = b.offsetTop - u.offsetTop - 60; } this.card(); if (draw) this.ask();
  }
  private card() {
    const D = this.D, { me, zone, goal } = D, i = this.D.items.find(q => q.id === this.sel), e = this.el.querySelector('.go')!, way = (q: Way) => `<p class="way">${icon.compass}${wayTo(q.x - me.x, q.z - me.z)}</p>`;
    if (!i) { const t = zone ?? goal; e.innerHTML = `<h3>${say(zone ? 'a_zone' : goal ? 'a_goal' : 'a_here')}</h3>${D.clue ? `<p>${esc(D.clue)}</p>` : ''}${zone && within(zone, me.x, me.z) ? `<p class="way">${icon.eye}${say('a_in2')}</p>` : t ? way(t) : ''}`; return; }
    e.innerHTML = `<h3>${esc(i.name)}</h3>${way(i)}${i.into ? `<p class="way">${icon.diya}${esc(i.into)}</p>` : ''}<p class="tell">${i.seen ? esc(i.note) : say(i.kind === 'field' || i.kind === 'launch' ? 'a_any' : 'a_new')}</p>${D.busy ? `<p class="tell">${say('a_busy')}</p>` : D.pick === i.id ? `<button class="btn" data-a="stop">${icon.close}<span>${say('a_stop')}</span></button>` : `<button class="btn main" data-a="go">${icon.compass}<span>${say('a_guide')}</span></button>`}`;
  }
}
