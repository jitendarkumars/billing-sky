// ---- world props: static local meshes + instance lists (all preallocated) ----

function makeCone(rad, hgt, seg) {
  const pos = [], idx = [];
  pos.push(0, hgt, 0); pos.push(0, 0, 0);
  for (let i = 0; i < seg; i++) {
    const a = i / seg * Math.PI * 2;
    pos.push(Math.cos(a) * rad, 0, Math.sin(a) * rad);
  }
  for (let i = 0; i < seg; i++) {
    const c = 2 + i, d = 2 + (i + 1) % seg;
    idx.push(0, d, c);      // side
    idx.push(1, c, d);      // bottom
  }
  return { pos: new Float32Array(pos), idx: new Uint32Array(idx) };
}

function makeBox(w, h, d) {
  const x = w / 2, y = h / 2, z = d / 2;
  const pos = new Float32Array([
    -x,-y,-z,  x,-y,-z,  x, y,-z, -x, y,-z,
    -x,-y, z,  x,-y, z,  x, y, z, -x, y, z,
  ]);
  const idx = new Uint32Array([
    0,2,1, 0,3,2,  4,5,6, 4,6,7,  0,1,5, 0,5,4,
    3,7,6, 3,6,2,  1,2,6, 1,6,5,  0,4,7, 0,7,3,
  ]);
  return { pos, idx };
}

function makeCyl(rad, hgt, seg) {
  const pos = [], idx = [];
  for (let r = 0; r < 2; r++) for (let i = 0; i < seg; i++) {
    const a = i / seg * Math.PI * 2;
    pos.push(Math.cos(a) * rad, r * hgt, Math.sin(a) * rad);
  }
  for (let i = 0; i < seg; i++) {
    const a = i, b = (i + 1) % seg;
    idx.push(a, b + seg, a + seg);
    idx.push(a, b, b + seg);
  }
  return { pos: new Float32Array(pos), idx: new Uint32Array(idx) };
}

// instance record: 12 floats = pos(3) + scale(3) + rotY(1) + color(3) + seed(1) + phase(1)
function makeInstances(n) { return new Float32Array(n * 12); }

// instance layout (PROP_SHADER): x,y,z, sx,sy,sz, rotY, r,g,b, seed, kind (0 box, 1 gable roof, 2 pine)

// chir pine and deodar: tall narrow cones, densest along the flight corridor
// keep the toy-train line clear: nothing planted or built within d metres of the rails
function nearRail(x, z, d) { return x > RAIL_X0 - 30 && x < RAIL_X1 + 30 && Math.abs(z - railZ(x)) < d; }
function placeTrees(target) {
  const inst = makeInstances(target);
  let n = 0, s = 77.77;
  const rnd = makeRng(s);
  let guard = 0;
  while (n < target && guard++ < target * 40) {
    const corridor = rnd() < 0.7;
    const x = corridor ? (rnd() - 0.5) * 5000 : (rnd() - 0.5) * 10000;
    const z = corridor ? -300 + rnd() * 6500 : -800 + rnd() * 10000;
    if (forestMask(x, z) < 0.5 || nearRail(x, z, 14)) continue;
    const y = terrainHeight(x, z);
    const ht = 14 + rnd() * 14;
    const o = n * 12;
    inst[o] = x; inst[o + 1] = y - 0.5; inst[o + 2] = z;
    inst[o + 3] = ht * (0.26 + rnd() * 0.08); inst[o + 4] = ht; inst[o + 5] = inst[o + 3];
    inst[o + 6] = rnd() * Math.PI * 2;
    const g = 0.10 + rnd() * 0.06;
    inst[o + 7] = 0.04 + rnd() * 0.04; inst[o + 8] = g; inst[o + 9] = 0.05 + rnd() * 0.04;
    inst[o + 10] = rnd(); inst[o + 11] = 2;
    n++;
  }
  return { data: inst, count: n };
}

// tea bushes: clipped hedges in contour rows inside the tea gardens (seen when flying low)
function placeTea() {
  const target = 2400;
  const inst = makeInstances(target);
  let n = 0, s = 31.41;
  const rnd = makeRng(s);
  let guard = 0;
  while (n < target && guard++ < target * 60) {
    const x = (rnd() - 0.5) * 5000, z = 1200 + rnd() * 5000;
    const h = terrainHeight(x, z);
    if (teaMask(x, z, h, slopeAt(x, z)) < 0.7 || nearRail(x, z, 8)) continue;
    const zr = Math.round(z / 2.4) * 2.4;            // snap to the shader's row spacing
    const o = n * 12;
    inst[o] = x; inst[o + 1] = terrainHeight(x, zr) - 0.1; inst[o + 2] = zr;
    inst[o + 3] = 6 + rnd() * 6; inst[o + 4] = 1.1; inst[o + 5] = 1.3;
    inst[o + 6] = 0;
    inst[o + 7] = 0.06; inst[o + 8] = 0.26 + rnd() * 0.05; inst[o + 9] = 0.06;
    inst[o + 10] = rnd(); inst[o + 11] = 0;
    n++;
  }
  return { data: inst, count: n };
}

