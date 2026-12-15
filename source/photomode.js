// ---- photo mode: Shift+P (or the phone's Camera app) freezes the moment and hands you a free camera ----
// A/D and W/S (or the arrows, or drag with the mouse) swing round the pilot, Q/E move in and out, the wheel zooms,
// 1-6 pick a filter, F a frame, P (or Enter) takes the picture, Esc goes back to flying. The picture is saved to the
// gallery like any other and posted to the Yatra feed. The game stands still meanwhile.
const PH_FILTERS = [
  ['Natural', ''],
  ['Golden hour', 'sepia(0.32) saturate(1.35) brightness(1.05) contrast(1.06) hue-rotate(-8deg)'],
  ['Monsoon', 'saturate(0.72) contrast(1.12) brightness(0.94) hue-rotate(14deg)'],
  ['Noir', 'grayscale(1) contrast(1.35) brightness(1.03)'],
  ['Vintage', 'sepia(0.6) contrast(0.9) brightness(1.07) saturate(0.85)'],
  ['Vivid', 'saturate(1.6) contrast(1.12)'],
];
const PH_FRAMES = ['No frame', 'Postcard', 'Polaroid', 'Cinema'];
const photo = { on: false, yaw: 0, pitch: 0.2, dist: 16, fov: 60, filter: 0, frame: 0, keys: {}, drag: false, mx: 0, my: 0, hideBar: false };

