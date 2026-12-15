// ---- getting around: railway stations, airports and helipads in every world. Pick a place on a map and you get a
// route from where you are: travel yourself, or go to a hub, press E to board, and a short ride (8 s) takes you to the
// hub nearest your destination; then on to the place on foot, by glider or by any vehicle. ----
const COACH_BLUE = [0.12, 0.26, 0.55], WHITE3 = [1, 1, 1];
const HUB = { RAIL: 0, AIR: 1, HELI: 2 };
const HUB_ICON = ['🚆', '✈', '🚁'], HUB_WORD = ['train', 'flight', 'helicopter'], HUB_KIND = ['Station', 'Airport', 'Helipad'];
const RIDE_T = 8;   // seconds: every ride is short, whatever the distance
const HUBS = [];     // { kind, name, w, x, z }
const HUB_AT = { 'Dumas Beach': [null, [2900, 4100], [1600, 600]] };   // where a site's hubs start looking, if not the usual spots: Surat's real airport lies north-east of Dumas, on the same side of the creek

function hubWet(w, x, z) {
  if (w >= 3) return siteWater(x, z);
  if (w === 2) return Math.abs(x - kashiGX(z)) < KASHI.hw + 90;
  for (let i = 0; i < LAKES.length; i++) if (lakeK(x, z, i) > 0.2) return true;
  return false;
}
// a dry, fairly flat spot near (x, z), inside the world; runways need room along z
function hubSpot(w, x, z, len) {
  const T = [0, 0];
  const rMax = w >= 3 ? 9000 : 2400;   // the real coasts at the sites can leave little dry room near the spot
  // a runway where the ground is not levelled for it (demPadsInit does that at the real-terrain sites) goes on the flattest strip around
  const strip = len > 300 && !(w >= 3 && WORLDS[w].site.dem); let best = null, flat = 1e9, first = null;
  for (let r = 0; r <= rMax; r += 120) for (let a = 0; a < (r ? 12 : 1); a++) {
    const cx = x + Math.cos(a * 0.5236) * r, cz = z + Math.sin(a * 0.5236) * r;
    jClamp(w, cx, cz, T); if (Math.abs(T[0] - cx) > 1 || Math.abs(T[1] - cz) > 1 || worldOf(cx, cz) !== w) continue;
    let ok = !(w >= 3 && (stopNear(cx, cz, 40) || (len > 300 && (stopNear(cx, cz - 300, 40) || stopNear(cx, cz + 300, 40)))));   // not on one of the circuit's places
    const wl = len > 300 ? len + 20 : len;   // a runway keeps a little dry ground past each end
    for (let s = -wl; s <= wl && ok; s += 20) if (hubWet(w, cx, cz + s) || hubWet(w, cx + 40, cz + s) || hubWet(w, cx - 40, cz + s)) ok = false;
    if (!ok) continue;
    if (strip) {
      if (w < 2) { for (let s = -440; s <= 440 && ok; s += 40) if (Math.abs(cx - routeRiverX(cz + s, w)) < 90) ok = false; if (!ok) continue; }   // the flattest ground of a valley is its river
      let lo = 1e9, hi = -1e9, sl = 0, was = 0;
      for (let s = -400; s <= 400 && hi - lo < flat; s += 40) { const q = terrainHeight(cx, cz + s); lo = Math.min(lo, q); hi = Math.max(hi, q); if (s > -400) sl = Math.max(sl, Math.abs(q - was)); was = q; sl = Math.max(sl, Math.abs(terrainHeight(cx + 20, cz + s) - terrainHeight(cx - 20, cz + s))); }
      const k = hi - lo + sl * 3 + r * 0.004; if (k < flat) { flat = k; best = [cx, cz]; }
      if (flat < 6 + r * 0.004) return best;
      continue;
    }
    const h = terrainHeight(cx, cz), sl = Math.abs(terrainHeight(cx + 25, cz) - h) + Math.abs(terrainHeight(cx, cz + 25) - h);
    // an airfield's levelled pad blends into the land over 160 m (dem.js demPads): on a hillside that skirt becomes a bank a road
    // cannot climb, so a runway also wants the ground round it near its own level
    let bank = 0; if (len > 300) for (const u of [-230, 230]) for (let s = -440; s <= 440; s += 110) bank = Math.max(bank, Math.abs(terrainHeight(cx + u, cz + s) - h));
    if (sl < 9 && bank < 45) return [cx, cz];
    if ((sl < 9 || r >= 2400) && !first) first = [cx, cz];   // where it went before; kept when no level spot is near
    if (first && (!(len > 300) || r >= 2400)) return first;
  }
  return best || first || [x, z];
}
function hubAdd(kind, name, w, x, z) {
  const [hx, hz] = hubSpot(w, x, z, kind === HUB.AIR ? 380 : kind === HUB.RAIL ? 150 : 15);
  HUBS.push({ kind, name, w, x: hx, z: hz });
}
function hubsInit() {
  if (HUBS.length) return;
  railInit();
  const P = n => PLACES.find(p => p.name === n);
  let p = P('Bir'); hubAdd(HUB.RAIL, 'Kangra Valley Railway · Ahju', 0, STATION.x + 90, STATION.z - 40);
  p = P('Billing'); hubAdd(HUB.HELI, 'Billing Helipad', 0, p.x + 250, p.z + 300);
  p = P('Manali'); hubAdd(HUB.AIR, 'Kullu–Bhuntar Airport', 0, p.x, p.z - 2600); hubAdd(HUB.HELI, 'Manali Helipad', 0, p.x + 300, p.z + 600);
  p = P('Kaza'); hubAdd(HUB.HELI, 'Kaza Helipad', 0, p.x + 250, p.z - 300);
  p = P('Leh'); hubAdd(HUB.AIR, 'Leh Airport', 0, p.x + 500, p.z - 1200); hubAdd(HUB.HELI, 'Leh Helipad', 0, p.x - 400, p.z + 600);
  p = P('Rishikesh'); hubAdd(HUB.RAIL, 'Yog Nagari Rishikesh Station', 1, p.x + 250, p.z - 300); hubAdd(HUB.AIR, 'Dehradun Jolly Grant Airport', 1, p.x - 700, p.z - 1700);
  p = P('Kedarnath'); hubAdd(HUB.HELI, 'Phata Helipad', 1, p.x + 400, p.z - 2600); hubAdd(HUB.HELI, 'Kedarnath Helipad', 1, p.x + 250, p.z + 350);
  p = P('Badrinath'); hubAdd(HUB.HELI, 'Badrinath Helipad', 1, p.x + 300, p.z - 300);
  p = P('Mansarovar'); hubAdd(HUB.HELI, 'Mansarovar Helipad', 1, p.x + 300, p.z - 500);
  hubAdd(HUB.RAIL, 'Varanasi Junction', 2, kashiGX(-1500) - 1300, -1500);
  hubAdd(HUB.AIR, 'Varanasi Babatpur Airport', 2, kashiGX(-6000) - 3200, -6000);
  hubAdd(HUB.HELI, 'Ramnagar Helipad', 2, kashiGX(-3000) + 900, -3000);
  for (let i = 3; i < WORLDS.length; i++) {
    const S = WORLDS[i].site, n = WORLDS[i].home ? 'Home' : S.name, o = (!WORLDS[i].home && HUB_AT[S.name]) || [];
    hubAdd(HUB.RAIL, n + ' Station', i, S.cx + (o[0] ? o[0][0] : -1300), S.cz + (o[0] ? o[0][1] : -2000));
    hubAdd(HUB.AIR, n + ' Airport', i, S.cx + (o[1] ? o[1][0] : 1800), S.cz + (o[1] ? o[1][1] : -4200));
    hubAdd(HUB.HELI, n + ' Helipad', i, S.cx + (o[2] ? o[2][0] : 450), S.cz + (o[2] ? o[2][1] : -2300));
  }
  if (typeof demPadsInit === 'function') demPadsInit();   // level the ground under the site hubs
  valPadsInit();   // and under the hubs on the real Himalayan ground
}
function hubName(h) { const w = WORLDS[h.w]; return w.home && /^Home · /.test(w.name) ? w.name.replace('Home · ', '') + ' ' + HUB_KIND[h.kind] : h.name; }
function hubNearest(kind, w, x, z, not) {
  let bi = -1, bd = 1e12;
  for (let i = 0; i < HUBS.length; i++) { const h = HUBS[i]; if (h.kind !== kind || h.w !== w || i === not) continue; const d = Math.hypot(h.x - x, h.z - z); if (d < bd) { bd = d; bi = i; } }
  return bi;
}
function hubAt(x, z, rad) { for (let i = 0; i < HUBS.length; i++) if (Math.hypot(HUBS[i].x - x, HUBS[i].z - z) < (rad || 60)) return i; return -1; }

