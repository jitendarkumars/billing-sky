// ---- aadar: respect. How people really behave at a holy place, in the game: shoes come off at the door and go back on
// when you leave, you bow (pranam, matha tek, three bows before the Buddha), you are given a blessing, and nobody ever stands on
// the roof of a temple, gurdwara, mosque, dargah, church, stupa or monastery. Each custom says in a line why people do it.
// Checked against Hinduism Today, the Hindu American Foundation, SikhiWiki, Himalayan Academy, sanskrit.org (the shathari)
// and the temples' own pages; where traditions differ the game says only what they share. DOM-free. ----

// ---- roofs: which of the solid blocks (solid.js) are the sacred buildings of a holy place ----
// how far round a place's middle its sacred buildings reach (m), by kind of place, and for a few larger or unusual ones
const SACRED_R = { temple: 62, hilltemple: 45, gopuram: 76, keralatemple: 50, rocktemple: 45, mosque: 75, dargah: 60, shoredargah: 50, jain: 50, church: 50, gompa: 50, gurudwara: 55, stupa: 42 };
const SACRED_SITE = { 'Rameshwaram': 150, 'Meenakshi Temple': 150, 'Golden Temple': 140, 'Mallikarjuna': 100, 'Konark Sun Temple': 55, 'Vaishno Devi': 60, 'Bodh Gaya': 55, 'Kedarnath': 45, 'Badrinath': 45, 'Devprayag': 35,
  'Hadimba Devi Temple': 45, 'Key Monastery': 70, 'Vashisht': 35, 'Hemkund Sahib': 45, 'Lotus Temple': 45, 'Matrimandir': 40, 'Akshardham': 80 };
