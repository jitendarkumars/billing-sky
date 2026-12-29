import type { Snd } from '../tales/types.ts';
// Sound made on the spot, no files: wind that follows your speed, the climb tone pilots listen for, and small bells.
export class Sound {
  private c: AudioContext | null = null; private out!: GainNode; private wind!: GainNode; private tone!: BiquadFilterNode; private next = 0; on = true;
  start() {
    if (this.c) { if (this.on && !document.hidden) void this.c.resume(); return; } if (!this.on) return; const c = this.c = new AudioContext(); this.out = c.createGain(); this.out.gain.value = 0.5; const lim = c.createDynamicsCompressor(); lim.threshold.value = -10; lim.knee.value = 10; lim.ratio.value = 6; lim.attack.value = 0.005; lim.release.value = 0.25; this.out.connect(lim).connect(c.destination);   // many sounds at once never crackle
    const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = l * 0.97 + (Math.random() * 2 - 1) * 0.03; d[i] = l * 6; } for (let i = 0; i < 4000; i++) { const k = i / 4000; d[i] = d[i] * k + d[d.length - 4000 + i] * (1 - k); }
    const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.loopEnd = 2 - 4000 / c.sampleRate; this.tone = c.createBiquadFilter(); this.tone.type = 'bandpass'; this.tone.Q.value = 0.6; this.wind = c.createGain(); this.wind.gain.value = 0; s.connect(this.tone).connect(this.wind).connect(this.out); s.start();
  }
  /** where the band and the radio plug in */
  get desk() { return this.c && this.on ? { c: this.c, out: this.out } : null; }
  private wet: GainNode | null = null;
  /** the hush of steady rain */
  rain(v: number) {
    const on = v > 0.02;
    const c = this.c; if (!c || (!on && !this.wet)) return; if (!this.wet) { const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = c.createBufferSource(), f = c.createBiquadFilter(); s.buffer = b; s.loop = true; f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = 0.4; this.wet = c.createGain(); this.wet.gain.value = 0; s.connect(f).connect(this.wet).connect(this.out); s.start(); }
    this.wet.gain.setTargetAtTime(0.07 * v, c.currentTime, 0.6);
  }
  /** thunder: a sharp crack when it is near, a long low roll when it is far */
  thunder(metres: number) {
    const c = this.c; if (!c || !this.on || c.state !== 'running') return; const T = c.currentTime, near = Math.max(0, 1 - metres / 9000), long = 2.4 + metres / 2600, n = Math.floor(c.sampleRate * long), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let l = 0;
    const rolls = [0, 1, 2, 3].map(i => [i * long * 0.17 + Math.random() * 0.25, 1 - i * 0.19]); for (let i = 0; i < n; i++) { const s = i / c.sampleRate; l = l * 0.985 + (Math.random() * 2 - 1) * 0.12; let e = 0; for (const [a, v] of rolls) if (s > a) e = Math.max(e, v * Math.min(1, (s - a) * (6 + 30 * near)) * Math.exp(-(s - a) * 1.7)); d[i] = l * e * Math.min(1, (long - s) * 2); }
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; f.type = 'lowpass'; f.frequency.value = 130 + 1500 * near ** 2; g.gain.value = 0.16 + 0.6 * near; s.connect(f).connect(g).connect(this.out); s.start(T);
  }
  /** a hill train's whistle */
  whistle() { if (!this.c || !this.on) return; const T = this.c.currentTime; for (const [a, l] of [[0, 0.3], [0.42, 0.75]]) for (const f of [622, 740, 932]) this.note(f, T + a, l, 0.06, 'triangle'); }
  /** a camera's two soft clicks */
  shutter() { if (!this.c || !this.on) return; const T = this.c.currentTime; this.note(1900, T, 0.035, 0.14, 'square'); this.note(1300, T + 0.07, 0.045, 0.12, 'square'); }
  set(on: boolean) { this.on = on; if (on) this.start(); else void this.c?.suspend(); }
  /** browsers keep sound off until the first touch; a game that carried on by itself wakes it here */
  wake() { if (this.c && this.on && this.c.state === 'suspended' && !document.hidden) void this.c.resume(); }
  hide(h: boolean) { if (!this.c) return; if (h) void this.c.suspend(); else if (this.on) void this.c.resume(); }
  private note(f: number, at: number, len: number, v: number, type: OscillatorType = 'sine') { const c = this.c!, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, at + len); o.connect(g).connect(this.out); o.start(at); o.stop(at + len + 0.02); }
  bells(...f: number[]) { if (!this.c || !this.on) return; f.forEach((q, i) => { const a = this.c!.currentTime + i * 0.085; this.note(q, a, 0.7, 0.16); this.note(q * 2.76, a, 0.25, 0.035); }); }
  thud(hard: boolean) { if (!this.c || !this.on) return; this.note(hard ? 70 : 110, this.c.currentTime, hard ? 0.5 : 0.22, 0.5, 'triangle'); }
  private motor: OscillatorNode | null = null; private motorG!: GainNode;
  /** an engine that follows your speed; kind sets how deep it is */
  engine(on: boolean, v = 0, deep = 1) {
    const c = this.c; if (!c || (!on && !this.motor)) return; const T = c.currentTime;
    if (!on) { this.motorG.gain.setTargetAtTime(0, T, 0.08); this.motor!.stop(T + 0.5); this.motor = null; return; }
    if (!this.motor) { const o = this.motor = c.createOscillator(), f = c.createBiquadFilter(); o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 420; this.motorG = c.createGain(); this.motorG.gain.value = 0; o.connect(f).connect(this.motorG).connect(this.out); o.start(); }
    this.motor.frequency.setTargetAtTime((38 + Math.abs(v) * 3.1) * deep, T, 0.09); this.motorG.gain.setTargetAtTime(0.05 + Math.min(0.06, Math.abs(v) * 0.004), T, 0.12);
  }
  /** the sounds of the ground games */
  beep(k: 'hit' | 'good' | 'great' | 'bad' | 'tap' | 'bell', n = 0) {
    if (!this.c || !this.on) return; const T = this.c.currentTime; if (k === 'hit') { this.note(190, T, 0.12, 0.4, 'triangle'); this.note(940, T, 0.05, 0.12, 'square'); } else if (k === 'good') this.bells(660 + 90 * (n % 6)); else if (k === 'great') { this.note(190, T, 0.12, 0.4, 'triangle'); this.bells(659, 880, 1109); } else if (k === 'bad') { this.note(220, T, 0.22, 0.2, 'triangle'); this.note(165, T + 0.13, 0.32, 0.2, 'triangle'); } else if (k === 'tap') this.note(420 + n * 60, T, 0.08, 0.16, 'triangle'); else this.bells(523, 659, 784, 1047);
  }
  /** a bronze temple bell: a low hum, bright partials, and a long tail */
  temple(v = 1) { if (!this.c || !this.on) return; const T = this.c.currentTime; for (const [k, l, a] of [[1, 4.6, 0.12], [2.01, 3.4, 0.1], [2.42, 2.4, 0.06], [3.02, 1.7, 0.05], [4.6, 0.8, 0.03], [6.1, 0.35, 0.02]]) this.note(392 * k, T, l * (0.4 + v * 0.6), a * v); }
  /** a hand drum: a falling thump with a dry slap */
  drum(v = 1) { if (!this.c || !this.on) return; const c = this.c, T = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(165, T); o.frequency.exponentialRampToValueAtTime(72, T + 0.16); g.gain.setValueAtTime(0.42 * v, T); g.gain.exponentialRampToValueAtTime(0.001, T + 0.34); o.connect(g).connect(this.out); o.start(T); o.stop(T + 0.36); this.note(520, T, 0.05, 0.07 * v, 'triangle'); }
  /** a key of a small tune: a stone that rings, or a drum word */
  key(deg: number, drum = false) { if (!this.c || !this.on) return; const T = this.c.currentTime, f = (drum ? 150 : 330) * 2 ** (deg / 12); if (drum) { this.note(f, T, 0.22, 0.42, 'triangle'); this.note(f * 2.3, T, 0.07, 0.14, 'triangle'); this.note(f * 5, T, 0.03, 0.05, 'square'); } else { this.note(f, T, 1.3, 0.2); this.note(f * 2.76, T, 0.4, 0.05); this.note(f * 5.4, T, 0.12, 0.02); } }
  private far: { k: Snd; g: GainNode; pan: StereoPannerNode | null; src: AudioBufferSourceNode | null } | null = null; private blow = 0; private calm = false;
  /** a hidden sound, heard from its side and louder as you come close; null ends it */
  hark(k: Snd | null, loud = 0, side = 0) {
    const c = this.c; if (!c) return; const T = c.currentTime, hush = k === 'hush'; if (hush !== this.calm) { this.calm = hush; this.out.gain.setTargetAtTime(hush ? 0.03 : 0.5, T, hush ? 1.2 : 0.4); } if (hush) k = null;
    if (this.far && this.far.k !== k) { const { g, src } = this.far; g.gain.setTargetAtTime(0, T, 0.12); src?.stop(T + 0.8); this.far = null; } if (!k) return;
    if (!this.far) {
      const g = c.createGain(), pan = c.createStereoPanner ? c.createStereoPanner() : null; g.gain.value = 0; if (pan) g.connect(pan).connect(this.out); else g.connect(this.out); let src: AudioBufferSourceNode | null = null; this.blow = 0;
      if (k === 'water' || k === 'wave' || k === 'fall') { const n = c.sampleRate * 4, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1, u = i / n * 6.283; l = l * 0.9 + w * 0.1; d[i] = k === 'fall' ? l * 1.6 + w * 0.12 : k === 'wave' ? (l * 1.7 + w * 0.12) * (0.18 + 0.82 * (0.5 - 0.5 * Math.cos(u)) ** 2) : l * 0.7 * (0.75 + 0.25 * Math.sin(u * 7) * Math.sin(u * 11)); } if (k === 'water') for (let q = 0; q < 26; q++) { const at = Math.floor(Math.random() * (n - 4000)), f = 500 + Math.random() * 900; for (let i = 0; i < 3000; i++) d[at + i] += Math.sin(i / c.sampleRate * 6.283 * (f + i * 0.12)) * Math.sin(i / 3000 * 3.1416) * 0.16; } for (let i = 0; i < 2000; i++) { const w = i / 2000; d[i] = d[i] * w + d[n - 2000 + i] * (1 - w); } src = c.createBufferSource(); src.buffer = b; src.loop = true; src.loopEnd = 4 - 2000 / c.sampleRate; src.connect(g); src.start(); }
      this.far = { k, g, pan, src };
    }
    const { g, pan } = this.far; g.gain.setTargetAtTime(loud <= 0 ? 0 : 0.05 + 0.85 * loud ** 1.7, T, 0.15); pan?.pan.setTargetAtTime(Math.max(-0.9, Math.min(0.9, side)), T, 0.12);
    if (T < this.blow || loud <= 0) return; const tone = (f: number, len: number, v: number, type: OscillatorType, up: number, lp = 0) => { const o = c.createOscillator(), a = c.createGain(); o.type = type; o.frequency.setValueAtTime(f * (up > 0.1 ? 0.94 : 1), T); o.frequency.linearRampToValueAtTime(f, T + up + 0.01); a.gain.setValueAtTime(0, T); a.gain.linearRampToValueAtTime(v, T + up + 0.01); if (up > 0.1) a.gain.setValueAtTime(v, T + len * 0.7); a.gain.exponentialRampToValueAtTime(0.0008, T + len); if (lp) { const q = c.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = lp; o.connect(q).connect(a); } else o.connect(a); a.connect(g); o.start(T); o.stop(T + len + 0.05); };
    if (k === 'bell') { for (const [m, l, v] of [[1, 3, 0.3], [2.01, 2.2, 0.22], [2.42, 1.6, 0.12], [3.02, 1.1, 0.1], [4.6, 0.5, 0.05]]) tone(440 * m, l, v, 'sine', 0); this.blow = T + 2.4; } else if (k === 'horn') { tone(82, 3.6, 0.36, 'sawtooth', 0.5, 1100); tone(82.7, 3.6, 0.3, 'sawtooth', 0.6, 420); this.blow = T + 4.3; } else this.blow = T + 1;
  }
  /** one quiet, low note, for places of silence */
  soft() { if (!this.c || !this.on) return; const T = this.c.currentTime; this.note(262, T, 1.6, 0.05); this.note(393, T + 0.02, 1.3, 0.03); }
  vario = true;
  update(speed: number, climb: number, flying: boolean, gust = 0) {
    const c = this.c; if (!c || c.state !== 'running') return; const T = c.currentTime; this.wind.gain.setTargetAtTime(0.05 + (flying ? Math.min(0.5, speed * 0.013) : 0) + gust * (0.22 + 0.12 * Math.sin(T * 1.7)), T, 0.3); this.tone.frequency.setTargetAtTime(260 + speed * 26, T, 0.3);
    if (this.vario && flying && climb > 0.25 && T > this.next) { const k = Math.min(1, climb / 5); this.note(520 + 420 * k, T, 0.13, 0.055, 'triangle'); this.next = T + 0.52 - 0.3 * k; }
  }
}