// village houses: lime-washed or ochre walls, slate or painted tin gable roofs (two instances each)
const WALLS = [[0.86, 0.84, 0.78], [0.80, 0.66, 0.46], [0.74, 0.80, 0.84], [0.86, 0.74, 0.70], [0.62, 0.52, 0.42]];
const ROOFS = [[0.30, 0.31, 0.33], [0.36, 0.36, 0.38], [0.62, 0.16, 0.12], [0.18, 0.40, 0.30], [0.20, 0.32, 0.55]];
function placeHouses() {
  const total = VILLAGES.reduce((a, v) => a + v.n, 0);
  const inst = makeInstances(total * 2);
  let n = 0, s = 55.01;
  const rnd = makeRng(s);
  for (const v of VILLAGES) {
    let placed = 0, guard = 0;
    while (placed < v.n && guard++ < v.n * 40) {
      const a = rnd() * Math.PI * 2, r = Math.pow(rnd(), 0.7) * v.r * 0.85;
      const x = v.x + Math.cos(a) * r, z = v.z + Math.sin(a) * r;
      if (Math.hypot(x - FIELD.x, z - FIELD.z) < FIELD_R + 30 || Math.abs(x - riverX(z)) < 45) continue;
      if (slopeAt(x, z) > 0.3 || nearRail(x, z, 16)) continue;
      const y = terrainHeight(x, z);
      const w = 6 + rnd() * 6, d = 5 + rnd() * 4, wh = 3 + (rnd() < 0.35 ? 3 : 0) + rnd();
      const rot = Math.round(rnd() * 4) * Math.PI / 2 + (rnd() - 0.5) * 0.4;
      const wc = WALLS[Math.floor(rnd() * WALLS.length)], rc = ROOFS[Math.floor(rnd() * ROOFS.length)];
      let o = n * 12;
      inst[o] = x; inst[o + 1] = y - 0.5; inst[o + 2] = z;
      inst[o + 3] = w; inst[o + 4] = wh + 0.5; inst[o + 5] = d; inst[o + 6] = rot;
      inst[o + 7] = wc[0]; inst[o + 8] = wc[1]; inst[o + 9] = wc[2]; inst[o + 10] = rnd(); inst[o + 11] = 0;
      n++; o = n * 12;
      inst[o] = x; inst[o + 1] = y + wh; inst[o + 2] = z;
      inst[o + 3] = w * 1.15; inst[o + 4] = 1.4 + rnd() * 0.8; inst[o + 5] = d * 1.12; inst[o + 6] = rot;
      inst[o + 7] = rc[0]; inst[o + 8] = rc[1]; inst[o + 9] = rc[2]; inst[o + 10] = rnd(); inst[o + 11] = 1;
      n++; placed++;
      if (Math.abs(x + 430) < 36 && Math.abs(z - 2900) < 48) n -= 2;   // not in the monastery's grounds (dropped here, so every other house stays put)
    }
  }
  return { data: inst, count: n };
}

// near the camera the pines and village houses are models (models.js): these add them and return the box instances
// marked to disappear there (kind + 10). The placed lists themselves stay as they are (collision, the scan lens)
function mdlTrees(T) {
  const o = T.data.slice();
  for (let i = 0; i < T.count; i++) { const k = i * 12; mdlAdd('pine', o[k], o[k + 1], o[k + 2], o[k + 3] * 1.3, o[k + 4], o[k + 5] * 1.3, o[k + 6], [o[k + 7] * 1.25, o[k + 8] * 1.25, o[k + 9] * 1.25], true); o[k + 11] += 10; }
  return o;
}
function mdlHouses(H) {
  const o = H.data.slice();
  for (let i = 0; i < H.count; i++) {
    const k = i * 12, roof = o[k + 11] === 1;
    mdlAdd(roof ? 'roof' : houseKind(o[k + 4] > 5.4, o[k], o[k + 2]), o[k], o[k + 1], o[k + 2], o[k + 3], o[k + 4], o[k + 5], o[k + 6], [o[k + 7], o[k + 8], o[k + 9]], true); o[k + 11] += 10;
  }
  return o;
}

