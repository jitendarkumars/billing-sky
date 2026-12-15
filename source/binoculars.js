// ---- binoculars: on foot, B raises them to your eyes. Look round with the mouse (drag) or A/D W/S and the arrows; the
// wheel, Q/E or +/- zoom from 2x to 20x, smoothly, as a zoom binocular's ring does. The field of view is a real one: an
// 8x pair shows about 6 degrees. The more you zoom, the slower you pan and the more your hands shake; hold Shift to brace
// against something and steady the view. The laser rangefinder reads the distance to the ground under the cross and its
// height, names the place you are looking at, and Enter pins it on the compass so you can decide to go there.
// B or Esc puts them away, and you turn to face the way you were looking.
// The logic is DOM-free (the tests run it in node); the eyepiece is a canvas drawn only in the browser.
const BINO_FOV = 50;                 // degrees across at 1x: so 8x shows ~6.3 degrees, like a real 8x42
const BINO_MIN = 2, BINO_MAX = 20;
const bino = { on: false, yaw: 0, pitch: 0, zoom: 8, zt: 8, keys: {}, drag: false, mx: 0, my: 0, t: 0, readT: 0, read: null, pin: null, el: null };

function binoCan(gp) { return flow.mode === 'flight' && flow.endless && (gp.state === 'walking' || gp.state === 'landed') && !(typeof ride !== 'undefined' && ride.on); }
function binoOpen(gp) {
  if (bino.on || !binoCan(gp)) return false;
  bino.on = true; bino.yaw = gp.heading; bino.pitch = -0.004; bino.zoom = 1.6; bino.zt = 8; bino.keys = {}; bino.read = null; bino.readT = 0;
  if (typeof input !== 'undefined') for (const q of ['w', 's', 'a', 'd', 'space', 'run']) input[q] = false;
  binoShow(true);
  return true;
}
function binoClose(gp) {
  if (!bino.on) return;
  bino.on = false; bino.keys = {}; bino.drag = false;
  if (gp) gp.heading = bino.yaw;   // you turn to face where you were looking
  binoShow(false);
  if (typeof game !== 'undefined' && game.snapCamera) game.snapCamera();
}
const binoFov = () => BINO_FOV / bino.zoom;
function binoZoom(f) { bino.zt = Math.max(BINO_MIN, Math.min(BINO_MAX, bino.zt * f)); }

// one frame: turn, zoom, shake, and place the camera at your eyes
function binoStep(gp, dt) {
  if (!bino.on) return;
  if (!binoCan(gp)) { binoClose(gp); return; }
  const K = bino.keys, fovR = binoFov() * DEG;
  const yawIn = (K.KeyA || K.ArrowLeft ? 1 : 0) - (K.KeyD || K.ArrowRight ? 1 : 0), pIn = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0);
  const rate = 0.35 + fovR * 1.6;   // rad/s: a slow sweep at 20x, a quick one at 2x
  bino.yaw += yawIn * rate * dt; bino.pitch = Math.max(-1.2, Math.min(1.3, bino.pitch + pIn * rate * 0.8 * dt));
  const zin = (K.KeyE || K.Equal || K.NumpadAdd ? 1 : 0) - (K.KeyQ || K.Minus || K.NumpadSubtract ? 1 : 0);
  if (zin) binoZoom(Math.exp(zin * 1.1 * dt));
  bino.zoom += (bino.zt - bino.zoom) * Math.min(1, dt * 6);
  bino.t += dt;
  // hands: a slow sway with breathing and a little tremor, growing with the zoom; Shift braces them
  const sh = (K.ShiftLeft || K.ShiftRight ? 0.2 : 1) * 0.00011 * bino.zoom, t = bino.t;
  const jy = sh * (Math.sin(t * 1.3) * 1.0 + Math.sin(t * 3.7 + 1) * 0.5 + Math.sin(t * 11 + 2) * 0.18), jp = sh * (Math.sin(t * 0.9 + 0.5) * 1.1 + Math.sin(t * 4.3) * 0.4);
  const yaw = bino.yaw + jy, pitch = bino.pitch + jp, cp = Math.cos(pitch);
  camX = gp.px + Math.sin(bino.yaw) * 0.45; camZ = gp.pz + Math.cos(bino.yaw) * 0.45;   // at your eyes, just in front of your own head
  camY = Math.max(gp.py + 0.5, drawnHeight(camX, camZ) + 1.6);
  camFX = Math.sin(yaw) * cp; camFY = Math.sin(pitch); camFZ = Math.cos(yaw) * cp;
  bino.readT -= dt; if (bino.readT <= 0) { bino.readT = 0.1; bino.read = binoLook(camX, camY, camZ, bino.yaw, bino.pitch, binoFov()); binoPaint(); }
}

