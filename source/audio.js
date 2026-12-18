// ---- sound (WebAudio, no files; the samples and the tunes come from synth.js). Three groups, each with its own level:
// music, the world around you, and the game's own sounds, all into one valley echo and a gentle limiter. Silent until the
// first key press or tap ----
const audio = { ctx: null, on: true, master: null, bus: null, buf: {}, beepT: 0, varioVol: 1, natVol: 1, lift: 0 };
const mus = { on: true, vol: 1, loops: null, amb: 3, clack: 0, drum: 0, bellT: 12, step: 0, eng: null };
const midi = n => 440 * Math.pow(2, (n - 69) / 12);
// the game's chimes use the notes of Bhupali on the music's own Sa, so they always sit with the tune
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
function audioWire(c) {   // the desk: any kind of audio context, so a test can record from it
  audio.ctx = c; audio.buf = {}; spaceReset(); mus.loops = null; mus.eng = null; band.t = 0;
  const G = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; };
  const lim = c.createDynamicsCompressor(); lim.threshold.value = -16; lim.knee.value = 14; lim.ratio.value = 4; lim.attack.value = 0.006; lim.release.value = 0.3; lim.connect(c.destination);
  audio.master = G(audio.on ? 1 : 0, lim);
  const air = c.createBiquadFilter(); air.type = 'highshelf'; air.frequency.value = 5000; air.gain.value = -5; air.connect(audio.master);   // nothing here should hiss
  const hall = c.createConvolver(); hall.buffer = smp('hall'); hall.connect(G(1, air)); audio.send = G(1, hall);
  audio.bus = { music: G(mus.on ? mus.vol : 0, air), world: G(audio.natVol, air), fx: G(1, air) };
  audio.echo = { music: G(mus.on ? mus.vol : 0, audio.send), world: G(audio.natVol, audio.send), fx: G(1, audio.send) };   // the same levels, on the way to the echo
  audio.vario = c.createOscillator(); audio.vario.type = 'sine'; audio.vario.frequency.value = 600;
  const v2 = c.createOscillator(), v2g = G(0.16, (audio.varioG = G(0, audio.bus.fx))); v2.type = 'sine'; v2.frequency.value = 1200; v2.connect(v2g); audio.vario2 = v2;
  audio.vario.connect(audio.varioG); audio.vario.start(); v2.start();
}
function audioInit() {
  if (audio.ctx || audio.dead) return;
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  try { audioWire(new AC()); loopsGet(); } catch (e) { console.warn('sound is off:', e); audio.ctx = null; audio.dead = true; return; }   // a device that cannot do this plays on in silence
  // work the samples out one at a time, so the game never stops for them
  const todo = ['pink', ...Object.keys(SYN)], next = () => { const n = todo.shift(); if (n) { smp(n); setTimeout(next, 40); } }; setTimeout(next, 40);
}
function smp(name) {
  if (audio.buf[name]) return audio.buf[name];
  let ch = SYN2[name] ? SYN2[name]() : [SYN[name]()], sr = SYN_SR;
  if (name === 'hall') { const to = audio.ctx.sampleRate, k = sr / to; ch = ch.map(d => Float32Array.from({ length: Math.floor((d.length - 1) / k) }, (_, i) => { const x = i * k, j = Math.floor(x); return d[j] + (d[j + 1] - d[j]) * (x - j); })); sr = to; }   // an echo must be at the sound card's own rate
  const b = audio.ctx.createBuffer(ch.length, ch[0].length, sr);
  ch.forEach((d, i) => b.copyToChannel(d, i));
  return (audio.buf[name] = b);
}
// play a sample. o: at a voice with a place in the world (space.js) instead of bus, pan and rev; v loudness, rate, pan -1..1, rev how much goes to the echo, bus, cut a low-pass in Hz, from a pitch to slide up from
function play(name, t, o) {
  const c = audio.ctx; if (!c || !audio.on) return;
  const s = c.createBufferSource(), g = c.createGain(), bus = o.bus || 'fx', r = o.rate || 1; let out = g;
  s.buffer = smp(name); s.playbackRate.value = r;
  if (o.from) { s.playbackRate.setValueAtTime(r * o.from, t); s.playbackRate.setValueAtTime(r * o.from, t + 0.05); s.playbackRate.linearRampToValueAtTime(r, t + 0.14); }
  g.gain.value = o.v;
  if (o.cut) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.cut; s.connect(f).connect(g); } else s.connect(g);
  if (o.at) g.connect(o.at.in);
  else if (o.pan && c.createStereoPanner) { out = c.createStereoPanner(); out.pan.value = o.pan; g.connect(out); }
  if (!o.at) out.connect(audio.bus[bus]);
  if (o.rev && !o.at) { const e = c.createGain(); e.gain.value = o.rev; out.connect(e).connect(audio.echo[bus]); }
  s.start(t); if (o.dur) { g.gain.setValueAtTime(o.v, t + o.dur); g.gain.linearRampToValueAtTime(0, t + o.dur + 0.25); s.stop(t + o.dur + 0.3); }
}
// a soft tone with a rounded start; f may be a list [[seconds, Hz], ...] for a call that slides
function tone(f, t, dur, vol, type, o) {
  const c = audio.ctx; if (!c || !audio.on) return;
  o = o || {}; const s = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter(), bus = o.bus || 'fx', L = Array.isArray(f) ? f : [[0, f]], a = Math.min(0.02, dur * 0.3);
  s.type = type || 'sine'; s.frequency.setValueAtTime(L[0][1], t); for (let i = 1; i < L.length; i++) s.frequency.exponentialRampToValueAtTime(L[i][1], t + L[i][0]);
  lp.type = 'lowpass'; lp.frequency.value = o.cut || 3500;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a);
  if (o.hold) { g.gain.setValueAtTime(vol, t + dur * 0.7); g.gain.linearRampToValueAtTime(0, t + dur); } else { g.gain.setTargetAtTime(0, t + a, dur * 0.22); g.gain.setValueAtTime(0, t + dur * 1.35); }
  let out = g; s.connect(lp).connect(g);
  if (o.at) g.connect(o.at.in); else {
    if (o.pan && c.createStereoPanner) { out = c.createStereoPanner(); out.pan.value = o.pan; g.connect(out); }
    out.connect(audio.bus[bus]); const e = c.createGain(); e.gain.value = o.rev === undefined ? 0.35 : o.rev; out.connect(e).connect(audio.echo[bus]);
  }
  s.start(t); s.stop(t + dur * 1.4);
}
// a puff of filtered noise, rounded at both ends: cloth, spray, a shutter
function noiseHit(t, dur, vol, f0, f1, type, o) {
  const c = audio.ctx; if (!c || !audio.on) return;
  o = o || {}; const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), bus = o.bus || 'fx';
  s.buffer = smp('pink'); f.type = type || 'bandpass'; f.Q.value = 0.8; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * 2, t + Math.min(o.rise || 0.01, dur * 0.4)); g.gain.setTargetAtTime(0, t + Math.min(o.rise || 0.01, dur * 0.4), dur * 0.25);
  s.connect(f).connect(g); if (o.at) g.connect(o.at.in); else { g.connect(audio.bus[bus]); const e = c.createGain(); e.gain.value = 0.3; g.connect(e).connect(audio.echo[bus]); }
  s.start(t, Math.random() * 6); s.stop(t + dur * 1.6);
}
const santoor = (m, t, v, o) => play('santoor', t, Object.assign({ v, rate: Math.pow(2, (m - SA - 5) / 12), rev: 0.4 }, o));
function sfx(kind, k, what) {
  if (typeof rumbleFor === 'function') rumbleFor(kind, k);   // a controller feels the big moments, sound on or off (gamepad.js)
  const c = audio.ctx; if (!c || !audio.on) return;
  const t = c.currentTime + 0.005, run = (L, gap, v) => L.forEach((s, i) => santoor(SA + s, t + i * gap, v));
  if (kind === 'ring') { const n = SCALE[Math.min(SCALE.length - 1, k)]; santoor(SA + n, t, 0.2); santoor(SA + n + 12, t + 0.07, 0.07); }
  else if (kind === 'coin') { const n = SCALE[Math.min(SCALE.length - 1, k || 0)]; santoor(SA + 12 + n, t, 0.08); santoor(SA + 19 + n, t + 0.05, 0.05); }   // a row of coins climbs the scale
  else if (kind === 'gate') run([0, 4, 7, 12], 0.08, 0.17);
  else if (kind === 'orb') run([7, 9, 12, 16], 0.055, 0.11);
  else if (kind === 'wind') { noiseHit(t, 1.2, 0.07, 300, 900, 'bandpass', { rise: 0.4 }); run([0, 7], 0.12, 0.1); }
  else if (kind === 'eagle') for (let i = 0; i < 3; i++) tone([[0, 1900], [0.06, 2500], [0.3, 1700]], t + i * 0.34, 0.32, 0.022, 'triangle', { rev: 1, hold: 1 });
  else if (kind === 'miss') tone([[0, midi(SA - 5)], [0.3, midi(SA - 10)]], t, 0.45, 0.07, 'triangle');
  else if (kind === 'crash') { play('dhol', t, { v: 0.5, rate: 0.7, rev: 0.4 }); noiseHit(t, 0.7, 0.25, 900, 150, 'lowpass'); }
  else if (kind === 'place') { run([0, 4, 7, 12, 16, 19], 0.13, 0.14); play('bell', t + 0.1, { v: 0.1, rev: 0.5 }); }
  else if (kind === 'horn') for (const [s, v] of [[0, 0.05], [4, 0.04], [7, 0.03]]) tone(midi(SA + s), t, 0.9, v, 'sawtooth', { cut: 1100, hold: 1 });
  else if (kind === 'thunder') {   // k: where the bolt fell [x, z]
    const a = Math.random() * 6.283, E = space.ear, x = k ? k[0] : E.x + Math.cos(a) * 500, z = k ? k[1] : E.z + Math.sin(a) * 500, at = spaceVoice(x, drawnHeight(x, z) + 900, z, 9, { ref: 1300, max: 13000, size: 250, rev: 0.5, open: 1 });
    if (at) play('thunder', t, { v: 0.6, rate: 0.85 + Math.random() * 0.3, at });
  }
  else if (kind === 'collapse') { noiseHit(t, 0.3, 0.35, 700, 160, 'lowpass'); noiseHit(t + 0.08, 0.5, 0.12, 1500, 500); play('dhol', t, { v: 0.2, rate: 0.9 }); }   // the wing bangs shut
  else if (kind === 'reserve') { noiseHit(t, 1.6, 0.16, 300, 1500, 'bandpass', { rise: 0.7 }); noiseHit(t + 1.6, 0.5, 0.35, 900, 150, 'lowpass'); play('dhol', t + 1.6, { v: 0.35, rate: 0.8, rev: 0.5 }); }   // whoosh, then the canopy cracks open
  else if (kind === 'shutter') { play('te', t, { v: 0.3, rate: 2 }); play('te', t + 0.07, { v: 0.2, rate: 1.7 }); }
  else if (kind === 'ok') run([12, 19], 0.09, 0.14);
  else if (kind === 'bell') play('bell', t, { v: 0.2, rev: 0.6 });
  else if (kind === 'tune') { if (what) play('dhol', t, { v: 0.42, rate: Math.pow(2, k / 12), rev: 0.3 }); else { santoor(SA + k, t, 0.24); santoor(SA + k + 12, t + 0.01, 0.07); } }   // a note of a tune to play back, k semitones up; or a drum word (raaz.js)
  else if (kind === 'hark') {   // a hidden sound, k: how near, 0..1 (raaz.js)
    const v = 0.03 + 0.97 * k * k, cut = 500 + 3000 * k;
    if (what === 'bell') play('bell', t, { v: 0.2 * v, rev: 0.6, cut });
    else if (what === 'horn') { tone([[0, 62], [0.4, 78], [1.3, 74]], t, 1.5, 0.16 * v, 'sawtooth', { cut: 300 + 500 * k, hold: 1, rev: 0.8 }); tone([[0, 93], [0.4, 117], [1.3, 111]], t, 1.5, 0.06 * v, 'sawtooth', { cut: 700, hold: 1, rev: 0.8 }); }
    else if (what === 'wave') noiseHit(t, 1.3, 0.22 * v, 900, 260, 'lowpass', { rise: 0.45 });
    else if (what === 'fall') noiseHit(t, 1.1, 0.3 * v, 500, 1300, 'bandpass', { rise: 0.3 });
    else for (let i = 0; i < 4; i++) { const f = 480 + Math.random() * 700; tone([[0, f], [0.09, f * 1.7]], t + i * 0.13 + Math.random() * 0.06, 0.12, 0.09 * v, 'sine'); }   // water: bubbling
  }
}
// the wind in your ears and the vario: called every frame, only level changes
function audioUpdate(g, dt, flying) {
  const c = audio.ctx; if (!c || !audio.on) return;
  const t = c.currentTime, L = loopsGet(), sp = flying ? Math.min(1, g.airspeed / 32) : 0, gust = 0.82 + 0.18 * Math.sin(t * 0.63) * Math.sin(t * 0.29 + 1);
  L.low.g.gain.setTargetAtTime((flying ? 0.05 + sp * sp * 0.16 : 0.02) * gust, t, 0.35); L.low.f.frequency.setTargetAtTime(230 + sp * 420 * gust, t, 0.35);
  L.rush.g.gain.setTargetAtTime(flying ? (0.004 + sp * sp * 0.03) * gust + (g.dive || 0) * 0.02 : 0.002, t, 0.35); L.rush.f.frequency.setTargetAtTime(650 + sp * 500, t, 0.35);
  // vario: round beeps on the climb, quicker and a little higher the faster you go up; nothing at all in still air
  audio.beepT -= dt;
  const climb = flying ? g.vy : 0, pro = !!g.gearVario, G = audio.varioG.gain, F = f => { audio.vario.frequency.setValueAtTime(f, t); audio.vario2.frequency.setValueAtTime(f * 2, t); };   // the shop's pro vario: beeps from +0.1 m/s, and a sink alarm
  if (climb > (pro ? 0.1 : 0.6) && audio.beepT <= 0 && audio.varioVol) {
    const on = Math.max(0.07, 0.17 - climb * 0.012); F(Math.min(1050, 470 + climb * 62));
    G.cancelScheduledValues(t); G.setValueAtTime(0, t); G.linearRampToValueAtTime(0.034 * audio.varioVol, t + 0.015); G.setValueAtTime(0.034 * audio.varioVol, t + on); G.linearRampToValueAtTime(0, t + on + 0.03);
    audio.beepT = Math.max(0.2, 0.62 - climb * 0.05);
  } else if (pro && climb < -3 && audio.beepT <= 0 && audio.varioVol) {   // a low, falling tone: you are in heavy sink, get out of it
    F(300); audio.vario.frequency.linearRampToValueAtTime(Math.max(170, 280 + climb * 10), t + 0.5); audio.vario2.frequency.linearRampToValueAtTime(Math.max(340, 560 + climb * 20), t + 0.5);
    G.cancelScheduledValues(t); G.setValueAtTime(0, t); G.linearRampToValueAtTime(0.026 * audio.varioVol, t + 0.05); G.linearRampToValueAtTime(0, t + 0.5);
    audio.beepT = 1.1;
  }
  // a good thermal: a run up the strings, once, as the climb takes hold
  audio.lift = climb > 2.5 ? audio.lift + dt : Math.min(0, audio.lift + dt);
  if (audio.lift > 2 && mus.on) { audio.lift = -40; [0, 2, 4, 7, 9, 12, 14, 16, 19].forEach((s, i) => santoor(SA + s, t + i * 0.075, 0.05 + i * 0.004, { bus: 'music', rev: 0.8, pan: -0.4 + i * 0.1 })); }
}
// beds that run all the time at levels that follow the scene: one stereo noise, filtered into wind and rain
function loopsGet() {
  if (mus.loops) return mus.loops;
  const c = audio.ctx, L = mus.loops = {};
  for (const [k, n, type, f, q, rate] of [['low', 'pink', 'lowpass', 250, 0.4, 0.7], ['rush', 'pink', 'bandpass', 700, 0.5, 1], ['rain', 'pink', 'bandpass', 2300, 0.35, 1.15], ['cricket', 'cricket', 'lowpass', 5200, 0.3, 1]]) {
    const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    s.buffer = smp(n); s.loop = true; s.playbackRate.value = rate; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0;
    s.connect(fl).connect(g).connect(audio.bus[k === 'low' || k === 'rush' ? 'fx' : 'world']); s.start(0, (f * 0.013) % 5); L[k] = { g, f: fl };
  }
  return L;
}
function busSet() {
  const c = audio.ctx; if (!c) return;
  const t = c.currentTime, m = mus.on ? mus.vol : 0;
  for (const D of [audio.bus, audio.echo]) { D.music.gain.setTargetAtTime(m, t, 0.4); D.world.gain.setTargetAtTime(audio.natVol, t, 0.3); }
}
function audioSet(on) { audio.on = !!on; if (audio.master) audio.master.gain.setTargetAtTime(audio.on ? 1 : 0, audio.ctx.currentTime, 0.05); if (audio.on) audioRest(); else if (audio.ctx) setTimeout(audioRest, 400); }   // (the fade first, then rest)
function audioToggle() { audioSet(!audio.on); return audio.on; }
function musicToggle() { mus.on = !mus.on; busSet(); return mus.on; }
function musicSet(v) { mus.on = v > 0; if (v > 0) mus.vol = v; busSet(); }
for (const ev of ['keydown', 'pointerdown']) addEventListener(ev, () => { audioInit(); audioRest(); });

