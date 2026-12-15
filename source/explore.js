// ---- Explore: E at a place. A slow drone fly-around of the landmark (← → or drag to turn, W/S closer or farther), a card of what
// is real about it (its own fact card, note or journal line, the state and how people greet you there), read aloud; the places
// near by to go to next (1-3 pins one on the compass); and when you are done (E, Enter or Esc), one quick question about it.
// The card is browser-only; everything else is plain data so the tests can check it. Never at home: that stays a quiet place. ----
const exp = { on: false, enabled: typeof document !== 'undefined', P: null, card: null, ang: 0, dist: 90, keys: {}, drag: false, mx: 0, t: 0, then: [], el: null, seed: 0 };
const EXP_KIND = { fort: 'Hill fort', towerfort: 'Fort', gatefort: 'Fort gate', flatfort: 'Fort', shorefort: 'Sea fort', jail: 'Memorial', palace: 'Palace',
  shippalace: 'Palace', lakepalace: 'Lake palace', buddhalake: 'Lake', lake: 'Lake', wetland: 'Wetland', ghat: 'Ghat', dam: 'Dam', haveli: 'Haveli',
  market: 'Market', village: 'Village', towers: 'Skyline', temple: 'Temple', jain: 'Jain temple', keralatemple: 'Temple', gopuram: 'Temple',
  rocktemple: 'Rock-cut temple', hilltemple: 'Hill temple', dargah: 'Dargah', shoredargah: 'Dargah', mosque: 'Mosque', gurudwara: 'Gurudwara',
  church: 'Church', tomb: 'Tomb', cenotaphs: 'Cenotaphs', lotus: 'Temple', stupa: 'Stupa', gompa: 'Monastery', buddha: 'Statue', bird: 'Bird sanctuary',
  rockmemorial: 'Memorial', caperock: 'Sea rock', observatory: 'Observatory', stepwell: 'Step-well', stables: 'Stables', ruins: 'Ruins', caves: 'Caves',
  falls: 'Waterfall', gate: 'Gateway', tower: 'Tower', garden: 'Garden', grove: 'Forest', tea: 'Tea garden', dunes: 'Dunes', camp: 'Camp',
  safari: 'Wildlife park', beach: 'Beach', harbour: 'Harbour', lighthouse: 'Lighthouse', seabridge: 'Bridge', highbridge: 'Bridge', pass: 'Mountain pass',
  station: 'Station', stadium: 'Stadium', geysers: 'Hot springs' };
const EXP_PTS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
const expDir = (fx, fz, x, z) => EXP_PTS[Math.round((((Math.atan2(x - fx, z - fz) / DEG) % 360 + 360) % 360) / 45) % 8];

function expCan(P) {
  if (!exp.enabled || !P || P.home || P.city) return false;
  const S = P.site ? SITES[P.si] : null;
  return !(S && S.home);
}
// what the card says: the place's own facts first, then where it is and how to say hello there, then what is near by
function expCard(P, gx, gz) {
  const w = worldOf(P.x, P.z), S = P.site ? SITES[P.si] : null, q = P.stop, sc = typeof SCAN !== 'undefined' && SCAN[P.name];
  const st = WORLD_STATE[w] !== undefined ? STATES[WORLD_STATE[w]] : null, lg = WORLD_LANG[w] !== undefined ? LANGS[WORLD_LANG[w]] : null;
  const facts = [];
  const add = t => { if (t && !facts.includes(t)) facts.push(t); };
  const notes = typeof PLACE_NOTES !== 'undefined' ? PLACE_NOTES : {};
  const lead = notes[P.name] || (q && q.note) || (!sc && S ? notes[S.name] : '') || '';   // one line on what it is, then the facts
  if (sc) sc.slice(2).forEach(add);
  const kind = q ? EXP_KIND[q.kind] || q.kind : sc ? sc[1] : P.jyotir ? 'Jyotirlinga' : P.isro ? 'Spaceport' : P.holy ? 'Holy place' : 'Landmark';
  const icon = sc ? sc[0] : q ? ({ fort: '🏰', palace: '🏯', temple: '🛕', gopuram: '🛕', lake: '🌊', falls: '💧', beach: '🏖️', caves: '🕳️', church: '⛪', safari: '🐾', garden: '🌳', grove: '🌲', gompa: '☸️' }[q.kind] || '📍') : '📍';
  const near = PLACES.map((p, i) => ({ p, i, d: Math.hypot(p.x - P.x, p.z - P.z) }))
    .filter(o => o.p !== P && !o.p.home && worldOf(o.p.x, o.p.z) === w && o.d > 60 && o.d < 30000)
    .sort((a, b) => a.d - b.d).slice(0, 3)
    .map(o => ({ name: o.p.name, i: o.i, x: o.p.x, z: o.p.z, d: o.d, dir: expDir(P.x, P.z, o.p.x, o.p.z), kind: o.p.stop ? EXP_KIND[o.p.stop.kind] || '' : '' }));
  return { name: P.name, icon, kind: q && S ? kind + ' · near ' + S.name : kind, lead, facts: facts.slice(0, 4), state: st ? st[0] : '', capital: st ? st[1] : '',
    hello: lg ? { lang: lg[0], word: lg[2], native: lg[1], means: lg[3] } : null, near, w };
}
// one question about the place, from what the card showed: its state, what kind of place it is, or which way the next place lies
function expQuestion(C, P, seed) {
  const R = [];
  if (C.state) R.push(() => ({ text: 'Which state or territory is ' + C.name + ' in?', right: C.state, pool: STATES.map(s => s[0]), fact: C.name + ' is in ' + C.state + (C.capital ? ', whose capital is ' + C.capital : '') + '.' }));
  if (P.stop && EXP_KIND[P.stop.kind]) R.push(() => ({ text: 'What is ' + C.name + '?', right: EXP_KIND[P.stop.kind], pool: [...new Set(Object.values(EXP_KIND))], fact: P.stop.note }));
  if (C.near.length) R.push(() => { const n = C.near[0]; return { text: 'From ' + C.name + ', which way is ' + n.name + '?', right: n.dir, pool: EXP_PTS, fact: n.name + ' is ' + fmtD(n.d) + ' ' + n.dir + ' of ' + C.name + '. Look for it on the compass.' }; });
  if (C.hello) R.push(() => ({ text: 'How would you greet people here, in ' + C.hello.lang + '?', right: C.hello.word, pool: [...new Set(LANGS.map(l => l[2]))], fact: '"' + C.hello.word + '" means ' + C.hello.means + ' in ' + C.hello.lang + '.' }));
  if (!R.length) return null;
  const Q = R[Math.abs(seed | 0) % R.length](), rnd = makeRng(seed * 1.37 + 0.5), c = lrnChoices(Q.right, Q.pool, 4, rnd);
  return { title: '🧭 Explorer\'s question', text: Q.text, opts: c.opts, ans: c.ans, kind: 'explore', fact: Q.fact, place: C.name };
}

