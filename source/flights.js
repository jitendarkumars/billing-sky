// ---- the flight recorder: every flight on the wing is kept as a track, one fix a second ----
// A fix is the clock, the position, the heading and the bank. A finished flight goes to the phone's Flights app (kept on
// this device, never uploaded), where it can be replayed (replay.js) or exported as an IGC file, the open flight-log
// format pilots' tools read. An exported file says plainly that it is a simulated flight, carries no security record,
// and is never made for the home ground (the real land round your home). DOM-free: the tests run it in node.
const FLOG_V = 1;
const FLOG_MAX = 7200;          // two hours of fixes; a longer flight keeps every second fix from then on
const FLOG_MIN = 30;            // seconds: anything shorter is a hop, not a flight
const FLOG_JUMP = 4000;         // metres in one fix: a fast travel or a respawn ends the track there
const FLOG_K = 6;               // floats per fix: t, x, y, z, heading, bank
const flog = { on: false, t: 0, acc: 0, n: 0, step: 1, buf: new Float32Array(FLOG_MAX * FLOG_K), meta: null, out: [], off: 0 };

// real places, for the India map and for laying a track on the real map (lat, lon)
const PLACE_LL = {
  'Billing': [32.06, 76.72], 'Bir': [32.03, 76.70], 'Manali': [32.24, 77.19], 'Solang Valley': [32.32, 77.16], 'Rohtang La': [32.37, 77.25],
  'Chandra Taal': [32.48, 77.62], 'Kaza': [32.23, 78.07], 'Key Monastery': [32.30, 78.01], 'Leh': [34.15, 77.58], 'Pangong Tso': [33.76, 78.67], 'Hadimba Devi Temple': [32.25, 77.18], 'Vashisht': [32.26, 77.19], 'Kunzum La': [32.40, 77.64], 'Leh Palace': [34.17, 77.58],
  'Rishikesh': [30.09, 78.27], 'Ram Jhula': [30.12, 78.31], 'Laxman Jhula': [30.13, 78.33], 'Shivpuri': [30.14, 78.39], 'Gaurikund': [30.65, 79.03], 'Mana': [30.77, 79.50], 'Valley of Flowers': [30.73, 79.62], 'Hemkund Sahib': [30.70, 79.62], 'Kala Patthar': [28.00, 86.83], 'Devprayag': [30.15, 78.60], 'Kedarnath': [30.73, 79.07], 'Badrinath': [30.74, 79.49], 'Mansarovar': [30.67, 81.47],
  'Mount Kailash': [31.07, 81.31], 'Everest Base Camp': [28.00, 86.86], 'Mount Everest': [27.99, 86.93],
  'Kashi Vishwanath': [25.311, 83.011], 'Dashashwamedh Ghat': [25.307, 83.011], 'Assi Ghat': [25.289, 83.006], 'Sarnath': [25.381, 83.024], 'Ramnagar Fort': [25.270, 83.025],
  'Ellora Caves': [20.025, 75.18],
};
const FLOG_MLAT = 110574;                      // metres per degree of latitude
const flogMLon = lat => 111320 * Math.cos(lat * Math.PI / 180);

// what kind of flight this is, for the list and the file: the modes that fly the real wing say so themselves
function flogKind(gp) {
  if (typeof tandem !== 'undefined' && tandem.on) return 'tandem';
  if (typeof school !== 'undefined' && school.on) return 'school';
  if (typeof hike !== 'undefined' && hike.on) return 'hike';
  if (xc.on || xc.phase === 'goal') return 'xc';
  return gp.arcade ? 'free' : 'real';
}
const FLOG_KINDS = { free: ['🪂', 'Free flight'], real: ['🪂', 'Real wing'], xc: ['🏁', 'XC task'], tandem: ['👥', 'Tandem'], school: ['🎓', 'Lesson'], hike: ['🏕', 'Hike & fly'] };