// ---- the band: a tanpura, one lead (bansuri, sitar or santoor) and tabla, playing tunes from synth.js. A piece opens with the
// lead alone, the drum joins for the tune, then it thins out and stops, and for a minute you hear only the place you are in ----
const band = { t: 0, beat: 0, tune: null, plan: null, quiet: false, tan: 0, tanT: 0, rng: synRng((Date.now() & 0xffffff) | 1), n: 0, level: 1 };
const BAND_CYC = 6;   // rounds of 32 beats: lead alone, three with the drum, thinning out, rest
// the bansuri plays a whole line in one breath, sliding from note to note
function bansuri(L, t0, spb, vol) {
  const c = audio.ctx; if (!L.length) return;
  const o = c.createOscillator(), g = c.createGain(), vib = c.createOscillator(), vg = c.createGain(), br = c.createBufferSource(), bf = c.createBiquadFilter(), bg = c.createGain(), e = c.createGain(), hz = s => midi(SA + 12 + s);
  if (audio.reedOf !== c) { audio.reedOf = c; audio.reed = c.createPeriodicWave(new Float32Array(7), new Float32Array([0, 1, 0.3, 0.14, 0.05, 0.02, 0.01])); }
  o.setPeriodicWave(audio.reed); vib.frequency.value = 4.8; vg.gain.value = 0; vib.connect(vg).connect(o.detune);
  br.buffer = smp('pink'); br.loop = true; bf.type = 'bandpass'; bf.Q.value = 5; bg.gain.value = 0; br.connect(bf).connect(bg);
  o.connect(g); for (const q of [g, bg]) q.connect(audio.bus.music), q.connect(e); e.gain.value = 0.75; e.connect(audio.echo.music);
  g.gain.setValueAtTime(0, t0); o.frequency.setValueAtTime(hz(L[0][1]) * 0.97, t0);
  let end = t0;
  L.forEach(([b, s, d], i) => {
    const t = t0 + b * spb, T = d * spb, nx = L[i + 1], join = nx && nx[0] - b - d < 0.1, v = vol * (0.85 + 0.15 * Math.min(1, d / 2));
    o.frequency.setTargetAtTime(hz(s), t, i && Math.abs(s - L[i - 1][1]) > 2 ? 0.05 : 0.028); bf.frequency.setValueAtTime(hz(s) * 2, t);
    g.gain.setTargetAtTime(v, t, 0.05); bg.gain.setTargetAtTime(v * 0.5, t, 0.03);
    vg.gain.setTargetAtTime(0, t, 0.03); if (T > 0.7) vg.gain.setTargetAtTime(11, t + 0.4, 0.3);   // the shake comes in late on long notes
    g.gain.setTargetAtTime(join ? v * 0.72 : 0, t + T * (join ? 0.88 : 0.75), join ? 0.03 : 0.12); bg.gain.setTargetAtTime(join ? v * 0.4 : 0, t + T * 0.8, 0.08); end = t + T;
  });
  for (const q of [o, vib, br]) { q.start(t0); q.stop(end + 0.8); }
}
function sitarNote(s, t, v, T, slide) {
  const m = SA + s, hi = m > SA + 2; play(hi ? 'sitar2' : 'sitar1', t, { v, rate: Math.pow(2, (m - (hi ? SA + 7 : SA - 5)) / 12), rev: 0.35, bus: 'music', pan: -0.15, cut: 3200, dur: Math.max(0.5, T * 1.5), from: slide });
}
// the words of the drum: dha = na + ge, dhin = tin + ge
const BOLS = { dha: ['na', 'ge'], dhin: ['tin', 'ge'], na: ['na'], tin: ['tin'], ta: ['na'], ti: ['te'], ge: ['ge'], ke: ['ke'] };
const THEKA = {
  keherwa: ['dha', 'ge', 'na', 'ti', 'na', 'ke', 'dhin', 'na'],
  teental: ['dha', 'dhin', 'dhin', 'dha', 'dha', 'dhin', 'dhin', 'dha', 'dha', 'tin', 'tin', 'ta', 'ta', 'dhin', 'dhin', 'dha'],
};
function bol(w, t, v) { for (const n of BOLS[w]) play(n, t + band.rng() * 0.006, { v: v * (n === 'ge' ? 0.9 : n === 'te' || n === 'ke' ? 0.45 : 0.6) * (0.85 + band.rng() * 0.3), rev: 0.22, bus: 'music', pan: n === 'ge' || n === 'ke' ? -0.2 : 0.22, cut: 4000 }); }
// plan: { lead: 'flute' | 'sitar' | 'santoor' | 'beats', raag, bpm, tala, go: no rests (the radio) }
function bandBeat(t, P) {
  const spb = 60 / P.bpm, b = band.beat % 8, line = Math.floor(band.beat / 8) % 4, cyc = Math.floor(band.beat / 32) % BAND_CYC, N = band.level;
  if (band.beat % 32 === 0 && (!band.tune || cyc === 0 || band.tune.name !== P.raag)) band.tune = raagTune(P.raag, band.rng, P.lead !== 'flute');
  if (P.lead === 'beats') { beatsBeat(t, spb, b, line, cyc, N); band.beat++; return spb; }
  const rest = cyc === BAND_CYC - 1 && !P.go, alone = cyc === 0 || cyc === BAND_CYC - 2;
  band.quiet = rest;
  if (b === 0 && !rest && !(alone && line === 2 && cyc)) {   // a line of the tune
    let L = band.tune.lines[line]; if (alone) L = L.filter((n, i) => i === L.length - 1 || n[2] >= 1 || i % 2 === 0);
    if (P.lead === 'flute') bansuri(L, t + 0.02, spb, 0.07 * N * (alone ? 0.85 : 1));
    else for (const [at, s, d] of L) {
      const q = t + at * spb + band.rng() * 0.012, v = (at % 4 === 0 ? 0.2 : 0.16) * N;
      if (P.lead === 'sitar') { sitarNote(s, q, v * 0.8, d * spb, d >= 1 && band.rng() < 0.35 ? 0.891 : 0); if (d >= 2) sitarNote(s - 12, q + spb * 1.5, v * 0.25, spb); }
      else { santoor(SA + s, q, v * 0.8, { bus: 'music', pan: 0.12, rev: 0.6 }); if (d >= 1.5) for (let r = 0; r < Math.min(6, d * spb / 0.17 - 2); r++) santoor(SA + s, q + spb * 0.5 + r * 0.17, v * (0.26 - r * 0.035), { bus: 'music', pan: 0.12, rev: 0.6 }); }   // the mallets bounce on long notes
    }
    if (cyc === 3 && P.lead !== 'santoor' && line % 2) santoor(SA + band.tune.lines[line][0][1] + 12, t + 6 * spb, 0.06 * N, { bus: 'music', pan: 0.45, rev: 1 });   // an answer from across the valley
  }
  if (!rest && !alone && P.tala) { const T = THEKA[P.tala], w = T[band.beat % T.length]; bol(w, t, 0.2 * N * (band.beat % T.length === 0 ? 1.15 : 0.9)); if (P.tala === 'keherwa' && b === 6 && band.rng() < 0.4) bol('ti', t + spb / 2, 0.14 * N); }
  band.beat++;
  return spb;
}
// Monsoon Beats: a bhangra chaal on the dhol, a round bass and a plucked hook taken from the tune
function beatsBeat(t, spb, b, line, cyc, N) {
  const R = RAAG[band.tune.name], root = [0, 0, R.sc[3], R.sc[2]][line] - 24, hook = band.tune.lines[line === 2 ? 2 : 0], half = spb / 2, D = (n, at, v, o) => play(n, t + at, Object.assign({ v: v * N, bus: 'music', rev: 0.12 }, o));
  D('dhol', 0, b % 2 ? 0.2 : 0.3); if (b % 4 === 1) D('dhol', half, 0.2); if (b % 2) D('tilli', 0, 0.16, { pan: 0.25 }); D('tilli', half, 0.09, { pan: 0.25 }); if (b % 4 === 3) { D('tilli', half * 0.67, 0.07, { pan: 0.25 }); D('tilli', half * 1.34, 0.08, { pan: 0.25 }); }
  if (cyc !== 0 || line > 1) tone(midi(SA + root + (b === 3 || b === 7 ? 7 : 0)), t, spb * 0.8, 0.12 * N, 'triangle', { bus: 'music', cut: 420, rev: 0.05 });
  if (line !== 3 || cyc % 2) for (const [at, s, d] of hook) if (Math.floor(at) === b) sitarNote(s + 12 > 19 ? s : s + 12, t + (at - b) * spb, 0.1 * N, Math.min(0.4, d * spb));
}
// keep the music written a little ahead of the clock, so a slow frame never bends the beat
function bandRun(now, P) {
  if (band.t < now - 0.3) { band.t = now + 0.1; band.tanT = Math.max(band.tanT, now + 0.1); }   // just started, or back from a hidden tab
  while (band.t < now + 0.4) band.t += bandBeat(band.t, P);
  if (P.lead === 'beats') return;
  if (band.tanT < now - 0.3) band.tanT = now + 0.1;
  while (band.tanT < now + 0.4) {   // the tanpura: Pa, Sa, Sa, and the low Sa, over and over
    const s = [-5, 0, 0, -12][band.tan % 4];
    if (!band.quiet) play('tanpura', band.tanT, { v: (s === -12 ? 0.085 : 0.06) * band.level, rate: Math.pow(2, (s + 12) / 12), rev: 0.5, bus: 'music', pan: [-0.35, 0.1, 0.3, 0][band.tan % 4], cut: 2600 });
    band.tanT += band.tan % 4 === 3 ? 1.75 : 1.2; band.tan++;
  }
}
// what suits this place and hour
function bandPlan(w) {
  const S = w >= 3 ? SITES[w - 3] : null, h = env.hour, night = env.night > 0.6, south = S && (S.j === 11 || S.j === 2 || /Hampi|Meenakshi|Charminar|Kerala|Varkala/.test(S.name)), desert = S && /Hawa|Jaisalmer|Rann/.test(S.name), high = S ? /Pangong|Spiti|Darjeeling/.test(S.name) : w === 1;
  const raag = env.rain > 0.3 ? 'Miyan ki Malhar' : night ? 'Darbari Kanada' : h >= 4.5 && h < 7 ? 'Bhairav' : w === 2 ? 'Yaman' : south ? 'Hamsadhwani' : desert ? 'Maand' : w <= 1 || high ? 'Bhupali' : 'Desh';
  const lead = night || w === 0 ? 'flute' : high ? 'santoor' : S && !south && !desert && S.i % 3 === 0 ? 'flute' : 'sitar';
  return { raag, lead, bpm: night ? 56 : lead === 'flute' ? 66 : 76, tala: night ? '' : 'keherwa' };
}