// prayer flags: strings of small cloth squares (blue, white, red, green, yellow) on the launch and by the monastery
function placeFlags() {
  const COLS = [[0.10, 0.28, 0.80], [0.92, 0.92, 0.90], [0.85, 0.12, 0.10], [0.10, 0.55, 0.25], [0.95, 0.78, 0.10]];
  const strings = [
    [LAUNCH.x - 70, LAUNCH.z - 30, LAUNCH.x - 20, LAUNCH.z - 55], [LAUNCH.x + 30, LAUNCH.z - 50, LAUNCH.x + 80, LAUNCH.z - 25],
    [LAUNCH.x - 95, LAUNCH.z + 5, LAUNCH.x - 75, LAUNCH.z - 40], [LAUNCH.x + 90, LAUNCH.z - 5, LAUNCH.x + 95, LAUNCH.z - 45],
    [-460, 2860, -400, 2940], [-470, 2940, -390, 2870],
  ];
  const per = 28;
  const inst = makeInstances(strings.length * per);
  let n = 0;
  for (const [x0, z0, x1, z1] of strings) {
    const y0 = terrainHeight(x0, z0) + 6, y1 = terrainHeight(x1, z1) + 6;
    const rot = Math.atan2(-(z1 - z0), x1 - x0);
    for (let i = 0; i < per; i++) {
      const t = (i + 0.5) / per;
      const o = n * 12;
      inst[o] = x0 + (x1 - x0) * t; inst[o + 2] = z0 + (z1 - z0) * t;
      inst[o + 1] = y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * 2.2 - 0.6;
      inst[o + 3] = 0.9; inst[o + 4] = 0.7; inst[o + 5] = 0.04; inst[o + 6] = rot;
      const c = COLS[i % 5];
      inst[o + 7] = c[0]; inst[o + 8] = c[1]; inst[o + 9] = c[2]; inst[o + 10] = i * 0.37; inst[o + 11] = 3;
      n++;
    }
  }
  return { data: inst, count: n };
}

// the monastery: hand-placed, golden roof
function monasteryPlacement() {
  const x = -430, z = 2900;
  return { x, y: terrainHeight(x, z), z };
}

// windsocks: launch + landing field
const SOCKS = [
  { x: LAUNCH.x + 25, z: LAUNCH.z - 18 },
  { x: FIELD.x - 60, z: FIELD.z - 90 },
];
SOCKS.forEach(s => { s.y = terrainHeight(s.x, s.z); });

// jeeps at launch
function placeJeeps() {
  const inst = makeInstances(4);
  const spots = [[-30, 22], [-42, 30], [38, 12], [52, 26]];
  let s = 9.1;
  const rnd = makeRng(s);
  for (let i = 0; i < 4; i++) {
    const x = LAUNCH.x + spots[i][0], z = LAUNCH.z + spots[i][1];
    const o = i * 12;
    inst[o] = x; inst[o + 1] = terrainHeight(x, z); inst[o + 2] = z;
    inst[o + 3] = 3.6; inst[o + 4] = 1.7; inst[o + 5] = 1.8;
    inst[o + 6] = rnd() * Math.PI;
    inst[o + 7] = 0.18 + rnd() * 0.3; inst[o + 8] = 0.35 + rnd() * 0.3; inst[o + 9] = 0.15;
    inst[o + 10] = rnd(); inst[o + 11] = 0;
  }
  return inst;
}

// spectators near launch (simple dark blobs with skin heads)
function placePeople() {
  const target = 14;
  const inst = makeInstances(target);
  let s = 4.44;
  const rnd = makeRng(s);
  for (let i = 0; i < target; i++) {
    const x = LAUNCH.x + (rnd() - 0.5) * 130;
    const z = LAUNCH.z - 25 - rnd() * 50;
    const o = i * 12;
    inst[o] = x; inst[o + 1] = terrainHeight(x, z); inst[o + 2] = z;
    inst[o + 3] = 0.5; inst[o + 4] = 1.7; inst[o + 5] = 0.35;
    inst[o + 6] = rnd() * Math.PI * 2;
    const c = 0.15 + rnd() * 0.35;
    inst[o + 7] = c; inst[o + 8] = c * 0.9; inst[o + 9] = c * 0.85;
    inst[o + 10] = rnd(); inst[o + 11] = 0;
  }
  return inst;
}

