// Carries the photo challenges to the screen: the theme of the week, the album, and photos friends dare you to match.
// A friend's photo is drawn again here from the numbers in the link. Loaded only when needed.
import { ALBUM, checks, daysLeft, fits, match, PAY, slack, starsOf, themeOf, weekOf, type Need, type Page } from './game/album.ts';
import { pack, tagOf, unpack, type Facts, type Shot } from './game/shot.ts';
import { mark, stand } from './game/view.ts';
import type { Hour, Kind, Season } from './game/weather.ts';
import { css, LOOKS } from './photo.ts';
import type { Stage } from './tell.ts';
import { icon } from './ui/icons.ts';
import { getLang, say } from './ui/text.ts';

export type Sky3 = { season?: Season; kind?: Kind; hour?: Hour };
export type Goal = { title: string; list: [string, boolean][]; pct: number; pic: string; tint: string };
/** what the game does for a photo that is drawn again: lend(sky) sets the weather, paint(w, h) draws the camera's view at that size */
export type Room = { lend(s: Sky3 | null): void; halt(): void; paint(w: number, h: number): HTMLCanvasElement; restore(): void; hide(on: boolean): void };
const LATER = 'billing-sky.v2.shot';
const esc = (t: string) => t.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), stars = (n: number) => `<span class="stars" role="img" aria-label="${n}/3">${[0, 1, 2].map(i => `<i class="${i < n ? 'y' : ''}">${icon.star}</i>`).join('')}</span>`;
export class Album {
  page: Page | null = null; dare: Shot | null = null; code = ''; pic = ''; private view = 60; private best = 0; private d: Stage; private W: Room; private at = ''; private wait = 0;
  constructor(d: Stage, W: Room) { this.d = d; this.W = W; }
  get on() { return !!(this.page || this.dare); }
  private get theme() { return themeOf(weekOf(Date.now())); }
  private get need(): Need { return this.page?.need ?? this.theme.need; }