// ---------- the route: legs of { go: [x, z], w, name } and { ride: kind, a, b } ----------
const nav = { on: false, legs: [], i: 0, dest: '', hint: '', board: -1, t: 0, saveT: 0 };
// every way to reach dest = { x, z, w, name } from (x, z) in world w
function navOptions(x, z, w, dest) {
  const out = [];
  if (w === dest.w) out.push({ kind: -1, legs: [{ go: [dest.x, dest.z], w, name: dest.name }], own: Math.hypot(dest.x - x, dest.z - z) });
  for (let k = 0; k < 3; k++) {
    const a = hubNearest(k, w, x, z); if (a < 0) continue;
    const b = hubNearest(k, dest.w, dest.x, dest.z, a); if (b < 0) continue;
    const da = Math.hypot(HUBS[a].x - x, HUBS[a].z - z), db = Math.hypot(HUBS[b].x - dest.x, HUBS[b].z - dest.z);
    if (w === dest.w && da + db > Math.hypot(dest.x - x, dest.z - z) * 0.8) continue;   // not worth it inside one world
    const legs = [{ go: [HUBS[a].x, HUBS[a].z], w, name: hubName(HUBS[a]), hub: a }, { ride: k, a, b }];
    if (db > 60) legs.push({ go: [dest.x, dest.z], w: dest.w, name: dest.name });
    out.push({ kind: k, legs, own: da + db, a, b, km: w === dest.w ? Math.hypot(HUBS[b].x - HUBS[a].x, HUBS[b].z - HUBS[a].z) / 1000 : kmBetween(WORLDS[w], WORLDS[dest.w]) });
  }
  return out;
}
function navSet(legs, dest) { nav.on = true; nav.legs = legs; nav.i = 0; nav.dest = dest; nav.hint = ''; }
function navClear() { nav.on = false; nav.legs = []; nav.i = 0; nav.hint = ''; }
const navLeg = () => nav.on ? nav.legs[nav.i] : null;
function navTarget() { const R = typeof raazTarget === 'function' ? raazTarget() : null; if (R) return R; const L = navLeg(); return L && L.go ? L : null; }   // where to head right now
const fmtD = d => d > 999 ? (d / 1000).toFixed(1) + ' km' : Math.round(d) + ' m';

