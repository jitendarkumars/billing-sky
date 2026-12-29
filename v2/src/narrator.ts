// The narrator: a recorded voice, one small file for each line, fetched when it is needed. Loaded the first time you go inside.
import * as telling from './game/telling.ts'; import type { Line } from './game/telling.ts';
export type Desk = { c: AudioContext; out: AudioNode } | null;
type Now = { line: Line; end(): void; src: AudioBufferSourceNode | null; g: GainNode | null; from: number; at: number; long: number; buf: AudioBuffer | null };
const STORE = 'bs2-voice', LONG = 4, TAKE = 1;   // a new TAKE when lines are recorded again
export type Opts = { desk(): Desk; base: string; lang(): 0 | 1; on(): boolean; show(text: string | null): void };
export class Narrator {
  private o: Opts; private wait: Line[] = []; private kept: Line[] = []; private now: Now | null = null; private heard = new Set<string>(); private turn = 0; private held = false; private busy = false; private bufs = new Map<string, Promise<AudioBuffer | null>>();
  /** what to say when; it comes with the narrator, so the first download stays small */
  readonly T = telling;
  /** the breath between two lines, in seconds */
  rest = 0.32;
  /** for tests: every line begun, and how it was said */
  readonly said: [string, 'voice' | 'device' | 'none'][] = [];
  constructor(o: Opts) { this.o = o; addEventListener('visibilitychange', () => { if (document.hidden) this.quiet(); }); }
  get state() { return { now: this.now?.line.t[0] ?? null, wait: this.wait.length, kept: this.kept.length, held: this.held }; }
  /** says these next. What was waiting is dropped, but a story cut short is told later, with last or at a better moment */
  tell(lines: Line[], o: { fresh?: boolean; stories?: boolean } = {}) {
    if (o.fresh) { this.kept = []; this.wait = []; this.cut(); } if (!this.o.on()) { this.hush(); return; }
    this.kept.push(...this.wait.filter(l => l.story)); const n = this.now;
    if (n) { const left = n.long - (n.src ? n.from + (this.o.desk()?.c.currentTime ?? 0) - n.at : n.from); if (!n.long || left > (n.line.story ? LONG : 0.6)) { if (n.line.story && (!n.long || left > LONG)) this.kept.unshift(n.line); this.cut(); } }
    const l = lines.filter(q => !(q.once && this.heard.has(q.t[0]))); this.wait = o.stories ? [...l, ...this.kept.splice(0)] : l; void this.pump();
  }
  /** stop talking now: for prayer, music and silence */
  hush() { this.kept.unshift(...(this.now?.line.story ? [this.now.line] : []), ...this.wait.filter(l => l.story)); this.wait = []; this.cut(); }
  /** the visit is over or left */
  leave() { this.wait = []; this.kept = []; this.held = false; this.cut(); }
  /** the pause menu stops the voice in the middle of a line, and it goes on from there */
  hold(on: boolean) {
    if (!this.o.on() && (this.now || this.wait.length)) return this.leave(); if (on === this.held) return; this.held = on; const n = this.now, d = this.o.desk();
    if (on) { if (n?.src && d) { n.from += d.c.currentTime - n.at; n.src.onended = null; try { n.src.stop(); } catch { /* it had ended */ } n.src = null; } this.device('pause'); } else { if (n?.buf && !n.src) this.play(n); this.device('resume'); void this.pump(); }
  }
  private device(k: 'cancel' | 'pause' | 'resume') { try { if (this.now && !this.now.buf) window.speechSynthesis?.[k](); } catch { /* no voices here */ } }
  private quiet() { if (this.now && !this.now.buf) this.cut(); }
  private cut() {
    this.turn++; const n = this.now, d = this.o.desk(); this.device('cancel'); this.now = null; this.o.show(null); if (!n) return;
    if (n.src && n.g && d) { n.src.onended = null; n.g.gain.setTargetAtTime(0, d.c.currentTime, 0.05); try { n.src.stop(d.c.currentTime + 0.25); } catch { /* it had ended */ } } n.end();
  }
  private async file(l: Line) {
    const url = new URL(`./voice/${this.o.lang() ? 'hi' : 'en'}/${telling.key(l.t[0])}.m4a?t=${TAKE}`, this.o.base).href, d = this.o.desk(); if (!d) return null; const old = this.bufs.get(url); if (old) return old;
    const job = (async () => { try {
      // a line once heard is kept, so the voice is there without internet too
      const C = import.meta.env?.PROD && 'caches' in window ? await caches.open(STORE).catch(() => null) : null; let r = await C?.match(url); if (!r) { r = await fetch(url); if (!r.ok || !/audio|octet/.test(r.headers.get('content-type') ?? '')) return null; if (C) await C.put(url, r.clone()).catch(() => { /* the store is full */ }); }
      return await d.c.decodeAudioData(await r.arrayBuffer());
    } catch { return null; } })();
    this.bufs.set(url, job); void job.then(b => { if (!b) this.bufs.delete(url); }); if (this.bufs.size > 24) this.bufs.delete(this.bufs.keys().next().value!); return job;
  }
  private play(n: Now) {
    const d = this.o.desk(); if (!d || !n.buf) return n.end(); const s = d.c.createBufferSource(), g = d.c.createGain(); s.buffer = n.buf; g.gain.value = 1.5; s.connect(g).connect(d.out); s.onended = () => n.end(); n.src = s; n.g = g; n.at = d.c.currentTime; s.start(0, n.from);
  }
  private async pump() {
    if (this.busy) return; this.busy = true;
    try {
      while (this.wait.length && !this.held) {
        const turn = this.turn, line = this.wait[0], next = this.wait[1]; const buf = await this.file(line); if (turn !== this.turn || this.wait[0] !== line) continue; if (this.held) break; this.wait.shift(); if (next) void this.file(next);
        if (!this.o.on() || !this.o.desk()) { this.wait = []; break; } let how: 'voice' | 'device' | 'none' = 'voice';
        await new Promise<void>(done => {
          const n: Now = this.now = { line, end: done, src: null, g: null, from: 0, at: 0, long: buf?.duration ?? 0, buf }; if (line.story) this.o.show(line.t[this.o.lang()]);
          if (buf) this.play(n); else { how = this.speak(line.t[this.o.lang()], done) ? 'device' : 'none'; if (how === 'none') setTimeout(done, line.story ? 1500 + line.t[0].length * 45 : 0); } this.said.push([line.t[0], how]);
        });
        if (turn === this.turn) { this.heard.add(line.t[0]); this.now = null; this.o.show(null); } await new Promise(r => setTimeout(r, this.rest * 1000));
      }
    } finally { this.busy = false; }
  }
  /** no recording to be had: a voice that lives on the device, never one that sends the words away */
  private speak(text: string, done: () => void) {
    try { const S = window.speechSynthesis, l = S?.getVoices().filter(v => v.localService && (this.o.lang() ? /^hi/i : /^en/i).test(v.lang)) ?? [], v = l.find(q => /IN$/i.test(q.lang)) ?? l.find(q => /GB$/i.test(q.lang)) ?? l[0]; if (!v) return false; const u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = v.lang; u.rate = 0.95; u.onend = u.onerror = () => done(); S.speak(u); return true; } catch { return false; }
  }
}