function expOpen(P, gp, r, again) {
  exp.again = !!again; exp.P = P; exp.card = expCard(P, gp.px, gp.pz); exp.on = true; exp.t = 0; exp.then = []; exp.keys = {};
  exp.seed = (exp.seed + 1 + PLACES.indexOf(P) * 7) | 0;
  exp.ang = Math.atan2(gp.px - P.x, gp.pz - P.z);   // start from where you stand, looking at it
  exp.dist = P.stop && CK[P.stop.kind] ? Math.max(70, Math.min(200, CK[P.stop.kind].rad * 0.45)) : 110;
  expShow(true);
  if (!again && typeof bh !== 'undefined') bh.out.push('explore:' + P.name.replace(/:/g, ' '));   // counts for Daily 3 and the parent report (play.js)
  if (typeof lqSay === 'function') { const C = exp.card; lqSay([C.name + '.', C.kind + '.', C.lead, ...C.facts, C.state ? 'You are in ' + C.state + '.' : '', C.hello ? 'Say ' + C.hello.word + '.' : ''], true); }
}
function expDefer(f) { if (exp.on) exp.then.push(f); else f(); }   // a task waits until you are done looking
function expClose(r) {
  if (!exp.on) return;
  exp.on = false; expShow(false);
  if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
  const Q = expQuestion(exp.card, exp.P, exp.seed);
  if (Q && !exp.again && typeof lrnAsk === 'function') lrnAsk(Q);   // the question (and its coins) comes with the first visit only
  const T = exp.then; exp.then = []; T.forEach(f => f());
}
function expPin(i) {   // 1-3: put a near-by place on the compass (the binoculars' pin)
  const n = exp.card && exp.card.near[i]; if (!n) return '';
  bino.pin = { name: n.name, x: n.x, z: n.z }; return '📍 ' + n.name + ' pinned · ' + fmtD(n.d) + ' ' + n.dir;
}
// the drone: round the place, a little above it, always looking at it; never inside a hill or a building
function expCam(dt) {
  const P = exp.P, K = exp.keys; exp.t += dt;
  const turn = (K.ArrowRight || K.KeyD ? 1 : 0) - (K.ArrowLeft || K.KeyA ? 1 : 0), zoom = (K.ArrowDown || K.KeyS ? 1 : 0) - (K.ArrowUp || K.KeyW ? 1 : 0);
  if (!exp.drag) exp.ang += (turn * 1.1 + (turn ? 0 : 0.16)) * dt;   // it drifts round by itself until you take over
  exp.dist = Math.max(35, Math.min(320, exp.dist * Math.exp(zoom * dt * 0.9)));
  const base = Math.max(drawnHeight(P.x, P.z), solidAt(P.x, P.z, 1e6)), ty = base + 8 + exp.dist * 0.08;
  const sheet = typeof innerWidth !== 'undefined' && innerWidth <= 760 ? exp.dist * 0.85 : 0;   // on a phone the card is a sheet over the lower half: frame the place above it
  const cx = P.x + Math.sin(exp.ang) * exp.dist, cz = P.z + Math.cos(exp.ang) * exp.dist;
  const cy = Math.max(ty + exp.dist * 0.32, drawnHeight(cx, cz) + 6, solidAt(cx, cz, 1e6) + 5);
  camX += (cx - camX) * Math.min(1, dt * 3); camY += (cy - camY) * Math.min(1, dt * 3); camZ += (cz - camZ) * Math.min(1, dt * 3);
  if (exp.t < dt * 1.5) { camX = cx; camY = cy; camZ = cz; }
  let fx = P.x - camX, fy = ty - sheet - camY, fz = P.z - camZ; const l = Math.hypot(fx, fy, fz) || 1;
  camFX = fx / l; camFY = fy / l; camFZ = fz / l;
}
function expKey(k, e, down) {
  if (down && !e.repeat && (k === 'Escape' || k === 'KeyE' || k === 'Enter' || k === 'NumpadEnter' || k === 'Space')) { expClose(run); return; }
  if (down && !e.repeat && /^Digit[1-3]$/.test(k)) { const m = expPin(+k[5] - 1); if (m) award(run, 0, m); expPaint(); return; }
  exp.keys[k] = down;
}