  /** a link from a friend: checked, drawn, and shown before anything else happens */
  open(code: string): boolean {
    const s = unpack(code), { ui, L } = this.d; if (!s || s.place !== this.d.here || s.y < L.height(s.x, s.z) - 1) { ui.toast(say('ph_bad'), icon.camera); return false; }
    this.stop(); this.dare = s; this.code = code; this.best = this.d.save.pics.paid[tagOf(code)] ?? 0; this.view = this.reach(s); this.W.lend({ season: s.season, kind: s.kind, hour: s.hour }); this.pic = this.redraw(s); ui.show('dared'); return true;
  }
  /** how far away the thing in the middle of the photo is: along the view until it meets the ground or a wall */
  private reach(s: Shot) { const { L, G } = this.d, c = Math.cos(s.pitch), dx = Math.sin(s.yaw) * c, dy = Math.sin(s.pitch), dz = Math.cos(s.yaw) * c; for (let r = 3; r < 1500; r *= 1.06) { const x = s.x + dx * r, y = s.y + dy * r, z = s.z + dz * r; if (y < L.height(x, z) || G.blocks?.hit(x, y, z)) return r; } return 1000; }
  private redraw(s: Shot): string {
    const { cam } = this.d, was = { p: cam.position.clone(), q: cam.quaternion.clone(), f: cam.fov, a: cam.aspect }, wide = s.frame === 'square' ? 1 : s.frame === 'card' ? s.wide >= 1 ? 1.5 : 1 / 1.5 : s.wide, W = Math.round(s.wide >= 1 ? 640 : 640 * s.wide), H = Math.round(W / s.wide);
    this.W.hide(true); cam.position.set(s.x, s.y, s.z); cam.up.set(0, 1, 0); cam.lookAt(s.x + Math.sin(s.yaw) * Math.cos(s.pitch), s.y + Math.sin(s.pitch), s.z + Math.cos(s.yaw) * Math.cos(s.pitch)); cam.fov = s.fov; cam.aspect = s.wide; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    try { const from = this.W.paint(W, H), k = from.width / W, w = Math.min(W, H * wide), h = w / wide, o = document.createElement('canvas'); o.width = Math.round(w); o.height = Math.round(h); o.getContext('2d')!.drawImage(from, (W - w) / 2 * k, (H - h) / 2 * k, w * k, h * k, 0, 0, o.width, o.height); return o.toDataURL('image/jpeg', 0.86); }
    catch (e) { console.info(e); return ''; } finally { cam.position.copy(was.p); cam.quaternion.copy(was.q); cam.fov = was.f; cam.aspect = was.a; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); this.W.hide(false); this.W.restore(); }
  }
  /** 'dare' goes to the friend's photo; any other word is a page of the album */
  start(v: string) {
    const { ui, G, L } = this.d; if (v === 'stop') { this.stop(); return ui.show('photos'); } if (v === 'later') { this.stop(); return ui.show('title'); }
    if (v === 'dare') {
      const s = this.dare; if (!s) return; this.W.halt(); if (s.air) this.d.begin(); else { const q = G.open(s.mx, s.mz, 22, 160, 6, 3) ?? G.open(s.mx, s.mz, 2, 300, 6, 9); if (q) { this.d.onFoot(); this.d.put(q[0], q[1], Math.atan2(s.mx - q[0], s.mz - q[1])); } else this.d.begin(); }
      this.at = ''; return this.tell(true);
    }
    const P = ALBUM.find(q => q.id === v); if (!P) return; if (P.place !== this.d.here) { try { sessionStorage.setItem(LATER, v); } catch { /* it can be opened again from the list */ } return this.d.travel(P.place, ui.tx(P.where)); }
    this.stop(); this.W.halt(); this.page = P; this.W.lend({ season: P.need.season?.[0], kind: P.need.kind?.[0] ?? 'clear' }); const s = L.site ? mark(L, G.blocks, P.need.sight ?? 0) : null, tall = s?.tall ?? 0, q = s && !P.need.air && !P.need.up ? stand(G, s, P.need.near ? 50 : tall < 20 ? 30 : 110, P.need.near ? P.need.near - 15 : 420) ?? G.open(s.x, s.z, 60, 420, 10, 3) : null;
    if (q && s) { this.d.onFoot(); this.d.put(q[0], q[1], Math.atan2(s.x - q[0], s.z - q[1])); } else this.d.begin(); this.tell(true);
  }
  stop() { if (!this.on) return; this.page = this.dare = null; this.code = this.pic = this.at = ''; this.best = 0; this.W.lend(null); }
  /** where to go for a friend's photo */
  get target() { const s = this.dare; return s ? { x: s.mx, y: s.my + (s.air ? 0 : 1.7), z: s.mz } : null; }
  private tell(first = false) {
    const { ui, p } = this.d, P = this.page, s = this.dare; if (p.mode === 'ready') { this.at = ''; return; } if (P) { if (first || this.at !== 'page') { this.at = 'page'; ui.task(ui.tx(P.title), ui.tx(P.tip) + ' ' + say('ph_press'), 'camera'); } return; } if (!s) return;
    const d = Math.hypot(p.x - s.mx, p.z - s.mz, s.air ? p.y - s.my : 0), now = d < (s.air ? 90 : 9) ? 'here' : 'go'; if (now === this.at && !first) return; if (now === 'here' && this.at === 'go') this.d.sound.bells(784, 1047); this.at = now; ui.task(say('ph_match'), say(now === 'here' ? 'ph_here' : s.air ? 'ph_fly' : 'ph_walk'), 'camera');
  }
  update(dt: number) { if (!this.on || !this.d.live() || this.d.busy() || (this.wait += dt) < 0.3 || this.d.p.mode === 'ready') return; this.wait = 0; this.tell(); }
  /** the box says something else once the flight begins; this puts it back */
  recall() { if (this.on) { this.at = ''; this.tell(true); } }

  /** shown while you aim */
  goal(f: Facts): Goal {
    const { ui } = this.d; if (this.dare) return { title: say('ph_match'), list: [], pct: match(this.dare, f, this.view), pic: this.pic, tint: css(LOOKS[this.dare.look]) };
    return { title: ui.tx((this.page ?? this.theme).title), list: checks(this.need, f, this.d.here).map(([t, ok]) => [ui.tx(t), ok]), pct: -1, pic: '', tint: '' };
  }
  /** a photo was taken: what it earned, in one line, or nothing */
  took(f: Facts): { line: string; n: number; stars: number } | null {
    const { save, quest, ui } = this.d, S = save.pics, w = weekOf(Date.now()), out: string[] = []; let n = 0, st = -1;
    if (this.dare) {
      const m = match(this.dare, f, this.view), t = tagOf(this.code), more = S.mine.includes(t) ? 0 : Math.max(0, starsOf(m) - (S.paid[t] ?? 0)); st = starsOf(m); this.best = Math.max(this.best, st); if (more) { S.paid[t] = st; n += quest.pictured(more * PAY.star); }
      out.push(say('ph_got', m) + (st === 3 ? ' ' + say('ph_same') : st ? '' : ' ' + say(this.hint(this.dare, f))));
    }
    if (this.page && fits(this.page.need, f, this.d.here)) { const P = this.page, first = !S.done.includes(P.id); if (first) { S.done.push(P.id); n += quest.pictured(PAY.page); } out.push(say('ph_page', ui.tx(P.title))); this.stop(); this.d.sound.start(); }
    if (S.week !== w && fits(this.theme.need, f, this.d.here)) { S.week = w; S.weeks++; n += quest.pictured(PAY.week); out.push(say('ph_week', ui.tx(this.theme.title))); }
    if (!out.length) return null; this.d.keep(); return { line: out.join('. ').replace(/([.!।])\. /g, '$1 ') + (n ? ` +${n}` : ''), n, stars: st };
  }
  /** the one thing most worth changing */
  private hint(s: Shot, f: Facts): 'ph_far' | 'ph_turn' | 'ph_zoom' { const d = Math.hypot(s.x - f.x, s.y - f.y, s.z - f.z) / slack(s, this.view), a = Math.abs(Math.atan2(Math.sin(s.yaw - f.yaw), Math.cos(s.yaw - f.yaw))) + Math.abs(s.pitch - f.pitch), t = a * 57.3 / (s.fov * 0.32), z = Math.abs(Math.log(s.fov / f.fov)) / 0.6; return d >= t && d >= z ? 'ph_far' : t >= z ? 'ph_turn' : 'ph_zoom'; }
  /** the link that carries this photo's numbers, and nothing else */
  link(f: Facts): string {
    const { seen: _s, pilot: _p, up: _u, ...r } = f, code = pack({ ...r, kind: f.kind === 'storm' ? 'rain' : f.kind }), m = this.d.save.pics.mine, t = tagOf(code); if (!m.includes(t)) { m.push(t); if (m.length > 60) m.shift(); this.d.keep(); }
    const u = new URL(location.pathname, location.origin); u.searchParams.set('shot', code); return u.href;
  }

  /** the two screens, as page text */
  html(p: 'photos' | 'dared', back: string, flags: string): string {
    const { ui, save, here } = this.d, S = save.pics, btn = (v: string, t: string, cls = '', ic = '') => `<button class="btn ${cls}" data-do="shoot" data-v="${v}">${ic}<span>${t}</span></button>`;
    if (p === 'dared' && this.dare) { const s = this.dare; return `<div class="sheet small dared">${flags}<h2>${say('ph_dareT')}</h2><div class="ph">${this.pic ? `<img alt="${say('ph_dareT')}" src="${this.pic}" style="filter:${css(LOOKS[s.look])}">` : ''}</div><p class="lead">${say(s.air ? 'ph_dareAir' : 'ph_dareFoot')}</p>${btn('dare', say(s.air ? 'fly' : 'ph_go'), 'main', s.air ? icon.wing : icon.person)}${btn('later', say('ph_later'), 'plain')}</div>`; }
    const T = this.theme, now = Date.now(), done = S.week === weekOf(now), left = daysLeft(now), n = S.done.length;
    const row = (id: string, cls: string, ic: string, t: string, s: string, b: string, go: boolean) => `<li class="${cls}"><i>${ic}</i><div><b>${t}</b><small>${s}</small></div>${b ? `<button class="btn${go ? ' go' : ''}" data-do="shoot" data-v="${id}">${b}</button>` : ''}</li>`;
    return `<div class="sheet tales">${flags}<h2>${say('ph_title')}<em>${icon.camera}${n}/${ALBUM.length}</em></h2><div class="list">${this.dare ? `<section><h3>${say('ph_dareT')}</h3><ol>${row('dare', 'on', icon.friends, say('ph_match'), this.best ? stars(this.best) : say(this.dare.air ? 'ph_dareAir' : 'ph_dareFoot'), say('st_on'), true)}</ol>${btn('stop', say('ph_stop'))}</section>` : ''}<section><h3>${say('ph_weekT')}</h3><p class="note">${say(left > 1 ? 'ph_left' : 'ph_last', left)}</p><ol>${row('', done ? 'done' : '', done ? icon.check : icon.camera, ui.tx(T.title), done ? say('ph_next') : ui.tx(T.tip) + ` +${PAY.week}`, '', false)}</ol></section><section><h3>${say('ph_album')}</h3><p class="note">${say('ph_albumNote', PAY.page)}</p><ol>${ALBUM.map((P, i) => { const d = S.done.includes(P.id), on = this.page === P; return row(P.id, (d ? 'done' : '') + (on ? ' on' : ''), d ? icon.check : String(i + 1), ui.tx(P.title), ui.tx(P.where) + (getLang() === 'hi' ? '। ' : '. ') + ui.tx(P.tip), on ? say('st_on') : d ? say('st_again') : P.place === here ? say('st_start') : say('st_go', esc(ui.tx(P.where))), !d); }).join('')}</ol></section><p class="note">${say('ph_how')}</p></div>${back}</div>`;
  }
}
