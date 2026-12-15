// ---- Varkala: soaring a sea cliff on the sea breeze, landing on the beach under it ----
// On a coast the land heats through the morning faster than the sea; by late morning air flows in off the sea (the sea
// breeze), onshore, strengthening into the afternoon and dying away around sunset. At night and early in the morning the
// land is the cooler one and a weak land breeze blows out to sea. Pilots soar a sea cliff in the onshore breeze: the face
// turns the wind upward (ridgeAir in physics.js does that from the terrain), and the lift band is low, a few times the
// cliff's height. In an offshore wind the cliff gives only sink in its lee. Varkala's cliff faces west over the Arabian
// Sea; its flying season is the dry winter (about mid-December to March), and the flying is done on the cliff band and
// the beach below. The breeze numbers are a game model of a typical clear winter day, not a forecast.
// DOM-free (runs in node for the tests); its events go out through bh.out ('coast:beach', 'coast:soar') ----
const COAST = { dir: 15 * Math.PI / 180,   // onshore from a little north of west (WNW): blowing toward the ESE
  soarGoal: 120, soarBand: 160 };        // two minutes on the cliff band, within 160 m of the ground
const coast = { on: false, hint: '', soar: 0, soarDone: false, prev: '', was: null, beachN: 0 };
// the coast site you are over, if any
function coastSite(x, z) { if (x >= -80000) return null; const S = SITES[siteIdx(x, z)]; return S.coast ? S : null; }
// the breeze at an hour of the day, m/s: onshore (+, the sea breeze) or offshore (-, the land breeze)
function seaBreezeAt(h) {
  h = ((h % 24) + 24) % 24;
  if (h >= 8.5 && h < 10.5) return -1.2 + 2 * smoothstep(8.5, 10.5, h);       // the land breeze dies, the sea breeze starts
  if (h >= 10.5 && h < 12.5) return 0.8 + 4.2 * smoothstep(10.5, 12.5, h);    // fills in through the late morning
  if (h >= 12.5 && h < 17) return 5 + 0.8 * Math.sin((h - 12.5) / 4.5 * Math.PI);   // the afternoon: 5 to 6 m/s
  if (h >= 17 && h < 19) return 5 * (1 - smoothstep(17, 19, h));              // dies away toward sunset
  if (h >= 19 && h < 20.5) return -1.2 * smoothstep(19, 20.5, h);             // and turns: the land breeze
  return -1.2;
}
// how far the tide line is from a point, along the onshore line (noise.js coastH): > 0 in the sea, 0 to -70 on the beach
function coastSx(S, x, z) { const lx = x - S.cx, lz = z - S.cz; return (S.p[5][3] < 0 ? -lx : lx) - S.p[2][1] - Math.sin(lz * 0.0004) * 200; }
// the lift in front of a sea cliff: the onshore wind is turned up by the face, strongest just in front of the edge, in a
// band about two cliff heights deep; it reaches a little way seaward and only a short way in over the top. An offshore
// wind gives gentle sink over the edge instead. Sets RIDGE (physics.js) and returns true near a coast's cliff
function coastLift(x, y, z, s) {
  const S = coastSite(x, z); if (!S) return false;
  const u = -coastSx(S, x, z) - COAST_BEACH;   // metres inland of the foot of the face (the face is 0 to COAST_FACE)
  if (u < -400 || u > 300) return false;       // far from the cliff: the ordinary slope model
  const lz = z - S.cz, tilt = Math.atan(0.08 * Math.cos(lz * 0.0004));   // the coast bends a little: its inland normal turns with it
  const nx = (S.p[5][3] < 0 ? 1 : -1) * Math.cos(tilt), nz = Math.sin(tilt) * (S.p[5][3] < 0 ? 1 : -1);
  const on = WIND.x * nx + WIND.z * nz, H = S.p[5][1], top = S.p[0][2];
  const a = u < 0 ? u / 90 : Math.max(0, u - COAST_FACE - 15) / 45, fu = Math.exp(-a * a);
  const fh = Math.exp(-Math.max(0, y - top) / (2 * H));
  RIDGE.up = on * fu; RIDGE.rotor = 0;
  RIDGE.lift = on > 0 ? Math.min(4, on * 0.45 * fu * fh) : on * 0.85 * fu * fh;
  return true;
}
function onBeach(x, z) { const S = coastSite(x, z); if (!S) return false; const sx = coastSx(S, x, z); return sx <= 0 && sx > -COAST_BEACH; }
function coastReset() { Object.assign(coast, { on: false, hint: '', soar: 0, soarDone: false, prev: '', was: null }); }
// every frame: the breeze over the coast (unless a lesson holds its own), the soaring clock, and a landing on the sand
function coastStep(g, dt, hour, held, r) {
  const S = coastSite(g.px, g.pz);
  coast.hint = '';
  if (!S) {
    if (coast.was) { WIND.x = coast.was.x; WIND.z = coast.was.z; coast.was = null; }   // back to the wind you had
    coast.on = false; coast.prev = g.state; return;
  }
  coast.on = true;
  const b = seaBreezeAt(hour);
  if (!held) {
    if (!coast.was) coast.was = { x: WIND.x, z: WIND.z };
    WIND.x = b * Math.cos(COAST.dir); WIND.z = -b * Math.sin(COAST.dir);
  }
  if (g.state === 'flying') {
    const agl = g.py - terrainHeight(g.px, g.pz), lift = RIDGE.lift;
    if (lift > 0.3 && agl < COAST.soarBand) {
      coast.soar += dt;
      if (!coast.soarDone && coast.soar >= COAST.soarGoal) {
        coast.soarDone = true; bh.out.push('coast:soar');
        if (r && typeof award === 'function') { award(r, 1500, '🌊 Soared the Varkala cliff for two minutes'); r.coins += 15; }
      }
    }
    const w = Math.abs(b).toFixed(1);
    if (b < 0) coast.hint = '🌊 Land breeze ' + w + ' m/s blowing out to sea: no lift on the cliff, sink behind it. The sea breeze sets in late morning';
    else if (b < 2.5) coast.hint = '🌊 Sea breeze only ' + w + ' m/s: too light to soar the cliff yet. It fills in toward midday';
    else if (lift > 0.3) coast.hint = '🌊 In the cliff lift +' + lift.toFixed(1) + ' m/s · sea breeze ' + w + ' m/s · beat along the edge, turn away from the cliff · ' + Math.floor(coast.soar) + ' s';
    else coast.hint = '🌊 Sea breeze ' + w + ' m/s onshore · fly out over the beach, just in front of the cliff edge: the face throws the wind up';
  }
  // a touchdown this frame (endless turns 'landed' into 'walking' before we look)
  if (coast.prev === 'flying' && (g.state === 'landed' || g.state === 'walking') && onBeach(g.px, g.pz) && !siteWater(g.px, g.pz)) {
    coast.beachN++; bh.out.push('coast:beach');
    if (r && typeof award === 'function') award(r, 600, '🏖️ Down on Papanasam beach, under the cliff');
  }
  coast.prev = g.state;
}