const SACRED_WORD = { mosque: 'mosque', dargah: 'dargah', shoredargah: 'dargah', church: 'church', gompa: 'monastery', gurudwara: 'gurdwara', stupa: 'stupa', jain: 'Jain temple' };
const SACRED = { Z: null, grid: null, t: 0, say: '', sayT: 0 };
const SAC_FLOOR = 3.5;   // anything lower is a step, a plinth or a courtyard: you are meant to walk on it
function sacredInit() {
  const Z = SACRED.Z = [], G = SACRED.grid = new Map();
  const add = (P, x, z, r) => { const q = { P, x, z, r, kind: P.stop ? P.stop.kind : 'temple' }; Z.push(q); for (let i = Math.floor((x - r) / 200); i <= Math.floor((x + r) / 200); i++) for (let j = Math.floor((z - r) / 200); j <= Math.floor((z + r) / 200); j++) { const k = i * 100003 + j, L = G.get(k); if (L) L.push(q); else G.set(k, [q]); } };
  for (const P of PLACES) {
    if (P.home || P.city || (P.site && SITES[P.si] && SITES[P.si].home)) continue;
    const r = SACRED_SITE[P.name] || (P.jyotir ? 55 : 0) || (P.stop && SACRED_R[P.stop.kind]) || (typeof MANDIR !== 'undefined' && MANDIR[P.name] ? 50 : 0);
    if (r) add(P, P.x, P.z, r);
    if (P.name === 'Rishikesh') add(P, P.x - 120, P.z, 28);   // the many-storeyed temple by the river
  }
}
function sacredZone(x, z) {
  if (!SACRED.Z) sacredInit();
  const L = SACRED.grid.get(Math.floor(x / 200) * 100003 + Math.floor(z / 200)); let best = null, bd = 1e9;
  if (L) for (const q of L) { const d = Math.hypot(x - q.x, z - q.z); if (d < q.r && d < bd) { bd = d; best = q; } }
  return best;
}
const sacredWord = q => q.P.name === 'Lotus Temple' ? 'house of worship' : q.P.name === 'Golden Temple' || q.P.name === 'Hemkund Sahib' ? 'gurdwara' : q.P.name === 'Key Monastery' ? 'monastery' : SACRED_WORD[q.kind] || 'temple';
// the blocks of a list ([x, y, z, sx, sy, sz, ..]) that are a sacred roof, spire, gate or wall: 1 for each. Steps, plinths and the
// broad low platforms that a temple stands on are floors, not roofs
function sacredMark(N) { return runAll(sacredMarkJob(N)); }
function* sacredMarkJob(N) {
  const out = new Uint8Array(N.length), near = new Map(), high = [];
  yield* slices(N.length, 40000, (i, e) => { for (; i < e; i++) {
    const b = N[i]; if (b[0] !== b[0]) continue; const q = sacredZone(b[0], b[2]); if (!q) continue;
    let L = near.get(q); if (!L) near.set(q, L = []); L.push(i);
    if (b[1] + b[4] - terrainHeight(b[0], b[2]) > SAC_FLOOR && Math.min(b[3], b[5]) >= 1.3) high.push([i, q]);
  } });
  yield* slices(high.length, 400, (at, e) => { for (; at < e; at++) {
    const [i, q] = high[at];
    const b = N[i], w = Math.min(b[3], b[5]), top = b[1] + b[4], h = top - terrainHeight(b[0], b[2]);
    if (w >= 16 && h <= 6.6 && h <= 0.28 * w && q.kind !== 'gompa' && near.get(q).some(j => { const o = N[j], v = Math.max(o[3], o[5]); return j !== i && v >= 3 && v <= w * 0.75 && Math.abs(o[1] - top) < 1.2 + (top - o[1] > 0 ? 3 : 0) && o[1] + o[4] > top + 4 && Math.hypot(o[0] - b[0], o[2] - b[2]) < w * 0.45; })) continue;
    out[i] = 1;
  } });
  return out;
}
// the highest sacred roof at (x, z) that is under these feet (or a step above them), or -1e9
function sacredTop(x, z, feet) {
  const a = SOL.n && SOL.sac ? solCell(x, z) : null, D = SOL.d; let s = -1e9;
  for (let j = 0; a && j < a.length; j++) { if (!SOL.sac[a[j]]) continue; const o = a[j] * 8, dx = x - D[o], dz = z - D[o + 1], t = solTop(a[j], dx * D[o + 2] + dz * D[o + 3], -dx * D[o + 3] + dz * D[o + 2]); if (t > s && t <= feet + 0.8) s = t; }
  return s;
}
function sacredSay(r, q, text) { if (r && r.t - (SACRED.t || -99) > 9 || r && r.t < SACRED.t) { SACRED.t = r.t; award(r, 0, text); } SACRED.say = text; SACRED.sayT = 5; }
const sacredWhy = q => /temple|gurdwara/.test(sacredWord(q)) ? 'a ' + sacredWord(q) + '\'s roof is sacred, so nobody stands on it' : 'nobody stands on the roof of a ' + sacredWord(q);
// every frame: on foot or wheels you are brought down to the ground beside it; in the air the wing is held clear above and eased off past the edge
function sacredKeep(g, r, dt) {
  SACRED.sayT = Math.max(0, SACRED.sayT - dt);
  if (!SOL.n || !SOL.sac || (typeof MD !== 'undefined' && MD.in) || (typeof yj !== 'undefined' && yj.on) || (typeof ride !== 'undefined' && ride.on) || (typeof funSeated === 'function' && funSeated())) return false;
  if (g.state === 'wreck' || g.state === 'crashed') return false;
  const veh = g.state === 'vehicle', heli = veh && g.veh === VEH.HELI, air = g.state === 'flying' || heli || veh && (g.veh === VEH.JET || g.veh === VEH.PLANE);
  if (veh && g.veh === VEH.ROCKET) return false;
  const lo = heli || veh && g.veh === VEH.PLANE ? 1.6 : 1.2, feet = g.py - lo, top = sacredTop(g.px, g.pz, feet); if (top < -1e8) return false;
  const gap = feet - top, q = sacredZone(g.px, g.pz) || sacredNear(g.px, g.pz);
  if (air) {
    if (gap > 3 || !q) return false;
    const dx = g.px - q.x, dz = g.pz - q.z, l = Math.hypot(dx, dz), ox = l > 0.5 ? dx / l : Math.sin(g.heading), oz = l > 0.5 ? dz / l : Math.cos(g.heading), x0 = g.px, y0 = g.py, z0 = g.pz;
    g.py += Math.max(0.8 - gap, Math.min(3 - gap, 7 * dt)); g.px += ox * 5 * dt; g.pz += oz * 5 * dt;
    solidFly(g, x0, y0, z0, heli ? 3 : 1.2, lo, 0.8); const t2 = sacredTop(g.px, g.pz, g.py - lo); if (g.py - lo < t2 + 0.7) g.py = t2 + lo + 0.7;
    if (g.vy < 0) g.vy = 0; if (g.state === 'flying' && g.airspeed < 10) g.airspeed = 10;
    sacredSay(r, q, '🙏 Held clear above: ' + sacredWhy(q));
    return true;
  }
  if (gap > 0.35) return false;
  return sacredDown(g, r, q);
}
function sacredNear(x, z) { if (!SACRED.Z) sacredInit(); let b = null, bd = 1e9; for (const q of SACRED.Z) { const d = Math.hypot(x - q.x, z - q.z) - q.r; if (d < bd) { bd = d; b = q; } } return b; }
// down to the nearest open ground, facing the holy place
function sacredDown(g, r, q) {
  const a0 = q ? Math.atan2(g.px - q.x, g.pz - q.z) : 0;
  for (let d = 2; d < 160; d += 2) for (let k = 0; k < 24; k++) {
    const a = a0 + (k & 1 ? -1 : 1) * ((k + 1) >> 1) * Math.PI / 12, x = g.px + Math.sin(a) * d, z = g.pz + Math.cos(a) * d, y = drawnHeight(x, z);
    if (solidPeak(x, z) > y + 0.3 || (typeof waterAt === 'function' && waterAt(x, z)) || groundSlope(x, z) > 0.6) continue;
    if ([[0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]].some(o => solidPeak(x + o[0], z + o[1]) > y + 1)) continue;
    g.px = x; g.pz = z; g.py = y + 1.2; g.air = 0; g.jv = 0; g.walkV = 0; g.walkS = 0; g.vy = 0; g.vx = 0; g.vz = 0; g.vspd = 0; g.onRoof = false; g.onGnd = false; g.walkIn = 0; g.blockBox = -1;
    if (q) g.heading = Math.atan2(q.x - x, q.z - z);
    if (g.state !== 'vehicle') { if (g.state === 'landed' && r) { r.grounded = true; r.combo = 0; } g.state = 'walking'; g.airspeed = 0; g.roll = 0; g.pitch = 0; g.inflation = 0; g.boost = 0; g.dive = 0; }
    if (r) { flashFx(r, 0.5, 1, 0.9, 0.7); }
    SACRED.t = -99; if (q) sacredSay(r, q, '🙏 Back on the ground: ' + sacredWhy(q));
    if (typeof game !== 'undefined' && game.snapCamera && typeof document !== 'undefined') game.snapCamera();
    return true;
  }
  return false;
}

