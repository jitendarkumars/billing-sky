// ---- WGSL shader sources ----
// Lookup tables read by the shaders, appended to the dem buffer (game.js). They must not be arrays inside the shader: a
// var<private> or var array is copied for every pixel and vertex, and that alone took two thirds of the frame.
const WG_SITE = DEM.length, WG_ROUTE = WG_SITE + SITES.length * 24;
const WG_TAB = Float32Array.from([...SITES.flatMap(S => S.p.flat()),   // siteP: six vec4 per site
  ...ROUTE_FLOOR, ...ROUTE_WALL, ...ROUTE_HALF, ...ROUTE_DRY, ...EROUTE_FLOOR, ...EROUTE_WALL, ...EROUTE_HALF, ...EROUTE_DRY,   // routeLerp 0-3 west, 4-7 east
  ...ROUTE_Z, ...EROUTE_Z]);   // the z of each entry
const WG_CIRC = WG_SITE + WG_TAB.length;   // then the circuits' ground colours and roads (circTab in circuits.js)
const SHADER_COMMON = `
struct U {
  vp : mat4x4f,
  invVP : mat4x4f,
  camTime : vec4f,     // xyz cam pos, w time
  sun : vec4f,         // xyz sun dir (to sun), w how near trees and houses are drawn as models (m)
  fogD : vec4f,        // x density, y valleyFloor, z horizonHaze, w unused
  env : vec4f,         // x night, y cloud cover, z rain, w lightning flash
  season : vec4f,      // x monsoon green, y winter snow-line drop (m), z spring bloom, w dry heat
  space : vec4f,       // x how far into space (0..1), y camera height above the ground (m), z,w lat/lon of the world below
  moon : vec4f,        // xyz direction to the Moon (seen from orbit), w its angular radius (radians)
  camLo : vec4f,       // xyz what f32 rounds off the camera's position (clipRel takes it away again), w the near plane (m)
  land : array<vec4u, 2025>,   // the world's land, 720 x 360 bits (Natural Earth), written once at start
};
@group(0) @binding(0) var<uniform> u : U;
// the sun's shadows (shade.js): the scene's depth seen from the sun, twice, side by side in one picture: sharp close by, coarser far out
struct Shade {
  near : mat4x4f,      // from a point relative to the camera to the sun's picture
  far : mat4x4f,
  p : vec4f,           // x how dark (0: none), y and z metres to stand off a surface near and far, w taps to a side
  q : vec4f,           // xy one texel of the picture, z 1 by lamplight, indoors
};
@group(0) @binding(2) var<uniform> sh : Shade;
@group(0) @binding(3) var shTex : texture_depth_2d;
@group(0) @binding(4) var shSamp : sampler_comparison;
// how much of the sun reaches a point (from the camera) on a surface facing n: 1 all of it
fn sunlit(rel : vec3f, n : vec3f) -> f32 {
  if (sh.p.x < 0.01) { return 1.0; }
  var c = (sh.near * vec4f(rel + n * sh.p.y, 1.0)).xyz; var at = 0.25; var k = 1.0;
  if (max(abs(c.x), abs(c.y)) > 0.95) {
    c = (sh.far * vec4f(rel + n * sh.p.z, 1.0)).xyz; at = 0.75; k = 1.0 - smoothstep(0.75, 0.97, max(abs(c.x), abs(c.y)));
    if (k <= 0.0 || c.z > 1.0 || c.z < 0.0) { return 1.0; }
  }
  let uv = vec2f(at + c.x * 0.25, 0.5 - c.y * 0.5); var s = 0.0; let w = sh.p.w;
  for (var i = 0.0; i < w; i += 1.0) { for (var j = 0.0; j < w; j += 1.0) { s += textureSampleCompareLevel(shTex, shSamp, uv + (vec2f(i, j) - (w - 1.0) * 0.5) * sh.q.xy, c.z); } }
  return 1.0 - sh.p.x * k * (1.0 - s / (w * w));
}
// the light by the sun's height: golden when it is low, clear and nearly white when it is up
fn lowSun() -> f32 { return max(max(1.0 - smoothstep(0.12, 0.34, u.sun.y), smoothstep(0.0, 0.3, u.env.x)), sh.q.z); }
fn sunCol() -> vec3f { return mix(vec3f(1.04, 0.94, 0.80), vec3f(1.25, 1.03, 0.80), lowSun()); }

// to the screen from a point relative to the camera. The far sites are up to 185 km from the origin, where u.vp times a world
// point loses centimetres in f32 and nearby surfaces show through each other; offsets from the camera stay exact. Everything
// is drawn through here. Moving things are sent as offsets from u.camTime.xyz already (ORG in math.js), so they lose nothing.
// (u.camLo.w is the near plane: writeUniforms in game.js.)
fn clipRel(q : vec3f) -> vec4f {
  let r = q - u.camLo.xyz;
  let c = u.vp[0] * r.x + u.vp[1] * r.y + u.vp[2] * r.z;
  return vec4f(c.xy, c.z - u.camLo.w, c.w);
}
fn hash1(n : f32) -> f32 { return fract(sin(n) * 43758.5453123); }
fn ihash(ix : i32, iy : i32) -> f32 {
  var h = u32(ix) * 374761393u + u32(iy) * 668265263u;
  h = (h ^ (h >> 13u)) * 1274126177u;
  h = h ^ (h >> 16u);
  return f32(h) / 4294967296.0;
}
fn vnoise2(x : f32, y : f32) -> f32 {
  let ix = floor(x); let iy = floor(y);
  let fx = x - ix; let fy = y - iy;
  let ux = fx * fx * (3.0 - 2.0 * fx);
  let uy = fy * fy * (3.0 - 2.0 * fy);
  let i = i32(ix); let j = i32(iy);
  let a = ihash(i, j); let b = ihash(i + 1, j);
  let c = ihash(i, j + 1); let d = ihash(i + 1, j + 1);
  let ab = a + (b - a) * ux;
  let cd = c + (d - c) * ux;
  return ab + (cd - ab) * uy;
}
fn fbm2(x : f32, y : f32, oct : i32) -> f32 {
  var v = 0.0; var amp = 0.5; var s = 1.0;
  for (var i = 0; i < oct; i++) { v += amp * vnoise2(x * s, y * s); s *= 2.03; amp *= 0.5; }
  return v;
}
fn sstep(a : f32, b : f32, x : f32) -> f32 {
  let t = clamp((x - a) / (b - a), 0.0, 1.0);
  return t * t * (3.0 - 2.0 * t);
}
fn riverX(z : f32) -> f32 { return 820.0 + sin(z * 0.0035) * 220.0 + cos(z * 0.0011) * 140.0; }
fn routeLerp(which : i32, z : f32) -> f32 {
  let a = ${WG_ROUTE} + which * 7; let k = ${WG_ROUTE + 56} + select(0, 7, which >= 4);
  if (z <= dem[k]) { return dem[a]; }
  for (var i = 1; i < 7; i++) {
    let z1 = dem[k + i];
    if (z < z1) { let z0 = dem[k + i - 1]; let t = (z - z0) / (z1 - z0); return dem[a + i - 1] + (dem[a + i] - dem[a + i - 1]) * t; }
  }
  return dem[a + 6];
}
fn routeX(z : f32) -> f32 { let q = z - 9000.0; return 700.0 * sin(q * 0.00012) + 1100.0 * sin(q * 0.00004); }
fn eastX(z : f32) -> f32 { return 40000.0 + 900.0 * sin(z * 0.0001) + 600.0 * sin(z * 0.00027); }
fn routeRiverX(z : f32, e : i32) -> f32 {
  var c = routeX(z); if (e == 1) { c = eastX(z); }
  return c + sin(z * 0.003) * 140.0 + sin(z * 0.0011) * 90.0;
}
// the ground of a route: the real squares (valleys.js valMix) where they are, the made-up valley around and between them
fn corridorH(x : f32, z : f32, e : i32) -> f32 {
  let m = valMix(x, z, e);
  if (m.x >= 0.999) { return m.y / m.x; }
  return m.y + (1.0 - m.x) * corridorP(x, z, e);
}
fn corridorP(x : f32, z : f32, e : i32) -> f32 {
  var c = routeX(z); if (e == 1) { c = eastX(z); }
  let d = abs(x - c);
  let F = routeLerp(e * 4, z); let W = routeLerp(e * 4 + 1, z); let V = routeLerp(e * 4 + 2, z);
  let wk = sstep(V, V + 2600.0, d);
  var h = F;   // (here and below, noise with no weight is skipped: same ground, less work)
  if (wk < 1.0) { h += (fbm2(x * 0.0008, z * 0.0008, 3) - 0.5) * 120.0 * (1.0 - wk); }
  if (wk > 0.0) {
    h += W * wk * (0.6 + 0.8 * fbm2(x * 0.0005 + 1.7, z * 0.0005, 4));
    let rq = 2.0 * fbm2(x * 0.0021, z * 0.0021, 3) - 1.0; let rn = 1.0 - abs(rq);
    h += rn * rn * 420.0 * wk;
  }
  h += (fbm2(x * 0.004, z * 0.004, 3) - 0.5) * 40.0;
  h -= (1.0 - sstep(10.0, 40.0, abs(x - routeRiverX(z, e)))) * 8.0 * (1.0 - wk);
  return h;
}
fn siteP(i : i32) -> vec4f { let o = ${WG_SITE} + i * 4; return vec4f(dem[o], dem[o + 1], dem[o + 2], dem[o + 3]); }
fn siteIdx(x : f32, z : f32) -> i32 { return min(select(0, (i32(floor((-110000.0 - x) / 30000.0)) + 1) * 5, x < -110000.0) + clamp(i32(floor((z + 90000.0) / 30000.0)), 0, 4), ${SITES.length - 1}); }
// real ground (dem.js): header per site, then 160 x 160 posts of relief per site; Catmull-Rom between posts
@group(0) @binding(1) var<storage, read> dem : array<f32>;
fn demPost(o : i32, ix : i32, iz : i32) -> f32 { return dem[o + clamp(iz, 0, ${DEM_N - 1}) * ${DEM_N} + clamp(ix, 0, ${DEM_N - 1})]; }
fn crW(t : f32) -> vec4f { return vec4f(t * (-0.5 + t * (1.0 - 0.5 * t)), 1.0 + t * t * (-2.5 + 1.5 * t), t * (0.5 + t * (2.0 - 1.5 * t)), t * t * (-0.5 + 0.5 * t)); }
fn demRel(s : i32, lx : f32, lz : f32) -> f32 {
  let o = ${DEM_GRID} + s * ${DEM_N * DEM_N};
  let gx = clamp((lx + ${DEM_HALF}.0) / ${DEM_CELL.toFixed(6)}, 0.0, ${DEM_N - 1}.0); let gz = clamp((lz + ${DEM_HALF}.0) / ${DEM_CELL.toFixed(6)}, 0.0, ${DEM_N - 1}.0);
  let ix = i32(floor(gx)); let iz = i32(floor(gz));
  let wx = crW(gx - f32(ix)); let wz = crW(gz - f32(iz));
  var r = 0.0;
  for (var j = 0; j < 4; j++) {
    let zz = iz - 1 + j;
    r += dot(vec4f(demPost(o, ix - 1, zz), demPost(o, ix, zz), demPost(o, ix + 1, zz), demPost(o, ix + 2, zz)), wx) * wz[j];
  }
  return r;
}
fn demLand(s : i32, lx : f32, lz : f32, base : f32, proc : f32) -> f32 {
  let k = 1.0 - sstep(6600.0, 8200.0, max(abs(lx), abs(lz)));
  if (k <= 0.0) { return proc; }
  var r = demRel(s, lx, lz);
  let lowK = dem[s * ${DEM_HDR} + 2];
  if (lowK > 0.0 && r < 0.0) { r = max(r, -dem[s * ${DEM_HDR} + 1]) * lowK; }
  return (base + r + (proc - base) * 0.05) * k + proc * (1.0 - k);
}
fn demPads(s : i32, lx : f32, lz : f32, h0 : f32) -> f32 {
  var h = h0;
  for (var p = 0; p < ${DEM_PADS}; p++) {
    let o = s * ${DEM_HDR} + 8 + p * 8;
    let hx = dem[o + 2];
    if (hx <= 0.0) { continue; }
    let d = max(abs(lx - dem[o]) - hx, abs(lz - dem[o + 1]) - dem[o + 3]);
    if (d < 160.0) { let k = 1.0 - sstep(0.0, 160.0, d); h = h * (1.0 - k) + dem[o + 4] * k; }
  }
  return h;
}
fn demWaterD(s : i32, lx : f32, lz : f32, kp : f32) -> f32 {
  if (dem[s * ${DEM_HDR} + 3] <= 0.0) { return 1e5; }
  let k = 1.0 - sstep(6600.0, 8200.0, max(abs(lx), abs(lz)));
  if (k <= 0.0) { return 1e5; }
  let o = ${DEM_WAT} + s * ${DEM_N * DEM_N};
  let gx = clamp((lx + ${DEM_HALF}.0) / ${DEM_CELL.toFixed(6)}, 0.0, ${DEM_N - 1}.0 - 0.001); let gz = clamp((lz + ${DEM_HALF}.0) / ${DEM_CELL.toFixed(6)}, 0.0, ${DEM_N - 1}.0 - 0.001);
  let ix = i32(floor(gx)); let iz = i32(floor(gz)); let tx = gx - f32(ix); let tz = gz - f32(iz); let a = o + iz * ${DEM_N} + ix;
  let d = mix(mix(dem[a], dem[a + 1], tx), mix(dem[a + ${DEM_N}], dem[a + ${DEM_N} + 1], tx), tz);
  return d - 18.0 + (1.0 - k) * 3000.0 + kp * 400.0;
}
// ---- the real squares of the Himalayan routes (valleys.js): header, then relief, water distance and traced river per square ----
fn valHd(i : i32, k : i32) -> f32 { return dem[${VAL_O} + i * ${VAL_HDR} + k]; }
fn valW(i : i32, x : f32, z : f32) -> f32 {
  let H = valHd(i, 2); let ax = abs(x - valHd(i, 0)); let az = abs(z - valHd(i, 1));
  if (ax >= H || az >= H) { return 0.0; }
  return (1.0 - sstep(H - ${VAL_FADE}.0, H, ax)) * (1.0 - sstep(H - ${VAL_FADE}.0, H, az));
}
fn valPost(o : i32, ix : i32, iz : i32) -> f32 { return dem[o + clamp(iz, 0, ${VAL_N - 1}) * ${VAL_N} + clamp(ix, 0, ${VAL_N - 1})]; }
fn valRel(i : i32, lx : f32, lz : f32) -> f32 {
  let o = ${VAL_GRID} + i * ${VAL_SZ}; let H = valHd(i, 2); let c = valHd(i, 3);
  let gx = clamp((lx + H) / c, 0.0, ${VAL_N - 1}.0); let gz = clamp((lz + H) / c, 0.0, ${VAL_N - 1}.0);
  let ix = i32(floor(gx)); let iz = i32(floor(gz));
  let wx = crW(gx - f32(ix)); let wz = crW(gz - f32(iz));
  var r = 0.0;
  for (var j = 0; j < 4; j++) {
    let zz = iz - 1 + j;
    r += dot(vec4f(valPost(o, ix - 1, zz), valPost(o, ix, zz), valPost(o, ix + 1, zz), valPost(o, ix + 2, zz)), wx) * wz[j];
  }
  return r;
}
fn valWatD(i : i32, lx : f32, lz : f32) -> f32 {
  if (valHd(i, 4) <= 0.0) { return 1e5; }
  let o = ${VAL_GRID} + i * ${VAL_SZ} + ${VAL_N * VAL_N}; let H = valHd(i, 2); let c = valHd(i, 3);
  let gx = clamp((lx + H) / c, 0.0, ${VAL_N - 1}.0 - 0.001); let gz = clamp((lz + H) / c, 0.0, ${VAL_N - 1}.0 - 0.001);
  let ix = i32(floor(gx)); let iz = i32(floor(gz)); let tx = gx - f32(ix); let tz = gz - f32(iz); let a = o + iz * ${VAL_N} + ix;
  return mix(mix(dem[a], dem[a + 1], tx), mix(dem[a + ${VAL_N}], dem[a + ${VAL_N} + 1], tx), tz) - 12.0;
}
fn valRiver(i : i32, lz : f32) -> f32 {
  if (valHd(i, 5) <= 0.0) { return 1e5; }
  let o = ${VAL_GRID} + i * ${VAL_SZ} + ${2 * VAL_N * VAL_N};
  let f = clamp((lz + valHd(i, 2)) / (valHd(i, 3) * 0.5), 0.0, ${VAL_RN - 1}.0 - 0.001); let k = i32(floor(f)); let t = f - f32(k);
  let a = dem[o + k]; let b = dem[o + k + 1];
  if (a > 9e4 || b > 9e4) { return 1e5; }
  return a + (b - a) * t;
}
fn valHeight(i : i32, x : f32, z : f32) -> f32 {
  let lx = x - valHd(i, 0); let lz = z - valHd(i, 1); let wd = valWatD(i, lx, lz);
  var h = valRel(i, lx, lz);
  let dk = sstep(20.0, 160.0, wd);
  if (dk > 0.0) { h += (fbm2(x * 0.004, z * 0.004, 3) - 0.5) * 12.0 * dk; }
  h -= 2.5 * (1.0 - sstep(-10.0, 30.0, wd));
  let rx = valRiver(i, lz);
  if (rx < 9e4) { h -= 3.0 * (1.0 - sstep(6.0, 22.0, abs(lx - rx))); }
  for (var p = 0; p < ${VAL_PADS}; p++) {
    let hx = valHd(i, 10 + p * 5);
    if (hx <= 0.0) { continue; }
    let d = max(abs(lx - valHd(i, 8 + p * 5)) - hx, abs(lz - valHd(i, 9 + p * 5)) - valHd(i, 11 + p * 5));
    if (d < 160.0) { let k = 1.0 - sstep(0.0, 160.0, d); h = h * (1.0 - k) + valHd(i, 12 + p * 5) * k; }
  }
  return h;
}
// x: how much of (x, z) on route e is real ground, y: that ground, weighted
fn valMix(x : f32, z : f32, e : i32) -> vec2f {
  var m = vec2f(0.0);
  for (var i = 0; i < ${VALS.length}; i++) {
    if (i32(valHd(i, 6)) != e) { continue; }
    let w = valW(i, x, z);
    if (w > 0.0) { m += vec2f(w, w * valHeight(i, x, z)); }
  }
  return m;
}
// x: metres to the nearest real water (< 0 in it), y: how much of the spot is real ground
fn valWater(x : f32, z : f32, e : i32) -> vec2f {
  var d = 1e5; var wt = 0.0;
  for (var i = 0; i < ${VALS.length}; i++) {
    if (i32(valHd(i, 6)) != e) { continue; }
    let w = valW(i, x, z);
    if (w <= 0.0) { continue; }
    wt += w;
    if (w < 0.5) { continue; }
    let lx = x - valHd(i, 0); let lz = z - valHd(i, 1); let rx = valRiver(i, lz);
    d = min(d, valWatD(i, lx, lz));
    if (rx < 9e4) { d = min(d, abs(lx - rx) - 7.0); }
  }
  return vec2f(d, wt);
}
fn siteH(x : f32, z : f32) -> f32 {
  let o = siteIdx(x, z) * 6;
  let P0 = siteP(o); let P1 = siteP(o + 1); let P2 = siteP(o + 2); let P5 = siteP(o + 5);
  let lx = x - P0.x; let lz = z - P0.y; let base = P0.z; let wl = base - 6.0;
  var h = base + P1.x * (fbm2(x * P1.y, z * P1.y, 4) - 0.45) * 2.0;
  if (P1.z > 0.0) { h += P1.z * sstep(0.52, 0.58, fbm2(x * 0.0006 + 5.0, z * 0.0006, 3)); }
  if (P5.x < ${NONE}.0) { h += P5.y * sstep(P5.x, P5.x - 35.0, lx); }
  let si = o / 6; let demOn = dem[si * ${DEM_HDR}] > 0.0;
  if (demOn) { h = demLand(si, lx, lz, base, h); }
  let pd = sqrt(lx * lx + lz * lz); let kp = 1.0 - sstep(P2.w, P2.w * 2.2, pd);
  h = h * (1.0 - kp) + base * kp;
  if (demOn) {
    h = demPads(si, lx, lz, h);
    let wr = demWaterD(si, lx, lz, kp);
    if (wr < 1e4) { h -= 2.5 * (1.0 - sstep(-10.0, 30.0, wr)); }
  }
  if (P2.x > 0.0) {
    let dr = abs(lx - (P1.w + sin(lz * 0.0006) * 300.0));
    var c = wl; if (dr >= P2.x) { let t = sstep(P2.x, P2.x + 180.0, dr); c = h * t + (wl + 1.5) * (1.0 - t); }
    var fw = 1.0; if (demOn) { fw = (1.0 - sstep(8.0, 20.0, abs(h - base))) * (1.0 - sstep(1800.0, 2600.0, abs(lz))); }
    h = h * (1.0 - fw) + c * fw;
  }
  if (P2.y < ${NONE}.0) {
    let sx = select(lx, -lx, P5.w < 0.0) - P2.y - sin(lz * 0.0004) * 200.0;
    if (P5.w < 0.0) {   // a cliff coast (noise.js coastH): beach, then the cliff face, then the land on top
      let ws = base - P5.y;
      if (sx > 0.0) { h = ws; }
      else if (sx > -${COAST_BEACH}.0) { h = ws + 1.2 - 1.3 * sx / ${COAST_BEACH}.0; }
      else { let t = sstep(-${COAST_BEACH + COAST_FACE}.0, -${COAST_BEACH}.0, sx); h = h * (1.0 - t) + (ws + 2.5) * t; }
    } else if (sx > 0.0) { h = wl; } else { let t = sstep(-250.0, 0.0, sx); h = h * (1.0 - t) + (wl + 1.0) * t; }
  }
  if (P2.z > 0.0 && pd < P2.z + P2.x) { if (pd < P2.z) { h = wl + 3.0 + select(40.0, P5.z, P5.z > 0.0) * sstep(P2.z, P2.z * 0.35, pd); } else { h = wl; } }
  let isl = i32(dem[si * ${DEM_HDR} + 4]);   // made islands (circuits.js)
  for (var k = 0; k < isl; k++) { let io = si * ${DEM_HDR} + ${DEM_ISLE} + k * 4; let t = 1.0 - sstep(dem[io + 2], dem[io + 2] + ${ISLE_SIDE}.0, length(vec2f(lx - dem[io], lz - dem[io + 1]))); h = max(h, h * (1.0 - t) + dem[io + 3] * t); }
  return h;
}
fn kashiGX(z : f32) -> f32 { return -60000.0 + 400.0 + 0.00004 * z * z; }
fn kashiH(x : f32, z : f32) -> f32 {
  let d = x - kashiGX(z); let W = 1400.0; let hw = 260.0;
  if (abs(d) < hw) { return W; }
  let plain = W + 9.0 + (fbm2(x * 0.0009, z * 0.0009, 3) - 0.5) * 8.0;
  if (d < 0.0) { let t = sstep(-hw, -hw - 70.0, d); return W + t * 16.0 + (plain - W - 9.0) * sstep(-hw - 300.0, -hw - 1500.0, d); }
  return W + 0.5 + sstep(hw, hw + 900.0, d) * (plain - W - 0.5);
}
fn terrainH(x : f32, z : f32) -> f32 {
  // (each of these big functions is called from one place only, here and below: phone drivers copy a function out in full at
  // every call, and the ground shader grew so long that they ran out of time building it)
  if (x < -80000.0) { return siteH(x, z); }
  var kk = 0.0; var kv = 0.0;
  if (x < -20000.0) {
    let k = sstep(-20000.0, -30000.0, x);
    let kh = kashiH(x, z); if (k >= 1.0) { return kh; }
    kk = k; kv = kh;
  }
  let h = terrainHH(x, z);
  return select(h, h * (1.0 - kk) + kv * kk, kk > 0.0);
}
fn launchSpur(x : f32, z : f32, h : f32, detail : f32) -> f32 {   // noise.js launchSpur
  let a = z - 40.0; let b = abs(x);
  var top = 2400.0 - 0.3 * max(0.0, -a - 450.0);
  if (a > 0.0) {
    top = 2400.0 - 0.3 * a - 0.25 * (a - 90.0 * (1.0 - exp(-a / 90.0)));
    if (a > 250.0) { top -= 0.3 * ((a - 250.0) - 300.0 * (1.0 - exp(-(a - 250.0) / 300.0))); }
  }
  let cb = max(0.0, b - 150.0); let dl = length(vec2f(x, a));
  let sp = top - 0.7 * (cb - 80.0 * (1.0 - exp(-cb / 80.0))) + detail * 25.0 * sstep(80.0, 400.0, dl);
  let k = 60.0; let m = max(k - abs(sp - h), 0.0) / k;
  return max(h, sp) + m * m * k / 4.0;
}
fn terrainHH(x : f32, z : f32) -> f32 {
  let east = x > 20000.0; var cor = 0.0;
  if (east || z > 9500.0) { cor = corridorH(x, z, select(0, 1, east)); if (east || z > 13500.0) { return cor; } }
  let dd = (z - 11500.0) / 2800.0;
  let colX = (x - 300.0) / 2200.0;
  var dhaul = 0.0;   // past 20 the exponentials are under a hundredth of a millimetre, less than f32 can hold at this height
  if (dd * dd < 20.0) { dhaul = 3200.0 * exp(-dd * dd) * (0.75 + 0.5 * fbm2(x * 0.0006, 7.3, 3)) * (1.0 - 0.6 * exp(-colX * colX)); }
  let rg = (z + 600.0) / 750.0; // crest south of launch: ground falls away north
  var ridge = 0.0; if (rg * rg < 20.0) { ridge = exp(-rg * rg) * (0.85 + 0.3 * fbm2(x * 0.0009, 3.7, 3)); }
  var h = 1400.0 + dhaul + 1050.0 * ridge;
  let side = sstep(2300.0, 5200.0, abs(x - 200.0)) * sstep(-1500.0, 1200.0, z);
  if (side > 0.0) { h += side * (620.0 + 380.0 * fbm2(x * 0.0007 + 2.1, z * 0.0007, 3)); }
  let detail = (fbm2(x * 0.0016, z * 0.0016, 5) - 0.5) * 2.0;
  h += detail * (20.0 + 70.0 * ridge + 180.0 * dhaul / 3200.0);
  let face = sstep(-300.0, 300.0, z) * (1.0 - sstep(2000.0, 3300.0, z));
  let spurK = min(1.0, face + side * 0.45);
  if (spurK > 0.0) {
    let rq = 2.0 * fbm2(x * 0.0030, z * 0.0011, 2) - 1.0;
    let rn = 1.0 - sqrt(rq * rq + 0.02);
    h += (rn - 0.5) * 95.0 * spurK;
  }
  if (z > 800.0) { h += (fbm2(x * 0.0011 + 8.0, z * 0.0011, 3) - 0.42) * 90.0 * (1.0 - ridge) * sstep(800.0, 1800.0, z); }
  let dr = abs(x - riverX(z));
  h -= (1.0 - sstep(10.0, 45.0, dr)) * 10.0 * sstep(600.0, 1800.0, z);
  h = launchSpur(x, z, h, detail);
  if (z < -1800.0) {
    let k = sstep(-1800.0, -3200.0, z);
    h = h * (1.0 - k) + (1400.0 + 60.0 * fbm2(x * 0.0008, z * 0.0008, 3)) * k;
  }
  let dl = length(vec2f(x - 0.0, z - 40.0));
  let kl = (1.0 - sstep(60.0, 240.0, dl)) * (1.0 - sstep(50.0, 100.0, z));
  h = h * (1.0 - kl) + (2400.0 - 0.3 * max(0.0, z - 40.0)) * kl;
  let df = length(vec2f(x - 150.0, z - 4500.0));
  let kf = 1.0 - sstep(120.0, 320.0, df);
  h = h * (1.0 - kf) + 1400.0 * kf;
  if (z > 9500.0) { let kc = sstep(9500.0, 13500.0, z); h = h * (1.0 - kc) + cor * kc; }
  return h;
}
fn terrainN(x : f32, z : f32) -> vec3f {
  let e = 6.0; var hx = 0.0; var hz = 0.0;
  for (var i = 0; i < 4; i++) {   // east, west, north, south
    let s = select(-1.0, 1.0, (i & 1) == 0); let ax = select(0.0, s * e, i < 2); let az = select(s * e, 0.0, i < 2);
    let h = terrainH(x + ax, z + az) * s; if (i < 2) { hx += h; } else { hz += h; }
  }
  return normalize(vec3f(-hx / (2.0 * e), 1.0, -hz / (2.0 * e)));
}
fn applyFog(col : vec3f, dist : f32, h : f32) -> vec3f {
  let sun = u.sun.xyz;
  let gold = lowSun();
  let haze = mix(mix(vec3f(0.68, 0.84, 1.02), vec3f(0.85, 0.72, 0.58), gold), vec3f(0.15, 0.20, 0.25), u.env.x);   // after dark the air is blue, not gold
  let d = dist * u.fogD.x;
  let valleyPool = clamp(1.0 - (h - u.fogD.y) / 150.0, 0.0, 1.0) * 0.18 * min(dist / 3000.0, 1.0);
  let f = 1.0 - exp(-d * d - valleyPool);
  let glow = pow(max(dot(normalize(vec3f(dist, h * 0.1, dist * 0.3)), sun), 0.0), 4.0);
  return mix(col, haze + mix(vec3f(0.22, 0.17, 0.08), vec3f(0.5, 0.25, 0.0), gold) * glow * (1.0 - u.env.x), clamp(f, 0.0, 1.0));
}
`;

