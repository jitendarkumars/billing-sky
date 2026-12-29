// The map of India: every place as a dot, a list to search, and one button to go there.
import { extras } from '../core/extras.ts';
import { icon } from './icons.ts';
import { say } from './text.ts'; import { mb, type Keeper } from '../keep.ts';
export type Spot = { id: string; name: string; sub: string; lat: number; lon: number; n: number; h: number; tow: number; kb: number; k: string; real?: 1 };
export const BIR: Spot = { id: 'bir', name: 'Bir Billing', sub: 'Kangra, Himachal Pradesh', lat: 32.04, lon: 76.72, n: 6, h: 2400, tow: 0, kb: 514, k: 'hills' };
let data: Promise<{ spots: Spot[]; out: string[] }> | null = null;
const get = async (f: string) => { const r = await fetch(new URL('./places/' + f, document.baseURI).href); if (!r.ok) throw new Error(f + ' ' + r.status); return r.json(); };
export const loadAtlas = () => data ??= Promise.all([get('index.json'), get('india.json')]).then(([a, b]) => ({ spots: [BIR, ...a.map((s: Spot) => ({ ...s, n: s.n + extras(s.id).length }))], out: b.out })).catch(e => { data = null; throw e; });
export const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const X = (s: Spot) => (s.lon - 67.5) * 20, Y = (s: Spot) => (37 - s.lat) * 20, plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9 ]/g, '');