// ctx: { now (wall clock ms), hour, wx, s (season), wing, place }
function flogBegin(gp, ctx) {
  flog.on = true; flog.t = 0; flog.acc = 0; flog.n = 0; flog.step = 1; flog.off = 0;
  flog.meta = { v: FLOG_V, at: ctx.now, w: worldOf(gp.px, gp.pz), kind: flogKind(gp), hour: ctx.hour, wx: ctx.wx, s: ctx.s, wing: ctx.wing | 0,
    from: ctx.place || '', to: '', end: '', vs: 0, ev: [], xcT0: -1, xcDay: xc.task ? xc.task.day : -1, xcMs: 0, pax: typeof tandem !== 'undefined' && tandem.on && tandem.pax ? tandem.pax.name : '' };
  flogFix(gp);
}
function flogFix(gp) {
  if (flog.n >= FLOG_MAX) {   // full: keep every second fix and record half as often from now on
    const B = flog.buf; let j = 0;
    for (let i = 0; i < flog.n; i += 2, j++) for (let k = 0; k < FLOG_K; k++) B[j * FLOG_K + k] = B[i * FLOG_K + k];
    flog.n = j; flog.step *= 2;
  }
  const o = flog.n * FLOG_K, B = flog.buf;
  B[o] = flog.t; B[o + 1] = gp.px; B[o + 2] = gp.py; B[o + 3] = gp.pz;
  B[o + 4] = Math.atan2(Math.sin(gp.heading), Math.cos(gp.heading)); B[o + 5] = gp.state === 'flying' ? gp.roll : 0;
  flog.n++;
}
// a moment worth a line in the list and the file (a turnpoint, a collapse, a passenger's verdict)
function flogMark(text) { if (flog.on && flog.meta.ev.length < 40) flog.meta.ev.push([Math.round(flog.t), String(text).slice(0, 60)]); }

// every frame in free flight. Starts as you take off; ends a moment after you are down, or when the track jumps.
// Returns the finished flight (or null): { meta, fix: Float32Array of n * FLOG_K }
function flogStep(gp, dt, ctx) {
  const flying = gp.state === 'flying';
  if (!flog.on) { if (flying) flogBegin(gp, typeof ctx === 'function' ? ctx() : ctx); return null; }
  flog.t += dt;
  const M = flog.meta;
  if (xc.on && xc.idx > 0 && M.xcT0 < 0) M.xcT0 = flog.t - xc.t / 1000;   // the race clock started this long into the flight
  if (xc.result && xc.result.day === M.xcDay && xc.result.ms && !M.xcMs) M.xcMs = xc.result.ms;
  const o = (flog.n - 1) * FLOG_K, B = flog.buf;
  const jump = Math.hypot(gp.px - B[o + 1], gp.pz - B[o + 3]) > FLOG_JUMP || worldOf(gp.px, gp.pz) !== M.w;
  if (jump) return flogEnd('cut', 0);
  if (!flying) {
    flog.off += dt;
    if (gp.state === 'landed' || gp.state === 'crashed') { flogFix(gp); return flogEnd(gp.state, gp.landVS || 0); }
    if (flog.off > 1.5 && gp.state !== 'tree') { flogFix(gp); return flogEnd(gp.state === 'walking' ? 'landed' : gp.state, 0); }   // down under the reserve, or off on foot
    return null;
  }
  flog.off = 0; flog.acc += dt;
  if (flog.acc >= flog.step) { flog.acc -= flog.step; flogFix(gp); }
  return null;
}
function flogEnd(why, vs) {
  if (!flog.on) return null;
  flog.on = false;
  const M = flog.meta, n = flog.n;
  if (flog.t < FLOG_MIN || n < 4) return null;
  M.end = why; M.vs = Math.round(vs * 100) / 100; M.dur = Math.round(flog.t);
  const fix = flog.buf.slice(0, n * FLOG_K);
  Object.assign(M, flogStats(fix, M.w));
  return { meta: M, fix };
}
function flogCancel() { flog.on = false; }

