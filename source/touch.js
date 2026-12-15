// ---- phone and tablet: a drag stick for the left thumb, one big smart button for the right, the rest in a ☰ menu ----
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
  let sid = null, ox = 0, oy = 0;
  const R = 58, home = () => { base.style.left = ''; base.style.top = ''; base.classList.remove('on'); knob.style.transform = ''; };
  const stick = e => {
    let dx = e.clientX - ox, dy = e.clientY - oy; const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; }
    knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    const nx = dx / R, ny = dy / R;
    hold('KeyA', nx < -0.35); hold('KeyD', nx > 0.35); hold('KeyW', ny < -0.45); hold('KeyS', ny > 0.5);
    hold('ShiftLeft', ny < -0.45 && d >= R && g.state === 'walking');   // pushed all the way: run
  };
  zone.addEventListener('pointerdown', e => {
    if (sid !== null) return; e.preventDefault(); sid = e.pointerId; try { zone.setPointerCapture(sid); } catch (_) { /* old browsers */ }
    const r = zone.getBoundingClientRect(); ox = e.clientX; oy = e.clientY;
    base.style.left = (ox - r.left) + 'px'; base.style.top = (oy - r.top) + 'px'; base.classList.add('on'); stick(e);
  });
  zone.addEventListener('pointermove', e => { if (e.pointerId === sid) stick(e); });
  const let_go = e => { if (e.pointerId !== sid) return; sid = null; for (const k of ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'ShiftLeft']) hold(k, false); home(); };
  zone.addEventListener('pointerup', let_go); zone.addEventListener('pointercancel', let_go);

  // right thumb: the smart button (what it does changes with what is round you), jump, and boost
  const act = el('button', 'tact'); act.hidden = true; let actKey = '';
  press(act, () => { if (actKey) tap(actKey); });
  const jump = el('button', 'tbtn tjump', '<b>⤒</b><small>Jump</small>');
  press(jump, () => send('Space', 'keydown'), () => send('Space', 'keyup'));
  const boost = el('button', 'tbtn tboost', '<b>🚀</b><small>Boost</small>');
  press(boost, () => tap('KeyB'));

  // top left: pause, and the menu with everything else, each with a picture and a word
  const pause = el('button', 'ttop tpause', '⏸'); press(pause, () => tap('Escape'));
  const menuB = el('button', 'ttop tmenub', '☰'); const menu = el('div', 'tmenu');
  const MENU = [['🗺', 'Map of India', 'KeyY'], ['🪂', 'How to travel', 'KeyL'], ['🚲', 'Get on or off', 'KeyF'], ['⏩', 'Cruise', 'KeyG'],
    ['📷', 'Photo', 'KeyP'], ['🔍', 'What is this?', 'KeyX'], ['🔭', 'Binoculars', 'KeyB', 'walk'], ['📱', 'Phone', 'KeyI']];
  menu.innerHTML = '<div class="tmh">Menu<button class="tmx" aria-label="Close">✕</button></div><div class="tmg">' +
    MENU.map((m, i) => '<button data-i="' + i + '"' + (m[3] ? ' data-only="' + m[3] + '"' : '') + '><b>' + m[0] + '</b>' + m[1] + '</button>').join('') + '</div>';
  const menuOpen = on => { menu.classList.toggle('on', on); document.body.classList.toggle('tmenu-on', on); };
  press(menuB, () => menuOpen(!menu.classList.contains('on')));
  menu.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    menuOpen(false); if (b.dataset.i !== undefined) setTimeout(() => tap(MENU[+b.dataset.i][2]), 30);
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
    actKey = a ? a.key : '';
    st = st || {};
    const j = st.flying ? 'Down' : 'Jump'; if (jump.dataset.l !== j) { jump.dataset.l = j; jump.innerHTML = '<b>' + (st.flying ? '⤓' : '⤒') + '</b><small>' + j + '</small>'; }
    boost.hidden = !(st.flying || st.vehicle);
    for (const b of menu.querySelectorAll('[data-only]')) b.disabled = b.dataset.only === 'walk' && !st.walking;
  };
  document.body.appendChild(pad);
})();
