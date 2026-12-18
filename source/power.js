// ---- a cool phone: how often the picture is drawn, which ground is worked out, and silence when nobody is listening ----
// A phone's screen may ask for 120 pictures a second. This game looks right at 40, and every picture not drawn is heat not
// made: on a touch device Auto and Sharp draw every third one at 120 Hz, every second at 90 and 60. Smooth takes them all.
const pace = { hz: 60, gaps: [], at: 0, last: 0, n: 1, menu: false, ease: 0 };
const PACE = { play: 40, saver: 30, title: 20, still: 12 };
// the screen's own rate, from the quickest quarter of the gaps between its calls (the slow ones are our own work)
function paceGap(now) {
  const d = now - pace.at; pace.at = now; if (!(d > 0.002 && d < 0.1)) return;
  pace.gaps.push(d); if (pace.gaps.length < 40) return;
  pace.hz = Math.max(24, Math.min(240, 1 / pace.gaps.sort((a, b) => a - b)[10])); pace.gaps = [];
}
// draw one picture in how many: whole steps of the screen, so the motion stays even
function paceEvery(hz, gfx, mode, touch, ease) {
  const menu = mode === 'title' ? PACE.title : mode === 'pause' || mode === 'debrief' ? PACE.still : 0;
  const want = touch && menu ? menu : gfx === 'saver' ? PACE.saver : touch && gfx !== 'smooth' ? PACE.play : 0;
  const n = want ? Math.max(1, Math.round(hz / want)) : 1;
  return ease && !menu && hz / (n + 1) > 29 ? n + 1 : n;   // the phone is warm and cannot keep up: one step down, never under 30
}
function paceDue(now, gfx, mode, touch) {   // seconds
  paceGap(now); pace.menu = touch && (mode === 'title' || mode === 'pause' || mode === 'debrief');
  pace.n = paceEvery(pace.hz, gfx, mode, touch, pace.ease);
  if (now >= pace.last && now - pace.last < (pace.n - 0.5) / pace.hz) return false;
  pace.last = now; return true;
}

// ---- the ground in tiles: each ring of it (game.js RINGS) is 16 x 16 tiles, and only those the camera can see are worked
// out. m: the view matrix, (ox, oz): the ring's middle, half: half its width, inner: [x, z, half] of the finer ring that
// covers its middle. out: [first tile, how many, ...] in runs along each row. A tile reaches from the sea bed to the peaks ----
const TILES = 16;
function tileIndex(N) {   // the corners of an N x N grid of cells, tile by tile
  const s = N / TILES, I = new Uint32Array(N * N * 6); let t = 0;
  for (let tj = 0; tj < TILES; tj++) for (let ti = 0; ti < TILES; ti++) for (let j = tj * s; j < (tj + 1) * s; j++) for (let i = ti * s; i < (ti + 1) * s; i++) {
    const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; I[t++] = a; I[t++] = c; I[t++] = b; I[t++] = b; I[t++] = c; I[t++] = d;
  }
  return I;
}
const tileP = new Float64Array(16);
function tilesSeen(m, ox, oz, half, inner, out) {
  for (let k = 0; k < 4; k++) {   // left, right, bottom, top of the picture
    const r = k >> 1, s = k & 1 ? -1 : 1; for (let c = 0; c < 4; c++) tileP[k * 4 + c] = m[c * 4 + 3] + s * m[c * 4 + r];
  }
  const lo = -700 - half * 0.02, hi = 9500, w = half * 2 / TILES, pad = 4; let n = 0;
  for (let j = 0; j < TILES; j++) {
    const z0 = oz - half + j * w - pad, z1 = z0 + w + 2 * pad; let open = false;
    for (let i = 0; i < TILES; i++) {
      const x0 = ox - half + i * w - pad, x1 = x0 + w + 2 * pad;
      let see = !(inner && x0 > inner[0] - inner[2] && x1 < inner[0] + inner[2] && z0 > inner[1] - inner[2] && z1 < inner[1] + inner[2]);
      for (let k = 0; see && k < 16; k += 4) if (tileP[k] * (tileP[k] > 0 ? x1 : x0) + tileP[k + 1] * (tileP[k + 1] > 0 ? hi : lo) + tileP[k + 2] * (tileP[k + 2] > 0 ? z1 : z0) + tileP[k + 3] < 0) see = false;
      if (see) { if (open) out[n - 1]++; else { out[n++] = j * TILES + i; out[n++] = 1; open = true; } } else open = false;
    }
  }
  return n;
}

// ---- sound: a muted game, or one you have switched away from, lets the phone's sound chip sleep ----
function audioRest() {
  const c = audio.ctx; if (!c || typeof c.close !== 'function') return;   // (tests and recordings draw their sound elsewhere)
  const want = audio.on && !document.hidden;
  if (want ? c.state !== 'running' : c.state === 'running') { const p = want ? c.resume() : c.suspend(); if (p && p.catch) p.catch(() => { }); }
}
if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('visibilitychange', audioRest);