// what is under the cross: the laser range to the ground (or null past 40 km / into the sky), the height there, and the
// nearest named place close to the line of sight
function binoLook(x, y, z, yaw, pitch, fovDeg) {
  const cp = Math.cos(pitch), dx = Math.sin(yaw) * cp, dy = Math.sin(pitch), dz = Math.cos(yaw) * cp;
  let range = null;
  // the laser stops on the ground or on a building, wall or roof (solid.js)
  const under = t => { const px = x + dx * t, pz = z + dz * t, py = y + dy * t; return py < terrainHeight(px, pz) || (typeof solidAt === 'function' && py < solidAt(px, pz, 1e6, true)); };
  for (let t = 4, prev = 0; t < 40000; prev = t, t += Math.max(2, t * 0.012)) {
    if (under(t)) {   // went under: home in on the crossing
      let a = prev, b = t; for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if (under(m)) b = m; else a = m; }
      range = (a + b) / 2; break;
    }
  }
  const hx = range === null ? 0 : x + dx * range, hz = range === null ? 0 : z + dz * range;
  const alt = range === null ? null : terrainHeight(hx, hz) - altOffset(hx, hz);
  // a place counts when the cross is on it, anywhere from its ground to 60 m up (within a quarter of the view, at least
  // 1 degree), or when the laser lands within 250 m of it
  const lim = Math.max(1, fovDeg * 0.25) * DEG, w = typeof worldOf === 'function' ? worldOf(x, z) : -1;
  let best = null, bestA = lim;
  for (const p of PLACES) {
    if (p.x === undefined || p.z === undefined) continue;
    const px = p.x - x, pz = p.z - z, d = Math.hypot(px, pz);
    if (d < 60 || d > 40000 || (w >= 0 && worldOf(p.x, p.z) !== w)) continue;
    const gy = terrainHeight(p.x, p.z), py = Math.max(gy - y, Math.min(gy + 60 - y, d * dy / Math.max(0.05, cp)));   // the nearest height on its 60 m column
    let a = Math.acos(Math.max(-1, Math.min(1, (px * dx + py * dy + pz * dz) / Math.hypot(px, py, pz))));
    if (range !== null && Math.hypot(hx - p.x, hz - p.z) < 250) a = Math.min(a, lim * 0.5);
    if (a < bestA) { bestA = a; best = { name: p.name, x: p.x, z: p.z, d }; }
  }
  const brg = ((yaw / DEG) % 360 + 360) % 360;
  return { range, alt, place: best, brg };
}
const BINO_PTS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
function binoPin(gp) {   // Enter: pin the place under the cross (or the spot itself) on the compass; again on nothing clears it
  const R = bino.read; if (!R) return '';
  if (R.place) { bino.pin = { name: R.place.name, x: R.place.x, z: R.place.z }; return '📍 ' + R.place.name + ' pinned on your compass'; }
  if (R.range !== null) {
    const cp = Math.cos(bino.pitch);
    bino.pin = { name: 'Spot ' + BINO_PTS[Math.round(R.brg / 45) % 8], x: gp.px + Math.sin(bino.yaw) * cp * R.range, z: gp.pz + Math.cos(bino.yaw) * cp * R.range };
    return '📍 That spot is pinned on your compass · ' + fmtD(R.range);
  }
  bino.pin = null; return 'Pin cleared';
}
function binoPinStep(gp) {   // reached a pin: it comes off
  if (bino.pin && Math.hypot(bino.pin.x - gp.px, bino.pin.z - gp.pz) < 120) { const n = bino.pin.name; bino.pin = null; return n; }
  return '';
}