function photoModeOpen() {
  if (typeof MD !== 'undefined' && MD.in) { mandirKey('KeyP'); return; }   // no photos inside a temple (mandir.js)
  if (flow.mode !== 'flight' || !flow.endless || photo.on) return false;
  photo.on = true; flow.mode = 'photo'; photo.keys = {};
  photo.yaw = Math.PI * 0.8; photo.pitch = 0.18; photo.fov = 60;
  photo.dist = g.state === 'walking' || g.state === 'inflating' ? 6 : g.state === 'vehicle' ? 12 : 16;
  for (const q of ['w', 's', 'a', 'd', 'space', 'run']) input[q] = false;
  document.body.classList.add('photo');
  photoBar();
  return true;
}
function photoModeClose() {
  if (!photo.on) return;
  photo.on = false; flow.mode = 'flight'; photo.keys = {}; photo.drag = false;
  canvas.style.filter = '';
  document.body.classList.remove('photo');
  const f = document.getElementById('pframe'); if (f) f.className = '';
  const b = document.getElementById('photobar'); if (b) b.className = '';   // the bar leaves with the mode
  if (game.snapCamera) game.snapCamera();
}
function photoBar() {
  const b = document.getElementById('photobar'), f = document.getElementById('pframe');
  canvas.style.filter = PH_FILTERS[photo.filter][1];
  if (f) f.className = photo.frame ? 'on f' + photo.frame : '';
  if (!b) return;
  b.className = photo.hideBar ? '' : 'on';
  b.innerHTML = '<b>📸 Photo mode</b><span>Filter <i>' + PH_FILTERS[photo.filter][0] + '</i> (1–6)</span><span>Frame <i>' + PH_FRAMES[photo.frame] + '</i> (F)</span>' +
    '<span>A/D W/S or drag: move round · Q/E: closer/further · wheel: zoom · H: hide this</span><span><b>P</b> take the photo · <b>Esc</b> back</span>';
}
// a line on top of the bar for a few seconds: what happened to the photo just taken
let photoNoteT = 0;
function photoBarNote(msg) {
  const b = document.getElementById('photobar'); if (!b || !photo.on) return;
  photoBar(); const n = document.createElement('span'); n.className = 'note'; n.textContent = msg; b.prepend(n);
  clearTimeout(photoNoteT); photoNoteT = setTimeout(() => { if (photo.on) photoBar(); }, 4000);
}
function photoSnap() {
  photoReq = true; bh.photo = true;
  if (typeof sfx === 'function') sfx('shutter');
  const fl = document.getElementById('pflash'); if (fl) { fl.className = ''; void fl.offsetWidth; fl.className = 'on'; }
}
function photoKey(k, e, down) {
  if (!down) { photo.keys[k] = false; return; }
  if (e.repeat && !/^(Key[ADWSQE]|Arrow)/.test(k)) return;
  if (k === 'Escape') { photoModeClose(); return; }
  if (k === 'KeyP' || k === 'Enter' || k === 'NumpadEnter' || k === 'Space') { photoSnap(); return; }
  if (/^Digit[1-6]$/.test(k)) { photo.filter = Number(k.slice(5)) - 1; photoBar(); return; }
  if (k === 'KeyF') { photo.frame = (photo.frame + 1) % PH_FRAMES.length; photoBar(); return; }
  if (k === 'KeyH') { photo.hideBar = !photo.hideBar; photoBar(); return; }
  if (k === 'KeyR') { photo.yaw = Math.PI * 0.8; photo.pitch = 0.18; photo.fov = 60; return; }
  photo.keys[k] = true;
}
// the camera while in photo mode: an orbit round the pilot that never dips under the ground
function photoCam(dt) {
  const K = photo.keys, yawIn = (K.KeyA || K.ArrowLeft ? 1 : 0) - (K.KeyD || K.ArrowRight ? 1 : 0), pIn = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0);
  photo.yaw += yawIn * 1.4 * dt; photo.pitch = Math.max(-0.5, Math.min(1.45, photo.pitch + pIn * 0.9 * dt));
  photo.dist = Math.max(3, Math.min(120, photo.dist * Math.exp(((K.KeyE ? 1 : 0) - (K.KeyQ ? 1 : 0)) * 1.2 * dt)));
  const cy = g.py + (g.state === 'flying' ? 3.5 : 0.8), a = g.heading + photo.yaw, ch = Math.cos(photo.pitch);
  camX = g.px + Math.sin(a) * photo.dist * ch; camZ = g.pz + Math.cos(a) * photo.dist * ch; camY = cy + Math.sin(photo.pitch) * photo.dist;
  const gr = drawnHeight(camX, camZ) + 1; if (camY < gr) camY = gr;
  camFX = g.px - camX; camFY = cy - camY; camFZ = g.pz - camZ;
  const f = Math.hypot(camFX, camFY, camFZ) || 1; camFX /= f; camFY /= f; camFZ /= f;
}
addEventListener('pointerdown', e => { if (photo.on && e.button === 0 && e.target === canvas) { photo.drag = true; photo.mx = e.clientX; photo.my = e.clientY; } });
addEventListener('pointerup', () => { photo.drag = false; });
addEventListener('pointermove', e => {
  if (!photo.on || !photo.drag) return;
  photo.yaw -= (e.clientX - photo.mx) * 0.006; photo.pitch = Math.max(-0.5, Math.min(1.45, photo.pitch + (e.clientY - photo.my) * 0.005));
  photo.mx = e.clientX; photo.my = e.clientY;
});
addEventListener('wheel', e => { if (!photo.on) return; const s = Math.sign(e.deltaY || e.deltaX);
  if (e.shiftKey) photo.dist = Math.max(3, Math.min(120, photo.dist * (1 + s * 0.1))); else photo.fov = Math.max(18, Math.min(95, photo.fov + s * 4)); }, { passive: true });