// ---- the card (browser only) ----
const expEsc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function expShow(on) {
  if (typeof document === 'undefined') return;
  if (!exp.el) {
    const d = document.createElement('div'); d.id = 'exp'; document.body.appendChild(d); exp.el = d;
    d.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.pin !== undefined) { const m = expPin(+b.dataset.pin); if (m) award(run, 0, m); expPaint(); }
      else if (b.dataset.go) expClose(run);
      else if (b.dataset.say) { const C = exp.card; lqSay([C.name + '.', C.lead, ...C.facts], true); }
    });
  }
  document.body.classList.toggle('exp', on); exp.el.className = on ? 'on' : '';
  if (on) expPaint();
}
function expPaint() {
  if (!exp.el || !exp.card) return;
  const C = exp.card, pin = bino.pin && bino.pin.name;
  exp.el.innerHTML = '<div class="ecard"><div class="ek">' + C.icon + ' ' + expEsc(C.kind) + '</div><h2>' + expEsc(C.name) + '</h2>' + (C.lead ? '<p class="el">' + expEsc(C.lead) + '</p>' : '') +
    (C.facts.length ? '<ul>' + C.facts.map(f => '<li>' + expEsc(f) + '</li>').join('') + '</ul>' : '') +
    '<div class="es">' + (C.state ? '<span>🗺 ' + expEsc(C.state) + (C.capital ? ' · capital ' + expEsc(C.capital) : '') + '</span>' : '') +
    (C.hello ? '<span>🗣 ' + expEsc(C.hello.native) + ' · <b>' + expEsc(C.hello.word) + '</b> (' + expEsc(C.hello.lang) + ')</span>' : '') + '</div>' +
    (C.near.length ? '<div class="en"><div class="enh">Near by · pin one to go there next</div>' + C.near.map((n, i) => '<button data-pin="' + i + '"' + (pin === n.name ? ' class="pinned"' : '') + '><kbd>' + (i + 1) + '</kbd> ' +
      expEsc(n.name) + ' <small>' + (n.kind ? expEsc(n.kind) + ' · ' : '') + fmtD(n.d) + ' ' + n.dir + '</small>' + (pin === n.name ? ' 📍' : '') + '</button>').join('') + '</div>' : '') +
    '<div class="eb"><button data-say="1" title="Read it out">🔊</button><button data-go="1" class="ego">' + (exp.again ? 'Done' : 'Done · then a quick question') + ' <kbd>E</kbd></button></div></div>' +
    '<div class="etop">🚁 ' + (document.body.classList.contains('tphone') ? 'drag to fly round · pinch for closer or farther' : 'drag or ← → to fly round · W/S closer or farther') + '</div>';
}
if (typeof addEventListener === 'function' && typeof document !== 'undefined') {
  const fingers = new Map(); let pinch = 0;   // two fingers: pinch the drone closer or farther
  const spread = () => { const p = [...fingers.values()]; return p.length > 1 ? Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) : 0; };
  addEventListener('pointerdown', e => { if (exp.on && e.button === 0 && !e.target.closest('#exp .ecard')) { fingers.set(e.pointerId, [e.clientX, e.clientY]); pinch = spread(); exp.drag = fingers.size === 1; exp.mx = e.clientX; } });
  const lift = e => { fingers.delete(e.pointerId); pinch = spread(); exp.drag = false; };
  addEventListener('pointerup', lift); addEventListener('pointercancel', lift);
  addEventListener('pointermove', e => {
    if (!exp.on) return;
    if (fingers.has(e.pointerId)) fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (fingers.size > 1) { const d = spread(); if (pinch > 20 && d > 20) exp.dist = Math.max(35, Math.min(320, exp.dist * pinch / d)); pinch = d; return; }
    if (!exp.drag) return; exp.ang -= (e.clientX - exp.mx) * 0.008; exp.mx = e.clientX; });
  addEventListener('wheel', e => { if (exp.on) exp.dist = Math.max(35, Math.min(320, exp.dist * Math.exp(Math.sign(e.deltaY) * 0.12))); }, { passive: true });
}
