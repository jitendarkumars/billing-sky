// ---- the sun's shadows. Everything near that stands up is drawn once more from the sun's side, depth only, and the shaders
// ask that picture whether a point can see the sun (sunlit() in wgsl.js). Two squares side by side: one around you, sharp
// enough for a pilot's arms, and a wide one for the street and its trees, which grows as you climb. Off on Battery saver, and
// on a machine too slow for it. DOM-free except sunInit and sunDraw ----
const sunSh = {
  k: 0,               // how dark the shadows are now: 0 none (night's turn, thick cloud, high up, indoors)
  off: false,         // this machine could not keep up with them (adaptResolution)
  size: 2048, near: 26, far: 220, taps: 3, data: new Float32Array(40), boxes: new Float32Array(5000 * 12), boxN: 0, boxAt: null, src: [],
  ax: new Float64Array(9), at: [0, 0, 0], runs: [], ins: null, n: 0, drawn: 0,
};
const SUN_STEP = Math.PI / 720;   // the sun's direction moves in quarter degrees here: moving every frame, every edge would shimmer
// the sun's own frame: across, up, and toward the sun
function sunAxes(A, x, y, z) {
  const el = Math.round(Math.asin(Math.max(-1, Math.min(1, y))) / SUN_STEP) * SUN_STEP, az = Math.round(Math.atan2(x, z) / SUN_STEP) * SUN_STEP, ce = Math.cos(el), se = Math.sin(el), ca = Math.cos(az), sa = Math.sin(az);
  A[0] = ca; A[1] = 0; A[2] = -sa; A[3] = -se * sa; A[4] = ce; A[5] = -se * ca; A[6] = ce * sa; A[7] = se; A[8] = ce * ca;
}
// how dark, from the hour and the sky. night: round the moment the moon takes over from the sun they fade out and in again
function sunDark(night, cloud, rain, high) {
  return 0.9 * Math.min(1, Math.abs(night - 0.5) * 5) * (1 - 0.35 * night) * Math.max(0, 1 - Math.max(0, cloud - 0.25) * 1.5) * Math.max(0, 1 - rain * 2) * Math.max(0, Math.min(1, (1500 - high) / 600));
}
// the wide square: 220 m to a side of you on the ground, more from the air. It changes in steps, and not back at once
function sunFar(high, was, touch) {
  const want = Math.min(900, (touch ? 130 : 220) + Math.max(0, high - 15) * 1.1), step = v => 130 * Math.pow(1.3, Math.ceil(Math.log(Math.max(130, v) / 130) / Math.log(1.3) - 1e-6));
  return want > was || want < was / 1.5 ? step(want) : was;
}
// the matrix (columns) from a point relative to O to the sun's square of half-width R about C. The square moves by whole texels
function sunMat(D, o, A, O, C, R, size, deep) {
  const dot = (i, p) => A[i] * p[0] + A[i + 1] * p[1] + A[i + 2] * p[2], t = 2 * R / size, snap = v => Math.round(v / t) * t;
  const cx = snap(dot(0, C)), cy = snap(dot(3, C)), cz = dot(6, C);
  for (let c = 0; c < 3; c++) { D[o + c * 4] = A[c] / R; D[o + c * 4 + 1] = A[3 + c] / R; D[o + c * 4 + 2] = -A[6 + c] / (2 * deep); D[o + c * 4 + 3] = 0; }
  D[o + 12] = (dot(0, O) - cx) / R; D[o + 13] = (dot(3, O) - cy) / R; D[o + 14] = 0.5 - (dot(6, O) - cz) / (2 * deep); D[o + 15] = 1;
}
// the box props round a spot, gathered again only when you have moved on
function sunBoxes(x, z, R) {
  const b = sunSh.boxAt; if (b && Math.hypot(x - b[0], z - b[1]) < b[2] * 0.15 && Math.abs(R - b[2]) < 1) return false;
  const T = sunSh.boxes, max = T.length / 12; let n = 0;
  const take = (L, from, to) => { for (let i = from; i < to && n < max; i++) { const o = i * 12; if (Math.abs(L[o] - x) < R && Math.abs(L[o + 2] - z) < R) { for (let k = 0; k < 12; k++) T[n * 12 + k] = L[o + k]; n++; } } };
  for (const s of sunSh.src) { if (!s.cells) { take(s.data, 0, s.data.length / 12); continue; } for (const c of s.cells) if (Math.hypot(c[2] - x, c[4] - z) < c[5] + R * 1.42) take(s.data, c[0], c[0] + c[1]); }
  sunSh.boxAt = [x, z, R]; sunSh.boxN = n; return true;
}
// the models whose shadow can fall in a square: as mdlFill, from the sun's side. Returns how many are in D now
function sunModels(D, runs, from, max, A, C, O, R, lod) {
  const vis = [], tiny = R / sunSh.size * 4;
  const see = e => {
    const x = e[1] - C[0], y = e[2] - C[1], z = e[3] - C[2], r = e[11]; if (r < tiny || vis.length >= max - from) return;
    if (Math.abs(A[0] * x + A[2] * z) > R + r || Math.abs(A[3] * x + A[4] * y + A[5] * z) > R + r) return;
    if (e[12] && (e[1] - O[0]) ** 2 + (e[3] - O[2]) ** 2 >= lod * lod) return;   // its boxes cast the shadow instead
    vis.push(e);
  };
  for (const e of MDL.dyn) see(e);
  for (const e of MDL.near) see(e);
  const M = MDL.names.length, at = _mdlAt; _mdlCount.fill(0);
  for (const e of vis) _mdlCount[e[0]]++;
  for (let m = 0, n = from; m < M; m++) { runs[m * 2] = at[m] = n; runs[m * 2 + 1] = _mdlCount[m]; n += _mdlCount[m]; }
  for (const e of vis) { const o = at[e[0]]++ * 12; D[o] = e[1] - O[0]; D[o + 1] = e[2] - O[1]; D[o + 2] = e[3] - O[2]; for (let k = 3; k < 10; k++) D[o + k] = e[k + 1]; D[o + 10] = e[13] || 0; D[o + 11] = e[14] || 0; }
  return from + vis.length;
}
// a shader's vertex half, drawing to the sun's picture instead of the screen
function sunCast(code) {
  const was = /fn clipRel\(q : vec3f\) -> vec4f \{[\s\S]*?\n\}/, cut = code.indexOf('@fragment fn fs'); if (!was.test(code) || cut < 0) throw new Error('shade: no clipRel');
  return code.slice(0, cut).replace(was, 'fn clipRel(q : vec3f) -> vec4f { return sh.near * vec4f(q, 1.0); }')
    .replace('  o.col = ins.c.xyz; o.em = ins.c.w;', '  o.col = ins.c.xyz; o.em = ins.c.w;\n  if (ins.c.w > 0.05 || (ins.a.w > -0.5 && (ins.a.w < 3.5 || ins.a.w > 4.5))) { o.pos = vec4f(0.0, 0.0, 2.0, 1.0); return o; }');   // actors: rings, sprites and anything that glows throw none
}

