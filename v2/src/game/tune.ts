// A tune to play back: a round is played to you, then you press the same keys. A wrong key plays the round again; after two misses the next key glows.
export class Tune {
  readonly notes: number[][]; round = 0; at = 0; misses = 0; playing = true; done = false; private t = 0; private n = 0;
  static BEAT = 0.62; static LEAD = 0.7;
  constructor(notes: number[][]) { this.notes = notes; }
  get line() { return this.notes[this.round]; }
  /** the key to press next, shown only to someone who is stuck */
  get help() { return !this.playing && !this.done && this.misses >= 2 ? this.line[this.at] : -1; }
  replay(wait = 0) { if (this.done) return; this.playing = true; this.at = 0; this.n = 0; this.t = -wait; }
  /** moves the playing along; gives the key that sounds now, or -1 */
  step(dt: number): number { if (!this.playing || this.done) return -1; this.t += dt; if (this.n >= this.line.length) { if (this.t >= Tune.LEAD + this.n * Tune.BEAT) this.playing = false; return -1; } if (this.t >= Tune.LEAD + this.n * Tune.BEAT) return this.line[this.n++]; return -1; }
  press(k: number): 'wait' | 'ok' | 'miss' | 'round' | 'done' {
    if (this.playing || this.done) return 'wait'; if (k !== this.line[this.at]) { this.misses++; this.replay(0.5); return 'miss'; } if (++this.at < this.line.length) return 'ok';
    this.misses = 0; if (this.round + 1 >= this.notes.length) { this.done = true; return 'done'; } this.round++; this.replay(0.5); return 'round';
  }
}
