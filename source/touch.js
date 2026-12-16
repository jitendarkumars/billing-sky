// ---- phone and tablet: a drag stick for the left thumb, one smart button and the ride's own for the right, the rest in a ☰ menu ----
// (shown only on touch screens; every control presses the same keys as the keyboard. What the smart button does: hud-phone.js)
(function () {
  if (typeof window === 'undefined' || (!('ontouchstart' in window) && !(navigator.maxTouchPoints > 0))) return;
  document.body.classList.add('tphone');
  const pad = document.createElement('div');
  pad.id = 'touchpad';
  const keyOf = code => code === 'Space' ? ' ' : code === 'Escape' ? 'Escape' : code.replace('Key', '').toLowerCase();
  const send = (code, type) => dispatchEvent(new KeyboardEvent(type, { code, key: keyOf(code), bubbles: true }));
  const tap = code => { send(code, 'keydown'); setTimeout(() => send(code, 'keyup'), 60); };
  const el = (tag, cls, html, parent) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; (parent || pad).appendChild(e); return e; };
  const press = (b, down, up) => {   // a button that looks pressed while your finger is on it
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); b.classList.add('dn'); down(); });
    const end = e => { if (!b.classList.contains('dn')) return; e.preventDefault(); b.classList.remove('dn'); if (up) up(); };
    b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end); b.addEventListener('pointerleave', end);
  };

  // left thumb: put it down anywhere low on the left and drag. Sideways steers, up speeds up, down slows down
  const zone = el('div', 'tzone'), base = el('div', 'tbase', '<i class="tknob"></i><span>◀ ▶<br>drag</span>', zone), knob = base.firstChild;
  const held = {}, hold = (code, on) => { if (!!held[code] === on) return; held[code] = on; send(code, on ? 'keydown' : 'keyup'); };
  let sid = null, ox = 0, oy = 0, was = null, now = {};
  const R = 56, home = () => { base.style.left = ''; base.style.top = ''; base.classList.remove('on'); knob.style.transform = ''; };
  const stick = e => {
    let dx = e.clientX - ox, dy = e.clientY - oy; const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; }
    knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    was = stickRead(dx / R, dy / R, was); const keysOnly = funSeated() || modePick.on;   // rides, games and the travel list read A and D; everything else the push itself
    input.stick = keysOnly ? null : was.steer;
    hold('KeyA', keysOnly && was.a); hold('KeyD', keysOnly && was.d); hold('KeyW', was.w); hold('KeyS', was.s);
    hold('ShiftLeft', was.full && phoneSprint(now));
  };
  zone.addEventListener('pointerdown', e => {
    if (sid !== null) return; e.preventDefault(); sid = e.pointerId; try { zone.setPointerCapture(sid); } catch (_) { /* old browsers */ }
    const r = zone.getBoundingClientRect(); ox = e.clientX; oy = e.clientY;
    base.style.left = (ox - r.left) + 'px'; base.style.top = (oy - r.top) + 'px'; base.classList.add('on'); stick(e);
  });
  zone.addEventListener('pointermove', e => { if (e.pointerId === sid) stick(e); });
  const drop = () => { sid = null; was = null; input.stick = null; for (const k of ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'ShiftLeft']) hold(k, false); home(); };
  const let_go = e => { if (e.pointerId === sid) drop(); };
  for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) zone.addEventListener(k, let_go);

  // right thumb: the smart button (what it does changes with what is round you) and, beside and above it, what this ride can do
  const right = el('div', 'tright'), act = el('button', 'tact', '', right); act.hidden = true; let actKey = '';
  press(act, () => { if (actKey) tap(actKey); });
  const B = {}; let shown = '';
  for (const k in PHONE_BTN) {
    const [ic, w, code, keep] = PHONE_BTN[k], b = B[k] = el('button', 'tbtn', '<b>' + ic + '</b><small>' + w + '</small>', right); b.hidden = true; b.dataset.k = k;
    if (keep) press(b, () => send(code, 'keydown'), () => send(code, 'keyup')); else press(b, () => tap(code));
  }
  // under the map: the view, and the camera
  const side = el('div', 'tside');
  press(el('button', 'ttop', '👁', side), () => tap('KeyC')); press(el('button', 'ttop', '📷', side), () => tap('KeyP'));
  side.children[0].setAttribute('aria-label', 'Change view'); side.children[1].setAttribute('aria-label', 'Take a photo');
  // a call, the home button or another app: nothing stays pressed
  const all_up = () => { drop(); for (const b of right.querySelectorAll('.tbtn.dn')) { b.classList.remove('dn'); const q = PHONE_BTN[b.dataset.k]; if (q[3]) send(q[2], 'keyup'); } };
  addEventListener('blur', all_up); document.addEventListener('visibilitychange', () => { if (document.hidden) all_up(); });

  // top left: pause, and the menu with everything else, each with a picture and a word
  const pause = el('button', 'ttop tpause', '⏸'); press(pause, () => tap('Escape'));
  const menuB = el('button', 'ttop tmenub', '☰'); const menu = el('div', 'tmenu');
  const MENU = [['🗺', 'India map', 'KeyY'], ['📍', 'Local map', 'KeyM'], ['🪂', 'Travel', 'KeyL'], ['🚲', 'On or off', 'KeyF'], ['🎡', 'Play here', 'KeyQ', 'walk'], ['⏩', 'Cruise', 'KeyG'],
    ['📷', 'Photo', 'KeyP'], ['🎞', 'Photo mode', 'KeyP', '', 1], ['👁', 'View', 'KeyC'], ['🔍', 'What is this?', 'KeyX'], ['🔭', 'Binoculars', 'KeyB', 'walk'], ['📱', 'Phone', 'KeyI'],
    ['🕐', 'Skip time', 'KeyN'], ['🌦', 'Weather', 'KeyK'], ['🍂', 'Season', 'KeyU'], ['📻', 'Radio', 'KeyJ'], ['🎵', 'Music', 'KeyO'], ['🔊', 'Sound', 'KeyV'], ['🚙', 'Crew jeep', 'Tab'], ['👥', 'Pilots', 'KeyH']];
  if (document.fullscreenEnabled) MENU.push(['⛶', 'Full screen', 'full']);
  menu.innerHTML = '<div class="tmh">Menu<button class="tmx" aria-label="Close">✕</button></div><div class="tmg">' +
    MENU.map((m, i) => '<button data-i="' + i + '"' + (m[3] ? ' data-only="' + m[3] + '"' : '') + '><b>' + m[0] + '</b>' + m[1] + '</button>').join('') + '</div>';
  const menuOpen = on => { drop(); menu.classList.toggle('on', on); document.body.classList.toggle('tmenu-on', on); };
  press(menuB, () => menuOpen(!menu.classList.contains('on')));
  menu.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    menuOpen(false); if (b.dataset.i === undefined) return;
    const m = MENU[+b.dataset.i];
    if (m[2] === 'full') { try { const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen({ navigationUI: 'hide' }); if (p && p.catch) p.catch(() => {}); } catch (_) { /* not allowed here */ } return; }
    setTimeout(() => { if (m[4]) dispatchEvent(new KeyboardEvent('keydown', { code: m[2], key: 'P', shiftKey: true, bubbles: true })); else tap(m[2]); }, 30);
  });

  // the reserve parachute: big and red, shown only in wing trouble (game.js shows it)
  const tz = el('button', 'tbtn tres', '<b>🪂</b><small>Reserve</small>'); tz.id = 'tz'; press(tz, () => tap('KeyZ'));

  // the message pill (game.js fills it): tap it to read everything in full
  const tip = document.getElementById('tip'); let tipT = 0;
  if (tip) tip.addEventListener('pointerdown', e => { e.preventDefault(); tip.classList.toggle('open'); clearTimeout(tipT); if (tip.classList.contains('open')) tipT = setTimeout(() => tip.classList.remove('open'), 9000); });

  // pop-ups and status lines written for the keyboard: take the keys out (hud-phone.js)
  const clean = node => { if (!node) return; const fix = () => { const t = node.textContent, c = phoneNoKeys(t); if (c !== t && node.childElementCount === 0) node.textContent = c; }; new MutationObserver(fix).observe(node, { childList: true, characterData: true, subtree: true }); fix(); };
  for (const id of ['toast', 'rboost']) clean(document.getElementById(id));
  // game.js calls this a few times a second with what the big button should do
  window.touchActSet = (a, st) => {
    const lab = a ? a.label : '';
    if (act.dataset.l !== lab) { act.dataset.l = lab; act.hidden = !a; if (a) { const i = lab.indexOf(' '); act.innerHTML = '<b>' + lab.slice(0, i) + '</b>' + lab.slice(i + 1); act.classList.remove('pop'); void act.offsetWidth; act.classList.add('pop'); } }
    actKey = a ? a.key : ''; now = st = st || {};
    const L = phoneButtons(st, actKey), sig = L.join() + '|' + st.gear + '|' + (st.cool || 0);
    if (sig !== shown) {
      shown = sig;
      for (const k in B) { const on = L.includes(k), b = B[k]; if (b.hidden === on) { if (!on && b.classList.contains('dn')) { b.classList.remove('dn'); if (PHONE_BTN[k][3]) send(PHONE_BTN[k][2], 'keyup'); } b.hidden = !on; } }
      B.gearUp.lastChild.textContent = B.gearDn.lastChild.textContent = 'Gear ' + st.gear; B.gearUp.disabled = st.gear >= 4; B.gearDn.disabled = st.gear <= 1;
      B.boost.lastChild.textContent = st.cool ? st.cool + ' s' : 'Boost'; B.boost.classList.toggle('wait', !!st.cool);
    }
    for (const b of menu.querySelectorAll('[data-only]')) b.disabled = b.dataset.only === 'walk' && !st.walking;
  };
  document.body.appendChild(pad);
})();