// ---- on the graphics card ----
const SUN_INS = 3200;
function sunInit(dev, U, castLayout, G) {   // G: the layouts of group 1, the storage maker, the shader maker
  const touch = MDL_TOUCH || LITE.on; sunSh.size = touch ? 1024 : 2048; sunSh.taps = touch ? 2 : 3; sunSh.touch = touch;
  const buf = (size, usage) => dev.createBuffer({ size, usage: usage | GPUBufferUsage.COPY_DST }), pipe = (code, l1, buffers) => dev.createRenderPipeline({
    layout: dev.createPipelineLayout({ bindGroupLayouts: [castLayout, l1] }), vertex: { module: G.shader(sunCast(code)), entryPoint: 'vs', buffers },
    primitive: { topology: 'triangle-list', cullMode: 'none' }, depthStencil: { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less', depthBias: 2, depthBiasSlopeScale: 1.5 } });
  sunSh.tex = dev.createTexture({ size: [sunSh.size * 2, sunSh.size], format: 'depth24plus', usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING }); sunSh.view = sunSh.tex.createView();
  sunSh.samp = dev.createSampler({ compare: 'less-equal', magFilter: 'linear', minFilter: 'linear' });
  sunSh.buf = buf(160, GPUBufferUsage.UNIFORM); sunSh.one = [0, 1].map(() => buf(160, GPUBufferUsage.UNIFORM));
  sunSh.ins = new Float32Array(SUN_INS * 12); sunSh.insBuf = buf(sunSh.ins.byteLength, GPUBufferUsage.STORAGE); sunSh.boxBuf = buf(sunSh.boxes.byteLength, GPUBufferUsage.STORAGE);
  const group = b => dev.createBindGroup({ layout: G.inst, entries: [{ binding: 0, resource: { buffer: b } }] }); sunSh.insBG = group(sunSh.insBuf); sunSh.boxBG = group(sunSh.boxBuf);
  sunSh.runs = [0, 1].map(() => new Uint32Array(MDL.names.length * 2));
  sunSh.bind = dem => { sunSh.bg = sunSh.one.map(b => dev.createBindGroup({ layout: castLayout, entries: [{ binding: 0, resource: { buffer: U } }, { binding: 1, resource: { buffer: dem } }, { binding: 2, resource: { buffer: b } }] })); };
  sunSh.pipes = { box: pipe(PROP_SHADER, G.inst, []), model: pipe(MODEL_SHADER, G.inst, [{ arrayStride: 20, attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x3' }, { shaderLocation: 1, offset: 12, format: 'snorm8x4' }, { shaderLocation: 2, offset: 16, format: 'unorm8x4' }] }]),
    actor: pipe(ACTOR_SHADER, G.inst, []), dyn: pipe(DYN_SHADER, G.obj, G.dynVert) };
}
// before anything is drawn: where the sun's squares lie and how dark they are. gold: indoors, where the light stays that of the lamps
function sunPlace(dev, fx, fz, high, dark, gold) {
  const D = sunSh.data, O = [ORG.x, ORG.y, ORG.z], S = sunSh.size, on = !sunSh.off && comfort.gfx !== 'saver';
  sunSh.k = on ? dark : 0; D[32] = sunSh.k; D[35] = sunSh.taps; D[36] = 0.5 / S; D[37] = 1 / S; D[38] = gold;
  if (sunSh.k > 0.01) {
    sunAxes(sunSh.ax, SUN[0], SUN[1], SUN[2]); sunSh.far = sunFar(high, sunSh.far, sunSh.touch);
    const l = Math.hypot(fx, fz) || 1, put = (R, f) => { const x = camX + fx / l * R * f, z = camZ + fz / l * R * f; return [x, 0, z]; };
    const a = put(sunSh.near, 0.55), b = put(sunSh.far, 0.6); a[1] = camY - 1; b[1] = camY - high;
    sunSh.C = [a, b]; sunMat(D, 0, sunSh.ax, O, a, sunSh.near, S, 400); sunMat(D, 16, sunSh.ax, O, b, sunSh.far, S, sunSh.far * 1.5 + 300 + high * 2);
    D[33] = sunSh.near / S * 3; D[34] = sunSh.far / S * 3;
    sunSh.one.forEach((u, i) => dev.queue.writeBuffer(u, 0, D, i * 16, 16));
  }
  dev.queue.writeBuffer(sunSh.buf, 0, D);
}
// the pass itself. more(pass): the wing and the pilot; acts: [first, count] of the boxes and the round solids among the actors
function sunDraw(dev, enc, more, actBG, acts) {
  if (sunSh.k <= 0.01) return;
  const O = [ORG.x, ORG.y, ORG.z], R = [sunSh.near, sunSh.far], lod = MDL.lod;
  if (sunBoxes(camX, camZ, sunSh.far * 1.75 + 60) && sunSh.boxN) dev.queue.writeBuffer(sunSh.boxBuf, 0, sunSh.boxes, 0, sunSh.boxN * 12);
  let n = 0; for (const i of [0, 1]) n = sunModels(sunSh.ins, sunSh.runs[i], n, i ? SUN_INS : 900, sunSh.ax, sunSh.C[i], O, R[i], lod);
  if (n) dev.queue.writeBuffer(sunSh.insBuf, 0, sunSh.ins, 0, n * 12); sunSh.drawn = n;
  const pass = enc.beginRenderPass({ colorAttachments: [], depthStencilAttachment: { view: sunSh.view, depthClearValue: 1, depthLoadOp: 'clear', depthStoreOp: 'store' } });
  for (const i of [0, 1]) {
    pass.setViewport(i * sunSh.size, 0, sunSh.size, sunSh.size, 0, 1); pass.setBindGroup(0, sunSh.bg[i]);
    if (sunSh.boxN) { pass.setPipeline(sunSh.pipes.box); pass.setBindGroup(1, sunSh.boxBG); pass.draw(36, sunSh.boxN); }
    pass.setPipeline(sunSh.pipes.model); pass.setBindGroup(1, sunSh.insBG); pass.setVertexBuffer(0, MDL.vbuf); pass.setIndexBuffer(MDL.ibuf, 'uint16');
    const r = sunSh.runs[i]; for (let m = 0; m < MDL.parts.length; m++) { const c = r[m * 2 + 1], p = MDL.parts[m]; if (c) pass.drawIndexed(p.count, c, p.first, p.base, r[m * 2]); }
    if (acts) { pass.setPipeline(sunSh.pipes.actor); pass.setBindGroup(1, actBG); if (acts[1]) pass.draw(36, acts[1], 0, acts[0]); if (acts[3]) pass.draw(SOLID_V, acts[3], 0, acts[2]); }
    pass.setPipeline(sunSh.pipes.dyn); more(pass);
  }
  pass.end();
}