const SKY_SHADER = SHADER_COMMON + `
struct VSOut { @builtin(position) pos : vec4f, @location(0) dir : vec3f };
@vertex fn vs(@builtin(vertex_index) vi : u32) -> VSOut {
  var p = array<vec2f, 3>(vec2f(-1.0, -1.0), vec2f(3.0, -1.0), vec2f(-1.0, 3.0));
  var o : VSOut;
  let w = u.invVP * vec4f(p[vi], 0.9999, 1.0);
  o.pos = vec4f(p[vi], 1.0, 1.0);   // at the very back: drawn after the ground, so only where there is sky
  o.dir = w.xyz / w.w - u.camTime.xyz;
  return o;
}
fn cloudFBM(p : vec2f) -> f32 {
  var v = 0.0; var amp = 0.5; var s = 1.0;
  for (var i = 0; i < 5; i++) { v += amp * vnoise2(p.x * s, p.y * s); s *= 2.1; amp *= 0.5; }
  return v;
}
@fragment fn fs(in : VSOut) -> @location(0) vec4f {
  let dir = normalize(in.dir);
  let sun = normalize(u.sun.xyz);
  let sd = max(dot(dir, sun), 0.0);
  let horiz = exp(-max(dir.y, 0.0) * 3.0);
  let gold = lowSun(); let up = max(dir.y, 0.0);
  let day = mix(mix(vec3f(0.26, 0.58, 1.12), vec3f(0.74, 0.96, 1.18), horiz * horiz), vec3f(0.11, 0.32, 0.82), min(up * 1.3, 1.0));
  let eve = mix(mix(vec3f(0.25, 0.32, 0.48), vec3f(0.75, 0.55, 0.38), horiz), vec3f(0.10, 0.16, 0.34), up * 1.6);
  var col = mix(day, eve, gold);
  // after dark: deep blue overhead, a little lighter at the horizon
  let nt = u.env.x * (1.0 - u.space.x);
  col = mix(col, mix(vec3f(0.17, 0.24, 0.30), vec3f(0.03, 0.045, 0.075), sqrt(max(dir.y, 0.0))), nt * 0.95);
  // sun disk + glow
  col += (mix(vec3f(1.0, 0.92, 0.76), vec3f(1.0, 0.75, 0.42), gold) * pow(sd, 900.0) * 8.0 + mix(vec3f(0.40, 0.36, 0.28), vec3f(1.0, 0.55, 0.20), gold) * pow(sd, 18.0) * 0.55 + mix(vec3f(0.22, 0.20, 0.16), vec3f(1.0, 0.40, 0.12), gold) * pow(sd, 3.0) * 0.18) * (1.0 - nt);
  if (nt > 0.3 && dir.y > 0.03) {
    let t = u.camTime.w; let clear = (1.0 - u.env.y) * (1.0 - u.env.z);
    // northern lights over Kashmir and Ladakh: curtains on a wandering line high in the north, green at the hem and rose above
    if (u.space.z > 32.5) {
      var au = vec3f(0.0); let q = dir.xz / dir.y; let jit = fract(sin(dot(dir.xz, vec2f(1297.1, 783.3))) * 4375.85);
      for (var i = 0; i < 16; i++) {
        let f = (f32(i) + jit) / 16.0; let p = q * (1.0 + f * 1.6);
        let off = p.y - 1.9 - 1.1 * sin(p.x * 0.35 + t * 0.03) - 0.4 * sin(p.x * 1.0 - t * 0.05);
        let ray = 0.3 + 0.7 * pow(0.5 + 0.5 * sin(p.x * 6.0 + sin(p.x * 2.0) * 3.0 + t * 0.2), 2.0);
        au += mix(vec3f(0.12, 1.0, 0.5), vec3f(1.0, 0.28, 0.55), f) * exp(-off * off * 6.0) * ray * smoothstep(0.0, 0.1, f) * exp(-f * 2.6) * exp(-length(p) * 0.09);
      }
      col += au * 0.34 * nt * clear * smoothstep(0.03, 0.16, dir.y);
    }
    // a shooting star every dozen seconds or so
    let sn = floor(t / 13.0); let sa = (t - sn * 13.0) / 0.9;
    if (sa < 1.0) {
      let az = fract(sin(sn * 91.7) * 4375.5) * 6.2832; let el = 0.45 + 0.4 * fract(sin(sn * 37.3) * 2143.1);
      let a0 = vec3f(cos(az) * cos(el), sin(el), sin(az) * cos(el)); let go = normalize(vec3f(-sin(az), -0.4, cos(az)));
      let rel = dir - normalize(a0 + go * (sa - 0.5) * 0.5); let al = dot(rel, go); let cr = length(rel - go * al);
      col += vec3f(1.6, 1.8, 2.2) * smoothstep(0.0022, 0.0, cr) * smoothstep(-0.1, 0.0, al) * step(al, 0.0) * sin(3.1416 * sa) * clear * 2.0;
    }
  }
  // night: stars and a moon (the post grade darkens the sky; these are bright enough to survive it)
  if (u.env.x > 0.01 && dir.y > 0.0) {
    let sp = dir * 420.0; let cell = floor(sp); let hsh = fract(sin(dot(cell, vec3f(12.99, 78.23, 37.71))) * 43758.55);
    let f = fract(sp) - 0.5;
    // the Milky Way: faint light along the galactic plane, its bright core low in the south and a dark dust lane down
    // its middle. Thick or lit air hides most of it; over the high, dry, dark sites (real ground above about 3.5 km:
    // Spiti, Ladakh) it is bright, and crowded with more stars
    var dark = 0.3;
    if (u.camTime.x < -80000.0) { let so = siteIdx(u.camTime.x, u.camTime.z) * 6; let Q = siteP(so); dark = 0.3 + 0.7 * sstep(2000.0, 3500.0, Q.z - Q.w); }
    let mwD = dot(dir, vec3f(0.5615, -0.7629, -0.3204));
    let mwC = dot(dir, vec3f(0.0, 0.3872, -0.9220)); let mwE = dot(dir, vec3f(0.8275, 0.5177, 0.2174));   // along the plane: toward the core, across
    let band = exp(-mwD * mwD / 0.012);
    let core = exp(-(1.0 - mwC) * 4.0);
    let rift = 1.0 - 0.6 * exp(-pow((mwD - 0.006) / 0.02, 2.0)) * (0.3 + 0.7 * core);
    let mott = 0.4 + 1.1 * fbm2(mwC * 4.0 + mwD * 5.0 + 11.0, mwE * 4.0 - mwD * 5.0, 4);   // seamless: noise on the direction, not an angle
    let mw = band * (0.25 + 1.2 * core) * rift * mott;
    col += vec3f(0.80, 0.80, 0.92) * mw * 0.7 * dark * u.env.x * (1.0 - u.env.y) * (1.0 - u.env.z) * min(1.0, dir.y * 5.0);
    let thr = 0.985 - 0.004 * band * dark;
    let star = select(0.0, smoothstep(0.12, 0.0, length(f)) * (hsh - thr) * 260.0, hsh > thr);
    let twinkle = 0.75 + 0.25 * sin(u.camTime.w * 3.0 + hsh * 60.0);
    col += vec3f(0.9, 0.95, 1.1) * star * twinkle * u.env.x * (1.0 - u.env.y) * min(1.0, dir.y * 6.0) * 6.0;
    col += (vec3f(0.95, 0.97, 1.05) * smoothstep(0.99972, 0.99980, sd) * 4.0 + vec3f(0.55, 0.7, 1.0) * (pow(sd, 1200.0) * 0.8 + pow(sd, 60.0) * 0.16)) * u.env.x * (1.0 - u.env.y * 0.8);   // the moon and its halo
  }
  col *= 1.0 - u.env.y * 0.35;
  // clouds at cloudbase ~3000m: intersect ray with plane
  if (dir.y > 0.015) {
    let t = (3000.0 - u.camTime.y) / dir.y;
    if (t > 0.0 && t < 90000.0) {
      let p = u.camTime.xz + dir.xz * t;
      let den = cloudFBM(p * 0.00022 + vec2f(u.camTime.w * 0.004, 0.0));
      let cov = u.env.y;
      let shape = smoothstep(0.52 - cov * 0.42, 0.78 - cov * 0.4, den);
      let lit = smoothstep(0.52, 0.95, den) * (1.0 - cov * 0.7);
      let cc = mix(mix(vec3f(0.60, 0.67, 0.78), vec3f(0.45, 0.38, 0.42), gold) * (1.0 - cov * 0.4), mix(vec3f(1.32, 1.31, 1.28), vec3f(1.05, 0.82, 0.6), gold), lit) * mix(vec3f(1.0), vec3f(0.16, 0.24, 0.38), nt);
      let fade = 1.0 - exp(-t * 0.00003);
      col = mix(col, cc, shape * fade * 0.92);
    }
  }
  // haze band
  col = mix(col, mix(mix(vec3f(0.80, 0.95, 1.10), vec3f(0.88, 0.68, 0.45), gold), vec3f(0.17, 0.23, 0.29), nt), exp(-abs(dir.y) * 9.0) * 0.6);
  if (u.space.x > 0.0) { col = mix(col, spaceView(dir, sun), u.space.x); }
  return vec4f(col, 1.0);
}
// ---- from space: black sky and stars, the Earth below with India's coasts, clouds, night lights and a thin blue rim ----
// land (1) or sea (0) at a latitude/longitude, India and its neighbours roughly drawn
// land (1) or sea (0) from the Natural Earth bitmap: bilinear between the four nearest 0.5-degree cells, then a
// noise-wobbled threshold so the coast reads as a natural line rather than cell steps
fn landBit(c : i32, r : i32) -> f32 {
  let i = u32(clamp(r, 0, 359) * 720 + ((c % 720) + 720) % 720);
  let w = u.land[i >> 7u][(i >> 5u) & 3u];
  return f32((w >> (i & 31u)) & 1u);
}
fn landAt(lat : f32, lon : f32) -> f32 {
  let x = (lon + 180.0) * 2.0 - 0.5; let y = (90.0 - lat) * 2.0 - 0.5;
  let c = i32(floor(x)); let r = i32(floor(y)); let fx = x - floor(x); let fy = y - floor(y);
  let v = mix(mix(landBit(c, r), landBit(c + 1, r), fx), mix(landBit(c, r + 1), landBit(c + 1, r + 1), fx), fy);
  let wob = (vnoise2(lat * 4.0, lon * 4.0) - 0.5) * 0.35;
  return smoothstep(0.42, 0.58, v + wob);
}
// clouds over the globe: rotated, warped octaves so the noise grid never shows as squares; small octaves fade from far away
fn cloudLL(lat : f32, lon : f32, t : f32, cs : f32, fine : f32) -> f32 {
  var p = vec2f(lon * 0.88 + lat * 0.47, lat * 0.88 - lon * 0.47) * 0.9 * cs + vec2f(t * 0.002, 0.0);
  let w = vec2f(vnoise2(p.x * 0.7 + 5.2, p.y * 0.7), vnoise2(p.x * 0.7, p.y * 0.7 + 9.1)) - 0.5;
  p += w * 1.6;
  var v = vnoise2(p.x, p.y) * 0.55;
  let q = vec2f(p.x * 0.6 - p.y * 0.8, p.x * 0.8 + p.y * 0.6) * 2.9 + vec2f(0.0, -t * 0.003);
  v += mix(0.15, vnoise2(q.x, q.y), 0.5 + 0.5 * smoothstep(0.0, 0.5, fine)) * 0.3;
  let r = vec2f(q.x * 0.6 - q.y * 0.8, q.x * 0.8 + q.y * 0.6) * 2.9;
  v += mix(0.075, vnoise2(r.x, r.y) * 0.15, fine);
  return v;
}
// 1 inside a lat/lon box (lat0, lon0, lat1, lon1), fading out over e degrees
fn fn_box(lat : f32, lon : f32, b : vec4f, e : f32) -> f32 {
  return smoothstep(b.x - e, b.x + e, lat) * smoothstep(b.z + e, b.z - e, lat) * smoothstep(b.y - e, b.y + e, lon) * smoothstep(b.w + e, b.w - e, lon);
}
// one crater per cell at scale s: a dark bowl, a bright rim, now and then none (returns a brightness factor)
fn crater(p : vec2f, s : f32) -> f32 {
  let c = floor(p / s); let h = fract(sin(dot(c, vec2f(127.1, 311.7))) * 43758.55);
  if (h < 0.62) { return 1.0; }
  let o = (vec2f(fract(h * 13.7), fract(h * 71.3)) - 0.5) * 0.4 + 0.5;
  let r = (0.12 + 0.26 * fract(h * 5.3)) * s;
  let d = length(p - (c + o) * s) / r;
  let sh = clamp((p.x - (c.x + o.x) * s) / r, -1.0, 1.0);   // the sun from one side: one wall of the bowl in shadow, the other lit
  return 1.0 - (0.18 + 0.14 * sh) * (1.0 - smoothstep(0.5, 0.95, d)) + 0.18 * smoothstep(0.75, 1.0, d) * (1.0 - smoothstep(1.0, 1.5, d));
}
// the Moon as the ground below: grey regolith, dark maria, craters at every scale down to a few metres, no air
fn moonGround(dir : vec3f, sun : vec3f, sky : vec3f) -> vec3f {
  let R = 1737400.0; let H = max(u.space.y, 2.0);
  let b = (R + H) * dir.y; let c = H * (2.0 * R + H); let disc = b * b - c;
  if (!(disc > 0.0 && b < 0.0)) { return sky; }
  let t = -b - sqrt(disc);
  let o = vec3f(0.0, R + H, 0.0); let n = normalize(o + dir * t);
  let p = vec2f(o.x + dir.x * t, o.z + dir.z * t);   // metres across the surface from below the camera
  let fw = t * 0.002;                                   // roughly a pixel's size there: finer craters fade out
  var alb = 0.55 + 0.1 * vnoise2(p.x * 0.00002 + 5.0, p.y * 0.00002);
  alb *= 1.0 - 0.35 * smoothstep(0.5, 0.65, vnoise2(p.x * 0.000006, p.y * 0.000006));   // maria
  var k = crater(p, 30000.0) * crater(p + 7000.0, 9000.0);
  k *= mix(crater(p, 1800.0), 1.0, smoothstep(60.0, 300.0, fw));
  k *= mix(crater(p + 300.0, 400.0), 1.0, smoothstep(12.0, 60.0, fw));
  k *= mix(crater(p + 50.0, 60.0), 1.0, smoothstep(2.0, 10.0, fw));
  k *= mix(crater(p + 9.0, 9.0), 1.0, smoothstep(0.3, 1.5, fw));
  alb *= k;
  alb += 0.05 * mix(vnoise2(p.x * 1.3, p.y * 1.3) - 0.5, 0.0, smoothstep(0.2, 1.0, fw));   // dust grain
  let l = 0.12 + 1.1 * max(dot(n, sun) + 0.3, 0.0);
  return vec3f(0.62, 0.61, 0.59) * alb * l;
}
fn spaceView(dir : vec3f, sun : vec3f) -> vec3f {
  // stars everywhere above the limb
  let sp = dir * 520.0; let cell = floor(sp); let hsh = fract(sin(dot(cell, vec3f(12.99, 78.23, 37.71))) * 43758.55);
  let fs = fract(sp) - 0.5;
  var col = vec3f(0.004, 0.005, 0.012) + vec3f(0.9, 0.95, 1.1) * select(0.0, smoothstep(0.14, 0.0, length(fs)) * (hsh - 0.975) * 120.0, hsh > 0.975);
  col += vec3f(1.0, 0.92, 0.8) * pow(max(dot(dir, sun), 0.0), 2000.0) * 40.0;   // the sun, white in space
  // the Moon: a grey ball with dark maria and craters, lit by the Sun (its phase follows), faint earthshine on the dark side
  // at the Moon (negative radius) the two swap: the ground below is the Moon and this disc is the Earth, India facing you
  let lunar = u.moon.w < 0.0;
  let md = normalize(u.moon.xyz); let mr = abs(u.moon.w);
  let mc = dot(dir, md);
  if (mc > cos(mr) && lunar) {
    let ax = normalize(cross(md, vec3f(0.0, 1.0, 0.0))); let ay = cross(ax, md);
    let q = vec2f(dot(dir, ax), dot(dir, ay)) / sin(mr);
    let zz = sqrt(max(1.0 - dot(q, q), 0.0));
    let mn = normalize(-md * zz + ax * q.x + ay * q.y);
    let la0 = u.space.z * 0.0174533; let lo0 = u.space.w * 0.0174533;
    let U0 = vec3f(cos(la0) * cos(lo0), cos(la0) * sin(lo0), sin(la0));
    let N0 = vec3f(-sin(la0) * cos(lo0), -sin(la0) * sin(lo0), cos(la0));
    let E0 = vec3f(-sin(lo0), cos(lo0), 0.0);
    let P = zz * U0 + q.y * N0 - q.x * E0;
    let lat = asin(clamp(P.z, -1.0, 1.0)) * 57.2958; let lon = atan2(P.y, P.x) * 57.2958;
    let land = landAt(lat, lon); let g1 = vnoise2(lat, lon);
    var surf = mix(mix(vec3f(0.01, 0.06, 0.18), vec3f(0.03, 0.14, 0.30), g1), mix(vec3f(0.2, 0.3, 0.12), vec3f(0.5, 0.42, 0.28), g1), land);
    surf = mix(surf, vec3f(0.95, 0.96, 0.98), smoothstep(0.5, 0.78, cloudLL(lat, lon, u.camTime.w, 0.45, 0.0)) * 0.85);
    surf = mix(surf, vec3f(0.9, 0.92, 0.95), smoothstep(62.0, 72.0, abs(lat)));
    var lit = surf * (0.03 + 1.2 * smoothstep(-0.1, 0.25, dot(mn, sun)));
    lit = mix(lit, vec3f(0.35, 0.6, 1.0) * 0.8, pow(1.0 - zz, 3.0) * 0.8);   // the blue rim of its air
    col = mix(col, lit, smoothstep(1.0, 0.95, length(q)));
  } else if (mc > cos(mr)) {
    let ax = normalize(cross(md, vec3f(0.0, 1.0, 0.0))); let ay = cross(ax, md);
    let q = vec2f(dot(dir, ax), dot(dir, ay)) / sin(mr);
    let mn = normalize(-md * sqrt(max(1.0 - dot(q, q), 0.0)) + ax * q.x + ay * q.y);
    let mar = smoothstep(0.52, 0.62, vnoise2(q.x * 2.2 + 3.1, q.y * 2.2 + 1.7) * 0.7 + vnoise2(q.x * 5.0, q.y * 5.0) * 0.3);
    let cr = smoothstep(0.7, 0.85, vnoise2(q.x * 14.0 + 9.0, q.y * 14.0 - 4.0)) * 0.25;
    let alb = vec3f(0.78, 0.77, 0.74) * (1.0 - mar * 0.42 - cr) + vec3f(0.06) * vnoise2(q.x * 30.0, q.y * 30.0);
    let ml = max(dot(mn, sun), 0.0);
    let edge = smoothstep(1.0, 0.93, length(q));
    col = mix(col, alb * (ml * 1.25 + 0.035), edge);
  }
  if (lunar) { return moonGround(dir, sun, col); }
  let R = 6371000.0; let H = max(u.space.y, 1000.0);
  let b = (R + H) * dir.y; let c = H * (2.0 * R + H); let disc = b * b - c;
  let o = vec3f(0.0, R + H, 0.0);
  if (disc > 0.0 && b < 0.0) {
    let t = -b - sqrt(disc);
    let n = normalize(o + dir * t);
    // exact latitude/longitude: the local east/north/up frame at the world below, turned onto the globe
    let la0 = u.space.z * 0.0174533; let lo0 = u.space.w * 0.0174533;
    let U0 = vec3f(cos(la0) * cos(lo0), cos(la0) * sin(lo0), sin(la0));
    let N0 = vec3f(-sin(la0) * cos(lo0), -sin(la0) * sin(lo0), cos(la0));
    let E0 = vec3f(-sin(lo0), cos(lo0), 0.0);
    let P = n.y * U0 + n.z * N0 + n.x * E0;
    let lat = asin(clamp(P.z, -1.0, 1.0)) * 57.2958;
    let lon = atan2(P.y, P.x) * 57.2958;
    let land = landAt(lat, lon);
    let fine = 1.0 - smoothstep(1.5e6, 6e6, H);   // fine detail fades as you climb, so it never sparkles
    let gs = mix(0.9, 3.0, fine); let g1 = vnoise2(lat * gs, lon * gs); let g2 = mix(g1, vnoise2(lat * 11.0, lon * 11.0), fine);
    var ground = mix(vec3f(0.18, 0.30, 0.10), vec3f(0.42, 0.36, 0.22), g1);                // greens and browns
    let box = fn_box(lat, lon, vec4f(24.0, 69.0, 29.5, 75.5), 1.5);
    ground = mix(ground, vec3f(0.72, 0.58, 0.38), 0.8 * box);                                  // the Thar
    ground = mix(ground, vec3f(0.78, 0.64, 0.42), 0.85 * fn_box(lat, lon, vec4f(15.0, -15.0, 31.0, 33.0), 3.0));   // the Sahara
    ground = mix(ground, vec3f(0.74, 0.58, 0.38), 0.8 * fn_box(lat, lon, vec4f(16.0, 36.0, 31.0, 58.0), 2.5));     // Arabia
    ground = mix(ground, vec3f(0.62, 0.5, 0.36), 0.7 * fn_box(lat, lon, vec4f(25.0, 57.0, 38.0, 70.0), 2.5));      // Iran, Afghanistan
    ground = mix(ground, vec3f(0.66, 0.55, 0.4), 0.65 * fn_box(lat, lon, vec4f(37.0, 75.0, 46.0, 112.0), 3.0));    // Taklamakan, Gobi
    ground = mix(ground, vec3f(0.74, 0.44, 0.26), 0.7 * fn_box(lat, lon, vec4f(-31.0, 118.0, -19.0, 141.0), 3.0)); // the red centre of Australia
    ground = mix(ground, vec3f(0.6, 0.55, 0.45), 0.6 * fn_box(lat, lon, vec4f(29.0, 79.0, 37.0, 100.0), 2.0));     // the Tibetan plateau
    // Himalayan snow: a band along the range (its crest runs from ~35N 74E down to ~28N 88E), broken up by the noise
    let crest = 35.5 - (lon - 74.0) * 0.5; let band = 1.0 - smoothstep(0.6, 2.2, abs(lat - crest));
    ground = mix(ground, vec3f(0.92, 0.94, 0.98), band * smoothstep(0.35, 0.6, g2) * fn_box(lat, lon, vec4f(26.5, 70.0, 37.0, 97.0), 1.5));
    ground = mix(ground, vec3f(0.9, 0.92, 0.95), smoothstep(62.0, 70.0, lat));                 // the Arctic
    let sea = mix(vec3f(0.01, 0.06, 0.18), vec3f(0.03, 0.14, 0.30), g1);
    var surf = mix(sea, ground * (0.85 + 0.3 * g2), land);
    // clouds: swirls drifting slowly
    let cn = cloudLL(lat, lon, u.camTime.w, mix(0.45, 1.0, fine), fine);
    let cl = smoothstep(0.5, 0.78, cn);
    surf = mix(surf, vec3f(0.95, 0.96, 0.98), cl * 0.85);
    let day = smoothstep(-0.08, 0.2, dot(n, sun));
    var lit = surf * (0.04 + 1.15 * day);
    // night side: city lights on land
    let city = mix(smoothstep(0.62, 0.9, vnoise2(lat * 1.6, lon * 1.6)) * 0.3, smoothstep(0.78, 0.92, vnoise2(lat * 22.0, lon * 22.0)), fine) * land * (1.0 - cl);
    lit += vec3f(1.0, 0.72, 0.35) * city * (1.0 - day) * 0.9;
    // the atmosphere thickens toward the limb
    let lim = 1.0 - max(dot(n, -dir), 0.0);
    lit = mix(lit, vec3f(0.35, 0.6, 1.0) * (0.15 + 0.85 * day), pow(lim, 3.0) * 0.8);
    col = lit;
  } else {
    // just past the limb: the thin blue line of the atmosphere
    let dmin = select(R + H, sqrt(max((R + H) * (R + H) - b * b, 0.0)), b < 0.0);   // looking up and away: the closest point is right here
    let glow = exp(-max(dmin - R, 0.0) / 45000.0);
    let lightSide = 0.25 + 0.75 * smoothstep(-0.3, 0.4, dot(normalize(o + dir * max(-b, 0.0)), sun));
    col += vec3f(0.3, 0.55, 1.0) * glow * lightSide * 1.4;
  }
  return col;
}
`;