// ---------- the ride: 8 seconds in a train, plane or helicopter, arriving at the destination hub ----------
const ride = { vx: 0, vy: 0, vz: 0, on: false, kind: 0, a: 0, b: 0, t: 0, sx: 0, sz: 0, tx: 0, tz: 0, sy: 0, km: 0, strip: '' };
function rideStart(g, r, a, b) {
  const A = HUBS[a], B = HUBS[b];
  ride.on = true; ride.kind = A.kind; ride.a = a; ride.b = b; ride.t = 0; ride.w0 = Date.now();
  ride.km = A.w === B.w ? Math.hypot(B.x - A.x, B.z - A.z) / 1000 : kmBetween(WORLDS[A.w], WORLDS[B.w]);
  const L = A.kind === HUB.AIR ? 2600 : A.kind === HUB.RAIL ? 1300 : 1500;
  const T = [0, 0]; jClamp(B.w, B.x, B.z - L, T);
  ride.tx = B.x; ride.tz = A.kind === HUB.AIR ? B.z + 150 : B.z; ride.sx = A.kind === HUB.HELI ? T[0] - 300 : B.x; ride.sz = T[1];
  ride.sy = A.kind === HUB.AIR ? 420 : A.kind === HUB.HELI ? 260 : 0;
  const via = A.w === B.w ? [] : yatraCities(WORLDS[A.w], WORLDS[B.w]).map(c => c[0]);
  ride.strip = HUB_ICON[A.kind] + ' ' + hubName(A) + (via.length ? ' · ' + via.slice(0, 4).join(' · ') : '') + ' → ' + hubName(B) + ' · ' + Math.round(ride.km).toLocaleString('en-IN') + ' km';
  travelTo(g, r, ride.sx, ride.sz);
  if (A.w !== B.w && typeof envSkip === 'function') envSkip(Math.min(6, ride.km / (A.kind === HUB.AIR ? 600 : A.kind === HUB.RAIL ? 90 : 180)));
  ridePlace(g, 0);
  r.ev |= EV.LAUNCH;
}
function rideY(p) {   // height above ground through the ride
  if (ride.kind === HUB.RAIL) return 0;
  if (ride.kind === HUB.AIR) return p < 0.8 ? ride.sy * Math.pow(1 - p / 0.8, 1.6) : 0;
  return ride.sy * (1 - p * p);
}
function rideS(p) { return ride.kind === HUB.RAIL || ride.kind === HUB.AIR ? 1 - Math.pow(1 - p, 2) : p; }   // trains and planes slow down at the end
function ridePlace(g, p) {
  const s = rideS(p), x = ride.sx + (ride.tx - ride.sx) * s, z = ride.sz + (ride.tz - ride.sz) * s;
  ride.vx = x; ride.vz = z; ride.vy = drawnHeight(x, z) + rideY(p);
  const L = Math.hypot(ride.tx - ride.sx, ride.tz - ride.sz) || 1, ux = (ride.tx - ride.sx) / L, uz = (ride.tz - ride.sz) / L;
  if (ride.kind === HUB.RAIL) { g.px = x - ux * 25 + uz * 1.9; g.pz = z - uz * 25 - ux * 1.9; g.py = drawnHeight(g.px, g.pz) + 1.8; }   // in the open door of the second coach
  else { g.px = x; g.pz = z; g.py = ride.vy + 1.3; }   // seated inside the cabin
  g.heading = Math.atan2(ride.tx - ride.sx, ride.tz - ride.sz); g.state = 'walking'; g.veh = 0; g.walkV = 0; g.vx = g.vy = g.vz = 0;
}
// returns true while riding (the run skips everything else)
function rideStep(g, r, dt) {
  if (!ride.on) return false;
  ride.t = Math.max(ride.t + dt, (Date.now() - ride.w0) / 1000); r.interact = false;   // real seconds: never longer than RIDE_T, even at a low frame rate
  const p = Math.min(1, ride.t / RIDE_T);
  ridePlace(g, p);
  nav.hint = ride.strip + '\n' + HUB_ICON[ride.kind] + ' ' + Math.ceil(RIDE_T - ride.t) + ' s to ' + hubName(HUBS[ride.b]);
  if (p >= 1) {
    const B = HUBS[ride.b], A = HUBS[ride.a];
    ride.on = false;
    g.px = B.x + 14; g.pz = B.z; g.py = drawnHeight(g.px, g.pz) + 1.2; g.state = 'walking';
    setCheckpoint(r, g.px, g.py, g.pz, g.heading);
    award(r, Math.round(300 + Math.min(1500, ride.km * 0.5)), 'Arrived at ' + hubName(B) + ' by ' + HUB_WORD[ride.kind]); r.coins += Math.min(30, 3 + (ride.km / 80 | 0)); r.ev |= EV.PLACE;
    flashFx(r, 0.35, 1, 0.9, 0.6);
    bh.out.push('arrive:' + B.w + ',' + Math.round(A.w === B.w ? 0 : ride.km));
    if (nav.on && nav.legs[nav.i] && nav.legs[nav.i].ride !== undefined) nav.i++;
    if (nav.on && nav.i >= nav.legs.length) { navClear(); }
  }
  return true;
}