// the finished picture: the filter is baked in, then the frame and the caption are drawn round it
function photoCompose(src, W, H, cap, brand) {
  const fr = photo.on ? photo.frame : 0, fs = Math.max(13, Math.round(Math.min(W, H) * 0.034));
  const pad = fr === 1 ? Math.round(W * 0.035) : fr === 2 ? Math.round(W * 0.04) : 0, bottom = fr === 2 ? Math.round(H * 0.2) : pad;
  const c = document.createElement('canvas'); c.width = W + pad * 2; c.height = H + pad + bottom;
  const x = c.getContext('2d');
  x.fillStyle = fr === 1 ? '#fbf6ea' : '#fff'; x.fillRect(0, 0, c.width, c.height);
  if (photo.on && PH_FILTERS[photo.filter][1]) x.filter = PH_FILTERS[photo.filter][1];
  x.drawImage(src, pad, pad, W, H); x.filter = 'none';
  x.textBaseline = 'middle';
  if (fr === 0 || fr === 3) {   // the caption strip along the bottom (in a cinema bar for that frame)
    if (fr === 3) { const bar = Math.round(H * 0.1); x.fillStyle = '#000'; x.fillRect(0, 0, W, bar); x.fillRect(0, H - bar, W, bar); }
    const capF = '600 ' + fs + 'px system-ui, sans-serif', brF = (fs * 0.85 | 0) + 'px system-ui, sans-serif';
    x.font = capF; const cw = x.measureText('📷 ' + cap).width; x.font = brF; const bw = x.measureText(brand).width;
    const two = cw + bw + fs * 2.4 > W, sh = fs * (two ? 3.3 : 2.1);
    if (fr === 0) { x.fillStyle = 'rgba(0,0,0,0.42)'; x.fillRect(0, H - sh, W, sh); }
    x.font = capF; x.fillStyle = '#fff'; x.fillText('📷 ' + cap, fs * 0.7, H - sh + fs * 1.05, W - fs * 1.4);
    x.font = brF; x.fillStyle = '#ffd27a';
    if (two) x.fillText(brand, fs * 0.7, H - fs * 1.0); else { x.textAlign = 'right'; x.fillText(brand, W - fs * 0.7, H - fs * 1.05); x.textAlign = 'left'; }
  } else if (fr === 1) {   // a postcard: cream border, a stamp in the corner, the caption under the picture
    const st = Math.round(W * 0.09), sx = c.width - pad - st - fs * 0.6, sy = pad + fs * 0.6;
    x.fillStyle = '#fff'; x.fillRect(sx - 4, sy - 4, st + 8, st * 1.2 + 8);
    x.fillStyle = '#e8742a'; x.fillRect(sx, sy, st, st * 1.2);
    x.fillStyle = '#fff'; x.font = '700 ' + Math.round(st * 0.2) + 'px system-ui'; x.textAlign = 'center';
    x.fillText('भारत', sx + st / 2, sy + st * 0.45); x.font = Math.round(st * 0.14) + 'px system-ui'; x.fillText('INDIA', sx + st / 2, sy + st * 0.8);
    x.textAlign = 'left'; x.fillStyle = '#5b4632'; x.font = 'italic ' + Math.round(fs * 0.8) + 'px Georgia, serif';
    x.fillText('Greetings from ' + cap.split(' · ')[0] + ' · ' + brand, pad, c.height - pad / 2, W);
  } else if (fr === 2) {   // a polaroid: thick white bottom with a hand-written caption
    x.fillStyle = '#333'; x.font = Math.round(fs * 1.25) + 'px "Segoe Print", "Bradley Hand", "Comic Sans MS", cursive';
    x.fillText(cap, pad, H + pad + bottom * 0.42, W);
    x.fillStyle = '#888'; x.font = Math.round(fs * 0.75) + 'px system-ui'; x.fillText(brand, pad, H + pad + bottom * 0.75, W);
  }
  return c;
}