// ---- why people do it: one line for each custom, by tradition ----
const MD_WHY = {
  shoes: { hindu: 'Shoes carry the dust of the road. You come into the deity\'s home clean, humble and barefoot, as into a home you love.', sikh: 'Shoes off and head covered: respect for the Guru Granth Sahib, the living Guru of the Sikhs.', buddhist: 'You leave the dust and the hurry of the road at the door.', jain: 'Shoes and anything made of leather stay outside. Jains live by ahimsa: harm no living being.', dhyana: 'Barefoot and silent, so that nothing disturbs anyone\'s meditation.', place: 'Shoes off at the door, as everyone does here, out of respect.' },
  bell: { hindu: 'The bell says "I have come", and its long ring helps the mind let go of everything else.', jain: 'The bell clears the mind of everything else before you come near.' },
  offer: { hindu: 'A leaf, a flower, a little water: what counts is the love it is given with, not the price.', buddhist: 'Flowers fade, a reminder that everything changes.', jain: 'Rice is offered because a husked grain cannot sprout again: a wish to be free of rebirth.' },
  diya: { hindu: 'A flame stands for light over darkness, and knowing over not knowing.', buddhist: 'The light stands for wisdom, which clears away the dark.', jain: 'The flame stands for knowledge, which clears away the dark.' },
  bow: { hindu: 'Pranam: hands together, then knees, hands and forehead to the floor. You set your pride down before something greater.', buddhist: 'Three bows: to the Buddha, to the Dhamma (his teaching) and to the Sangha (the community).', jain: 'The bow honours a soul that conquered anger, pride and greed, and the wish to do the same.', dhyana: 'Hands together, with the head bowed.' },
  round: { hindu: 'Pradakshina: the deity stays at the centre, as at the centre of your life, always on your right.', sikh: 'You walk with the Guru Granth Sahib on your right, at the centre.', buddhist: 'Walking round, with the Buddha on your right, is a way to honour and to reflect.', jain: 'You walk round with the Tirthankara at the centre, on your right.' },
  prasad: { hindu: 'Prasad was first offered to the deity and is then shared with everyone. Take it in your right hand, and waste none of it.', sikh: 'Karah prasad is the same for everyone, rich or poor. You take it sitting or bowed, in both hands.' },
  aarti: { hindu: 'The flame is circled before the deity. Then people pass their hands over it and touch their eyes, to take the light in.', jain: 'The lamps are waved in thanks, and to carry the light home.' },
  darshan: { sikh: 'Matha tek: your forehead touches the floor before the Guru\'s word, not before a person or a picture.' },
  feet: { sikh: 'Everyone washes their feet before stepping into the Guru\'s court.' },
  kirtan: { sikh: 'These are the hymns of the Guru Granth Sahib, sung. Listening is itself the prayer.' },
  langar: { sikh: 'Everyone sits on the floor in one row and eats the same food, because all are equal. Volunteers cook and serve it: that is seva.' },
};
const mdWhy = (grp, k) => MD_WHY[k] && MD_WHY[k][grp] || '';
// the blessing at each shrine: [icon, the step, what E says, what happens, why, the mark it leaves on the forehead]
const MD_BLESS = {
  vibhuti: ['🤍', 'Receive the sacred ash (vibhuti)', 'E to receive the sacred ash', 'The priest draws three lines of ash on your forehead', 'Ash is what everything becomes in the end: a reminder to let go of pride.', 'ash'],
  kumkum: ['🔴', 'Receive the kumkum tilak', 'E to receive the blessing', 'The priest puts a red tilak of kumkum on your forehead', 'Red kumkum stands for Shakti, the energy in everything, and for blessing.', 'red'],
  sindoor: ['🟠', 'Receive the sindoor tilak', 'E to receive the blessing', 'The priest puts a tilak of orange sindoor on your forehead', 'Orange sindoor is the colour of Hanuman\'s devotion to Rama.', 'orange'],
  chandan: ['🟡', 'Receive the sandalwood tilak', 'E to receive the blessing', 'The priest puts a tilak of sandalwood paste on your forehead', 'Cool sandalwood on the forehead: a calm mind, turned to God.', 'sandal'],
  shatari: ['👑', 'Receive the shatari blessing', 'E to receive the blessing', 'A few drops of tirtham in your right palm, then the shatari touches your head', 'The shatari carries the Lord\'s feet. Set on your head for a moment, it is his blessing.', 'sandal'],
  udi: ['🤍', 'Receive the udi', 'E to receive the udi', 'A pinch of udi, the ash of the dhuni, on your forehead', 'Udi is ash from the fire that Sai Baba lit and that is still kept burning.', 'ash'],
  kesar: ['🟡', 'Put on the sandalwood tilak', 'E to put on the tilak', 'You put a small sandalwood tilak on your own forehead', 'The mark is a promise to follow the teaching of the Jinas: do no harm.', 'sandal'],
  hukam: ['📖', 'Listen to the Hukamnama', 'E to listen to the Hukamnama', 'You stand with folded hands as the Hukamnama is read out', 'The Guru Granth Sahib is opened and a hymn is read: the Guru\'s message to the gathering.', ''],
};
function mdBlessOf(D) { const g = MD_GROUP(D.f); return MD_BLESS[D.bless || (g === 'sikh' ? 'hukam' : g === 'jain' ? 'kesar' : MD_SHIVA[D.f] ? 'vibhuti' : D.f === 'jagannath' || D.f === 'gundicha' ? 'chandan' : 'kumkum')]; }
const mdShod = D => { const g = MD_GROUP(D.f); return g !== 'place' || !!D.bare; };   // the places where shoes come off

