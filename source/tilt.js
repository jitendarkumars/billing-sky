// ---- tilt to steer (phones and tablets, Settings › Tilt steering): lean the device left or right like a steering wheel,
// upright or flat, in portrait or landscape. The device's orientation (beta, gamma) gives the direction gravity pulls in
// the device's own frame; turned with the screen's rotation, its sideways part is how far you lean. On iPhone and iPad
// the browser asks first: DeviceOrientationEvent.requestPermission() has to be called straight from a tap (settingsSet).
// The keys and the touch buttons still win when held. tiltRoll and tiltSteerOf are DOM-free (the tests run them) ----
const TILT = { dead: 4, full: 24, smooth: 0.25 };   // degrees of lean: none inside the dead zone, full bank at 24
const tilt = { on: false, flip: false, live: false, steer: 0, raw: 0, t: 0, ask: '' };
// the lean to the right of the screen, in degrees (-90..90), from the device's beta and gamma (degrees) and the screen's
// rotation (0, 90, 180 or 270: the content turned that far anticlockwise with the device)
function tiltRoll(beta, gamma, angle) {
  const b = beta * Math.PI / 180, c = gamma * Math.PI / 180, a = (angle || 0) * Math.PI / 180;
  const gx = Math.cos(b) * Math.sin(c), gy = -Math.sin(b);     // gravity in the device's frame: x to its right, y to its top
  const sx = gx * Math.cos(a) - gy * Math.sin(a);              // ... and toward the right of the screen as it is shown
  return Math.asin(Math.max(-1, Math.min(1, sx))) * 180 / Math.PI;
}
// a lean as steering: -1..1, positive to the left (as flyIn.steer and the A key); a dead zone, then a smooth ramp
function tiltSteerOf(roll, flip) {
  const m = Math.abs(roll); if (m <= TILT.dead) return 0;
  const u = Math.min(1, (m - TILT.dead) / (TILT.full - TILT.dead)), s = -Math.sign(roll) * u * u * (3 - 2 * u);
  return flip ? -s : s;
}
function tiltAngle() {
  try { if (screen.orientation && typeof screen.orientation.angle === 'number') return screen.orientation.angle; } catch (e) { /* old browser */ }
  return typeof window.orientation === 'number' ? (window.orientation + 360) % 360 : 0;
}
function tiltEvent(e) {
  if (!tilt.on || e.beta === null || e.gamma === null || e.beta === undefined) return;
  tilt.raw = tiltRoll(e.beta, e.gamma, tiltAngle());
  tilt.steer += (tiltSteerOf(tilt.raw, tilt.flip) - tilt.steer) * TILT.smooth;
  tilt.live = true; tilt.t = performance.now();
}
let tiltListening = false;
function tiltListen() { if (!tiltListening && typeof window !== 'undefined' && 'DeviceOrientationEvent' in window) { addEventListener('deviceorientation', tiltEvent); tiltListening = true; } }
// mode: 'off', 'on' or 'flip'. fromTap: called straight from a tap, so the iPhone's permission prompt may be shown
function tiltSet(mode, fromTap) {
  tilt.on = mode === 'on' || mode === 'flip'; tilt.flip = mode === 'flip'; tilt.live = false; tilt.steer = 0;
  if (!tilt.on) return;
  if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) { tilt.ask = 'none'; return; }
  const D = window.DeviceOrientationEvent;
  if (typeof D.requestPermission === 'function') {   // iOS / iPadOS Safari: only from a tap, and only once granted
    if (!fromTap) {   // a fresh page: ask on the next tap anywhere (the browser shows its prompt then)
      if (tilt.ask === 'granted') { tiltListen(); return; }
      tilt.ask = 'tap';
      const once = () => { removeEventListener('click', once, true); if (tilt.on && tilt.ask === 'tap') tiltSet(tilt.flip ? 'flip' : 'on', true); };
      addEventListener('click', once, true);
      return;
    }
    D.requestPermission().then(r => {
      tilt.ask = r;
      if (r === 'granted') { tiltListen(); if (typeof toast === 'function') toast('📱 Tilt steering on', 'lean the device left and right to turn'); }
      else if (typeof toast === 'function') toast('📱 Motion access was not allowed', 'Tilt steering needs it: allow it in the browser, then turn tilt on again');
    }).catch(() => { tilt.ask = 'denied'; });
    return;
  }
  tiltListen(); tilt.ask = 'granted';
}
// mergeInput (game.js): the lean, if it is fresh (a device that stops sending orientation lets go of the steering)
function tiltNow() { return tilt.on && tilt.live && performance.now() - tilt.t < 500 ? tilt.steer : null; }
if (typeof settings !== 'undefined' && settings.tilt !== 'off') tiltSet(settings.tilt, false);   // settings.js loads first