// ---- the shot viewer: a shot someone shared, drawn by this game from its recipe (shots.js). The game stands still
// meanwhile, like photo mode; ←/→ go through the list, 1-4 react, R reports, F flies you there, Esc goes back. ----
const shotV = { list: [], i: 0, mode: 'pause', back: null, rep: false, hideBar: false, note: '', noteT: 0, thumbs: new Map() };
function shotOpen(list, i, back) {
  list = list.filter(P => P && shotValid(P.r));
  if (shot.on || !list.length) return false;
  shotV.list = list; shotV.back = back || null; shotV.mode = flow.mode; flow.mode = 'shot'; shotV.note = '';
  for (const q of ['w', 's', 'a', 'd', 'space', 'run']) input[q] = false;
  hide(); document.body.classList.add('photo', 'shot');
  shotGo(Math.max(0, Math.min(list.length - 1, i | 0)));
  return true;
}
function shotGo(i) {
  const n = shotV.list.length; shotV.i = ((i % n) + n) % n; shotV.rep = false;
  const P = shotV.list[shotV.i];
  shotApply(P.r, g);
  canvas.style.filter = (PH_FILTERS[P.r.fl] || PH_FILTERS[0])[1];
  const f = document.getElementById('pframe'); if (f) f.className = P.r.fr > 0 && P.r.fr < PH_FRAMES.length ? 'on f' + P.r.fr : '';
  shot.thumbReq = shotV.thumbs.has(P.id) ? 0 : 4;   // a few frames to settle, then a small picture for the list
  shotBar();
}
// leave the viewer: everything put back as it was; back() reopens the list (the phone), unless flying off somewhere
function shotClose(toBack = true) {
  if (!shot.on) return;
  shotRestore(g); shot.thumbReq = 0; flow.mode = shotV.mode;
  canvas.style.filter = ''; clearTimeout(shotV.noteT);
  const f = document.getElementById('pframe'); if (f) f.className = '';
  const b = document.getElementById('photobar'); if (b) { b.className = ''; b.innerHTML = ''; }
  document.body.classList.remove('photo', 'shot');
  if (game.snapCamera && flow.mode !== 'title') game.snapCamera();
  const back = shotV.back; shotV.back = null;
  if (toBack && back) back();
}
function shotCur() { return shotV.list[shotV.i]; }
function shotBar() {
  const b = document.getElementById('photobar'); if (!b || !shot.on) return;
  const P = shotCur(), r = P.r;
  b.className = shotV.hideBar ? '' : 'on shot';
  const note = shotV.note ? '<span class="note">' + esc(shotV.note) + '</span>' : '';
  if (shotV.rep) {
    b.innerHTML = note + '<b>⚑ What is wrong with this shot?</b>' + SHOT_REPORTS.map((x, i) => '<button data-sb="rp' + i + '">' + (i + 1) + ' · ' + esc(x[1]) + '</button>').join('') +
      '<button data-sb="rpx">Esc · Cancel</button><span class="fine">Reported shots are hidden for you at once, and for everyone once a few pilots report them.</span>';
    return;
  }
  const W = WEATHERS[r.wx], S = SEASONS[r.s], n = shotV.list.length;
  b.innerHTML = note + '<b>🌍 @' + esc(P.name) + '</b><span>' + esc(shotWhere(r)) + ' · ' + shotClock(r) + ' · ' + W[5] + ' ' + esc(W[0]) + ' · ' + S[1] + ' ' + S[0] + '</span>' +
    '<span class="rx">' + SHOT_REACTS.map(([k, e], i) => '<button data-sb="rx' + i + '"' + (P.my === k ? ' class="on"' : '') + (P.mine ? ' disabled' : '') + ' title="' + (i + 1) + '">' + e + ' ' + (P.n[k] || 0) + '</button>').join('') + '</span>' +
    '<span class="nav">' + (n > 1 ? '<button data-sb="prev">◀</button><i>' + (shotV.i + 1) + ' / ' + n + '</i><button data-sb="next">▶</button>' : '') +
    '<button data-sb="fly">✈ Fly here (F)</button>' + (P.mine ? '' : '<button data-sb="rep">⚑ Report (R)</button>') + '<button data-sb="back">‹ Back (Esc)</button></span>' +
    '<span class="fine">1–4 react · ←/→ next · H hides this bar · drawn on your device from the pilot\'s settings: no picture was shared</span>';
}
function shotSay(msg) { shotV.note = msg; shotBar(); clearTimeout(shotV.noteT); shotV.noteT = setTimeout(() => { shotV.note = ''; if (shot.on) shotBar(); }, 3500); }
function shotReact(i) {
  const P = shotCur(); if (!P || P.mine || !SHOT_REACTS[i]) return;
  const k = SHOT_REACTS[i][0], was = P.my, now = was === k ? null : k;   // the same one again takes it back
  if (was) P.n[was] = Math.max(0, (P.n[was] || 0) - 1);
  if (now) P.n[now] = (P.n[now] || 0) + 1;
  P.my = now; shotBar();
  if (typeof sfx === 'function' && now) sfx('ok');
  mpSendSoon({ t: 'react', id: P.id, k: now });
}
function shotReport(i) {
  const P = shotCur(); if (!P || P.mine || !SHOT_REPORTS[i]) return;
  mpSendSoon({ t: 'report', id: P.id, why: SHOT_REPORTS[i][0] });
  if (typeof shotsDrop === 'function') shotsDrop(P.id);   // gone from every list here (mp.js)
  shotV.list.splice(shotV.i, 1);
  if (!shotV.list.length) { shotClose(); if (typeof toast === 'function') toast('⚑ Reported — thank you', 'You will not see that shot again'); return; }
  shotGo(shotV.i); shotSay('⚑ Reported — thank you. You will not see that shot again.');
}
// go and fly there yourself: the place and the heading of the shot, with your own time of day and weather
function shotFly() {
  const P = shotCur(); if (!P) return;
  const r = P.r, x = r.p ? r.p[0] : r.c[0], z = r.p ? r.p[2] : r.c[2], h = r.p ? r.p[3] : r.c[3];
  shotClose(false);
  clearInterval(phoneTick); phone.app = ''; phone.wasFlight = false;
  travelWorld(r.w); travelTo(g, run, x, z); g.heading = h; game.snapCamera();
}
function shotAct(a) {
  if (!shot.on) return;
  if (a === 'back') shotClose();
  else if (a === 'prev') shotGo(shotV.i - 1);
  else if (a === 'next') shotGo(shotV.i + 1);
  else if (a === 'fly') shotFly();
  else if (a === 'rep') { shotV.rep = !shotV.rep; shotBar(); }
  else if (a === 'rpx') { shotV.rep = false; shotBar(); }
  else if (/^rx\d$/.test(a)) shotReact(+a[2]);
  else if (/^rp\d$/.test(a)) shotReport(+a[2]);
}
function shotKey(k, e) {
  if (e.repeat) return;
  if (k === 'Escape') { if (shotV.rep) shotAct('rpx'); else shotClose(); return; }
  if (/^Digit[1-9]$/.test(k)) { const i = Number(k.slice(5)) - 1; if (shotV.rep) shotReport(i); else shotReact(i); return; }
  if (k === 'ArrowLeft' || k === 'KeyA') shotAct('prev');
  else if (k === 'ArrowRight' || k === 'KeyD') shotAct('next');
  else if (k === 'KeyR' && !shotCur().mine) shotAct('rep');
  else if (k === 'KeyF') shotAct('fly');
  else if (k === 'KeyH') { shotV.hideBar = !shotV.hideBar; shotBar(); }
}
addEventListener('click', e => { const t = e.target && e.target.closest ? e.target.closest('#photobar [data-sb]') : null; if (t && shot.on) { e.preventDefault(); shotAct(t.dataset.sb); } });
// a small picture of a shot once you have seen it, for the list: kept in memory only, never sent anywhere
function shotThumb() {
  const P = shotCur(); if (!P) return;
  try {
    const W = 320, H = Math.round(W * canvas.height / canvas.width), c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d'), fl = (PH_FILTERS[P.r.fl] || PH_FILTERS[0])[1];
    if (fl) x.filter = fl;
    x.drawImage(canvas, 0, 0, W, H);
    shotV.thumbs.set(P.id, c.toDataURL('image/jpeg', 0.72));
    while (shotV.thumbs.size > 80) shotV.thumbs.delete(shotV.thumbs.keys().next().value);
  } catch (err) { /* a canvas the browser will not read back: the list keeps its icon */ }
}