const TERRAIN_SHADER = SHADER_COMMON + `
struct VSOut {
  @builtin(position) pos : vec4f,
  @location(0) wp : vec3f,
  @location(1) ao : f32,
};
struct TO { offScale : vec4f, inner : vec4f };  // xz offset, xy scale · finer ring inside: xz offset, half, on
@group(1) @binding(0) var<uniform> to : TO;
@vertex fn vs(@location(0) grid : vec2f) -> VSOut {
  let wx = grid.x * to.offScale.z + to.offScale.x;
  let wz = grid.y * to.offScale.w + to.offScale.y;
  let r = 60.0; var h = 0.0; var sum = 0.0;
  for (var i = 0; i < 5; i++) {   // here, then 60 m east, west, north and south
    let s = select(-r, r, (i & 1) == 1); let q = terrainH(wx + select(0.0, s, i == 1 || i == 2), wz + select(0.0, s, i > 2));
    if (i == 0) { h = q; } else { sum += q; }
  }
  // skirt: drop the outer edge of each clipmap ring so cracks against the coarser ring are hidden
  if (max(abs(grid.x), abs(grid.y)) > 0.999) { h -= to.offScale.z * 0.02; }
  var o : VSOut;
  o.wp = vec3f(wx, h, wz);
  // cavity AO: gullies and valley bottoms darker, spurs lit (compared with the mean of a 60 m ring)
  let avg = sum * 0.25;
  o.ao = clamp(1.0 + (h - avg) / 45.0, 0.55, 1.15);
  o.pos = clipRel(o.wp - u.camTime.xyz);
  return o;
}
fn h2(p : vec2f) -> f32 { return fract(sin(dot(p, vec2f(127.1, 311.7))) * 43758.5453); }
// thin line that fades to its average coverage when it gets smaller than a pixel (no shimmer)
fn aaLine(d : f32, w : f32, fw : f32) -> f32 {
  let f = max(fw, 1e-3);
  let cov = clamp((w + f * 0.5 - d) / f, 0.0, 1.0);
  return cov * min(1.0, 2.0 * w / f);   // sub-pixel lines fade instead of flickering
}
fn landPatch(P : vec2f, base : vec3f, crop : vec3f, px : f32) -> vec4f {   // ~650 m patches of different land
  let wp = vec2f(fbm2(P.x * 0.0011, P.y * 0.0011, 2), fbm2(P.x * 0.0011 + 9.0, P.y * 0.0011, 2)) * 420.0 + (vec2f(vnoise2(P.x * 0.0052, P.y * 0.0052), vnoise2(P.x * 0.0052 + 31.0, P.y * 0.0052 + 7.0)) - 0.5) * 300.0;   // the second term breaks up the straight edges
  let pr = P + wp; let q = vec2f(pr.x * 0.86 - pr.y * 0.51, pr.x * 0.51 + pr.y * 0.86) / 650.0;
  let id = floor(q); let f = fract(q);
  let t = h2(id + vec2f(17.0, 3.0));
  let edge = min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y));
  let k = smoothstep(0.0, 0.14, edge);
  let tex = mix(vnoise2(P.x * 0.08, P.y * 0.08), 0.5, clamp(px / 6.0, 0.0, 1.0));
  var c = base; var on = 1.0;
  if (t < 0.24) { c = crop; }
  else if (t < 0.38) { c = mix(vec3f(0.07, 0.17, 0.06), vec3f(0.16, 0.27, 0.09), mix(vnoise2(P.x * 0.2, P.y * 0.2), 0.5, clamp(px / 3.0, 0.0, 1.0))); }
  else if (t < 0.47) { c = mix(vec3f(0.80, 0.68, 0.12), vec3f(0.62, 0.56, 0.14), tex); }
  else if (t < 0.58) { c = mix(vec3f(0.60, 0.49, 0.31), vec3f(0.48, 0.40, 0.26), tex); }
  else if (t < 0.66) { c = mix(vec3f(0.47, 0.46, 0.44), vec3f(0.35, 0.34, 0.33), tex); }
  else if (t < 0.74) { c = mix(vec3f(0.60, 0.31, 0.19), vec3f(0.48, 0.26, 0.17), tex); }
  else if (t < 0.84) { c = mix(vec3f(0.34, 0.52, 0.17), vec3f(0.46, 0.60, 0.21), tex); }
  else { on = 0.0; }
  return vec4f(c, on * k);
}
fn village(P : vec2f, v : vec3f) -> f32 { return 1.0 - smoothstep(v.z * 0.55, v.z, length(P - v.xy)); }
@fragment fn fs(in : VSOut) -> @location(0) vec4f {
  let P = in.wp.xz;
  if (to.inner.w > 0.5 && abs(P.x - to.inner.x) < to.inner.z && abs(P.y - to.inner.y) < to.inner.z) { discard; }
  let n = terrainN(P.x, P.y);
  let sun = normalize(u.sun.xyz);
  let h = in.wp.y;
  let slope = 1.0 - n.y;
  let dist = length(in.wp - u.camTime.xyz);
  let px = max(dist * 0.0012, 0.05);         // approx metres per pixel at this distance
  let hFw = fwidth(h);                         // metres of height per pixel: contour-like patterns fade by this, not by distance

  // ---- base: olive hill grass, drier on sunny spurs ----
  let gN = fbm2(P.x * 0.006, P.y * 0.006, 3);
  var alb = mix(vec3f(0.27, 0.34, 0.12), vec3f(0.42, 0.41, 0.20), gN);
  // noise is worked out only where it shows: each block below is skipped where its weight is zero (siteK: the site worlds replace all of it)
  let siteK = select(0.0, 1.0, P.x < -80000.0);
  if (siteK < 0.5) { alb = mix(alb, vec3f(0.50, 0.45, 0.26), smoothstep(0.55, 0.8, fbm2(P.x * 0.0012 + 4.0, P.y * 0.0012, 3)) * 0.6); }
  // regions north: Kullu deodar valleys, Lahaul alpine meadows, Spiti / Ladakh cold desert in ochre, rust and slate
  let eastR = select(0, 1, P.x > 20000.0);
  let dry = routeLerp(3 + eastR * 4, P.y);
  let kangra = (1.0 - sstep(9500.0, 12000.0, P.y)) * f32(1 - eastR);
  let kashiK = sstep(-22000.0, -28000.0, P.x) * (1.0 - siteK);
  var alpine = sstep(13000.0, 24000.0, P.y) * (1.0 - dry);
  if (eastR == 1) { alpine = sstep(14000.0, 24000.0, P.y) * (1.0 - dry); }
  alb = mix(alb, mix(vec3f(0.30, 0.38, 0.16), vec3f(0.46, 0.46, 0.24), gN), alpine * 0.7);
  if (dry > 0.0 && siteK < 0.5) {
    let dN = fbm2(P.x * 0.0015 + 2.0, P.y * 0.0015, 4);
    var desert = mix(vec3f(0.62, 0.50, 0.36), vec3f(0.52, 0.36, 0.26), sstep(0.45, 0.65, dN));
    desert = mix(desert, vec3f(0.42, 0.40, 0.42), sstep(0.6, 0.75, fbm2(P.x * 0.0009, P.y * 0.0009 + 5.0, 3)));
    desert *= 0.85 + 0.25 * sin(h * 0.08 + dN * 9.0) * 0.5;      // eroded banding
    alb = mix(alb, desert, dry);
  }

  // ---- farmland: crop parcels with bunds, terrace steps on slopes ----
  var farm = kangra * (1.0 - smoothstep(1560.0, 1720.0, h)) * (1.0 - smoothstep(0.22, 0.40, slope));
  if (farm > 0.0) { farm *= smoothstep(0.42, 0.50, fbm2(P.x * 0.0009 + 3.3, P.y * 0.0009, 3)); }
  // field blocks ~520 m across, each turned to its own angle about its own centre (turning about the world origin
  // bent the rows into tight arcs far from it, at the western sites 250 km out)
  let blk = floor(P / 520.0); let bc = (blk + 0.5) * 520.0;
  let ang = (h2(blk + vec2f(5.0, 11.0)) - 0.5) * 3.0;
  let ca = cos(ang); let sa = sin(ang); let bp = P - bc;
  let warp = vec2f(fbm2(P.x * 0.01, P.y * 0.01, 2), fbm2(P.x * 0.01 + 7.0, P.y * 0.01, 2)) * 24.0;
  let q = vec2f(ca * bp.x - sa * bp.y, sa * bp.x + ca * bp.y) + warp + (blk - floor(blk / 64.0) * 64.0) * 1000.0;
  let cellSz = vec2f(58.0, 34.0);
  let id = floor(q / cellSz);
  let f = fract(q / cellSz);
  let k = h2(id);
  var crop = vec3f(0.26, 0.40, 0.10);                       // young wheat
  crop = select(crop, vec3f(0.60, 0.50, 0.22), k > 0.45);   // ripening wheat
  crop = select(crop, vec3f(0.46, 0.33, 0.21), k > 0.68);   // ploughed earth
  crop = select(crop, vec3f(0.70, 0.62, 0.16), k > 0.92);   // mustard
  crop = select(crop, vec3f(0.20, 0.36, 0.15), k > 0.96);   // paddy
  let furFw = max(fwidth(q.x * 0.35), fwidth(q.y * 0.6));   // noise cells per pixel, slant included
  var fur = 0.5; if (furFw < 0.6) { fur = mix(vnoise2(q.x * 0.35, q.y * 0.6), 0.5, sstep(0.25, 0.6, furFw)); }
  crop *= 0.88 + 0.24 * fur;   // furrow texture, smoothed away once it is finer than a pixel (else it shimmers into rings)
  let edgeD = min(min(f.x, 1.0 - f.x) * cellSz.x, min(f.y, 1.0 - f.y) * cellSz.y);
  let bund = aaLine(edgeD, 0.9, px);
  crop = mix(crop, vec3f(0.30, 0.34, 0.15), bund * 0.8);
  // terrace risers follow the contours where fields climb the slopes
  let tq = h / 3.4;
  let tf = fract(tq);
  let riser = aaLine(min(tf, 1.0 - tf) * 3.4, 0.35, hFw) * smoothstep(0.03, 0.12, slope);
  crop = mix(crop, vec3f(0.22, 0.20, 0.13), riser * 0.75);
  alb = mix(alb, crop, farm);

  // ---- tea gardens: deep green hedges in contour rows on the gentle slopes ----
  var teaZ = kangra * (1.0 - siteK) * (1.0 - smoothstep(1560.0, 1660.0, h)) * smoothstep(1405.0, 1430.0, h) * (1.0 - smoothstep(0.35, 0.5, slope));
  if (teaZ > 0.0) { teaZ *= smoothstep(0.56, 0.62, fbm2(P.x * 0.0013 + 5.2, P.y * 0.0013, 3)); }
  let rowCoord = (P.y + (h - 1400.0) * 6.0) / 2.4;
  let row = 0.5 + 0.5 * sin(rowCoord * 6.2831853);
  let rowAA = mix(row, 0.6, clamp(px / 1.2, 0.0, 1.0));
  let teaCol = mix(vec3f(0.24, 0.18, 0.11), vec3f(0.07, 0.24, 0.06), smoothstep(0.25, 0.6, rowAA));
  alb = mix(alb, teaCol, teaZ);

  // ---- patchwork countryside: fields, forest, mustard, scrub, rock, red earth and meadow every few hundred metres ----
  let patchK = (1.0 - dry * 0.75) * (1.0 - kashiK) * (1.0 - siteK) * (1.0 - smoothstep(0.25, 0.45, slope)) * (1.0 - smoothstep(3600.0, 4200.0, h)) * (1.0 - teaZ) * 0.85;
  if (patchK > 0.0) { let lp = landPatch(P, alb, crop, px); alb = mix(alb, lp.rgb, lp.w * patchK); }
  // ---- villages: packed earth yards and lanes around the houses ----
  let vil = max(max(village(P, vec3f(420.0, 3700.0, 430.0)), village(P, vec3f(-430.0, 2900.0, 280.0))),
                max(village(P, vec3f(1550.0, 2350.0, 200.0)), village(P, vec3f(-1350.0, 4300.0, 230.0))));
  var yard = 0.0; if (vil > 0.0) { yard = vil * smoothstep(0.35, 0.6, vnoise2(P.x * 0.08, P.y * 0.08)); }

  // ---- pine forest: dark crowns, thicker on the shaded faces and gullies ----
  var forestK = (1.0 - smoothstep(2850.0, 3150.0, h)) * smoothstep(1330.0, 1380.0, h) * (1.0 - teaZ) * (1.0 - vil) * (1.0 - dry) * (1.0 - kashiK) * (1.0 - siteK);
  if (forestK > 0.0) {
    let fv = fbm2(P.x * 0.0021 + 13.7, P.y * 0.0021, 4) + slope * 0.55 + smoothstep(1650.0, 2000.0, h) * 0.15 - farm * 0.35;
    forestK *= smoothstep(0.44, 0.52, fv);
  }
  if (forestK > 0.0) {
    let crownsAA = mix(vnoise2(P.x * 0.22, P.y * 0.22), 0.5, clamp(px / 3.0, 0.0, 1.0));
    let forestCol = mix(vec3f(0.035, 0.075, 0.04), vec3f(0.11, 0.19, 0.08), crownsAA) * (0.8 + 0.4 * fbm2(P.x * 0.01, P.y * 0.01, 2));
    alb = mix(alb, forestCol, forestK);
  }

  // ---- rock: bare cliffs on steep ground, layered strata ----
  // bedding from noise along the height: bands of uneven thickness that wander, faded out before they alias
  alb = mix(alb, vec3f(0.52, 0.45, 0.36), yard * 0.75);
  if (slope > 0.45 && siteK < 0.5) {   // the noise adds 0.05 at most
    let strata = 0.88 + 0.24 * (vnoise2(h * 0.12 + fbm2(P.x * 0.01, P.y * 0.01, 3) * 5.0, P.x * 0.0015 + P.y * 0.0012) - 0.5) * (1.0 - sstep(0.4, 1.0, hFw * 0.12));
    let rockCol = vec3f(0.33, 0.30, 0.27) * strata;
    alb = mix(alb, rockCol, smoothstep(0.55, 0.75, slope + (fbm2(P.x * 0.03, P.y * 0.03, 2) - 0.5) * 0.2));
  }
  // snow on the Dhauladhar
  let snowLo = 3900.0 + dry * 1000.0 - u.season.y;
  if (h + 500.0 > snowLo && siteK < 0.5) {
    let snow = sstep(snowLo, 4400.0 + dry * 1000.0 - u.season.y, h + fbm2(P.x * 0.002, P.y * 0.002, 3) * 500.0);
    alb = mix(alb, vec3f(0.92, 0.94, 1.0), snow * sstep(0.62, 0.25, slope));
  }
  // Kailash: dark rock in horizontal tiers under snow ledges, and the great vertical cleft of the south face
  if (eastR == 1) {
    let K = vec2f(${KAILASH.x.toFixed(1)}, ${KAILASH.z.toFixed(1)});
    let kd = length(P - K);
    if (kd < 1700.0 && h > 4800.0) {
      let tier = sstep(0.35, 0.55, fract(h / 230.0 + fbm2(P.x * 0.004, P.y * 0.004, 3) * 0.9)) * sstep(0.3, 0.6, fbm2(P.x * 0.006 + 3.0, P.y * 0.006, 3));
      var kc = mix(vec3f(0.95, 0.96, 1.0), vec3f(0.26, 0.23, 0.22), tier * 0.85 * (1.0 - sstep(6200.0, 6450.0, h)));
      let cleft = (1.0 - sstep(25.0, 60.0, abs(P.x - K.x))) * (1.0 - sstep(K.y - 200.0, K.y - 50.0, P.y)) * sstep(5000.0, 5400.0, h);
      kc = mix(kc, vec3f(0.92, 0.94, 1.0), cleft);
      alb = mix(alb, kc, 1.0 - sstep(1400.0, 1700.0, kd));
    }
  }

  // ---- roads: the Bir–Billing road winding up the valley, plus farm tracks ----
  let roadC = 420.0 + sin(P.y * 0.0016) * 520.0 + sin(P.y * 0.0047) * 90.0;
  let road = 0.7 * aaLine(abs(P.x - roadC), 3.0, px) * smoothstep(800.0, 1100.0, P.y) * (1.0 - smoothstep(6200.0, 6500.0, P.y));
  var track = 0.0; if (farm > 0.0) { track = aaLine(abs(fbm2(P.x * 0.0011 + 9.0, P.y * 0.0011, 2) - 0.5) * 900.0, 1.6, px) * farm; }
  alb = mix(alb, vec3f(0.60, 0.50, 0.38), max(road, track * 0.8));

  // ---- river: wide stony bed, braided water channel ----
  let dr = abs(P.x - riverX(P.y));
  let valleyRiver = smoothstep(600.0, 1800.0, P.y) * kangra;
  let bed = (1.0 - smoothstep(16.0, 30.0 + px, dr)) * valleyRiver;
  var stones = 0.97; if (px < 1.0) { stones = 0.8 + 0.35 * vnoise2(P.x * 0.6, P.y * 0.6); }   // past 1 m a pixel it is the average
  alb = mix(alb, vec3f(0.30, 0.29, 0.27) * mix(stones, 0.97, clamp(px, 0.0, 1.0)), bed);
  let wetD = abs(P.x - riverX(P.y) - sin(P.y * 0.02) * 6.0);
  var water = (1.0 - smoothstep(4.0, 6.0 + px, wetD)) * valleyRiver;
  // northern rivers (Beas, Chandra, Spiti, Indus) and the glacial lakes
  let nr = abs(P.x - routeRiverX(P.y, eastR));
  var vw = vec2f(1e5, 0.0); if (siteK < 0.5 && kashiK < 0.5) { vw = valWater(P.x, P.y, eastR); }   // the real squares: their own lakes and rivers
  var north = sstep(11000.0, 13500.0, P.y) * (1.0 - min(vw.y, 1.0));
  if (eastR == 1) { north = (1.0 - sstep(42000.0, 44000.0, P.y)) * (1.0 - min(vw.y, 1.0)); }
  alb = mix(alb, vec3f(0.36, 0.34, 0.31) * mix(stones, 0.97, clamp(px, 0.0, 1.0)), (1.0 - smoothstep(14.0, 28.0 + px, nr)) * north);
  water = max(water, (1.0 - smoothstep(5.0, 8.0 + px, nr)) * north);
  water = max(water, 1.0 - smoothstep(-2.0, 2.0 + px, vw.x));
  let lake = 1.0 - smoothstep(-40.0, -10.0, vw.x);   // wide real water (a lake, the broad Ganga) gets the clear turquoise of glacial water

  // ---- Kashi: the Ganga, sandstone ghats, the packed old city, the pale sand bank opposite ----
  var ganga = 0.0;
  if (kashiK > 0.0) {
    let kd = P.x - kashiGX(P.y);
    let inCity = (1.0 - sstep(4300.0, 4800.0, abs(P.y))) * sstep(-260.0 - 1500.0, -260.0 - 1300.0, kd) * (1.0 - sstep(-330.0, -300.0, kd));
    // city: tight blocks of ochre, pink, white and yellow roofs with dark lanes between
    let cq = vec2f(kd, P.y) / vec2f(13.0, 11.0) + vec2f(fbm2(P.x * 0.02, P.y * 0.02, 2), 0.0) * 1.5;
    let cid = floor(cq); let cf = fract(cq); let ck = h2(cid);
    var roof = vec3f(0.78, 0.62, 0.42);
    roof = select(roof, vec3f(0.86, 0.66, 0.60), ck > 0.35);
    roof = select(roof, vec3f(0.88, 0.86, 0.80), ck > 0.6);
    roof = select(roof, vec3f(0.82, 0.70, 0.30), ck > 0.85);
    let lane = aaLine(min(min(cf.x, 1.0 - cf.x) * 13.0, min(cf.y, 1.0 - cf.y) * 11.0), 0.9, px);
    roof = mix(roof, vec3f(0.30, 0.27, 0.24), lane * 0.8);
    alb = mix(alb, roof, inCity * kashiK);
    // ghats: buff Chunar sandstone in steps, with ochre and white bands where the ghats change
    let gh = (1.0 - sstep(-260.0 - 90.0, -260.0 - 70.0, kd)) * sstep(-262.0, -258.0, kd) * (1.0 - sstep(4500.0, 4700.0, abs(P.y)));
    let stp = fract((kd + 260.0) / 3.0);
    var stone = vec3f(0.80, 0.68, 0.52) * (0.86 + 0.14 * sstep(0.1, 0.25, stp));
    stone = mix(stone, vec3f(0.85, 0.55, 0.30), sstep(0.7, 0.75, fract(P.y / 180.0)) * 0.6);
    alb = mix(alb, stone, gh * kashiK);
    // east bank: wide pale sand
    let sand = sstep(258.0, 262.0, kd) * (1.0 - sstep(900.0, 1200.0, kd));
    alb = mix(alb, vec3f(0.80, 0.74, 0.60) * (0.92 + 0.1 * vnoise2(P.x * 0.05, P.y * 0.05)), sand * kashiK);
    ganga = (1.0 - sstep(256.0, 260.0, abs(kd))) * kashiK;
  }

  // ---- Jyotirlinga sites: regional soil, crop fields, broadleaf forest, basalt or laterite rock, beach and water ----
  var siteW = 0.0; var sea = 0.0; var bare = 0.0;   // bare: sand and tarmac, where the seasons change nothing
  if (siteK > 0.5) {
    let o = siteIdx(P.x, P.y) * 6;
    let P0 = siteP(o); let P1 = siteP(o + 1); let P2 = siteP(o + 2); let P3 = siteP(o + 3); let P4 = siteP(o + 4); let P5 = siteP(o + 5);
    let lx = P.x - P0.x; let lz = P.y - P0.y;
    var a = P3.rgb * (0.82 + 0.36 * gN);
    let fieldK = P4.x * sstep(0.45, 0.52, fbm2(P.x * 0.0009 + 3.3, P.y * 0.0009, 3)) * (1.0 - sstep(0.12, 0.25, slope));
    a = mix(a, crop, fieldK);
    let can = P3.w;
    let treeK = sstep(0.62 - 0.3 * can, 0.68 - 0.3 * can, fbm2(P.x * 0.0025 + 7.0, P.y * 0.0025, 4) + slope * 0.4) * sstep(0.01, 0.05, can) * (1.0 - fieldK);
    // crowns: rotated two-octave noise so the 4 m cells never line up into a visible grid
    let cr = vec2f(P.x * 0.8 - P.y * 0.6, P.x * 0.6 + P.y * 0.8);
    let crN = vnoise2(cr.x * 0.25, cr.y * 0.25) * 0.65 + vnoise2(cr.y * 0.61 + 3.1, -cr.x * 0.61) * 0.35;
    let crownC = mix(vec3f(0.05, 0.12, 0.04), vec3f(0.16, 0.26, 0.08), mix(crN, 0.5, clamp(px / 3.0, 0.0, 1.0)));
    a = mix(a, crownC, treeK);
    let lps = landPatch(P, a, crop, px);
    let tea = select(0.0, 1.0, P5.w > 1.5);   // tea hills (Darjeeling): no farm patchwork, tea gardens instead
    a = mix(a, lps.rgb, lps.w * (1.0 - sstep(0.2, 0.4, slope)) * (1.0 - fieldK * 0.5) * 0.85 * (1.0 - sstep(3200.0, 3800.0, h - P0.w)) * (1.0 - tea));   // no farm patchwork in the high desert
    // tea gardens: clipped bushes in rows along the contours with bare paths between, in big estates across the slopes;
    // the rows fade to their average colour before they are finer than a pixel
    let teaRow = mix(0.5 + 0.5 * sin(h * 2.2 + fbm2(P.x * 0.01, P.y * 0.01, 2) * 6.0), 0.7, clamp(px / 1.5, 0.0, 1.0));
    let teaC = mix(vec3f(0.32, 0.27, 0.19), vec3f(0.10, 0.30, 0.08), sstep(0.2, 0.55, teaRow));
    a = mix(a, teaC, tea * (1.0 - treeK * 0.7) * (1.0 - sstep(0.7, 1.1, slope)) * sstep(0.38, 0.5, fbm2(P.x * 0.0012 + 4.0, P.y * 0.0012, 3)));
    // the ground of the circuit's places (circuits.js): sand, farmland, forest, tea, rock, blended over 88 m
    let ci = clamp((lx + ${DEM_HALF}.0) / ${DEM_CELL.toFixed(6)}, 0.0, ${DEM_N}.0 - 1.001); let cj = clamp((lz + ${DEM_HALF}.0) / ${DEM_CELL.toFixed(6)}, 0.0, ${DEM_N}.0 - 1.001);
    let gi = i32(ci); let gj = i32(cj); let cc = (o / 6) * ${CIRC_N} + gj * ${DEM_N} + gi;
    var tg = vec4f(0.0); var tTea = 0.0; var tWood = 0.0; var tFarm = 0.0; var tSand = 0.0;
    for (var q = 0; q < 4; q++) {
      let tv = dem[${WG_CIRC + 30} + cc + (q & 1) + (q >> 1) * ${DEM_N}]; if (tv < 1.0) { continue; }
      let kd = i32(tv); let tw = fract(tv) * select(1.0 - fract(ci), fract(ci), (q & 1) == 1) * select(1.0 - fract(cj), fract(cj), q > 1);
      tg += vec4f(dem[${WG_CIRC} + kd * 3], dem[${WG_CIRC + 1} + kd * 3], dem[${WG_CIRC + 2} + kd * 3], 1.0) * tw;
      if (kd == 8) { tTea += tw; } else if (kd == 5) { tWood += tw; } else if (kd == 3) { tFarm += tw; } else if (kd < 3) { tSand += tw; }
    }
    if (tg.w > 0.004) {
      var tc = tg.rgb / tg.w * (0.86 + 0.28 * gN);
      tc = mix(tc, mix(crop, tc, 0.25), tFarm / tg.w);
      tc = mix(tc, mix(mix(vec3f(0.34, 0.36, 0.16), vec3f(0.26, 0.38, 0.13), gN), crownC, sstep(0.36, 0.5, fbm2(P.x * 0.004 + 1.0, P.y * 0.004, 3))), tWood / tg.w);
      tc = mix(tc, teaC, tTea / tg.w);
      tc = tc * (1.0 + tSand / tg.w * 0.07 * sin((P.x * 0.8 + P.y * 0.5) * 1.1 + gN * 22.0) * (1.0 - clamp(px / 1.6, 0.0, 1.0)));   // wind ripples
      a = mix(a, tc, tg.w); bare = tSand;
    }
    // salt flats (the Rann): white crust on the low ground with faint cracks between plates, the hills keep their scrub
    let salt = sstep(0.86, 0.9, min(P3.r, P3.b)) * (1.0 - sstep(P0.z + 2.0, P0.z + 8.0, h)) * (1.0 - sstep(0.15, 0.3, slope));
    let crack = 1.0 - 0.12 * (1.0 - sstep(0.0, 0.04, abs(vnoise2(P.x * 0.12, P.y * 0.12) - 0.5))) * (1.0 - clamp(px / 2.0, 0.0, 1.0));
    a = mix(a, P3.rgb * (0.94 + 0.06 * gN) * crack, salt);
    // rock on the steep faces: faint, uneven bedding (a regular sine read as stripes), and mostly under trees where the site is forested
    // bedding comes from noise along the height (irregular thickness), never a sine, and fades out before it is finer than a pixel
    let bedC = h * 0.09 + fbm2(P.x * 0.008, P.y * 0.008, 3) * 6.0;
    let strataS = 0.92 + 0.16 * (vnoise2(bedC, P.x * 0.0013 + P.y * 0.0011) - 0.5) * (1.0 - sstep(0.5, 1.2, hFw * 0.09));
    let rockT = 0.85 + 0.3 * vnoise2(P.x * 0.02 + 3.0, P.y * 0.02);
    let rockK = sstep(0.25, 0.5, slope + (fbm2(P.x * 0.006 + 9.0, P.y * 0.006, 3) - 0.5) * 0.25);
    a = mix(a, P4.yzw * strataS * rockT, rockK * 0.85 * (1.0 - 0.6 * can * sstep(0.45, 0.6, fbm2(P.x * 0.004 + 2.0, P.y * 0.004, 3) + 0.2)));
    // high sites (Ladakh): snow on the tops, lower in winter
    let realH = h - P0.w + (fbm2(P.x * 0.003, P.y * 0.003, 2) - 0.5) * 200.0;
    a = mix(a, vec3f(0.92, 0.94, 1.0), sstep(4450.0 - u.season.y * 0.5, 4600.0 - u.season.y * 0.5, realH) * sstep(0.7, 0.3, slope));
    // beach and river banks, then the water itself
    let pd = length(vec2f(lx, lz));
    var wd = 1e5;
    let si = o / 6; let demOn = dem[si * ${DEM_HDR}] > 0.0;
    if (P2.x > 0.0 && (!demOn || (abs(h - P0.z) < 10.0 && abs(lz) < 2200.0))) { wd = abs(lx - (P1.w + sin(lz * 0.0006) * 300.0)) - P2.x; }
    if (P2.z > 0.0) { if (pd < P2.z) { wd = max(wd, P2.z - pd); } else { wd = min(wd, pd - P2.z - P2.x); } }
    var sx = -1e5;
    if (P2.y < ${NONE}.0) { sx = select(lx, -lx, P5.w < 0.0) - P2.y - sin(lz * 0.0004) * 200.0; wd = min(wd, -sx); }
    // the real coast or lake (dem.js): sea-coloured water, wide sandy shore
    let wr = demWaterD(si, lx, lz, 1.0 - sstep(P2.w, P2.w * 2.2, pd));
    if (wr < wd) { wd = wr; if (dem[si * ${DEM_HDR} + 5] > 0.0) { sx = max(sx, 0.0); } }
    let isl = i32(dem[si * ${DEM_HDR} + 4]);
    for (var k = 0; k < isl; k++) { let io = si * ${DEM_HDR} + ${DEM_ISLE} + k * 4; wd = max(wd, dem[io + 2] + ${ISLE_BEACH}.0 - length(vec2f(lx - dem[io], lz - dem[io + 1]))); }
    a = mix(a, vec3f(0.80, 0.74, 0.60) * (0.9 + 0.12 * vnoise2(P.x * 0.06, P.y * 0.06)), 1.0 - sstep(0.0, select(25.0, select(120.0, ${COAST_BEACH - 2}.0, P5.w < 0.0), sx > -1e4), wd));
    // roads: the few straight pieces that cross this cell, tarmac with a dusty verge, edge lines and a broken centre line
    let rv = u32(dem[${WG_CIRC + 30 + SITES.length * CIRC_N} + cc]);
    if (rv > 0u) {
      var rd = 99.0; var ra = 0.0;
      for (var k = rv >> 4u; k < (rv >> 4u) + (rv & 15u); k++) {
        let ro = ${WG_CIRC + 30 + 2 * SITES.length * CIRC_N}u + k * 4u; let A = vec2f(dem[ro], dem[ro + 1u]); let B = vec2f(dem[ro + 2u], dem[ro + 3u]) - A; let L = length(B);
        let t = clamp(dot(vec2f(lx, lz) - A, B) / (L * L), 0.0, 1.0); let d = length(vec2f(lx, lz) - A - B * t); if (d < rd) { rd = d; ra = t * L; }
      }
      a = mix(a, vec3f(0.56, 0.48, 0.37) * (0.85 + 0.3 * gN), 0.7 * (1.0 - sstep(${ROAD_W}, ${(ROAD_W + 3.2).toFixed(1)}, rd + px * 0.5)) * min(1.0, 9.0 / max(px, 1.0)));
      a = mix(a, vec3f(0.21, 0.21, 0.22) * (0.92 + 0.16 * gN), aaLine(rd, ${ROAD_W}, px)); bare = max(bare, aaLine(rd, ${ROAD_W}, px));
      a = mix(a, vec3f(0.85, 0.84, 0.80), 0.8 * max(aaLine(abs(rd - ${(ROAD_W - 0.3).toFixed(1)}), 0.07, px), aaLine(rd, 0.09, px) * step(fract(ra / 9.0), 0.5)));
    }
    alb = a;
    siteW = 1.0 - sstep(-1.0, 1.0, wd);
    sea = select(0.0, 1.0, sx > -2.0);
  }

  // ---- launch meadow + landing field ----
  let meadow = 1.0 - sstep(60.0, 240.0, length(P - vec2f(0.0, 40.0)));
  alb = mix(alb, vec3f(0.48, 0.45, 0.22), meadow);
  let fd = length(P - vec2f(150.0, 4500.0));
  alb = mix(alb, vec3f(0.30, 0.42, 0.13) * (0.92 + 0.08 * sin(P.x * 0.6)), 1.0 - smoothstep(300.0, 320.0, fd));
  let ringD = min(abs(fd - 8.0), abs(fd - 25.0));
  alb = mix(alb, vec3f(0.95, 0.95, 0.90), aaLine(ringD, 0.6, px));
  alb = mix(alb, vec3f(1.0, 0.40, 0.05), 1.0 - smoothstep(2.4, 3.0, fd));
  // ---- seasons: monsoon greens the land, the dry months bleach it, spring scatters flowers ----
  let veg = clamp((alb.g - alb.b) * 5.0, 0.0, 1.0) * (1.0 - water) * sstep(0.5, 0.2, slope) * (1.0 - bare);
  alb = mix(alb, alb * vec3f(0.62, 1.12, 0.55), u.season.x * veg);
  alb = mix(alb, mix(alb, vec3f(0.62, 0.54, 0.32), 0.45), u.season.w * veg);
  alb = mix(alb, alb * vec3f(0.72, 0.96, 0.62), 0.75 * veg * (1.0 - sstep(30.0, 260.0, dist)) * (1.0 - sstep(4.0, 30.0, u.camTime.y - in.wp.y)) * (1.0 - u.space.x));   // turf between the tufts of grass (garden.js)
  if (u.season.z > 0.01) {
    // small round blossoms in 2 m cells, faded out before they get coarser than a pixel can show
    let fc = floor(P * 0.5); let fh = ihash(i32(fc.x), i32(fc.y));
    let fo = vec2f(fract(fh * 13.1), fract(fh * 71.7)) * 1.2 + 0.4;
    let fdot = 1.0 - sstep(0.18, 0.28, length(P - fc * 2.0 - fo));
    let fl = step(1.0 - 0.25 * u.season.z, fh) * fdot * veg * (1.0 - sstep(0.05, 0.14, px)) * 0.8;
    let fcol = select(vec3f(0.95, 0.85, 0.15), vec3f(0.95, 0.35, 0.6), fract(fh * 37.0) > 0.5);
    alb = mix(alb, fcol, fl);
    alb = mix(alb, mix(alb, vec3f(0.85, 0.78, 0.2), 0.35), u.season.z * farm * 0.6 * (1.0 - bare));   // mustard in flower
  }

  // ---- lighting ----
  let lit = sunlit(in.wp - u.camTime.xyz, n);
  let ndl = max(dot(n, sun), 0.0) * lit;
  let skyAmb = vec3f(0.40, 0.46, 0.58) * (0.55 + 0.45 * n.y) * in.ao;
  var col = alb * (skyAmb + sunCol() * ndl * 1.6 * mix(1.0, in.ao, 0.5) * (1.0 - 0.4 * u.env.x));
  col += vec3f(0.18, 0.07, 0.0) * ndl * lowSun();
  // water reflects the sky and glints toward the sun
  let V = normalize(u.camTime.xyz - in.wp);
  let R = reflect(-V, vec3f(0.0, 1.0, 0.0));
  let glint = pow(max(dot(R, sun), 0.0), 80.0) * lit;
  let fres = 0.25 + 0.6 * pow(1.0 - max(V.y, 0.0), 3.0);
  var waterCol = mix(vec3f(0.10, 0.16, 0.17), vec3f(0.55, 0.62, 0.72), fres) + vec3f(1.6, 1.2, 0.8) * glint;
  waterCol = mix(waterCol, mix(vec3f(0.02, 0.32, 0.42), vec3f(0.35, 0.65, 0.80), fres) + vec3f(1.6, 1.2, 0.8) * glint, lake);
  col = mix(col, waterCol, water);
  // the Ganga at Kashi: broad, green-grey, catching the sky and the sun
  if (ganga > 0.0) {
    let gCol = mix(vec3f(0.16, 0.22, 0.20), vec3f(0.62, 0.64, 0.66), fres) * (0.92 + 0.08 * vnoise2(P.x * 0.03 + u.camTime.w * 0.2, P.y * 0.01)) + vec3f(1.7, 1.25, 0.8) * glint;
    col = mix(col, gCol, ganga);
  }
  if (siteW > 0.0) {
    let sCol = mix(mix(vec3f(0.12, 0.20, 0.18), vec3f(0.03, 0.22, 0.30), sea), vec3f(0.58, 0.66, 0.74), fres) * (0.92 + 0.08 * vnoise2(P.x * 0.03 + u.camTime.w * 0.3, P.y * 0.02)) + vec3f(1.7, 1.25, 0.8) * glint;
    col = mix(col, sCol, siteW);
  }
  col = applyFog(col, dist, in.wp.y);
  return vec4f(col, 1.0);
}
`;

