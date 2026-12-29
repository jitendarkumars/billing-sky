// The long journey south: today's flight, the evening, and the choice for tomorrow.
import type { Landing } from '../game/flight.ts';
import { realKind } from '../game/live.ts';
import { away, begin, choices, END, landed, onward, sleep, slow, STOPS } from '../game/trip.ts';
import type { Kind } from '../game/weather.ts';
import { W } from '../tales/trip.ts';
import { btn, dot, esc, icon, put, row, town, tx, type D, type Hooks, type Part } from './part.ts';
import { say, type Words } from '../ui/text.ts';
export class TripPart implements Part {
  readonly id = 'trip'; readonly icon = 'route' as const; readonly name = W.name; readonly about = W.about; on = false; private d: D; private X: Hooks; private sky: Record<string, Kind> = {}; private asked = ''; private best = false;
  constructor(d: D, X: Hooks) { this.d = d; this.X = X; }
  private get T() { return this.d.save.more.trip; }
  badge() { const T = this.T; return T.on ? `${icon.route}${T.day}` : T.done ? `${icon.check}${T.done}` : ''; }
  private town(id: string) { return esc(town(this.d, id)); }
  act(v: string) {
    const [k, a] = v.split(' '), T = this.T; if (k === 'start') { begin(T); this.d.keep(); this.fly(); } else if (k === 'on') { if (T.range) this.X.page('trip:night'); else this.fly(); }
    else if (k === 'sleep') { const was = T.slept; sleep(T, a === 'camp' ? 'camp' : 'home'); if (!was && T.slept === 'home') this.d.quest.earn(60); this.d.keep(); this.d.sound.bells(392, 523, 659); this.X.page('trip:night'); }
    else if (k === 'to' && T.on && T.slept && a in STOPS) { const c = choices(T.at, T.range, T.log); if (!c.some(q => q.id === a)) return; onward(T, a, this.sky[a] ?? 'clear'); this.asked = ''; this.sky = {}; this.d.keep(); this.fly(); }
  }
  run() { if (this.T.on) this.act('on'); else this.X.page('trip'); }
  private fly() { const T = this.T; if (!T.on || !this.X.go(T.at, 'trip')) return; this.X.only(this); this.on = true; this.d.begin(); }
  update() { const { p, ui } = this.d, T = this.T; if (!this.on || !this.d.live() || p.mode === 'walk' || p.mode === 'crash') return; const all = away('bir', END); ui.drill({ t: put(W.fly, { d: T.day, n: this.town(T.at) }).replace(/&#?\w+;/g, ''), s: tx(W.tip), i: 'route', n: 0, of: 1, part: Math.round((1 - away(T.at, END) / all) * 20) / 20 }); }
  landed(l: Landing) {
    if (!this.on) return false; const T = this.T, p = this.d.p, was = T.best, r = landed(T, { gain: p.gain, time: p.time, flowers: this.d.quest.flowers.filter(f => f.got).length, soft: l.soft, dist: l.dist }); this.best = r === 'end' && (!was || T.day < was); this.d.quest.earn(r === 'end' ? 400 : 30); this.d.keep();
    setTimeout(() => { if (!this.on || p.mode !== 'walk') return; this.d.ui.drill(null); if (r === 'end') this.d.sound.bells(523, 659, 784, 1047, 1319); this.X.page(r === 'end' ? 'trip:end' : 'trip:night'); }, 1100); return true;
  }
  stop() { if (!this.on) return; this.on = false; this.d.ui.drill(null); this.X.stop(); }
  /** tomorrow's sky at the places you could go to; the game does without when there is no internet */
  private async ask(ids: string[]) {
    const key = ids.join(); if (this.asked === key) return; this.asked = key; try { const u = `https://api.open-meteo.com/v1/forecast?latitude=${ids.map(i => STOPS[i][0].toFixed(2)).join()}&longitude=${ids.map(i => STOPS[i][1].toFixed(2)).join()}&daily=weather_code&timezone=Asia%2FKolkata&forecast_days=2`, r = await fetch(u, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(5000) }); if (!r.ok) return; const j = await r.json(), l = Array.isArray(j) ? j : [j]; l.forEach((q: any, i: number) => { const c = q?.daily?.weather_code?.[1]; if (typeof c === 'number' && ids[i]) this.sky[ids[i]] = realKind(c, c === 3 ? 100 : c === 2 ? 50 : 0, 0); }); } catch { return; }
    if (this.asked === key && this.d.ui.panel === 'more' && document.querySelector('.m-trip .tomorrow')) this.X.page('trip:night');
  }
  shown(_: HTMLElement, a: string) { const T = this.T; if (a === 'night' && T.slept) void this.ask(choices(T.at, T.range, T.log).map(c => c.id)); }
  title(a: string) { return a === 'end' ? tx(W.end) : a === 'night' ? put(W.night, { n: this.town(this.T.at) }) : tx(W.name); }
  /** the way so far, drawn from the places' own positions */
  private map() {
    const T = this.T, at = (i: string) => [(STOPS[i][1] - 71.5) * 17, (33 - STOPS[i][0]) * 9.4 + 6], line = T.log.filter(i => i in STOPS).map(at), last = line.at(-1); return `<svg class="route" viewBox="0 0 300 250" role="img" aria-label="${tx(W.name)}"><rect width="300" height="250" rx="14" fill="#0b1f27"/>${Object.keys(STOPS).map(i => { const [x, y] = at(i); return `<circle cx="${x + 52}" cy="${y}" r="${i === 'bir' || i === END ? 5 : 2.6}" fill="${T.log.includes(i) ? '#ffb52e' : i === END ? '#7be0a0' : '#5d8290'}"/>`; }).join('')}<polyline points="${line.map(([x, y]) => `${x + 52},${y}`).join(' ')}" fill="none" stroke="#ffb52e" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>${last ? `<circle cx="${last[0] + 52}" cy="${last[1]}" r="8" fill="none" stroke="#fff" stroke-width="2"/>` : ''}<text x="152" y="${at('bir')[1] + 4}">${this.town('bir')}</text><text x="166" y="${at(END)[1] + 4}">${this.town(END)}</text></svg>`;
  }
  private facts() { const T = this.T; return `<div class="facts"><div><b>${T.day}</b>${tx(W.day)}</div><div><b>${T.km}</b>${tx(W.done)}</div><div><b>${away(T.at || 'bir', END)}</b>${tx(W.left)}</div></div>`; }
  html(a: string): string {
    const T = this.T; if (a === 'end') return `<section class="won">${this.map()}<p class="lead">${put(W.endS, { k: T.km, d: T.day, s: T.log.length })}</p>${this.best ? `<p class="total">${icon.star}<b class="w">${tx(W.rec)}</b></p>` : ''}<p class="total">${icon.star}<b>+400</b> ${say('points')}</p>${btn('trip start', tx(W.anew), '', icon.route)}</section>`;
    if (a === 'night' && T.on && T.range) {
      const n = T.log.length % 3; if (!T.slept) return `<section>${this.facts()}<p class="lead">${put(W.reach, { n: T.range })}</p><ol>${row({ ic: icon.tent, t: tx(W.camp), s: tx(W.campS), end: `<button class="btn go" data-do="more" data-v="trip sleep camp">${tx(W.go)}</button>` })}${row({ ic: icon.home, t: tx(W.home), s: tx(W.homeS), end: `<button class="btn go" data-do="more" data-v="trip sleep home">${tx(W.go)}</button>` })}</ol></section>`;
      return `<section><p class="lead">${tx((T.slept === 'camp' ? [W.c1, W.c2, W.c3] : [W.h1, W.h2, W.h3])[n])}</p>${this.facts()}</section><section class="tomorrow"><h3>${tx(W.next)}</h3><p class="note">${put(W.reach, { n: T.range })}</p><ol>${choices(T.at, T.range, T.log).map(c => { const k = this.sky[c.id]; return row({ ic: k ? icon[k === 'snow' ? 'flakes' : k] : icon.pin, t: this.town(c.id), s: `${put(W.km, { n: c.km })}, ${c.jeep ? tx(W.jeep) + ', ' : ''}${tx(slow(c.km, T.range, k ?? 'clear', c.jeep) ? W.two : W.one)}${k ? dot() + ' ' + put(W.sky, { k: say(('wk_' + k) as Words) }) : ''}`, end: `<button class="btn go" data-do="more" data-v="trip to ${c.id}">${tx(W.go)}</button>` }); }).join('')}</ol><p class="note">${tx(W.from)}</p></section>`;
    }
    return `<section>${this.map()}${T.on ? this.facts() : ''}<p class="note">${tx(W.how)}${T.best ? ' ' + put(W.best, { n: T.best }) + '.' : ''}</p>${T.on ? btn('trip on', put(W.on, { n: this.town(T.at) }), 'main', icon.route) + btn('trip start', tx(W.anew)) : btn('trip start', tx(W.start), 'main', icon.route)}</section>`;
  }
}
