// ---- WebGPU engine (WebGL 2 where there is none: webgl.js), cameras, input, HUD, test hooks ----
const GRID_N = 128;                       // verts per clipmap edge
const RINGS = [20, 80, 320, 1280];        // meters per cell per ring
const CAM_MODES = 3;
const SCR_W = () => canvas.width, SCR_H = () => canvas.height;

const g = {};
const ap = {};
const input = { w: false, s: false, a: false, d: false, space: false, run: false, stick: null };   // stick: a thumb's steering, -1 right .. 1 left (touch.js), or null
// mouse / touch steering (endless): point where you want to go. Left-right banks toward it,
// pointing high climbs (uses lift energy), pointing low dives. T turns it off and on.
const mouse = { on: true, live: false, x: 0, y: 0, rest: false, rx: 0, ry: 0 };   // rest: the keys are steering and the mouse lies still
const flyIn = { w: false, s: false, a: false, d: false, space: false, steer: 0, up: 0, down: 0, run: false, jump: false };
const walkPoseIn = { phase: 0, spd: 0, air: 0, veh: 0, slope: [0, 0], turn: 0 }, hang = { down: 0, phase: 0, v: 0, ground: false };
function mergeInput() {
  flyIn.w = input.w; flyIn.a = input.a; flyIn.d = input.d; flyIn.s = input.s; flyIn.space = input.space; flyIn.steer = flyIn.up = flyIn.down = 0;
  flyIn.run = input.run; flyIn.jump = input.space;
  flyIn.strafe = eye.now && eye.lock && g.state === 'walking';
  if (input.stick !== null) { flyIn.steer = input.stick; return flyIn; }   // a thumb on the stick steers, as far as it is pushed
  if (eye.now && g.state === 'walking') {   // your own eyes: the mouse turns your head (eyeTurn), and only at the edge of the screen does it keep turning you
    if (!eye.lock && !MDL_TOUCH && mouse.on && mouse.live && Math.abs(mouse.x) > 0.45) flyIn.steer = -Math.sign(mouse.x) * 0.6;
    return flyIn;
  }
  const ts = typeof tiltNow === 'function' ? tiltNow() : null;
  if (ts !== null) flyIn.steer = ts;   // tilt steering (tilt.js) instead of pointing: a thumb on the screen is not a pointer then
  else if (flow.endless && mouse.on && mouse.live) {
    // A or D takes the steering from a mouse left lying to one side, until the mouse is moved again
    if (input.a || input.d) { mouse.rest = true; mouse.rx = mouse.x; mouse.ry = mouse.y; }
    else if (mouse.rest && Math.hypot(mouse.x - mouse.rx, mouse.y - mouse.ry) > 0.04) mouse.rest = false;
    if (mouse.rest) return flyIn;
    const dz = 0.06, mx = Math.abs(mouse.x) < dz ? 0 : mouse.x - Math.sign(mouse.x) * dz;
    { const q = Math.min(1, Math.abs(mx) / 0.3); flyIn.steer = -Math.sign(mx) * (0.45 * q + 0.55 * q * q); }   // fine near the middle, a full bank a third of the way out
    if (g.state === 'flying') {
      if (g.arcade && !wtBusy(g)) { flyIn.up = Math.max(0, Math.min(1, (-mouse.y - 0.13) / 0.27)); flyIn.down = Math.max(0, Math.min(1, (mouse.y - 0.16) / 0.27)); }   // the further up or down you point, the harder you climb or dive
      else { if (mouse.y < -0.38) flyIn.s = true; if (mouse.y > 0.5) flyIn.space = true; }
    }
    if (g.state === 'vehicle' && g.veh === VEH.HELI) { if (mouse.y < -0.38) flyIn.jump = true; if (mouse.y > 0.5) flyIn.run = true; }
  }
  return flyIn;
}
addEventListener('pointermove', e => { if (e.pointerType === 'touch') return;   // a thumb on the stick or a button is not a mouse pointing the way
  mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5; mouse.live = true; });
document.addEventListener('pointerleave', () => { mouse.live = false; });
addEventListener('blur', () => { mouse.live = false; });
let camMode = 0, camSwing = 0;
// orbit view (camera mode 2): a close camera that circles you; starts side-on, turn it with the wheel, right-drag or [ ]
let camOrb = Math.PI / 2, camOrbH = 0.25, camOrbD = 1;
// seeing through your own eyes on foot and on some rides (garden.js): the mouse, a drag or a finger looks round
const eyeFoot = () => flow.mode === 'flight' && flow.endless && g.state === 'walking' && !funSeated() && !ride.on && !yj.on && !(run.dead > 0) && (camMode === 1 || camMode === 0 && eye.foot);
addEventListener('pointerlockchange', () => { eye.lock = document.pointerLockElement === canvas; });
addEventListener('pointerdown', e => { if (e.target === canvas && e.pointerType === 'mouse' && e.button === 0 && eye.now && g.state === 'walking' && mouse.on && canvas.requestPointerLock) { try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (_) { /* not allowed here: moving the mouse still looks round */ } } });
const eyePt = { id: -1, x: 0, y: 0 };
addEventListener('pointermove', e => {
  if (!eye.now || !mouse.on) { eyePt.id = -1; return; }
  if (eye.lock) { eyeTurn(e.movementX, e.movementY); return; }
  if (e.pointerType !== 'mouse' && e.target !== canvas) return;   // the walking thumb is not the looking one
  const drag = e.buttons & 1, look = e.pointerType === 'mouse' ? drag || g.state === 'walking' && !funSeated() : drag && e.target === canvas;
  if (look && eyePt.id === e.pointerId) { const dx = e.clientX - eyePt.x, dy = e.clientY - eyePt.y; if (Math.abs(dx) + Math.abs(dy) < 160) eyeTurn(dx * (drag ? 1.4 : 1), dy); }
  eyePt.id = e.pointerId; eyePt.x = e.clientX; eyePt.y = e.clientY;
});
const MDL_TOUCH_UI = typeof document !== 'undefined' && !!document.body && ('ontouchstart' in window || navigator.maxTouchPoints > 0);
const CAM_NAMES = ['Chase view', 'First person', MDL_TOUCH_UI ? 'Orbit view · drag on the screen to circle round' : 'Orbit view · wheel or right-drag or [ ] to circle round · Shift+wheel to zoom'];
addEventListener('wheel', e => {
  if (camMode !== 2 || flow.mode === 'title') return;
  if (e.shiftKey) camOrbD = Math.max(0.5, Math.min(2.5, camOrbD * (1 + Math.sign(e.deltaY || e.deltaX) * 0.1)));
  else camOrb += (e.deltaY || e.deltaX) * 0.004;
}, { passive: true });
let orbDrag = false, orbX = 0, orbY = 0, orbId = -1;
addEventListener('pointerdown', e => { if (camMode === 2 && (e.button === 2 || e.pointerType === 'touch' && e.target === canvas)) { orbDrag = true; orbId = e.pointerId; orbX = e.clientX; orbY = e.clientY; } });
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => { if (e.button === 2 || e.pointerId === orbId && e.pointerType === 'touch') orbDrag = false; });
addEventListener('pointermove', e => {
  if (!orbDrag || e.pointerId !== orbId) return;
  camOrb += (e.clientX - orbX) * 0.008; camOrbH = Math.max(-0.15, Math.min(1.2, camOrbH + (e.clientY - orbY) * 0.005));
  orbX = e.clientX; orbY = e.clientY;
});
addEventListener('contextmenu', e => { if (camMode === 2 && flow.mode !== 'title') e.preventDefault(); });
// game flow: title -> brief -> flight -> debrief (DOM screens live in ui.js)
const flow = { mode: 'title', mission: 0, endT: 0, onEnd: null, endless: false };
const camGlue = { on: false, x: 0, y: 0, z: 0 };
let camX = 0, camY = 0, camZ = 0, camFX = 0, camFY = 0, camFZ = 0, camFov = 60;   // camFov: degrees, as last drawn (a shot recipe keeps it)
const vpMat = new Float32Array(16), invVP = new Float32Array(16), invVPView = new Float32Array(16);
const scripted = { on: false, frame: 0, rec: new Uint8Array(90 * 60), recN: 0, done: false };
const frameTimes = new Float32Array(4096);
let frameN = 0, gpuTimes = null, gpuQuerySet = null, gpuQueryBuf = null;

function buildObjRot(out, g2, withPitch) {
  const h = g2.heading, r = g2.roll, p = withPitch ? g2.pitch : 0;
  const ch = Math.cos(h), sh = Math.sin(h);
  const cr = Math.cos(r), sr = Math.sin(r);
  const cp = Math.cos(p), sp = Math.sin(p);
  // R = Ry(h) * Rz(r) * Rx(-p), column-major: the same body->world turn as vbody() in vehicles.js (+pitch lifts
  // the nose, +roll lifts the right side, i.e. banks left as A does). It has to be a true rotation: the old
  // matrix had two signs flipped, so the wing swung out of a turn instead of into it, and past ~45 degrees of
  // bank (arcade full bank is 50, a spiral 62) it went flat and then mirrored inside-out.
  const m00 = ch * cr, m01 = -ch * sr * cp - sh * sp, m02 = -ch * sr * sp + sh * cp;
  const m10 = sr,      m11 = cr * cp,             m12 = cr * sp;
  const m20 = -sh * cr, m21 = sh * sr * cp - ch * sp, m22 = sh * sr * sp + ch * cp;
  out[0] = m00; out[1] = m10; out[2] = m20; out[3] = 0;
  out[4] = m01; out[5] = m11; out[6] = m21; out[7] = 0;
  out[8] = m02; out[9] = m12; out[10] = m22; out[11] = 0;
  out[12] = out[13] = out[14] = 0; out[15] = 1;   // about the pilot: writeObj adds where that is from the camera
}

function updateCamera(dt, time) {
  if (shot.on) { const C = shot.cam; camX = C.x; camY = C.y; camZ = C.z; camFX = C.fx; camFY = C.fy; camFZ = C.fz; return; }   // someone's shot (shots.js)
  if (photo.on) { photoCam(dt); return; }   // photo mode (photomode.js): a free camera round the frozen moment
  if (typeof MD !== 'undefined' && MD.in && run.on && (MD.view > 0 || MD.hold > 0 || MD.aarti.on || !eyeFoot()) && mandirCam(dt)) { eye.now = false; camGlue.on = false; return; }   // your own eyes inside stay your own eyes, except at darshan   // inside a temple (mandir.js): close behind you, never through a wall
  if (run.on && jootaCam(g)) { eye.now = false; camGlue.on = false; return; }   // you, taking off your shoes at a temple's door (aadar.js)
  if (exp.on) { if (g.state !== 'walking' || !run.on) expClose(run); else { expCam(dt); return; } }   // exploring a place (explore.js): the drone round it
  if (bino.on) { binoStep(g, dt); if (bino.on) return; }   // binoculars (binoculars.js): at your eyes, looking where you turn
  eye.now = eyeFoot() || (flow.mode === 'flight' && eyeSeat() && !(run.dead > 0) && camMode !== 2);
  if (eye.lock && !eye.now) { try { document.exitPointerLock(); } catch (_) { /* gone already */ } }
  if (eye.now) {
    const seat = funSeated(), A = fun.on, d = seat && A && A.T ? funDir(A.T, A.s) : null;
    const O = eyeStep(g, dt, time, !comfort.shake, seat, d ? Math.asin(Math.max(-0.95, Math.min(0.95, d[1]))) * 0.8 : 0);
    camX = O[0]; camY = O[1]; camZ = O[2]; camFX = O[3]; camFY = O[4]; camFZ = O[5];
    if (!seat && !eye.told) { eye.told = 1; hudToast.textContent = MDL_TOUCH ? 'Drag on the screen to look round' : 'Move the mouse to look round · click to hold it · C for the view from behind'; hudToast.className = 'on'; toastT = 4; }
    scanLensCam(); camGlue.on = false; return;
  }
  let tx, ty, tz, lx, ly, lz;
  const dirX = Math.sin(g.heading), dirZ = Math.cos(g.heading);
  if (flow.mode === 'title') { // slow orbit around the pilot on the launch meadow, valley behind
    const a = Math.PI + Math.sin(time * 0.07) * 0.9;
    tx = g.px + Math.sin(a) * 14; tz = g.pz + Math.cos(a) * 14; ty = g.py + 3.0;
    lx = g.px; ly = g.py + 3.5; lz = g.pz + 6;
    camX = tx; camY = ty; camZ = tz;
    camFX = lx - camX; camFY = ly - camY; camFZ = lz - camZ;
    const fl0 = Math.hypot(camFX, camFY, camFZ) || 1;
    camFX /= fl0; camFY /= fl0; camFZ /= fl0;
    return;
  }
  if ((camMode === 0 || ride.on || (g.state === 'vehicle' && g.veh >= VEH.PLANE)) && flow.endless) { // high chase (always for the aeroplane and rocket: the close cameras sit inside them): glider in the lower third, the course ahead clear
    const back = 26 + Math.max(0, Math.min(60, g.airspeed - (g.cruiseV || 0)) - 20) * 0.4;
    camSwing += ((g.state === 'flying' ? g.roll : 0) - camSwing) * Math.min(1, 0.04);
    const sw = camSwing * 26;   // swing out to the side of a turn so the banked wing shows its depth
    tx = g.px - dirX * back + dirZ * sw; tz = g.pz - dirZ * back - dirX * sw; ty = g.py + 11 - Math.abs(camSwing) * 7;
    lx = g.px + dirX * 70; ly = g.py + 2; lz = g.pz + dirZ * 70;
    if (yj.on && yj.mode === JM.TRAIN) { // riding the express: from out beside the door, the rake curving ahead
      tx = g.px - dirX * 14 + dirZ * 9; tz = g.pz - dirZ * 14 - dirX * 9; ty = g.py + 4.5;
      lx = g.px + dirX * 30; ly = g.py + 1; lz = g.pz + dirZ * 30;
    } else if (ride.on) { // a ride between hubs: from outside, off to one side, so you see what you are riding
      const [b, sd, up, to] = ride.kind === HUB.AIR ? [44, 20, 10, 8] : ride.kind === HUB.RAIL ? [16, 13, 4.5, 24] : [15, 8, 3.5, 4];
      tx = g.px - dirX * b + dirZ * sd; tz = g.pz - dirZ * b - dirX * sd; ty = g.py + up;
      lx = g.px + dirX * to; ly = g.py; lz = g.pz + dirZ * to;
    } else if (g.state === 'walking' || g.state === 'inflating') { // on foot: close over-the-shoulder camera
      tx = g.px - dirX * 6.5; tz = g.pz - dirZ * 6.5; ty = g.py + 1.6;
      lx = g.px + dirX * 8; ly = g.py + 0.4; lz = g.pz + dirZ * 8;
    } else if (g.state === 'vehicle') { // bike / skis: low chase that stretches with speed; helicopter: wider
      const heli = g.veh === VEH.HELI, b = heli ? 17 : g.veh === VEH.TRAIN ? 22 : g.veh === VEH.RAFT ? 10 : 6.5 + Math.min(2, Math.abs(g.vspd) * 0.04);   // stays close at speed: you are in the picture, not a dot down the road
      tx = g.px - dirX * b; tz = g.pz - dirZ * b; ty = g.py + (heli ? 6 : g.veh === VEH.TRAIN ? 7 : g.veh === VEH.RAFT ? 4 : 2.2);
      if (g.veh === VEH.TRAIN) { tx += dirZ * 14; tz -= dirX * 14; }   // off to the side: watch the train wind along the valley
      lx = g.px + dirX * (heli ? 20 : 10); ly = g.py + (heli ? 0 : 0.2); lz = g.pz + dirZ * (heli ? 20 : 10);
      if (g.veh === VEH.PLANE) { tx = g.px - dirX * 34; tz = g.pz - dirZ * 34; ty = g.py + 9; lx = g.px + dirX * 30; ly = g.py + 2; lz = g.pz + dirZ * 30; }
      else if (g.veh === VEH.JET) { tx = g.px - dirX * 8; tz = g.pz - dirZ * 8; ty = g.py + 2.6; lx = g.px + dirX * 12; ly = g.py + 0.5; lz = g.pz + dirZ * 12; }
      else if (g.veh === VEH.BOAT) { tx = g.px - dirX * 11; tz = g.pz - dirZ * 11; ty = g.py + 3.6; lx = g.px + dirX * 14; ly = g.py; lz = g.pz + dirZ * 14; }
      else if (g.veh === VEH.ROCKET) {   // the rocket: from the side on the pad, below and behind in the climb, above in orbit
        const sp = g.rk >= 3 ? 1 : 0, R = g.rk === 0 || g.rk === 1 ? 95 : 70 + sp * 40, a = g.heading - Math.PI * 0.62;   // the side away from the tower
        tx = g.px + Math.sin(a) * R; tz = g.pz + Math.cos(a) * R; ty = g.py + (g.rk <= 1 ? 22 : sp ? 45 : 6);
        lx = g.px; ly = g.py + (g.rk <= 1 ? 26 : sp ? -40 : 18); lz = g.pz;
        if (g.rk === 3 || g.rk >= 5) {   // in orbit: behind and above the rocket, looking north over India and down as you climb
          const el = g.moon ? -0.3 : orbitLookEl(ORBIT_ALT + (g.rkX || 0)), ce = Math.cos(el), back = g.moon ? 26 : 150;   // at the Moon: close behind the lander
          tx = g.px - dirX * back; tz = g.pz - dirZ * back; ty = g.py + (g.moon ? 9 : 70);
          lx = tx + dirX * ce * 1000; ly = ty + Math.sin(el) * 1000; lz = tz + dirZ * ce * 1000;
        }
      }
    }
    if (run.dead > 0) { // crash: pull back and look at the wreck
      const a = g.heading + Math.PI * 0.75 + (1.6 - run.dead) * 0.35;
      tx = run.wx + Math.sin(a) * 34; tz = run.wz + Math.cos(a) * 34; ty = run.wy0 + 14;
      lx = run.wx; ly = run.wy0 + 2; lz = run.wz;
    }
    const gr = terrainHeight(tx, tz) + 4; if (ty < gr) ty = gr;
  } else if (camMode === 0) { // chase
    camSwing += ((g.state === 'flying' ? g.roll : 0) - camSwing) * 0.04;
    tx = g.px - dirX * 17 + dirZ * camSwing * 14;
    tz = g.pz - dirZ * 17 - dirX * camSwing * 14;
    ty = g.py + 4.5;
    lx = g.px + dirX * 12; ly = g.py + 3.0; lz = g.pz + dirZ * 12;
  } else if (camMode === 1) { // risers
    tx = g.px + dirX * 1.2;
    tz = g.pz + dirZ * 1.2;
    ty = g.py + 1.4;
    lx = g.px + dirX * 30; ly = g.py + 7; lz = g.pz + dirZ * 30;
  } else { // orbit: close round the pilot at the chosen angle (side-on to start); distance suits what you're doing
    const R = (g.state === 'walking' || g.state === 'inflating' ? 6 : g.state === 'vehicle' ? (g.veh === VEH.HELI ? 20 : g.veh === VEH.TRAIN ? 24 : 9) : 13) * camOrbD;
    const a = g.heading + camOrb, ch = Math.cos(camOrbH);
    tx = g.px + Math.sin(a) * R * ch; tz = g.pz + Math.cos(a) * R * ch; ty = g.py + 0.6 + Math.sin(camOrbH) * R;
    const gr = drawnHeight(tx, tz) + 0.8; if (ty < gr) ty = gr;
    lx = g.px; ly = g.py + 0.3; lz = g.pz;
  }
  if (funSeated() && run.dead <= 0) { tx = fun.cam[0]; ty = fun.cam[1]; tz = fun.cam[2]; lx = fun.cam[3]; ly = fun.cam[4]; lz = fun.cam[5]; }   // on a ride (fun.js)
  if (scripted.on || ride.on || funSeated() || (g.state === 'vehicle' && ((g.veh === VEH.ROCKET && g.rk >= 2) || (g.veh === VEH.PLANE && g.vspd > 40)))) { // scripted flight, rides and the rocket in flight: the chase cam strictly
    camX = tx; camY = ty; camZ = tz;
    camFX = lx - camX; camFY = ly - camY; camFZ = lz - camZ;
  } else {
    // on a bike, skis, skates, the yak, the jeep or the boat the camera rides along with you and only eases the turns, so
    // it never falls further behind the faster you go (it used to trail ~v/3 m: 16 m back at 180 km/h)
    const glued = g.state === 'vehicle' && g.veh !== VEH.HELI && g.veh !== VEH.TRAIN && g.veh !== VEH.RAFT && g.veh !== VEH.PLANE && g.veh !== VEH.ROCKET && !ride.on && !(run.dead > 0);
    if (glued && camGlue.on) { const mx = g.px - camGlue.x, my = g.py - camGlue.y, mz = g.pz - camGlue.z; if (Math.hypot(mx, mz) < 60) { camX += mx; camY += my; camZ += mz; } }
    camGlue.on = glued; camGlue.x = g.px; camGlue.y = g.py; camGlue.z = g.pz;
    const k = Math.min(1, dt * (glued ? 5 : 3.2));
    camX += (tx - camX) * k; camY += (ty - camY) * k; camZ += (tz - camZ) * k;
    // never behind a wall, inside a building or under the ground, where the pilot would vanish
    if (camMode !== 1 && !(run.dead > 0) && Math.hypot(camX - g.px, camZ - g.pz) < 40) {
      const hy = g.py + 0.5, k = solidSight(g.px, hy, g.pz, camX, camY, camZ);
      if (k < 1) { const L = Math.hypot(camX - g.px, camY - hy, camZ - g.pz), q = Math.max(k, 1.2 / L); if (q < 1) { camX = g.px + (camX - g.px) * q; camY = hy + (camY - hy) * q; camZ = g.pz + (camZ - g.pz) * q; } }
    }
    camFX = lx - camX; camFY = ly - camY; camFZ = lz - camZ;
  }
  if (flow.endless && run.shake > 0.01 && comfort.shake) { // shake: two incommensurate sines, no allocation (off in Settings · reduce motion)
    const s = run.shake * 0.35;
    camX += Math.sin(time * 61) * s; camY += Math.sin(time * 47 + 1) * s; camZ += Math.sin(time * 53 + 2) * s;
    camFX += Math.sin(time * 37) * s * 0.01; camFY += Math.sin(time * 43) * s * 0.01;
  }
  { const f0 = Math.hypot(camFX, camFY, camFZ) || 1; camFX /= f0; camFY /= f0; camFZ /= f0; }
  if (flow.endless) scanLensCam();   // the Darshak lens swings the view to its target
  const fl = Math.hypot(camFX, camFY, camFZ) || 1;
  camFX /= fl; camFY /= fl; camFZ /= fl;
}