export class Atlas {
  private spots: Spot[] = []; private pick = ''; private only = false; private el: HTMLElement; private here: string; private seen: (id: string) => number; private keeper: Keeper | null;
  constructor(el: HTMLElement, here: string, seen: (id: string) => number, keeper: Keeper | null = null) { this.keeper = keeper; this.el = el; this.here = here; this.seen = seen; void this.open(); }
  private async open() {
    let d: { spots: Spot[]; out: string[] }; try { d = await loadAtlas(); } catch { this.el.innerHTML = `<p class="lead">${say('loadFail')}. ${say('loadTip')}</p>`; return; } if (!this.el.isConnected) return; this.spots = d.spots; this.pick = this.here;
    this.el.innerHTML = `<svg class="india" viewBox="-6 -14 626 628" role="img" aria-label="${say('india')}">${d.out.map((p: string) => `<polygon points="${p}"/>`).join('')}<g>${d.spots.map(s => `<circle data-id="${s.id}" cx="${X(s).toFixed(1)}" cy="${Y(s).toFixed(1)}" r="7" class="${this.look(s)}"/>`).join('')}</g><circle class="ring" r="14"/></svg>
<div class="side"><div class="go" aria-live="polite"></div><div class="seekrow"><label class="find">${icon.pin}<input type="search" placeholder="${say('search')}" aria-label="${say('search')}" autocomplete="off" spellcheck="false"></label><button class="only" aria-pressed="false" aria-label="${say('realOnly')}" title="${say('realOnly')}">${icon.pin}<span>${say('realTag')}</span></button></div><ul class="list"></ul></div>`;
    const only = this.el.querySelector<HTMLElement>('.only')!; only.addEventListener('click', () => { this.only = !this.only; only.setAttribute('aria-pressed', String(this.only)); this.el.querySelectorAll<SVGElement>('.india circle[data-id]').forEach(c => c.classList.toggle('off', this.only && !this.spots.find(s => s.id === c.dataset.id)?.real)); this.list(this.el.querySelector('input')!.value); });
    const svg = this.el.querySelector('svg')!, input = this.el.querySelector('input')!; input.addEventListener('input', () => this.list(input.value)); for (const k of ['keydown', 'keyup'] as const) input.addEventListener(k, e => e.stopPropagation());
    // dots are close together on a phone, so a tap takes the nearest one
    svg.addEventListener('click', e => { const m = svg.getScreenCTM(); if (!m) return; const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()); let best: Spot | null = null, b = 60; for (const s of this.spots) { if (this.only && !s.real) continue; const q = Math.hypot(X(s) - p.x, Y(s) - p.y); if (q < b) { b = q; best = s; } } if (best) this.choose(best.id, true); });
    this.el.querySelector('.list')!.addEventListener('click', e => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-id]'); if (b) this.choose(b.dataset.id!, false); });
    this.list(''); this.choose(this.here, true);
  }
  /** something was saved, or the internet came or went: refresh the marks and the button, and leave the list where it is */
  kept() { if (!this.el.isConnected || !this.spots.length) return; const u = this.el.querySelector('.list')!, y = u.scrollTop; this.list(this.el.querySelector('input')!.value); u.scrollTop = y; const a = (document.activeElement as HTMLElement | null)?.dataset.do; this.choose(this.pick, false); if (a) this.el.querySelector<HTMLElement>(`.go [data-do=${a}]`)?.focus({ preventScroll: true }); }
  private away(s: Spot) {
    const K = this.keeper, on = navigator.onLine, ok = !K?.able || !K.files ? on : on || K.has(s.id), fly = s.id === this.here ? `<p class="here">${icon.check}${say('hereNow')}</p>` : `<button class="btn main" data-do="travel" data-v="${s.id}" ${ok ? '' : 'disabled'}>${icon.wing}<span>${say(ok ? 'flyHere' : 'of_net')}</span></button>`; if (!K?.able || !K.files) return fly;
    const left = K.left(s.id), j = K.job?.what ? K.job : null, mine = j && (j.what === s.id || j.what === 'all'); return `<div class="do">` + fly + (K.has(s.id) && (!left || !on) ? `<p class="saved">${icon.check}${say('of_ok')}</p>` : !on ? '' : `<button class="btn plain keep" data-do="${mine ? 'unsave' : 'keep'}" data-v="${s.id}" ${j && !mine ? 'disabled' : ''}>${icon.save}<span>${mine ? `${say('of_saving')} ${Math.floor(j.done / Math.max(1, j.total) * 100)}%` : `${say('of_save')} <em>${mb(left)}</em>`}</span></button>`) + (K.trouble ? `<p class="oops" role="alert">${say(K.trouble === 'full' ? 'of_full' : 'of_fail')}</p>` : '') + '</div>';
  }
  private look(s: Spot) { const n = this.seen(s.id); return n >= s.n ? 'all' : n ? 'some' : ''; }
  private list(q: string) {
    const w = plain(q), l = this.spots.filter(s => (!this.only || s.real) && (!w || plain(s.name + ' ' + s.sub).includes(w))).sort((a, b) => a.name.localeCompare(b.name));
    this.el.querySelector('.list')!.innerHTML = l.map(s => `<li><button data-id="${s.id}" aria-pressed="${s.id === this.pick}"><i class="${this.look(s)}"></i><b>${esc(s.name)}${this.keeper?.has(s.id) ? `<u class="kept" title="${say('of_ok')}">${icon.save}</u>` : ''}</b><small>${esc(s.sub)}</small><em>${this.seen(s.id)}/${s.n}</em></button></li>`).join('') || `<li class="none">${say('noMatch')}</li>`;
  }
  private choose(id: string, scroll: boolean) {
    const s = this.spots.find(q => q.id === id) ?? this.spots[0]; this.pick = s.id; const r = this.el.querySelector('.ring')!; r.setAttribute('cx', X(s).toFixed(1)); r.setAttribute('cy', Y(s).toFixed(1));
    this.el.querySelectorAll('.list button').forEach(b => { const on = (b as HTMLElement).dataset.id === s.id; b.setAttribute('aria-pressed', String(on)); if (on && scroll) { const u = b.closest('ul')!; u.scrollTop = (b as HTMLElement).offsetTop - u.offsetTop - 60; } });
    this.el.querySelector('.go')!.innerHTML = `<div class="whereto"><h3>${esc(s.name)}</h3><p>${esc(s.sub)}</p></div><p class="tags"><span>${icon.height}${s.h.toLocaleString('en-IN')} m</span><span>${icon.wing}${say(s.tow ? 'towTag' : 'hillTag')}</span><span>${icon.star}${this.seen(s.id)}/${s.n}</span>${s.real ? `<span class="real">${icon.pin}${say('realTag')}</span>` : ''}</p>${this.away(s)}`;
  }
}