// instanced props: trees (cone), houses (box), tea (box), jeeps, people
const PROP_SHADER = SHADER_COMMON + `
struct VSOut {
  @builtin(position) pos : vec4f,
  @location(0) wp : vec3f,
  @location(1) nrm : vec3f,
  @location(2) col : vec3f,
  @location(3) ly : f32,
  @location(4) @interpolate(flat) kind : f32,
  @location(5) lp : vec3f,
  @location(6) ln : vec3f,
  @location(7) @interpolate(flat) sc : vec4f,
};
// 12 floats per instance: x,y,z, sx,sy,sz, rotY, r,g,b, seed, kind (0 box, 0.25 plain wall, 0.4 rock, 1 gable roof, 2 pine, 3 flag)
struct Inst { a : vec4f, b : vec4f, c : vec4f };
@group(1) @binding(0) var<storage, read> insts : array<Inst>;
fn corner(k : u32, kind : f32) -> vec3f {
  var P = array<vec3f, 8>(vec3f(-0.5,0.0,-0.5), vec3f(0.5,0.0,-0.5), vec3f(0.5,0.0,0.5), vec3f(-0.5,0.0,0.5),
                          vec3f(-0.5,1.0,-0.5), vec3f(0.5,1.0,-0.5), vec3f(0.5,1.0,0.5), vec3f(-0.5,1.0,0.5));
  var p = P[k];
  if (p.y > 0.5) {
    if (kind > 0.5 && kind < 1.5) { p.z = 0.0; }          // gable roof: ridge along x
    else if (kind > 1.5 && kind < 2.5) { p.x = 0.0; p.z = 0.0; } // pine: four-sided spire
  }
  return p;
}
@vertex fn vs(@builtin(vertex_index) vi : u32, @builtin(instance_index) ii : u32) -> VSOut {
  var I = array<vec3u, 12>(vec3u(0u,2u,1u), vec3u(0u,3u,2u), vec3u(4u,5u,6u), vec3u(4u,6u,7u),
    vec3u(0u,1u,5u), vec3u(0u,5u,4u), vec3u(3u,7u,6u), vec3u(3u,6u,2u),
    vec3u(1u,2u,6u), vec3u(1u,6u,5u), vec3u(0u,4u,7u), vec3u(0u,7u,3u));
  let ins = insts[ii];
  let swap = ins.c.w > 9.5;                         // a tree or house that is a model when near (models.js)
  let kind = select(ins.c.w, ins.c.w - 10.0, swap);
  let pos = ins.a.xyz;
  let sc = vec3f(ins.a.w, ins.b.x, ins.b.y);
  let rot = ins.b.z;
  let tri = I[vi / 3u];
  // face normal from the triangle (flat shading, correct for every shape)
  let p0 = corner(tri.x, kind) * sc; let p1 = corner(tri.y, kind) * sc; let p2 = corner(tri.z, kind) * sc;
  var lp = corner(tri[vi % 3u], kind) * sc;
  var ln = cross(p1 - p0, p2 - p0);
  if (dot(ln, ln) < 1e-8) { ln = vec3f(0.0, 1.0, 0.0); }
  if (kind > 2.5) { // prayer flag flutter
    lp.z += sin(u.camTime.w * 6.0 + ins.c.z * 9.0 + lp.x * 4.0) * 0.12 * (lp.y / max(sc.y, 0.01));
  }
  let c = cos(rot); let s = sin(rot);
  var o : VSOut;
  o.wp = pos + vec3f(lp.x * c - lp.z * s, lp.y, lp.x * s + lp.z * c);
  o.nrm = normalize(vec3f(ln.x * c - ln.z * s, ln.y, ln.x * s + ln.z * c));
  o.col = vec3f(ins.b.w, ins.c.x, ins.c.y);
  o.ly = lp.y / max(sc.y, 0.01);
  o.kind = kind;
  o.lp = lp; o.ln = normalize(ln); o.sc = vec4f(sc, ins.c.z);
  o.pos = clipRel((pos - u.camTime.xyz) + vec3f(lp.x * c - lp.z * s, lp.y, lp.x * s + lp.z * c));
  if (swap && distance(pos.xz, u.camTime.xz) < u.sun.w) { o.pos = vec4f(0.0, 0.0, 2.0, 1.0); }   // the model is drawn here
  return o;
}
fn h21(p : vec2f) -> f32 { return fract(sin(dot(p, vec2f(127.1, 311.7))) * 43758.5453); }
// stone and brick: block courses with mortar, per-block tone, shadowed edges, damp base, rain streaks and window recesses
// the front of a tall box, in relief: how to shade the wall, and what (if anything) shows there instead of it
struct Face { f : f32, trim : f32, glass : f32, lit : f32, dark : f32 };
// uv: along the wall and up it (m); V: toward the camera, along, up and out of the wall; px: metres to a pixel
fn facade(uv : vec2f, w : f32, H : f32, seed : f32, V : vec3f, px : f32) -> Face {
  var o = Face(1.0, 0.0, 0.0, 0.0, 0.0);
  let nb = max(1.0, floor(w / 3.2 + 0.01)); let bw = w / nb; let gx = (uv.x + w * 0.5) / bw; let gy = (uv.y - 1.0) / 3.4;
  let cx = (fract(gx) - 0.5) * bw; let wy = fract(gy) * 3.4; let fl = floor(gy); let cell = vec2f(floor(gx), fl);
  let fine = 1.0 - smoothstep(0.06, 0.22, px); let e = px * 0.75;
  // the top: a cornice on brackets, with the shadow it throws
  let dn = H - uv.y;
  if (dn < 0.42) { o.trim = 0.8; o.f = 1.08; }
  else if (dn < 0.8) { o.f = mix(0.8, select(0.62, 1.05, fract(uv.x / 0.62) < 0.42), fine); }
  else if (dn < 1.15) { o.f = 0.86; }
  if (fl < 0.0 || 1.0 + (fl + 1.0) * 3.4 > H - 0.75) { return o; }
  // a string course at each floor
  if (wy > 3.2) { o.trim = 0.7; o.f = 1.06; } else if (wy > 3.04) { o.f *= 0.8; }
  let arch = step(0.5, fract(seed * 3.7)) * 0.75; let hw = 0.6; let top = 2.5 - cx * cx * arch;
  let d = min(hw - abs(cx), min(wy - 0.85, top - wy));                  // how far inside the opening
  let sun = smoothstep(0.0, 0.2, u.sun.y) * (1.0 - u.env.x);
  if (abs(cx) < hw + 0.38 && wy > 2.72 && wy < 2.86) { o.trim = 1.0; o.f = 1.1; }        // the sunshade
  else if (abs(cx) < hw + 0.34 && wy > 2.1 && wy <= 2.72 && d < 0.0) { o.f *= mix(1.0, 0.74, fine * (0.4 + 0.6 * sun)); }
  if (abs(cx) < hw + 0.26 && wy > 0.68 && wy < 0.8) { o.trim = 1.0; o.f = 1.12; }         // the sill
  else if (abs(cx) < hw + 0.24 && wy > 0.5 && wy <= 0.68) { o.f *= mix(1.0, 0.8, fine); }
  if (d > -0.15 && d <= 0.0) { o.trim = 0.9; o.f = select(1.04, 0.9, d > -0.05); }        // the raised frame
  let open = smoothstep(-e, e, d);
  if (open > 0.0) {   // look through the opening, 25 cm into the wall: the glass, or the side of the recess
    let q = vec2f(cx, wy) - V.xy / max(V.z, 0.12) * 0.25 * fine; let dq = min(hw - abs(q.x), min(q.y - 0.85, 2.5 - q.x * q.x * arch - q.y));
    if (dq < 0.0) { o.f = mix(o.f, select(0.62, 0.42, q.y > wy), open); o.trim *= 1.0 - open; }
    else if (fine > 0.2 && (abs(q.x) < 0.035 || abs(q.y - 1.75) < 0.03 || dq < 0.05)) { o.trim = 0.75; o.f = 0.8; }
    else { o.glass = open; o.lit = step(0.6, fract(cell.x * 0.618 + cell.y * 0.377 + seed * 5.3)); o.trim *= 1.0 - open; }
  }
  return o;
}
fn masonry(in : VSOut) -> f32 {
  let an = abs(in.ln);
  let sc = in.sc.xyz;
  let lp = in.lp;
  let seed = in.sc.w;
  var uv = vec2f(lp.x, lp.z); var w = sc.x; var side = false;
  if (an.x > 0.7) { uv = vec2f(lp.z, lp.y); w = sc.z; side = true; }
  else if (an.z > 0.7) { uv = vec2f(lp.x, lp.y); side = true; }
  let big = max(sc.x, sc.z) > 2.5 && sc.y > 0.8;
  var f = 1.0;
  // courses: 0.5 m high, blocks about 1 m, every other course offset
  let ch = select(0.5, 0.8, !side);
  let cy = uv.y / ch;
  let row = floor(cy);
  let bx = uv.x / 1.05 + select(0.0, 0.5, fract(row * 0.5) > 0.25);
  let col = floor(bx);
  let fw = max(fwidth(uv.y / 0.5), fwidth(uv.x / 1.05));
  if (in.kind > 0.35) {   // raw rock: uneven beds and stains, no blocks
    let bed = vnoise2(in.wp.y * 0.55 + vnoise2(in.wp.x * 0.05, in.wp.z * 0.05) * 6.0, (in.wp.x + in.wp.z) * 0.03);
    return (0.62 + 0.34 * bed + 0.34 * vnoise2(uv.x * 0.45 + seed * 3.0, uv.y * 0.3)) * select(1.05, 1.0, side);
  }
  if (!big) { return 1.0; }
  if (min(sc.x, sc.z) < 1.2) { return 0.97; }   // steps, bands and thin slabs: plain stone, no edge shading or streaks
  let aa = 1.0 - smoothstep(0.08, 0.3, fw);         // fade the fine detail out with distance (no shimmer)
  let ex = min(fract(bx), 1.0 - fract(bx)) * 1.05;
  let ey = min(fract(cy), 1.0 - fract(cy)) * ch;
  let mortar = 1.0 - smoothstep(0.015, 0.045, min(ex, ey));
  let tone = 0.9 + 0.2 * h21(vec2f(col, row) + seed * 17.0);
  f *= mix(1.0, tone * (1.0 - mortar * 0.28), aa);
  // shadowed edges and corners: soft darkening near the box edges, like bevelled stone
  let hs = sc * 0.5;
  var d = 1e3;
  if (an.y < 0.7) { d = min(d, hs.y - abs(lp.y - hs.y)); }
  if (an.x < 0.7) { d = min(d, hs.x - abs(lp.x)); }
  if (an.z < 0.7) { d = min(d, hs.z - abs(lp.z)); }
  f *= 0.84 + 0.16 * smoothstep(0.0, 0.35, d);
  if (side) {
    // damp, darker base and lighter weathered top; rain streaks running down from the top
    f *= mix(0.72, 1.0, smoothstep(0.0, 2.5, lp.y));
    let streak = h21(vec2f(floor(uv.x * 1.6), seed * 31.0));
    f *= 1.0 - 0.12 * aa * step(0.72, streak) * smoothstep(sc.y * 0.3, sc.y, lp.y);
  } else {
    f *= 1.04;   // tops catch the sky
  }
  return f;
}
@fragment fn fs(in : VSOut, @builtin(front_facing) ff : bool) -> @location(0) vec4f {
  var n = normalize(in.nrm);
  if (dot(n, u.camTime.xyz - in.wp) < 0.0) { n = -n; }   // a visible face always faces the camera (boxes are convex)
  let sun = normalize(u.sun.xyz);
  var alb = in.col;
  var wrap = 0.0;
  if (in.kind > 1.5 && in.kind < 2.5) {           // pine: darker at the base, lighter sunlit tips
    alb *= 0.65 + 0.6 * in.ly;
    wrap = 0.35;
  }
  if (in.kind > 2.5) { wrap = 0.6; }               // thin cloth lets light through
  // derivatives must be taken in uniform control flow: compute both detail factors for every fragment, then pick
  let mas = masonry(in);
  let rt = in.lp.y * 3.2;
  let raa = clamp(fwidth(rt) * 1.5, 0.0, 1.0);
  // the relief on the walls of big plain boxes
  var up2 = vec2f(in.lp.x, in.lp.y); var ww = in.sc.x; if (abs(in.ln.x) > 0.7) { up2.x = in.lp.z; ww = in.sc.z; }
  let mpx = length(fwidth(in.lp)) * 0.6;   // from the box's own numbers: world ones are too coarse this far out
  let roofF = mix(1.0, 0.82 + 0.18 * smoothstep(0.0, 0.25, fract(rt)), 1.0 - raa) * (0.8 + 0.2 * in.ly);
  if (in.kind < 0.5) { alb *= mas; }
  var fc = Face(1.0, 0.0, 0.0, 0.0, 0.0); let toV = normalize(u.camTime.xyz - in.wp);
  let wins = in.kind < 0.1 && fract(in.sc.w * 7.13) > 0.3;   // the others, when they are halls and not thin walls, get the same in blind arches
  if (in.kind < 0.35 && in.sc.y > 4.5 && ww > 5.0 && abs(in.ln.y) < 0.3 && (wins || (min(in.sc.x, in.sc.z) > 6.0 && in.sc.y > 6.0))) {
    let tw = normalize(vec3f(-n.z, 0.0, n.x)); let sg = select(-sign(in.lp.z), sign(in.lp.x), abs(in.ln.x) > 0.7);
    fc = facade(up2, ww, in.sc.y, in.sc.w, vec3f(dot(toV, tw) * sg, toV.y, dot(toV, n)), mpx);
    alb = mix(alb, mix(in.col, vec3f(0.92, 0.89, 0.82), 0.45), fc.trim) * fc.f;
    if (!wins) { alb *= mix(1.0, 0.82, fc.glass); fc.glass = 0.0; }
  }
  if (in.kind > 0.5 && in.kind < 1.5) { alb *= roofF; }   // roof: tile or slate rows, darker at the eaves
  let ndl = (dot(n, sun) + wrap) / (1.0 + wrap) * sunlit(in.wp - u.camTime.xyz, n);
  let skyAmb = vec3f(0.36, 0.42, 0.52) * (0.6 + 0.4 * n.y) + vec3f(0.07, 0.10, 0.17) * u.env.x;
  var col = alb * (skyAmb + sunCol() * max(ndl, 0.0) * 1.5 * (1.0 - 0.5 * u.env.x));
  if (fc.glass > 0.0) {
    let r = reflect(-toV, n); let fr = 0.2 + 0.6 * pow(1.0 - max(dot(n, toV), 0.0), 3.0); let day = 1.0 - u.env.x;
    var gl = vec3f(0.045, 0.06, 0.075) * (0.4 + 0.6 * day) + mix(vec3f(0.26, 0.24, 0.20), vec3f(0.50, 0.66, 0.90), smoothstep(-0.1, 0.4, r.y)) * fr * day + vec3f(1.5, 1.25, 0.9) * pow(max(dot(r, sun), 0.0), 60.0) * day;
    gl += vec3f(2.9, 1.25, 0.2) * fc.lit * u.env.x;
    col = mix(col, gl, fc.glass);
  }
  let dist = length(in.wp - u.camTime.xyz);
  col = applyFog(col, dist, in.wp.y);
  return vec4f(col, 1.0);
}
`;

