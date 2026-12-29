// The band, the world's own sounds and the radio, mixed into the game's sound. Loaded after you start to play. Music has
// long rests, steps back when people talk or a storm comes, and is silent at holy places and memorials.
import type { Climate, Hour, Kind, Season } from '../game/weather.ts';
import { ALL, make } from './make.ts';
import { raagTune, RAAG, type Tune } from './raag.ts';
import { SA, SYN_SR, synHz, synRng } from './synth.ts';
import { beasts, birds, choir, water, type Beast, type Bird, type Water } from './nature.ts';
import { line, planOf, type Plan } from './radio.ts';
import { STATIONS, type Station } from './stations.ts';
export type Around = { x: number; z: number; alt: number; agl: number; yaw: number; fly: boolean; live: boolean; climate: Climate; season: Season; kind: Kind; hour: Hour; place: string; lat: number; seed: number; desert: boolean; people: number;
  /** quiet: a holy place, a memorial or a visit. listening: a story asks you to use your ears. talk: someone speaks. gale: 0 to 1 */
  quiet: boolean; inside: boolean; listening: boolean; talk: boolean; gale: number; sport: boolean; bell: [number, number] | null; near: string };
export type Want = { music: string; nature: string; radio: Station; voice: string; hindi: boolean };
type Out = { in: AudioNode }; type Bend = [number, number][];
const BOLS: Record<string, string[]> = { dha: ['na', 'ge'], dhin: ['tin', 'ge'], na: ['na'], tin: ['tin'], ta: ['na'], ti: ['te'], ge: ['ge'], ke: ['ke'] };
const THEKA = { keherwa: ['dha', 'ge', 'na', 'ti', 'na', 'ke', 'dhin', 'na'], teental: ['dha', 'dhin', 'dhin', 'dha', 'dha', 'dhin', 'dhin', 'dha', 'dha', 'tin', 'tin', 'ta', 'ta', 'dhin', 'dhin', 'dha'] };
/** rounds of 32 beats: the lead alone, three with the drum, thinning out, then two of rest */
export const ROUNDS = 7;
export class Band {
  private buf: Record<string, AudioBuffer> = {}; private rng = synRng((Date.now() & 0xffffff) | 1); private music: GainNode; private world: GainNode; private echo: GainNode; private piece: GainNode; private lvl = { m: 0, w: 0 };
  private t = 0; private beat = 0; private tune: Tune | null = null; private plan: Plan | null = null; private planKey = ''; private tan = 0; private tanT = 0; private resting = false; private idle = 0; private reed: PeriodicWave;
  private tick = 0; private birdT = 3; private beastT = 6; private kiteT = 12; private bellT = 15; private seekT = 0; private wet: Water = null; private loops = new Map<string, { g: GainNode; pan: StereoPannerNode; src: AudioBufferSourceNode; v: number }>();
  private songT = 0; private saidN = 0; private lineT = 0; private station: Station = 'off'; onLine: (who: string, station: string, text: string) => void = () => { }; onQuiet: () => void = () => { }; ready = false; private c: AudioContext; private W: Around | null = null; private told = false; private worker: Worker | null = null;
  constructor(c: AudioContext, out: AudioNode, light: boolean) {
    this.c = c; const G = (v: number, to: AudioNode) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; }, air = c.createBiquadFilter(); air.type = 'highshelf'; air.frequency.value = 5000; air.gain.value = -5; air.connect(out); this.music = G(0, air); this.world = G(0, air); this.echo = G(1, air);
    // the valley's echo; the smooth setting uses two plain repeats, which cost a phone far less
    if (light) { const d = c.createDelay(1), f = c.createBiquadFilter(), b = c.createGain(); d.delayTime.value = 0.29; f.type = 'lowpass'; f.frequency.value = 1500; b.gain.value = 0.36; this.echo.disconnect(); this.echo.connect(d); d.connect(f).connect(b).connect(d); f.connect(G(0.45, air)); } else this.hall = () => { const h = c.createConvolver(); const s = this.buf.hall, k = SYN_SR / c.sampleRate, n = Math.floor(s.length / k) - 1, o = c.createBuffer(2, n, c.sampleRate); for (let q = 0; q < 2; q++) { const d = s.getChannelData(q), e = o.getChannelData(q); for (let i = 0; i < n; i++) { const p = i * k, j = p | 0; e[i] = d[j] + (d[j + 1] - d[j]) * (p - j); } } h.buffer = o;   // an echo must be at the device's own rate
      this.echo.disconnect(); this.echo.connect(h); h.connect(air); };
    this.reed = c.createPeriodicWave(new Float32Array(7), new Float32Array([0, 1, 0.3, 0.14, 0.05, 0.02, 0.01])); this.piece = G(1, this.music);
    const got = (n: string, ch: Float32Array[]) => { const b = c.createBuffer(ch.length, ch[0].length, SYN_SR); ch.forEach((d, i) => b.copyToChannel(d as Float32Array<ArrayBuffer>, i)); this.buf[n] = b; if (n === 'hall') this.hall?.(); if (Object.keys(this.buf).length === ALL.length) { this.ready = true; this.worker?.terminate(); this.worker = null; } };
    // a browser that cannot run the helper makes them here instead, one at a time
    let slow = false; const here = () => { if (slow) return; slow = true; const l = ALL.filter(n => !this.buf[n]), next = () => { const n = l.shift(); if (n) { got(n, make(n)); setTimeout(next, 120); } }; next(); };
    try { const w = this.worker = new Worker(new URL('./make.ts', import.meta.url), { type: 'module' }); w.onmessage = e => got(e.data.n, e.data.ch); w.onerror = () => { w.terminate(); this.worker = null; here(); }; } catch { here(); }
  }
  private hall: (() => void) | null = null;
  // ----- playing one sound -----
  private to(pan: number, rev: number, bus: AudioNode, vol = 1): Out { const c = this.c, g = c.createGain(); g.gain.value = vol; let o: AudioNode = g; if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = Math.max(-0.95, Math.min(0.95, pan)); g.connect(p); o = p; } o.connect(bus); if (rev) { const e = c.createGain(); e.gain.value = rev * this.lvl[bus === this.world ? 'w' : 'm']; o.connect(e).connect(this.echo); } return { in: g }; }
  private play(n: string, t: number, o: { v: number; rate?: number; rev?: number; pan?: number; cut?: number; dur?: number; from?: number; at?: Out }) {
    const b = this.buf[n]; if (!b) return; const c = this.c, s = c.createBufferSource(), g = c.createGain(), r = o.rate ?? 1; s.buffer = b; s.playbackRate.value = r; if (o.from) { s.playbackRate.setValueAtTime(r * o.from, t); s.playbackRate.setValueAtTime(r * o.from, t + 0.05); s.playbackRate.linearRampToValueAtTime(r, t + 0.14); }
    g.gain.value = o.v; if (o.cut) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.cut; s.connect(f).connect(g); } else s.connect(g); g.connect((o.at ?? this.to(o.pan ?? 0, o.rev ?? 0, this.piece)).in); s.start(t); if (o.dur) { g.gain.setValueAtTime(o.v, t + o.dur); g.gain.linearRampToValueAtTime(0, t + o.dur + 0.25); s.stop(t + o.dur + 0.3); }
  }
  /** a soft tone that may slide: [[seconds, Hz], ...] */
  private tone(l: Bend, t: number, len: number, v: number, at: Out, type: OscillatorType = 'sine', cut = 3500) { const c = this.c, s = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(); s.type = type; s.frequency.setValueAtTime(l[0][1], t); for (const [d, hz] of l.slice(1)) s.frequency.exponentialRampToValueAtTime(hz, t + d); f.type = 'lowpass'; f.frequency.value = cut; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(0.02, len * 0.3)); g.gain.setValueAtTime(v, t + len * 0.7); g.gain.linearRampToValueAtTime(0, t + len); s.connect(f).connect(g).connect(at.in); s.start(t); s.stop(t + len + 0.05); }
  // ----- the band -----
  /** the flute plays a whole line in one breath, sliding from note to note */
  private flute(L: Tune['lines'][0], t0: number, spb: number, vol: number) {
    const c = this.c, o = c.createOscillator(), g = c.createGain(), vib = c.createOscillator(), vg = c.createGain(), br = c.createBufferSource(), bf = c.createBiquadFilter(), bg = c.createGain(), at = this.to(0, 0.75, this.piece), hz = (s: number) => synHz(SA + 12 + s); if (!L.length || !this.buf.pink) return;
    o.setPeriodicWave(this.reed); vib.frequency.value = 4.8; vg.gain.value = 0; vib.connect(vg).connect(o.detune); br.buffer = this.buf.pink; br.loop = true; bf.type = 'bandpass'; bf.Q.value = 5; bg.gain.value = 0; br.connect(bf).connect(bg); o.connect(g); g.connect(at.in); bg.connect(at.in); g.gain.setValueAtTime(0, t0); o.frequency.setValueAtTime(hz(L[0][1]) * 0.97, t0); let end = t0;
    L.forEach(([b, s, d], i) => { const t = t0 + b * spb, T = d * spb, nx = L[i + 1], join = nx && nx[0] - b - d < 0.1, v = vol * (0.85 + 0.15 * Math.min(1, d / 2)); o.frequency.setTargetAtTime(hz(s), t, i && Math.abs(s - L[i - 1][1]) > 2 ? 0.05 : 0.028); bf.frequency.setValueAtTime(hz(s) * 2, t); g.gain.setTargetAtTime(v, t, 0.05); bg.gain.setTargetAtTime(v * 0.5, t, 0.03); vg.gain.setTargetAtTime(0, t, 0.03); if (T > 0.7) vg.gain.setTargetAtTime(11, t + 0.4, 0.3); g.gain.setTargetAtTime(join ? v * 0.72 : 0, t + T * (join ? 0.88 : 0.75), join ? 0.03 : 0.12); bg.gain.setTargetAtTime(join ? v * 0.4 : 0, t + T * 0.8, 0.08); end = t + T; });
    for (const q of [o, vib, br]) { q.start(t0); q.stop(end + 0.8); }
  }
  private sitar(s: number, t: number, v: number, T: number, slide = 0) { const m = SA + s, hi = m > SA + 2; this.play(hi ? 'sitar2' : 'sitar1', t, { v, rate: 2 ** ((m - (hi ? SA + 7 : SA - 5)) / 12), rev: 0.35, pan: -0.15, cut: 3200, dur: Math.max(0.5, T * 1.5), from: slide }); }
  private santoor(m: number, t: number, v: number, pan = 0.12, rev = 0.6) { this.play('santoor', t, { v, rate: 2 ** ((m - SA - 5) / 12), pan, rev }); }
  private bol(w: string, t: number, v: number) { for (const n of BOLS[w]) this.play(n, t + this.rng() * 0.006, { v: v * (n === 'ge' ? 0.9 : n === 'te' || n === 'ke' ? 0.45 : 0.6) * (0.85 + this.rng() * 0.3), rev: 0.22, pan: n === 'ge' || n === 'ke' ? -0.2 : 0.22, cut: 4000 }); }
  private bar(t: number, P: Plan) {
    const spb = 60 / P.bpm, b = this.beat % 8, ln = Math.floor(this.beat / 8) % 4, cyc = Math.floor(this.beat / 32) % ROUNDS; if (this.beat % 32 === 0 && (!this.tune || cyc === 0 || this.tune.name !== P.raag)) this.tune = raagTune(P.raag, this.rng, P.lead !== 'flute'); const T = this.tune!;
    if (P.lead === 'beats') { this.resting = false; this.bhangra(t, spb, b, ln, cyc, T); this.beat++; return spb; } const rest = cyc >= ROUNDS - 2 && !P.go, alone = cyc === 0 || cyc === ROUNDS - 3; this.resting = rest;
    if (b === 0 && !rest && !(alone && ln === 2 && cyc)) {
      let L = T.lines[ln]; if (alone) L = L.filter((n, i) => i === L.length - 1 || n[2] >= 1 || i % 2 === 0);
      if (P.lead === 'flute') this.flute(L, t + 0.02, spb, 0.07 * (alone ? 0.85 : 1)); else for (const [at, s, d] of L) { const q = t + at * spb + this.rng() * 0.012, v = at % 4 === 0 ? 0.2 : 0.16; if (P.lead === 'sitar') { this.sitar(s, q, v * 0.8, d * spb, d >= 1 && this.rng() < 0.35 ? 0.891 : 0); if (d >= 2) this.sitar(s - 12, q + spb * 1.5, v * 0.25, spb); } else { this.santoor(SA + s, q, v * 0.8); if (d >= 1.5) for (let r = 0; r < Math.min(6, d * spb / 0.17 - 2); r++) this.santoor(SA + s, q + spb * 0.5 + r * 0.17, Math.max(0.01, v * (0.26 - r * 0.035))); } }
      if (cyc === 3 && P.lead !== 'santoor' && ln % 2) this.santoor(SA + T.lines[ln][0][1] + 12, t + 6 * spb, 0.06, 0.45, 1);   // an answer from across the valley
    }
    if (!rest && !alone && P.tala) { const K = THEKA[P.tala]; this.bol(K[this.beat % K.length], t, 0.2 * (this.beat % K.length === 0 ? 1.15 : 0.9)); if (P.tala === 'keherwa' && b === 6 && this.rng() < 0.4) this.bol('ti', t + spb / 2, 0.14); } this.beat++; return spb;
  }
  private bhangra(t: number, spb: number, b: number, ln: number, cyc: number, T: Tune) {
    const R = RAAG[T.name], root = [0, 0, R.sc[3], R.sc[2]][ln] - 24, half = spb / 2, D = (n: string, at: number, v: number, pan = 0) => this.play(n, t + at, { v, rev: 0.12, pan }); D('dhol', 0, b % 2 ? 0.2 : 0.3); if (b % 4 === 1) D('dhol', half, 0.2); if (b % 2) D('tilli', 0, 0.16, 0.25); D('tilli', half, 0.09, 0.25); if (b % 4 === 3) { D('tilli', half * 0.67, 0.07, 0.25); D('tilli', half * 1.34, 0.08, 0.25); }
    if (cyc !== 0 || ln > 1) this.tone([[0, synHz(SA + root + (b === 3 || b === 7 ? 7 : 0))]], t, spb * 0.8, 0.12, this.to(0, 0.05, this.piece), 'triangle', 420); if (ln !== 3 || cyc % 2) for (const [at, s, d] of T.lines[ln === 2 ? 2 : 0]) if (Math.floor(at) === b) this.sitar(s + 12 > 19 ? s : s + 12, t + (at - b) * spb, 0.1, Math.min(0.4, d * spb));
  }
  /** a new piece: the old one fades out under it */
  private fresh(now: number) { const old = this.piece; old.gain.setTargetAtTime(0, now, 0.15); setTimeout(() => old.disconnect(), 1500); this.piece = this.c.createGain(); this.piece.connect(this.music); this.beat = 0; this.tune = null; this.t = this.tanT = now + 0.35; this.resting = false; }
  private run(now: number, W: Around, station: Station) {
    const key = station + W.sport; if (key !== this.planKey) { if (this.planKey) this.fresh(now); this.planKey = key; this.plan = null; } if (!this.plan || this.beat % 32 === 0) this.plan = planOf({ station, hour: W.hour, kind: W.kind, lat: W.lat, desert: W.desert, high: W.climate === 'hills' || W.climate === 'cold', seed: W.seed, sport: W.sport });
    if (this.t < now - 0.3) { this.t = now + 0.1; this.tanT = Math.max(this.tanT, now + 0.1); } while (this.t < now + 0.6) this.t += this.bar(this.t, this.plan); if (this.plan.lead === 'beats') return; if (this.tanT < now - 0.3) this.tanT = now + 0.1;
    while (this.tanT < now + 0.6) { const s = [-5, 0, 0, -12][this.tan % 4]; if (!this.resting) this.play('tanpura', this.tanT, { v: s === -12 ? 0.085 : 0.06, rate: 2 ** ((s + 12) / 12), rev: 0.5, pan: [-0.35, 0.1, 0.3, 0][this.tan % 4], cut: 2600 }); this.tanT += this.tan % 4 === 3 ? 1.75 : 1.2; this.tan++; }
  }
  // ----- the world -----
  private side(W: Around, x: number, z: number) { return Math.sin(Math.atan2(x - W.x, z - W.z) - W.yaw) * -0.8; }
  private some(pan: number, vol: number, rev = 0.6) { return this.to(pan, rev, this.world, vol * 1.5); }
  private sing(k: Bird, t: number, at: Out) {
    const v = 0.05, S = (d: number, l: Bend, len: number, vol = v, type: OscillatorType = 'sine', cut = 6000) => this.tone(l, t + d, len, vol, at, type, cut), r = Math.random;
    if (k === 'cuckoo') for (let i = 0; i < 3; i++) { S(i * 1.2, [[0, 690], [0.16, 660]], 0.2); S(i * 1.2 + 0.34, [[0, 560], [0.22, 540]], 0.28); } else if (k === 'barbet') for (let i = 0; i < 5; i++) S(i * 0.42, [[0, 880], [0.05, 1010], [0.16, 960]], 0.18); else if (k === 'copper') for (let i = 0; i < 9; i++) S(i * 0.55, [[0, 700], [0.07, 680]], 0.09, 0.04);
    else if (k === 'thrush') { let q = 0; for (let i = 0; i < 6; i++) { const f = synHz(SA + 24 + [0, 2, 4, 7, 9, 12, 14][r() * 7 | 0]), d = 0.12 + r() * 0.22; S(q, [[0, f * 0.96], [d * 0.5, f], [d, f * (r() < 0.3 ? 1.12 : 1)]], d, 0.035); q += d + 0.05 + r() * 0.12; } } else if (k === 'koel') for (let i = 0; i < 4; i++) S(i * 0.95, [[0, 640 + i * 50], [0.2, 760 + i * 70], [0.5, 1080 + i * 80]], 0.55);
    else if (k === 'bulbul') { S(0, [[0, 1700], [0.08, 2100]], 0.1, 0.04); S(0.14, [[0, 2200], [0.1, 1750]], 0.12, 0.04); S(0.32, [[0, 1800], [0.07, 2000], [0.16, 1500]], 0.18, 0.04); } else if (k === 'crow') for (let i = 0; i < 3; i++) S(i * 0.42, [[0, 520], [0.06, 610], [0.24, 470]], 0.26, 0.05, 'sawtooth', 1900); else if (k === 'peacock') for (const d of [0, 0.75]) S(d, [[0, 620], [0.18, 1050], [0.5, 700]], 0.55, 0.055, 'triangle');
    else if (k === 'chough') for (let i = 0; i < 2; i++) S(i * 0.5, [[0, 2300], [0.05, 2700], [0.22, 1500]], 0.24, 0.03, 'triangle'); else for (const [d, l] of [[0, 0.22], [0.42, 0.5]]) S(d, [[0, 330], [l, 315]], l, 0.07);
  }
  private speak(k: Beast, t: number, at: Out) {
    const p = 0.92 + Math.random() * 0.16, S = (l: Bend, d: number, len: number, v: number, type: OscillatorType, cut: number) => this.tone(l.map(q => [q[0], q[1] * p]), t + d, len, v, at, type, cut);
    if (k === 'cow') { S([[0, 130], [0.35, 175], [1.3, 150]], 0, 1.4, 0.09, 'sawtooth', 620); for (const d of [1.7, 2.3, 2.6]) this.play('cowbell', t + d, { v: 0.12, at }); } else if (k === 'goat') { for (let i = 0; i < 6; i++) S([[0, 470], [0.08, 430 - i * 6]], i * 0.095, 0.1, 0.07 - i * 0.006, 'sawtooth', 1500); } else if (k === 'dog') for (let i = 0; i < 3; i++) S([[0, 420], [0.04, 620], [0.13, 300]], i * 0.36, 0.15, 0.1, 'sawtooth', 1500);
    else if (k === 'rooster') for (const [d, f, l] of [[0, 620, 0.16], [0.2, 760, 0.16], [0.4, 900, 0.3], [0.74, 820, 0.7]]) S([[0, f * 0.9], [l * 0.3, f], [l, f * 0.82]], d, l, 0.05, 'sawtooth', 2200); else if (k === 'camel') S([[0, 130], [0.5, 170], [1.1, 95]], 0, 1.2, 0.12, 'sawtooth', 480); else for (const d of [0, 0.09, 0.3, 0.39]) S([[0, 2350], [0.3, 2340]], d, 0.32, 0.018, 'sine', 6000);
  }
  /** a sound that goes on: water, crickets, frogs. It stops costing anything once it is out of earshot */
  private loop(key: string, buf: string, v: number, pan: number, rate: number, shape: [BiquadFilterType, number, number]) {
    const c = this.c, now = c.currentTime; let q = this.loops.get(key); if (!q) { if (v < 0.004 || !this.buf[buf]) return; const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner(); src.buffer = this.buf[buf]; src.loop = true; src.playbackRate.value = rate; [f.type, f.frequency.value, f.Q.value] = shape; g.gain.value = 0; src.connect(f).connect(g).connect(p).connect(this.world); src.start(now, Math.random() * 3); this.loops.set(key, q = { g, pan: p, src, v: 0 }); }
    q.g.gain.setTargetAtTime(v, now, 0.5); q.pan.pan.setTargetAtTime(pan, now, 0.3); q.v = v < 0.004 ? q.v - 0.1 : 1; if (q.v < -2) { q.src.stop(); q.pan.disconnect(); this.loops.delete(key); }
  }
  private outside(W: Around, L: { wet(x: number, z: number): boolean; height(x: number, z: number): number }, dt: number) {
    const now = this.c.currentTime, low = Math.max(0, 1 - W.agl / 240), rnd = Math.random, pan = () => rnd() * 1.6 - 0.8; this.seekT -= dt; if (this.seekT <= 0) { this.seekT = 0.5; this.wet = W.agl < 420 ? water(L, W.x, W.z) : null; }
    const w = this.wet, far = w ? Math.max(0, 1 - Math.hypot(w.d, W.agl) / 460) ** 1.6 : 0, side = w && w.d > 5 ? this.side(W, w.x, w.z) : 0; for (const [k, v, rate, shape] of [['brook', 0.3, 1.1, ['bandpass', 620, 0.45]], ['lake', 0.09, 0.7, ['lowpass', 420, 0.3]], ['sea', 0.3 * (0.2 + 0.8 * (0.5 + 0.5 * Math.sin(now * 0.62)) ** 2), 0.8, ['lowpass', 650, 0.3]]] as [string, number, number, [BiquadFilterType, number, number]][]) this.loop(k, 'pink', w?.how === k ? v * far : 0, side, rate, shape);
    const C = choir(W, !!w && w.d < 200); this.loop('cricket', 'cricket', C.cricket * 0.09 * low, 0.15, 1, ['lowpass', 6000, 0.3]); this.loop('frog', 'cricket', C.frog * 0.3 * low, -0.3, 0.16, ['lowpass', 900, 0.3]); if (!W.live) return;
    if ((this.birdT -= dt) <= 0) { const l = birds(W); this.birdT = (l.length && l[0] !== 'owl' && l[0] !== 'chough' ? W.hour === 'morning' ? 3 : 5 : 14) + rnd() * 8; if (l.length && low > 0.1) this.sing(l[rnd() * l.length | 0], now + 0.05, this.some(pan(), (0.45 + rnd() * 0.75) * low)); }
    if ((this.beastT -= dt) <= 0) { const l = beasts(W); this.beastT = 9 + rnd() * 14; if (l.length && W.people > 0.2 && low > 0.2) this.speak(l[rnd() * l.length | 0], now + 0.05, this.some(pan(), (0.35 + rnd() * 0.5) * low)); }
    if ((this.kiteT -= dt) <= 0) { this.kiteT = 18 + rnd() * 24; if (W.fly && W.agl > 60 && W.hour !== 'night' && W.gale < 0.2) { const at = this.some(pan(), 0.7, 0.9); this.tone([[0, 2300], [0.12, 2650], [0.5, 2100]], now + 0.05, 0.55, 0.03, at, 'sine', 6000); for (let i = 0; i < 7; i++) this.tone([[0, 2350 - i * 50], [0.06, 2150 - i * 50]], now + 0.65 + i * 0.09, 0.07, 0.025, at, 'sine', 6000); } }
    // a temple's bell across the valley, at the hours of prayer
    if ((this.bellT -= dt) <= 0) { this.bellT = 26 + rnd() * 24; if (W.bell && (W.hour === 'morning' || W.hour === 'evening')) { const d = Math.hypot(W.bell[0] - W.x, W.bell[1] - W.z); if (d > 120 && d < 1500) { const at = this.some(this.side(W, ...W.bell), 0.8 * (1 - d / 1600), 1); for (const [m, l, v] of [[1, 3.2, 0.05], [2.01, 2.4, 0.04], [2.74, 1.5, 0.02]]) { const o = this.c.createOscillator(), g = this.c.createGain(); o.frequency.value = 392 * m; g.gain.setValueAtTime(0, now + 0.05); g.gain.linearRampToValueAtTime(v, now + 0.06); g.gain.exponentialRampToValueAtTime(0.0005, now + l); o.connect(g).connect(at.in); o.start(now + 0.05); o.stop(now + l + 0.1); } } } }
  }
  // ----- the radio's voices -----
  private voiceT = 0;
  private presenter(W: Around, N: Want, dt: number) {
    this.lineT = Math.max(0, this.lineT - dt); this.voiceT = Math.max(0, this.voiceT - dt); if (N.radio !== this.station) { this.station = N.radio; this.songT = N.radio === 'off' ? 0 : 3; this.saidN = 0; this.lineT = this.voiceT = 0; this.hush(); } if (N.radio === 'off') return; if (W.quiet || W.inside || W.listening) { this.hush(); return; } if (W.talk || !W.live || (this.songT -= dt) > 0) return;
    const q = line({ station: N.radio, hour: W.hour, kind: W.kind, season: W.season, place: W.place, near: W.near, height: W.agl, fly: W.fly }, this.saidN++, Math.random()), i = N.hindi ? 1 : 0, S = STATIONS.find(s => s.id === N.radio)!; this.songT = N.radio === 'crew' ? 24 + Math.random() * 18 : 60 + Math.random() * 40; this.lineT = 8; this.onLine(q.who[i], S.name[i], q.say[i]); if (N.voice === 'on') this.say(q.say[i], N.hindi);
  }
  /** only a voice that lives on the device, never one that sends the words away */
  private say(text: string, hindi: boolean) { try { const S = window.speechSynthesis, l = S?.getVoices().filter(v => v.localService && (hindi ? /^hi/i : /^en/i).test(v.lang)) ?? [], v = l.find(q => /IN$/i.test(q.lang)) ?? l.find(q => /GB$/i.test(q.lang)) ?? l[0]; if (!v) return; S.cancel(); const u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = v.lang; u.volume = 0.85; this.voiceT = 2 + text.length / 13; u.onend = () => { this.voiceT = 0; }; S.speak(u); } catch { /* the words are on the screen */ } }
  private hush() { try { if (this.voiceT > 0 || window.speechSynthesis?.speaking) window.speechSynthesis.cancel(); } catch { /* no voices here */ } this.voiceT = 0; }
  stop() { this.hush(); }
  /** once a picture; the work is done ten times a second */
  step(dt: number, W: Around, N: Want, L: Parameters<Band['outside']>[1]) {
    if ((this.tick += dt) < 0.1 || this.c.state !== 'running') return; dt = Math.min(0.5, this.tick); this.tick = 0; this.W = W; const now = this.c.currentTime, on = N.radio !== 'off', still = W.quiet || W.inside || W.listening || W.gale > 0.35; if (!on || !W.quiet) this.told = false; else if (!this.told && !W.inside && W.live) { this.told = true; this.onQuiet(); }
    const vol = N.radio === 'crew' ? 0 : N.music === 'on' ? 1 : N.music === 'low' || on ? 0.5 : 0, m = still ? 0 : vol * (W.talk ? 0.3 : this.voiceT > 0 ? 0.35 : 1), w = N.nature === 'on' && !W.inside ? W.listening ? 0 : (W.talk ? 0.5 : 1) * (1 - 0.7 * W.gale) : 0;
    if (m !== this.lvl.m) { this.music.gain.setTargetAtTime(m, now, still ? 0.7 : 0.4); this.lvl.m = m; } if (w !== this.lvl.w) { this.world.gain.setTargetAtTime(w, now, 0.5); this.lvl.w = w; }
    this.idle = m ? 0 : this.idle + dt; if (this.idle < 3 && vol && this.buf.tanpura) this.run(now, W, N.radio); if (w) this.outside(W, L, dt); else for (const [k, q] of this.loops) { q.src.stop(now + 1); this.loops.delete(k); } this.presenter(W, N, dt);
  }
  /** for tests: what is going on */
  get state() { return { ready: this.ready, music: this.lvl.m, world: this.lvl.w, plan: this.plan, beat: this.beat, resting: this.resting, loops: [...this.loops.keys()], water: this.wet?.how ?? '', station: this.station, W: this.W }; }
}