// distance along the track, highest point (real metres above the sea), height gained, best 20-second climb, top speed
function flogStats(F, w) {
  const n = F.length / FLOG_K;
  let km = 0, top = -1e9, low = 1e9, climb = 0, vmax = 0;
  const off = typeof altOffset === 'function' ? altOffset(F[1], F[3]) : 0;
  for (let i = 0; i < n; i++) {
    const o = i * FLOG_K, y = F[o + 2] - off;
    if (y > top) top = y; if (y < low) low = y;
    if (i) { const d = Math.hypot(F[o + 1] - F[o + 1 - FLOG_K], F[o + 3] - F[o + 3 - FLOG_K]), dt = F[o] - F[o - FLOG_K]; km += d; if (dt > 0) vmax = Math.max(vmax, d / dt); }
    for (let j = i + 1; j < n; j++) {   // the best climb over at least 20 s
      const q = j * FLOG_K, dt = F[q] - F[o]; if (dt < 20) continue;
      climb = Math.max(climb, (F[q + 2] - F[o + 2]) / dt); break;
    }
  }
  return { km: Math.round(km) / 1000, top: Math.round(top), gain: Math.round(top - (F[2] - off)), climb: Math.round(climb * 10) / 10, vmax: Math.round(vmax * 3.6) };
}

// ---- keeping a track small: whole decimetres and centiradians as 16-bit steps from the fix before, in base64 ----
function flogPack(F) {
  const n = F.length / FLOG_K, a = new Int16Array(n * FLOG_K);
  const q = [0, 0, 0, 0]; let tq = 0;
  for (let i = 0; i < n; i++) {
    const o = i * FLOG_K, t = Math.round(F[o] * 10), x = Math.round(F[o + 1] * 10), y = Math.round(F[o + 2] * 10), z = Math.round(F[o + 3] * 10);
    const c = v => Math.max(-32767, Math.min(32767, v));
    if (i === 0) { a[0] = 0; a[1] = a[2] = a[3] = 0; } else { a[o] = c(t - tq); a[o + 1] = c(x - q[0]); a[o + 2] = c(y - q[1]); a[o + 3] = c(z - q[2]); }
    a[o + 4] = Math.round(F[o + 4] * 100); a[o + 5] = Math.round(Math.max(-3, Math.min(3, F[o + 5])) * 100);
    // accumulate what was written, not what was asked: rounding never drifts along a long track
    tq = i === 0 ? t : tq + a[o]; q[0] = i === 0 ? x : q[0] + a[o + 1]; q[1] = i === 0 ? y : q[1] + a[o + 2]; q[2] = i === 0 ? z : q[2] + a[o + 3];
  }
  const b = new Uint8Array(a.buffer); let s = '';
  for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192));
  return { x0: Math.round(F[1] * 10) / 10, y0: Math.round(F[2] * 10) / 10, z0: Math.round(F[3] * 10) / 10, t0: Math.round(F[0] * 10) / 10, n, d: btoa(s) };
}
// the race so far, for a ghost other pilots can fly against: the fixes from just before the race clock started, every
// second one when there are many (a ghost is drawn between fixes, so it still flies smoothly). null if there is no race
function flogRun(maxN) {
  const M = flog.meta; maxN = maxN || 3000;
  if (!flog.on || !M || M.xcT0 < 0 || flog.n < 10) return null;
  let i0 = 0; while (i0 < flog.n - 1 && flog.buf[(i0 + 1) * FLOG_K] <= M.xcT0 - 2) i0++;
  const n = flog.n - i0, step = Math.ceil(n / maxN), m = Math.ceil(n / step), F = new Float32Array(m * FLOG_K);
  for (let j = 0; j < m; j++) { const i = Math.min(flog.n - 1, i0 + j * step); for (let k = 0; k < FLOG_K; k++) F[j * FLOG_K + k] = flog.buf[i * FLOG_K + k]; }
  if (m < 10) return null;
  return { t0: Math.round(M.xcT0 * 10) / 10, track: flogPack(F) };
}
function flogUnpack(P) {
  const s = atob(P.d), b = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
  const a = new Int16Array(b.buffer), n = P.n, F = new Float32Array(n * FLOG_K);
  if (a.length < n * FLOG_K) return null;
  let t = Math.round(P.t0 * 10), x = Math.round(P.x0 * 10), y = Math.round(P.y0 * 10), z = Math.round(P.z0 * 10);
  for (let i = 0; i < n; i++) {
    const o = i * FLOG_K;
    if (i) { t += a[o]; x += a[o + 1]; y += a[o + 2]; z += a[o + 3]; }
    F[o] = t / 10; F[o + 1] = x / 10; F[o + 2] = y / 10; F[o + 3] = z / 10; F[o + 4] = a[o + 4] / 100; F[o + 5] = a[o + 5] / 100;
  }
  return F;
}