// ---------- every frame: guide to the next leg, board at hubs with E ----------
function navStep(g, r, dt) {
  nav.hint = ''; nav.board = -1;
  if (ride.on) return;
  const here = worldOf(g.px, g.pz), onGround = g.state !== 'flying';
  const hi = hubAt(g.px, g.pz, 55);
  const L = navLeg();
  if (L && L.go) {
    if (L.w !== here) { nav.hint = '🧭 Your route starts in ' + WORLDS[L.w].name + ' · open the India map (Y) to change it'; }
    else {
      const d = Math.hypot(L.go[0] - g.px, L.go[1] - g.pz), next = nav.legs[nav.i + 1];
      if (next && next.ride !== undefined) {
        if (hi === next.a && onGround) {
          nav.hint = HUB_ICON[next.ride] + ' ' + hubName(HUBS[next.a]) + ' · E to board the ' + HUB_WORD[next.ride] + ' to ' + hubName(HUBS[next.b]);
          if (r.interact) { r.interact = false; nav.i++; rideStart(g, r, next.a, next.b); return; }
        } else nav.hint = '🧭 ' + L.name + ' · ' + fmtD(d) + (d < 200 && !onGround ? ' · land here' : '') + ' · then ' + HUB_ICON[next.ride] + ' to ' + hubName(HUBS[next.b]);
      } else {
        nav.hint = '🧭 ' + L.name + ' · ' + fmtD(d) + (d < 250 && !onGround ? ' · land here' : '');
        if (d < (onGround ? 120 : 60)) { award(r, 400, 'You made it to ' + L.name); r.coins += 5; r.ev |= EV.PLACE; flashFx(r, 0.3, 1, 0.85, 0.4); navClear(); }
      }
    }
  } else if (hi >= 0 && onGround) {   // at a hub with no route: E opens the departures board
    nav.hint = HUB_ICON[HUBS[hi].kind] + ' ' + hubName(HUBS[hi]) + ' · E for departures';
    if (r.interact) { r.interact = false; nav.board = hi; r.hubBoard = hi + 1; }
  }
  nav.saveT += dt;
  if (nav.saveT > 5) {
    nav.saveT = 0;
    if (typeof logbook !== 'undefined') { posKeep(logbook, g, r); if (typeof saveLog === 'function') saveLog(logbook); }
    // the crash checkpoint follows you: on safe dry ground, or flying well clear of the terrain
    const gy = terrainHeight(g.px, g.pz), wet = here >= 3 ? siteWater(g.px, g.pz) : here === 2 && Math.abs(g.px - kashiGX(g.pz)) < KASHI.hw;
    if (!wet && !ride.on && ((g.state !== 'flying' && g.state !== 'wreck') || g.py - gy > 100)) setCheckpoint(r, g.px, Math.max(g.py, gy + 60), g.pz, g.heading);
  }
}