// the real 3D models (models.js): one shared set of points, 12 floats per instance: x,y,z (from the
// camera), sx,sy,sz, rotY, r,g,b, pitch, roll
const MODEL_SHADER = SHADER_COMMON + `
struct VSOut {
  @builtin(position) pos : vec4f,
  @location(0) rel : vec3f,    // from the camera
  @location(4) wy : f32,
  @location(1) nrm : vec3f,
  @location(2) col : vec3f,
  @location(3) shine : f32,
};
struct Inst { a : vec4f, b : vec4f, c : vec4f };
@group(1) @binding(0) var<storage, read> insts : array<Inst>;
fn turn(v : vec3f, rot : f32, pitch : f32, roll : f32) -> vec3f {   // pitch, roll, heading: the same order as vbody (vehicles.js)
  let cp = cos(pitch); let sp = sin(pitch); let cr = cos(roll); let sr = sin(roll); let c = cos(rot); let s = sin(rot);
  let y1 = v.y * cp + v.z * sp; let z1 = -v.y * sp + v.z * cp;
  let x2 = v.x * cr - y1 * sr; let y2 = v.x * sr + y1 * cr;
  return vec3f(x2 * c - z1 * s, y2, x2 * s + z1 * c);
}
@vertex fn vs(@builtin(instance_index) ii : u32, @location(0) p : vec3f, @location(1) n : vec4f, @location(2) c : vec4f) -> VSOut {
  let ins = insts[ii];
  let sc = vec3f(ins.a.w, ins.b.x, ins.b.y);
  var o : VSOut;
  let rel = ins.a.xyz + turn(p * sc, ins.b.z, ins.c.z, ins.c.w);
  o.rel = rel; o.wy = rel.y + u.camTime.y;
  o.nrm = turn(normalize(n.xyz / sc), ins.b.z, ins.c.z, ins.c.w);
  o.col = c.rgb * mix(vec3f(1.0), vec3f(ins.b.w, ins.c.x, ins.c.y), c.a);
  o.shine = n.w;
  o.pos = clipRel(rel);
  return o;
}
@fragment fn fs(in : VSOut) -> @location(0) vec4f {
  let toCam = -in.rel;
  let dist = length(toCam);
  let v = toCam / max(dist, 0.001);
  var n = normalize(in.nrm);
  let sun = normalize(u.sun.xyz);
  let ndl = max(dot(n, sun), 0.0) * sunlit(in.rel, n);
  // the same light as the box props, so models and boxes side by side match
  let skyAmb = vec3f(0.36, 0.42, 0.52) * (0.6 + 0.4 * n.y) + vec3f(0.07, 0.10, 0.17) * u.env.x;   // and a little moonlight
  var col = in.col * (skyAmb + sunCol() * ndl * 1.5 * (1.0 - 0.5 * u.env.x));
  let g = max(in.shine, 0.0);
  if (g > 0.01) {   // gilding, paint, glass and chrome: the sun's glint, and the sky or the ground mirrored at a glance
    let day = 1.0 - 0.85 * u.env.x;
    let r = reflect(-v, n);
    let fr = 0.06 + 0.5 * pow(1.0 - max(dot(n, v), 0.0), 4.0);
    let sky = mix(vec3f(0.30, 0.27, 0.22), vec3f(0.55, 0.72, 0.98), smoothstep(-0.15, 0.35, r.y)) * day;
    let h = normalize(sun + v);
    col += mix(vec3f(1.0), in.col * 1.6, 0.6) * (sky * fr + vec3f(1.5, 1.25, 0.95) * pow(max(dot(n, h), 0.0), 48.0) * 1.4 * day * smoothstep(0.0, 0.1, ndl)) * g;
  }
  if (in.shine < -0.5 && in.col.r < 0.3) {   // window glass: by day it holds the sky, or the street
    let r = reflect(-v, n); let fr = 0.22 + 0.6 * pow(1.0 - max(dot(n, v), 0.0), 3.0);
    col = mix(col * 0.5, mix(vec3f(0.26, 0.24, 0.20), vec3f(0.50, 0.66, 0.90), smoothstep(-0.1, 0.4, r.y)), fr * (1.0 - u.env.x)) + vec3f(1.5, 1.25, 0.9) * pow(max(dot(r, sun), 0.0), 60.0) * (1.0 - u.env.x);
  }
  if (in.shine < -0.5) { col += (in.col * 0.6 + vec3f(0.95, 0.42, 0.06)) * u.env.x * 2.6; }   // lamps and windows after dark
  return vec4f(applyFog(col, dist, in.wy), 1.0);
}
`;