let device, canvas, ctx, depthTex, hdrTex, sampler, uniformBuf, postUniformBuf;
let queuesPerFrame = 0;
let pipelines = {}, bindLayouts = {}, bg0;

// ---- India in the background. The menu needs only the mountains behind it, so it comes up first and the other hundred
// places, their roads, towns and walls are built behind it, a few milliseconds at a time. Nobody can get into a half-built
// world: a button pressed early waits for the rest (with the loading screen up), and anything else that asks about a site
// or starts a flight finishes the work there and then (siteGate in noise.js) ----
const world = { job: null, from: 0, wait: null, ms: 0 };
function worldNear() { world.from = MDL.list.length; return placeLandmarks(true); }
function* worldJob() {
  MDL.busy = true; MDL.list.length = world.from;   // from the start again, in the one order that gives the world its numbers
  const marks = yield* landmarksJob(false), box = yield* boxCellsJob(marks);
  yield* mdlIndexJob();
  MDL.busy = false; yield; game.worldUp(box, marks.length / 12);
}
function worldRun(ms) {   // work for about this long; true when it is all done
  if (!world.job) return true;
  const t0 = performance.now(), job = world.job; siteGate = null; let done = false;
  try { do done = job.next().done; while (!done && performance.now() - t0 < ms); } catch (e) { world.job = null; MDL.busy = false; bootShow(''); throw e; }   // (the error listener puts the reason on the loading screen)
  world.ms += performance.now() - t0;
  if (done) { world.job = null; game.worldReady = true; setTimeout(gpuFine, 20000); } else siteGate = worldFinish;
  return done;
}
function worldFinish() { worldRun(Infinity); }
function worldStart() {
  world.job = worldJob(); siteGate = worldFinish;
  const tick = () => {
    if (!worldRun(document.hidden ? 500 : world.wait ? 60 : 14)) { setTimeout(tick, world.wait ? 0 : 1); return; }
    const w = world.wait; world.wait = null; bootGone();
    if (w) w();
  };
  setTimeout(tick, 60);   // the menu is drawn first
  const hold = (e, again) => {
    if (!world.job || flow.mode === 'flight') return;
    e.preventDefault(); e.stopImmediatePropagation(); world.wait = again; bootShow('Building the rest of India…');
  };
  addEventListener('click', e => { const b = e.target && e.target.closest && e.target.closest('button, a, [data-act]'); if (b) hold(e, () => { if (b.isConnected) b.click(); }); }, true);
  addEventListener('keydown', e => { if (!/^(Shift|Control|Alt|Meta|Tab)/.test(e.code) && !e.ctrlKey && !e.metaKey && !e.altKey) hold(e, () => { const o = { code: e.code, key: e.key, bubbles: true, cancelable: true }; dispatchEvent(new KeyboardEvent('keydown', o)); dispatchEvent(new KeyboardEvent('keyup', o)); }); }, true);
}

// the graphics were taken away (a phone does that to a page left in the background) or never worked: start the page again, the
// second time on WebGL 2 for the rest of this visit
const gpuLast = () => { try { return sessionStorage.getItem('gpu') || ''; } catch (e) { return ''; } };
function gpuGone(gl) {
  let n = 0; try { n = +sessionStorage.getItem('gpuN') || 0; sessionStorage.setItem('gpuN', n + 1); if (!gl) sessionStorage.setItem('gpu', 'gl'); } catch (e) { n = 9; }
  if (n > 2) return false;
  const go = () => { if (!document.hidden) location.reload(); }; document.addEventListener('visibilitychange', go); go();
  return true;
}
// twenty seconds of play: the graphics hold, so a later loss gets its full count of tries again
const gpuFine = () => { try { sessionStorage.removeItem('gpuN'); } catch (e) {} };

