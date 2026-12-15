// ---- gamepad: any standard controller presses the same keys as the keyboard, so every mode just works ----
// Left stick or d-pad steer (A / D) and set speed (W / S; d-pad down is Q, the place's ride or game). In flight: A dive (Space), B climb (S), X interact (E),
// Y photo (P), LB ride picker (L), RB get on / off (F), LT boost (B), RT cruise (G), Back camera (C), Start menu (Esc),
// right stick click switches to the ground crew (Tab).
// In menus: A is Enter and B is Escape.
(function () {
  if (!navigator.getGamepads) return;
  const held = {};   // code -> pressed by the pad
  const send = (type, code) => dispatchEvent(new KeyboardEvent(type, { code, key: code === 'Space' ? ' ' : code.replace('Key', '').toLowerCase(), bubbles: true }));
  const set = (code, on) => { if (!!held[code] === on) return; held[code] = on; send(on ? 'keydown' : 'keyup', code); };
  const BTN = ['Space', 'KeyS', 'KeyE', 'KeyP', 'KeyL', 'KeyF', 'KeyB', 'KeyG', 'KeyC', 'Escape'];
  let seen = false;
  function poll() {
    requestAnimationFrame(poll);
    const pads = navigator.getGamepads(); let p = null;
    for (const q of pads) if (q && q.connected) { p = q; break; }
    if (!p) { if (seen) { for (const c in held) set(c, false); seen = false; } return; }
    if (!seen) { seen = true; if (window.game && game.toast) game.toast('🎮 Gamepad ready'); }
    const b = i => !!(p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > 0.5));
    const ax = p.axes[0] || 0, ay = p.axes[1] || 0, menu = !(window.game && game.inFlight && game.inFlight());
    if (menu) {   // menus: d-pad / stick move, A confirm, B back
      set('Enter', b(0)); set('Escape', b(1) || b(9)); set('KeyI', b(10));
      set('ArrowLeft', ax < -0.5 || b(14)); set('ArrowRight', ax > 0.5 || b(15)); set('ArrowUp', ay < -0.5 || b(12)); set('ArrowDown', ay > 0.5 || b(13));
      for (const c of ['KeyA', 'KeyD', 'KeyW', 'Space', 'KeyS', 'KeyE', 'KeyP', 'KeyL', 'KeyF', 'KeyB', 'KeyG', 'KeyC', 'KeyQ', 'Tab']) set(c, false);
      return;
    }
    for (const c of ['Enter', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) set(c, false);
    set('KeyA', ax < -0.35 || b(14)); set('KeyD', ax > 0.35 || b(15)); set('KeyW', ay < -0.45 || b(12));
    set('KeyS', ay > 0.45 || b(1)); set('KeyQ', b(13));   // d-pad down: get on or off the place's own ride (fun.js)
    const sos = !!(window.game && game.inTrouble && game.inTrouble());   // wing trouble: Y throws the reserve instead of taking a photo
    for (let i = 0; i < BTN.length; i++) if (i !== 1 && !(i === 3 && sos)) set(BTN[i], b(i));
    set('KeyZ', sos && b(3)); if (sos) set('KeyP', false);
    { const lx = p.axes[2] || 0, ly = p.axes[3] || 0; if (window.game && game.look && Math.hypot(lx, ly) > 0.2) game.look(lx * 14, ly * 9); }   // right stick: look about on foot
    set('Tab', b(11));
    set('KeyI', b(10));   // left stick click: the phone (Yatra feed)   // right stick click: switch between your pilot and the crew's driver
  }
  addEventListener('gamepadconnected', () => { if (!seen) poll.started || (poll.started = 1, requestAnimationFrame(poll)); });
  if ([...navigator.getGamepads()].some(q => q)) { poll.started = 1; requestAnimationFrame(poll); }
})();
// ---- rumble: the controller shakes on the big moments (Settings › Rumble). Chrome and Edge drive a standard pad's
// motors through vibrationActuator.playEffect('dual-rumble'); other browsers have no rumble, and nothing happens. A phone
// with navigator.vibrate (Android) gives a short buzz instead while no pad is connected; iPhone has none ----
const rumble = { on: typeof settings === 'undefined' || !!settings.rumble, t: 0 };
// [strong motor 0..1, weak motor 0..1, milliseconds] for each moment; a landing grows with how hard it was
function rumbleOf(kind, k) {
  if (kind === 'crash') return [1, 0.8, 450];
  if (kind === 'collapse') return [0.7, 0.5, 320];
  if (kind === 'thunder') return [0.35, 0.15, 700];
  if (kind === 'land') { const v = Number(k) || 0; return v < 1.5 ? null : [Math.min(0.9, 0.15 + v * 0.12), Math.min(0.6, v * 0.08), Math.round(Math.min(260, 80 + v * 30))]; }
  return null;
}
function rumbleFor(kind, k) {
  if (!rumble.on) return false;
  const R = rumbleOf(kind, k); if (!R) return false;
  const now = typeof performance !== 'undefined' ? performance.now() : 0;
  if (now - rumble.t < 150) return false;   // one at a time
  rumble.t = now;
  let pad = null;
  try { for (const q of (navigator.getGamepads ? navigator.getGamepads() : [])) if (q && q.connected) { pad = q; break; } } catch (e) { /* no pads */ }
  const A = pad && pad.vibrationActuator;
  if (A && typeof A.playEffect === 'function' && (!A.effects || A.effects.includes('dual-rumble'))) {
    A.playEffect('dual-rumble', { startDelay: 0, duration: R[2], strongMagnitude: R[0], weakMagnitude: R[1] }).catch(() => {});
    return true;
  }
  if (!pad && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function' && document.getElementById('touchpad')) { try { navigator.vibrate(Math.round(R[2] * 0.6)); } catch (e) { /* blocked */ } return true; }
  return false;
}
settingsLate = true;   // settings.js may change tilt and rumble from now on