// vultures circling thermals: animated in the vertex shader
function placeBirds() {
  // vultures and black kites circling in every thermal: the readable sign of lift.
  // Layout matches BIRD_SHADER: p0 = centre xyz + phase, p1 = radius, climb, period, -, p2 = seed, half-span, dir, -
  const target = 27;
  const inst = makeInstances(target);
  let s = 6.28;
  const rnd = makeRng(s);
  for (let i = 0; i < target; i++) {
    const t = THERMALS[i % THERMALS.length];
    const ground = terrainHeight(t.x, t.z);
    const o = i * 12;
    inst[o] = t.x; inst[o + 1] = Math.min(t.top - 150, ground + 250 + rnd() * 500); inst[o + 2] = t.z;
    inst[o + 3] = rnd() * Math.PI * 2;                       // orbit phase
    inst[o + 4] = t.r * (0.25 + rnd() * 0.3);                // orbit radius (inside the core)
    inst[o + 5] = 0;
    inst[o + 6] = 22 + rnd() * 16;                           // orbit period (s)
    inst[o + 8] = rnd();                                     // seed (flap phase)
    inst[o + 9] = 1.3 + rnd() * 0.5;                         // half-span (m)
    inst[o + 10] = rnd() > 0.5 ? 1 : -1;                     // orbit direction
  }
  return inst;
}

// dust devils and smoke columns rising inside thermals (THERMALS[i].marked: 0 dust, 1 smoke, 2 birds only)
const MARKER_PUFFS = 40;
function placeThermalMarkers() {
  const list = THERMALS.filter(t => t.marked !== 2);
  const n = list.length * MARKER_PUFFS;
  const inst = makeInstances(n);
  let s = 3.21;
  const rnd = makeRng(s);
  let o = 0;
  for (const t of list) {
    const smoke = t.marked === 1;
    const ground = terrainHeight(t.x, t.z);
    for (let i = 0; i < MARKER_PUFFS; i++) {
      inst[o] = t.x + (rnd() - 0.5) * 20; inst[o + 1] = ground + 2; inst[o + 2] = t.z + (rnd() - 0.5) * 20;
      inst[o + 3] = i / MARKER_PUFFS + rnd() * 0.04;           // phase along the column
      inst[o + 4] = smoke ? 520 : 260;                         // column height
      inst[o + 5] = smoke ? 18 : 30;                           // swirl radius
      inst[o + 6] = smoke ? 26 : 14;                           // rise period (s)
      inst[o + 7] = smoke ? 34 : 40;                           // puff size
      if (smoke) { inst[o + 8] = 0.78; inst[o + 9] = 0.76; inst[o + 10] = 0.74; inst[o + 11] = 0.32; }
      else { inst[o + 8] = 0.62; inst[o + 9] = 0.50; inst[o + 10] = 0.36; inst[o + 11] = 0.24; }
      o += 12;
    }
  }
  return { data: inst, count: n };
}

// smoke flares (2) + drifting dust puffs: particle instances animated in shader
const FLARES = [
  { x: 600, z: 2600 }, { x: -500, z: 3600 },
];
FLARES.forEach(f => { f.y = terrainHeight(f.x, f.z); });

// cloud billboards: puffs at cloudbase, cloud streets along lift lines
function placeClouds() {
  const target = 120;
  const inst = makeInstances(target);
  let s = 8.88;
  const rnd = makeRng(s);
  for (let i = 0; i < target; i++) {
    const street = i % 3;
    const cx = (street - 1) * 1900;
    const x = cx + (rnd() - 0.5) * 700;
    const z = 200 + rnd() * 8600;
    const o = i * 12;
    inst[o] = x; inst[o + 1] = 3050 + rnd() * 500; inst[o + 2] = z;
    inst[o + 3] = 260 + rnd() * 340; inst[o + 4] = 70 + rnd() * 80; inst[o + 5] = 260 + rnd() * 300;
    inst[o + 6] = rnd() * Math.PI * 2;
    inst[o + 7] = 1; inst[o + 8] = 1; inst[o + 9] = 1;
    inst[o + 10] = rnd(); inst[o + 11] = 0;
  }
  return inst;
}