// monastery: same instancing, golden roof look via color baked in instances
// windsock: pole cylinder + cone that waves with time
// grass (garden.js): tufts made here point by point. 12 floats each: from where they were gathered x,y,z, turn, size, r,g,b, ring, flowers.
// The first 12: the camera from that point, how far each ring reaches, and you from that point
const GRASS_SHADER = SHADER_COMMON + `
struct VSOut { @builtin(position) pos : vec4f, @location(0) rel : vec3f, @location(1) col : vec3f, @location(2) up : f32, @location(3) lit : f32 };
struct Inst { a : vec4f, b : vec4f, c : vec4f };
@group(1) @binding(0) var<storage, read> insts : array<Inst>;
fn gh(a : f32, b : f32) -> f32 { return fract(sin(a * 12.9898 + b * 78.233) * 43758.5453); }
@vertex fn vs(@builtin(vertex_index) vi : u32, @builtin(instance_index) ii : u32) -> VSOut {
  let H = insts[0]; let I = insts[ii]; let ring = i32(I.c.x + 0.5); let tp = I.a.xyz - H.a.xyz; let dh = length(tp.xz);   // from the camera
  let s = I.b.x * (1.0 - smoothstep(H.b[ring] * 0.6, H.b[ring], dh)) * select(select(1.0, smoothstep(2.0, 7.0, dh), ring == 1), smoothstep(14.0, 32.0, dh), ring == 2);
  let per = select(3u, 9u, ring == 0); let bid = vi / per; let k = vi % per; let b = f32(bid); let ph = I.a.w;
  let flower = I.c.y > 0.5 && bid < 5u;
  // where this blade stands in the tuft, and its shape
  let an = gh(b, ph) * 6.2832; let R = array<f32, 3>(0.52, 1.25, 3.1)[ring]; let rr = sqrt(gh(b + 7.0, ph)) * R;
  let hh = (0.2 + 0.36 * gh(b + 3.0, ph) + select(0.0, 0.16, flower)) * s * array<f32, 3>(1.0, 1.12, 1.3)[ring];
  let w = array<f32, 3>(0.013, 0.034, 0.10)[ring]; let lean = 0.06 + 0.2 * gh(b + 5.0, ph); let dir = gh(b + 11.0, ph) * 6.2832;
  var t = 0.0; var side = 0.0;   // how far up the blade, and which edge
  if (ring > 0) { t = select(0.0, 1.0, k == 2u); side = select(1.0, -1.0, k == 0u) * (1.0 - t); }
  else {
    let P = array<vec2f, 5>(vec2f(-1.0, 0.0), vec2f(1.0, 0.0), vec2f(-0.75, 0.55), vec2f(0.75, 0.55), vec2f(0.0, 1.0));
    let q = P[array<u32, 9>(0u, 1u, 3u, 0u, 3u, 2u, 2u, 3u, 4u)[k]]; t = q.y; side = q.x;
    if (flower) { if (k < 3u) { t = select(0.0, 1.0, k == 2u); side = select(0.6, -0.6, k == 0u) * (1.0 - t); } else { t = 1.0; side = 0.0; } }
  }
  let x0 = tp.x + cos(an) * rr * s; let z0 = tp.z + sin(an) * rr * s;
  // the wind goes across it in slow waves, and it leans away from you
  let gx = x0 + u.camTime.x; let gz = z0 + u.camTime.z; let T = u.camTime.w;
  let wave = sin(gx * 0.35 + gz * 0.22 - T * 1.6) * 0.09 + sin(gx * 0.9 - gz * 0.7 - T * 2.9 + ph) * 0.04 + 0.05 * min(1.0, length(u.fogD.zw) * 0.2);
  let away = vec2f(cos(an) * rr, sin(an) * rr) - (H.c.xy - I.a.xz); let ad = length(away); let push = (1.0 - smoothstep(0.25, 0.9, ad)) * 0.45;
  let bend = vec2f(cos(dir), sin(dir)) * lean * t * t + (vec2f(0.8, 0.6) * wave + away / max(ad, 0.05) * push) * t * t * (hh / 0.5);
  var p = vec3f(x0 + bend.x - sin(dir) * side * w, tp.y + hh * t * (1.0 - push), z0 + bend.y + cos(dir) * side * w);
  // light from below to above: dark tp the root, pale tp the tip
  let dk = vec3f(0.228, 0.290, 0.133); let md = vec3f(0.44, 0.525, 0.243); let lt = vec3f(0.69, 0.745, 0.376);
  let tt = select(t, 0.25 + 0.55 * t, ring > 0);
  var col = select(mix(dk, md, tt / 0.55), mix(md, lt, (tt - 0.55) / 0.45), tt > 0.55) * I.b.yzw;
  col = mix(col, col * vec3f(0.72, 1.08, 0.62), u.season.x); col = mix(col, vec3f(0.66, 0.57, 0.34) * (0.6 + 0.5 * tt), u.season.w * 0.45);
  if (flower && ring == 0 && k > 2u) { let pa = f32(k) * 2.0944 + select(0.0, 1.0472, k > 5u) + ph; p += vec3f(cos(pa), 0.25, sin(pa)) * 0.05; col = select(vec3f(0.94, 0.52, 0.76), select(vec3f(0.98, 0.94, 0.98), vec3f(1.0, 0.80, 0.25), fract(ph * 3.7) > 0.6), fract(ph * 5.1) > 0.5); }
  if (s < 0.04) { p = tp; }
  var o : VSOut; o.rel = p; o.col = col; o.up = tt; o.lit = sunlit(vec3f(x0, tp.y + 0.05, z0), vec3f(0.0, 1.0, 0.0)); o.pos = clipRel(p); return o;
}
@fragment fn fs(in : VSOut) -> @location(0) vec4f {
  let sun = normalize(u.sun.xyz); let dist = length(in.rel);
  // thin leaves: lit from above like the turf, and glowing a little when the sun is behind them
  let back = pow(max(dot(in.rel / max(dist, 0.01), sun), 0.0), 3.0) * (1.0 - u.env.x);
  var col = in.col * (vec3f(0.36, 0.42, 0.52) + sunCol() * in.lit * (max(sun.y, 0.0) * 1.35 * (1.0 - 0.4 * u.env.x) + back * 0.6 * in.up));
  return vec4f(applyFog(col, dist, in.rel.y + u.camTime.y), 1.0);
}
`;

const SOCK_SHADER = SHADER_COMMON + `
struct VSOut {
  @builtin(position) pos : vec4f,
  @location(0) wp : vec3f,
  @location(1) nrm : vec3f,
  @location(2) uv : vec2f,
};
struct SO { pos : vec4f, kind : vec4f }; // pos.xyz, kind.x: 0 pole 1 sock
@group(1) @binding(0) var<storage, read> objs : array<SO>;
@vertex fn vs(@location(0) local : vec4f, @builtin(instance_index) ii : u32) -> VSOut {  // xyz + uv.x in u
  let o = objs[ii];
  var p = local.xyz;
  var nrm = normalize(vec3f(local.x, 0.5, local.z));
  if (o.kind.x > 0.5) {
    // sock streams downwind (kind.yz = wind xz), droops in light air, flutters toward the tail
    let w = vec2f(o.kind.y, o.kind.z);
    let ws = length(w);
    var d = vec2f(0.0, 1.0);
    if (ws > 0.01) { d = w / ws; }
    let droop = 1.0 - clamp(ws / 3.0, 0.0, 1.0);
    let t = local.y;
    let rad = mix(0.42, 0.20, t);
    let perp = vec3f(-d.y, 0.0, d.x);
    let flut = sin(u.camTime.w * 7.0 - t * 6.0) * 0.08 * t;
    p = vec3f(d.x, -droop * 0.9, d.y) * t * 3.2 + perp * (local.x * rad + flut) + vec3f(0.0, local.z * rad, 0.0);
    nrm = normalize(perp * local.x + vec3f(0.0, local.z, 0.0));
  } else {
    p = local.xyz * vec3f(0.12, 6.0, 0.12);
  }
  var o2 : VSOut;
  o2.wp = o.pos.xyz + p;
  o2.nrm = nrm;
  o2.uv = vec2f(local.w, o.kind.x);
  o2.pos = clipRel((o.pos.xyz - u.camTime.xyz) + p);
  return o2;
}
@fragment fn fs(in : VSOut) -> @location(0) vec4f {
  let sun = normalize(u.sun.xyz);
  var col = vec3f(0.55, 0.56, 0.6);
  if (in.uv.y > 0.5) {
    col = select(vec3f(0.95, 0.93, 0.9), vec3f(1.0, 0.32, 0.04), fract(in.uv.x * 2.5) < 0.5);
  }
  var c = col * (0.35 + 0.8 * abs(dot(normalize(in.nrm), sun)));
  let dist = length(in.wp - u.camTime.xyz);
  c = applyFog(c, dist, in.wp.y);
  return vec4f(c, 1.0);
}
`;

// birds: instanced, orbit + flap in the shader
const BIRD_SHADER = SHADER_COMMON + `
struct VSOut {
  @builtin(position) pos : vec4f,
  @location(0) wp : vec3f,
  @location(1) col : vec3f,
};
struct Inst { p0 : vec4f, p1 : vec4f, p2 : vec4f };
@group(1) @binding(0) var<storage, read> insts : array<Inst>;
@vertex fn vs(@location(0) local : vec2f, @builtin(instance_index) ii : u32) -> VSOut {
  let b = insts[ii];
  let T = b.p1.z;                       // orbit period
  let ang = b.p0.w + u.camTime.w * (6.2831853 / T) * b.p2.z;
  let r = b.p1.x;
  let cx = b.p0.x + cos(ang) * r;
  let cz = b.p0.z + sin(ang) * r;
  let cy = b.p0.y + u.camTime.w * b.p1.y * 0.0 + sin(u.camTime.w * 0.21 + b.p0.w) * 30.0;
  let flap = sin(u.camTime.w * 5.0 + b.p2.x * 20.0) * 0.35;
  let lwx = local.x * b.p2.y;           // wing half-span
  let lwy = local.y * b.p2.y * 0.22 + abs(local.x) * flap * b.p2.y * 0.5;
  // orient tangent to orbit
  let tx = -sin(ang) * sign(b.p2.z); let tz = cos(ang) * sign(b.p2.z);
  let wx = cx + lwx * tx;
  let wz = cz + lwx * tz;
  var o : VSOut;
  o.wp = vec3f(wx, cy + lwy, wz);
  o.col = vec3f(0.09, 0.08, 0.08);
  o.pos = clipRel(o.wp - u.camTime.xyz);
  return o;
}
@fragment fn fs(in : VSOut) -> @location(0) vec4f {
  let dist = length(in.wp - u.camTime.xyz);
  var c = applyFog(in.col, dist, in.wp.y);
  return vec4f(c, 1.0);
}
`;

// clouds: instanced soft billboards
const CLOUD_SHADER = SHADER_COMMON + `
struct VSOut {
  @builtin(position) pos : vec4f,
  @location(0) uv : vec2f,
  @location(1) seed : f32,
  @location(2) tint : vec4f,   // storm puffs (storms.js): x seed, y brightness, z opacity, w 1; the fair-weather clouds have w 0
  @location(3) wp : vec3f,
  @location(4) @interpolate(flat) powder : vec3f,   // w 2: a small puff of powder, smoke or dust in this colour
};
struct Inst { p0 : vec4f, p1 : vec4f, p2 : vec4f };
@group(1) @binding(0) var<storage, read> insts : array<Inst>;
@vertex fn vs(@location(0) corner : vec2f, @builtin(instance_index) ii : u32) -> VSOut {
  let c = insts[ii];
  let toCam = normalize(vec2f(u.camTime.x - c.p0.x, u.camTime.z - c.p0.z));
  let rx = vec3f(-toCam.y, 0.0, toCam.x);
  let up = vec3f(0.0, 1.0, 0.0);
  var wp = vec3f(c.p0.x, c.p0.y, c.p0.z)
    + rx * corner.x * c.p1.x + up * corner.y * c.p1.y * 0.5
    + vec3f(toCam.x, 0.0, toCam.y) * corner.x * 0.0;
  if (c.p2.w > 1.5) { let f = normalize(u.camTime.xyz - c.p0.xyz); wp = c.p0.xyz + rx * corner.x * c.p1.x + cross(f, rx) * corner.y * c.p1.x; }   // facing the eye from above and below too
  if (c.p2.w > 2.5 && c.p2.w < 3.5) { let q = corner * c.p1.x; wp = c.p0.xyz + vec3f(q.x, q.x * c.p1.z + q.y * c.p1.w, q.y); }   // the pilot's shadow, lying on the slope
  let mark = c.p2.w > 3.5 && c.p2.w < 5.5;   // a footprint or a length of track, pressed into the ground
  if (mark) { let cy = cos(c.p0.w); let sy = sin(c.p0.w); let q = vec2f(cy, -sy) * corner.x * c.p1.x + vec2f(sy, cy) * corner.y * c.p1.y; wp = c.p0.xyz + vec3f(q.x, q.x * c.p1.z + q.y * c.p1.w, q.y); }
  var o : VSOut;
  o.uv = corner; o.powder = vec3f(c.p0.w, c.p1.z, c.p1.w);
  o.seed = c.p2.x;
  o.tint = c.p2; o.wp = wp;
  if (c.p2.w > 4.5 && c.p2.w < 5.5) { o.tint.x = c.p2.x + corner.y * c.p1.y; }   // metres along the track, so the tread runs on from piece to piece
  o.pos = clipRel(wp - u.camTime.xyz);
  return o;
}
fn pnoise(p : vec2f) -> f32 { return vnoise2(p.x, p.y); }
// how deep a mark is pressed at p (-1..1 across and along): shape 0/1 left and right boot, 2 a hoof, 3 a camel's pad
fn printDeep(p0 : vec2f, k : f32) -> f32 {
  if (k > 2.5) { let q = vec2f(abs(p0.x) - 0.34, p0.y * 0.95); return smoothstep(1.0, 0.75, length(p0)) * smoothstep(0.02, 0.2, abs(p0.x) + 0.12 * step(p0.y, 0.1)) * (0.7 + 0.3 * smoothstep(0.5, 0.1, length(q))); }
  if (k > 1.5) { let q = vec2f((abs(p0.x) - 0.44) / 0.4, p0.y / 0.9 + 0.12 * abs(p0.x)); return smoothstep(1.05, 0.8, length(q)); }
  var p = p0; p.x = p.x * select(-1.0, 1.0, k < 0.5) + 0.16 * p.y * p.y * sign(p.y) * 0.5;
  let ball = length((p - vec2f(0.02, 0.4)) / vec2f(0.74, 0.54)); let heel = length((p - vec2f(0.0, -0.62)) / vec2f(0.58, 0.33)); let waist = length((p - vec2f(0.1, -0.12)) / vec2f(0.4, 0.42));
  let sole = max(smoothstep(1.04, 0.86, ball), smoothstep(1.05, 0.84, heel)); let bars = 0.72 + 0.28 * smoothstep(-0.3, 0.3, sin(p.y * 30.0 + abs(p.x) * 5.0));
  return max(sole * bars, 0.45 * smoothstep(1.0, 0.6, waist));
}
// shape 0 a knobbly bike tyre, 1 a ski, 2 a skate's cut, 3 a jeep's tyre. m: metres along the track
fn trackDeep(x : f32, m : f32, k : f32) -> f32 {
  if (k > 2.5) { let g = smoothstep(0.05, 0.12, abs(abs(x) - 0.35)); return smoothstep(1.0, 0.82, abs(x)) * (0.55 + 0.45 * smoothstep(-0.2, 0.3, sin(m * 78.0 + abs(x) * 5.0)) * g); }
  if (k > 1.5) { return smoothstep(1.0, 0.1, abs(x)); }
  if (k > 0.5) { return smoothstep(1.0, 0.8, abs(x)) * (0.8 + 0.2 * smoothstep(0.1, 0.25, abs(x))); }
  let row = abs(fract(m * 11.0 + step(0.33, abs(x)) * 0.5) - 0.5) * 2.0; return smoothstep(1.0, 0.8, abs(x)) * (0.42 + 0.58 * smoothstep(0.35, 0.55, row));
}
fn markColour(in : VSOut) -> vec4f {
  let surf = in.tint.y - 4.0 * floor(in.tint.y * 0.25); let k = floor(in.tint.y * 0.25); let cy = cos(in.powder.x); let sy = sin(in.powder.x); let sun = normalize(u.sun.xyz);
  let s2 = vec2f(sun.x * cy - sun.z * sy, sun.x * sy + sun.z * cy) * smoothstep(0.0, 0.15, sun.y); let e = 0.07; var d = 0.0; var g = vec2f(0.0);
  if (in.tint.w < 4.5) { d = printDeep(in.uv, k); g = vec2f(printDeep(in.uv + vec2f(e, 0.0), k) - printDeep(in.uv - vec2f(e, 0.0), k), printDeep(in.uv + vec2f(0.0, e), k) - printDeep(in.uv - vec2f(0.0, e), k)); }
  else { d = trackDeep(in.uv.x, in.tint.x, k); g = vec2f(trackDeep(in.uv.x + e, in.tint.x, k) - trackDeep(in.uv.x - e, in.tint.x, k), trackDeep(in.uv.x, in.tint.x + 0.008, k) - trackDeep(in.uv.x, in.tint.x - 0.008, k)); }
  // the wall away from the sun catches the light, the wall under it is in shade
  let dist = length(in.wp - u.camTime.xyz); let lit = dot(g, s2) * (1.0 - smoothstep(8.0, 25.0, dist));
  var dark = vec3f(0.1, 0.072, 0.045); var light = vec3f(0.5, 0.4, 0.27); if (surf > 1.5) { dark = vec3f(0.4, 0.5, 0.68); light = vec3f(1.05, 1.06, 1.1); } else if (surf > 0.5) { dark = vec3f(0.3, 0.21, 0.12); light = vec3f(1.0, 0.84, 0.6); }
  let a = clamp(d * 0.55 + abs(lit) * 0.75, 0.0, 0.92) * in.tint.z * (1.0 - smoothstep(45.0, 75.0, dist));
  return vec4f(applyFog(mix(dark, light, smoothstep(0.05, 0.6, lit)) * (1.0 - 0.8 * u.env.x), dist, in.wp.y), a);
}
@fragment fn fs(in : VSOut) -> @location(0) vec4f {
  let d = length(in.uv);
  if (in.tint.w > 5.5) {   // a flame: white-hot inside, its own colour at the ragged edge, as bright at night as by day
    let n = pnoise(in.uv * 2.2 + vec2f(in.tint.x * 5.3, -u.camTime.w * 9.0 + in.tint.x)); let b = smoothstep(1.0, 0.1, d + (0.5 - n) * 0.7);
    return vec4f(mix(in.powder, vec3f(2.6, 2.1, 1.3), b * b * 0.75) * 1.5, clamp(b * in.tint.z, 0.0, 1.0));
  }
  if (in.tint.w > 3.5) { return markColour(in); }
  if (in.tint.w > 2.5) { let s = 1.0 - smoothstep(0.0, 1.0, d); return vec4f(applyFog(vec3f(0.03, 0.03, 0.045), length(in.wp - u.camTime.xyz), in.wp.y), s * in.tint.z); }
  if (in.tint.w > 1.5) {
    // powder: thick in the middle, torn into wisps toward the edge, lit by the sun from its side and fading with the night
    let q = in.uv * 1.9 + vec2f(in.tint.x * 13.7, in.tint.x * 7.3) + vec2f(0.0, -u.camTime.w * 0.12);
    let n = pnoise(q) * 0.6 + pnoise(q * 2.3 + 5.1) * 0.28 + pnoise(q * 5.1 + 9.7) * 0.12;
    let body = smoothstep(1.0, 0.0, d + (0.5 - n) * 0.9);
    let lit = mix(0.55, 1.12, smoothstep(-0.8, 0.8, in.uv.y + (n - 0.5) * 1.2)) * (1.0 - 0.75 * u.env.x);
    let near = smoothstep(0.4, 3.0, length(in.wp - u.camTime.xyz));   // thins away as it passes the eye
    return vec4f(applyFog(in.powder * lit, length(in.wp - u.camTime.xyz), in.wp.y), clamp(body * in.tint.z * near * smoothstep(1.0, 0.8, d), 0.0, 1.0));
  }
  if (in.tint.w > 0.5) {
    // storm puff: soft grey, darker underneath and darker at night, hazed with distance like the land
    var sa = smoothstep(1.0, 0.25, d) * (0.5 + 0.5 * pnoise(in.uv * 2.6 + vec2f(in.tint.x * 13.0, in.tint.x * 7.0))) * in.tint.z;
    let lum = in.tint.y * mix(0.7, 1.12, smoothstep(-0.9, 0.9, in.uv.y)) * (1.0 - 0.72 * u.env.x);
    var sc = vec3f(lum * 0.95, lum, lum * 1.06);
    sc = applyFog(sc, length(in.wp - u.camTime.xyz) * 0.6, in.wp.y);
    return vec4f(sc, sa);
  }
  var a = smoothstep(1.0, 0.15, d);
  let pp = in.uv * 3.0 + vec2f(in.seed * 17.0, in.seed * 31.0);
  a *= 0.6 + 0.4 * pnoise(pp);
  a *= 0.75;
  let warm = mix(vec3f(1.06, 1.04, 1.0), vec3f(1.05, 0.78, 0.55), lowSun());
  let shade = mix(vec3f(0.64, 0.70, 0.80), vec3f(0.55, 0.45, 0.50), lowSun());
  let c = mix(shade, warm, smoothstep(0.4, -0.6, in.uv.y));
  return vec4f(c, a);
}
`;

// lines + dynamic meshes (wing, pod, pilot): vertex color per draw, model mat in obj uniform
const DYN_SHADER = SHADER_COMMON + `
struct VSOut {
  @builtin(position) pos : vec4f,
  @location(0) wp : vec3f,
  @location(1) nrm : vec3f,
  @location(2) lp : vec3f,
  @location(3) ln : vec3f,
};
struct Obj {
  rot : mat4x4f,   // heading/roll/pitch rotation + offset from the camera
  colA : vec4f,    // rgb color, a: 1 cloth / 0 hard surface
  mode : vec4f,    // x: 1 unlit, y: specular strength, z: 1 canopy pattern, w: canopy design
  tipC : vec4f,    // canopy tip colour
};
@group(1) @binding(0) var<uniform> obj : Obj;
@vertex fn vs(@location(0) lp : vec3f, @location(1) ln : vec3f) -> VSOut {
  var o : VSOut;
  let w = obj.rot * vec4f(lp, 1.0);
  o.wp = w.xyz + u.camTime.xyz;
  o.nrm = (obj.rot * vec4f(ln, 0.0)).xyz;
  o.lp = lp; o.ln = ln;
  o.pos = clipRel(w.xyz);
  return o;
}
@fragment fn fs(in : VSOut, @builtin(front_facing) ff : bool) -> @location(0) vec4f {
  if (obj.mode.x > 0.5) {
    let dl = length(in.wp - u.camTime.xyz);
    return vec4f(applyFog(obj.colA.xyz, dl, in.wp.y), 1.0);
  }
  var n = normalize(in.nrm);
  let ao = clamp(length(in.nrm) * 1.03, 0.0, 1.0);   // the pilot's folds and hollows: a shorter normal, less light (tools/hero.js)
  if (!ff && obj.mode.z > 0.5) { n = -n; }
  let sun = normalize(u.sun.xyz);
  let V = normalize(u.camTime.xyz - in.wp);
  var base = obj.colA.xyz;
  var trans = 0.0;
  if (obj.mode.z > 0.5) {
    // canopy: orange centre, grey tips, a white chevron, darker cell seams and ribs
    let sx = in.lp.x / 11.8 + 0.5;                 // 0..1 across the span
    let cell = sx * 28.0;
    let ax = abs(in.lp.x);
    let chordT = clamp(0.5 - in.lp.z / 2.5, 0.0, 1.0); // 0 leading edge .. 1 trailing edge
    base = obj.colA.xyz;
    let design = obj.mode.w;
    if (design > 0.5 && design < 1.5) {          // prayer flags: blue, white, red, green, yellow cell bands
      var PF = array<vec3f, 5>(vec3f(0.15, 0.35, 0.85), vec3f(0.95, 0.95, 0.95), vec3f(0.85, 0.12, 0.10), vec3f(0.12, 0.55, 0.25), vec3f(0.98, 0.80, 0.12));
      base = PF[u32(floor(cell / 2.0)) % 5u];
    } else if (design > 2.5 && design < 3.5) {  // mor pankh: peacock-blue cells, each with a green-gold-blue eye
      let ex = fract(cell) - 0.5; let ez = (chordT - 0.5) * 3.0; let er = sqrt(ex * ex + ez * ez);
      base = mix(obj.colA.xyz, obj.tipC.xyz, smoothstep(0.2, 0.9, chordT));
      base = mix(base, vec3f(0.85, 0.7, 0.15), 1.0 - smoothstep(0.34, 0.38, er));
      base = mix(base, vec3f(0.1, 0.55, 0.35), 1.0 - smoothstep(0.25, 0.29, er));
      base = mix(base, vec3f(0.05, 0.12, 0.45), 1.0 - smoothstep(0.13, 0.17, er));
    } else if (design > 3.5) {                   // kamal: lotus petals, white at the tips, deep pink at the centre
      let pet = abs(fract(cell / 2.0) - 0.5) * 2.0;
      base = mix(vec3f(0.88, 0.25, 0.48), obj.colA.xyz, smoothstep(0.0, 0.5, ax / 5.9));
      base = mix(base, obj.tipC.xyz, smoothstep(0.55, 1.0, ax / 5.9) * (0.6 + 0.4 * pet));
      base *= 0.9 + 0.1 * (1.0 - pet);
    } else {
      base = mix(base, obj.tipC.xyz, smoothstep(3.7, 3.9, ax));
    }
    let chev = abs(chordT - 0.25 - ax * 0.07);
    base = mix(base, vec3f(0.95, 0.94, 0.92), (1.0 - smoothstep(0.035, 0.05, chev)) * step(ax, 3.7));
    let seam = 1.0 - smoothstep(0.0, 0.07, min(fract(cell), 1.0 - fract(cell)));
    base *= 1.0 - seam * 0.35;
    let under = step(in.ln.y, 0.0);
    // intakes: dark mouths on the lower leading edge
    base = mix(base, base * 0.15, under * (1.0 - smoothstep(0.03, 0.07, chordT)) * step(0.15, fract(cell)) * step(fract(cell), 0.85));
    base = mix(base, base * vec3f(0.80, 0.72, 0.70), under * 0.4);
    trans = 0.55;
  }
  let ndl = dot(n, sun); let lit = sunlit(in.wp - u.camTime.xyz, n);
  let skin = step(8.5, obj.mode.w);
  let diff = lit * max(ndl, 0.0) * sqrt(ao) * (1.0 - 0.12 * skin);
  // light through the cloth when the sun is behind it (canopy glows from below)
  let back = max(-ndl, 0.0) * trans + max(dot(n, -sun), 0.0) * 0.15 * obj.colA.a;
  var skyAmb = vec3f(0.36, 0.42, 0.52) * (0.6 + 0.4 * n.y) * ao;
  if (obj.mode.z < 0.5) { skyAmb = skyAmb * 1.3 + vec3f(0.24, 0.19, 0.13) * (0.7 - 0.3 * n.y) * ao * (1.0 - 0.7 * u.env.x); }   // the pilot: light back off the ground too
  let soft = skin * max(0.0, 0.35 - abs(ndl - 0.05)) * vec3f(0.55, 0.17, 0.08);   // light bleeding through skin where it turns from the sun
  var col = base * (skyAmb + soft * ao + sunCol() * diff * 1.5) + base * vec3f(1.0, 0.55, 0.2) * back;
  // specular + sky reflection for pod shell, helmet, visor
  let H = normalize(sun + V);
  let spec = pow(max(dot(n, H), 0.0), 60.0) * obj.mode.y * lit;
  let fres = pow(1.0 - max(dot(n, V), 0.0), 4.0) * obj.mode.y * 0.5;
  col += vec3f(1.3, 1.05, 0.8) * spec + vec3f(0.45, 0.55, 0.75) * fres;
  let dist = length(in.wp - u.camTime.xyz);
  col = applyFog(col, dist, in.wp.y);
  return vec4f(col, 1.0);
}
`;