// ---- poses: the player's own body (character.js) folding its hands, bowing, kneeling. Each is a row of numbers; between two of
// them the body moves smoothly. Frame as in character.js: feet at y -1.2, z forward; x, f and b of a hand are for the right side ----
// hips y, z · lean of hips, chest, head · hand x, y, z · the way the hand points · the way its back faces · elbow · ankle x, y, z, toes · knee
const PZ = {
  rest: [-0.273, 0, 0.02, 0.03, 0, 0.27, -0.33, 0.05, 0, -1, 0.12, 1, 0, 0, 0.25, 0, -1, 0.095, -1.115, 0, 0, 0.12, 0, 1],
  namaste: [-0.275, 0, 0, 0.04, 0.16, 0.004, 0.09, 0.25, 0, 1, 0.22, 1, 0, 0, 1, -0.7, -0.1, 0.09, -1.115, 0, 0, 0.12, 0, 1],
  bow: [-0.29, -0.1, 0.32, 0.8, 1.15, 0.004, -0.02, 0.47, 0, 0.8, 0.6, 1, 0, 0, 1, -0.6, -0.3, 0.09, -1.115, 0, 0, 0.12, 0, 1],
  kneel: [-0.71, -0.03, 0.02, 0.06, 0.3, 0.004, -0.34, 0.24, 0, 1, 0.22, 1, 0, 0, 1, -0.7, -0.1, 0.09, -1.1, -0.43, -1.4, 0.1, -0.1, 1],
  matha: [-0.87, -0.3, 1.25, 1.78, 2.35, 0.19, -1.155, 0.4, 0, -0.06, 1, 0, 1, 0, 1, 0.35, -0.3, 0.09, -1.11, -0.37, -1.45, 0.14, -0.2, 1],
  sit: [-1.06, -0.08, -0.02, 0.03, 0.12, 0.05, -0.83, 0.18, -0.9, -0.05, 0.4, 0, -1, 0, 1, -0.5, -0.3, -0.07, -1.12, 0.2, -0.35, 1, 0.25, 0.45],
  shoes: [-0.66, -0.3, 0.85, 1.35, 1.15, 0.13, -0.97, 0.17, 0, -1, 0.25, 0.4, 0.2, 1, 1, 0.1, -0.2, 0.1, -1.115, 0, 0, 0.3, 0, 1],
  offer: [-0.275, 0, 0.02, 0.12, 0.35, 0.07, -0.02, 0.42, 0, 0.1, 1, 0, -1, 0.1, 0.5, -1, -0.3, 0.09, -1.115, 0, 0, 0.12, 0, 1],
  cup: [-0.28, -0.02, 0.05, 0.2, 0.5, 0.05, 0.0, 0.34, 0, 0.1, 1, 0.25, -1, 0.1, 0.6, -1, -0.3, 0.09, -1.115, 0, 0, 0.12, 0, 1],
  blessed: [-0.28, -0.03, 0.05, 0.22, 0.5, 0.004, 0.04, 0.3, 0, 1, 0.35, 1, 0, 0, 1, -0.7, -0.1, 0.09, -1.115, 0, 0, 0.12, 0, 1],
  brow: [-0.275, 0, 0, 0.06, 0.2, 0.03, 0.4, 0.22, -0.3, 1, 0.1, 0.2, 0, 1, 1, -0.6, 0.2, 0.095, -1.115, 0, 0, 0.12, 0, 1],   // the right hand to your own forehead
  bell: [-0.272, 0, 0, 0.0, -0.3, 0.1, 0.8, 0.2, 0, 1, 0.1, 0.1, 0, -1, 0.8, -0.2, 0.2, 0.095, -1.115, 0, 0, 0.12, 0, 1],   // the right arm only; the left hangs
  haul: [-0.36, -0.06, 0.3, 0.42, 0.2, 0.03, -0.25, 0.36, 0, 0.1, 1, 1, 0, 0, 1, -0.6, -0.4, 0.1, -1.115, 0, 0, 0.12, 0, 1],   // both hands on the rope of a chariot
};
const POSE = { seq: null, t: 0, end: 0, lone: '', step: 0, dx: 0, v: new Float64Array(24) };
// play a row of poses: [[seconds, pose], ..]. It ends at the last time, back in the ordinary stance
function poseSet(seq) { POSE.seq = seq; POSE.t = 0; POSE.end = seq[seq.length - 1][0]; POSE.lone = seq.some(s => s[1] === 'bell' || s[1] === 'brow') ? 'r' : ''; }
function poseStep(dt) { if (POSE.seq) { POSE.t += dt; if (POSE.t >= POSE.end) POSE.seq = null; } }
const poseOff = () => { POSE.seq = null; POSE.step = 0; POSE.dx = 0; };
// draws the pose on the skeleton; false when there is none
function poseDraw(t) {
  const S = POSE.seq; if (!S) return false;
  let i = 0; while (i < S.length - 2 && POSE.t > S[i + 1][0]) i++;
  const A = PZ[S[i][1]], B = PZ[S[i + 1][1]], u = Math.max(0, Math.min(1, (POSE.t - S[i][0]) / Math.max(0.01, S[i + 1][0] - S[i][0]))), k = u * u * (3 - 2 * u), v = POSE.v;
  for (let j = 0; j < 24; j++) v[j] = A[j] + (B[j] - A[j]) * k;
  const br = Math.sin(t * 1.7) * 0.01;
  hTrunk(0, v[0], v[1], v[2], 0, 0, v[3] + br, 0, 0, v[4], 0, 0);
  for (let s = 0; s < 2; s++) {
    const e = s ? 1 : -1;
    if (!s && POSE.lone) hArm(0, 0.02, 0.2, 0.12); else hGrip(s, e * v[5] + POSE.dx, v[6], v[7] + (POSE.dx ? e * 0.09 : 0), e * v[8], v[9], v[10], e * v[11], v[12], v[13], e * v[14], v[15], v[16]);
    const st = POSE.step ? Math.sin(POSE.step) * e : 0;
    hLeg(s, e * v[17], v[18] + (POSE.step ? Math.max(0, Math.cos(POSE.step) * e) * 0.09 : 0), v[19] + st * 0.24 + (s ? 0.03 : -0.02) * (v[0] > -0.4 ? 1 : 0), v[20], 0.13, e * v[21], v[22], v[23]);
  }
  return true;
}
// the rows used on a visit
const PS = {
  pranam: [[0, 'rest'], [0.6, 'namaste'], [1.3, 'namaste'], [1.9, 'kneel'], [2.7, 'matha'], [3.9, 'matha'], [4.7, 'kneel'], [5.4, 'namaste'], [5.6, 'namaste']],
  three: [[0, 'rest'], [0.5, 'namaste'], [1.0, 'kneel'], [1.6, 'matha'], [2.1, 'matha'], [2.6, 'kneel'], [3.1, 'matha'], [3.6, 'matha'], [4.1, 'kneel'], [4.6, 'matha'], [5.2, 'matha'], [5.8, 'kneel'], [6.2, 'sit']],
  hands: [[0, 'rest'], [0.6, 'namaste'], [1.2, 'bow'], [2.0, 'bow'], [2.6, 'namaste'], [2.8, 'namaste']],
  stay: [[0, 'namaste'], [99, 'namaste']], join: [[0, 'rest'], [0.6, 'namaste'], [99, 'namaste']], listen: [[0, 'rest'], [0.6, 'namaste'], [1.2, 'blessed'], [5, 'blessed'], [5.5, 'rest']], mark: [[0, 'rest'], [0.6, 'brow'], [1.6, 'brow'], [2.2, 'namaste'], [3.6, 'namaste'], [4.1, 'rest']], sit: [[0, 'sit'], [99, 'sit']],
  bless: [[0, 'rest'], [0.7, 'blessed'], [3.6, 'blessed'], [4.2, 'namaste'], [4.8, 'rest']],
  tirtham: [[0, 'rest'], [0.6, 'cup'], [1.8, 'cup'], [2.3, 'blessed'], [3.9, 'blessed'], [4.4, 'namaste'], [4.8, 'rest']],
  haul: [[0, 'rest'], [0.6, 'haul'], [99, 'haul']], pushp: [[0, 'rest'], [0.6, 'offer'], [2.2, 'offer'], [2.8, 'namaste'], [3.6, 'bow'], [4.6, 'bow'], [5.2, 'namaste'], [5.6, 'namaste']],
  bell: [[0, 'rest'], [0.35, 'bell'], [0.9, 'bell'], [1.3, 'rest']], offer: [[0, 'rest'], [0.4, 'offer'], [1.2, 'offer'], [1.6, 'namaste'], [2.1, 'rest']], cup: [[0, 'rest'], [0.4, 'cup'], [1.8, 'cup'], [2.3, 'rest']],
  off: [[0, 'rest'], [0.6, 'shoes'], [1.7, 'shoes'], [2.2, 'namaste'], [2.8, 'namaste']], on: [[0, 'rest'], [0.45, 'shoes'], [1.2, 'shoes'], [1.6, 'rest']],
};