// ---- landmarks on the eastern route: temples, a bridge, base camp. Same PROP instance layout. ----
const boxList = R => (x, y, z, sx, sy, sz, rot, r, gg, b, kind) => R.push([x, y, z, sx, sy, sz, rot, r, gg, b, kind, MDL.tag]);   // MDL.tag: drawn as that model instead (models.js)
// every landmark in the game; with near, only the pilgrim towns and Kashi, quickly, for the view behind the menu while the rest is built
function placeLandmarks(near) { return runAll(landmarksJob(near)); }
function* landmarksJob(near) {
  if (!near) yield* circuitRoadsJob();   // first: it grades the land under the roads
  const R = [], put = boxList(R);
  routeLandmarks(put);
  kashiLandmarks(put);
  if (!near) {
    siteLandmarks(put); yield;
    hubLandmarks(put); yield;
    yield* stopLandmarksJob(put, R);
    yield* scatterJob(put);
    yield* roadWorksJob(put, R);
  }
  // make them solid: stairs onto plinths, gates in long walls, then the collision grid
  const P = yield* solidProcessJob(R);
  let n = 0; for (const b of P) if (!(b[11] > 0)) n++;
  const L = new Float32Array(n * 12); let o = 0; yield;
  yield* slices(P.length, 60000, (i, end) => { for (; i < end; i++) { const b = P[i]; if (b[11] > 0) continue; for (let k = 0; k < 10; k++) L[o + k] = b[k]; L[o + 10] = i * 0.12; L[o + 11] = b[10] + (b[11] < 0 ? 10 : 0); o += 12; } });
  return L;
}
function routeLandmarks(put) {   // the temples and camps of the Himalayan routes
  const at = name => PLACES.find(p => p.name === name);
  // a stone Himalayan temple: plinth, sanctum, curved-spire shikhara, front hall, gold finial
  function temple(px, pz, s, stone, roof, gold, face) {
    const y = terrainHeight(px, pz);
    const c = Math.cos(face), sn = Math.sin(face);
    const P = (dx, dz) => [px + dx * c + dz * sn, pz - dx * sn + dz * c];
    let q = P(0, 0);
    put(q[0], y - 6, q[1], 26 * s, 7.5, 34 * s, face, stone[0] * 0.85, stone[1] * 0.85, stone[2] * 0.85, 0);
    q = P(0, -6 * s); put(q[0], y + 1.5, q[1], 14 * s, 12 * s, 16 * s, face, stone[0], stone[1], stone[2], 0);
    mdlFor('shikhara', q[0], y + 1.5 + 12 * s, q[1], 14 * s, 19 * s, 14 * s, face, roof, () => {
      put(q[0], y + 1.5 + 12 * s, q[1], 13 * s, 17 * s, 13 * s, face, roof[0], roof[1], roof[2], 2);
      put(q[0], y + 1.5 + 27 * s, q[1], 2.2 * s, 4 * s, 2.2 * s, face, gold[0], gold[1], gold[2], 2);
    });
    q = P(0, 8 * s); put(q[0], y + 1.5, q[1], 12 * s, 7 * s, 12 * s, face, stone[0], stone[1], stone[2], 0);
    put(q[0], y + 1.5 + 7 * s, q[1], 13 * s, 4 * s, 13 * s, face, roof[0], roof[1], roof[2], 1);
    q = P(0, 22 * s); put(q[0], y + 1.5, q[1], 2.2, 2.4, 3.4, face, 0.18, 0.17, 0.16, 0);   // Nandi facing the shrine
    q = P(6 * s, 14 * s); put(q[0], y + 1.5, q[1], 0.3, 14, 0.3, 0, 0.5, 0.4, 0.3, 0);         // flag pole
    put(q[0] + 1.6, y + 12.5, q[1], 3, 1.8, 0.1, 0, 1.0, 0.45, 0.05, 3);                         // saffron flag
  }
  let p = at('Kedarnath');
  temple(p.x, p.z, 1, [0.55, 0.54, 0.52], [0.46, 0.45, 0.43], [0.95, 0.75, 0.2], Math.PI);
  for (let i = 0; i < 18; i++) {                                         // the stone town around it
    const a = i * 2.4, d = 60 + (i % 5) * 18, x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d + 30, y = terrainHeight(x, z);
    put(x, y - 3, z, 10, 8, 8, a, 0.6, 0.58, 0.55, 0); put(x, y + 5, z, 11, 3, 9, a, 0.3, 0.32, 0.36, 1);
  }
  p = at('Badrinath');                                                    // the painted gateway temple
  temple(p.x, p.z, 0.9, [0.85, 0.80, 0.70], [0.92, 0.70, 0.18], [1.0, 0.8, 0.25], Math.PI);
  { const y = terrainHeight(p.x, p.z), cols = [[0.85, 0.15, 0.12], [0.15, 0.35, 0.75], [0.95, 0.75, 0.15], [0.15, 0.55, 0.3]];
    for (let i = 0; i < 4; i++) put(p.x - 9 + i * 6, y + 1, p.z - 26, 5.5, 14 - Math.abs(i - 1.5) * 2, 3, 0, cols[i][0], cols[i][1], cols[i][2], 0);
    put(p.x, y + 14, p.z - 26, 26, 3, 4, 0, 0.95, 0.75, 0.2, 1); }
  p = at('Devprayag');
  temple(p.x, p.z, 0.6, [0.75, 0.70, 0.62], [0.80, 0.55, 0.30], [1.0, 0.8, 0.25], Math.PI);
  p = at('Rishikesh');                                                    // a many-storeyed riverside temple and a suspension bridge
  { const tx = p.x - 120, y = terrainHeight(tx, p.z);
    put(tx, y - 4, p.z, 30, 6, 30, 0, 0.9, 0.88, 0.82, 0);
    for (let k = 0; k < 11; k++) {
      const w = 22 - k * 1.6, yy = y + 2 + k * 5.5;
      put(tx, yy, p.z, w, 4, w, 0, k % 2 ? 0.95 : 0.98, k % 2 ? 0.55 : 0.92, k % 2 ? 0.2 : 0.85, 0);
      put(tx, yy + 4, p.z, w + 2, 1.5, w + 2, 0, 0.85, 0.3, 0.12, 1);
    }
    put(tx, y + 66, p.z, 3, 6, 3, 0, 1, 0.8, 0.25, 2);
    const rx = routeRiverX(p.z, 1), by = terrainHeight(rx, p.z) + 18;
    put(rx, by, p.z, 150, 1, 3, Math.PI / 2, 0.75, 0.72, 0.68, 0);                // deck across the Ganga
    for (const s of [-75, 75]) put(rx + s, terrainHeight(rx + s, p.z) - 2, p.z, 4, by - terrainHeight(rx + s, p.z) + 14, 5, 0, 0.92, 0.9, 0.86, 0);
    for (let k = 0; k < 14; k++) put(rx - 30 - k * 2, terrainHeight(rx - 30 - k * 2, p.z + 60) - 1, p.z + 40 + (k % 3) * 25, 4, 1.4, 22, 0, 0.9, 0.88, 0.84, 0); // ghats
  }
  p = at('Everest Base Camp');                                            // tents and strings of prayer flags
  for (let i = 0; i < 40; i++) {
    const x = p.x + (i % 8) * 14 - 50 + Math.sin(i) * 4, z = p.z + Math.floor(i / 8) * 16 - 40, y = terrainHeight(x, z);
    const c = i % 3 === 0 ? [0.95, 0.75, 0.1] : i % 3 === 1 ? [0.95, 0.35, 0.08] : [0.2, 0.45, 0.8];
    put(x, y - 0.3, z, 3.2, 2.2, 4.5, i * 0.3, c[0], c[1], c[2], 1);
  }
  for (const name of ['Everest Base Camp', 'Mansarovar', 'Kedarnath']) {
    p = at(name);
    const fc = [[0.2, 0.4, 0.85], [0.95, 0.95, 0.95], [0.85, 0.15, 0.12], [0.15, 0.6, 0.3], [0.95, 0.8, 0.15]];
    for (let k = 0; k < 30; k++) {
      const x = p.x + 60 + k * 3, z = p.z - 20 + Math.sin(k * 0.3) * 3, y = terrainHeight(x, z) + 6 - Math.sin(k / 29 * Math.PI) * 3;
      const c = fc[k % 5]; put(x, y, z, 1.2, 1.4, 0.05, 0, c[0], c[1], c[2], 3);
    }
  }
}

