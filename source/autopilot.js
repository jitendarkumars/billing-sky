// ---- autopilot: flies launch -> landing field for the scripted-flight test ----
// Deterministic given the same physics; produces input each step.
function autopilotStep(g, ap, dt) {
  const inp = { w: false, s: false, a: false, d: false, space: false };
  if (g.state === 'ground' || g.state === 'inflating') {
    inp.w = true;
    return inp;
  }
  if (g.state !== 'flying') { ap.done = true; return inp; }

  const dx = FIELD.x - g.px, dz = FIELD.z - g.pz;
  const dist = Math.sqrt(dx * dx + dz * dz);
  const agl = g.py - terrainHeight(g.px, g.pz);
  if (agl < 120 && g.pz < 600) { // safety only near the launch hill
    ap.phase = 'getaway';
    return inp;
  }
  const bearing = Math.atan2(dx, dz); // atan2(x,z) for heading convention
  let err = bearing - g.heading;
  while (err > Math.PI) err -= 2 * Math.PI;
  while (err < -Math.PI) err += 2 * Math.PI;

  // altitude above glide profile (GR 10 from current altitude to field elevation)
  // trim glide is ~6.6:1 over the ground into the valley breeze; plan with 5.5:1 plus a margin
  const glideAlt = terrainHeight(FIELD.x, FIELD.z) + 60 + dist / 5.5;
  const excess = (g.py - glideAlt) / 100; // hundreds of meters above profile
  ap.phase = dist > 900 ? 'cruise' : 'final';

  if (ap.phase === 'getaway') {
    // fly straight north, build speed first, descend only past the meadow edge
    if (agl < 60 && g.pz < 220) inp.w = true;
    else { inp.w = true; inp.space = true; }
    if (agl > 150 && g.pz > 400) ap.phase = 'cruise';
    return inp;
  }
  if (ap.phase === 'cruise' || ap.phase === 'final') {
    // glide toward the field; dump excess altitude with bar + big ears (no S-turn spirals)
    // turn control: pick a direction, keep it until roughly aligned (no antipode flicker)
    if (Math.abs(err) < 0.1) ap.turnDir = 0;
    else if (!ap.turnDir) ap.turnDir = err > 0 ? 1 : -1;
    // A decreases heading, D increases it
    if (ap.turnDir > 0 && err > 0.25) inp.d = true;
    if (ap.turnDir < 0 && err < -0.25) inp.a = true;
    // arrived high over the field: circle down inside it before the final glide
    const fieldAGL = g.py - terrainHeight(FIELD.x, FIELD.z);
    if (dist < 260 && fieldAGL > 70 && !ap.circled) { ap.circling = true; }
    if (ap.circling) {
      if (fieldAGL < 70 || dist > 330) { ap.circling = false; ap.circled = true; ap.turnDir = 0; }
      else { inp.a = false; inp.d = true; inp.w = false; inp.space = fieldAGL > 150; return inp; }
    }
    if (excess > 1.5) { inp.w = true; inp.space = true; }   // well high: big ears + bar
    else if (excess > 0.3) inp.w = true;                  // a little high: bar only
    if (ap.phase === 'final' && dist < 140 && agl < 60) {
      // over the field: kill the bar/ears and hold into wind for a soft touchdown
      if (excess < 0.1) { inp.w = false; inp.space = false; }
    }
    if (agl < 40) { inp.w = false; inp.space = false; }   // nobody lands on the bar or with big ears in
    if (agl < 15) { inp.a = false; inp.d = false; }      // wings level on short final: a low turn steepens the sink
    // flare: both brakes, all the way, and hold them. Letting go after the wing balloons up drops it in hard
    if (agl < 2.5) ap.flare = true;
    if (ap.flare) inp.s = true;
    return inp;
  }
}

function autopilotReset(ap) { ap.zig = 0; ap.flare = false; ap.phase = 'cruise'; ap.done = false; ap.turnDir = 0; ap.circling = false; ap.circled = false; }
