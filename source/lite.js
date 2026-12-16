// ---- the world's number lists as textures. WebGL 2 (webgl.js) has no storage buffers, so there the same numbers travel in
// float textures instead: gpuLite() puts that behind the few device calls the game makes, and liteWGSL() rewrites the shaders
// to match. Everything else in the game is the same, and where WebGPU works none of this runs. ----
const LITE = { on: false };
const LITE_ROADS = 1 << 20;   // floats kept free for the roads' table in the dem texture
const LITE_W = 4096;   // texels to a row: the widest texture every such phone allows
function liteWGSL(code, landAt) {
  const index = (s, name, fn) => {   // name[ expression ] -> fn(i32(expression)), brackets inside it too
    const re = new RegExp('\\b' + name + '\\[', 'g'); let out = '', at = 0, m;
    while ((m = re.exec(s))) {
      let d = 1, i = re.lastIndex; while (d) { const c = s[i++]; if (c === '[') d++; else if (c === ']') d--; else if (c === undefined) throw new Error('lite: unclosed ' + name); }
      out += s.slice(at, m.index) + fn + '(i32(' + index(s.slice(re.lastIndex, i - 1), name, fn) + '))'; at = re.lastIndex = i;
    }
    return out + s.slice(at);
  };
  const tex = (v, i) => 'textureLoad(' + v + ', vec2i((' + i + ') & ' + (LITE_W - 1) + ', (' + i + ') >> ' + Math.log2(LITE_W) + 'u), 0)', todo = [];
  code = code.replace(/var<storage, read> (\w+) : array<(\w+)>;/g, (all, name, type) => {
    todo.push(name);
    if (type === 'f32') return 'var ' + name + 'T : texture_2d<f32>;\nfn ' + name + 'At(i : i32) -> f32 { let t = i >> 2u; return ' + tex(name + 'T', 't') + '[i & 3]; }';
    const s = code.match(new RegExp('struct ' + type + ' \\{([^}]*)\\}')), n = s[1].split(',').filter(f => /\S/.test(f)).length;   // all its fields are vec4f
    if ((s[1].match(/: vec4f/g) || []).length !== n) throw new Error('lite: ' + type + ' is not all vec4f');
    return 'var ' + name + 'T : texture_2d<f32>;\nfn ' + name + 'At(i : i32) -> ' + type + ' { let t = i * ' + n + '; return ' + type + '(' + Array.from({ length: n }, (_, k) => tex(name + 'T', 't + ' + k)).join(', ') + '); }';
  });
  for (const name of todo) code = index(code, name, name + 'At');
  // the land bitmap is too big for a small uniform: it sits at the end of the dem texture, 16 bits to a float
  code = code.replace(/\n\s*land : array<vec4u, 2025>,[^\n]*/, '').replace('u.land[i >> 7u][(i >> 5u) & 3u]', '(u32(demAt(' + landAt + ' + i32(i >> 5u) * 2)) | (u32(demAt(' + landAt + ' + i32(i >> 5u) * 2 + 1)) << 16u))');
  return code.replace(/@interpolate\(flat\)/g, '@interpolate(flat, either)');
}
// the land bits as floats a texture carries exactly
function liteLand(bytes) { const o = new Float32Array(bytes.length / 2); for (let i = 0; i < o.length; i++) o[i] = bytes[i * 2] | bytes[i * 2 + 1] << 8; return o; }
// the parts of a texture that texels [from, from + n) cover: [x, y, width, rows, texels into the data]
function liteRects(from, n) {
  const out = []; let at = 0;
  while (at < n) { const x = (from + at) % LITE_W, y = Math.floor((from + at) / LITE_W), w = x ? Math.min(LITE_W - x, n - at) : Math.min(LITE_W, n - at), h = w === LITE_W ? Math.floor((n - at) / LITE_W) : 1; out.push([x, y, w, h, at]); at += w * h; }
  return out;
}
function gpuLite(dev, landAt) {
  LITE.on = true;
  const q = dev.queue, real = { buffer: dev.createBuffer.bind(dev), layout: dev.createBindGroupLayout.bind(dev), group: dev.createBindGroup.bind(dev), shader: dev.createShaderModule.bind(dev), write: q.writeBuffer.bind(q) };
  dev.createBuffer = d => {
    if (!(d.usage & GPUBufferUsage.STORAGE)) return real.buffer(d);
    const texels = Math.max(1, Math.ceil(d.size / 16)), t = dev.createTexture({ size: [Math.min(LITE_W, texels), Math.ceil(texels / LITE_W)], format: 'rgba32float', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST });
    return { lite: t, view: t.createView(), size: d.size, destroy: () => t.destroy() };
  };
  q.writeBuffer = (b, offset, data, from, size) => {
    if (!b.lite) return size !== undefined ? real.write(b, offset, data, from, size) : from !== undefined ? real.write(b, offset, data, from) : real.write(b, offset, data);
    const k = data.BYTES_PER_ELEMENT, start = data.byteOffset + (from || 0) * k, bytes = (size === undefined ? data.length - (from || 0) : size) * k;
    if (offset % 16) throw new Error('lite: a write has to start on a texel');
    let src = data.buffer, at = start, n = bytes / 16;
    if (bytes % 16) { n = Math.ceil(n); src = new ArrayBuffer(n * 16); new Uint8Array(src).set(new Uint8Array(data.buffer, start, bytes)); at = 0; }
    for (const [x, y, w, h, i] of liteRects(offset / 16, n)) q.writeTexture({ texture: b.lite, origin: [x, y] }, src, { offset: at + i * 16, bytesPerRow: w * 16, rowsPerImage: h }, [w, h]);
  };
  dev.createBindGroupLayout = d => real.layout({ ...d, entries: d.entries.map(e => e.buffer && e.buffer.type === 'read-only-storage' ? { binding: e.binding, visibility: e.visibility, texture: { sampleType: 'unfilterable-float' } } : e) });
  dev.createBindGroup = d => real.group({ ...d, entries: d.entries.map(e => e.resource.buffer && e.resource.buffer.lite ? { binding: e.binding, resource: e.resource.buffer.view } : e) });
  dev.createShaderModule = d => real.shader({ ...d, code: liteWGSL(d.code, landAt) });
  return dev;
}
// the graphics: WebGPU where the browser will give it, else WebGL 2 (webgl.js), which nearly every phone and browser has
async function gpuOpen(cv, how) {
  const ask = async o => { try { return await navigator.gpu.requestAdapter(o); } catch (e) { return null; } };
  if (how !== 'gl' && navigator.gpu) {
    const a = await ask({ powerPreference: 'high-performance' }) || await ask();
    try { const dev = a && await a.requestDevice(), ctx = dev && cv.getContext('webgpu'); if (ctx) return { dev, ctx, fmt: navigator.gpu.getPreferredCanvasFormat(), gl: false }; } catch (e) { console.warn('WebGPU refused: ' + e.message); }
  }
  const g = glDevice(cv); if (!g) throw new Error('no graphics');
  return { ...g, fmt: 'rgba8unorm', gl: true };
}
// what to say when there is no way in: what to do about it, for the device it is
function gpuHelp(ua) {
  return /Android|iPhone|iPad/.test(ua) ? 'This browser would not give the game any graphics. Close other tabs and apps, update the browser, restart the phone and open this page again.'
    : 'This browser would not give the game any graphics. Update it, and turn on "Use graphics acceleration" in its System settings, then open this page again.';
}