// ---- Kashi: stepped ghats under riverside palaces, the old city behind, Kashi Vishwanath and its corridor,
// aarti platforms at Dashashwamedh, moored boats, the Dhamek Stupa at Sarnath and Ramnagar Fort across the river ----
function kashiLandmarks(put) {
  const W = KASHI.wl, hw = KASHI.hw, rnd = makRngK(20.25);
  const rotAt = z => -Math.atan(0.00008 * z);                    // turn boxes to follow the river bank
  const along = (z, d) => kashiGX(z) + d;                        // x at signed distance d from the river centre
  const topY = d => W + 16 * smoothstep(-hw, -hw - 70, d);
  // ghat steps: eight long sandstone flights, in 80 m segments that follow the crescent
  for (let z = -4440; z < 4440; z += 80) {
    const zc = z + 40, rot = rotAt(zc);
    for (let j = 0; j < 8; j++) {
      const d0 = -hw + 2 - j * 9, back = -hw - 78, yT = topY(d0 - 4.5);
      const tone = 0.92 + 0.08 * ((j + (z / 80 | 0)) % 2);
      put(along(zc, (d0 + back) / 2), W - 3, zc, Math.abs(d0 - back), yT - W + 3, 81, rot, 0.80 * tone, 0.68 * tone, 0.52 * tone, 0);
    }
  }
  // riverside palaces and temples crowning the ghats: tall sandstone fronts with small domed kiosks
  const PAL = [[0.82, 0.66, 0.48], [0.86, 0.56, 0.34], [0.90, 0.86, 0.78], [0.78, 0.50, 0.40], [0.88, 0.74, 0.40]];
  for (let z = -4300; z < 4300; z += 70 + rnd() * 70) {
    if (z > 260 && z < 640) continue;                            // the Vishwanath corridor opens to the river here
    const w = 26 + rnd() * 34, ht = 16 + rnd() * 20, d = -hw - 98, c = PAL[(rnd() * PAL.length) | 0], rot = rotAt(z);
    const x = along(z, d), y = W + 15;
    put(x, y, z, 26, ht, w, rot, c[0], c[1], c[2], 0);
    for (let f = 1; f < ht / 4; f++) put(x + 13.2, y + f * 4 - 0.4, z, 0.6, 0.5, w, rot, c[0] * 0.7, c[1] * 0.7, c[2] * 0.7, 0);   // floor ledges
    for (const s of [-1, 1]) {                                    // chhatris on the corners
      put(x + 10, y + ht, z + s * (w / 2 - 3), 4, 3, 4, rot, c[0], c[1], c[2], 0);
      put(x + 10, y + ht + 3, z + s * (w / 2 - 3), 5, 3.5, 5, rot, c[0] * 0.95, c[1] * 0.9, c[2] * 0.85, 2);
    }
  }
  // the old city: tall narrow houses close to the river, lower and looser further inland
  const CITY = [[0.84, 0.70, 0.50], [0.88, 0.72, 0.66], [0.92, 0.90, 0.84], [0.86, 0.74, 0.36], [0.70, 0.74, 0.80], [0.80, 0.46, 0.32]];
  for (let i = 0; i < 1500; i++) {
    const z = (rnd() * 2 - 1) * 4300, inland = Math.pow(rnd(), 1.6) * 1150, d = -hw - 130 - inland;
    if (z > 230 && z < 670 && d > -hw - 330) continue;           // keep the corridor and the temple court clear
    if (Math.abs(z) < 60 && d > -hw - 170) continue;             // Dashashwamedh's lane down to the ghat
    const x = along(z, d), y = kashiHeight(x, z), c = CITY[(rnd() * CITY.length) | 0];
    const ht = (5 + rnd() * 6) * (1.6 - inland / 1150), w = 7 + rnd() * 7, dp = 7 + rnd() * 6, rot = rotAt(z) + (rnd() - 0.5) * 0.2;
    put(x, y - 1, z, dp, ht + 1, w, rot, c[0], c[1], c[2], 0);
    if (rnd() < 0.15) put(x, y + ht, z, 3, 2.5, 3, rot, 0.95, 0.55, 0.2, 2);   // a small shrine spire on the roof
  }
  // Kashi Vishwanath: a gold-plated shikhara and gold dome over the sanctum, in a court of pale pink Chunar stone
  const VZ = 450, vx = along(VZ, -440), vy = kashiHeight(vx, VZ), rot = rotAt(VZ);
  const pink = [0.88, 0.74, 0.64], marble = [0.93, 0.91, 0.87], gold = [1.0, 0.78, 0.22];
  put(vx, vy - 1, VZ, 110, 1.4, 120, rot, pink[0] * 0.95, pink[1] * 0.95, pink[2] * 0.95, 0);   // the court
  for (const s of [-1, 1]) {
    put(vx, vy, VZ + s * 58, 110, 9, 6, rot, pink[0], pink[1], pink[2], 0);                    // colonnades north and south
    put(vx, vy + 9, VZ + s * 58, 112, 1.2, 8, rot, pink[0] * 0.85, pink[1] * 0.8, pink[2] * 0.8, 0);
    for (let k = -2; k <= 2; k++) put(vx + k * 22, vy + 10.2, VZ + s * 58, 4, 3, 4, rot, pink[0], pink[1], pink[2], 2);
  }
  put(vx - 55, vy, VZ, 6, 9, 120, rot, pink[0], pink[1], pink[2], 0);                          // back range
  // the corridor down to the Ganga: a wide stepped way and the river gate
  const cx = along(VZ, -380);
  put(cx, vy - 1, VZ, 70, 1.3, 46, rot, pink[0] * 0.92, pink[1] * 0.9, pink[2] * 0.9, 0);
  const gx = along(VZ, -hw - 92);
  for (const s of [-1, 1]) put(gx, W + 15, VZ + s * 14, 8, 20, 8, rot, pink[0], pink[1], pink[2], 0);
  put(gx, W + 35, VZ, 9, 5, 36, rot, pink[0], pink[1], pink[2], 0);
  put(gx, W + 40, VZ, 10, 6, 14, rot, gold[0], gold[1], gold[2], 2);
  // the shrine itself
  put(vx, vy + 0.4, VZ, 22, 2.2, 22, rot, marble[0], marble[1], marble[2], 0);
  put(vx, vy + 2.6, VZ, 11, 8, 11, rot, marble[0], marble[1], marble[2], 0);
  mdlFor('shikhara', vx, vy + 10.6, VZ - 3, 10, 17.3, 10, rot, gold, () => {
    put(vx, vy + 10.6, VZ - 3, 10, 15, 10, rot, gold[0], gold[1], gold[2], 2);                   // the golden shikhara
    for (const s of [-1, 1]) put(vx + s * 4, vy + 10.6, VZ - 3 + s * 2.5, 4, 8, 4, rot, gold[0], gold[1], gold[2], 2);   // its clustered turrets
    put(vx, vy + 25.4, VZ - 3, 1.2, 2.5, 1.2, rot, 1, 0.85, 0.3, 2);                              // kalash
  });
  put(vx, vy + 2.6, VZ + 9, 9, 7, 9, rot, marble[0], marble[1], marble[2], 0);                 // mandapa
  mdlFor('dome', vx, vy + 9.6, VZ + 9, 4.1, 4.6, 4.1, rot, gold, () => put(vx, vy + 9.6, VZ + 9, 9.5, 5, 9.5, rot, gold[0], gold[1], gold[2], 2));   // the gold dome
  put(vx + 12, vy + 0.4, VZ + 2, 2.2, 2.4, 3.4, rot, 0.18, 0.17, 0.16, 0);                     // Nandi faces the shrine
  put(vx + 5, vy + 25, VZ - 3, 0.2, 7, 0.2, 0, 0.5, 0.4, 0.3, 0); put(vx + 6.3, vy + 30, VZ - 3, 2.6, 1.6, 0.1, 0, 1.0, 0.45, 0.05, 3);
  // Dashashwamedh: seven aarti platforms at the water's edge under cane umbrellas
  for (let i = 0; i < 7; i++) {
    const z = -30 + i * 10, x = along(z, -hw - 6), y = topY(-hw - 6);
    put(x, y - 0.5, z, 3.2, 1.3, 3.2, rotAt(z), 0.42, 0.26, 0.14, 0);
    put(x - 3, y, z + 4, 0.15, 4, 0.15, 0, 0.5, 0.4, 0.3, 0);
    put(x - 3, y + 4, z + 4, 4.5, 1.4, 4.5, 0, i % 2 ? 0.95 : 0.98, i % 2 ? 0.55 : 0.92, i % 2 ? 0.2 : 0.82, 2);
  }
  // boats moored along the ghats
  const BOAT = [[0.45, 0.30, 0.18], [0.30, 0.42, 0.62], [0.88, 0.86, 0.80], [0.70, 0.22, 0.16]];
  for (let i = 0; i < 70; i++) {
    const z = (rnd() * 2 - 1) * 4200, d = -hw + 6 + rnd() * 26, c = BOAT[(rnd() * 4) | 0];
    const bx = along(z, d), L = 8 + rnd() * 3, f = rotAt(z) + (rnd() - 0.5) * 0.3, k = L / 9;
    mdlFor('boat', bx, W, z, k, k, k, f, c, () => put(bx, W - 0.5, z, 2.2, 1.2, L, f, c[0], c[1], c[2], 0));
  }
  // Sarnath: the Dhamek Stupa, a stone drum with a brick tower, among low monastery ruins
  { const P = PLACES.find(p => p.name === 'Sarnath'), y = kashiHeight(P.x, P.z), st = [0.66, 0.56, 0.44], br = [0.62, 0.40, 0.30];
    for (const a of [0, Math.PI / 4]) { put(P.x, y - 1, P.z, 28, 14, 28, a, st[0], st[1], st[2], 0); put(P.x, y + 13, P.z, 23, 18, 23, a, br[0], br[1], br[2], 0); }
    put(P.x, y + 31, P.z, 23, 9, 23, Math.PI / 8, br[0] * 0.95, br[1] * 0.95, br[2] * 0.95, 2);
    for (let i = 0; i < 16; i++) put(P.x - 90 + (i % 4) * 22, y - 0.5, P.z + 50 + (i >> 2) * 22, 16, 1.6, 16, 0, 0.6, 0.42, 0.32, 0);
  }
  // Ramnagar Fort on the east bank: sandstone walls, corner towers, a palace block
  { const P = PLACES.find(p => p.name === 'Ramnagar Fort'), y = kashiHeight(P.x, P.z), c = [0.80, 0.62, 0.46], r = rotAt(P.z);
    put(P.x, y - 2, P.z, 90, 16, 120, r, c[0], c[1], c[2], 0);
    put(P.x + 10, y + 14, P.z, 50, 14, 60, r, c[0] * 1.05, c[1], c[2] * 0.95, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      put(P.x + sx * 45, y - 2, P.z + sz * 60, 13, 24, 13, r, c[0], c[1], c[2], 0);
      put(P.x + sx * 45, y + 22, P.z + sz * 60, 15, 6, 15, r, c[0] * 0.9, c[1] * 0.85, c[2] * 0.8, 2);
    }
  }
}
function makRngK(s) { return makeRng(s); }