// thermal markers: dust devils lifting off the fields and smoke columns, soft rising billboards
const SMOKE_SHADER = SHADER_COMMON + `
struct VSOut {
  @builtin(position) pos : vec4f,
  @location(0) uv : vec2f,
  @location(1) col : vec4f,
  @location(2) wp : vec3f,
};
struct Inst { p0 : vec4f, p1 : vec4f, p2 : vec4f }; // p0 base xyz + phase; p1 height, radius, period, size; p2 rgb + opacity
@group(1) @binding(0) var<storage, read> insts : array<Inst>;
@vertex fn vs(@location(0) corner : vec2f, @builtin(instance_index) ii : u32) -> VSOut {
  let c = insts[ii];
  let t = fract(u.camTime.w / c.p1.z + c.p0.w);
  let swirl = c.p0.w * 40.0 + u.camTime.w * 0.6;
  let r = c.p1.y * (0.25 + t);
  // columns lean downwind as they rise (wind passed in fogD.zw)
  let center = vec3f(c.p0.x + cos(swirl) * r + u.fogD.z * t * 60.0,
                     c.p0.y + t * c.p1.x,
                     c.p0.z + sin(swirl) * r + u.fogD.w * t * 60.0);
  let size = c.p1.w * (0.4 + t * 1.6);
  let toCam = normalize(u.camTime.xyz - center);
  let right = normalize(cross(vec3f(0.0, 1.0, 0.0), toCam));
  let up = cross(toCam, right);
  let wp = center + (right * corner.x + up * corner.y) * size;
  var o : VSOut;
  o.uv = corner;
  o.col = vec4f(c.p2.xyz, c.p2.w * smoothstep(0.0, 0.12, t) * (1.0 - t));
  o.wp = wp;
  o.pos = clipRel(wp - u.camTime.xyz);
  return o;
}
@fragment fn fs(in : VSOut) -> @location(0) vec4f {
  let d = length(in.uv);
  let a = (1.0 - smoothstep(0.3, 1.0, d)) * in.col.a * (0.75 + 0.25 * vnoise2(in.uv.x * 3.0 + in.col.a * 50.0, in.uv.y * 3.0));
  let sun = normalize(u.sun.xyz);
  var col = in.col.rgb * (0.55 + 0.6 * max(sun.y + 0.4, 0.0)) + vec3f(0.25, 0.12, 0.02) * (1.0 - d);
  let dist = length(in.wp - u.camTime.xyz);
  col = applyFog(col, dist, in.wp.y);
  return vec4f(col, a);
}
`;

// the glow of lamps, flames and the sun, and the shafts of light from it: worked out on a picture a quarter as wide and
// high (a sixteenth of the points), since a soft halo has no fine detail to lose. rgb the halo, a the shafts / 12
const POST_VS = `
struct PostU { params : vec4f, grade : vec4f, fx : vec4f, fx2 : vec4f }; // x exposure, y bloomK, z time, w aspect · grade rgb · fx: speed, sun uv, sun vis · fx2: golden hour, the part of the image in use x, y
@group(0) @binding(0) var<uniform> pu : PostU;
@group(0) @binding(1) var hdr : texture_2d<f32>;
@group(0) @binding(2) var samp : sampler;
struct VSOut { @builtin(position) pos : vec4f, @location(0) uv : vec2f };
@vertex fn vs(@builtin(vertex_index) vi : u32) -> VSOut {
  var p = array<vec2f, 3>(vec2f(-1.0, -1.0), vec2f(3.0, -1.0), vec2f(-1.0, 3.0));
  var o : VSOut;
  o.pos = vec4f(p[vi], 0.0, 1.0);
  o.uv = vec2f((p[vi].x + 1.0) * 0.5, 1.0 - (p[vi].y + 1.0) * 0.5);
  return o;
}
fn lum(c : vec3f) -> f32 { return dot(c, vec3f(0.2126, 0.7152, 0.0722)); }
`;
// the picture is drawn into the top left of its image, pu.fx2.yz of it each way (game.js: a smaller picture with nothing
// made again); in.uv runs over the screen, so every look into the image goes through that part of it, never past its edge
const GLOW_SHADER = POST_VS + `
@fragment fn fs(in : VSOut) -> @location(0) vec4f {
  let dims = vec2f(textureDimensions(hdr));
  let px = 1.0 / dims;
  let S = pu.fx2.yz; let lim = S - 0.5 * px; let c0 = in.uv * S;
  // bloom: a dense golden-angle spiral of taps with a gaussian fall-off, so bright lamps get a smooth halo
  // instead of ring-shaped ghost copies; only really bright light (lamps, flames, the sun) blooms
  var bl = vec3f(0.0);
  var bw = 0.0;
  let sc = dims.y * S.y / 900.0;
  for (var i = 0; i < 36; i++) {
    let fi = f32(i) + 0.5;
    let rn = sqrt(fi / 36.0);
    let a = fi * 2.39996;
    let rr = rn * 14.0 * sc;
    let w = exp(-rn * rn * 3.0);
    let s = textureSampleLevel(hdr, samp, min(c0 + vec2f(cos(a), sin(a)) * px * rr, lim), 0.0).rgb;
    let l = max(s.r, max(s.g, s.b));
    bl += min(s, vec3f(3.0)) * smoothstep(1.1, 2.4, l) * w;
    bw += w;
  }
  var shafts = 0.0;
  // sun shafts: march toward the sun on screen, gather bright sky
  if (pu.fx.w > 0.01) {
    let sp = pu.fx.yz;
    var sh = 0.0;
    let dlt = (sp - in.uv) / 20.0;
    var uv = in.uv;
    var dec = 1.0;
    for (var i = 0; i < 20; i++) {
      uv += dlt;
      let s = textureSampleLevel(hdr, samp, min(clamp(uv, vec2f(0.001), vec2f(0.999)) * S, lim), 0.0).rgb;
      sh += smoothstep(1.2, 3.0, lum(s)) * dec;
      dec *= 0.93;
    }
    shafts = sh;
  }
  return vec4f(bl / bw * 0.9 * pu.params.y, shafts / 12.0);
}
`;
// post: tonemap + the glow + vignette + FXAA-lite
const POST_SHADER = POST_VS + `
@group(0) @binding(3) var glow : texture_2d<f32>;
fn aces(x : vec3f) -> vec3f {
  let a = 2.51; let b = 0.03; let c = 2.43; let d = 0.59; let e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), vec3f(0.0), vec3f(1.0));
}
fn hash(p : vec2f) -> f32 { return fract(sin(dot(p, vec2f(12.9898, 78.233))) * 43758.5453); }
@fragment fn fs(in : VSOut) -> @location(0) vec4f {
  let dims = vec2f(textureDimensions(hdr));
  let px = 1.0 / dims;
  let S = pu.fx2.yz; let lim = S - 0.5 * px; let c0 = in.uv * S;   // the part of the image the picture is in (GLOW_SHADER)
  let speed = pu.fx.x;
  let q = in.uv - 0.5;
  let r2 = dot(q, q);
  var col = textureSampleLevel(hdr, samp, min(c0, lim), 0.0).rgb;   // sharp: no fringe or speed blur
  let gl = textureSampleLevel(glow, samp, min(c0, S - 0.5 / vec2f(textureDimensions(glow))), 0.0);
  col += gl.rgb;
  // the shafts of light, and a few lens glints
  if (pu.fx.w > 0.01) {
    let sp = pu.fx.yz;
    let sh = gl.a * 12.0;
    let warm = mix(vec3f(1.0, 0.92, 0.78), vec3f(1.0, 0.62, 0.32), pu.fx2.x);
    col += warm * sh * 0.045 * pu.fx.w;
    let axis = vec2f(0.5) - sp;
    for (var g = 1; g <= 3; g++) {
      let gp = sp + axis * (0.55 * f32(g));
      let d = length((in.uv - gp) * vec2f(pu.params.w, 1.0));
      let rad = 0.02 + 0.025 * f32(g);
      col += warm * vec3f(0.6, 0.8, 1.0) * (1.0 - smoothstep(rad * 0.6, rad, d)) * 0.05 * pu.fx.w;
    }
  }
  // FXAA-lite
  let lC = lum(col);
  let lN = lum(textureSampleLevel(hdr, samp, min(c0 + vec2f(0.0, px.y), lim), 0.0).rgb);
  let lS = lum(textureSampleLevel(hdr, samp, min(c0 - vec2f(0.0, px.y), lim), 0.0).rgb);
  let lE = lum(textureSampleLevel(hdr, samp, min(c0 + vec2f(px.x, 0.0), lim), 0.0).rgb);
  let lW = lum(textureSampleLevel(hdr, samp, min(c0 - vec2f(px.x, 0.0), lim), 0.0).rgb);
  let lMax = max(lC, max(max(lN, lS), max(lE, lW)));
  let lMin = min(lC, min(min(lN, lS), min(lE, lW)));
  if (lMax - lMin > 0.12) {
    let dir = vec2f(-(lE - lW), lN - lS);
    let soft = textureSampleLevel(hdr, samp, min(c0 + normalize(dir + vec2f(1e-5)) * px * 1.2, lim), 0.0).rgb;
    col = mix(col, (col + soft) * 0.5, 0.65);
  }
  col = aces(col * pu.params.x * pu.grade.rgb);
  // grading: richer colour, a gentle S-curve, cool shadows and warm highlights (warmer at golden hour)
  let L = lum(col);
  col = mix(vec3f(L), col, 1.12 + pu.fx2.x * 0.1);
  col = col + (col - col * col) * 0.18 - (col * col * (1.0 - col)) * 0.08;
  col = mix(col * vec3f(0.94, 0.98, 1.06), col, smoothstep(0.0, 0.5, L));
  col = mix(col, col * mix(vec3f(1.02, 1.0, 0.97), vec3f(1.08, 0.97, 0.86), pu.fx2.x), smoothstep(0.45, 1.0, L));
  // vignette, flash, grain
  col *= 1.0 - r2 * 0.45;
  col += (hash(in.uv * dims + vec2f(pu.params.z * 61.0, 0.0)) - 0.5) * 0.025;
  return vec4f(col, 1.0);
}
`;