// ---- the world around you ----
function animalCall(shape, at) {        // on a good photo, and now and then by itself: at is the voice it has in the world
  const c = audio.ctx; if (!c || !audio.on) return;
  const t = c.currentTime + 0.01, o = { bus: 'world', rev: 0.5, hold: 1, at };
  if (shape === 0) { tone([[0, 75], [0.4, 120], [1.5, 60]], t, 1.6, 0.2, 'sawtooth', { ...o, cut: 420 }); noiseHit(t, 1.4, 0.12, 500, 180, 'lowpass', { bus: 'world', rise: 0.25, at }); }                 // a roar
  else if (shape === 1) { tone([[0, 380], [0.25, 620], [0.6, 680], [1.1, 450]], t, 1.1, 0.05, 'sawtooth', { ...o, cut: 1500 }); tone([[0, 190], [0.3, 310], [1.1, 220]], t, 1.1, 0.05, 'triangle', o); }  // a trumpet
  else if (shape === 5) [0, 0.62].forEach(d => tone([[0, 620], [0.18, 1050], [0.45, 700]], t + d, 0.5, 0.05, 'triangle', o));                                                                            // may-aw
  else if (shape === 4) for (let i = 0; i < 4; i++) tone([[0, 420 + i * 25], [0.1, 340]], t + i * 0.17, 0.13, 0.04, 'triangle', o);                                                                       // geese-like honks
  else if (shape === 3) tone([[0, 130], [0.5, 170], [1.1, 95]], t, 1.2, 0.12, 'sawtooth', { ...o, cut: 480 });                                                                                          // a camel's groan
  else tone([[0, 900], [0.12, 1300], [0.3, 800]], t, 0.35, 0.04, 'triangle', o);
}
function shankh(t, at) {                 // the conch at aarti: one long swell
  for (const [k, v] of [[1, 0.07], [2, 0.03], [3, 0.016]]) { const f = midi(SA - 5) * k, c = audio.ctx, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f * 0.94, t); o.frequency.setTargetAtTime(f, t, 0.25);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 1); g.gain.setValueAtTime(v, t + 2.4); g.gain.linearRampToValueAtTime(0, t + 3.6); o.connect(g).connect(at.in); o.start(t); o.stop(t + 3.7); }
}
// birds: each call a little melody of slides, [start, [[seconds, Hz], ...], length]. The hills have the cuckoo, the barbet and
// the whistling thrush; the plains and the south have the koel and the bulbul
const BIRDS = {
  cuckoo: () => [[0, [[0, 690], [0.16, 660]], 0.2], [0.34, [[0, 560], [0.22, 540]], 0.28]],
  barbet: () => Array.from({ length: 5 }, (_, i) => [i * 0.42, [[0, 880], [0.05, 1010], [0.16, 960]], 0.18]),
  thrush: () => { const o = []; let t = 0; for (let i = 0; i < 6; i++) { const f = midi(SA + 24 + SCALE[(Math.random() * 7) | 0]), d = 0.12 + Math.random() * 0.22; o.push([t, [[0, f * 0.96], [d * 0.5, f], [d, f * (Math.random() < 0.3 ? 1.12 : 1)]], d]); t += d + 0.05 + Math.random() * 0.12; } return o; },
  koel: () => Array.from({ length: 4 }, (_, i) => [i * 0.95, [[0, 640 + i * 50], [0.2, 760 + i * 70], [0.5, 1080 + i * 80]], 0.55]),
  bulbul: () => [[0, [[0, 1700], [0.08, 2100]], 0.1], [0.14, [[0, 2200], [0.1, 1750]], 0.12], [0.32, [[0, 1800], [0.07, 2000], [0.16, 1500]], 0.18]],
};
// a tame animal's own voice: 0 cow, 1 goat, 2 dog, 3 yak, 4 sheep, 5 monkey, 6 camel
function beastCall(kind, t, at) {
  const o = { at, hold: 1 }, p = 0.92 + Math.random() * 0.16, T = (f, d, dur, v, type, cut) => tone(f.map(q => [q[0], q[1] * p]), t + d, dur, v, type, { ...o, cut });
  if (kind === 0) { T([[0, 130], [0.35, 175], [1.3, 150]], 0, 1.4, 0.08, 'sawtooth', 620); T([[0, 260], [0.35, 350], [1.3, 300]], 0, 1.4, 0.025, 'triangle', 1200); }
  else if (kind === 1 || kind === 4) for (let i = 0; i < 6; i++) T([[0, kind === 1 ? 470 : 330], [0.08, (kind === 1 ? 430 : 300) - i * 6]], i * 0.095, 0.1, 0.07 - i * 0.006, 'sawtooth', 1500);   // the shake in a bleat
  else if (kind === 2) for (let i = 0; i < 2 + (Math.random() * 3 | 0); i++) { T([[0, 420], [0.04, 620], [0.13, 300]], i * 0.34, 0.15, 0.12, 'sawtooth', 1500); noiseHit(t + i * 0.34, 0.12, 0.05, 1200, 500, 'bandpass', { at }); }
  else if (kind === 3) T([[0, 75], [0.2, 95], [0.6, 68]], 0, 0.7, 0.12, 'sawtooth', 340);
  else if (kind === 5) for (let i = 0; i < 4; i++) T([[0, 900], [0.05, 1300], [0.1, 950]], i * 0.13, 0.11, 0.04, 'triangle', 2600);
  else animalCall(3, at);
}
function birdSing(t, w, far) {
  const hills = w <= 1 || /Darjeeling|Root|Spiti/.test((SITES[w - 3] || {}).name || ''), L = hills ? ['cuckoo', 'barbet', 'thrush', 'thrush', 'bulbul'] : ['koel', 'bulbul', 'bulbul', 'thrush'], k = L[(Math.random() * L.length) | 0], a = Math.random() * 6.283, r = 18 + Math.random() * 55, x = space.ear.x + Math.cos(a) * r, z = space.ear.z + Math.sin(a) * r;
  const at = spaceVoice(x, drawnHeight(x, z) + 5 + Math.random() * 7, z, 5, { ref: 30, max: 320, rev: 1 }); if (!at) return;   // it sits in a tree near you and stays there as you turn
  for (const [q, f, d] of BIRDS[k]()) tone(f, t + q, d, (0.024 + Math.random() * 0.006) * far, 'sine', { at, hold: 1 });
}
// one engine at a time: a loop whose speed and level follow the machine
function engine(name, rate, vol, cut) {
  const c = audio.ctx, t = c.currentTime; let E = mus.eng;
  if (E && E.name !== name) { E.g.gain.setTargetAtTime(0, t, 0.15); E.s.stop(t + 1); E = mus.eng = null; }
  if (!name) return;
  if (!E) { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = smp(name); s.loop = true; f.type = 'lowpass'; g.gain.value = 0; s.connect(f).connect(g).connect(audio.bus.fx); s.start(); E = mus.eng = { name, s, f, g }; }
  E.s.playbackRate.setTargetAtTime(rate, t, 0.12); E.f.frequency.setTargetAtTime(cut, t, 0.15); E.g.gain.setTargetAtTime(vol, t, 0.2);
}
function engineFor(g) {
  if (ride.on) { if (ride.kind === HUB.HELI) return engine('heli', 1, 0.09, 420); if (ride.kind === HUB.AIR) return engine('pink', 0.5, 0.12, 330); return engine(''); }
  if (g.state !== 'vehicle') return engine('');
  const v = Math.abs(g.vspd || 0);
  if (g.veh === VEH.HELI) return engine('heli', 1 + Math.min(0.15, v * 0.003), 0.11, 450);
  if (g.veh === VEH.BIKE) return engine('moto', 0.75 + Math.min(1.5, v * 0.055), 0.05 + Math.min(0.05, v * 0.002), 420 + v * 22);
  if (g.veh === VEH.BOAT && !g.craft) return engine('moto', 1.1 + Math.min(1.3, v * 0.05), 0.05 + Math.min(0.05, v * 0.002), 330 + v * 12);
  if (g.veh === VEH.TRAIN) return engine(v > 0.3 ? 'chuff' : '', Math.max(0.3, Math.min(2.2, v * 0.28)), 0.12, 900);
  if (g.veh === VEH.PLANE || g.veh === VEH.JET) return engine('pink', 0.45 + Math.min(0.5, v * 0.003), 0.1 + Math.min(0.08, v * 0.001), 300 + Math.min(500, v * 3));
  engine('');
}
function audioScene(g, dt) {
  const c = audio.ctx; if (!c || !audio.on) return;
  const L = loopsGet(), t = c.currentTime;
  if (typeof flow === 'undefined' || flow.mode !== 'flight' || !flow.endless) {   // a menu, or a mission: let the last scene die away
    for (const k of ['rain', 'cricket']) L[k].g.gain.setTargetAtTime(0, t, 0.6);
    engine(''); spaceStep(dt); return;
  }
  const w = worldOf(g.px, g.pz), S = w >= 3 ? SITES[w - 3] : null, agl = Math.max(0, g.py - 1.2 - drawnHeight(g.px, g.pz)), near = Math.max(0, 1 - agl / 160);
  L.rain.g.gain.setTargetAtTime(env.rain * 0.075, t, 0.8);
  L.cricket.g.gain.setTargetAtTime(env.night > 0.5 && env.rain < 0.3 ? 0.035 * near : 0, t, 1.2);
  engineFor(g);
  // music: the region's, or the radio's (radio.js)
  const danger = storm.warnLevel ? 0.55 : 1, talk = radio.st && radio.lineT > 2 ? 0.35 : 1;
  band.level += ((g.state === 'vehicle' ? 0.75 : 1) * danger * talk - band.level) * Math.min(1, dt * 1.5);
  if (radio.st) radioStep(g, dt, t); else if (mus.on) bandRun(t, bandPlan(w));
  // birds by day, when you are near the ground
  mus.amb -= dt;
  if (mus.amb <= 0) {
    mus.amb = 3.5 + Math.random() * 8;
    if (env.night < 0.4 && near > 0.1 && env.rain < 0.4 && !(S && /Pangong|Rann/.test(S.name))) birdSing(t + 0.05, w, near);
    if (people.active && Math.random() < 0.6) for (let i = 0; i < AN_N; i++) if (an.alive[i] && (an.kind[i] < 2 || an.kind[i] === 3 || an.kind[i] === 6)) {   // the bell round a grazing animal's neck
      const d = Math.hypot(an.x[i] - g.px, an.z[i] - g.pz) + agl; if (d > 70) continue;
      const at = spaceVoice(an.x[i], drawnHeight(an.x[i], an.z[i]) + 1, an.z[i], 3, { ref: 9, max: 110, rev: 0.5 }); if (!at) break;
      for (let j = 0, q = t; j < 3; j++, q += 0.25 + Math.random() * 0.4) play('cowbell', q, { v: 0.085, rate: 0.9 + (i % 8) * 0.03, at }); break;
    }
  }
  // your own footsteps: earth, stone or wood, and snow
  if (g.state === 'walking') { const n = Math.floor(g.walkPhase / Math.PI); if (n !== mus.step) { mus.step = n; const alt = g.py - altOffset(g.px, g.pz); if (Math.abs(g.walkV) > 0.3 && !(g.air > 0)) play(g.onGnd === false ? 'step2' : alt > 4300 ? 'step3' : 'step1', t, { v: (g.walkV > 4 ? 0.17 : 0.11) * (0.8 + Math.random() * 0.4), rate: 0.88 + Math.random() * 0.24, pan: n % 2 ? 0.12 : -0.12 }); } }
  // temple bells near holy places, the shankh and hand bells at the Ganga aarti
  mus.bellT -= dt;
  if (mus.bellT <= 0) {
    const ax = w === 2 && aartiTime() ? dashashwamedh() : NaN, B = bellsAt(g.px, g.pz, darshan.fade);
    if (Math.hypot(g.px - ax, g.pz) < 2200) { mus.bellT = 9; const at = spaceVoice(ax, drawnHeight(ax, 0) + 3, 0, 9, { ref: 160, max: 2500, size: 12, rev: 0.3 }); if (at) { shankh(t + 0.05, at); for (let i = 0; i < 10; i++) play('ghanti', t + 4 + i * 0.4, { v: 0.07, at }); } }
    else if (B.length) {   // the nearest temple mostly, sometimes one further off
      const p = B[Math.random() < 0.7 ? 0 : (Math.random() * B.length) | 0], at = spaceVoice(p[0], p[1], p[2], 8, { ref: 150, max: 3200, size: 4, rev: 0.45 });
      mus.bellT = 12 + Math.random() * 20; if (at) play('bell', t, { v: 0.15, rate: 0.94 + ((Math.abs(p[0] + p[2]) | 0) % 5) * 0.03, at });   // every temple's bell has its own pitch
    }
  }
  // the train: clack-clack over the rail joints, faster with speed
  if (yj.on && yj.mode === JM.TRAIN && yj.v > 1) {
    mus.clack -= dt * yj.v / 22;
    if (mus.clack <= 0) { mus.clack = 1; for (const q of [0, 0.13]) { play('ke', t + q, { v: 0.16, rate: 1.2 - q, rev: 0.1 }); play('step2', t + q, { v: 0.08, rate: 0.7 }); } }
  }
  placeSounds(g, dt, t, w, S, agl);
  // festivals: dhol at Holi and Durga Puja, crackers at Diwali
  if (bh.place >= 0) {
    const P = PLACES[bh.place], d = Math.hypot(P.x - g.px, P.z - g.pz), f = d < 1200 ? 1 : 0;
    mus.drum -= dt; if (f && !(mus.band && mus.band.end > t + 2 && Math.hypot(mus.band.x - P.x, mus.band.z - P.z) < 1)) mus.band = spaceVoice(P.x, terrainHeight(P.x, P.z) + 3, P.z, 30, { ref: 110, max: 1300, size: 14, rev: 0.6 });
    if (f && mus.band && (bh.fest === 1 || bh.fest === 3) && mus.drum <= 0) { const q = mus.dn = ((mus.dn || 0) + 1) % 8; mus.drum = 0.27; if (q % 2 === 0 || q === 3) play('dhol', t, { v: 0.26, at: mus.band }); if (q % 2 || q === 6) play('tilli', t, { v: 0.12, at: mus.band }); }
    if (f && bh.fest === 0 && env.night > 0.15 && Math.random() < dt * 0.5) { const a = Math.random() * 6.283, r = 40 + Math.random() * 160, at = spaceVoice(P.x + Math.cos(a) * r, terrainHeight(P.x, P.z) + 60, P.z + Math.sin(a) * r, 2.5, { ref: 220, max: 2500, rev: 1 }); if (at) play('thunder', t, { v: 0.16, rate: 3.5 + Math.random() * 2, at }); }
  }
  spaceStep(dt);
}
// everything else with a place of its own: water, machines and living things
const WATER = ['bandpass', 620, 0.45], FALL = ['lowpass', 1500, 0.3], SURF = ['lowpass', 650, 0.3];
function placeSounds(g, dt, t, w, S, agl) {
  const gap = (x, y, z) => Math.hypot(x - g.px, y - g.py, z - g.pz), E = space;
  // machines first: they are the ones that move
  if (shuttle.on && gap(shuttle.px, shuttle.py, shuttle.pz) < 2600) spaceLoop('shuttle', 'heli', shuttle.px, shuttle.py, shuttle.pz, { bus: 'fx', vol: 0.3, ref: 120, max: 2600, rev: 0.12, shape: ['lowpass', 900, 0.3] });
  if (crew.on && crew.mode === 'ai' && crew.vspd > 0.5) { const d = gap(crew.px, crew.py, crew.pz); if (d < 450) spaceLoop('jeep', 'moto', crew.px, crew.py, crew.pz, { bus: 'fx', vol: 0.12, rate: 0.5 + Math.min(0.5, crew.vspd * 0.025), ref: 14, max: 450, size: 2, rev: 0.25, shape: ['lowpass', 520, 0.3] }); }
  if (S && S.m === 19 && toyTrain.on) {   // Darjeeling's toy train, and its whistle
    const q = toyTrain, d = gap(q.x, q.y, q.z); if (d < 1500) spaceLoop('toy', 'chuff', q.x, q.y, q.z, { bus: 'fx', vol: 0.12, rate: 0.8, ref: 30, max: 1500, size: 2, rev: 0.1, shape: ['lowpass', 1400, 0.3] });
    E.hootT -= dt; if (E.hootT <= 0) { E.hootT = 25 + Math.random() * 30; const at = spaceVoice(q.x, q.y + 2, q.z, 4, { bus: 'fx', ref: 120, max: 2500, rev: 0.9 }); if (at) for (const [s, d] of [[0, 0.5], [0.7, 1.3]]) for (const f of [620, 780]) tone([[0, f * 0.96], [0.1, f]], t + s, d, 0.05, 'triangle', { at, hold: 1 }); }
  }
  // water: looked for a few times a second
  E.srcT -= dt; if (E.srcT <= 0) { E.srcT = 0.35; E.river = streamAt(g.px, g.pz, w); E.falls = fallsAt(g.px, g.pz, w); }
  E.falls.forEach(f => spaceLoop('fall' + Math.round(f[0]) + ',' + Math.round(f[2]), 'pink', f[0], f[1], f[2], { vol: f[3], rate: 0.9, ref: f[5], max: f[4], size: 9, still: 1, rev: 0.2, shape: FALL }));
  if (E.river) { const R = E.river, d = Math.hypot(R[0] - g.px, R[2] - g.pz), k = Math.max(0, d - R[3]) / Math.max(1, d); spaceLoop('river', 'pink', g.px + (R[0] - g.px) * k, R[1], g.pz + (R[2] - g.pz) * k, { vol: 0.24, rate: 1.1, ref: 18, max: 260, size: 9, still: 1, rev: 0.12, shape: WATER }); }   // its near bank
  if (S && S.p[2][1] !== NONE) { const x = S.cx + S.p[2][1]; if (Math.abs(x - g.px) < 1600) spaceLoop('sea', 'pink', x, drawnHeight(x, g.pz) + 1, g.pz, { vol: 0.2 * (Math.pow(0.5 + 0.5 * Math.sin(t * 0.62), 2) * 0.8 + 0.2), rate: 0.8, ref: 110, max: 1600, size: 60, still: 1, rev: 0.15, shape: SURF }); }   // a wave about every ten seconds
  // animals speak up now and then, from where they stand
  E.callT -= dt;
  if (E.callT <= 0 && agl < 120) {
    E.callT = 5 + Math.random() * 9; let i = -1, n = 0;
    if (people.active && env.night < 0.7) for (let q = 0; q < AN_N; q++) if (an.alive[q] && Math.hypot(an.x[q] - g.px, an.z[q] - g.pz) < 130 && Math.random() * ++n < 1) i = q;   // any one of those in earshot
    if (i >= 0) { const at = spaceVoice(an.x[i], drawnHeight(an.x[i], an.z[i]) + 1, an.z[i], 3, { ref: 13, max: 200, rev: 0.5 }); if (at) beastCall(an.kind[i], t + 0.05, at); }
    else for (let a = 0; a < WILD.length; a++) { const q = a * WN + ((Math.random() * WN) | 0), d = Math.hypot(bh.wx[q] - g.px, bh.wz[q] - g.pz); if (d < 500) { E.callT += 8; const at = spaceVoice(bh.wx[q], drawnHeight(bh.wx[q], bh.wz[q]) + 1.5, bh.wz[q], 3, { ref: 45, max: 700, rev: 0.6 }); if (at) animalCall(WILD[a][3], at); break; } }
  }
  // an eagle nearby cries: you hear it before you see it
  E.cryT -= dt;
  if (E.cryT <= 0) { E.cryT = 3; for (let e = 0; e < run.ex.length; e++) if (run.ealive[e] && gap(run.ex[e], run.ey[e], run.ez[e]) < 420) { E.cryT = 9 + Math.random() * 9; const at = spaceVoice(run.ex[e], run.ey[e], run.ez[e], 2.5, { ref: 70, max: 600, rev: 0.9 }); if (at) for (let i = 0; i < 3; i++) tone([[0, 1900], [0.06, 2500], [0.3, 1700]], t + i * 0.34, 0.32, 0.028, 'triangle', { at, hold: 1 }); break; } }
  // another pilot's vario, beeping in the climb: where the lift is
  E.beepT -= dt;
  if (E.beepT <= 0 && audio.varioVol && w === 0) { E.beepT = 0.55; let p = null, b = 190; for (const q of ai.list) if (q.state === 'climb') { const d = gap(q.x, q.y, q.z); if (d < b) { b = d; p = q; } } if (p) { const at = spaceVoice(p.x, p.y, p.z, 0.4, { bus: 'fx', open: 1, ref: 16, max: 220, rev: 0.2 }); if (at) tone(690, t, 0.14, 0.035 * audio.varioVol, 'sine', { at, hold: 1 }); } }
}