async function initGPU() {
  const land = Uint8Array.from(atob(WORLD_LAND_B64), c => c.charCodeAt(0)), landAt = Math.ceil((WG_CIRC + circTab().length) / 4) * 4 + LITE_ROADS;   // circTab grows when the roads are built: room is kept for them
  canvas = document.getElementById('cv');
  const how = (location.search.match(/[?&]gpu=(\w+)/) || [])[1] || gpuLast(), open = await gpuOpen(canvas, how), fmt = open.fmt;   // ?gpu=gl: WebGL 2 even where WebGPU works
  device = open.gl ? gpuLite(open.dev, landAt) : open.dev; ctx = open.ctx; game.gl = open.gl;
  device.lost.then(i => { if (i.reason !== 'destroyed') gpuGone(open.gl); });
  ctx.configure({ device, format: fmt, alphaMode: 'opaque' });
  fitCanvas();

  try {
    gpuQuerySet = device.createQuerySet({ type: 'timestamp', count: 4 });
    gpuQueryBuf = device.createBuffer({ size: 64, usage: GPUBufferUsage.QUERY_RESOLVE | GPUBufferUsage.COPY_SRC });
    gpuTimes = new Float64Array(4);
  } catch (e) { gpuQuerySet = null; }

  sampler = device.createSampler({ magFilter: 'linear', minFilter: 'linear' });

  // ---- buffers ----
  const U = device.limits.minUniformBufferOffsetAlignment || 256;
  uniformBuf = device.createBuffer({ size: LITE.on ? 256 : 32768, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  // the world's land (Natural Earth, 0.5-degree bits) after the per-frame values, written once: the Earth seen from orbit
  if (!LITE.on) device.queue.writeBuffer(uniformBuf, 256, land.buffer, 0, land.byteLength);
  postUniformBuf = device.createBuffer({ size: 64, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });

  // terrain clipmap grid (shared)
  const grid = new Float32Array((GRID_N + 1) * (GRID_N + 1) * 2);
  let gi = 0;
  for (let j = 0; j <= GRID_N; j++) for (let i = 0; i <= GRID_N; i++) {
    grid[gi++] = i / GRID_N * 2 - 1; grid[gi++] = j / GRID_N * 2 - 1;
  }
  const gridIdx = tileIndex(GRID_N);   // in tiles, so the ones out of view are left out (power.js)
  const gridBuf = device.createBuffer({ size: grid.byteLength, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST });
  device.queue.writeBuffer(gridBuf, 0, grid);
  const gridIdxBuf = device.createBuffer({ size: gridIdx.byteLength, usage: GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST });
  device.queue.writeBuffer(gridIdxBuf, 0, gridIdx);

  function mkVert(data) {
    const b = device.createBuffer({ size: (data.byteLength + 3) & ~3, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST });
    device.queue.writeBuffer(b, 0, data);
    return b;
  }
  function mkIdx(data) {
    const b = device.createBuffer({ size: (data.byteLength + 3) & ~3, usage: GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST });
    device.queue.writeBuffer(b, 0, data);
    return b;
  }
  function mkStorage(data) {
    const b = device.createBuffer({ size: Math.max(16, (data.byteLength + 15) & ~15), usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
    device.queue.writeBuffer(b, 0, data);
    return b;
  }

  // wing: interleaved pos+nrm dynamic
  buildWingIndices();
  const wingInter = new Float32Array(wingVCount * 6);
  const wingBuf = device.createBuffer({ size: wingInter.byteLength, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST });
  const wingIdxBuf = mkIdx(wingIdx);
  deformWing(g, 0); // fill once
  let wi = 0;
  for (let v = 0; v < wingVCount; v++) {
    wingInter[wi++] = wingPos[v * 3]; wingInter[wi++] = wingPos[v * 3 + 1]; wingInter[wi++] = wingPos[v * 3 + 2];
    wingInter[wi++] = wingNrm[v * 3]; wingInter[wi++] = wingNrm[v * 3 + 1]; wingInter[wi++] = wingNrm[v * 3 + 2];
  }
  device.queue.writeBuffer(wingBuf, 0, wingInter);
  game.wingInter = wingInter;
  game.wingBuf = wingBuf;
  game.wingIdxBuf = wingIdxBuf;

  // pilot character (dynamic: arms follow the brakes)
  buildCharacter(0, 0, 0);
  const charBuf = device.createBuffer({ size: charInter.byteLength, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST });
  device.queue.writeBuffer(charBuf, 0, charInter);
  game.charBuf = charBuf; game.charIdxBuf = mkIdx(charIdx);

  // lines dynamic
  const lineBuf = device.createBuffer({ size: lineGPU.byteLength, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST });

  // instances
  const trees = placeTrees(14000);
  const tea = placeTea();
  const houses = placeHouses();
  const flags = placeFlags();
  const jeeps = placeJeeps();
  const people = placePeople();
  const birds = placeBirds();
  const markers = placeThermalMarkers();
  const clouds = placeClouds();
  const flagBuf = mkStorage(flags.data);
  const teaBuf = mkStorage(tea.data);
  const peopleBuf = mkStorage(people), birdBuf = mkStorage(birds), cloudBuf = mkStorage(clouds);
  const markerBuf = mkStorage(markers.data);

  // monastery boxes
  const mon = monasteryPlacement();
  // [dx, base y, dz, sx, sy, sz, r, g, b, kind]  (box origin at its base)
  const monBoxes = [
    [0, -1, 0, 30, 1.6, 24, 0.70, 0.66, 0.60, 0],          // stone plinth
    [0, 0.6, 0, 24, 8, 18, 0.92, 0.89, 0.82, 0],           // main assembly hall, whitewashed
    [0, 5.6, 9.05, 24, 3, 0.2, 0.52, 0.12, 0.10, 0],       // maroon band under the eaves
    [0, 8.6, 0, 28, 3.2, 22, 0.90, 0.68, 0.14, 1],         // golden roof, lower tier
    [0, 11.4, 0, 12, 2.6, 10, 0.80, 0.18, 0.12, 0],        // upper storey, maroon
    [0, 14.0, 0, 15, 3.0, 12, 0.95, 0.74, 0.16, 1],        // golden roof, upper tier
    [0, 16.6, 0, 1.6, 3.4, 1.6, 0.98, 0.80, 0.25, 2],      // gilded finial
    [-19, 0.6, -6, 10, 6, 14, 0.90, 0.86, 0.78, 0],        // monks' quarters
    [-19, 6.6, -6, 11.5, 2, 15.5, 0.80, 0.16, 0.12, 1],
    [19, 0.6, -6, 10, 6, 14, 0.90, 0.86, 0.78, 0],
    [19, 6.6, -6, 11.5, 2, 15.5, 0.80, 0.16, 0.12, 1],
    [0, -0.5, 34, 11, 2.5, 11, 0.95, 0.95, 0.92, 0],       // stupa: stepped base
    [0, 2.0, 34, 8, 2.5, 8, 0.95, 0.95, 0.92, 0],
    [0, 4.5, 34, 6.5, 5.0, 6.5, 0.97, 0.97, 0.95, 0],      // bell
    [0, 9.5, 34, 2.6, 1.4, 2.6, 0.95, 0.95, 0.92, 0],
    [0, 10.9, 34, 2.2, 9, 2.2, 0.96, 0.76, 0.20, 2],       // gold spire
  ];
  const monInst = makeInstances(monBoxes.length);
  for (let i = 0; i < monBoxes.length; i++) {
    const b = monBoxes[i], o = i * 12;
    monInst[o] = mon.x + b[0]; monInst[o + 1] = mon.y + b[1]; monInst[o + 2] = mon.z + b[2];
    monInst[o + 3] = b[3]; monInst[o + 4] = b[4]; monInst[o + 5] = b[5];
    monInst[o + 6] = 0;
    monInst[o + 7] = b[6]; monInst[o + 8] = b[7]; monInst[o + 9] = b[8];
    monInst[o + 10] = i * 0.13; monInst[o + 11] = b[9];
  }
  SOL_EXTRA.length = 0;
  SCAN_TREES = trees; SCAN_HOUSES = houses;
  treesSet(trees.data, trees.count); treePilot = g;   // pines that catch a low real wing (landing.js)
  solidAddInstances(trees.data, trees.count); solidAddInstances(houses.data, houses.count);
  mdlReset();
  {   // Ahju station on the Kangra line, turned along the rails; only its house is solid
    const a = Math.atan2(railZ(STATION.x + 10) - railZ(STATION.x - 10), 20), y = railY(STATION.x);
    const h = 17 * Math.cos(a), e = railY(STATION.x + h), w = railY(STATION.x - h);
    MDL.list[mdlAdd('station', STATION.x, (e + w) / 2, STATION.z, 1, 1, 1, a, [1, 1, 1]) - 1][14] = Math.atan2(e - w, 34);   // the platform follows the grade
    SOL_EXTRA.push([STATION.x + 4.2 * Math.sin(a), y - 3, STATION.z - 4.2 * Math.cos(a), 10, 6.3, 4, a, 0, 0, 0, 0]);
  }
  // the monastery, its stupa and the parked jeeps are always models: their solid shape comes from models.js
  mdlAdd('monastery', mon.x, mon.y, mon.z, 1, 1, 1, 0, [1, 1, 1]); mdlAdd('stupa', mon.x, mon.y - 0.5, mon.z + 34, 11, 20.4, 11, 0, [1, 1, 1]);
  for (let i = 0; i < jeeps.length; i += 12) mdlLean(mdlAdd('jeeptop', jeeps[i], jeeps[i + 1], jeeps[i + 2], 1, 1, 1, jeeps[i + 6], [jeeps[i + 7], jeeps[i + 8], jeeps[i + 9]]), 1.22, 0.78);
  const treeBox = boxCells(mdlTrees(trees)), treeBuf = mkStorage(treeBox.data), houseBuf = mkStorage(mdlHouses(houses));
  const marks = worldNear();   // the Himalaya now, for the view behind the menu; the rest of India follows (worldStart)
  mdlIndex();
  const markBox = boxCells(marks), monBuf = mkStorage(markBox.data);
  game.boxCells = { trees: treeBox.cells, mon: markBox.cells };
  sunSh.src = [treeBox, markBox, { data: mdlHouses(houses) }, flags, { data: people }]; sunSh.boxAt = null;   // what throws a shadow

  // windsocks: per sock two SO structs {pos vec4, kind vec4}: the pole, then the sock at the pole top
  const sockData = new Float32Array(SOCKS.length * 2 * 8);
  SOCKS.forEach((s, i) => {
    const o = i * 16;
    sockData[o] = s.x; sockData[o + 1] = s.y; sockData[o + 2] = s.z;              // pole, kind 0
    sockData[o + 8] = s.x; sockData[o + 9] = s.y + 5.8; sockData[o + 10] = s.z;   // sock
    sockData[o + 12] = 1; sockData[o + 13] = WIND.x; sockData[o + 14] = WIND.z;     // kind = (1, wind.x, wind.z)
  });
  const sockBuf = mkStorage(sockData);
  game.sockData = sockData; game.sockBuf = sockBuf;
  const sockLocal = new Float32Array(14 * 4); // 7x7: x,y,z,u
  let sli = 0;
  for (let r = 0; r < 2; r++) for (let s = 0; s < 7; s++) {
    const a = s / 7 * Math.PI * 2;
    sockLocal[sli++] = Math.cos(a); sockLocal[sli++] = r; sockLocal[sli++] = Math.sin(a); sockLocal[sli++] = r;
  }
  const sockLocalBuf = mkVert(sockLocal);
  const sockIdx = new Uint32Array(6 * 7 * 2);
  let sk = 0;
  for (let s = 0; s < 7; s++) {
    const a = s, b = (s + 1) % 7, c = a + 7, d = b + 7;
    sockIdx[sk++] = a; sockIdx[sk++] = c; sockIdx[sk++] = b;
    sockIdx[sk++] = b; sockIdx[sk++] = c; sockIdx[sk++] = d;
  }
  const sockIdxBuf = mkIdx(sockIdx);

  // bird geometry: one triangle per bird (V silhouette), animated in the vertex shader
  const birdLocal = new Float32Array([-1, 0.12, 0, 0, 1, 0.12]);
  const birdBufV = mkVert(birdLocal);

  // cloud corners: billboard quad as 2 triangles
  const cloudCorners = new Float32Array([
    -1, -1, 1, -1, -1, 1, 1, -1, 1, 1, -1, 1,
  ]);
  const cloudBufC = mkVert(cloudCorners);

  // depth + hdr

  // ---- pipelines ----
  const uboLayout = device.createBindGroupLayout({
    entries: [{ binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } },
      { binding: 1, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: 'read-only-storage' } },
      { binding: 2, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } },   // the sun's shadows (shade.js)
      { binding: 3, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, texture: { sampleType: 'depth' } },
      { binding: 4, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, sampler: { type: 'comparison' } }],
  });
  const castLayout = device.createBindGroupLayout({   // while that picture is being drawn it cannot be looked at
    entries: [{ binding: 0, visibility: GPUShaderStage.VERTEX, buffer: { type: 'uniform' } }, { binding: 1, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } }, { binding: 2, visibility: GPUShaderStage.VERTEX, buffer: { type: 'uniform' } }],
  });
  // the real ground of the site worlds (dem.js), levelled under the hubs first
  const mkDem = () => {
    const circT = circTab(), tail = LITE.on ? liteLand(land) : [], all = new Float32Array(LITE.on ? landAt + tail.length : WG_CIRC + circT.length);
    all.set(DEM); all.set(WG_TAB, WG_SITE); all.set(circT, WG_CIRC); if (LITE.on) all.set(tail, landAt);
    const b = device.createBuffer({ size: all.byteLength, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST }); device.queue.writeBuffer(b, 0, all); return b;
  };   // the shaders' lookup tables (wgsl.js)
  const demBuf = mkDem();
  const postLayout = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } },
      { binding: 1, visibility: GPUShaderStage.FRAGMENT, texture: {} },
      { binding: 2, visibility: GPUShaderStage.FRAGMENT, sampler: {} },
      { binding: 3, visibility: GPUShaderStage.FRAGMENT, texture: {} },
    ],
  });
  const glowLayout = device.createBindGroupLayout({
    entries: [{ binding: 0, visibility: GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } }, { binding: 1, visibility: GPUShaderStage.FRAGMENT, texture: {} }, { binding: 2, visibility: GPUShaderStage.FRAGMENT, sampler: {} }],
  });
  const instLayout = device.createBindGroupLayout({
    entries: [{ binding: 0, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } }],
  });
  const objLayout = device.createBindGroupLayout({
    entries: [{ binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: 'uniform', hasDynamicOffset: true } }],
  });
  function mkLayout2(l1, l2) {
    return device.createPipelineLayout({ bindGroupLayouts: [l1, l2] });
  }
  // a shader that fails to compile otherwise leaves the scene silently blank: report each error with its line
  function mkShader(code) {
    const m = device.createShaderModule({ code });
    if (m.getCompilationInfo) m.getCompilationInfo().then(info => { for (const e of info.messages) if (e.type === 'error') console.error('WGSL ' + e.lineNum + ':' + e.linePos + ' ' + e.message + ' · ' + (code.split('\n')[e.lineNum - 1] || '').trim().slice(0, 120)); }).catch(() => { });
    return m;
  }

  const depthState = { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less' };
  const ringLayout = device.createBindGroupLayout({
    entries: [{ binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: 'uniform', hasDynamicOffset: true, minBindingSize: 32 } }],
  });
  const terrainMod = mkShader(TERRAIN_SHADER);
  pipelines.terrain = device.createRenderPipeline({
    layout: mkLayout2(uboLayout, ringLayout),
    vertex: { module: terrainMod, entryPoint: 'vs', buffers: [{ arrayStride: 8, attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x2' }] }] },
    fragment: { module: terrainMod, entryPoint: 'fs', targets: [{ format: 'rgba16float' }] },
    primitive: { topology: 'triangle-list', cullMode: 'none' },
    depthStencil: depthState,
  });
  const ringOffBuf = device.createBuffer({ size: 1024, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  game.ringOffData = new Float32Array(RINGS.length * 64); // one 256-byte slot per ring (dynamic offset)
  const ringBG = device.createBindGroup({ layout: ringLayout, entries: [{ binding: 0, resource: { buffer: ringOffBuf, size: 32 } }] });
  game.ringBG = ringBG; game.ringOffBuf = ringOffBuf;

  function instancedPipeline(code, vertexBuffers, topology) {
    const mod = mkShader(code);
    return device.createRenderPipeline({
      layout: mkLayout2(uboLayout, instLayout),
      vertex: { module: mod, entryPoint: 'vs', buffers: vertexBuffers },
      fragment: { module: mod, entryPoint: 'fs', targets: [{ format: 'rgba16float' }] },
      primitive: { topology: topology || 'triangle-list', cullMode: 'none' },
      depthStencil: depthState,
    });
  }
  const propVert = [{ arrayStride: 12, attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x3' }] }];
  pipelines.trees = instancedPipeline(PROP_SHADER, []);
  pipelines.tea = pipelines.trees;
  pipelines.houses = pipelines.trees;
  pipelines.mon = pipelines.trees;
  pipelines.people = pipelines.trees;
  game.cubeBGs = [treeBuf, teaBuf, houseBuf, monBuf, peopleBuf, flagBuf].map(buf =>
    device.createBindGroup({ layout: instLayout, entries: [{ binding: 0, resource: { buffer: buf } }] })
  );
  game.counts = { trees: trees.count, tea: tea.count, houses: houses.count, mon: marks.length / 12, people: 14, flags: flags.count };

  mdlInit(device, mkLayout2(uboLayout, instLayout), instLayout, mkShader(MODEL_SHADER), depthState);
  game.grassData = new Float32Array((GR_MAX + 1) * 12); game.grassBuf = device.createBuffer({ size: (GR_MAX + 1) * 48, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
  game.grassBG = device.createBindGroup({ layout: instLayout, entries: [{ binding: 0, resource: { buffer: game.grassBuf } }] });
  pipelines.grass = instancedPipeline(GRASS_SHADER, []);
  pipelines.sock = instancedPipeline(SOCK_SHADER, [{ arrayStride: 16, attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x4' }] }]);
  game.sockBG = device.createBindGroup({ layout: instLayout, entries: [{ binding: 0, resource: { buffer: sockBuf } }] });
  game.sockLocalBuf = sockLocalBuf; game.sockIdxBuf = sockIdxBuf;

  pipelines.birds = instancedPipeline(BIRD_SHADER, [{ arrayStride: 8, attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x2' }] }], 'triangle-list');
  game.birdBG = device.createBindGroup({ layout: instLayout, entries: [{ binding: 0, resource: { buffer: birdBuf } }] });
  game.birdVBuf = birdBufV;

  pipelines.clouds = instancedPipeline(CLOUD_SHADER, [{ arrayStride: 8, attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x2' }] }], 'triangle-list');
  pipelines.clouds2 = device.createRenderPipeline({
    layout: mkLayout2(uboLayout, instLayout),
    vertex: { module: mkShader(CLOUD_SHADER), entryPoint: 'vs', buffers: [{ arrayStride: 8, attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x2' }] }] },
    fragment: { module: mkShader(CLOUD_SHADER), entryPoint: 'fs', targets: [{ format: 'rgba16float', blend: { color: { srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha' }, alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' } } }] },
    primitive: { topology: 'triangle-list', cullMode: 'none' },
    depthStencil: { format: 'depth24plus', depthWriteEnabled: false, depthCompare: 'less-equal' },
  });
  pipelines.smoke = device.createRenderPipeline({
    layout: mkLayout2(uboLayout, instLayout),
    vertex: { module: mkShader(SMOKE_SHADER), entryPoint: 'vs', buffers: [{ arrayStride: 8, attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x2' }] }] },
    fragment: { module: mkShader(SMOKE_SHADER), entryPoint: 'fs', targets: [{ format: 'rgba16float', blend: { color: { srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha' }, alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' } } }] },
    primitive: { topology: 'triangle-list', cullMode: 'none' },
    depthStencil: { format: 'depth24plus', depthWriteEnabled: false, depthCompare: 'less-equal' },
  });
  pipelines.actors = instancedPipeline(ACTOR_SHADER, []);
  const dLayout = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } }] });
  pipelines.darshan = device.createRenderPipeline({
    layout: mkLayout2(uboLayout, dLayout),
    vertex: { module: mkShader(DARSHAN_SHADER), entryPoint: 'vs' },
    fragment: { module: mkShader(DARSHAN_SHADER), entryPoint: 'fs', targets: [{ format: 'rgba16float', blend: { color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' }, alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' } } }] },
    primitive: { topology: 'triangle-list', cullMode: 'none' },
    depthStencil: { format: 'depth24plus', depthWriteEnabled: false, depthCompare: 'less-equal' },
  });
  pipelines.sea = device.createRenderPipeline({
    layout: mkLayout2(uboLayout, dLayout),
    vertex: { module: mkShader(SEA_SHADER), entryPoint: 'vs' },
    fragment: { module: mkShader(SEA_SHADER), entryPoint: 'fs', targets: [{ format: 'rgba16float', blend: { color: { srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha' }, alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' } } }] },
    primitive: { topology: 'triangle-list', cullMode: 'none' },
    depthStencil: { format: 'depth24plus', depthWriteEnabled: false, depthCompare: 'less-equal' },
  });
  game.seaBuf = device.createBuffer({ size: 32, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  game.seaBG = device.createBindGroup({ layout: dLayout, entries: [{ binding: 0, resource: { buffer: game.seaBuf } }] });
  game.seaData = new Float32Array(8);
  game.darshanBuf = device.createBuffer({ size: 32, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  game.darshanBG = device.createBindGroup({ layout: dLayout, entries: [{ binding: 0, resource: { buffer: game.darshanBuf } }] });
  game.darshanData = new Float32Array(8);
  game.actorBuf = device.createBuffer({ size: actorData.byteLength, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
  game.actorBG = device.createBindGroup({ layout: instLayout, entries: [{ binding: 0, resource: { buffer: game.actorBuf } }] });
  game.markerBG = device.createBindGroup({ layout: instLayout, entries: [{ binding: 0, resource: { buffer: markerBuf } }] });
  game.markerCount = markers.count;
  game.birdCount = birds.length / 12;
  game.cloudBG = device.createBindGroup({ layout: instLayout, entries: [{ binding: 0, resource: { buffer: cloudBuf } }] });
  game.cloudCBuf = cloudBufC;
  // storm towers (storms.js): soft puffs rewritten every frame, drawn with the cloud pipeline
  game.stormPuffData = new Float32Array(STORM_PUFF_MAX * 12); game.stormPuffBuf = mkStorage(game.stormPuffData); game.stormPuffN = 0;
  game.stormPuffBG = device.createBindGroup({ layout: instLayout, entries: [{ binding: 0, resource: { buffer: game.stormPuffBuf } }] });

  // dynamic meshes (wing, pod, pilot, lines) via DYN_SHADER with dynamic-offset obj uniform
  const dynMod = mkShader(DYN_SHADER);
  const objBuf = device.createBuffer({ size: 256 * (2 + CHAR_MATS.length), usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  game.objBuf = objBuf; game.objData = new Float32Array(64 * (2 + CHAR_MATS.length));
  const objBG = device.createBindGroup({
    layout: objLayout,
    entries: [{ binding: 0, resource: { buffer: objBuf, size: 256 } }],
  });
  game.objBG = objBG;
  const dynVert = [{ arrayStride: 24, attributes: [
    { shaderLocation: 0, offset: 0, format: 'float32x3' },
    { shaderLocation: 1, offset: 12, format: 'float32x3' },
  ] }];
  const dynLayout = mkLayout2(uboLayout, objLayout);
  pipelines.wing = device.createRenderPipeline({
    layout: dynLayout,
    vertex: { module: dynMod, entryPoint: 'vs', buffers: dynVert },
    fragment: { module: dynMod, entryPoint: 'fs', targets: [{ format: 'rgba16float' }] },
    primitive: { topology: 'triangle-list', cullMode: 'none' },
    depthStencil: depthState,
  });
  pipelines.lines = device.createRenderPipeline({
    layout: dynLayout,
    vertex: { module: dynMod, entryPoint: 'vs', buffers: dynVert },
    fragment: { module: dynMod, entryPoint: 'fs', targets: [{ format: 'rgba16float' }] },
    primitive: { topology: 'line-list' },
    depthStencil: { format: 'depth24plus', depthWriteEnabled: false, depthCompare: 'less-equal' },
  });
  game.lineBuf = lineBuf;

  const skyMod = mkShader(SKY_SHADER);
  pipelines.sky = device.createRenderPipeline({
    layout: device.createPipelineLayout({ bindGroupLayouts: [uboLayout] }),
    vertex: { module: skyMod, entryPoint: 'vs' },
    fragment: { module: skyMod, entryPoint: 'fs', targets: [{ format: 'rgba16float' }] },
    primitive: { topology: 'triangle-list' },
    depthStencil: { format: 'depth24plus', depthWriteEnabled: false, depthCompare: 'less-equal' },
  });

  const glowMod = mkShader(GLOW_SHADER);
  pipelines.glow = device.createRenderPipeline({
    layout: device.createPipelineLayout({ bindGroupLayouts: [glowLayout] }),
    vertex: { module: glowMod, entryPoint: 'vs' },
    fragment: { module: glowMod, entryPoint: 'fs', targets: [{ format: 'rgba16float' }] },
    primitive: { topology: 'triangle-list' },
  });
  const postMod = mkShader(POST_SHADER);
  pipelines.post = device.createRenderPipeline({
    layout: device.createPipelineLayout({ bindGroupLayouts: [postLayout] }),
    vertex: { module: postMod, entryPoint: 'vs' },
    fragment: { module: postMod, entryPoint: 'fs', targets: [{ format: fmt }] },
    primitive: { topology: 'triangle-list' },
  });
  game.postLayout = postLayout; game.glowLayout = glowLayout;
  makeTargets();

  sunInit(device, uniformBuf, castLayout, { inst: instLayout, obj: objLayout, dynVert, shader: mkShader });
  const bind0 = b => { sunSh.bind(b); return device.createBindGroup({ layout: uboLayout, entries: [{ binding: 0, resource: { buffer: uniformBuf } }, { binding: 1, resource: { buffer: b } }, { binding: 2, resource: { buffer: sunSh.buf } }, { binding: 3, resource: sunSh.view }, { binding: 4, resource: sunSh.samp }] }); };
  game.bg0 = bg0 = bind0(demBuf);
  // the sites, hubs and roads are built (worldTick): their boxes, the graded land and the road map go to the GPU
  game.worldUp = (box, n) => {
    const land = mkDem(), boxes = mkStorage(box.data);
    game.boxCells.mon = box.cells; sunSh.src[1] = box; sunSh.boxAt = null; game.counts.mon = n;
    game.cubeBGs[3] = device.createBindGroup({ layout: instLayout, entries: [{ binding: 0, resource: { buffer: boxes } }] });
    game.bg0 = bg0 = bind0(land);
    device.queue.onSubmittedWorkDone().then(() => { demBuf.destroy(); monBuf.destroy(); });
  };
  game.uniformData = new Float32Array(64);
  game.postData = new Float32Array(16); game.fxSpeed = 0;
  game.rings = RINGS;
  game.gridIdxCount = gridIdx.length;
  game.gridBuf = gridBuf; game.gridIdxBuf = gridIdxBuf;
  game.wingIdxCount = wingIdx.length;
  game.ready = true;
}

// ---- render size: match the window (capped at ~5 MPix), supersampled 1.5x on standard screens (smooth edges);
// scaled down when frames run long ----
const RS_MAX = (window.devicePixelRatio || 1) >= 1.75 ? 1 : 1.5;
let renderScale = RS_MAX;
// the canvas and the images behind it are made at the biggest size the graphics setting allows, and only made again when the window
// or the setting changes: a smaller picture (adaptResolution) is drawn into the top left of them (picSize), as making images anew
// holds a frame up by a tenth of a second
const canvasScale = () => comfort.gfx === 'saver' ? ((window.devicePixelRatio || 1) >= 2 ? 0.6 : 0.9) : rsTop();
function picSize() {
  const k = Math.min(1, renderScale / canvasScale());
  game.vw = Math.max(1, Math.round(canvas.width * k)); game.vh = Math.max(1, Math.round(canvas.height * k));
}
function fitCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2), cs = canvasScale();
  let w = Math.max(320, Math.floor(innerWidth * dpr * cs)), h = Math.max(180, Math.floor(innerHeight * dpr * cs));
  const k = Math.min(1, Math.sqrt(5000000 / (w * h)));
  w = Math.floor(w * k); h = Math.floor(h * k);
  const changed = canvas.width !== w || canvas.height !== h;
  canvas.width = w; canvas.height = h;
  return changed;
}
function makeTargets() {
  if (depthTex) { depthTex.destroy(); hdrTex.destroy(); game.glowTex.destroy(); }
  depthTex = device.createTexture({ size: [canvas.width, canvas.height], format: 'depth24plus', usage: GPUTextureUsage.RENDER_ATTACHMENT });
  hdrTex = device.createTexture({ size: [canvas.width, canvas.height], format: 'rgba16float', usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING });
  game.depthView = depthTex.createView();
  game.hdrView = hdrTex.createView();
  game.glowTex = device.createTexture({ size: [Math.ceil(canvas.width / 4), Math.ceil(canvas.height / 4)], format: 'rgba16float', usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING });
  game.glowView = game.glowTex.createView();
  game.glowBG = device.createBindGroup({ layout: game.glowLayout, entries: [
    { binding: 0, resource: { buffer: postUniformBuf } }, { binding: 1, resource: game.hdrView }, { binding: 2, resource: sampler }] });
  game.postBG = device.createBindGroup({ layout: game.postLayout, entries: [
    { binding: 0, resource: { buffer: postUniformBuf } }, { binding: 1, resource: game.hdrView }, { binding: 2, resource: sampler }, { binding: 3, resource: game.glowView }] });
}
let resizeT = 0;
addEventListener('resize', () => { clearTimeout(resizeT); resizeT = setTimeout(() => { game.refit = true; }, 150); });
// adaptive resolution: average frame time over ~2 s decides
// a size that proved too slow is not tried again for a while (twice as long each time), so the picture does not keep
// going from sharp to soft and back
let perfAcc = 0, perfN = 0, perfSlow = 0, perfTop = 9, perfWait = 0, perfHold = 60;
function adaptResolution(dt) {
  if (comfort.gfx === 'sharp' || comfort.gfx === 'saver' || pace.menu || document.hidden || dt <= 0 || dt > 0.25) return;   // Sharp and Battery saver hold their size
  perfAcc += dt; perfN++; if (perfWait > 0 && (perfWait -= dt) <= 0) perfTop = 9;
  if (perfN < 120 && perfAcc < 3) return;
  const avg = perfAcc / perfN; perfAcc = 0; perfN = 0;
  const old = renderScale;
  // never below one pixel per screen point (sharp on Retina at half scale), and only after two slow spells in a row
  const dpr = Math.min(window.devicePixelRatio || 1, 2), floor = dpr >= 2 ? 0.6 : 0.9;
  // where the frames are held back (pace), being late for them is the sign of a warm phone, long before the motion looks rough
  const due = pace.n / pace.hz, held = pace.n > 1, top = rsTop();
  perfSlow = avg > (held ? due * 1.18 : 1 / 36) ? perfSlow + 1 : 0;
  if (perfSlow >= 2 && renderScale > floor) { perfTop = renderScale - 0.05; perfWait = perfHold; perfHold = Math.min(960, perfHold * 2); renderScale = Math.max(floor, renderScale - 0.1); perfSlow = 0; }
  else if (perfSlow >= 2) { if (sunSh.off) pace.ease = 1; sunSh.off = true; perfSlow = 0; }   // the smallest picture and still slow: the shadows go, then every 40th of a second becomes every 30th
  else if (avg < (held ? due * 1.05 : 1 / 55) && renderScale < top && renderScale + 0.1 < perfTop) renderScale = Math.min(top, renderScale + 0.1);
}

// Settings · graphics: 'auto' adapts to the frame time, 'smooth' does too and takes every frame the screen offers, 'sharp' holds
// the full size, 'saver' renders smaller at 30 fps. On a phone Auto starts at four fifths of the size each way (two thirds of the points)
const rsTop = () => MDL_TOUCH && comfort.gfx === 'auto' ? RS_MAX * 0.8 : RS_MAX;
function gfxSet(mode) {
  comfort.gfx = mode === 'sharp' || mode === 'saver' || mode === 'smooth' ? mode : 'auto';
  const dpr = Math.min(window.devicePixelRatio || 1, 2), floor = dpr >= 2 ? 0.6 : 0.9;
  renderScale = comfort.gfx === 'saver' ? floor : rsTop(); pace.ease = 0;
  perfAcc = 0; perfN = 0; perfSlow = 0; perfTop = 9; perfWait = 0; perfHold = 60; sunSh.off = false;
  game.refit = true;
}

// ---- per-frame encode ----

// metres the camera is above the ground of its world (for space)
// how far below the horizon the orbit camera looks: just under it in low orbit, down at the Earth from high up
function orbitLookEl(H) { const t = Math.max(0, Math.min(1, Math.log(Math.max(H, 400000) / 400000) / Math.log(90))); return -(16 + 58 * t) * DEG; }
// how far out trees and houses are real models: less on Battery saver and on touch devices, and less again when frames run long
const MDL_TOUCH = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const camFar = () => camY > 9000 ? 200000 : 46000;   // the far plane
function mdlLod() { return comfort.gfx === 'saver' ? 280 : comfort.gfx === 'sharp' ? 1000 : Math.round((MDL_TOUCH ? 420 : 700) * (renderScale / rsTop())); }
function spaceAlt() { return camY > 9000 ? camY - terrainHeight(camX, camZ) : 0; }
function writeUniforms(aspect, time) {
  const u = game.uniformData;
  const fov = shot.on ? shot.cam.fov * DEG : eye.now && !photo.on && !bino.on && !exp.on ? eye.fov * DEG : photo.on ? photo.fov * DEG : bino.on ? binoFov() * DEG : (flow.endless ? 70 + Math.min(g.state === 'vehicle' && g.veh !== VEH.PLANE && g.veh !== VEH.HELI ? 6 : 20, Math.max(0, g.airspeed - 28) * 0.7) + run.kick * 7 : 62) * DEG;   // on the ground the view widens only a little with speed
  const fovL = flow.endless && !shot.on ? scanLensFov(fov) : fov;
  camFov = fovL / DEG;
  mat4ViewProj(vpMat, camX, camY, camZ, camFX, camFY, camFZ, eye.now ? Math.cos(g.heading) * Math.sin(eye.roll) : 0, 1, eye.now ? -Math.sin(g.heading) * Math.sin(eye.roll) : 0, fovL, aspect, camY > 9000 ? 2 : eye.now ? 0.25 : 0.5, camFar());
  u.set(vpMat, 0);
  mat4Invert(invVP, vpMat);
  u.set(invVP, 16);
  orgSet(camX, camY, camZ);
  u[32] = ORG.x; u[33] = ORG.y; u[34] = ORG.z; u[35] = time; u[60] = camX - ORG.x; u[61] = camY - ORG.y; u[62] = camZ - ORG.z; u[63] = camY > 9000 ? 2 : eye.now ? 0.25 : 0.5;
  u[36] = SUN[0]; u[37] = SUN[1]; u[38] = SUN[2]; u[39] = MDL.lod = mdlLod();
  u[40] = 0.000055 * (1 + seaFogAt(camX, camY, camZ, env.fog) * 9 + env.rain * 2.5); u[41] = 1400; u[42] = WIND.x; u[43] = WIND.z;
  u[44] = env.night; u[45] = env.cloud; u[46] = env.rain; u[47] = env.flash * comfort.flash;
  u[48] = season.green; u[49] = season.snow; u[50] = season.bloom; u[51] = season.dry;
  const up = spaceAlt();
  const rx = g.state === 'vehicle' && g.veh === VEH.ROCKET ? (g.rkX || 0) : 0;   // the high-orbit view
  u[52] = smoothstep(14000, 70000, up); u[53] = up + (up > 30000 ? rx : 0);
  // the Moon: up and to the right of where the orbit camera looks, so it sits beside the Earth at every height
  { const hh = Math.atan(Math.tan(fovL / 2) * aspect), el = orbitLookEl(u[53]) + fovL * 0.3, az = hh * 0.55, ce = Math.cos(el);
    u[56] = Math.sin(az) * ce; u[57] = Math.sin(el); u[58] = Math.cos(az) * ce; u[59] = rx && g.moonR ? g.moonR : 0.045; }
  // at the Moon: the ground below is the Moon (camera height over it) and the disc in the sky is the Earth (negative radius says so)
  if (g.state === 'vehicle' && g.veh === VEH.ROCKET && g.moon) { u[52] = 1; u[53] = Math.max(3, g.moonH + 9 + (camY - g.py - 9)); u[59] = -0.03; }
  { const w = WORLDS[worldOf(camX, camZ)]; u[54] = w ? w.lat : 22; u[55] = w ? w.lon : 79; }
  if (typeof mandirUniforms === 'function') mandirUniforms(u);   // inside a temple: lamplight, whatever the sky outside
  game.space = u[52];
  device.queue.writeBuffer(uniformBuf, 0, u, 0, 64);
  const inside = typeof MD !== 'undefined' && MD.in, high = Math.max(0, camY - drawnHeight(camX, camZ));
  sunPlace(device, camFX, camFZ, high, inside || u[52] > 0 ? 0 : sunDark(env.night, env.cloud, env.rain, high), inside ? 1 : 0);
  const p = game.postData;
  p[0] = 1.0 + env.night * 0.2 + 0.14 * smoothstep(0.12, 0.34, SUN[1]) * Math.max(0, 1 - env.night * 4) * (1 - env.cloud * 0.6);   // clear daylight is bright
  p[1] = 0.55 + env.night * 0.35; p[2] = time; p[3] = aspect;
  p[4] = env.grade[0]; p[5] = env.grade[1]; p[6] = env.grade[2]; p[7] = 1;
  // speed feel: past ~110 km/h, and on every ride
  const spd = flow.endless ? (ride.on ? 0.9 : Math.max(0, Math.min(1, (g.airspeed - 30) / 22))) : 0;
  game.fxSpeed += (spd - game.fxSpeed) * 0.08; p[8] = game.fxSpeed;
  // the sun on screen: project a far point along the sun direction
  const sx = camX + SUN[0] * 1e4, sy = camY + SUN[1] * 1e4, sz = camZ + SUN[2] * 1e4, m = vpMat;
  const cw = m[3] * sx + m[7] * sy + m[11] * sz + m[15];
  let vis = 0;
  if (cw > 0) { const nx = (m[0] * sx + m[4] * sy + m[8] * sz + m[12]) / cw, ny = (m[1] * sx + m[5] * sy + m[9] * sz + m[13]) / cw;
    p[9] = nx * 0.5 + 0.5; p[10] = 0.5 - ny * 0.5; vis = Math.max(0, 1 - Math.max(Math.abs(nx), Math.abs(ny)) * 0.7) * (1 - env.night) * (1 - env.cloud * 0.7) * Math.min(1, SUN[1] * 6 + 0.3); }
  p[11] = vis;
  const hr = env.hour; p[12] = Math.max(0, 1 - Math.min(Math.abs(hr - 6.5), Math.abs(hr - 18)) / 2) * (1 - env.night * 0.5);
  p[13] = game.vw / canvas.width; p[14] = game.vh / canvas.height; p[15] = 0;   // the part of the images the picture is drawn in (picSize)
  if (typeof mandirPost === 'function') mandirPost(p);
  device.queue.writeBuffer(postUniformBuf, 0, p);
}

function writeObj(slot, rotMat, col, cloth, unlit, spec, pattern, design, tip) {
  const d = game.objData;
  const o = slot * 64;
  d.set(rotMat, o); d[o + 12] = g.px - ORG.x; d[o + 13] = g.py - ORG.y; d[o + 14] = g.pz - ORG.z;
  d[o + 16] = col[0]; d[o + 17] = col[1]; d[o + 18] = col[2]; d[o + 19] = cloth;
  d[o + 20] = unlit; d[o + 21] = spec; d[o + 22] = pattern; d[o + 23] = design || 0;
  if (tip) { d[o + 24] = tip[0]; d[o + 25] = tip[1]; d[o + 26] = tip[2]; }
}
function setWindsocks() {
  const sd = game.sockData;
  for (let i = 0; i < SOCKS.length; i++) { sd[i * 16 + 13] = WIND.x; sd[i * 16 + 14] = WIND.z; }
  device.queue.writeBuffer(game.sockBuf, 0, sd);
}
const WING_COL = [1.0, 0.36, 0.04], LINE_COL = [0.06, 0.06, 0.07];
const IDENT = new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]);

function frame(now) {
  requestAnimationFrame(frame);
  if (!game.ready) return;
  if (world.job && flow.mode !== 'title') worldFinish();   // started some other way than a button (a link, a replay)
  if (game.hold) { frame.lastT = 0; return; }   // the AI player is thinking: draw nothing, so the model gets the GPU; the fixed-step video skips the pause
  if (!scripted.on && !game.fixedStep && !paceDue(now * 0.001, comfort.gfx, flow.mode, MDL_TOUCH)) return;   // a phone draws every second or third time its screen asks (power.js)
  if (game.refit) { game.refit = false; if (fitCanvas()) makeTargets(); }
  picSize();   // a new size wipes the canvas, so only just before it is drawn again
  const time = now * 0.001;
  let dt = Math.max(0, Math.min(0.1, time - (frame.lastT || time)));
  if (game.fixedStep) dt = 1 / 60;   // the agent's recorder: every drawn frame is exactly 1/60 s of game time, so captures play back smooth
  frame.lastT = time; frame.dt = dt;
  if (scripted.on && !scripted.done) {
    // deterministic fixed timestep driven by autopilot
    dt = 1 / 60;
    const inp = autopilotStep(g, ap, dt);
    scripted.rec[scripted.recN * 5] = inp.w ? 1 : 0;
    scripted.rec[scripted.recN * 5 + 1] = inp.s ? 1 : 0;
    scripted.rec[scripted.recN * 5 + 2] = inp.a ? 1 : 0;
    scripted.rec[scripted.recN * 5 + 3] = inp.d ? 1 : 0;
    scripted.rec[scripted.recN * 5 + 4] = inp.space ? 1 : 0;
    scripted.recN++;
    gliderStep(g, dt, inp);
    if (g.state !== 'flying' && g.state !== 'inflating' && g.state !== 'ground') scripted.done = true;
  } else if (flow.mode === 'flight') {
    if (yj.on && yj.mode === JM.TRAIN) { /* riding the express: the journey moves the pilot */ } else if (funSeated()) { const q = mergeInput(); fun.in.a = q.a ? 1 : 0; fun.in.d = q.d ? 1 : 0; fun.in.w = q.w ? 1 : 0; fun.in.s = q.s ? 1 : 0; } else if (g.state === 'walking') walkStep(g, dt, mergeInput()); else if (g.state === 'vehicle') vehicleStep(g, dt, mergeInput()); else gliderStep(g, dt, pilot.on ? pilotStep(g, pilot, dt, flyIn) : mergeInput());   // the agent pilot (pilot.js) flies when an AI player hands it a goal
  }
  if (flow.mode === 'flight' && !flow.endless && g.state === 'flying') sacredKeep(g, null, dt);   // a task's flight too is held clear of a temple's roof
  if (flow.mode === 'flight' && flow.endless) {
    const warn = stormStep(dt, g.px, g.py, g.pz);
    if (warn && !(g.state === 'vehicle' && g.veh === VEH.ROCKET)) {
      hudToast.textContent = warn === 3 ? '⛈ Inside the storm — heavy rain and sink. Fly out of the rain!' : warn === 2 ? '⛈ Storm close: ' + (storm.nearD / 1000).toFixed(1) + ' km ' + storm.nearDir + ' — strong lift at its edge, sink under it' : '⛈ A storm is building ' + (storm.nearD / 1000).toFixed(0) + ' km ' + storm.nearDir;
      hudToast.className = 'on'; toastT = 3.2;
      if (typeof crewRadioStorm === 'function') crewRadioStorm(warn);
    }
    env.lock = xc.on || tandem.on || school.on; if (!xc.on && wx.task) wx.task = null;   // a task holds the clock; the XC window ends with the task
    env.rate = hike.on ? HIKE_RATE : 1;   // a hike and fly runs the day slower (hike.js)
    envStep(dt, true);
    crewStep(g, dt);
    if (!xc.on && !tandem.on && !school.on && !hike.on && !MD.in && !raaz.on) encStep(g, run, dt);   // random encounters (encounters.js); none on an XC task, a tandem, a lesson or a hike
    while (enc.out.length && game.ui) game.ui.collect(enc.out.shift());
    xcStep(g, dt, run.t * 1000); xcAfter(g); guideStep(g, dt);
    coastStep(g, dt, env.hour, windHold.on, flow.endless ? run : null);   // Varkala's sea breeze, the cliff lift and beach landings (coast.js)   // the XC league (xc.js): cylinders, the clock, landing out
    if (game.ui) storyStep(g, run, dt, game.ui.logbook());   // the story (story.js)
    while (story.out.length) { const ev = story.out.shift(); sfx('ok'); if (game.ui) game.ui.collect(ev); }
    while (raaz.out.length) { const ev = raaz.out.shift(); if (game.ui) game.ui.collect(ev); }   // the missions (raaz.js)
    tandemStep(g, dt, { gust: env.gust, rain: env.rain, turb: g.wt ? g.wt.turb || 0 : 0 });   // a tandem passenger (tandem.js)
    if (worldOf(g.px, g.pz) === 0) aiStep(g, dt, { night: env.night, rain: env.rain, fog: env.fog, storm: storm.warnLevel || 0 });   // the computer pilots over Bir (aipilots.js)
    if (g.state === 'flying') {   // the sea of clouds and magic air (weather.js): say so once
      const inSea = seaInside(g.px, g.py, g.pz);
      if (inSea && !game.inSea) game.toast('☁ Inside the cloud sea: no view of the ground. Pilots stay out of cloud: keep above it until it burns off', 4);
      game.inSea = inSea;
      if (magic.k > 0.6 && game.magicDay !== kashi.day && worldOf(g.px, g.pz) === 0) { game.magicDay = kashi.day; game.toast('✨ Magic air: the evening glass-off. Smooth, gentle lift all over the valley until sunset', 4); }
    }
    while (tandem.out.length) { const ev = tandem.out.shift(); if (game.ui) game.ui.collect(ev); }
    schoolStep(g, dt, { rain: env.rain, storm: storm.warnLevel || 0 });   // a lesson with Tara (school.js)
    while (school.out.length) { const ev = school.out.shift(); sfx(ev === 'school:pass' ? 'ok' : 'bell'); if (game.ui) game.ui.collect(ev); }
    hikeStep(g, dt);   // a hike and fly to Manali (hike.js)
    while (hike.out.length) { const ev = hike.out.shift(); sfx(ev === 'hike:out' || ev === 'hike:abandon' ? 'bell' : 'ok'); if (game.ui) game.ui.collect(ev); }
    if (hudStory && frameN % 6 === 0) {   // who is talking: the story's radio, a passenger, the instructor
      const L = sayNow(), txt = L ? L[0] + ': ' + L[1] : '';
      if (hudStory.textContent !== txt) { hudStory.textContent = txt; hudStory.className = txt ? 'on ' + L[2] : ''; }
    }
    while (xc.out.length) {
      const ev = xc.out.shift();
      hudToast.textContent = xc.msg; hudToast.className = 'on'; toastT = ev === 'xc:goal' || ev === 'xc:out' ? 6 : 3;
      sfx(ev === 'xc:abandon' || ev === 'xc:out' ? 'bell' : 'ok');
      if (game.ui) game.ui.collect(ev);
    }
    // weather in the air: gusts lift and drop you and push the nose round; rain soaks the wing (a little more sink)
    if (g.state === 'flying') { g.py += (env.gustV - env.rain * (g.gearRain ? 0.3 : 0.6)) * dt; g.heading += env.gustTurn * dt; }
    if (g.gearVario) varioStep(g, dt);
    hypoxiaStep(g, dt);
    if (hudRadio && frameN % 15 === 0) {   // the radio: what is on, and the presenter's words while they talk
      const R = RADIO[radio.st], txt = !radio.st ? '' : radio.lineT > 0 ? radio.line : R.name + (R.id === 'raga' && radio.raga ? ' · Raag ' + radio.raga[1] : R.id === 'crew' ? ' · listening' : ' · ' + R.tag);
      if (hudRadio.textContent !== txt) { hudRadio.textContent = txt; hudRadio.className = !txt ? '' : radio.lineT > 0 ? 'on talk' : 'on'; }
    }
    if (hudHypo && frameN % 3 === 0) { const o = (g.hypoxia * 0.85).toFixed(2); if (hudHypo.style.opacity !== o) hudHypo.style.opacity = o; }
    else if (g.state === 'vehicle' && g.veh === VEH.HELI) { g.hvx += env.gustTurn * 8 * dt; g.py += env.gustV * 0.3 * dt; }
    runStep(g, run, dt);
    { const fd = flogStep(g, dt, flogCtx); if (fd && game.ui && game.ui.flightDone) game.ui.flightDone(fd); }   // the flight recorder (flights.js)
    if (g.wt) {   // wing trouble: a big warning while it lasts, a line when it is over
      const line = troubleEvent(g, run);
      if (line) { hudToast.textContent = line; hudToast.className = 'on'; toastT = 2.6; sfx(/^✅/.test(line) ? 'ok' : /Reserve/.test(line) ? 'reserve' : 'collapse'); if (/^✅|Reserve/.test(line) && game.ui) game.ui.collect('wt:ok'); }
      if (g.wt.col && g.wt.col.t < dt * 1.5) { sfx('collapse'); run.shake = Math.max(run.shake, 1.2); }
    }
    const sosT = g.wt && g.state === 'flying' ? g.wt.msg : '';
    if (sosT !== hudSos.textContent) { hudSos.textContent = sosT; hudSos.className = sosT ? 'on lvl' + g.wt.lvl : ''; document.body.classList.toggle('sos', !!sosT && g.wt.lvl >= 2); }
    if (run.ev) hudEvent(run);
    if (run.coinGot !== coinHeard) { if (run.coinGot > coinHeard) sfx('coin', run.coinRow); coinHeard = run.coinGot; }
    if (run.hubBoard) { const h = run.hubBoard - 1; run.hubBoard = 0; if (game.ui) game.ui.departures(h); }
    if (bh.out.length && /^arrive:/.test(bh.out[0]) && game.ui) game.ui.collect(bh.out.shift());
    if (bh.out.length && game.ui && frameN % 15 === 0) game.ui.collect(bh.out.shift());   // the rest one at a time, even when no other event comes along to carry them (photos, journal pages, clues)
    lqToastT -= dt;
    while (lrn.out.length > 1 && lrn.clock - lrn.outT[0] > 15) { if (game.ui) game.ui.collect(lrn.out.shift().replace(/^learn\|/, 'learnq|')); lrn.outT.shift(); }   // too late to show here: saved quietly (Phone › Gyaan has it)
    if (lrn.out.length && game.ui && lqToastT <= 0) { game.ui.collect(lrn.out.shift()); lrn.outT.shift(); lqToastT = 4; }   // one Gyaan card at a time, so none hides another
  } else if (flow.mode === 'flight' && !scripted.on) {
    const m = MISSIONS[flow.mission];
    if (missionStep(m, g, missionState, dt)) {
      flow.endT += dt;
      if (flow.endT > 2.2 && flow.onEnd) { const cb = flow.onEnd; flow.onEnd = null; cb(); }
    }
  }
  if (rp.on) replayStep(dt);   // a recorded flight playing back (replay.js)
  scripted.frame = Math.floor(g.flightTime);
  deformWing(g, time);
  buildObjRot(game.objRotW || (game.objRotW = new Float32Array(16)), g, false);
  buildObjRot(game.objRotP || (game.objRotP = new Float32Array(16)), g, true);
  hangStep(hang, g, dt);
  const lineVerts = writeLines(g, game.objRotW, game.objRotP, hang.down * 0.17);
  const onFoot = g.state === 'walking' || g.state === 'vehicle';
  if (g.state === 'walking') footSlope(g, walkPoseIn.slope); else walkPoseIn.slope.fill(0);
  if (onFoot) { walkPoseIn.phase = g.walkPhase; walkPoseIn.spd = Math.abs(g.walkV) / 2.8; walkPoseIn.air = g.air; walkPoseIn.veh = g.state === 'vehicle' ? (g.veh === VEH.BOAT && !g.craft ? 10 : g.veh) : funSeated() && fun.on.F.engine === 'path' ? 3 : 0; walkPoseIn.turn = flyIn.steer || 0;
    if (g.state === 'vehicle' && g.veh === VEH.JET) walkPoseIn.spd = Math.max(0, g.py - 1.2 - floorAt(g.px, g.pz, g.py - 1.2, true)) / 2.8;   // the legs hang once off the ground
    if (g.state === 'vehicle' && g.veh === VEH.SKATE) walkPoseIn.spd = g.air > 0 ? 0.3 : Math.min(1.6, g.vspd / 6); }
  // the pilot is posed and its shape worked out only when it can be seen: not inside a plane, a rocket or a helicopter, not in a shot
  // taken without them, nor from 600 m off, where it is a pixel (the last pose stands in; the camera is where it was a frame ago)
  game.pilotOff = (shot.on && !shot.r.p) || (g.state === 'vehicle' && (g.veh === VEH.PLANE || g.veh === VEH.ROCKET || g.veh === VEH.HELI)) || !shot.on && !photo.on && Math.hypot(camX - g.px, camY - g.py, camZ - g.pz) > 600;
  if (!game.pilotOff) buildCharacter(g.brakePos, (input.a || input.d) ? (input.a ? 1 : 0) - (input.d ? 1 : 0) : flyIn.steer, time, onFoot ? walkPoseIn : null, hang);
  updateCamera(dt, time);

  const aspect = canvas.width / canvas.height;
  writeUniforms(aspect, time);

  // clipmap ring offsets (snapped to cell size)
  const rod = game.ringOffData;
  for (let r = 0; r < RINGS.length; r++) {
    const cell = RINGS[r];
    const span = cell * GRID_N;
    const ox = Math.round(camX / cell) * cell;
    const oz = Math.round(camZ / cell) * cell;
    const half = span * 0.5;
    rod[r * 64] = ox; rod[r * 64 + 1] = oz; rod[r * 64 + 2] = half; rod[r * 64 + 3] = half;
    // the finer ring inside this one: its area is skipped here so coarse ground never pokes through
    if (r > 0) { rod[r * 64 + 4] = rod[(r - 1) * 64]; rod[r * 64 + 5] = rod[(r - 1) * 64 + 1]; rod[r * 64 + 6] = rod[(r - 1) * 64 + 2] * 0.96; rod[r * 64 + 7] = 1; } else rod[7] = 0;
  }
  device.queue.writeBuffer(game.ringOffBuf, 0, rod);

  // dynamic obj uniforms: slot0 wing (heading+roll; pitch baked), slot1 pod/pilot (full), slot2 lines (identity unlit)
  const wg = WINGS[game.wingIdx || 0];
  writeObj(0, game.objRotW, wg.col, 1, 0, 0.15, 1, wg.design, wg.tip);     // canopy (pattern in shader)
  writeObj(1, IDENT, LINE_COL, 1, 1, 0, 0);                // lines
  for (let m = 0; m < CHAR_MATS.length; m++) {
    const cm = CHAR_MATS[m];
    writeObj(2 + m, game.objRotP, charColour(m), m === 2 || m === 10 ? 1 : 0, 0, cm.spec, 0, cm.skin ? 9 : 0);
  }
  device.queue.writeBuffer(game.objBuf, 0, game.objData);
  // wing interleaved upload
  const wi = game.wingInter;
  for (let v = 0; v < wingVCount; v++) {
    wi[v * 6] = wingPos[v * 3]; wi[v * 6 + 1] = wingPos[v * 3 + 1]; wi[v * 6 + 2] = wingPos[v * 3 + 2];
    wi[v * 6 + 3] = wingNrm[v * 3]; wi[v * 6 + 4] = wingNrm[v * 3 + 1]; wi[v * 6 + 5] = wingNrm[v * 3 + 2];
  }
  device.queue.writeBuffer(game.wingBuf, 0, wi);
  device.queue.writeBuffer(game.lineBuf, 0, lineGPU);
  if (!game.pilotOff) for (let c = 0; c < CHAR_GROUPS; c++) if (charShow[c]) { const v = charGroupV[c]; device.queue.writeBuffer(game.charBuf, v[0] * 24, charInter, v[0] * 6, (v[1] - v[0]) * 6); }
  drawnCam = [camX, camZ]; try { writeActors(g, run, time); } finally { drawnCam = null; }   // far actors sit on the coarse ground they are drawn on (noise.js)
  if (flow.endless && !game.space && !(shot.on && !shot.r.p) && !ride.on && !funSeated() && !(g.state === 'vehicle' && (g.veh === VEH.RAFT || g.veh === VEH.BOAT || g.veh === VEH.PLANE || g.veh === VEH.ROCKET || g.veh === VEH.TRAIN))) pilotShadow(g);
  game.stormPuffN = flow.endless ? writeStormPuffs(game.stormPuffData) : (PUFFS.length = PUFF_MARKS = 0);
  if (game.stormPuffN) device.queue.writeBuffer(game.stormPuffBuf, 0, game.stormPuffData, 0, game.stormPuffN * 12);
  updateDarshan(dt);
  { const fl = flow.mode === 'flight' && (g.state === 'flying' || g.state === 'inflating');
    spaceEar(g.px, g.py, g.pz, camX, camY, camZ, camFX, camFY, camFZ); audioUpdate(g, dt, fl); audioScene(g, dt); }
  if (actorCount.rings + actorCount.beams) device.queue.writeBuffer(game.actorBuf, 0, actorData, 0, (actorCount.rings + actorCount.beams) * 16);
  if (actorCount.solids) device.queue.writeBuffer(game.actorBuf, (ACTOR_MAX - actorCount.solids) * 64, actorData, (ACTOR_MAX - actorCount.solids) * 16, actorCount.solids * 16);

  const cmdEnc = device.createCommandEncoder();   // not "enc": that is the encounters (encounters.js), used earlier in this function
  if (gpuQuerySet) cmdEnc.writeTimestamp(gpuQuerySet, 0);

  // the sun's side of things first (shade.js): the same wing and pilot as below
  const unseen = (shot.on && !shot.r.p) || (g.state === 'vehicle' && (g.veh === VEH.PLANE || g.veh === VEH.ROCKET || g.veh === VEH.HELI)), A = actorCount;
  sunDraw(device, cmdEnc, p => {
    if (unseen) return;
    if (g.state !== 'walking' && g.state !== 'vehicle') { p.setVertexBuffer(0, game.wingBuf); p.setIndexBuffer(game.wingIdxBuf, 'uint32'); p.setBindGroup(1, game.objBG, [0]); p.drawIndexed(game.wingIdxCount); }
    p.setVertexBuffer(0, game.charBuf); p.setIndexBuffer(game.charIdxBuf, 'uint32'); p.setBindGroup(1, game.objBG, [512]);
    for (const q of charRanges) if (charShow[q.g]) p.drawIndexed(q.count, 1, q.first);
  }, game.actorBG, flow.endless ? [A.rings, A.beams, ACTOR_MAX - A.solids, A.solids] : null);

  // HDR pass
  const pass = cmdEnc.beginRenderPass({
    colorAttachments: [{ view: game.hdrView, clearValue: { r: 0.1, g: 0.1, b: 0.15, a: 1 }, loadOp: 'clear', storeOp: 'store' }],
    depthStencilAttachment: { view: game.depthView, depthClearValue: 1, depthLoadOp: 'clear', depthStoreOp: 'discard' },
  });
  pass.setViewport(0, 0, game.vw, game.vh, 0, 1);   // the picture's own size, in the top left of the image (picSize)
  pass.setBindGroup(0, game.bg0);
  // near to far: what stands in front is drawn first, so the ground and the sky behind it are never worked out
  // props (shader generates the cube lattice, no vertex buffer)
  const cubeBGs = game.cubeBGs, counts = game.counts;
  pass.setPipeline(pipelines.trees);
  // the half angle of a cone that holds the whole screen: what is outside it is not sent
  const viewHalf = Math.atan(Math.tan(camFov * DEG / 2) * Math.hypot(1, canvas.width / canvas.height)) + 0.03;
  const inView = cells => boxDraw(cells, camX, camY, camZ, camFX, camFY, camFZ, viewHalf, camFar(), (n, first) => pass.draw(36, n, 0, first));
  pass.setBindGroup(1, cubeBGs[0]); inView(game.boxCells.trees);
  pass.setBindGroup(1, cubeBGs[1]); pass.draw(36, counts.tea);
  pass.setBindGroup(1, cubeBGs[2]); pass.draw(36, counts.houses);
  pass.setBindGroup(1, cubeBGs[3]); inView(game.boxCells.mon);
  pass.setBindGroup(1, cubeBGs[4]); pass.draw(36, counts.people);
  pass.setBindGroup(1, cubeBGs[5]); pass.draw(36, counts.flags);
  // the 3D models (models.js), inside a cone that holds the whole screen
  if (game.space < 0.5) mdlDraw(device, pass, ORG.x, ORG.y, ORG.z, camFX, camFY, camFZ, viewHalf);
  else MDL.dyn.length = 0;
  // the grass (garden.js): three rings of it, near to far
  if (game.space < 0.5) {
    const n = grassFill(game.grassData, ORG.x, ORG.y, ORG.z, camFX, camFY, camFZ, viewHalf);
    if (n[3]) {
      device.queue.writeBuffer(game.grassBuf, 0, game.grassData, 0, grass.fresh ? (n[3] + 1) * 12 : 12); pass.setPipeline(pipelines.grass); pass.setBindGroup(1, game.grassBG);   // the tufts only when gathered again; the first 12 floats every frame
      for (let q = 0, at = 1; q < 3; at += n[q++]) if (n[q]) pass.draw(GR_VERTS[q], n[q], 0, at);
    }
  }
  // terrain rings, near to far (each ring has its own dynamic uniform slot), only the tiles in view (power.js)
  pass.setPipeline(pipelines.terrain);
  pass.setVertexBuffer(0, game.gridBuf);
  pass.setIndexBuffer(game.gridIdxBuf, 'uint32');
  if (spaceAlt() < 30000) for (let r = 0, per = game.gridIdxCount / (TILES * TILES); r < RINGS.length; r++) {   // above 30 km the Earth is drawn by the sky
    const at = r * 64, n = tilesSeen(vpMat, rod[at], rod[at + 1], rod[at + 2], r ? [rod[at + 4], rod[at + 5], rod[at + 6]] : null, game.tiles || (game.tiles = []));
    if (n) pass.setBindGroup(1, game.ringBG, [r * 256]);
    for (let q = 0; q < n; q += 2) pass.drawIndexed(game.tiles[q + 1] * per, 1, game.tiles[q] * per);
  }
  // sky: wherever nothing has been drawn yet
  pass.setPipeline(pipelines.sky);
  pass.draw(3);
  // windsocks: pole + sock, per instance
  pass.setPipeline(pipelines.sock);
  pass.setVertexBuffer(0, game.sockLocalBuf);
  pass.setIndexBuffer(game.sockIdxBuf, 'uint32');
  pass.setBindGroup(1, game.sockBG);
  pass.drawIndexed(84, SOCKS.length * 2);
  // birds
  pass.setPipeline(pipelines.birds);
  pass.setVertexBuffer(0, game.birdVBuf);
  pass.setBindGroup(1, game.birdBG);
  pass.draw(3, game.birdCount);
  // endless-run rings and obstacles
  if (flow.endless && actorCount.rings + actorCount.beams + actorCount.solids) {
    pass.setPipeline(pipelines.actors);
    pass.setBindGroup(1, game.actorBG);
    if (actorCount.rings) pass.draw(2304, actorCount.rings, 0, 0);
    if (actorCount.beams) pass.draw(36, actorCount.beams, 0, actorCount.rings);
    if (actorCount.solids) pass.draw(SOLID_V, actorCount.solids, 0, ACTOR_MAX - actorCount.solids);
  }
  // dynamic: wing (packed away while walking)
  const noPilot = shot.on && !shot.r.p;   // a shot taken on foot or from a vehicle: drawn without the pilot
  const packed = g.state === 'walking' || g.state === 'vehicle' || noPilot;
  pass.setPipeline(pipelines.wing);
  if (!packed) {
    pass.setVertexBuffer(0, game.wingBuf);
    pass.setIndexBuffer(game.wingIdxBuf, 'uint32');
    pass.setBindGroup(1, game.objBG, [0]);
    pass.drawIndexed(game.wingIdxCount);
  }
  // pilot character, one draw per material
  pass.setVertexBuffer(0, game.charBuf); pass.setIndexBuffer(game.charIdxBuf, 'uint32');
  if (!noPilot && !(eye.now && !photo.on && !exp.on && !bino.on) && !(typeof MD !== 'undefined' && MD.in && MD.view > 0 && (/^see/.test(MD.viewK) || MD_FORM[MD.D.f])) && !(g.state === 'vehicle' && (g.veh === VEH.PLANE || g.veh === VEH.ROCKET || g.veh === VEH.HELI))) for (const q of charRanges) {
    if (!charShow[q.g]) continue;
    pass.setBindGroup(1, game.objBG, [(2 + q.m) * 256]);
    pass.drawIndexed(q.count, 1, q.first);
  }
  // lines
  pass.setPipeline(pipelines.lines);
  pass.setVertexBuffer(0, game.lineBuf);
  pass.setBindGroup(1, game.objBG, [256]);
  if (!packed) pass.draw(lineVerts);
  // the sea of clouds (weather.js), under the fair-weather clouds
  if (sea.k > 0.01 && seaHere(camX, camZ) && game.space < 0.01) {
    const sd = game.seaData, half = 16000;
    sd[0] = sea.top; sd[1] = sea.k; sd[2] = sea.burn; sd[3] = 0; sd[4] = Math.round(camX / 500) * 500; sd[5] = Math.round(camZ / 500) * 500; sd[6] = half; sd[7] = 0;
    device.queue.writeBuffer(game.seaBuf, 0, sd);
    pass.setPipeline(pipelines.sea); pass.setBindGroup(1, game.seaBG); pass.draw(6);
  }
  // clouds (transparent, after opaque)
  pass.setPipeline(pipelines.clouds2);
  pass.setVertexBuffer(0, game.cloudCBuf);
  pass.setBindGroup(1, game.cloudBG);
  pass.draw(6, 120);
  if (game.stormPuffN) { pass.setBindGroup(1, game.stormPuffBG); pass.draw(6, game.stormPuffN); }
  // Kailash darshan (fades in on approach)
  if (darshan.fade > 0.003) {
    pass.setPipeline(pipelines.darshan);
    pass.setBindGroup(1, game.darshanBG);
    pass.draw(6);
  }
  // thermal markers: dust devils and smoke columns
  pass.setPipeline(pipelines.smoke);
  pass.setBindGroup(1, game.markerBG);
  pass.draw(6, game.markerCount);
  pass.end();

  if (gpuQuerySet) cmdEnc.writeTimestamp(gpuQuerySet, 1);

  // the glow, small
  const gp = cmdEnc.beginRenderPass({ colorAttachments: [{ view: game.glowView, clearValue: { r: 0, g: 0, b: 0, a: 0 }, loadOp: 'clear', storeOp: 'store' }] });
  gp.setViewport(0, 0, Math.ceil(game.vw / 4), Math.ceil(game.vh / 4), 0, 1); gp.setPipeline(pipelines.glow); gp.setBindGroup(0, game.glowBG); gp.draw(3); gp.end();
  // post to swapchain
  const post = cmdEnc.beginRenderPass({
    colorAttachments: [{ view: ctx.getCurrentTexture().createView(), clearValue: { r: 0, g: 0, b: 0, a: 1 }, loadOp: 'clear', storeOp: 'store' }],
  });
  post.setPipeline(pipelines.post);
  post.setBindGroup(0, game.postBG);
  post.draw(3);
  post.end();

  if (gpuQuerySet) {
    cmdEnc.resolveQuerySet(gpuQuerySet, 0, 2, game.queryResolveBuf || (game.queryResolveBuf = device.createBuffer({ size: 64, usage: GPUBufferUsage.QUERY_RESOLVE | GPUBufferUsage.COPY_SRC })), 0);
    cmdEnc.copyBufferToBuffer(game.queryResolveBuf, 0, gpuQueryBuf, 0, 32);
  }
  device.queue.submit([cmdEnc.finish()]);
  if (photoReq) { photoReq = false; photoCapture(); }   // right after the frame is drawn, while the canvas still holds it
  if (shot.on && shot.thumbReq && --shot.thumbReq === 0) shotThumb();   // a small picture of a shot once it has settled (photomode.js)

  if (gpuQuerySet && frameN % 30 === 0) {
    gpuQueryBuf.mapAsync(GPUMapMode.READ).then(() => {
      const t = new Float64Array(gpuQueryBuf.getMappedRange().slice(0));
      gpuQueryBuf.unmap();
      game.lastGpuMs = Number(t[1] - t[0]) / 1e6;
    }).catch(() => {});
  }
  if (frameN < frameTimes.length) frameTimes[frameN] = dt * 1000;
  if (!scripted.on) adaptResolution(dt);
  frameN++;
  lqDraw();
  updateHUD();
}

// ---- Kailash darshan: appears as you come near the mountain, grows brighter the closer you fly ----
const darshan = { fade: 0, shown: false };
function updateDarshan(dt) {
  const d = Math.hypot(g.px - KAILASH.x, g.pz - KAILASH.z);
  const target = flow.mode === 'title' ? 0 : 1 - smoothstep(9000, 20000, d);
  darshan.fade += (target - darshan.fade) * Math.min(1, dt * 0.4);
  if (darshan.fade < 0.003) return;
  const D = game.darshanData;
  D[0] = KAILASH.x; D[1] = 6000; D[2] = KAILASH.z + 1600; D[3] = Math.min(1, darshan.fade * 1.3);
  D[4] = 2100; D[5] = 4800; D[6] = 0; D[7] = 0;
  device.queue.writeBuffer(game.darshanBuf, 0, D);
  if (!darshan.shown && d < 11000 && flow.endless) {
    darshan.shown = true;
    hudBanner.classList.add('low'); hudBanner.innerHTML = '<b>ॐ नमः शिवाय</b><small>Om Namah Shivaya · darshan at Mount Kailash</small>';
    hudBanner.className = 'on low'; bannerT = 7; sfx('bell');
  }
}

// ---- HUD (DOM, no per-frame allocations) ----
const hudMsg = document.getElementById('msg');
const hudStats = document.getElementById('stats');
let hudAcc = 0;
const hudGoal = document.getElementById('goal');
const hudRun = document.getElementById('run');
const hudSos = document.getElementById('sos'), hudHypo = document.getElementById('hypo'), hudRadio = document.getElementById('radio'), hudStory = document.getElementById('story');
const logbook_ok = () => !!(game.ui && game.ui.logbook);
const hudToast = document.getElementById('toast');
// the Gyaan answer panel (learn.js): a question with up to four answers; 1-4 or a tap picks one
const hudLq = document.getElementById('lq'); let lqShown = null, lqToastT = 0;
// ---- the Gyaan question panel: the question and its answers, then the result with the reason. It is read aloud too
// (the browser's own speech, an Indian English voice where there is one); 🔊 on the panel turns the voice off and on.
let lqVoice = true; try { lqVoice = localStorage.getItem('billing-sky.gyvoice.v1') !== 'off'; } catch (e) { }
const lqPlain = t => String(t).replace(/[^\x20-\x7EÀ-ɏ]/g, '').replace(/\s+·\s+/g, '. ').replace(/["“”]/g, '').replace(/\(\s*\)/g, '').replace(/\s+([.,:])/g, '$1').replace(/\s+/g, ' ').trim();   // no emoji or scripts the voice cannot read
function lqSay(parts, cut) {
  if (!lqVoice || typeof speechSynthesis === 'undefined') return;
  if (cut) speechSynthesis.cancel();
  const vs = speechSynthesis.getVoices(), v = vs.find(x => /en[-_]IN/i.test(x.lang)) || vs.find(x => /^en/i.test(x.lang));
  for (const p of parts) { const t = lqPlain(p); if (!t) continue; const u = new SpeechSynthesisUtterance(t); if (v) { u.voice = v; u.lang = v.lang; } u.rate = 0.98; speechSynthesis.speak(u); }
}
function lqVoiceToggle() { lqVoice = !lqVoice; try { localStorage.setItem('billing-sky.gyvoice.v1', lqVoice ? 'on' : 'off'); } catch (e) { } if (!lqVoice && typeof speechSynthesis !== 'undefined') speechSynthesis.cancel(); lqShown = null; }
function lqDraw() {
  const on = flow.mode === 'flight' && flow.endless && run.on, q = on ? lrn.q : null, R = on && !q ? lrn.res : null, show = q || R;
  if (R && lqVoice && typeof speechSynthesis !== 'undefined' && speechSynthesis.speaking && R.t < 1) R.t = 1;   // the result stays until it has been read out
  if (show === lqShown) return;
  const was = lqShown; lqShown = show;
  if (!hudLq) return;
  if (!show) { hudLq.className = ''; hudLq.innerHTML = ''; return; }
  const e = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const Q = q || R.q, kind = { lang: '🗣 Bhasha · the phrasebook', star: '✨ Taaron ki Udaan · night sky', raaz: RAAZ_BOOKS[Q.book || 0].icon + ' ' + RAAZ_BOOKS[Q.book || 0].title }[Q.kind] || '📚 Gyaan';
  const head = '<div class="lqk">' + e(kind) + '<button class="lqv" data-v="1" title="Read aloud on/off">' + (lqVoice ? '🔊' : '🔇') + '</button></div><div class="lqh">' + e(Q.title.replace(/^[^\p{L}"]+/u, '').replace(/^Taaron ki Udaan · /, '')) + '</div>';
  if (q) {
    hudLq.innerHTML = head + '<div class="lqq">' + e(q.text) + '</div><div class="lqo">'
      + q.opts.map((o, i) => '<button data-i="' + i + '"><kbd>' + (i + 1) + '</kbd><span>' + e(o) + '</span></button>').join('') + '</div><div class="lqf">press ' + (q.opts.length > 1 ? '1–' + q.opts.length : '1') + ' or tap an answer · keep flying, it waits</div>';
    if (was !== q && !q.tune) lqSay([Q.kind === 'lang' ? 'A villager greets you: ' + Q.title.replace(/.*·\s*/, '') : Q.title, q.text, ...q.opts.map((o, i) => 'Option ' + (i + 1) + ': ' + o)], true);
  } else {
    const line = R.line.replace(/\s*·\s*they pour you a cup of chai ☕/, '');
    hudLq.innerHTML = head + '<div class="lqr ' + (R.ok ? 'ok' : 'no') + '">' + (R.ok ? '✓ Sahi! That\'s right' : '✗ Not quite') + '<small>◉ +' + R.coins + '</small></div><div class="lqo">'
      + Q.opts.map((o, i) => '<button disabled class="' + (i === Q.ans ? 'right' : i === R.pick ? 'wrong' : 'dim') + '"><kbd>' + (i === Q.ans ? '✓' : i === R.pick ? '✗' : i + 1) + '</kbd><span>' + e(o) + '</span></button>').join('')
      + '</div><div class="lqq lqx">' + e(line) + '</div><div class="lqf"><button class="lqok" data-ok="1">Got it · Enter</button></div>';
    lqSay(['You chose ' + Q.opts[R.pick] + '.', R.ok ? 'That is right!' : 'Not quite. The answer is ' + Q.opts[Q.ans] + '.', line], true);
  }
  hudLq.className = 'on' + (R ? ' res' : '');
}
if (hudLq) hudLq.addEventListener('click', ev => {
  if (ev.target.closest('[data-v]')) { lqVoiceToggle(); return; }
  if (ev.target.closest('[data-ok]')) { lrn.res = null; return; }
  const b = ev.target.closest('button[data-i]'); if (b && lrn.q) { const tn = lrn.q.tune; lrnPick(+b.dataset.i, run); if (!tn) sfx('ok'); } });
const hudScore = document.getElementById('rscore'), hudCombo = document.getElementById('rcombo'), hudCoins = document.getElementById('rcoins');
const hudEn = document.getElementById('renbar'), hudAlt = document.getElementById('raltbar'), hudBoost = document.getElementById('rboost'), hudArrow = document.getElementById('rarrow');
let toastT = 0, lastScoreShown = -1;
const hudFx = document.getElementById('fx'), mmDist = document.getElementById('mmdist');
const hudRegion = document.getElementById('rregion'), hudBanner = document.getElementById('banner');
let bannerT = 0;
function hudEvent(r) {
  if (r.ev & (EV.REGION | EV.PLACE)) {
    const big = r.ev & EV.REGION ? REGIONS[r.region] : null;
    hudBanner.innerHTML = big ? '<b>' + big.name + '</b><small>' + big.sub + '</small>'
      : '<b>' + r.evText + '</b><small>' + Math.round(terrainHeight(g.px, g.pz) - altOffset(g.px, g.pz)).toLocaleString('en-IN') + ' m · discovered +1000</small>';
    hudBanner.className = 'on'; bannerT = 4;
    if (r.ev & EV.PLACE && game.ui) game.ui.notePlace(r.evText);
    sfx('place');
    if (!(r.ev & ~(EV.REGION | EV.PLACE))) return;
  }
  if (r.ev & EV.RING) sfx('ring', r.combo);
  if (r.ev & EV.GATE) sfx('gate');
  if (r.ev & EV.ORB) sfx('orb');
  if (r.ev & EV.WIND) sfx('wind');
  if (r.ev & EV.EAGLE) sfx('eagle');
  if (r.ev & EV.MISS) sfx('miss');
  if (r.ev & EV.CRASH) sfx('crash');
  if (r.ev & EV.SHRINE) { sfx('bell'); if (game.ui && r.near >= 0) game.ui.notePlace(PLACES[r.near].name); }
  if (r.monStamp) { if (game.ui) game.ui.stampMonument(r.monStamp - 1); r.monStamp = 0; }
  if (bh.out.length && game.ui) game.ui.collect(bh.out.shift());
  if (r.siteDone) { if (game.ui) game.ui.siteTaskDone(r.siteDone - 1); r.siteDone = 0; }
  if (r.darshanJ) {   // a Jyotirlinga darshan: stamp the Yatra passport
    const j = r.darshanJ; r.darshanJ = 0;
    if (game.ui) game.ui.stampJyotir(j);
    hudBanner.classList.add('low'); hudBanner.innerHTML = '<b>हर हर महादेव</b><small>Har Har Mahadev · Jyotirlinga ' + j + ' of 12 · ' + JYOTIR[j - 1][0] + ' stamped in your Yatra passport</small>';
    hudBanner.className = 'on low'; bannerT = 6;
  }
  if (r.ev & EV.LAND) { if (typeof rumbleFor === 'function') rumbleFor('land', g.landVS); sfx('gate'); if (!/reserve/.test(r.evText)) r.evText = 'Landed · ' + REGIONS[regionAt(g.pz, g.px)].name; }
  if (r.ev & EV.LAUNCH) sfx('wind');
  const bad = r.ev & (EV.CRASH | EV.EAGLE | EV.MISS);
  hudToast.textContent = r.evText + (r.evScore > 0 ? '  +' + Math.round(r.evScore) : r.evScore < 0 ? '  ' + Math.round(r.evScore) : '');
  hudToast.className = 'on' + (bad ? ' bad' : '');
  toastT = 1.6;
}
let coinHeard = 0, powShown = '';
function updateRunHUD() {
  if (frameN % 6 === 0) {   // the power-ups you hold, and how long they last
    const p = g.state !== 'flying' ? '' : (run.magT > 0 ? '<b style="background:#d8393fdd">🧲 ' + Math.ceil(run.magT) + ' s</b>' : '') + (run.dblT > 0 ? '<b style="background:#1f9a48dd">2× coins ' + Math.ceil(run.dblT) + ' s</b>' : '') + (run.shield ? '<b style="background:#2a72d8dd">🛡 Shield</b>' : '');
    if (p !== powShown) { powShown = p; document.getElementById('rpow').innerHTML = p; }
  }
  const sc = Math.floor(run.score);
  if (sc !== lastScoreShown) { hudScore.textContent = sc.toLocaleString('en-IN'); lastScoreShown = sc; }
  if (frameN % 6 === 0) {
    hudCombo.textContent = run.combo > 1 ? '×' + Math.min(run.combo, 10) + ' combo' : '';
    hudCoins.textContent = '◉ ' + (run.coins + (run.coinsB || 0)) + '   ' + (run.dist / 1000).toFixed(1) + ' km';   // coinsB: banked early by the shop
    const agl = g.py - terrainHeight(g.px, g.pz);
    const ah = Math.max(0, Math.min(100, agl / 6)).toFixed(0) + '%'; if (hudAlt.style.height !== ah) hudAlt.style.height = ah;   // a style written is a style worked out again
    hudAlt.className = agl < 120 ? 'low' : '';
    hudEn.style.height = (g.energy * 100).toFixed(0) + '%'; hudEn.className = g.climbing ? 'on' : '';
    // booster state: burning, recharging, or ready (B / 🚀)
    if (frameN % 6 === 0) {
      const fly = g.state === 'flying';
      const cr = fly && g.cruiseV > 20;
      hudBoost.textContent = cr ? (g.cruiseTo === 'edge' ? '⏩ Cruise · edge of the map' : g.cruiseTo === 'rings' ? '⏩ Cruise · ring pace · hold W for full speed' : g.cruiseTo ? '⏩ Cruise · slowing for ' + g.cruiseTo : '⏩ Cruise · G to turn off') : fly && !cruiseOn && g.boost <= 0 ? 'Cruise off · G' : g.boost > 0 ? (g.boostK > 1.5 ? '🚀 BOOST' : 'BOOST') : fly ? (g.boostCd > 0 ? '🚀 ' + Math.ceil(g.boostCd) + ' s' : '🚀 B ready') : '';
      hudBoost.style.opacity = cr || g.boost > 0 ? '1' : fly ? '0.55' : '0';
    }
    // arrow toward the next ring, relative to heading
    const i = g.state === 'walking' ? -1 : nextRing(run, g);
    if (i < 0) hudArrow.style.opacity = '0';
    if (i >= 0) {
      let a = Math.atan2(run.rx[i] - g.px, run.rz[i] - g.pz) - g.heading;
      while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI;
      const dy = run.ry[i] - g.py;
      hudArrow.style.transform = 'rotate(' + (a / DEG).toFixed(0) + 'deg)';
      hudArrow.className = run.onLine ? 'ok' : '';
      hudArrow.style.opacity = Math.abs(a) > 0.35 || Math.abs(dy) > 25 ? '1' : '0.25';
    }
  }
  if (bannerT > 0) { bannerT -= frame.dt; if (bannerT <= 0) hudBanner.className = ''; }
  // a low banner (a stamp, a card, a Kalam note) sits just above the hint lines at the bottom, however many lines they wrap
  // to, so its subtitle never runs behind them (a phone has its own place for it, near the top)
  if (hudBanner.classList.contains('low') && hudTip && !document.getElementById('touchpad')) {
    const t = hudTip.getBoundingClientRect(), b = Math.max(innerHeight * 0.18, t.height > 4 ? innerHeight - t.top + 14 : 0);
    const q = hudStory && hudStory.classList.contains('on') ? hudStory.getBoundingClientRect() : null, over = q && hudBanner.getBoundingClientRect().left < q.right;   // nor behind whoever is talking
    hudBanner.style.bottom = Math.round(over ? Math.max(b, innerHeight - q.top + 14) : b) + 'px';
  } else if (hudBanner.style.bottom) hudBanner.style.bottom = '';
  if (frameN % 30 === 0) hudRegion.textContent = REGIONS[regionAt(g.pz, g.px)].name + ' · ' + Math.round(g.py - altOffset(g.px, g.pz)).toLocaleString('en-IN') + ' m' + (flow.endless ? '  ·  ' + envLabel() : '');
  if (toastT > 0) { toastT -= frame.dt; if (toastT <= 0) hudToast.className = ''; }
  // screen flash (ring colour, red on hits, white on respawn)
  const fa = Math.min(0.6, run.flash * 0.6) * comfort.flash;
  if (fa > 0.005 || hudFx.style.opacity !== '0') {
    hudFx.style.opacity = fa > 0.005 ? fa.toFixed(3) : '0';
    if (fa > 0.005 && frameN % 3 === 0) hudFx.style.background = 'radial-gradient(ellipse at center, transparent 35%, rgb(' + (run.flashR * 255 | 0) + ',' + (run.flashG * 255 | 0) + ',' + (run.flashB * 255 | 0) + ') 100%)';
  }
  if (frameN % 2 === 0 && !/\b(exp|bino|photo|lensing)\b/.test(document.body.className)) drawMinimap();   // not while it is hidden (the styles in build.js)
  drawCompass();
}
// ---- minimap: heading-up, ~1.2 km radius; route line, rings (next one pulsing), eagles, cables, places ----
const mmCanvas = document.getElementById('minimap'), mm = mmCanvas.getContext('2d');
const MM = 84, MM_SCALE = 84 / 1300;
function mmPt(x, z, out) { // world -> minimap px, heading up
  const dx = x - g.px, dz = z - g.pz, c = Math.cos(g.heading), s = Math.sin(g.heading);
  out[0] = MM + (dx * c - dz * s) * MM_SCALE; out[1] = MM - (dx * s + dz * c) * MM_SCALE;
}
const mmP = new Float64Array(2), mmTag = [];
function mmPlace() { // nearest place while on foot
  let b = -1, bd = 1e9;
  for (let p = 0; p < PLACES.length; p++) { const d = Math.hypot(PLACES[p].x - g.px, PLACES[p].z - g.pz); if (d < bd) { bd = d; b = p; } }
  return b < 0 ? '' : PLACES[b].name + ' ' + (bd > 999 ? (bd / 1000).toFixed(1) + ' km' : (bd | 0) + ' m');
}
// jump straight onto the toy train (1) or the raft at the top of the Ganga run (2)
function quickTravel(kind) {
  if (kind === VEH.TRAIN) { g.px = STATION.x; g.pz = STATION.z; g.heading = Math.PI / 2; }
  else { g.pz = RAFT_Z1 - 600; g.px = raftRiverX(g.pz); g.heading = Math.PI; }
  g.state = 'walking'; g.veh = 0; g.walkV = 0; g.vy = 0; g.air = 0; g.airspeed = 0; run.dead = 0;
  g.py = drawnHeight(g.px, g.pz) + 1.2;
  vehicleEnter(g, kind);
  hudToast.textContent = kind === VEH.TRAIN ? 'Kangra toy train — W to drive' : 'Ganga raft — the current carries you';
  hudToast.className = 'on'; toastT = 2.2; sfx('orb');
}
// ---- compass ribbon: cardinal points, the next route point and nearby places, scrolling with your heading ----
const compassEl = document.getElementById('cstrip'), CW = 260;   // pixels per 90 degrees
let compassT = 0, compassHTML = '';
function drawCompass() {
  if (!compassEl || ++compassT % 3) return;
  const box = compassEl.parentElement.clientWidth || 400, hd = ((g.heading / DEG) % 360 + 360) % 360;   // heading: 0 = +z (north, as on the minimap), 90 = +x
  let h = '';
  const put = (deg, txt, cls) => { let d = ((deg - hd + 540) % 360) - 180; if (Math.abs(d) > 100) return; h += '<span class="' + cls + '" style="left:' + (box / 2 + d / 90 * CW).toFixed(0) + 'px">' + txt + '</span>'; };
  ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'].forEach((n, i) => put(i * 45, n, i % 2 ? '' : 'c'));
  for (let a = 15; a < 360; a += 15) if (a % 45) put(a, '|', 't');
  const brg = (x, z) => ((Math.atan2(x - g.px, z - g.pz) / DEG) % 360 + 360) % 360;
  const T = typeof navTarget === 'function' ? navTarget() : null;
  if (T && worldOf(g.px, g.pz) === T.w) put(brg(T.go[0], T.go[1]), '◆ ' + fmtD(Math.hypot(T.go[0] - g.px, T.go[1] - g.pz)), 'nav');
  if (bino.pin) put(brg(bino.pin.x, bino.pin.z), '📍 ' + hudEsc(bino.pin.name) + ' ' + fmtD(Math.hypot(bino.pin.x - g.px, bino.pin.z - g.pz)), 'nav');   // pinned through the binoculars
  // the nearest few places, never two labels on top of each other (about 7 px per letter)
  const near = [];
  const kT = khojTarget();   // a treasure hunt's answer is not shown on the compass (play.js)
  for (let i = 0; i < PLACES.length; i++) { const p = PLACES[i], d = Math.hypot(p.x - g.px, p.z - g.pz); if (d > 200 && d < 6000 && p !== kT) near.push([d, p]); }
  near.sort((a, b) => a[0] - b[0]);
  const used = [];
  if (T && worldOf(g.px, g.pz) === T.w) used.push([brg(T.go[0], T.go[1]), 60]);
  for (const [, p] of near) {
    if (used.length >= 5) break;
    const b = brg(p.x, p.z), wPx = p.name.length * 7 / 2;
    if (used.some(([b2, w2]) => Math.abs(((b - b2 + 540) % 360) - 180) / 90 * CW < wPx + w2 + 8)) continue;
    used.push([b, wPx]); put(b, p.name, 'pl');
  }
  if (h !== compassHTML) { compassHTML = h; compassEl.innerHTML = h; }   // the page is laid out again only when the strip has really changed
}
function drawMinimap() {
  mm.clearRect(0, 0, 168, 168);
  mm.save(); mm.beginPath(); mm.arc(MM, MM, 82, 0, 6.283); mm.clip();
  mm.fillStyle = 'rgba(14,24,32,0.55)'; mm.fillRect(0, 0, 168, 168);
  // route centre line
  mm.strokeStyle = 'rgba(120,200,255,0.45)'; mm.lineWidth = 6; mm.beginPath();
  for (let k = -6; k <= 14; k++) { const z = g.pz + k * 120; mmPt(routeCX(g.px, z), z, mmP); k === -6 ? mm.moveTo(mmP[0], mmP[1]) : mm.lineTo(mmP[0], mmP[1]); }
  mm.stroke();
  if (g.px < -80000) { mm.strokeStyle = 'rgba(243,223,168,0.75)'; mm.lineWidth = 2; mm.beginPath();   // the roads near you
    for (const L of ROADS[siteIdx(g.px, g.pz)]) for (let i = 0, on = false; i < L.length; i++) { const p = L[i]; if (Math.abs(p[0] - g.px) > 1500 || Math.abs(p[1] - g.pz) > 1500) { on = false; continue; } mmPt(p[0], p[1], mmP); on ? mm.lineTo(mmP[0], mmP[1]) : mm.moveTo(mmP[0], mmP[1]); on = true; }
    mm.stroke(); }
  // places: a mark for each, names only where they do not run into one another
  mm.fillStyle = '#ffe9a8'; mm.font = '600 10px system-ui'; mm.textAlign = 'center'; mmTag.length = 0;
  const kT = khojTarget();   // a treasure hunt's answer keeps its name off the map (play.js)
  for (let p = 0; p < PLACES.length; p++) { const P = PLACES[p]; if (Math.abs(P.z - g.pz) > 2500 || Math.abs(P.x - g.px) > 2500) continue; mmPt(P.x, P.z, mmP); mm.fillRect(mmP[0] - 3, mmP[1] - 3, 6, 6); if (P === kT) continue;
    let ok = true; for (let t = 0; t < mmTag.length && ok; t += 2) if (Math.abs(mmTag[t + 1] - mmP[1]) < 11 && Math.abs(mmTag[t] - mmP[0]) < 70) ok = false; if (ok) { mmTag.push(mmP[0], mmP[1]); mm.fillText(P.name, mmP[0], mmP[1] - 6); } }
  // toy-train line and the raft river
  if (Math.abs(STATION.z - g.pz) < 3000 && Math.abs(STATION.x - g.px) < 4000) {
    mm.strokeStyle = '#c9a070'; mm.lineWidth = 2.5; mm.beginPath();
    for (let x = RAIL_X0; x <= RAIL_X1; x += 100) { mmPt(x, railZ(x), mmP); x === RAIL_X0 ? mm.moveTo(mmP[0], mmP[1]) : mm.lineTo(mmP[0], mmP[1]); }
    mm.stroke(); mmPt(STATION.x, STATION.z, mmP); mm.fillStyle = '#c9a070'; mm.fillText('🚂 Train', mmP[0], mmP[1] - 6);
  }
  if (g.px > 18000 && g.pz > RAFT_Z0 - 1500 && g.pz < RAFT_Z1 + 1500) {
    mm.strokeStyle = '#4ab8ff'; mm.lineWidth = 3; mm.beginPath();
    for (let k = -12; k <= 12; k++) { const z = Math.max(RAFT_Z0, Math.min(RAFT_Z1, g.pz + k * 120)); mmPt(raftRiverX(z), z, mmP); k === -12 ? mm.moveTo(mmP[0], mmP[1]) : mm.lineTo(mmP[0], mmP[1]); }
    mm.stroke();
  }
  // cables
  mm.strokeStyle = '#ff5a4a'; mm.lineWidth = 2;
  for (let w = 0; w < WIRE_N; w++) { if (!run.walive[w]) continue; mm.beginPath(); mmPt(run.wax[w], run.waz[w], mmP); mm.moveTo(mmP[0], mmP[1]); mmPt(run.wbx[w], run.wbz[w], mmP); mm.lineTo(mmP[0], mmP[1]); mm.stroke(); }
  // eagles
  mm.fillStyle = '#ff7a5a';
  for (let e = 0; e < EAGLE_N; e++) { if (!run.ealive[e]) continue; mmPt(run.ex[e], run.ez[e], mmP); mm.fillRect(mmP[0] - 1.5, mmP[1] - 1.5, 3, 3); }
  mm.fillStyle = '#ffd75a'; for (let c = 0; c < AC_N; c++) if (run.calive[c]) { mmPt(run.cx[c], run.cz[c], mmP); mm.fillRect(mmP[0] - 1, mmP[1] - 1, 2, 2); }
  // rings, path order lines between them
  const nx = nextRing(run, g), cols = ['#ffa020', '#5ad8ff', '#ffe060', '#ffffff'];
  for (let i = 0; i < RING_N; i++) {
    if (!run.ralive[i]) continue;
    mmPt(run.rx[i], run.rz[i], mmP);
    mm.fillStyle = cols[run.rtype[i]];
    mm.beginPath(); mm.arc(mmP[0], mmP[1], i === nx ? 5 + Math.sin(frameN * 0.2) * 1.5 : 3, 0, 6.283); mm.fill();
  }
  const TM = taskMarks(g);   // what you are after: a task's spots, a ride's goal, a fort's next ring (sites.js)
  for (const [x, z, c, to] of TM.M) { mmPt(x, z, mmP); mm.fillStyle = c; mm.strokeStyle = '#fff'; mm.lineWidth = 1.5; mm.beginPath(); mm.arc(mmP[0], mmP[1], to ? 5 + Math.sin(frameN * 0.15) : 3.5, 0, 6.283); mm.fill(); if (to) mm.stroke(); }
  mm.restore();
  for (const [x, z, c, to] of TM.M) if (to) { mmPt(x, z, mmP); const dx = mmP[0] - MM, dy = mmP[1] - MM; if (Math.hypot(dx, dy) > 76) { const a = Math.atan2(dy, dx); mm.save(); mm.translate(MM + Math.cos(a) * 74, MM + Math.sin(a) * 74); mm.rotate(a); mm.fillStyle = c; mm.beginPath(); mm.moveTo(10, 0); mm.lineTo(-6, -8); mm.lineTo(-6, 8); mm.fill(); mm.restore(); } }
  // next ring beyond the edge: a chevron on the rim pointing at it
  if (nx >= 0) {
    mmPt(run.rx[nx], run.rz[nx], mmP);
    const dx = mmP[0] - MM, dy = mmP[1] - MM, d = Math.hypot(dx, dy);
    if (d > 76) { const a = Math.atan2(dy, dx); mm.save(); mm.translate(MM + Math.cos(a) * 74, MM + Math.sin(a) * 74); mm.rotate(a);
      mm.fillStyle = '#ffb43a'; mm.beginPath(); mm.moveTo(8, 0); mm.lineTo(-5, -6); mm.lineTo(-5, 6); mm.fill(); mm.restore(); }
    const dd = Math.hypot(run.rx[nx] - g.px, run.rz[nx] - g.pz), up = run.ry[nx] - g.py;
    mmDist.textContent = (dd > 999 ? (dd / 1000).toFixed(1) + ' km' : (dd | 0) + ' m') + (up > 25 ? '  ▲ climb' : up < -25 ? '  ▼ dive' : '');
  }
  if (g.state === 'walking' || g.state === 'vehicle') mmDist.textContent = khojMask(mmPlace());
  if (TM.label) mmDist.textContent = khojMask(TM.label);
  { const T = navTarget(); if (T && worldOf(g.px, g.pz) === T.w) {   // the route target: a blue line and marker, or a chevron on the rim
    mmPt(T.go[0], T.go[1], mmP); let dx = mmP[0] - MM, dy = mmP[1] - MM; const d = Math.hypot(dx, dy);
    mm.save(); mm.beginPath(); mm.arc(MM, MM, 82, 0, 6.283); mm.clip(); mm.strokeStyle = '#5ad1ff'; mm.lineWidth = 2.5; mm.setLineDash([5, 4]); mm.beginPath(); mm.moveTo(MM, MM); mm.lineTo(mmP[0], mmP[1]); mm.stroke(); mm.restore();
    if (d > 76) { const a = Math.atan2(dy, dx); mm.save(); mm.translate(MM + Math.cos(a) * 74, MM + Math.sin(a) * 74); mm.rotate(a); mm.fillStyle = '#5ad1ff'; mm.beginPath(); mm.moveTo(9, 0); mm.lineTo(-5, -7); mm.lineTo(-5, 7); mm.fill(); mm.restore(); }
    else { mm.fillStyle = '#5ad1ff'; mm.beginPath(); mm.arc(mmP[0], mmP[1], 5, 0, 6.283); mm.fill(); }
    mmDist.textContent = '🧭 ' + fmtD(Math.hypot(T.go[0] - g.px, T.go[1] - g.pz));
  } }
  // pilot + north tick
  mm.fillStyle = '#fff'; mm.beginPath(); mm.moveTo(MM, MM - 8); mm.lineTo(MM - 5, MM + 6); mm.lineTo(MM + 5, MM + 6); mm.fill();
  mmPt(g.px, g.pz + 1e4, mmP); const na = Math.atan2(mmP[1] - MM, mmP[0] - MM);
  mm.fillStyle = '#ff6a50'; mm.font = '700 12px system-ui'; mm.fillText('N', MM + Math.cos(na) * 72, MM + Math.sin(na) * 72 + 4);
  mm.strokeStyle = 'rgba(255,255,255,0.5)'; mm.lineWidth = 1.5; mm.beginPath(); mm.arc(MM, MM, 82, 0, 6.283); mm.stroke();
}
// endless HUD text: hints go in a card at the bottom centre; key controls become a list of key chips at the bottom left
// that fades out a few seconds after it changes and comes back once you have pressed nothing for a while
const hudCtl = document.getElementById('ctl'), hudTip = document.getElementById('tip'), hudKhel = document.getElementById('khelb'); let khelSig = ''; hudKhel.addEventListener('pointerdown', e => { if (e.target.closest('button')) { e.preventDefault(); fun.want = true; } });
function khelShow() { const b = flow.mode === 'flight' && fun.on ? khel.board : ''; if (b === khelSig) return; khelSig = b; hudKhel.innerHTML = b && '<button aria-label="Stop the game">✕</button>' + b; hudKhel.classList.toggle('on', !!b); }
let ctlSig = '', ctlShowT = 0, tipSig = '', lastKeyT = 0;
addEventListener('keydown', () => { lastKeyT = performance.now(); });
const KEY_RE = /^((?:Hold )?(?:[A-Z]\/[A-Z]|Space|Shift|Esc|[A-Z]|[0-9])(?: or mouse)?)\s+(.+)$/;
function hudEsc(t) { return t.replace(/[&<>]/g, c => c === '&' ? '&amp;' : c === '<' ? '&lt;' : '&gt;'); }
// the messages that stay up: those of something you are in the middle of. All the rest are said once, for a few seconds
function hudLive(g) {
  const big = g.state === 'vehicle' && g.veh >= VEH.PLANE;
  return [typeof MD !== 'undefined' && MD.hint, raaz.hint, school.on && school.hint, tandem.on && tandem.hint, story.on && story.hint, hike.on && hike.hint, ride.on && nav.hint, yj.hint, khoj.on && khoj.hint, fun.on && fun.hint, chal.lant && chal.hint, (vj.got > 0 || vj.ask) && vj.hint, quest.hint,
    site.task >= 0 && site.msgT > 0 && site.hint, xc.on && xc.hint, big && (g.veh === VEH.ROCKET ? g.rkMsg : planeMsg(g)), (g.state === 'inflating' || g.state === 'tree' || g.message === TREE_WARN) && hudMsg.textContent].filter(Boolean);
}
const tipSeen = new Map(); let tipAt = 0;
function tipPick(tips, live, now) {
  if (!fun.on) tips = tips.filter(t => !/ · Q to /.test(t));   // a ride here is a key chip (or the big button)
  const dt = Math.min(400, now - tipAt); tipAt = now;
  const on = new Set(live.split('\n')), keep = tips.filter(t => on.has(t) || t.startsWith('🫁'));
  keep.push(...tips.filter(t => !keep.includes(t) && !t.startsWith('🧗') && /(^|· )E (?:to|for) /.test(t)));   // what E does here, if nothing is going on (a wall to climb: said once)
  let one = '';
  for (const t of tips) {   // the same words with other numbers in them are the same message; it can come back once it has been away for three minutes
    const sig = t.replace(/[^\p{L}]+/gu, ' '); let s = tipSeen.get(sig);
    if (!s || now - s.last > 180000) tipSeen.set(sig, s = { shown: 0, last: now });
    s.last = now; if (!keep.length && !one && s.shown < 7000) { s.shown += dt; one = t; }
  }
  if (tipSeen.size > 400) tipSeen.clear();
  return keep.length ? keep.slice(0, yj.on || ride.on || keep.some(t => t.startsWith('💡')) ? 3 : 1) : one ? [one] : [];
}
function msgRender(text, live) {
  const lines = text.split('\n').filter(l => l.trim()), tips = [], ctl = [];
  for (const line of lines) {
    const segs = line.split(/\s+·\s+/).map(x => x.trim()).filter(Boolean);
    const keyed = segs.filter(x => KEY_RE.test(x)).length;
    if (keyed >= 2 && keyed >= segs.length * 0.5) { for (const x of segs) ctl.push(x); } else tips.push(line);
  }
  const now = performance.now(), eyes = g.state === 'walking' && !funSeated();
  if (document.body.classList.contains('eyes') !== eyes) document.body.classList.toggle('eyes', eyes);
  if (funSeated() && khel.board && document.body.classList.contains('tphone')) { tips.length = ctl.length = 0; tips.push(fun.hint); live = fun.hint; }   // in a game (khel.js) its hint is the only line, keys and all: the big button is read from it
  const show = tipPick(tips, live || '', now);
  if (document.body.classList.contains('tphone')) {   // a phone: no key chips; one short message at the top (tap it for all), and the big button does the rest (hud-phone.js, touch.js)
    if (typeof touchActSet === 'function') touchActSet(touchAction(tips, ctl.map(x => { const m = x.match(KEY_RE); return m ? [m[1], m[2]] : ['', x]; }), { walking: g.state === 'walking', flying: g.state === 'flying', vehicle: g.state === 'vehicle', inside: typeof MD !== 'undefined' && !!MD.in }),
      { walking: g.state === 'walking', flying: g.state === 'flying', vehicle: g.state === 'vehicle', veh: g.veh, gear: (g.gear === undefined ? 1 : g.gear) + 1, seated: funSeated(), inside: typeof MD !== 'undefined' && !!MD.in, cool: Math.ceil(g.boostCd || 0) });
    if (hudCtl.innerHTML) hudCtl.innerHTML = '';
    const n = show.length, i = n ? Math.floor(now / 5000) % n : 0, one = n ? phoneTip(show[i]) : '';
    const html = hudTip.classList.contains('open') || show.some(t => t.startsWith('💡')) ? show.map(t => '<div>' + hudEsc(t) + '</div>').join('') : one ? '<div>' + hudEsc(one) + (n > 1 ? ' <i>' + (i + 1) + '/' + n + '</i>' : '') + '</div>' : '';
    if (html !== tipSig) { tipSig = html; hudTip.innerHTML = html; }
    return;
  }
  for (const t of tips) { const m = !fun.on && t.match(/ · Q to ([^·]+)/); if (m) ctl.push('Q ' + m[1].trim()); }   // a ride here: a key like the others
  const sig = ctl.map(x => x.replace(/\(\d+s\)|🔥| ready|\d\/4/g, '')).join('|');
  if (sig !== ctlSig) { ctlSig = sig; ctlShowT = now; }
  hudCtl.innerHTML = ctl.map(x => { const m = x.match(KEY_RE); return m ? '<div><b>' + hudEsc(m[1]) + '</b>' + hudEsc(m[2]) + '</div>' : '<div><b class="st">•</b>' + hudEsc(x) + '</div>'; }).join('');
  const idle = now - lastKeyT > 6000;
  hudCtl.classList.toggle('off', !(now - ctlShowT < 7000 || idle));
  // through your own eyes the picture stays clear: one line at a time, the keys only for a moment
  if (eyes) { if (eye.now) hudCtl.classList.toggle('off', now - ctlShowT > 7000); }
  const ts = show.join('\n');
  if (ts !== tipSig) { tipSig = ts; hudTip.innerHTML = show.map(t => '<div>' + hudEsc(t) + '</div>').join(''); }
}
// aeroplane: what to do right now, in one line
function planeMsg(g) {
  const kmh = g.vspd * 3.6;
  if (!(g.planeAir > 0)) return g.vspd < 1 && g.thr < 0.05 ? '✈ On the runway · hold W to open the throttle · L to get out'
    : kmh < 230 ? '✈ Take-off roll · keep W held · ' + Math.round(kmh) + ' of 230 km/h'
    : '✈ Rotate! Hold Space to lift the nose';
  const agl = g.py - drawnHeight(g.px, g.pz);
  return agl < 300 && g.vy < 0 ? '✈ Landing · S to slow under 340 km/h · wings level (A/D) · Shift/Space to ease the nose'
    : '✈ W/S throttle · Space nose up · Shift nose down · A/D bank to turn';
}
// cockpit readout for the aeroplane and the rocket
function cockpitStats(g) {
  const agl = g.py - drawnHeight(g.px, g.pz);
  if (g.veh === VEH.ROCKET && g.moon) return '🌙 ALT ' + Math.round(g.moonH) + ' m  ·  ' + (g.moonV < 0 ? '▼ ' : '▲ ') + Math.abs(g.moonV || 0).toFixed(1) + ' m/s  ·  FUEL ' + Math.round(g.moonFuel || 0) + '%';
  if (g.veh === VEH.ROCKET) { const alt = g.py - (g.rkBase || 0); return 'ALT ' + (alt > 2000 ? (alt / 1000).toFixed(1) + ' km' : Math.round(alt) + ' m') + '  ·  ' + Math.round(Math.hypot(g.vx || 0, g.vy || 0, g.vz || 0) * 3.6) + ' km/h'; }
  return 'SPD ' + Math.round(g.vspd * 3.6) + ' km/h  ·  ALT ' + Math.round(agl) + ' m  ·  ' + (g.vy >= 0 ? '▲ ' : '▼ ') + Math.abs(g.vy).toFixed(0) + ' m/s  ·  THR ' + Math.round((g.thr || 0) * 100) + '%';
}
function updateHUD() {
  if (flow.mode !== 'flight') return;
  if (frameN % 10 === 0 || !flow.endless) hudMsg.textContent = !flow.endless ? (g.message || '')
    : g.state === 'walking' ? (run.near >= 0 && !(run.footA[run.near]) ? 'E — ' + (PLACES[run.near].act ? PLACES[run.near].act : PLACES[run.near].home ? 'start a home mission at ' : PLACES[run.near].jyotir ? 'take darshan at ' : PLACES[run.near].mon >= 0 || PLACES[run.near].isro ? 'explore ' : PLACES[run.near].holy ? 'ring the temple bell at ' : PLACES[run.near].kashi ? 'offer marigolds at ' : 'spin the prayer wheel at ') + PLACES[run.near].name + '     ·     ' : '')
      + 'W walk · Shift run · Space jump · L ride: ' + modesAt(g).map(m => MODES[m][0]).join(' ') + ' · X scan · B binoculars'
    : g.state === 'vehicle' ? (g.veh === VEH.ROCKET ? (g.rkMsg || '')
      : g.veh === VEH.PLANE ? planeMsg(g)
      : g.veh === VEH.JET ? 'Space up · Shift down · W/S forward/back · A/D turn · B boost · L to switch when landed'
      : g.veh === VEH.BOAT ? (g.craft ? 'W paddle · A/D steer · L to step ashore or switch' : 'W throttle · S astern · A/D steer · B boost · L to step ashore or switch')
      : g.veh === VEH.HELI ? 'W/S fly · A/D or mouse turn · Space up · Shift down (or mouse high/low) · F get out when landed'
      : g.veh === VEH.SKATE ? 'W push · Shift long strides · A/D or mouse carve · S stop · Space jump, then A/D to spin · F take off skates'
      : g.veh === VEH.YAK ? (desertAt(g.px, g.pz) ? 'W walk · Shift trot · A/D or mouse turn · camels cross sand that bikes cannot · F climb down' : 'W walk · Shift trot · A/D or mouse turn · yaks climb what bikes cannot · F climb down')
      : g.veh === VEH.RAFT ? 'The current carries you · W paddle · S back-paddle · A/D or mouse ferry across · dodge the boulders · F step ashore'
      : g.veh === VEH.TRAIN ? 'W pull away · S brake / reverse · Space whistle · F get down'
      : g.veh === VEH.BIKE ? 'W throttle · S brake · A/D or mouse steer · Shift boost · Space hop · F get off'
      : 'Let the slope carry you · W skate · S snowplough · A/D or mouse carve · Space jump · F take off skis')
    : g.state === 'inflating' ? 'Hold W and run — the wing is coming up' : g.state === 'tree' || g.message === TREE_WARN ? g.message : '';
  if (frameN % 10 === 0 && flow.endless && quest.hint && (g.state === 'vehicle' || g.state === 'walking')) hudMsg.textContent = quest.hint + '\n' + hudMsg.textContent;
  if (frameN % 10 === 0 && flow.endless && site.hint) hudMsg.textContent = site.hint + '\n' + hudMsg.textContent;
  if (flow.endless) scanHud(g);
  mpTagsUpdate(g); skyTagsUpdate(g);
  if (frameN % 10 === 0 && flow.endless && mp.hint) hudMsg.textContent = mp.hint + '\n' + hudMsg.textContent;
  if (frameN % 10 === 0 && flow.endless && enc.hint && !yj.on && !ride.on) hudMsg.textContent = enc.hint + '\n' + hudMsg.textContent;
  if (frameN % 10 === 0 && flow.endless && xc.on && xc.hint) hudMsg.textContent = xc.hint + (guide.hint ? '\n' + guide.hint : '') + '\n' + hudMsg.textContent;
  if (frameN % 10 === 0 && flow.endless && story.hint) hudMsg.textContent = story.hint + '\n' + hudMsg.textContent;
  if (frameN % 10 === 0 && flow.endless && tandem.on && tandem.hint) hudMsg.textContent = tandem.hint + '\n' + hudMsg.textContent;
  if (frameN % 10 === 0 && flow.endless && school.on && school.hint) hudMsg.textContent = school.hint + '\n' + hudMsg.textContent;
  if (frameN % 10 === 0 && flow.endless && hike.on && hike.hint) hudMsg.textContent = hike.hint + '\n' + hudMsg.textContent;
  if (frameN % 10 === 0 && flow.endless && g.hypoxia > 0.08 && g.state === 'flying') hudMsg.textContent = '🫁 Thin air above 5,500 m · your head swims and your hands go slow · fly lower (the shop has an oxygen kit)\n' + hudMsg.textContent;
  if (frameN % 10 === 0 && flow.endless && yj.hint) hudMsg.textContent = yj.hint;
  if (frameN % 10 === 0 && flow.endless && nav.hint) hudMsg.textContent = nav.hint + '\n' + (ride.on ? '' : hudMsg.textContent);
  else if (frameN % 10 === 0 && flow.endless && scan.hint) hudMsg.textContent = scan.hint + '\n' + hudMsg.textContent;
  else if (frameN % 10 === 0 && flow.endless && SOL.hint) hudMsg.textContent = SOL.hint + '\n' + hudMsg.textContent;
  else if (frameN % 10 === 0 && flow.endless && (ssn.hint || coast.hint || lrn.hint || bh.hint)) hudMsg.textContent = (ssn.hint || coast.hint || lrn.hint || bh.hint) + '\n' + hudMsg.textContent;   // a migration or festival (seasons.js) first
  if (frameN % 10 === 0 && flow.endless && kashi.hint && !yj.on) hudMsg.textContent = kashi.hint + '\n' + hudMsg.textContent;
  if (frameN % 10 === 0 && flow.endless && vj.hint && !yj.on && !ride.on) hudMsg.textContent = vj.hint + '\n' + hudMsg.textContent;   // Bharat Vijay's fort (vijay.js)
  if (frameN % 10 === 0 && flow.endless && typeof chal !== 'undefined' && chal.hint && !yj.on && !ride.on && !funSeated()) hudMsg.textContent = chal.hint + '\n' + hudMsg.textContent;   // a place challenge: bridge, lanterns (chal.js)
  if (frameN % 10 === 0 && flow.endless && khoj.hint && !yj.on && !ride.on) hudMsg.textContent = khoj.hint + '\n' + hudMsg.textContent;   // the treasure hunt (play.js)
  if (frameN % 3 === 0 || !khel.board) khelShow();   // the score card of a game (khel.js)
  if (frameN % 10 === 0 && flow.endless && fun.hint && !yj.on && !ride.on) hudMsg.textContent = fun.on ? fun.hint : fun.hint + '\n' + hudMsg.textContent;   // a ride or a game at this place (fun.js)
  if (frameN % 10 === 0 && flow.endless && typeof MD !== 'undefined' && MD.hint) hudMsg.textContent = MD.in ? MD.hint : MD.hint + '\n' + hudMsg.textContent;   // the temple door, and the steps inside (mandir.js)
  if (frameN % 10 === 0 && flow.endless && raaz.hint && !yj.on && !ride.on && !funSeated() && !utsOn()) hudMsg.textContent = raaz.hint + '\n' + hudMsg.textContent;   // a mission's step (raaz.js)
  // the aeroplane and the rocket get their own cockpit lines only: no glider route, shrine or task hints
  const bigRide = g.state === 'vehicle' && g.veh >= VEH.PLANE;
  if (frameN % 10 === 0 && flow.endless && bigRide) hudMsg.textContent = g.veh === VEH.ROCKET ? (g.rkMsg || '') : planeMsg(g);
  if (frameN % 10 === 0 && flow.endless && g.state === 'vehicle' && g.veh < VEH.PLANE) hudMsg.textContent += '  ·  Q/E gear ' + ((g.gear === undefined ? 1 : g.gear) + 1) + '/4 · B boost' + (g.boostT > 0 ? ' 🔥' : g.boostCd > 0 ? ' (' + Math.ceil(g.boostCd) + 's)' : ' ready');
  document.body.classList.toggle('endless', !!flow.endless);
  if (flow.endless && frameN % 10 === 0 && khoj.on) hudMsg.textContent = khojMask(hudMsg.textContent);   // no spoilers: the hunt's answer is not named on screen (play.js)
  if (flow.endless && frameN % 10 === 0) msgRender(hudMsg.textContent, hudLive(g).map(khojMask).join('\n'));
  if (flow.endless) { updateRunHUD(); if (frameN % 10 === 0) hudStats.textContent = bigRide ? cockpitStats(g) : 'AS ' + (g.airspeed * 3.6).toFixed(0) + ' km/h  vario ' + g.vy.toFixed(1) + ' m/s' + (g.gearVario && g.state === 'flying' ? varioText(g) : ''); return; }
  if (frameN % 10 === 0) {
    if (!scripted.on) hudGoal.textContent = missionHint(MISSIONS[flow.mission], g, missionState);
    const avg = frameN > 0 ? frameTimes.subarray(0, Math.min(frameN, frameTimes.length)).reduce((a, b) => a + b, 0) / Math.min(frameN, frameTimes.length) : 0;
    hudStats.textContent = 'alt ' + (g.py - terrainHeight(g.px, g.pz)).toFixed(0) + 'm  '
      + 'AS ' + g.airspeed.toFixed(1) + 'm/s  '
      + 'vario ' + g.vy.toFixed(1) + 'm/s  '
      + 'frame ' + avg.toFixed(1) + 'ms'
      + (game.lastGpuMs !== undefined ? ' gpu ' + game.lastGpuMs.toFixed(1) + 'ms' : '')
      + (scripted.on ? '  SCRIPTED ' + scripted.frame.toFixed(0) + 's' : '');
  }
}

// ---- input ----
const normKey = e => e.code || (e.key && e.key.length === 1 ? 'Key' + e.key.toUpperCase() : e.key);
// ---- L: the ride picker. Lists what fits here (modesAt), 1-9 or arrows + Enter to choose, L again to step through ----
const modePick = { on: false, list: [], i: 0, el: null };
function modePickOpen() {
  if (flow.mode !== 'flight' || !flow.endless) return;
  const why = modeCanSwitch(g);
  if (why) { hudToast.textContent = why; hudToast.className = 'on'; toastT = 1.2; return; }
  modePick.list = modesAt(g).filter(m => !hike.on || m === 'glider' || m === 'walk'); modePick.i = 0;   // a hike: only your wing
  if (!modePick.list.length) { hudToast.textContent = 'Nothing else to ride here'; hudToast.className = 'on'; toastT = 1.2; return; }
  if (!modePick.el) {
    const el = modePick.el = document.createElement('div');
    el.id = 'modepick';
    el.style.cssText = 'position:fixed;left:50%;bottom:120px;transform:translateX(-50%);z-index:30;display:flex;flex-wrap:wrap;gap:8px;justify-content:center;max-width:min(92vw,760px);padding:12px;border-radius:16px;background:rgba(12,18,28,0.82);backdrop-filter:blur(6px);color:#fff;font:600 14px system-ui;box-shadow:0 6px 30px rgba(0,0,0,0.4)';
    el.addEventListener('pointerdown', ev => { const b = ev.target.closest('[data-i]'); if (b) { ev.preventDefault(); modePick.i = +b.dataset.i; modePickKey('Enter'); } });
    document.body.appendChild(el);
  }
  modePick.on = true; modePickDraw(); sfx('gate');
}
function modePickDraw() {
  const L = modePick.list;
  modePick.el.innerHTML = '<div style="width:100%;text-align:center;font-weight:500;opacity:0.75;margin-bottom:2px">Choose how to travel · ' + (document.body.classList.contains('tphone') ? 'tap one' : (L.length > 1 ? '1–' + Math.min(9, L.length) + ' or ←/→ then Enter' : 'Enter') + ' · Esc to close') + '</div>' +
    L.map((m, i) => '<button data-i="' + i + '" style="all:unset;cursor:pointer;padding:9px 12px;border-radius:12px;display:flex;align-items:center;gap:6px;background:' + (i === modePick.i ? '#ff9a2e;color:#111' : 'rgba(255,255,255,0.1)') + '"><span style="opacity:0.6;font-size:11px">' + (i < 9 ? i + 1 : '') + '</span><span style="font-size:20px">' + MODES[m][0] + '</span>' + MODES[m][1] + '</button>').join('');
  modePick.el.style.display = 'flex';
}
function modePickClose() { modePick.on = false; if (modePick.el) modePick.el.style.display = 'none'; }
function modePickKey(k) {
  const n = modePick.list.length;
  if (k === 'Escape' || k === 'KeyF') { modePickClose(); return; }
  if (/^Digit[1-9]$/.test(k) && +k[5] <= n) { modePick.i = +k[5] - 1; k = 'Enter'; }
  if (k === 'ArrowRight' || k === 'ArrowDown' || k === 'KeyD' || k === 'KeyS' || k === 'KeyL' || k === 'Tab') { modePick.i = (modePick.i + 1) % n; modePickDraw(); return; }
  if (k === 'ArrowLeft' || k === 'ArrowUp' || k === 'KeyA' || k === 'KeyW') { modePick.i = (modePick.i + n - 1) % n; modePickDraw(); return; }
  if (k === 'Enter' || k === 'NumpadEnter' || k === 'Space' || k === 'KeyE') {
    const id = modePick.list[modePick.i]; modePickClose();
    const why = modeCanSwitch(g); if (why) { hudToast.textContent = why; hudToast.className = 'on'; toastT = 1.2; return; }
    for (const q of ['w', 's', 'a', 'd', 'space', 'run']) input[q] = false;
    hudToast.textContent = MODES[id][0] + ' ' + modeSelect(g, id); hudToast.className = 'on'; toastT = 2.2; sfx('orb');
  }
}
addEventListener('keydown', e => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') && e.key !== 'Escape') return;   // typing a pilot name
  const k = normKey(e);
  if (modePick.on) { e.preventDefault(); if (!e.repeat) modePickKey(k); return; }
  if (rp.on) { if (e.target && e.target.id === 'rpseek' && /^Arrow/.test(k)) return; e.preventDefault(); replayKey(k, e); return; }
  if (shot.on) { e.preventDefault(); shotKey(k, e); return; }
  if (photo.on) { e.preventDefault(); photoKey(k, e, true); return; }
  if (exp.on) { e.preventDefault(); expKey(k, e, true); return; }
  if (bino.on) { e.preventDefault(); binoKey(k, e, true); return; }
  if (typeof mandirKey === 'function' && mandirKey(k)) { e.preventDefault(); return; }   // inside a temple: no vehicles, wing, rides or photos (mandir.js)
  if (k === 'KeyB' && !e.repeat && binoCan(g)) { e.preventDefault(); binoOpen(g); return; }   // on foot: binoculars
  if (k === 'KeyP' && e.shiftKey && flow.mode === 'flight' && flow.endless) { e.preventDefault(); photoModeOpen(); return; }
  if (k === 'Space' || k.startsWith('Arrow')) e.preventDefault();
  if (flow.mode !== 'flight') { if (window.uiKey) window.uiKey(k, e); return; }
  if ((k === 'Enter' || k === 'NumpadEnter') && flow.endless && lrn.res && !lrn.q) { lrn.res = null; return; }   // done reading a Gyaan answer
  if (/^Digit[1-4]$/.test(k) && flow.endless && lrn.q && !e.repeat) { if (+k[5] <= lrn.q.opts.length) { const tn = lrn.q.tune; lrnPick(+k[5] - 1, run); if (!tn) sfx('ok'); } return; }   // a Gyaan question (learn.js)
  if (/^Digit[1-8]$/.test(k) && flow.endless && mp.room && !e.repeat) { mpSig(+k[5] - 1); return; }   // a radio signal to your room (mp.js)
  if (k === 'KeyQ' && flow.endless && !e.repeat && (g.state === 'walking' || g.state === 'flying' || g.state === 'landed')) { fun.want = true; return; }   // the place's own ride or game (fun.js)
  if (funSeated()) {
    if (k === 'Space') { if (!e.repeat) fun.act = true; return; }
    if (!e.repeat) { const t = { KeyA: 'a', ArrowLeft: 'a', KeyD: 'd', ArrowRight: 'd', KeyW: 'w', ArrowUp: 'w' }[k]; if (t) khel.hit[t] = 1; }
    if (/^Key[FLBEXGNR]$/.test(k)) return;
  }
  if (ride.on && /^Key[FLBEXP]$/.test(k)) return;   // riding a train, plane or helicopter: no getting on bikes or launching mid-ride
  if (k === 'KeyW' || k === 'ArrowUp') input.w = true;
  if (k === 'KeyS' || k === 'ArrowDown') input.s = true;
  if (k === 'KeyA' || k === 'ArrowLeft') input.a = true;
  if (k === 'KeyD' || k === 'ArrowRight') input.d = true;
  if (k === 'Space') { input.space = true; if (flow.endless && (yj.on && yj.mode === JM.TRAIN || g.state === 'vehicle' && g.veh === VEH.TRAIN) && !e.repeat) sfx('horn'); }
  if (k === 'ShiftLeft' || k === 'ShiftRight') input.run = true;
  if (k === 'KeyE' && flow.endless && g.state === 'walking') run.interact = true;
  if (k === 'KeyF' && flow.endless && !(yj.on && yj.mode === JM.TRAIN)) {
    if (g.state === 'walking' && hikeNoRide()) { hudToast.textContent = hikeNoRide(); hudToast.className = 'on'; toastT = 2.2; }
    else if (g.state === 'walking' && crewNear(g)) { crewBoard(g); hudToast.textContent = 'Driving the retrieve jeep · F to get out'; hudToast.className = 'on'; toastT = 1.8; sfx('orb'); }
    else if (g.state === 'vehicle' && crewBlocksExit(g)) { hudToast.textContent = crewBlocksExit(g); hudToast.className = 'on'; toastT = 1.4; }
    else if (g.state === 'walking') { const v = vehicleAt(g.px, g.pz); vehicleEnter(g, v); hudToast.textContent = 'On the ' + vehName(v, g.px, g.pz); hudToast.className = 'on'; toastT = 1.6; sfx('orb'); }
    else if (g.state === 'vehicle') { const jeep = g.crewJeep, ok = vehicleExit(g); if (ok && jeep) crewLeave(g); hudToast.textContent = ok ? 'On foot' : (g.veh === VEH.HELI ? 'Land first' : 'Slow down first'); hudToast.className = 'on'; toastT = 1.2; }
  }
  if (k === 'KeyL' && flow.endless && !yj.on && !ride.on && !e.repeat) modePickOpen();
  if (k === 'Tab' && flow.endless) {   // switch between your pilot and the crew's driver (crew.js)
    e.preventDefault(); if (e.repeat) return;
    const msg = crewSwitch(g); hudToast.textContent = msg; hudToast.className = 'on'; toastT = 2.4;
    if (/^(Driving|Back)/.test(msg)) { input.w = input.s = input.a = input.d = input.space = false; if (game.snapCamera) game.snapCamera(); sfx('orb'); }
  }
  if (k === 'KeyE' && flow.endless && g.state === 'vehicle' && g.veh === VEH.ROCKET && (g.rk === 3 || g.rk >= 5)) { if (g.moon) { g.moon = 0; g.moonR = 0; g.rkX = 0; } g.rk = 4; g.rkT = 0; g.rkV = 0; hudToast.textContent = '🔥 De-orbit burn · coming home'; hudToast.className = 'on'; toastT = 1.6; }
  if (flow.endless && g.state === 'vehicle' && (k === 'KeyQ' || k === 'KeyE') && g.veh < VEH.BOAT) {
    const gr = vehicleGear(g, k === 'KeyE' ? 1 : -1);
    hudToast.textContent = 'Gear ' + (gr + 1) + ' of 4 · ' + ['slow', 'normal', 'fast', 'flat out'][gr]; hudToast.className = 'on'; toastT = 1.2;
  }
  if (flow.endless && g.state === 'vehicle' && k === 'KeyB' && !e.repeat) {
    const ok = vehicleBoost(g);
    hudToast.textContent = ok ? 'BOOST!' : 'Booster recharging ' + Math.ceil(g.boostCd) + ' s'; hudToast.className = 'on'; toastT = 1.0;
    if (ok) { sfx('orb'); run.kick = 1; }
  }
  if (flow.endless && g.state === 'flying' && k === 'KeyB' && !e.repeat && !ride.on) {
    const ok = gliderBoost(g);
    hudToast.textContent = ok ? '🚀 BOOST!' : 'Booster recharging ' + Math.ceil(g.boostCd) + ' s'; hudToast.className = 'on'; toastT = 1.0;
    if (ok) { sfx('orb'); run.kick = 1; }
  }
  if (k === 'KeyG' && flow.endless && !e.repeat && !ride.on) {
    const on = cruiseToggle();
    hudToast.textContent = on ? '⏩ Cruise on · fast over open country' : 'Cruise off · flying at glider speed'; hudToast.className = 'on'; toastT = 1.4; sfx('orb'); settingsSync();
  }
  if (k === 'KeyN' && flow.endless && hike.on) { hudToast.textContent = '🏕 On a hike the clock is your score: rest or camp from the phone'; hudToast.className = 'on'; toastT = 2; }
  else if (k === 'KeyN' && flow.endless) { envSkip(3); hudToast.textContent = 'Time passes… ' + envLabel(); hudToast.className = 'on'; toastT = 1.6; }
  if (k === 'KeyK' && flow.endless && e.shiftKey) {   // Shift+K: a storm cell builds a few km away
    const c = stormSpawn(g.px, g.pz, true);
    hudToast.textContent = c ? '⛈ A storm is building ' + (Math.hypot(c.x - g.px, c.z - g.pz) / 1000).toFixed(1) + ' km ' + compass8(Math.atan2(c.x - g.px, c.z - g.pz)) : 'No room for a storm here';
    hudToast.className = 'on'; toastT = 2.2;
  } else if (k === 'KeyK' && flow.endless) { envNextWeather(); hudToast.textContent = 'Weather turning: ' + WEATHERS[env.wNext][5] + ' ' + WEATHERS[env.wNext][0]; hudToast.className = 'on'; toastT = 1.6; }
  if (k === 'KeyT') { mouse.on = !mouse.on; hudToast.textContent = mouse.on ? 'Mouse steering on' : 'Mouse steering off (A / D)'; hudToast.className = 'on'; toastT = 1.4; }
  if (k === 'KeyC' && flow.endless && (g.state === 'walking' || funSeated())) {   // on foot: your eyes, from behind, round you
    if (camMode === 2 || camMode === 1 && !eye.foot) { camMode = 0; eye.foot = true; } else if (eye.foot && camMode !== 2) { camMode = 0; eye.foot = false; } else { camMode = 2; camOrb = Math.PI / 2; camOrbH = 0.25; }
    hudToast.textContent = camMode === 2 ? CAM_NAMES[2] : eye.foot ? (MDL_TOUCH_UI ? 'Your own eyes · drag on the screen to look round' : 'Your own eyes · move the mouse to look round') : 'From behind'; hudToast.className = 'on'; toastT = 2.2; if (camMode === 0 && !eye.foot) game.snapCamera();
  } else if (k === 'KeyC') { camMode = (camMode + 1) % CAM_MODES; if (camMode === 2) { camOrb = Math.PI / 2; camOrbH = 0.25; } hudToast.textContent = CAM_NAMES[camMode]; hudToast.className = 'on'; toastT = 2.2; }
  if (camMode === 2 && (k === 'BracketLeft' || k === 'BracketRight')) camOrb += k === 'BracketLeft' ? -0.35 : 0.35;
  if (k === 'KeyR') { if (flow.endless) game.ui.flyEndless(); else startMission(flow.mission, missionState.attempt); }
  if (k === 'Escape' && window.uiPause) window.uiPause();
  if (k === 'KeyM' && flow.endless && game.ui) game.ui.openMap();
  if (k === 'KeyY' && flow.endless && game.ui) game.ui.bharatScreen();
  if (k === 'KeyH' && flow.endless && game.ui && game.ui.pilotsScreen) game.ui.pilotsScreen();
  if (k === 'KeyI' && flow.endless && game.ui && game.ui.phoneScreen && !e.repeat) game.ui.phoneScreen();
  if (k === 'KeyP' && flow.endless) { bh.photo = true; photoReq = true; }
  if (k === 'KeyX' && flow.endless) scanPress = true;
  if (k === 'KeyZ' && flow.endless && g.wt && !e.repeat) { const m = reserveThrow(g); if (m) { hudToast.textContent = m; hudToast.className = 'on'; toastT = 2.2; } }
  if (k === 'KeyU' && flow.endless) { const S = seasonNext(); hudToast.textContent = S[1] + ' ' + S[0] + ' · ' + S[2]; hudToast.className = 'on'; toastT = 2.5; }
  if (k === 'KeyJ' && flow.endless && !e.repeat) {   // the radio (radio.js): next station
    const S = radioNext(); if (game.ui && game.ui.logbook) { game.ui.logbook().radio = radio.st; if (game.ui.saveLog) game.ui.saveLog(); }
    hudToast.textContent = (S.id === 'off' ? '📻 Radio off · J to turn it on' : S.name + ' · ' + S.tag + ' · J: next station').replace(MDL_TOUCH_UI ? / · J.*$/ : /^$/, ''); hudToast.className = 'on'; toastT = 2.4;
  }
  if (k === 'KeyO') { hudToast.textContent = musicToggle() ? 'Music on' : 'Music off'; hudToast.className = 'on'; toastT = 1.2; settingsSync(); }
  if (k === 'KeyV') { hudToast.textContent = audioToggle() ? 'Sound on' : 'Sound off'; hudToast.className = 'on'; toastT = 1.2; settingsSync(); }
});
addEventListener('keyup', e => {
  const k = normKey(e);
  if (shot.on) return;
  if (photo.on) { photoKey(k, e, false); return; }
  if (exp.on) { expKey(k, e, false); return; }
  if (bino.on) { binoKey(k, e, false); return; }
  if (k === 'KeyW' || k === 'ArrowUp') input.w = false;
  if (k === 'KeyS' || k === 'ArrowDown') input.s = false;
  if (k === 'KeyA' || k === 'ArrowLeft') input.a = false;
  if (k === 'KeyD' || k === 'ArrowRight') input.d = false;
  if (k === 'Space') input.space = false;
  if (k === 'ShiftLeft' || k === 'ShiftRight') input.run = false;
});

// ---- boot + test hooks ----
const game = window.game = window.game || {};
game.g = g; game.ap = ap; game.input = input;
game.toast = (m, t) => { hudToast.textContent = m; hudToast.className = 'on'; toastT = t || 1.6; };
game.inFlight = () => flow.mode === 'flight' && !modePick.on;
// while the loading screen (tools/boot.js) is up, messages go on it; after it has gone, errors go in the usual place
const bootMsg = m => { const b = document.getElementById('boot'), up = b && !b.classList.contains('gone'); document.getElementById(up ? 'bootmsg' : 'msg').textContent = m; };
const bootFail = m => { const b = document.getElementById('boot'); if (b) b.classList.add('err'); bootMsg(m); };
const bootDone = () => { const b = document.getElementById('boot'); if (b) b.classList.add('gone'); };
const bootShow = m => { const b = document.getElementById('boot'); if (b) { b.classList.remove('gone'); bootMsg(m); } };
const bootGone = () => { const b = document.getElementById('boot'); if (b) { b.classList.add('gone'); setTimeout(() => b.remove(), 900); } };
addEventListener('error', e => bootFail('Error: ' + e.message + ' @ ' + (e.filename || '').split('/').pop() + ':' + e.lineno));
addEventListener('unhandledrejection', e => bootFail('Rejection: ' + (e.reason && e.reason.message || e.reason)));
function startMission(i, attempt) {
  flow.endless = false; run.on = false; hudRun.className = '';
  flow.mission = i; flow.mode = 'flight'; flow.endT = 0;
  input.w = input.s = input.a = input.d = input.space = false;
  scripted.on = false; scripted.done = false; scripted.recN = 0;
  envReset(); missionStart(MISSIONS[i], g, missionState, attempt);
  autopilotReset(ap);
  if (game.ready) setWindsocks();
  camX = g.px - Math.sin(g.heading) * 17; camZ = g.pz - Math.cos(g.heading) * 17; camY = g.py + 4.5;
}
game.startMission = startMission;
// what the recorder notes as a flight starts: the wall clock, the light and weather, the wing, the nearest place
const flogCtx = () => ({ now: Date.now(), hour: env.hour, wx: env.wBlend >= 0.5 ? env.wNext : env.w, s: season.i, wing: game.wingIdx || 0, place: flogNear(g.px, g.pz) });
function flogNear(x, z) { let best = '', bd = 3000; for (const p of PLACES) { const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; best = p.name; } } return best; }
function startEndless(seed) {
  { const fd = flogEnd('cut', 0); if (fd && game.ui && game.ui.flightDone) game.ui.flightDone(fd); }   // a flight under way when the run restarts is kept
  darshan.shown = false;
  flow.mode = 'flight'; flow.endless = true; flow.endT = 0; flow.onEnd = null;
  input.w = input.s = input.a = input.d = input.space = false;
  scripted.on = false;
  WIND.x = 0; WIND.z = -1.2;
  { const sd = seed || (1 + Math.floor(Math.random() * 1e6)); envReset(); runStart(g, run, sd); wxStart(sd); }   // the run's days and their weather (weather.js)
  stormReset(); if (typeof crewReset === 'function') crewReset(g);
  encReset(); raazPause();
  g.wt = logbook_ok() && game.ui.logbook().wingTrouble === false ? null : troubleNew();   // wing trouble (trouble.js), off from the pause menu
  shopApply(g);   // gear from the shop (shop.js): vario, oxygen, rain coat, the crew's 4x4, and on the wing when trouble is on
  run.crashDelay = 1.6; run.dead = 0;
  if (game.ready) setWindsocks();
  hudRun.className = 'on'; hudGoal.textContent = ''; lastScoreShown = -1;
  camX = g.px - Math.sin(g.heading) * 26; camZ = g.pz - Math.cos(g.heading) * 26; camY = g.py + 11;
}
game.storyBegin = () => {   // the phone's Story app: the next chapter's scene starts on the radio
  if (!flow.endless || flow.mode !== 'flight' || !game.ui) return null;
  if (raaz.on) raazPause();
  return storyBegin(game.ui.logbook(), g);
};
game.xcBegin = comp => {   // the phone's XC League app: off to Billing launch, on the real wing, clock armed (comp: a Bir Open task, comp.js)
  if (!flow.endless || flow.mode !== 'flight') return false;
  tasksStop(); encReset(); if (crew.mode === 'player' && typeof crewSwitch === 'function') crewSwitch(g);
  if (worldOf(g.px, g.pz) !== 0) travelTo(g, run, LAUNCH.x, LAUNCH.z + 200);
  if (g.wt) troubleClear(g);
  const T = comp ? xcBegin(g, Date.now(), compTask(comp.week, comp.k), comp) : xcBegin(g, Date.now()); game.snapCamera();   // today's task (the same one the phone shows), or the Open's
  wxTaskBegin(T.day);   // the task window: 11:30 and the task day's sky, the same for every pilot (weather.js)
  ghostLoad(T.day);   // your best goal run on this task, if you have one, races beside you (replay.js)
  if (typeof crewReset === 'function') crewReset(g);
  hudToast.textContent = (comp ? '🏆 Bir Open · task ' + (comp.k + 1) + ' of ' + COMP.tasks : '🏁 XC task') + ' · ' + T.km.toFixed(1) + ' km · good luck!'; hudToast.className = 'on'; toastT = 3;
  return true;
};
// the one task at a time: an XC task, a tandem, a lesson or a hike-and-fly stops whatever else was under way
function tasksStop(why) {
  { const fd = flogEnd('cut', 0); if (fd && game.ui && game.ui.flightDone) game.ui.flightDone(fd); }   // the flight so far is kept; the task starts a new one
  if (xc.on) xcStop(g, why || 'abandon');
  if (tandem.on) tandemStop(g);
  if (school.on) schoolStop(g);
  if (hike.on) hikeStop(g, 'stop');
  if (raaz.on) raazPause();   // a mission keeps its step for later (raaz.js)
}
game.raazBegin = i => {   // the phone's Missions app: start a mission, or go on with it, on foot beside its next step. Returns true, or why not
  if (!flow.endless || flow.mode !== 'flight') return 'fly';
  if (yj.on || ride.on || funSeated()) return 'travel';
  tasksStop(); encReset(); if (crew.mode === 'player' && typeof crewSwitch === 'function') crewSwitch(g);
  if (MD.in) mandirLeave(g, run);
  if (g.state === 'vehicle') modeLeave(g);
  const ok = raazBegin(i, run); if (ok !== true) return ok;
  if (g.wt) troubleClear(g);
  if (typeof crewReset === 'function') crewReset(g);
  raazLift(g, run); game.snapCamera();
  return true;
};
game.raazLift = () => { if (yj.on || ride.on || funSeated()) return 'travel'; if (MD.in) mandirLeave(g, run); if (g.state === 'vehicle') modeLeave(g); const ok = raazLift(g, run); if (ok === true) game.snapCamera(); return ok; };
// a line on the talk strip: the story's radio first, then whoever is with you (each keeps [label, text, style])
function sayNow() {
  if (story.line && story.lineT > 0) { const W = STORY_WHO[story.line[0]]; return [W[0] + ' ' + W[1], story.line[1], story.line[0]]; }
  for (const o of [raaz, tandem, school, hike]) if (o.line && o.lineT > 0) return o.line;
  return null;
}
game.tandemBegin = pax => {   // the phone's Tandem app: off to Billing launch with a passenger, on the tandem wing. Returns true, or why not
  if (!flow.endless || flow.mode !== 'flight') return 'fly';
  if (env.night > 0.55) return 'dark';
  tasksStop(); encReset(); if (crew.mode === 'player' && typeof crewSwitch === 'function') crewSwitch(g);
  if (worldOf(g.px, g.pz) !== 0 || Math.hypot(g.px - LAUNCH.x, g.pz - LAUNCH.z) > 200) travelTo(g, run, LAUNCH.x, LAUNCH.z + 200);
  if (g.wt) troubleClear(g);
  const T = xcTask(Date.now());
  tandemBegin(g, pax, T.pts.slice(1, -1).map(p => ({ name: p.name, x: p.x, z: p.z }))); game.snapCamera();
  if (typeof crewReset === 'function') crewReset(g);
  hudToast.textContent = '👥 Tandem with ' + pax.name + ' · ' + PAX[pax.type].want; hudToast.className = 'on'; toastT = 4;
  return true;
};
game.schoolBegin = i => {   // the phone's Flight school app: a lesson with Tara on the real wing. Returns true, or why not
  if (!flow.endless || flow.mode !== 'flight') return 'fly';
  if (env.night > 0.55) return 'dark';
  if (env.rain > 0.4 || (storm.warnLevel || 0) >= 2) return 'weather';
  if (SCHOOL[i].id === 'thermal' && thermalK < 0.75) return 'weak';
  tasksStop(); encReset(); if (crew.mode === 'player' && typeof crewSwitch === 'function') crewSwitch(g);
  if (worldOf(g.px, g.pz) !== 0) travelTo(g, run, LAUNCH.x, LAUNCH.z + 200);
  const L = schoolBegin(g, i); game.snapCamera();
  setCheckpoint(run, g.px, g.py + 60, g.pz, g.heading);   // a crash before you have been on land puts you back at the lesson's start
  if (typeof crewReset === 'function') crewReset(g);
  hudToast.textContent = '🎓 Lesson ' + (i + 1) + ' · ' + L.title; hudToast.className = 'on'; toastT = 3;
  return true;
};
game.hikeBegin = route => {   // the phone's Hike & fly app: off from Billing at 10:00 for Manali (or Leh). Returns true, or why not
  if (!flow.endless || flow.mode !== 'flight') return 'fly';
  if (yj.on || ride.on || funSeated()) return 'travel';
  tasksStop(); encReset(); if (crew.mode === 'player' && typeof crewSwitch === 'function') crewSwitch(g);
  if (g.state === 'vehicle') modeLeave(g);
  if (worldOf(g.px, g.pz) !== 0) travelTo(g, run, LAUNCH.x, LAUNCH.z + 200);
  hikeBegin(g, route); game.snapCamera();
  setCheckpoint(run, g.px, g.py + 60, g.pz, g.heading);
  if (typeof crewReset === 'function') crewReset(g);
  hudToast.textContent = (hike.route === 'leh' ? '🏔 Expedition · Bir → Manali → Rohtang La → Kaza → Leh · ' : '🏕 Hike & fly · Billing → Bhubu Jot → Manali · ') + hikeHHMM(env.hour); hudToast.className = 'on'; toastT = 4;
  return true;
};
game.hikeCamp = () => hikeCamp(g, false);
game.hikeRest = () => hikeRest(g);
game.hikeQuit = () => hikeQuit(g);
game.inTrouble = () => flow.mode === 'flight' && g.state === 'flying' && wtBusy(g);
game.startEndless = startEndless; game.bannerHold = t => { bannerT = t; }; game.run = run; game.darshan = darshan;
game.snapCamera = () => { camX = g.px - Math.sin(g.heading) * 26; camZ = g.pz - Math.cos(g.heading) * 26; camY = g.py + 11; };
game.flow = flow; game.missionState = missionState;
// ---- the agent API (tools/agent): read the state, hand goals to the pilot ----
game.pilot = pilot;
game.pilotGo = (goal, a) => { if (goal === 'land' && a && a.x === undefined) a = worldOf(g.px, g.pz) === 0 && !a.here ? { x: FIELD.x, z: FIELD.z } : pilotFlatSpot(g.px + Math.sin(g.heading) * 400, g.pz + Math.cos(g.heading) * 400); pilotSet(pilot, goal, a || {}); return pilot.status || goal; };
game.agentState = () => {
  const agl = g.py - terrainHeight(g.px, g.pz), msg = document.getElementById('msg');
  return { mode: flow.mode, endless: !!flow.endless, state: g.state, world: worldOf(g.px, g.pz), x: Math.round(g.px), z: Math.round(g.pz),
    alt: Math.round(g.py), agl: Math.round(agl), heading: Math.round(((g.heading * 57.2958) % 360 + 360) % 360), airspeed: +(g.airspeed || 0).toFixed(1), vario: +(g.vy || 0).toFixed(1),
    lift: +thermalLift(g.px, g.py, g.pz).toFixed(1), toField: Math.round(Math.hypot(FIELD.x - g.px, FIELD.z - g.pz)), cam: camMode,
    pilot: pilot.on ? pilot.goal + ': ' + pilot.status : 'off', message: g.message || '', banner: msg ? msg.textContent : '', landVS: +(g.landVS || 0).toFixed(1) };
};
game.startScripted = () => { startMission(0, 0); gliderReset(g); autopilotReset(ap); scripted.on = true; scripted.done = false; scripted.recN = 0; scripted.frame = 0;
  camX = g.px - Math.sin(g.heading) * 17; camZ = g.pz - Math.cos(g.heading) * 17; camY = g.py + 4.5; };
game.scripted = scripted;
game.frameTimes = frameTimes;
game.camModeGet = () => camMode;
game.setCam = m => { camMode = m; };
game.look = (dx, dy) => { if (eye.now) eyeTurn(dx, dy); };
gliderReset(g);
camX = g.px - Math.sin(g.heading) * 17; camZ = g.pz - Math.cos(g.heading) * 17; camY = g.py + 4.5;
bootMsg('Building the mountains, roads and temples…');
initGPU().then(() => {
  bootDone();
  game.ready = true; // set inside initGPU too
  setWindsocks();
  if (game.ui) game.ui.titleScreen();
  requestAnimationFrame(frame);
  worldStart();
}).catch(err => {
  if (!game.gl && err.message !== 'no graphics' && gpuGone(false)) return;   // WebGPU said yes and then failed: try WebGL 2
  bootFail(err.message === 'no graphics' ? gpuHelp(navigator.userAgent) : 'The graphics could not start: ' + err.message);
  document.body.classList.add('nogpu');
});
