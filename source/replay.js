// ---- flights kept on this device (IndexedDB, never uploaded), the replay viewer, and the ghost of your best XC run ----
// The replay plays a recorded track back in the game with that flight's light, weather, season and wing: Space plays
// and pauses, 1-4 pick the speed, ←/→ skip 15 s, C changes the camera, E exports the IGC file, Esc goes back. The game
// stands still meanwhile, as in photo mode; leaving puts back exactly what was there (shots.js shotApply/shotRestore).
const FLIGHT_DB = 'billing-sky-flights', FLIGHT_KEEP = 40;
function flightDB() {
  return new Promise((res, rej) => {
    if (typeof indexedDB === 'undefined' || !indexedDB) return rej(new Error('no storage'));
    const r = indexedDB.open(FLIGHT_DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('flights', { keyPath: 'id', autoIncrement: true });
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
function flightTx(mode, fn) {
  return flightDB().then(db => new Promise((res, rej) => {
    const t = db.transaction('flights', mode), st = t.objectStore('flights'), out = fn(st);
    t.oncomplete = () => res(out && out.result !== undefined ? out.result : out); t.onerror = () => rej(t.error);
  }));
}
const flights = { list: null, busy: false };   // the list (metadata and packed tracks), newest first, once read
function flightList() {
  if (flights.list) return Promise.resolve(flights.list);
  return flightTx('readonly', st => st.getAll()).then(a => (flights.list = (a || []).sort((x, y) => y.id - x.id))).catch(() => (flights.list = []));
}
// a finished flight (flights.js flogEnd): packed and kept; the oldest beyond FLIGHT_KEEP go, unless starred
function flightSave(f) {
  const rec = { meta: f.meta, track: flogPack(f.fix) };
  return flightTx('readwrite', st => st.add(rec)).then(id => {
    rec.id = id;
    return flightList().then(L => {
      L.unshift(rec);
      const drop = L.filter(x => !x.star).slice(FLIGHT_KEEP);
      if (drop.length) { flights.list = L.filter(x => !drop.includes(x)); return flightTx('readwrite', st => { drop.forEach(x => st.delete(x.id)); }).then(() => rec); }
      return rec;
    });
  }).catch(() => null);
}
function flightDelete(id) { if (flights.list) flights.list = flights.list.filter(x => x.id !== id); return flightTx('readwrite', st => st.delete(id)).catch(() => null); }
function flightStar(rec) { rec.star = !rec.star; return flightTx('readwrite', st => st.put(rec)).catch(() => null); }
// the IGC file, handed to the browser to save; false on the home ground
function flightExport(rec) {
  const F = flogUnpack(rec.track); if (!F) return false;
  const txt = flogIGC(F, rec.meta, { pilot: mp.me && mp.me.name ? mp.me.name : 'Pilot' });
  if (!txt) return false;
  const url = URL.createObjectURL(new Blob([txt], { type: 'application/octet-stream' })), a = document.createElement('a');
  a.href = url; a.download = flogFileName(rec.meta); document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return true;
}

// ---- the replay viewer ----
const RP_SPEEDS = [1, 4, 16, 64], RP_CAMS = ['Chase', 'Orbit', 'Whole flight'];
const rp = { on: false, F: null, rec: null, t: 0, t0: 0, T: 0, si: 1, play: true, cam: 0, back: null, mode: 'pause', at: {}, orb: 0, hideBar: false, note: '', noteT: 0, barT: 0, box: null, cx: 0, cy: 0, cz: 0 };
function replayOpen(rec, back) {
  if (shot.on || rp.on || !rec) return false;
  const F = flogUnpack(rec.track); if (!F || F.length < FLOG_K * 2) return false;
  const M = rec.meta, n = F.length / FLOG_K;
  Object.assign(rp, { F, rec, t0: F[0], t: F[0], T: F[(n - 1) * FLOG_K], si: 1, play: true, cam: 0, back: back || null, mode: flow.mode, orb: 0, note: '' });
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, y1 = -1e9;
  for (let i = 0; i < n; i++) { const o = i * FLOG_K; x0 = Math.min(x0, F[o + 1]); x1 = Math.max(x1, F[o + 1]); z0 = Math.min(z0, F[o + 3]); z1 = Math.max(z1, F[o + 3]); y1 = Math.max(y1, F[o + 2]); }
  rp.box = { x: (x0 + x1) / 2, z: (z0 + z1) / 2, y: y1, r: Math.max(300, Math.hypot(x1 - x0, z1 - z0) / 2) };
  for (const q of ['w', 's', 'a', 'd', 'space', 'run']) input[q] = false;
  flow.mode = 'shot';
  hide(); document.body.classList.add('photo', 'shot', 'replay');
  const a = flogAt(F, rp.t, rp.at), wg = typeof WINGS !== 'undefined' && WINGS[M.wing] ? M.wing : 0;
  shotApply({ h: M.hour, wx: Math.max(0, Math.min(WEATHERS.length - 1, M.wx | 0)), s: M.s | 0, wg, p: [a.x, a.y, a.z, a.h, a.r, 0, 0], c: [a.x, a.y + 9, a.z, a.h, -0.2], f: 60 }, g);
  rp.on = true; rp.cx = a.x - Math.sin(a.h) * 30; rp.cz = a.z - Math.cos(a.h) * 30; rp.cy = a.y + 10;
  replayStep(0, true); replayBar();
  return true;
}
function replayClose(toBack = true) {
  if (!rp.on) return;
  rp.on = false; shotRestore(g); flow.mode = rp.mode;
  clearTimeout(rp.noteT);
  const b = document.getElementById('photobar'); if (b) { b.className = ''; b.innerHTML = ''; }
  document.body.classList.remove('photo', 'shot', 'replay');
  if (game.snapCamera && flow.mode !== 'title') game.snapCamera();
  const back = rp.back; rp.back = null; rp.F = null;
  if (toBack && back) back();
}
// every frame while it plays: the pilot where the track says, the camera after it
function replayStep(dt, snap) {
  if (!rp.on) return;
  if (rp.play) { rp.t += dt * RP_SPEEDS[rp.si]; if (rp.t >= rp.T) { rp.t = rp.T; rp.play = false; replayBar(); } }
  const a = flogAt(rp.F, rp.t, rp.at);
  g.px = a.x; g.py = a.y; g.pz = a.z; g.heading = a.h; g.roll = a.r; g.pitch = 0; g.pitchRate = g.rollRate = 0; g.brakePos = 0; g.state = 'flying';
  const C = shot.cam, fx = Math.sin(a.h), fz = Math.cos(a.h);
  let tx, ty, tz, lx = a.x, ly = a.y + 3, lz = a.z;
  if (rp.cam === 0) { tx = a.x - fx * 30; tz = a.z - fz * 30; ty = a.y + 10; lx = a.x + fx * 40; lz = a.z + fz * 40; ly = a.y; }
  else if (rp.cam === 1) { rp.orb += dt * 0.35; tx = a.x + Math.sin(rp.orb) * 22; tz = a.z + Math.cos(rp.orb) * 22; ty = a.y + 5; }
  else { const B = rp.box, d = B.r * 1.6 + 400; tx = B.x - d * 0.55; tz = B.z - d * 0.85; ty = B.y + d * 0.75; lx = B.x; ly = B.y - B.r * 0.4; lz = B.z; }
  const gr = drawnHeight(tx, tz) + 3; if (ty < gr) ty = gr;
  const k = snap || rp.cam === 2 ? 1 : Math.min(1, dt * 3);
  rp.cx += (tx - rp.cx) * k; rp.cy += (ty - rp.cy) * k; rp.cz += (tz - rp.cz) * k;
  C.x = rp.cx; C.y = rp.cy; C.z = rp.cz;
  let ex = lx - C.x, ey = ly - C.y, ez = lz - C.z; const l = Math.hypot(ex, ey, ez) || 1;
  C.fx = ex / l; C.fy = ey / l; C.fz = ez / l; C.fov = 60;
  rp.barT -= dt; if (rp.barT <= 0 && !rp.hideBar) { rp.barT = 0.25; replayStats(); }
}
function replayClock(s) { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0'); }
function replayBar() {
  const b = document.getElementById('photobar'); if (!b || !rp.on) return;
  const M = rp.rec.meta, K = FLOG_KINDS[M.kind] || FLOG_KINDS.free, W = WORLDS[M.w], home = M.w === HOME_W;
  b.className = rp.hideBar ? '' : 'on shot rp';
  b.innerHTML = (rp.note ? '<span class="note">' + esc(rp.note) + '</span>' : '') +
    '<b>' + K[0] + ' ' + esc(K[1]) + ' · ' + esc(W ? W.name : '') + '</b><span id="rpstat"></span>' +
    '<span class="nav"><button data-rb="back15" aria-label="Back 15 seconds">⏪</button><button data-rb="play">' + (rp.play ? '⏸ Pause' : '▶ Play') + '</button><button data-rb="fwd15" aria-label="Forward 15 seconds">⏩</button>' +
    RP_SPEEDS.map((s, i) => '<button data-rb="sp' + i + '"' + (i === rp.si ? ' class="on"' : '') + '>' + s + '×</button>').join('') + '</span>' +
    '<input type="range" id="rpseek" min="0" max="1000" step="1" aria-label="Where in the flight" value="' + Math.round((rp.t - rp.t0) / Math.max(1, rp.T - rp.t0) * 1000) + '">' +
    '<span class="nav"><button data-rb="cam">🎥 ' + RP_CAMS[rp.cam] + ' (C)</button>' + (home ? '' : '<button data-rb="igc">⬇ IGC file (E)</button>') + '<button data-rb="back">‹ Back (Esc)</button></span>' +
    '<span class="fine">Space play/pause · 1–4 speed · ←/→ 15 s · H hides this bar · the track: <i class="up">orange climbing</i>, <i class="dn">blue sinking</i></span>';
  const s = document.getElementById('rpseek');
  if (s) s.addEventListener('input', () => { rp.t = rp.t0 + (rp.T - rp.t0) * s.value / 1000; rp.play = false; replayStep(0, true); replayBar(); });
  replayStats();
}
function replayStats() {
  const el = document.getElementById('rpstat'); if (!el) return;
  const a = rp.at, off = altOffset(a.x, a.z);
  const txt = replayClock(rp.t - rp.t0) + ' / ' + replayClock(rp.T - rp.t0) + ' · ' + Math.round(a.y - off).toLocaleString('en-IN') + ' m · ' + (a.vy >= 0 ? '+' : '') + a.vy.toFixed(1) + ' m/s · ' + Math.round(a.v * 3.6) + ' km/h';
  if (el.textContent !== txt) el.textContent = txt;
  const s = document.getElementById('rpseek'); if (s && document.activeElement !== s) s.value = Math.round((rp.t - rp.t0) / Math.max(1, rp.T - rp.t0) * 1000);
}
function replaySay(msg) { rp.note = msg; replayBar(); clearTimeout(rp.noteT); rp.noteT = setTimeout(() => { rp.note = ''; if (rp.on) replayBar(); }, 3500); }
function replayAct(a) {
  if (!rp.on) return;
  if (a === 'back') replayClose();
  else if (a === 'play') { if (!rp.play && rp.t >= rp.T) rp.t = rp.t0; rp.play = !rp.play; replayBar(); }
  else if (a === 'back15' || a === 'fwd15') { rp.t = Math.max(rp.t0, Math.min(rp.T, rp.t + (a === 'fwd15' ? 15 : -15))); replayStep(0, true); replayStats(); }
  else if (/^sp\d$/.test(a)) { rp.si = +a[2]; replayBar(); }
  else if (a === 'cam') { rp.cam = (rp.cam + 1) % RP_CAMS.length; replayStep(0, true); replayBar(); }
  else if (a === 'igc') replaySay(flightExport(rp.rec) ? '⬇ Saved ' + flogFileName(rp.rec.meta) + ' · marked as a simulated flight' : 'Flights over your home ground are never exported');
}
function replayKey(k, e) {
  if (e.repeat && !/^Arrow/.test(k)) return;
  if (k === 'Escape') replayClose();
  else if (k === 'Space' || k === 'Enter') replayAct('play');
  else if (/^Digit[1-4]$/.test(k)) replayAct('sp' + (Number(k.slice(5)) - 1));
  else if (k === 'ArrowLeft' || k === 'KeyA') replayAct('back15');
  else if (k === 'ArrowRight' || k === 'KeyD') replayAct('fwd15');
  else if (k === 'KeyC') replayAct('cam');
  else if (k === 'KeyE') replayAct('igc');
  else if (k === 'KeyH') { rp.hideBar = !rp.hideBar; replayBar(); }
}
addEventListener('click', e => { const t = e.target && e.target.closest ? e.target.closest('#photobar [data-rb]') : null; if (t && rp.on) { e.preventDefault(); replayAct(t.dataset.rb); } });

// ---- the ghost: your best goal run on today's XC task, flown again beside you on the race clock ----
// Or a shared run: another pilot's goal run on the same task, picked on the XC League board (ghost.want), sent by the server
const ghost = { F: null, M: null, at: {}, name: '', want: null };
function ghostRace(day, id, name) { ghost.want = id ? { day, id, name } : null; }
function ghostGot(m) {   // the server's reply: the run, or none
  const W = ghost.want;
  if (!W || W.day !== m.day || W.id !== m.id) return false;
  if (m.none || !m.run) {
    ghost.want = null; toast('👻 That run is not shared any more', 'your own best run races you, if you have one');
    if (xc.on && xc.task && xc.task.day === m.day) ghostLoad(m.day);
    return false;
  }
  const F = flogUnpack(m.run.track);
  if (!F || !xc.on || !xc.task || xc.task.day !== m.day) return false;
  ghost.F = F; ghost.M = { xcT0: m.run.t0, xcMs: m.ms }; ghost.name = m.name; ghost.at = {};
  toast('👻 Racing ' + m.name + ' · ' + xcClock(m.ms), 'their goal run flies beside you on the race clock');
  return true;
}
function ghostLoad(day) {
  ghost.F = null; ghost.M = null; ghost.name = ''; ghost.at = {};
  if (ghost.want && ghost.want.day === day && typeof mpSendSoon === 'function') { mpSendSoon({ t: 'xcGhost', day, id: ghost.want.id }); return Promise.resolve(false); }
  return flightList().then(L => {
    let best = null;
    for (const r of L) if (r.meta.kind === 'xc' && r.meta.xcDay === day && r.meta.xcMs > 0 && r.meta.xcT0 >= 0 && (!best || r.meta.xcMs < best.meta.xcMs)) best = r;
    if (best && xc.on && xc.task && xc.task.day === day) { ghost.F = flogUnpack(best.track); ghost.M = best.meta; }
    return !!ghost.F;
  });
}
// colours that read for everyone, colour-blind pilots included: orange for climb, blue for sink (Okabe-Ito)
const RP_UP = [0.9, 0.6, 0.0], RP_DN = [0.0, 0.45, 0.7];
function writeFlights(gp, k, time) {
  if (rp.on && rp.F) {   // the track, coloured by climb, bright where the pilot has been
    const F = rp.F, n = F.length / FLOG_K, step = Math.max(1, Math.ceil(n / 360)), now = rp.at.i;
    for (let i = 0; i + step < n; i += step) {
      const a = i * FLOG_K, b = (i + step) * FLOG_K, dt = F[b] - F[a], vy = dt > 0 ? (F[b + 2] - F[a + 2]) / dt : 0;
      const mx = (F[a + 1] + F[b + 1]) / 2, mz = (F[a + 3] + F[b + 3]) / 2, d = Math.hypot(mx - camX, (F[a + 2] + F[b + 2]) / 2 - camY, mz - camZ);
      const w = Math.max(0.5, d * 0.0035), past = i <= now, u = Math.min(1, Math.abs(vy) / 2.5);
      const c = vy > 0.3 ? RP_UP : vy < -0.3 ? RP_DN : null;
      const r = c ? 0.78 + (c[0] - 0.78) * u : 0.78, gg = c ? 0.78 + (c[1] - 0.78) * u : 0.78, bb = c ? 0.78 + (c[2] - 0.78) * u : 0.78, f = past ? 1 : 0.35;
      beam(k++, F[a + 1], F[a + 2], F[a + 3], F[b + 1], F[b + 2], F[b + 3], w, w, r * f, gg * f, bb * f);
    }
  }
  if (ghost.F && xc.on && xc.idx > 0 && !rp.on) {   // the ghost on the race clock
    const a = flogAt(ghost.F, ghost.M.xcT0 + xc.t / 1000, ghost.at);
    if (Math.hypot(a.x - gp.px, a.z - gp.pz) < 7000) k = flyerDraw(k, a.x, a.y, a.z, a.h, a.r, 0.85, 0.92, 1.0, 0.5);
  }
  return k;
}
// a canopy and a pilot drawn with the actor shapes (as mp.js draws other players): ghosts and the computer pilots
function flyerDraw(k, x, y, z, h, roll, cr, cg, cb, gl) {
  const fx = Math.sin(h), fz = Math.cos(h), rx = fz, rz = -fx, cy = y + 6.8, sr = Math.sin(roll), cc = Math.cos(roll);
  for (let s = -1; s <= 1; s += 2) {
    const ox = rx * 3.1 * s * cc, oz = rz * 3.1 * s * cc, oy = -0.9 + 3.1 * s * sr;
    putSolid(x + ox * 0.05, cy + 0.1, z + oz * 0.05, x + ox * 1.9, cy + oy, z + oz * 1.9, 1.25, 1.0, 3, 0.16, roll, cr, cg, cb, gl, 0);
    beam(k++, x, y + 0.9, z, x + ox * 1.6, cy + oy * 0.8 - 0.2, z + oz * 1.6, 0.02, 0.02, 0.2, 0.2, 0.2);
  }
  putSolid(x - fx * 0.6, y, z - fz * 0.6, x + fx * 0.6, y - 0.15, z + fz * 0.6, 0.32, 0.25, 2.4, 0.9, 0, 0.2, 0.22, 0.26, 0.5, 0);
  sitter(x, y, z, h, [cr, cg, cb]);
  return k;
}
// name tags for the ghost and the computer pilots, beside the other players' (mp.js): their own small pool
const skyTagEls = [];
function skyTagsUpdate(gp) {
  const box = document.getElementById('tags'); if (!box) return;
  let n = 0;
  const put = (x, y, z, txt, cls) => {
    const m = vpMat, cw = m[3] * x + m[7] * y + m[11] * z + m[15]; if (cw < 0.5) return;
    const sx = (m[0] * x + m[4] * y + m[8] * z + m[12]) / cw, sy = (m[1] * x + m[5] * y + m[9] * z + m[13]) / cw;
    if (Math.abs(sx) > 1.1 || Math.abs(sy) > 1.1) return;
    let el = skyTagEls[n]; if (!el) { el = skyTagEls[n] = document.createElement('div'); box.appendChild(el); }
    if (el.textContent !== txt) el.textContent = txt;
    if (el.className !== cls) el.className = cls;
    el.style.transform = 'translate(' + ((sx * 0.5 + 0.5) * innerWidth).toFixed(0) + 'px,' + ((0.5 - sy * 0.5) * innerHeight).toFixed(0) + 'px) translate(-50%,-100%)';
    el.style.display = ''; n++;
  };
  if (flow.mode === 'flight' && run.on) {
    if (ghost.F && xc.on && xc.idx > 0) { const a = ghost.at; if (a.x !== undefined) put(a.x, a.y + 9, a.z, '👻 ' + (ghost.name ? ghost.name : 'Your best') + ' · ' + xcClock(ghost.M.xcMs), 'ghost'); }
    if (typeof aiTags === 'function') aiTags(gp, put);
    if (typeof schoolTags === 'function') schoolTags(gp, put);
  }
  for (let i = n; i < skyTagEls.length; i++) if (skyTagEls[i].style.display !== 'none') skyTagEls[i].style.display = 'none';
}