// ---- shoes: off at the stand by the door, barefoot inside, on again when you come out ----
const JOOTA = { P: null, D: null, t: 0, out: 0, bare: false, off: false, at: null, mark: '', markT: 0, scarf: false };
const bareFoot = () => JOOTA.bare;
// the stand goes beside you, on whichever side is open
function jootaStand(g) {
  const c = Math.cos(g.heading), s = Math.sin(g.heading), feet = g.py - 1.2; let best = null;
  for (const [a, d] of [[1.1, 0.35], [-1.1, 0.35], [1.0, -0.8], [-1.0, -0.8]]) { const x = g.px + c * a + s * d, z = g.pz - s * a + c * d, y = Math.max(drawnHeight(x, z), solidAt(x, z, feet)); if (SOL.block < 0 && Math.abs(y - feet) < 0.6) { best = { x, z, y, h: g.heading, side: a > 0 ? 1 : -1 }; break; } }
  return best || { x: g.px + c * 1.1, z: g.pz - s * 1.1, y: drawnHeight(g.px, g.pz), h: g.heading, side: 1 };
}
// at the door: true while the shoes are coming off (E again goes straight in)
function jootaStart(g, r, P, D) { JOOTA.P = P; JOOTA.D = D; JOOTA.t = 0; JOOTA.off = false; JOOTA.out = 0; JOOTA.at = jootaStand(g); JOOTA.x = g.px; JOOTA.z = g.pz; poseSet(PS.off); g.walkV = g.walkS = 0; if (typeof sfx === 'function') sfx('ok'); }
function jootaStep(g, r, dt) {
  if (JOOTA.markT > 0 && !MD.in) { JOOTA.markT -= dt; if (JOOTA.markT <= 0) JOOTA.mark = ''; }
  if (JOOTA.out > 0) {   // coming out: the shoes go back on; walking off puts them on at once
    JOOTA.out -= dt; if (JOOTA.out < 0.8) JOOTA.bare = false;
    if (JOOTA.out <= 0 || g.state !== 'walking' || Math.hypot(g.px - JOOTA.x, g.pz - JOOTA.z) > 0.25) { JOOTA.out = 0; JOOTA.bare = false; JOOTA.at = null; poseOff(); }
  }
  if (!JOOTA.P) return false;
  if (g.state !== 'walking' || Math.hypot(g.px - JOOTA.x, g.pz - JOOTA.z) > 3) { JOOTA.P = null; JOOTA.bare = false; JOOTA.at = null; poseOff(); return false; }
  JOOTA.t += dt; g.px = JOOTA.x; g.pz = JOOTA.z; g.walkV = g.walkS = 0;
  if (JOOTA.t > 1.3) JOOTA.bare = true;
  const grp = MD_GROUP(JOOTA.D.f), P = JOOTA.P;
  MD.hint = '👟 ' + (grp === 'sikh' ? 'Shoes off, head covered' : 'You take off your shoes') + ' · ' + P.name + '\n💡 ' + mdWhy(grp, 'shoes');
  if (JOOTA.t > 2.8 || (r.interact && JOOTA.t > 0.5)) { r.interact = false; JOOTA.P = null; mandirEnter(g, r, P); }
  r.interact = false;
  return true;
}
function jootaIn(D) { JOOTA.P = null; JOOTA.out = 0; JOOTA.bare = mdShod(D); JOOTA.scarf = MD_GROUP(D.f) === 'sikh'; if (JOOTA.bare) JOOTA.mark = ''; poseOff(); }
function jootaOut(g, D, play) { poseOff(); JOOTA.scarf = false; if (play && mdShod(D)) { JOOTA.at = jootaStand(g); JOOTA.x = g.px; JOOTA.z = g.pz; JOOTA.out = 1.6; JOOTA.bare = true; poseSet(PS.on); } else { JOOTA.bare = false; JOOTA.at = null; } }