// ---------- drawing: hub buildings (static), the route markers and the ride vehicle ----------
function hubLandmarks(put) {
  hubsInit();
  for (const h of HUBS) {
    const x = h.x, z = h.z, y = terrainHeight(x, z);
    if (h.kind === HUB.HELI) {
      put(x, y - 1.2, z, 20, 1.5, 20, 0, 0.42, 0.42, 0.44, 0);
      put(x - 3, y + 0.25, z, 1.1, 0.12, 8, 0, 0.96, 0.96, 0.96, 0); put(x + 3, y + 0.25, z, 1.1, 0.12, 8, 0, 0.96, 0.96, 0.96, 0); put(x, y + 0.25, z, 6, 0.12, 1.1, 0, 0.96, 0.96, 0.96, 0);
      for (let a = 0; a < 12; a++) put(x + Math.cos(a * 0.5236) * 8.6, y + 0.25, z + Math.sin(a * 0.5236) * 8.6, 1.4, 0.12, 1.4, a * 0.5236, 1, 0.8, 0.1, 0);
      put(x + 13, y, z + 8, 0.2, 6, 0.2, 0, 0.8, 0.8, 0.8, 0); put(x + 13, y + 5.6, z + 9, 0.45, 0.45, 2, 0, 1, 0.45, 0.1, 0);   // windsock
      put(x + 16, y - 0.5, z - 6, 6, 3.5, 4, 0, 0.9, 0.88, 0.82, 0);   // hut
    } else if (h.kind === HUB.RAIL) {
      for (let s = -150; s < 150; s += 30) { const ty = terrainHeight(x, z + s + 15); put(x, ty - 0.8, z + s + 15, 3.2, 0.9, 30, 0, 0.42, 0.36, 0.3, 0); for (const sd of [-0.75, 0.75]) put(x + sd, ty + 0.05, z + s + 15, 0.15, 0.25, 30, 0, 0.55, 0.55, 0.58, 0); }
      put(x + 5.5, y - 1, z, 5, 2, 90, 0, 0.7, 0.66, 0.6, 0);                                           // platform
      put(x + 14, y - 1, z, 9, 6, 26, 0, 0.92, 0.86, 0.72, 0); put(x + 14, y + 5, z, 10, 3, 27, 0, 0.72, 0.22, 0.15, 1);   // station building
      put(x + 9.2, y + 2.5, z - 20, 0.2, 1.4, 6, 0, 1, 0.85, 0.1, 0);                                    // yellow name board
      for (let c = 0; c < 4; c++) {   // a waiting train, its engine toward -z
        const cz = z - 40 + c * 23, ry = s => terrainHeight(x, z + Math.floor((s - z) / 30) * 30 + 15) + 0.3, a = ry(cz - 8), b = ry(cz + 8);   // the rails lie in 30 m lengths
        mdlFor(c ? 'ecoach' : 'eloco', x, (a + b) / 2, cz, 1, 1, 1, Math.PI, COACH_BLUE, () => put(x, (a + b) / 2 - 0.5, cz, 3, 4.3, 21.5, 0, 0.12, 0.26, 0.55, 0));
        MDL.list[MDL.list.length - 1][13] = Math.atan((a - b) / 16);
      }
    } else {
      // the runway lies on the ground: 10 m plates, each tilted with it, then the paint
      const lay = (dx, dz, w, l, up, c) => { const X = x + dx, Z = z + dz, e = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => drawnHeight(X + a * w / 2, Z + b * l / 2)), rx = (e[1] + e[3] - e[0] - e[2]) / 2 / w, rz = (e[2] + e[3] - e[0] - e[1]) / 2 / l, m = (e[0] + e[1] + e[2] + e[3]) / 4;
        mdlAdd('plate', X, Math.max(m, drawnHeight(X, Z)) + up, Z, w + 0.5, 1, l + 0.5, 0, c); const q = MDL.list[MDL.list.length - 1]; q[13] = Math.atan(rz); q[14] = Math.atan(rx); };
      let dip = 0; for (let s = -400; s <= 400; s += 20) for (const d of [-20, 0, 20]) dip = Math.max(dip, Math.abs(drawnHeight(x + d, z + s) - drawnHeight(x, z)));
      if (dip < 0.08) for (let s = -375; s < 400; s += 50) lay(0, s, 40, 50, 0.1, [0.25, 0.25, 0.27]);   // levelled ground: a few big ones do
      else for (let s = -395; s < 400; s += 10) for (const d of [-15, -5, 5, 15]) lay(d, s, 10, 10, 0.1, [0.25, 0.25, 0.27]);
      for (let s = -340; s <= 340; s += 40) for (const t of [-5, 5]) lay(0, s + t, 0.9, 10, 0.24, [0.92, 0.92, 0.92]);   // centre line
      for (const e of [-1, 1]) for (const d of [-15, -12, -9, -6, 6, 9, 12, 15]) for (const t of [0, 10]) lay(d, e * (388 - t), 1.6, 10, 0.24, [0.92, 0.92, 0.92]);   // the threshold's piano keys
      put(x + 60, y - 1, z, 22, 11, 90, 0, 0.55, 0.68, 0.78, 0); put(x + 60, y + 10, z, 24, 1.5, 92, 0, 0.85, 0.85, 0.88, 0);   // terminal
      put(x + 60, y - 1, z + 60, 5, 24, 5, 0, 0.88, 0.88, 0.86, 0); put(x + 60, y + 23, z + 60, 9, 4, 9, 0, 0.35, 0.55, 0.65, 0);   // tower
      const px = x + 35, py = terrainHeight(px, z) + 1.9;   // a parked plane
      mdlFor('airliner', px, py, z, 1, 1, 1, 0, WHITE3, () => { put(px, py - 0.75, z, 2.7, 2.7, 24, 0, 0.95, 0.95, 0.96, 0); put(px, py, z, 25, 0.5, 3.4, 0, 0.88, 0.88, 0.9, 0); });
      mdlAdd('airgear', px, py, z, 1, 1, 1, 0, WHITE3);
    }
  }
}
function writeNav(g, k, time) {
  if (shuttleStep(g, time, !ride.on && !yj.on && env.night < 0.35 && env.rain < 0.3 && env.fog < 0.5 && !(storm.warnLevel > 1) && !(g.state === 'vehicle' && g.veh === VEH.ROCKET))) heliModel(shuttle, time * 25);   // space.js
  if (ride.on) return writeRide(g, k, time);
  const T = navTarget(); if (!T || worldOf(g.px, g.pz) !== T.w) return k;
  const tx = T.go[0], tz = T.go[1], ty = terrainHeight(tx, tz);
  if (T.raaz && Math.hypot(tx - g.px, tz - g.pz) < 70) return k;   // a mission's person or car (raaz.js): close by, look at them, not at a beam
  putActor(k++, tx, ty, tz, 4, tx, ty + 300, tz, 1.4, 0.35, 0.85, 1, 1.6, 1.4, 0);   // a blue beam over the target
  const dx = tx - g.px, dz = tz - g.pz, d = Math.hypot(dx, dz); if (d < 40) return k;
  const ux = dx / d, uz = dz / d, air = g.state === 'flying';
  for (let i = 1; i <= 14; i++) {   // marigold markers leading the way
    const s = i * (air ? 90 : 35); if (s > d - 10) break;
    const x = g.px + ux * s, z = g.pz + uz * s, y = air ? Math.max(drawnHeight(x, z) + 25, g.py - 8) : drawnHeight(x, z) + 1.6;
    orbAt(k++, x, y + Math.sin(time * 3 + i) * 0.3, z, air ? 1.2 : 0.4, 4, [1, 0.52, 0.05], 1);
  }
  return k;
}
function writeRide(g, k, time) {
  const p = Math.min(1, ride.t / RIDE_T), s = rideS(p), dx = ride.tx - ride.sx, dz = ride.tz - ride.sz, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L, nx = uz, nz = -ux;
  const x = ride.vx, z = ride.vz, y = ride.vy;
  if (ride.kind === HUB.RAIL) {
    const S = s * L;
    for (let i = -12; i <= 30; i++) { const a = S + i * 30, b = a + 30; if (a < 0 || a > L) continue;   // track ahead and behind
      const ax = ride.sx + ux * a, az = ride.sz + uz * a, bx = ride.sx + ux * b, bz = ride.sz + uz * b;
      for (const sd of [-0.75, 0.75]) beam(k++, ax + nx * sd, drawnHeight(ax, az) + 0.2, az + nz * sd, bx + nx * sd, drawnHeight(bx, bz) + 0.2, bz + nz * sd, 0.1, 0.12, 0.55, 0.55, 0.58); }
    for (let c = 0; c < 6; c++) {
      const a = S + 6 - c * 23, b = a - 21.5, ax = ride.sx + ux * a, az = ride.sz + uz * a, bx = ride.sx + ux * b, bz = ride.sz + uz * b, ya = drawnHeight(ax, az) + 0.26, yb = drawnHeight(bx, bz) + 0.26;
      carModel(c ? 'ecoach' : 'eloco', ax, ya, az, bx, yb, bz, COACH_BLUE);
      if (!c) sprite(k++, ax - ux * 1.1, ya + 3.62, az - uz * 1.1, 0.3, 1, 0.95, 0.8, 2 + env.night * 4);
    }
  } else if (ride.kind === HUB.AIR) {
    const s1 = 1.25; mdlDyn('airliner', x, y + 1, z, Math.atan2(ux, uz), p < 0.8 ? 0.08 : 0, 0, null, s1);
    sprite(k++, x + nx * 12.7 * s1 - ux * 3, y + 1.9, z + nz * 12.7 * s1 - uz * 3, 0.2, 0.2, 1, 0.3, 3); sprite(k++, x - nx * 12.7 * s1 - ux * 3, y + 1.9, z - nz * 12.7 * s1 - uz * 3, 0.2, 1, 0.2, 0.2, 3);
  } else {
    heliModel({ px: x, py: y + 1.04, pz: z, heading: Math.atan2(ux, uz), pitch: -0.08 * Math.sin(Math.PI * p), roll: 0 }, time * 25);
  }
  return k;
}