// where the track is at time t (seconds into the flight): position, heading and bank, eased between fixes
function flogAt(F, t, out) {
  const n = F.length / FLOG_K;
  let lo = 0, hi = n - 1;
  if (t <= F[0]) hi = 0; else if (t >= F[(n - 1) * FLOG_K]) lo = hi = n - 1;
  else while (hi - lo > 1) { const m = (lo + hi) >> 1; if (F[m * FLOG_K] <= t) lo = m; else hi = m; }
  const a = lo * FLOG_K, b = hi * FLOG_K, span = F[b] - F[a], u = span > 0 ? Math.max(0, Math.min(1, (t - F[a]) / span)) : 0;
  let dh = F[b + 4] - F[a + 4]; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
  out.i = lo; out.x = F[a + 1] + (F[b + 1] - F[a + 1]) * u; out.y = F[a + 2] + (F[b + 2] - F[a + 2]) * u; out.z = F[a + 3] + (F[b + 3] - F[a + 3]) * u;
  out.h = F[a + 4] + dh * u; out.r = F[a + 5] + (F[b + 5] - F[a + 5]) * u;
  out.vy = span > 0 ? (F[b + 2] - F[a + 2]) / span : 0; out.v = span > 0 ? Math.hypot(F[b + 1] - F[a + 1], F[b + 3] - F[a + 3]) / span : 0;
  return out;
}

// ---- the real map under a track ----
// The site worlds are the real ground round each site (dem.js): +x east, +z north, metre for metre from its centre.
// The long Himalayan worlds are drawn more compact than the real country, so a flight there is laid on the map from
// the real place nearest its start, at its true length. In the Bir valley the track is also turned so that Billing to
// Bir runs the way it really does. Never for the home ground.
function flogFrame(w, x, z) {
  const W = WORLDS[w];
  if (!W || W.home) return null;
  if (W.site) return { lat: W.lat, lon: W.lon, x: W.site.cx, z: W.site.cz, rot: 0 };
  let best = null, bd = 1e18;
  for (const p of PLACES) { if (!PLACE_LL[p.name] || worldOf(p.x, p.z) !== w) continue; const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; best = p; } }
  if (!best) return { lat: W.lat, lon: W.lon, x, z, rot: 0 };
  let rot = 0;
  if (w === 0 && (best.name === 'Billing' || best.name === 'Bir')) {   // Billing to Bir: north in the game, south-south-west in life
    const A = PLACES.find(p => p.name === 'Billing'), B = PLACES.find(p => p.name === 'Bir'), a = PLACE_LL.Billing, b = PLACE_LL.Bir;
    const real = Math.atan2((b[1] - a[1]) * flogMLon(a[0]), (b[0] - a[0]) * FLOG_MLAT), game = Math.atan2(B.x - A.x, B.z - A.z);
    rot = real - game;
  }
  const ll = PLACE_LL[best.name];
  return { lat: ll[0], lon: ll[1], x: best.x, z: best.z, rot };
}
function flogLL(fr, x, z) {
  const dx = x - fr.x, dz = z - fr.z, c = Math.cos(fr.rot), s = Math.sin(fr.rot);
  const e = dx * c + dz * s, nn = -dx * s + dz * c;   // turned clockwise by rot: a bearing in the game plus rot is the real bearing
  const lat = fr.lat + nn / FLOG_MLAT;
  return [lat, fr.lon + e / flogMLon(lat)];
}