// the camera then: in front of you and to one side, the stand in view, the temple's door behind the camera
function jootaCam(g) {
  const A = JOOTA.at; if (!A || MD.in || g.state !== 'walking' || !(JOOTA.P || JOOTA.out > 0)) return false;
  const hx = g.px, hy = g.py - 0.35, hz = g.pz; let best = null, bs = -1;
  for (const b of [0.55, -0.55, 1.0, -1.0, 2.3, -2.3, 3.1]) { const a = A.h + b * A.side, x = hx + Math.sin(a) * 3.3, z = hz + Math.cos(a) * 3.3, y = Math.max(g.py + 0.45, drawnHeight(x, z) + 0.5), s = solidSight(hx, hy, hz, x, y, z); if (s > bs + 0.1) { bs = s; best = [hx + (x - hx) * s, hy + (y - hy) * s, hz + (z - hz) * s]; } if (s >= 1) break; }
  camX = best[0]; camY = best[1]; camZ = best[2]; const c = Math.cos(A.h), s = Math.sin(A.h);
  camFX = hx + c * A.side * 0.4 - camX; camFY = hy - 0.05 - camY; camFZ = hz - s * A.side * 0.4 - camZ; const l = Math.hypot(camFX, camFY, camFZ) || 1; camFX /= l; camFY /= l; camFZ /= l;
  return true;
}