// ---- the eyepiece (browser only) ----
function binoShow(on) {
  if (typeof document === 'undefined') return;
  if (!bino.el) {
    const d = document.createElement('div'); d.id = 'bino';
    d.innerHTML = '<canvas></canvas><div class="bret"></div><div class="btop">drag or A/D W/S to look · wheel, Q/E or +/− to zoom · hold Shift to steady · Enter pins it · B or Esc puts them away</div><div class="bread"></div>';
    document.body.appendChild(d); bino.el = d;
    addEventListener('resize', () => { if (bino.on) binoMask(); });
  }
  bino.el.className = on ? 'on' : ''; document.body.classList.toggle('bino', on);
  if (on) { binoMask(); binoPaint(); }
}
function binoMask() {   // black all round two overlapping round eyepieces, with a soft dark rim
  const c = bino.el.querySelector('canvas'), W = c.width = innerWidth, H = c.height = innerHeight, x = c.getContext('2d');
  x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
  const r = Math.min(H * 0.47, W * 0.3), off = r * 0.62;
  x.globalCompositeOperation = 'destination-out';
  for (const s of [-1, 1]) { const cx = W / 2 + s * off, gr = x.createRadialGradient(cx, H / 2, r * 0.82, cx, H / 2, r); gr.addColorStop(0, '#000'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.beginPath(); x.arc(cx, H / 2, r, 0, 6.283); x.fill(); }
  x.globalCompositeOperation = 'source-over';
}
function binoPaint() {
  if (!bino.el || !bino.on) return;
  const R = bino.read, z = bino.zoom.toFixed(1) + '×', fov = binoFov().toFixed(1) + '°';
  let h = '<span class="bz">' + z + '</span><span>' + fov + ' view</span>';
  if (R) {
    h += '<span>' + BINO_PTS[Math.round(R.brg / 45) % 8] + ' ' + Math.round(R.brg) + '°</span>';
    h += '<span>' + (R.range === null ? 'range —' : '⟷ ' + fmtD(R.range) + (R.alt !== null ? ' · ' + Math.round(R.alt).toLocaleString('en-IN') + ' m high' : '')) + '</span>';
    if (R.place) h += '<span class="bp">📍 ' + R.place.name.replace(/[&<>]/g, '') + ' · ' + fmtD(R.place.d) + ' · Enter to pin</span>';
  }
  if (bino.pin) h += '<span class="bpin">pinned: ' + bino.pin.name.replace(/[&<>]/g, '') + '</span>';
  bino.el.querySelector('.bread').innerHTML = h;
}
function binoKey(k, e, down) {
  if (down && !e.repeat && (k === 'Escape' || k === 'KeyB')) { binoClose(g); return; }
  if (down && !e.repeat && (k === 'Enter' || k === 'NumpadEnter')) { const m = binoPin(g); if (m && typeof run !== 'undefined') award(run, 0, m); binoPaint(); return; }
  bino.keys[k] = down;
}
if (typeof addEventListener === 'function' && typeof document !== 'undefined') {
  addEventListener('pointerdown', e => { if (bino.on && e.button === 0) { bino.drag = true; bino.mx = e.clientX; bino.my = e.clientY; } });
  addEventListener('pointerup', () => { bino.drag = false; });
  addEventListener('pointermove', e => {
    if (!bino.on || !bino.drag) return;
    const k = binoFov() * DEG / Math.max(300, innerHeight);   // the view moves under your hand, whatever the zoom
    bino.yaw -= (e.clientX - bino.mx) * k; bino.pitch = Math.max(-1.2, Math.min(1.3, bino.pitch - (e.clientY - bino.my) * k));   // as a mouse-look: right turns right, down looks down
    bino.mx = e.clientX; bino.my = e.clientY;
  });
  addEventListener('wheel', e => { if (bino.on) binoZoom(Math.exp(-Math.sign(e.deltaY || e.deltaX) * 0.12)); }, { passive: true });
}