// the IGC file (FAI's open flight-log format): header, comments, one B record a fix. null on the home ground.
const igcPad = (v, n) => String(Math.max(0, Math.round(v))).padStart(n, '0').slice(-n);
function igcLat(lat) { const a = Math.abs(lat), d = Math.floor(a), m = Math.round((a - d) * 60000); return igcPad(d + Math.floor(m / 60000), 2) + igcPad(m % 60000, 5) + (lat < 0 ? 'S' : 'N'); }
function igcLon(lon) { const a = Math.abs(lon), d = Math.floor(a), m = Math.round((a - d) * 60000); return igcPad(d + Math.floor(m / 60000), 3) + igcPad(m % 60000, 5) + (lon < 0 ? 'W' : 'E'); }
function igcClean(s) { return String(s || '').normalize('NFKD').replace(/[^\x20-\x7e]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40) || 'NIL'; }
function flogIGC(F, M, o) {
  if (!F || !M || F.length < FLOG_K) return null;
  const n = F.length / FLOG_K;
  for (let i = 0; i < n; i += 30) if (worldOf(F[i * FLOG_K + 1], F[i * FLOG_K + 3]) === HOME_W) return null;
  if (worldOf(F[(n - 1) * FLOG_K + 1], F[(n - 1) * FLOG_K + 3]) === HOME_W || M.w === HOME_W) return null;
  const fr = flogFrame(M.w, F[1], F[3]); if (!fr) return null;
  const d0 = new Date(M.at), dd = igcPad(d0.getUTCDate(), 2) + igcPad(d0.getUTCMonth() + 1, 2) + igcPad(d0.getUTCFullYear() % 100, 2);
  const W = WORLDS[M.w], K = FLOG_KINDS[M.kind] || FLOG_KINDS.free, wing = (typeof WINGS !== 'undefined' && WINGS[M.wing]) ? WINGS[M.wing].name : 'paraglider';
  const L = ['AXXXBSK Billing Sky game', 'HFDTE' + dd, 'HFFXA035',
    'HFPLTPILOTINCHARGE:' + igcClean(o && o.pilot || 'Pilot'), 'HFCM2CREW2:' + igcClean(M.pax || 'NIL'),
    'HFGTYGLIDERTYPE:' + igcClean(wing + ' (simulated)'), 'HFGIDGLIDERID:NIL', 'HFDTM100GPSDATUM:WGS-1984',
    'HFRFWFIRMWAREVERSION:' + FLOG_V, 'HFRHWHARDWAREVERSION:game', 'HFFTYFRTYPE:Billing Sky,game (simulated)',
    'LXXXSIMULATED FLIGHT IN A GAME. NOT A REAL FLIGHT.', 'LXXXNOT FOR ANY LEAGUE, BADGE OR RECORD.',
    'LXXX' + igcClean(K[1] + ' in ' + (W ? W.name : 'India')) + (M.from ? ' FROM ' + igcClean(M.from) : '')];
  if (M.w < 3) L.push('LXXXTHE GAME VALLEY IS COMPACT: TRACK STARTS AT THE REAL PLACE');
  for (let i = 0; i < L.length; i++) L[i] = L[i].slice(0, 76);   // the format's longest line
  for (const e of M.ev || []) L.push('LXXX' + igcPad(e[0], 5) + 'S ' + igcClean(e[1]));
  const off = typeof altOffset === 'function' ? altOffset(F[1], F[3]) : 0;
  for (let i = 0; i < n; i++) {
    const q = i * FLOG_K, t = new Date(M.at + F[q] * 1000), [la, lo] = flogLL(fr, F[q + 1], F[q + 3]), alt = igcPad(Math.min(99999, F[q + 2] - off), 5);
    L.push('B' + igcPad(t.getUTCHours(), 2) + igcPad(t.getUTCMinutes(), 2) + igcPad(t.getUTCSeconds(), 2) + igcLat(la) + igcLon(lo) + 'A' + alt + alt);
  }
  return L.join('\r\n') + '\r\n';
}
// a name for the file: the date, the place and the kind
function flogFileName(M) {
  const d = new Date(M.at), W = WORLDS[M.w];
  return d.getFullYear() + '-' + igcPad(d.getMonth() + 1, 2) + '-' + igcPad(d.getDate(), 2) + '-' + (W ? W.name : 'flight').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + M.kind + '.igc';
}