// ---- drawing: the shoe stand, the pair, the mark on the forehead, the scarf ----
const SHOE_C = [[0.23, 0.135, 0.07], [0.1, 0.1, 0.12], [0.55, 0.2, 0.15], [0.2, 0.3, 0.5], [0.6, 0.5, 0.35], [0.35, 0.18, 0.3]];
function shoePair(x, y, z, h, c, s) { const fx = Math.sin(h), fz = Math.cos(h); for (const e of [-0.065, 0.065]) { const px = x + fz * e * s, pz = z - fx * e * s; putSolid(px - fx * 0.09 * s, y + 0.035 * s, pz - fz * 0.09 * s, px + fx * 0.1 * s, y + 0.03 * s, pz + fz * 0.1 * s, 0.048 * s, 0.045 * s, 3, 0.75, 0, c[0], c[1], c[2], 0.15, 0); putSolid(px - fx * 0.09 * s, y + 0.03 * s, pz - fz * 0.09 * s, px - fx * 0.08 * s, y + 0.1 * s, pz - fz * 0.08 * s, 0.042 * s, 0.038 * s, 3, 1, 0, c[0] * 0.8, c[1] * 0.8, c[2] * 0.8, 0.15, 0); } }
function jootaRack(A, own) {
  const fx = Math.sin(A.h), fz = Math.cos(A.h), at = (a, d) => [A.x + fz * a + fx * d, A.z - fx * a + fz * d], wood = [0.46, 0.3, 0.17];
  const plate = (a, d, y, sx, sy, sz) => { const [x, z] = at(a, d); mdlDyn('plate', x, A.y + y + sy, z, A.h, 0, 0, wood, [sx, sy / 0.6, sz]); };
  for (let k = 0; k < 3; k++) plate(0, 0, 0.12 + k * 0.3, 0.4, 0.03, 1.1);
  for (const d of [-0.56, 0.56]) plate(0, d, 0, 0.42, 0.85, 0.04);
  let n = 0; for (let k = 0; k < 3; k++) for (const d of [-0.36, 0, 0.36]) { const [x, z] = at(0, d), mine = k === 1 && d === 0; if (mine ? own : true) shoePair(x, A.y + 0.15 + k * 0.3, z, A.h - A.side * Math.PI / 2, mine ? SHOE_C[0] : SHOE_C[1 + n % 5], mine ? 1 : 0.9); n++; }
}
// a point of the player's head (right, up from the neck joint, forward), in the world
function headAt(g, x, y, z) { hTurn(2, x, y, z); const a = HJ[3] + _hv[0], b = HJ[4] + _hv[1], c = HJ[5] + _hv[2], s = Math.sin(g.heading), k = Math.cos(g.heading); return [g.px + k * a + s * c, g.py + b, g.pz - s * a + k * c]; }
const MARK_C = { ash: [0.93, 0.92, 0.88], red: [0.85, 0.04, 0.06], orange: [0.97, 0.36, 0.05], sandal: [0.96, 0.8, 0.42] };
function writeAadar(g, time) {
  if (typeof mdlDyn !== 'function' || typeof HJ === 'undefined') return;
  if (JOOTA.at && !MD.in) { jootaRack(JOOTA.at, JOOTA.P ? JOOTA.t > 1.5 : JOOTA.out > 1.0 || (typeof uts !== 'undefined' && uts.bare)); }
  if (g.state !== 'walking' || (typeof eye !== 'undefined' && eye.now)) return;
  if (JOOTA.mark && !JOOTA.scarf) {
    const c = MARK_C[JOOTA.mark], dot = (x, y, z, rx, ry) => { const p = headAt(g, x, y, z); solidBall(p[0], p[1], p[2], rx, ry, rx, c[0], c[1], c[2], 0.15, 0.1); };
    if (JOOTA.mark === 'ash') for (let j = 0; j < 3; j++) for (let i = -2; i <= 2; i++) dot(i * 0.011, 0.195 + j * 0.011, 0.104 - Math.abs(i) * 0.0035 - j * 0.004, 0.0065, 0.0035);
    else if (JOOTA.mark === 'sandal') for (let j = 0; j < 4; j++) dot(0, 0.183 + j * 0.011, 0.108 - j * 0.003, 0.0065, 0.008);
    else for (let j = 0; j < 3; j++) dot(0, 0.183 + j * 0.011, 0.108 - j * 0.003, 0.008 - j * 0.0015, 0.008);
  }
  if (JOOTA.scarf) { const a = headAt(g, 0, 0.215, -0.024), b = headAt(g, 0, 0.14, -0.052); solidBall(a[0], a[1], a[2], 0.126, 0.112, 0.126, 0.95, 0.5, 0.08, 0.1, 0); solidBall(b[0], b[1], b[2], 0.116, 0.13, 0.116, 0.95, 0.5, 0.08, 0.1, 0);   // the rumal covers all the hair
     const t0 = headAt(g, 0, 0.14, -0.125), t1 = headAt(g, 0.02, -0.02, -0.15); putSolid(t0[0], t0[1], t0[2], t1[0], t1[1], t1[2], 0.04, 0.03, 4, 0.4, 0, 0.95, 0.5, 0.08, 0.1, 0); }
}