// ---- endless-run actors: glowing rings (procedural torus) and beams (eagles, pylons, cables) ----
// 16 floats per instance: a=(x,y,z,kind) b=(bx,by,bz | yaw,radius) c=(r,g,b,emissive) d=(thick,pulse,0,0)
// kind < 3.5: ring of type kind centred at a.xyz, plane facing yaw b.x, radius b.w, tube d.x
// kind >= 4: beam (box) from a.xyz to b.xyz, width b.w, height d.x
const ACTOR_SHADER = SHADER_COMMON + `
struct VSOut {
  @builtin(position) pos : vec4f,
  @location(0) wp : vec3f,
  @location(1) nrm : vec3f,
  @location(2) col : vec3f,
  @location(3) em : f32,
  @location(4) uv : vec2f,
  @location(5) gl : f32,
  @location(6) @interpolate(flat) cc : vec4f,   // coins, power-ups and flowers: centre from the camera, radius · garlands: w is the number of flower heads
  @location(7) @interpolate(flat) cn : vec4f,   // x: which way the coin faces, the picture on a power-up or the kind of ring · w: 6 coin, 7 power-up, 1 ring
};
struct Inst { a : vec4f, b : vec4f, c : vec4f, d : vec4f };
@group(1) @binding(0) var<storage, read> insts : array<Inst>;
const MAJ = 48u; const MINS = 8u;
// smooth solid (vehicles, animals, boulders): a lathe from A to B. Radius runs r0 -> r1 along the axis and is shaped by a
// superellipse profile (pe 2 = ellipsoid, pe 8+ = rounded cylinder); fl squashes the cross-section, rl rolls it about the axis
const SAL = 12u; const SAR = 16u;
fn solidPt(t : f32, th : f32, A : vec3f, f : vec3f, sd : vec3f, tp : vec3f, L : f32, r0 : f32, r1 : f32, pe : f32, fl : f32) -> vec3f {
  let s = abs(2.0 * t - 1.0);
  let prof = pow(max(1.0 - pow(max(s, 1e-5), pe), 0.0), 1.0 / pe);
  let r = mix(r0, r1, t) * prof;
  return A + f * (t * L) + sd * (cos(th) * r) + tp * (sin(th) * r * fl);
}
@vertex fn vs(@builtin(vertex_index) vi : u32, @builtin(instance_index) ii : u32) -> VSOut {
  let ins = insts[ii];
  var o : VSOut;
  o.col = ins.c.xyz; o.em = ins.c.w;
  if (ins.a.w < -0.5) {
    // smooth solid: a.w = -1 - gloss
    var du0 = array<f32, 6>(0.0, 1.0, 0.0, 1.0, 1.0, 0.0);
    var dv0 = array<f32, 6>(0.0, 0.0, 1.0, 0.0, 1.0, 1.0);
    let q = vi / 6u; let c = vi % 6u;
    let i = q / SAR; let j = q % SAR;
    let tt = 0.5 - 0.5 * cos(3.14159265 * (f32(i) + du0[c]) / f32(SAL));
    let th = (f32(j) + dv0[c]) / f32(SAR) * 6.2831853;
    let A = ins.a.xyz; let ax = ins.b.xyz - A; let L = max(length(ax), 0.001); let f = ax / L;
    var up = vec3f(0.0, 1.0, 0.0);
    if (abs(f.y) > 0.95) { up = vec3f(1.0, 0.0, 0.0); }
    let sd0 = normalize(cross(up, f)); let tp0 = cross(f, sd0);
    let cr = cos(ins.d.w); let sr = sin(ins.d.w);
    let sd = sd0 * cr + tp0 * sr; let tp = tp0 * cr - sd0 * sr;
    let r0 = ins.b.w; let r1 = ins.d.x; let pe = max(ins.d.y, 1.2); let fl = ins.d.z;
    let P = solidPt(tt, th, A, f, sd, tp, L, r0, r1, pe, fl);
    var n = f;
    if (tt < 0.004) { n = -f; } else if (tt < 0.996) {
      let e = 0.004;
      let Pt = solidPt(min(tt + e, 1.0), th, A, f, sd, tp, L, r0, r1, pe, fl) - solidPt(max(tt - e, 0.0), th, A, f, sd, tp, L, r0, r1, pe, fl);
      let Pa = solidPt(tt, th + 0.02, A, f, sd, tp, L, r0, r1, pe, fl) - solidPt(tt, th - 0.02, A, f, sd, tp, L, r0, r1, pe, fl);
      n = cross(Pa, Pt);
      let lc = length(n);
      if (lc < 1e-9) { n = sd * cos(th) + tp * sin(th); } else { n = n / lc; }
      if (dot(n, P - (A + f * (tt * L))) < 0.0) { n = -n; }
    }
    o.wp = P; o.nrm = n; o.uv = vec2f(3.0, tt); o.gl = -1.0 - ins.a.w;
  } else if (ins.a.w < 3.5) {
    var du = array<f32, 6>(0.0, 1.0, 0.0, 1.0, 1.0, 0.0);
    var dv = array<f32, 6>(0.0, 0.0, 1.0, 0.0, 1.0, 1.0);
    let q = vi / 6u; let c = vi % 6u;
    let i = q / MINS; let j = q % MINS;
    let uu = (f32(i) + du[c]) / f32(MAJ) * 6.2831853;
    let vv = (f32(j) + dv[c]) / f32(MINS) * 6.2831853;
    let R = ins.b.w; let r = ins.d.x * (1.0 + 0.12 * ins.d.y * sin(u.camTime.w * 8.0));
    let cu = cos(uu); let su = sin(uu); let cv = cos(vv); let sv = sin(vv);
    let lp = vec3f((R + r * cv) * cu, (R + r * cv) * su, r * sv);
    let ln = vec3f(cv * cu, cv * su, sv);
    let yaw = ins.b.x; let cy = cos(yaw); let sy = sin(yaw);
    o.wp = ins.a.xyz + vec3f(lp.x * cy + lp.z * sy, lp.y, -lp.x * sy + lp.z * cy);
    o.nrm = vec3f(ln.x * cy + ln.z * sy, ln.y, -ln.x * sy + ln.z * cy);
    o.uv = vec2f(uu, vv); o.cn = vec4f(ins.a.w, 0.0, 0.0, 1.0); o.cc.w = max(8.0, floor(6.2831853 * R / max(ins.d.x * 1.5, 0.02)));
  } else if (ins.a.w > 5.5) {
    // a coin, a power-up or a flower: one quad facing the eye; the round body is worked out for every pixel in fs
    if (vi >= 6u) { o.pos = vec4f(0.0, 0.0, 2.0, 1.0); return o; }
    var cu = array<f32, 6>(-1.0, 1.0, -1.0, 1.0, 1.0, -1.0);
    var cv = array<f32, 6>(-1.0, -1.0, 1.0, -1.0, 1.0, 1.0);
    let C = ins.a.xyz; let toCam = normalize(-C); let R = ins.b.w; let dC = max(length(C), R * 1.2);
    var sideV = cross(vec3f(0.0, 1.0, 0.0), toCam); if (dot(sideV, sideV) < 1e-4) { sideV = vec3f(1.0, 0.0, 0.0); }
    let rt = normalize(sideV); let upv = cross(toCam, rt);
    o.wp = C + (rt * cu[vi] + upv * cv[vi]) * R * 1.03 / sqrt(max(1.0 - R * R / (dC * dC), 0.1));
    o.nrm = toCam; o.cc = vec4f(C, R); o.cn = vec4f(ins.b.x, ins.b.y, 0.0, ins.a.w);
  } else if (ins.a.w > 4.5) {
    // round sprite (dust, sparks, feathers, aim dots): camera-facing quad shaded like a small ball
    if (vi >= 6u) { o.pos = vec4f(0.0, 0.0, 2.0, 1.0); return o; }
    var cu = array<f32, 6>(-1.0, 1.0, -1.0, 1.0, 1.0, -1.0);
    var cv = array<f32, 6>(-1.0, -1.0, 1.0, -1.0, 1.0, 1.0);
    let C = ins.a.xyz; let toCam = normalize(-C);
    let rt = normalize(cross(vec3f(0.0, 1.0, 0.0), toCam)); let upv = cross(toCam, rt);
    o.wp = C + (rt * cu[vi] + upv * cv[vi]) * ins.b.w;
    o.nrm = toCam; o.uv = vec2f(cu[vi] + 10.0, cv[vi]); // uv.x > 5 marks a sprite
  } else {
    if (vi >= 36u) { o.pos = vec4f(0.0, 0.0, 2.0, 1.0); return o; }
    var P = array<vec3f, 8>(vec3f(-0.5,-0.5,0.0), vec3f(0.5,-0.5,0.0), vec3f(0.5,-0.5,1.0), vec3f(-0.5,-0.5,1.0),
                            vec3f(-0.5,0.5,0.0), vec3f(0.5,0.5,0.0), vec3f(0.5,0.5,1.0), vec3f(-0.5,0.5,1.0));
    var I = array<vec3u, 12>(vec3u(0u,2u,1u), vec3u(0u,3u,2u), vec3u(4u,5u,6u), vec3u(4u,6u,7u),
      vec3u(0u,1u,5u), vec3u(0u,5u,4u), vec3u(3u,7u,6u), vec3u(3u,6u,2u),
      vec3u(1u,2u,6u), vec3u(1u,6u,5u), vec3u(0u,4u,7u), vec3u(0u,7u,3u));
    let A = ins.a.xyz; let B = ins.b.xyz;
    let ax = B - A; let L = max(length(ax), 0.001); let f = ax / L;
    var up = vec3f(0.0, 1.0, 0.0);
    if (abs(f.y) > 0.95) { up = vec3f(1.0, 0.0, 0.0); }
    let side = normalize(cross(up, f)); let top = cross(f, side);
    let tri = I[vi / 3u];
    let p0 = P[tri.x]; let p1 = P[tri.y]; let p2 = P[tri.z];
    let p = P[tri[vi % 3u]];
    let sc = vec3f(ins.b.w, ins.d.x, L);
    let toW = mat3x3f(side, top, f);
    o.wp = A + toW * (p * sc);
    o.nrm = normalize(toW * cross((p1 - p0) * sc, (p2 - p0) * sc));
    o.uv = vec2f(p.z, 0.0);
  }
  o.pos = clipRel(o.wp); o.wp += u.camTime.xyz;   // the instances are offsets from the camera
  return o;
}
fn seg2(p : vec2f, a : vec2f, b : vec2f) -> f32 { let q = p - a; let e = b - a; return length(q - e * clamp(dot(q, e) / dot(e, e), 0.0, 1.0)); }
// how high a coin's face stands at p (the face is the unit disc): a raised rim, a ring of beads, the rupee sign or the wheel of 24 spokes
fn coinFace(p : vec2f, back : f32) -> f32 {
  let d = length(p); let a = atan2(p.y, p.x);
  var h = smoothstep(0.86, 0.9, d) * 1.0;
  let bd = vec2f((fract(a * 7.0028) - 0.5) / 7.0028 * 0.79, d - 0.79); h = max(h, 0.7 * smoothstep(0.034, 0.016, length(bd)));
  if (back > 0.5) {
    h = max(h, smoothstep(0.045, 0.02, abs(d - 0.56))); h = max(h, smoothstep(0.13, 0.1, d));
    let sp = abs(fract(a * 3.8197) - 0.5) / 3.8197 * d; h = max(h, smoothstep(0.02, 0.006, sp) * step(d, 0.56));
  } else {
    let q = p * 1.12; var s = min(seg2(q, vec2f(-0.3, 0.42), vec2f(0.32, 0.42)), seg2(q, vec2f(-0.3, 0.19), vec2f(0.32, 0.19)));
    let c = q - vec2f(-0.06, 0.18); if (c.x > 0.0) { s = min(s, abs(length(c) - 0.24)); }
    s = min(s, seg2(q, vec2f(-0.3, -0.06), vec2f(-0.06, -0.06))); s = min(s, seg2(q, vec2f(-0.17, -0.06), vec2f(0.2, -0.5)));
    h = max(h, smoothstep(0.066, 0.036, s));
  }
  return h;
}
// the picture on a power-up: 0 a bolt, 1 a magnet, 2 a shield, 3 x2. Distance from its lines
fn powIcon(p : vec2f, k : f32) -> f32 {
  if (k < 0.5) { return min(min(seg2(p, vec2f(0.16, 0.6), vec2f(-0.2, 0.04)), seg2(p, vec2f(-0.2, 0.04), vec2f(0.2, 0.04))), seg2(p, vec2f(0.2, 0.04), vec2f(-0.14, -0.58))) - 0.085; }
  if (k < 1.5) { let q = p - vec2f(0.0, 0.1); var d = min(seg2(p, vec2f(-0.33, 0.1), vec2f(-0.33, -0.42)), seg2(p, vec2f(0.33, 0.1), vec2f(0.33, -0.42))); if (q.y > 0.0) { d = min(d, abs(length(q) - 0.33)); } return max(d - 0.125, 0.045 - abs(p.y + 0.18)); }
  if (k < 2.5) { let w = select(0.44 * sqrt(max(1.0 - p.y * p.y / 0.36, 0.0)), 0.44, p.y > 0.0); let o = max(abs(p.x) - w, max(p.y - 0.46, -0.6 - p.y)); return min(abs(o + 0.05) - 0.05, max(o + 0.17, -p.x)); }
  let q = p - vec2f(0.27, 0.16); var d = min(seg2(p, vec2f(-0.52, 0.02), vec2f(-0.16, -0.36)), seg2(p, vec2f(-0.16, 0.02), vec2f(-0.52, -0.36)));
  if (q.y > -0.02 || q.x > 0.1) { d = min(d, abs(length(q) - 0.21)); }
  return min(min(d, seg2(p, vec2f(0.42, 0.02), vec2f(0.08, -0.4))), seg2(p, vec2f(0.08, -0.4), vec2f(0.5, -0.4))) - 0.075;
}
// what polished metal sees: warm ground, a bright horizon, the sky and the sun
fn metalSky(r : vec3f, sun : vec3f) -> vec3f {
  let day = 1.0 - 0.82 * u.env.x;
  return (mix(vec3f(0.26, 0.19, 0.12), vec3f(0.55, 0.68, 0.9), smoothstep(-0.2, 0.3, r.y)) + vec3f(0.9, 0.75, 0.5) * exp(-abs(r.y) * 7.0) * 0.6) * day
    + vec3f(1.5, 1.25, 0.95) * (pow(max(dot(r, sun), 0.0), 120.0) * 5.0 + pow(max(dot(r, sun), 0.0), 10.0) * 0.5) * day;
}
// a marigold's petals: rings of ruffled tips, deep orange between them. p from the middle of the head, 1 at its edge
fn marigold(p : vec2f, base : vec3f) -> vec3f {
  let d = length(p); let a = atan2(p.y, p.x); let ring = floor(d * 4.0);
  let tip = fract(d * 4.0 + 0.22 * sin(a * (7.0 + ring * 4.0) + ring * 1.7));
  return mix(base * vec3f(0.5, 0.36, 0.3), mix(base, vec3f(1.0, 0.8, 0.2), 0.35), smoothstep(0.0, 0.75, tip)) * (1.08 - 0.45 * d * d);
}
fn coinColour(in : VSOut) -> vec4f {   // w 0: the ray misses
  let C = in.cc.xyz; let R = in.cc.w; let rd = normalize(in.wp - u.camTime.xyz); let sun = normalize(u.sun.xyz); let dist = length(C);
  let up = vec3f(0.0, 1.0, 0.0); var col = vec3f(0.0);
  if (in.cn.w > 6.5) {   // power-up (picture 0-3) or a marigold head (4)
    let b = dot(C, rd); let q = b * b - (dot(C, C) - R * R); if (q < 0.0) { return vec4f(0.0); }
    let N = (rd * (b - sqrt(q)) - C) / R; let vC = C / max(dist, 0.001); var rv = cross(up, vC); if (dot(rv, rv) < 1e-4) { rv = vec3f(1.0, 0.0, 0.0); }
    let rt = normalize(rv); let p = vec2f(dot(N, rt), dot(N, cross(vC, rt))); let lam = max(dot(N, sun) * 0.6 + 0.4, 0.0) * (1.0 - 0.8 * u.env.x);
    if (in.cn.x > 3.5) { col = marigold(p, in.col) * (0.4 + 1.1 * lam) + in.col * in.em * 0.25; }
    else {   // a glass capsule: dark and clear in the middle, bright at the rim, the picture glowing inside
      let f = pow(1.0 - max(dot(N, -rd), 0.0), 2.0); let refl = reflect(rd, N); let ic = powIcon(p * 1.18, in.cn.x); let px = clamp(dist * 0.0016 / R, 0.02, 0.3);
      col = in.col * (0.1 + 0.16 * (p.y * 0.5 + 0.5)) + in.col * f * 1.7 + metalSky(refl, sun) * (0.08 + 0.35 * f);
      col += in.col * exp(-max(ic, 0.0) * 9.0) * 0.55; col = mix(col, vec3f(1.5, 1.45, 1.3), 1.0 - smoothstep(-px, px, ic));
    }
    return vec4f(applyFog(col, dist * 0.5, C.y + u.camTime.y), 1.0);
  }
  // a coin: a short cylinder facing (sin, 0, cos) of its turn. The near face first, then the milled edge
  let n = vec3f(sin(in.cn.x), 0.0, cos(in.cn.x)); let h = R * 0.085; let dn = dot(rd, n); let s = select(1.0, -1.0, dn > 0.0); var N = n * s; var cav = 1.0; var hit = false;
  if (abs(dn) > 1e-4) {
    let q = rd * ((dot(C, n) + s * h) / dn) - C; let w = q - n * dot(q, n);
    if (dot(w, w) <= R * R) {
      hit = true; let rt = cross(n, up) * s; let p = vec2f(dot(w, rt), w.y) / R; let back = select(0.0, 1.0, s < 0.0);
      let e = max(0.014, dist * 0.0012 / R); let fine = 1.0 - smoothstep(0.05, 0.22, dist * 0.0016 / R); let h0 = coinFace(p, back);
      let g = vec2f(coinFace(p + vec2f(e, 0.0), back) - coinFace(p - vec2f(e, 0.0), back), coinFace(p + vec2f(0.0, e), back) - coinFace(p - vec2f(0.0, e), back)) / (2.0 * e) * 0.06 * fine;
      N = normalize(N - rt * g.x - up * g.y - (rt * p.x + up * p.y) * 0.1); cav = mix(0.8, 0.56 + 0.58 * h0, fine);
    }
  }
  if (!hit) {
    let pr = rd - n * dn; let oc = -C + n * dot(C, n); let aa = dot(pr, pr); let bb = dot(oc, pr); let dd = bb * bb - aa * (dot(oc, oc) - R * R);
    if (dd < 0.0 || aa < 1e-6) { return vec4f(0.0); }
    let q = rd * ((-bb - sqrt(dd)) / aa) - C; if (abs(dot(q, n)) > h) { return vec4f(0.0); }
    let m = normalize(q - n * dot(q, n)); let a = atan2(m.y, dot(m, cross(up, n))); N = normalize(m + cross(n, m) * sin(a * 110.0) * 0.35 * (1.0 - smoothstep(0.01, 0.05, dist * 0.0016 / R))); cav = 0.85;
  }
  let lam = max(dot(N, sun), 0.0) * (1.0 - 0.8 * u.env.x);
  col = in.col * (metalSky(reflect(rd, N), sun) * 1.15 + vec3f(0.06 + 0.3 * lam)) * cav + in.col * in.em * (0.1 + 0.9 * u.env.x) * cav;
  return vec4f(applyFog(col, dist * 0.6, C.y + u.camTime.y), 1.0);
}
@fragment fn fs(in : VSOut, @builtin(front_facing) ff : bool) -> @location(0) vec4f {
  if (in.cn.w > 5.5) { let q = coinColour(in); if (q.w < 0.5) { discard; } return vec4f(q.xyz, 1.0); }
  var n = normalize(in.nrm);
  if (!ff) { n = -n; }
  if ((in.cn.w > 0.5 || in.uv.x <= 5.0) && dot(n, u.camTime.xyz - in.wp) < 0.0) { n = -n; }   // boxes: always light the face we see
  if (in.cn.w < 0.5 && in.uv.x > 5.0) { // sprite: discard outside the disc, bend the normal into a ball
    let q = in.uv - vec2f(10.0, 0.0); let rr = dot(q, q);
    if (rr > 1.0) { discard; }
    let t2 = normalize(cross(vec3f(0.0, 1.0, 0.0), n)); let u2 = cross(n, t2);
    n = normalize(n * sqrt(1.0 - rr) + t2 * q.x + u2 * q.y);
  }
  let sun = normalize(u.sun.xyz);
  let lit = sunlit(in.wp - u.camTime.xyz, n); let ndl = max(dot(n, sun), 0.0) * lit;
  var alb = in.col;
  var em = in.em;
  if (in.cn.w > 0.5) {   // the rings of the course
    if (in.cn.x < 0.5) {   // a garland of marigold heads, every other one paler
      let q = vec2f(in.uv.x / 6.2831853 * in.cc.w, in.uv.y / 6.2831853 * 5.0); let row = floor(q.y); let c = vec2f(q.x + 0.5 * (row - 2.0 * floor(row * 0.5)), q.y);
      let pale = step(0.5, fract(floor(c.x) * 0.5 + 0.25 * row)); alb = marigold((fract(c) - 0.5) * 2.0, mix(in.col, in.col * 0.6 + vec3f(0.42, 0.32, 0.03), pale)); em *= 0.45;
    } else if (in.cn.x < 1.5) {   // wind: bright streaks running round the ring
      let s = 0.5 + 0.5 * sin(in.uv.x * 9.0 + in.uv.y * 2.0 - u.camTime.w * 5.0); alb = mix(in.col * 0.45, vec3f(0.92, 0.98, 1.0), s * s); em *= 0.35 + 0.8 * s * s;
    } else if (in.cn.x > 2.5) {   // a gate of prayer flags: blue, white, red, green, yellow, with a seam between
      let f = in.uv.x / 6.2831853 * 40.0; let k = floor(f) - 5.0 * floor(floor(f) / 5.0); let x = fract(f);
      alb = vec3f(0.12, 0.3, 0.85); if (k > 3.5) { alb = vec3f(1.0, 0.8, 0.1); } else if (k > 2.5) { alb = vec3f(0.1, 0.6, 0.25); } else if (k > 1.5) { alb = vec3f(0.88, 0.14, 0.12); } else if (k > 0.5) { alb = vec3f(0.95); }
      alb *= 0.75 + 0.25 * sin(x * 6.28 + in.uv.y * 2.0) * smoothstep(0.0, 0.08, x) * smoothstep(1.0, 0.92, x); em *= 0.3;
    }
  }
  // wrapped diffuse and a soft bounce from the ground keep the shadow side readable as a rounded form
  let wrapd = max((dot(n, sun) + 0.25) / 1.25, 0.0);
  var col = alb * (vec3f(0.36, 0.42, 0.52) * (0.55 + 0.45 * n.y) + vec3f(0.30, 0.26, 0.20) * max(-n.y, 0.0) * 0.6 + sunCol() * mix(ndl, wrapd * lit, 0.35) * 1.5);
  let V = normalize(u.camTime.xyz - in.wp);
  let gl = in.gl;
  let H = normalize(sun + V);
  let spec = pow(max(dot(n, H), 0.0), mix(12.0, 110.0, gl)) * (0.08 + gl * 1.6) * min(ndl * 4.0, 1.0);
  let fres = pow(1.0 - max(dot(n, V), 0.0), 4.0) * (0.06 + gl * 0.5);
  if (in.uv.y >= 0.0 && in.gl > 0.0) { col += vec3f(1.3, 1.08, 0.85) * spec + vec3f(0.45, 0.55, 0.75) * fres; }
  col += select(in.col, alb, in.cn.w > 0.5) * em * (1.0 + u.env.x * select(4.0, 1.5, in.cn.w > 0.5));
  let dist = length(in.wp - u.camTime.xyz);
  col = applyFog(col, dist * (1.0 - min(in.em, 1.0) * 0.7), in.wp.y);
  return vec4f(col, 1.0);
}
`;

// ---- Kailash darshan: Lord Shiva in meditation, formed of cloud and light above the sacred mountain ----
// a camera-facing quad; the figure is drawn with 2D distance fields, filled with drifting cloud and edged with gold light
// the sea of clouds (weather.js sea): one big flat layer around the camera at the inversion's top. Lumpy and bright on
// top, grey underneath, with holes opening as it burns off; mountains stand out of it through the depth test
const SEA_SHADER = SHADER_COMMON + `
struct S { a : vec4f, b : vec4f };   // a: top (m), opacity, burn 0..1 · b: centre x, z, half size
@group(1) @binding(0) var<uniform> ss : S;
struct VSOut { @builtin(position) pos : vec4f, @location(0) wp : vec3f };
@vertex fn vs(@builtin(vertex_index) vi : u32) -> VSOut {
  var Q = array<vec2f, 6>(vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(1.0, 1.0), vec2f(-1.0, -1.0), vec2f(1.0, 1.0), vec2f(-1.0, 1.0));
  let q = Q[vi];
  var o : VSOut;
  o.wp = vec3f(ss.b.x + q.x * ss.b.z, ss.a.x, ss.b.y + q.y * ss.b.z);
  o.pos = clipRel(o.wp - u.camTime.xyz);
  return o;
}
@fragment fn fs(in : VSOut) -> @location(0) vec4f {
  let p = in.wp.xz;
  let t = u.camTime.w;
  let n = fbm2((p.x + t * 1.2) * 0.0014, (p.y + t * 0.5) * 0.0014, 5);
  let fine = vnoise2((p.x - t * 0.5) * 0.011, (p.y + t * 1.2) * 0.011);
  let th = 0.18 + 0.55 * ss.a.z;                                   // holes open where the layer is thin
  let cover = sstep(th - 0.05, th + 0.09, n);
  let edge = 1.0 - sstep(ss.b.z * 0.55, ss.b.z * 0.97, length(p - ss.b.xy));
  let a = ss.a.y * cover * edge * (0.86 + 0.14 * fine);
  let sun = normalize(u.sun.xyz);
  // the lumps: a normal from the noise's slope, lit by the low sun so the billows stand out
  let e = 0.35;
  let nx = fbm2((p.x + t * 1.2) * 0.0014 + e, (p.y + t * 0.5) * 0.0014, 4) - fbm2((p.x + t * 1.2) * 0.0014 - e, (p.y + t * 0.5) * 0.0014, 4);
  let nz = fbm2((p.x + t * 1.2) * 0.0014, (p.y + t * 0.5) * 0.0014 + e, 4) - fbm2((p.x + t * 1.2) * 0.0014, (p.y + t * 0.5) * 0.0014 - e, 4);
  let nrm = normalize(vec3f(-nx * 2.2, 1.0, -nz * 2.2));
  let lit = 0.72 + 0.4 * max(dot(nrm, sun), 0.0) + 0.1 * fine;
  let warm = 1.0 - sstep(0.06, 0.4, sun.y);                       // pink and gold at dawn
  var col = vec3f(1.0, 0.99, 0.98) * lit * (0.85 + 0.3 * max(sun.y, 0.0)) * (0.9 + 0.15 * n);
  col *= mix(vec3f(1.0), vec3f(1.12, 0.9, 0.8), warm);
  col *= 1.0 - 0.75 * u.env.x;
  if (u.camTime.y < ss.a.x) { col *= 0.62; }                       // the grey underside
  col = applyFog(col, length(in.wp - u.camTime.xyz) * 0.45, in.wp.y);
  return vec4f(col, a);
}
`;
const DARSHAN_SHADER = SHADER_COMMON + `
struct D { c : vec4f, s : vec4f };   // c: centre xyz, fade · s: half width, height
@group(1) @binding(0) var<uniform> dd : D;
struct VSOut { @builtin(position) pos : vec4f, @location(0) uv : vec2f, @location(1) wp : vec3f };
@vertex fn vs(@builtin(vertex_index) vi : u32) -> VSOut {
  var Q = array<vec2f, 6>(vec2f(-1.0, 0.0), vec2f(1.0, 0.0), vec2f(1.0, 1.0), vec2f(-1.0, 0.0), vec2f(1.0, 1.0), vec2f(-1.0, 1.0));
  let q = Q[vi];
  let toCam = u.camTime.xyz - dd.c.xyz;
  let f = normalize(vec3f(toCam.x, 0.0, toCam.z));
  let right = vec3f(f.z, 0.0, -f.x);
  var o : VSOut;
  o.wp = dd.c.xyz + right * q.x * dd.s.x + vec3f(0.0, q.y * dd.s.y, 0.0);
  o.uv = vec2f(q.x * 1.25, q.y * 2.3);
  o.pos = clipRel(o.wp - u.camTime.xyz);
  return o;
}
fn sdE(p : vec2f, c : vec2f, r : vec2f) -> f32 { let q = (p - c) / r; return (length(q) - 1.0) * min(r.x, r.y); }
fn sdC(p : vec2f, a : vec2f, b : vec2f, r : f32) -> f32 {
  let pa = p - a; let ba = b - a; let h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h) - r;
}
fn figure(p : vec2f) -> f32 {
  var d = sdE(p, vec2f(0.0, 0.26), vec2f(0.86, 0.21));                    // crossed legs, lotus seat
  d = min(d, sdE(p, vec2f(0.0, 0.78), vec2f(0.36, 0.46)));                // torso
  d = min(d, sdE(p, vec2f(0.0, 1.10), vec2f(0.50, 0.12)));                // shoulders
  d = min(d, sdC(p, vec2f(-0.44, 1.06), vec2f(-0.62, 0.62), 0.085));       // upper arms
  d = min(d, sdC(p, vec2f(0.44, 1.06), vec2f(0.62, 0.62), 0.085));
  d = min(d, sdC(p, vec2f(-0.62, 0.62), vec2f(-0.58, 0.36), 0.075));       // forearms resting on the knees
  d = min(d, sdC(p, vec2f(0.62, 0.62), vec2f(0.58, 0.36), 0.075));
  d = min(d, sdC(p, vec2f(0.0, 1.16), vec2f(0.0, 1.27), 0.07));            // neck
  d = min(d, sdE(p, vec2f(0.0, 1.42), vec2f(0.15, 0.18)));                // head
  d = min(d, sdE(p, vec2f(0.0, 1.70), vec2f(0.12, 0.17)));                // matted locks gathered high
  d = min(d, sdC(p, vec2f(-0.1, 1.55), vec2f(-0.34, 1.05), 0.05));         // locks falling to the shoulders
  d = min(d, sdC(p, vec2f(0.1, 1.55), vec2f(0.34, 1.05), 0.05));
  return d;
}
fn trishul(p : vec2f) -> f32 {
  var d = sdC(p, vec2f(0.98, 0.05), vec2f(0.98, 1.95), 0.022);
  d = min(d, sdC(p, vec2f(0.86, 1.80), vec2f(1.10, 1.80), 0.02));
  d = min(d, sdC(p, vec2f(0.86, 1.80), vec2f(0.86, 1.98), 0.02));
  d = min(d, sdC(p, vec2f(1.10, 1.80), vec2f(1.10, 1.98), 0.02));
  d = min(d, sdC(p, vec2f(0.98, 1.95), vec2f(0.98, 2.10), 0.02));
  d = min(d, sdE(p, vec2f(0.98, 1.58), vec2f(0.06, 0.05)));               // damaru tied to the shaft
  return d;
}
fn moon(p : vec2f) -> f32 { return max(sdE(p, vec2f(0.13, 1.84), vec2f(0.08, 0.08)), -sdE(p, vec2f(0.17, 1.87), vec2f(0.07, 0.07))); }
@fragment fn fs(in : VSOut) -> @location(0) vec4f {
  let p = in.uv; let t = u.camTime.w;
  let fd = figure(p); let td = trishul(p); let md = moon(p);
  let cloud = fbm2(p.x * 5.0 + t * 0.05, p.y * 5.0 - t * 0.03, 5);
  let body = (1.0 - smoothstep(-0.02, 0.03, fd)) * (0.35 + 0.65 * cloud);
  let edge = exp(-abs(fd) * 45.0);
  let halo = exp(-abs(length(p - vec2f(0.0, 1.45)) - 0.34) * 30.0) * 0.8 + exp(-length(p - vec2f(0.0, 1.0)) * 2.2) * 0.25;
  let gold = exp(-max(td, 0.0) * 60.0) + exp(-max(md, 0.0) * 80.0) * 1.2;
  let third = exp(-length(p - vec2f(0.0, 1.47)) * 90.0);
  var col = vec3f(0.80, 0.88, 1.0) * body * 1.1 + vec3f(1.0, 0.80, 0.45) * (edge * 1.6 + halo) + vec3f(1.0, 0.85, 0.5) * gold * 1.6 + vec3f(1.0, 0.6, 0.3) * third;
  let a = clamp(body * 0.75 + edge * 0.8 + halo * 0.5 + gold, 0.0, 1.0) * dd.c.w;
  return vec4f(col * dd.c.w * 1.4, a);
}
`;
