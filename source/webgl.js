// ---- WebGL 2: the game on phones and browsers whose WebGPU is missing or will not accept the graphics chip (Samsung's
// Xclipse phones, older Android and iPhones, Firefox on Android). Nothing in the game knows about it: glDevice() answers the
// same calls a WebGPU device does, and wgslToGlsl() turns each shader into GLSL ES 3.00 as it is loaded, so there is one
// game and one set of shaders. It sits under gpuLite (lite.js), which has already put the big number lists into textures. ----

// ---- the translator: the part of WGSL this game's shaders use. Anything else stops it with an error (tools/test.js runs them all) ----
const WG_GL = { texture_depth_2d: 'sampler2DShadow', f32: 'float', i32: 'int', u32: 'uint', bool: 'bool', vec2f: 'vec2', vec3f: 'vec3', vec4f: 'vec4', vec2i: 'ivec2', vec3i: 'ivec3', vec4i: 'ivec4', vec2u: 'uvec2', vec3u: 'uvec3', vec4u: 'uvec4', vec2b: 'bvec2', vec3b: 'bvec3', vec4b: 'bvec4', mat4x4f: 'mat4', mat3x3f: 'mat3', mat2x2f: 'mat2' };
const WG_SAME = { abs: 'abs', max: 'max', min: 'min', clamp: 'clamp', mix: 'mix', pow: 'pow', sin: 'sin', cos: 'cos', tan: 'tan', exp: 'exp', exp2: 'exp2', log: 'log', floor: 'floor', ceil: 'ceil', round: 'roundEven', fract: 'fract', sqrt: 'sqrt', sign: 'sign', step: 'step', smoothstep: 'w_smooth', normalize: 'normalize', reflect: 'reflect', cross: 'cross', fwidth: 'fwidth', asin: 'asin', acos: 'acos', atan: 'atan', atan2: 'atan' };   // the answer has the type of what goes in
const WG_ONE = { dot: 1, length: 1, distance: 1 };   // the answer is one number
function wgslParse(code) {
  const T = [], re = /\s+|\/\/[^\n]*|(0[xX][0-9a-fA-F]+[ui]?|(?:\d+\.\d*|\.\d+|\d+)(?:[eE][+-]?\d+)?[fhui]?)|([A-Za-z_]\w*)|(<<=|>>=|->|&&|\|\||<<|>>|<=|>=|==|!=|\+\+|--|\+=|-=|\*=|\/=|%=|&=|\|=|\^=|[-+*\/%&|^!~<>=(){}\[\],;:.@])/gy;
  let m, at = 0; while (at < code.length) { re.lastIndex = at; m = re.exec(code); if (!m) throw new Error('wgsl: what is ' + code.slice(at, at + 20)); at = re.lastIndex; if (m[1] !== undefined) T.push({ n: m[1] }); else if (m[2] !== undefined) T.push({ id: m[2] }); else if (m[3] !== undefined) T.push({ p: m[3] }); }
  let i = 0;
  const peek = s => i < T.length && (T[i].p === s || T[i].id === s), eat = s => peek(s) && (i++, true);
  const need = s => { if (!eat(s)) throw new Error('wgsl: ' + s + ' expected, got ' + JSON.stringify(T[i]) + ' after ' + T.slice(Math.max(0, i - 8), i).map(t => t.n || t.id || t.p).join(' ')); };
  const name = () => { if (!T[i] || T[i].id === undefined) throw new Error('wgsl: name expected, got ' + JSON.stringify(T[i])); return T[i++].id; };
  const attrs = () => { const a = {}; while (eat('@')) { const k = name(), v = []; if (eat('(')) while (!eat(')')) { v.push(T[i].id || T[i].n); i++; eat(','); } a[k] = v; } return a; };
  const type = () => {
    const t = name(); if (t === 'array') { need('<'); const e = type(); need(','); const n = parseInt(T[i++].n); need('>'); return 'array<' + e + ',' + n + '>'; }
    if (eat('<')) { const e = type(); need('>'); return t === 'texture_2d' ? t : t + (e === 'bool' ? 'b' : e[0]); }
    return t;
  };
  const OPS = [['||'], ['&&'], ['|'], ['^'], ['&'], ['==', '!='], ['<', '>', '<=', '>='], ['<<', '>>'], ['+', '-'], ['*', '/', '%']];
  const bin = l => { if (l === OPS.length) return unary(); let a = bin(l + 1); for (;;) { const o = T[i] && T[i].p; if (!OPS[l].includes(o)) return a; i++; a = { k: 'bin', o, a, b: bin(l + 1) }; } };
  const expr = () => bin(0);
  const unary = () => { for (const o of ['-', '!', '~']) if (eat(o)) return { k: 'un', o, a: unary() }; return post(prim()); };
  const args = () => { const a = []; need('('); while (!eat(')')) { a.push(expr()); if (!peek(')')) need(','); } return a; };
  const prim = () => {
    if (eat('(')) { const e = expr(); need(')'); return e; }
    if (T[i].n !== undefined) return { k: 'num', v: T[i++].n };
    if (peek('array') || (/^(vec[234]|mat\dx\d)$/.test(T[i].id) && T[i + 1].p === '<')) { const t = type(); return { k: 'make', t, args: args() }; }
    const n = name(); return peek('(') ? { k: 'call', n, args: args() } : { k: 'id', n };
  };
  const post = e => { for (;;) { if (eat('.')) e = { k: 'dot', a: e, f: name() }; else if (eat('[')) { const x = expr(); need(']'); e = { k: 'at', a: e, i: x }; } else return e; } };
  const block = () => { const b = []; need('{'); while (!eat('}')) if (!eat(';')) b.push(stmt()); return b; };
  const decl = () => { const k = name(), n = name(), t = eat(':') ? type() : null, e = eat('=') ? expr() : null; return { k: 'let', var: k === 'var', cst: k === 'const', n, t, e }; };
  const simple = () => {
    if (peek('let') || peek('var') || peek('const')) return decl();
    const e = unary(); if (eat('++')) return { k: 'set', o: '+=', a: e, e: { k: 'num', v: '1' } }; if (eat('--')) return { k: 'set', o: '-=', a: e, e: { k: 'num', v: '1' } };
    const o = T[i].p; if (/^([-+*\/%&|^]|<<|>>)?=$/.test(o || '')) { i++; return { k: 'set', o, a: e, e: expr() }; } return { k: 'do', e };
  };
  const stmt = () => {
    if (peek('{')) return { k: 'block', b: block() };
    if (eat('if')) { const c = expr(), b = block(); return { k: 'if', c, b, e: eat('else') ? peek('if') ? [stmt()] : block() : null }; }
    if (eat('for')) { need('('); const a = peek(';') ? null : simple(); need(';'); const c = peek(';') ? null : expr(); need(';'); const s = peek(')') ? null : simple(); need(')'); return { k: 'for', a, c, s, b: block() }; }
    if (eat('while')) { const c = expr(); return { k: 'for', a: null, c, s: null, b: block() }; }
    if (eat('return')) { const e = peek(';') ? null : expr(); need(';'); return { k: 'return', e }; }
    for (const w of ['continue', 'break', 'discard']) if (eat(w)) { need(';'); return { k: w }; }
    const s = simple(); need(';'); return s;
  };
  const M = { structs: {}, fns: {}, consts: {}, res: {} };
  while (i < T.length) {
    if (eat(';')) continue; const a = attrs();
    if (eat('struct')) { const n = name(), f = []; need('{'); while (!eat('}')) { const fa = attrs(), fn = name(); need(':'); f.push({ n: fn, t: type(), a: fa }); eat(','); } M.structs[n] = f; }
    else if (eat('fn')) { const n = name(), ps = []; need('('); while (!eat(')')) { const pa = attrs(), pn = name(); need(':'); ps.push({ n: pn, t: type(), a: pa }); eat(','); } let r = null, ra = {}; if (eat('->')) { ra = attrs(); r = type(); } M.fns[n] = { n, ps, r, ra, a, b: block() }; }
    else if (peek('const')) { const d = decl(); need(';'); M.consts[d.n] = d; }
    else if (eat('var')) { let sp = null; if (eat('<')) { sp = name(); need('>'); } const n = name(); need(':'); const t = type(); need(';'); M.res[n] = { n, t, sp, g: +a.group[0], b: +a.binding[0] }; }
    else throw new Error('wgsl: ' + JSON.stringify(T[i]));
  }
  return M;
}
// one stage of a shader as GLSL ES 3.00. Every name of the game's own gets a W in front, so none is a word GLSL keeps for itself
function wgslToGlsl(M, stage) {
  const el = t => { const m = /^vec\d([fiub])$/.exec(t); return m ? { f: 'f32', i: 'i32', u: 'u32', b: 'bool' }[m[1]] : t; }, size = t => /^vec\d/.test(t) ? +t[3] : 1, vec = (n, t) => n === 1 ? t : 'vec' + n + { f32: 'f', i32: 'i', u32: 'u', bool: 'b' }[t];
  const gl = t => { if (WG_GL[t]) return WG_GL[t]; const a = /^array<(.*),(\d+)>$/.exec(t); if (a) return gl(a[1]) + '[' + a[2] + ']'; if (M.structs[t]) return 'W' + t; throw new Error('wgsl: type ' + t); };
  const zero = t => M.structs[t] ? 'W' + t + '(' + M.structs[t].map(f => zero(f.t)).join(', ') + ')' : /^array/.test(t) ? (a => gl(t) + '(' + Array(+a[2]).fill(zero(a[1])).join(', ') + ')')(/^array<(.*),(\d+)>$/.exec(t)) : t === 'bool' ? 'false' : gl(t) + (t === 'f32' ? '(0.0)' : '(0)');
  const used = new Set(), out = []; let scopes = [{}];   // scopes: name -> type
  const find = n => { for (let i = scopes.length - 1; i >= 0; i--) if (scopes[i][n]) return scopes[i][n]; if (M.consts[n]) { constant(n); return M.consts[n].t; } if (M.res[n]) { resource(n); return M.res[n].t; } throw new Error('wgsl: unknown ' + n); };
  const real = t => t === 'ai' ? 'i32' : t;   // a bare whole number takes the type its place asks for, else i32
  const join = (a, w) => { let t = null; for (const e of a) { const q = ty(e); if (q !== 'ai' && (!t || size(q) > size(t))) t = q; } return t || (w && w !== 'bool' ? w : 'ai'); };
  const ty = e => e.ty || (e.ty = ty0(e));
  const ty0 = e => {
    if (e.k === 'num') return /^0x/i.test(e.v) ? /u$/.test(e.v) ? 'u32' : 'ai' : /u$/.test(e.v) ? 'u32' : /i$/.test(e.v) ? 'i32' : /[.eEfh]/.test(e.v) ? 'f32' : 'ai';
    if (e.k === 'id') return e.n === 'true' || e.n === 'false' ? 'bool' : find(e.n);
    if (e.k === 'un') return ty(e.a);
    if (e.k === 'dot') { const t = ty(e.a); if (M.structs[t]) { const f = M.structs[t].find(q => q.n === e.f); if (!f) throw new Error('wgsl: ' + t + ' has no ' + e.f); return f.t; } if (!/^vec/.test(t)) throw new Error('wgsl: .' + e.f + ' of ' + t); return vec(e.f.length, el(t)); }
    if (e.k === 'at') { const t = ty(e.a), a = /^array<(.*),\d+>$/.exec(t), m = /^mat\dx(\d)f$/.exec(t); return a ? a[1] : m ? 'vec' + m[1] + 'f' : el(t); }
    if (e.k === 'bin') {
      const a = ty(e.a), b = ty(e.b); if (e.o === '&&' || e.o === '||') return 'bool'; if (/^([<>]=?|[!=]=)$/.test(e.o)) return vec(Math.max(size(a), size(b)), 'bool'); if (e.o === '<<' || e.o === '>>') return a;
      if (/^mat/.test(a) && /^vec/.test(b)) return b; if (/^mat/.test(a)) return a; if (/^mat/.test(b)) return /^vec/.test(a) ? a : b; return a === 'ai' ? b : b === 'ai' ? a : size(b) > size(a) ? b : a;
    }
    if (e.k === 'make') return e.t;
    const n = e.n; if (WG_GL[n] || M.structs[n]) return n; if (M.fns[n]) return M.fns[n].r; if (WG_ONE[n]) return 'f32'; if (n === 'select') return join(e.args.slice(0, 2)); if (WG_SAME[n]) return join(e.args) === 'ai' && !/^(abs|max|min|clamp|sign)$/.test(n) ? 'f32' : join(e.args);
    if (n === 'textureLoad' || n === 'textureSampleLevel') return 'vec4f'; if (n === 'textureSampleCompareLevel') return 'f32'; if (n === 'textureDimensions') return 'vec2u'; if (n === 'any' || n === 'all') return 'bool'; throw new Error('wgsl: unknown call ' + n);
  };
  const num = (v, t) => { if (/^0x/i.test(v)) return t === 'u32' && !/u$/.test(v) ? v + 'u' : v; const s = v.replace(/[fhui]$/, ''); if (t === 'f32') return /[.eE]/.test(s) ? s.replace(/\.$/, '.0').replace(/\.e/i, '.0e') : s + '.0'; return t === 'u32' ? s + 'u' : s; };
  const ex = (e, want) => {   // want: the type a bare whole number should take here
    const t = ty(e);
    if (e.k === 'num') return num(e.v, t === 'ai' ? el(want || 'i32') : t);
    if (e.k === 'id') return e.n === 'true' || e.n === 'false' ? e.n : (find(e.n), 'W' + e.n);   // (find also writes out what it names)
    if (e.k === 'un') return '(' + e.o + ex(e.a, want) + ')';
    if (e.k === 'dot') return ex(e.a) + '.' + (M.structs[ty(e.a)] ? 'W' : '') + e.f;
    if (e.k === 'at') return ex(e.a) + '[' + ex(e.i, 'i32') + ']';
    if (e.k === 'bin') {
      const a = ty(e.a), b = ty(e.b), w = el(a !== 'ai' && !/^mat/.test(a) ? a : b !== 'ai' && !/^mat/.test(b) ? b : /^mat/.test(a + b) ? 'f32' : want || 'i32'), sh = e.o === '<<' || e.o === '>>', x = ex(e.a, sh ? want : w), y = ex(e.b, sh ? 'u32' : w);
      if (e.o === '%' && w === 'f32') return 'w_mod(' + x + ', ' + y + ')';
      if (/^vec/.test(t) && el(t) === 'bool' && /^([<>]=?|[!=]=)$/.test(e.o)) return { '<': 'lessThan', '>': 'greaterThan', '<=': 'lessThanEqual', '>=': 'greaterThanEqual', '==': 'equal', '!=': 'notEqual' }[e.o] + '(' + x + ', ' + y + ')';
      return '(' + x + ' ' + (t === 'bool' && a === 'bool' && e.o === '&' ? '&&' : t === 'bool' && a === 'bool' && e.o === '|' ? '||' : e.o) + ' ' + y + ')';
    }
    const list = ws => e.args.map((q, i) => ex(q, Array.isArray(ws) ? ws[i] : ws)).join(', ');
    if (e.k === 'make') { const a = /^array<(.*),\d+>$/.exec(e.t); return e.args.length ? gl(e.t) + '(' + list(a ? a[1] : 'f32') + ')' : zero(e.t); }
    const n = e.n;
    if (M.structs[n]) { structure(n); return e.args.length ? 'W' + n + '(' + list(M.structs[n].map(f => f.t)) + ')' : zero(n); }
    if (WG_GL[n]) return e.args.length ? gl(n) + '(' + e.args.map(q => ex(q, ty(q) === 'ai' ? /^mat/.test(n) ? 'f32' : el(n) : undefined)).join(', ') + ')' : zero(n);
    if (M.fns[n]) { fn(n); return 'W' + n + '(' + list(M.fns[n].ps.map(p => p.t)) + ')'; }
    if (n === 'select') { const w = t === 'ai' ? want || 'i32' : t, c = ex(e.args[2]); return /^vec/.test(ty(e.args[2])) ? 'mix(' + ex(e.args[0], w) + ', ' + ex(e.args[1], w) + ', ' + c + ')' : '(' + c + ' ? ' + ex(e.args[1], w) + ' : ' + ex(e.args[0], w) + ')'; }
    if (WG_ONE[n]) return n + '(' + list('f32') + ')';
    if (WG_SAME[n]) { const w = t === 'ai' ? want || 'i32' : t; return WG_SAME[n] + '(' + list(w) + ')'; }
    if (n === 'textureLoad') return 'texelFetch(' + ex(e.args[0]) + ', ' + ex(e.args[1]) + ', ' + ex(e.args[2], 'i32') + ')';
    if (n === 'textureSampleLevel') return 'textureLod(' + ex(e.args[0]) + ', ' + ex(e.args[2]) + ', ' + ex(e.args[3], 'f32') + ')';
    if (n === 'textureSampleCompareLevel') return 'textureLod(' + ex(e.args[0]) + ', vec3(' + ex(e.args[2]) + ', ' + ex(e.args[3], 'f32') + '), 0.0)';   // the sampler is the texture's own here
    if (n === 'textureDimensions') return 'uvec2(textureSize(' + ex(e.args[0]) + ', 0))';
    return n + '(' + list() + ')';
  };
  const structure = n => { if (!M.structs[n] || used.has('s ' + n)) return; used.add('s ' + n); for (const f of M.structs[n]) structure(f.t.replace(/^array<(.*),\d+>$/, '$1')); out.push('struct W' + n + ' { ' + M.structs[n].map(f => gl(f.t) + ' W' + f.n + ';').join(' ') + ' };'); };
  const arr = t => t.replace(/^array<(.*),\d+>$/, '$1');
  const constant = n => { const d = M.consts[n]; if (used.has('c ' + n)) return; used.add('c ' + n); if (!d.t) d.t = real(ty(d.e)); structure(arr(d.t)); out.push('const ' + gl(d.t) + ' W' + n + ' = ' + ex(d.e, d.t) + ';'); };
  const resource = n => {
    const r = M.res[n]; if (used.has('r ' + n)) return; used.add('r ' + n); if (/^sampler/.test(r.t)) return; const id = r.g + '_' + r.b;
    if (/^texture/.test(r.t)) { out.push('uniform highp ' + (r.t === 'texture_2d' ? 'sampler2D' : 'sampler2DShadow') + ' W' + n + ';'); info.tex.push({ name: 'W' + n, g: r.g, b: r.b }); }
    else { structure(r.t); out.push('layout(std140) uniform B' + id + ' { W' + r.t + ' W' + n + '; };'); info.ubo.push({ name: 'B' + id, g: r.g, b: r.b }); }
  };
  const decl = d => { const t = d.t || real(ty(d.e)), e = d.e ? ex(d.e, t) : zero(t); structure(arr(t)); scopes[scopes.length - 1][d.n] = t; return (d.cst ? 'const ' : '') + gl(t) + ' W' + d.n + ' = ' + e; };
  const set = s => { const t = ty(s.a), l = ex(s.a); return s.o === '%=' && el(t) === 'f32' ? l + ' = w_mod(' + l + ', ' + ex(s.e, t) + ')' : l + ' ' + s.o + ' ' + ex(s.e, /<<|>>/.test(s.o) ? 'u32' : el(t)); };
  const body = b => { scopes.push({}); const s = b.map(st).join('\n'); scopes.pop(); return '{\n' + s + '\n}'; };
  let ret = null;
  const st = s => {
    if (s.k === 'block') return body(s.b); if (s.k === 'let') return decl(s) + ';'; if (s.k === 'set') return set(s) + ';'; if (s.k === 'do') return ex(s.e) + ';';
    if (s.k === 'if') return 'if (' + ex(s.c) + ') ' + body(s.b) + (s.e ? ' else ' + body(s.e) : '');
    if (s.k === 'for') { scopes.push({}); const a = s.a ? s.a.k === 'let' ? decl(s.a) : set(s.a) : '', r = 'for (' + a + '; ' + (s.c ? ex(s.c) : 'true') + '; ' + (s.s ? set(s.s) : '') + ') {' + body(s.b) + '}'; scopes.pop(); return r; }
    if (s.k === 'return') return s.e ? 'return ' + ex(s.e, ret) + ';' : 'return;';
    return s.k + ';';
  };
  const fn = n => {   // written out whole before the function that calls it
    if (used.has('f ' + n)) return; used.add('f ' + n); const f = M.fns[n], keep = scopes, was = ret; ret = f.r;
    for (const p of f.ps) structure(p.t); if (f.r) structure(f.r); scopes = [Object.fromEntries(f.ps.map(p => [p.n, p.t]))];
    const b = body(f.b); scopes = keep; ret = was;
    out.push((f.r ? gl(f.r) : 'void') + ' W' + n + '(' + f.ps.map(p => gl(p.t) + ' W' + p.n).join(', ') + ') ' + b);
  };
  const info = { ubo: [], tex: [] }, entry = Object.values(M.fns).find(f => f.a[stage]), main = [], io = [];
  fn(entry.n);
  const flat = a => a.interpolate && a.interpolate[0] === 'flat' ? 'flat ' : '';
  if (stage === 'vertex') {
    const a = entry.ps.map(p => { if (p.a.location) { io.push('layout(location = ' + p.a.location[0] + ') in ' + gl(p.t) + ' A' + p.a.location[0] + ';'); return 'A' + p.a.location[0]; } return p.a.builtin[0] === 'vertex_index' ? 'uint(gl_VertexID)' : 'uint(gl_InstanceID + w_first)'; });
    main.push('W' + entry.r + ' o = W' + entry.n + '(' + a.join(', ') + ');');
    for (const f of M.structs[entry.r]) if (f.a.location) { io.push(flat(f.a) + 'out ' + gl(f.t) + ' V' + f.a.location[0] + ';'); main.push('V' + f.a.location[0] + ' = o.W' + f.n + ';'); } else main.push('gl_Position = vec4(o.W' + f.n + '.x, o.W' + f.n + '.y * w_flip.x, 2.0 * o.W' + f.n + '.z - o.W' + f.n + '.w, o.W' + f.n + '.w);');   // y runs down in WebGPU's pictures, and depth from 0
  } else {
    const a = entry.ps.map(p => { if (p.a.builtin) return 'gl_FrontFacing'; main.push('W' + p.t + ' i = ' + zero(p.t) + ';'); for (const f of M.structs[p.t]) if (f.a.location) { io.push(flat(f.a) + 'in ' + gl(f.t) + ' V' + f.a.location[0] + ';'); main.push('i.W' + f.n + ' = V' + f.a.location[0] + ';'); } else main.push('i.W' + f.n + ' = vec4(gl_FragCoord.x, w_flip.y > 0.0 ? w_flip.y - gl_FragCoord.y : gl_FragCoord.y, gl_FragCoord.zw);'); return 'i'; });
    io.push('layout(location = 0) out vec4 w_out;'); main.push('w_out = W' + entry.n + '(' + a.join(', ') + ');');
  }
  const F = ['float', 'vec2', 'vec3', 'vec4'];
  info.code = '#version 300 es\nprecision highp float;\nprecision highp int;\nuniform vec2 w_flip;\nuniform int w_first;\n' + F.map(t => t + ' w_smooth(' + t + ' a, ' + t + ' b, ' + t + ' x) { ' + t + ' t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }').join('\n') + '\n' + F.slice(1).map(t => t + ' w_mod(' + t + ' a, ' + t + ' b) { return a - b * trunc(a / b); }').join('\n') + '\nfloat w_mod(float a, float b) { return a - b * trunc(a / b); }\n'
    + io.join('\n') + '\n' + out.join('\n') + '\nvoid main() {\n' + main.join('\n') + '\n}\n';
  return info;
}

// ---- the device: the WebGPU calls this game makes, carried out at once in WebGL 2 ----
function glUsage() {   // the numbers WebGPU gives its flags, for browsers that have none
  const g = globalThis;
  if (!g.GPUBufferUsage) g.GPUBufferUsage = { MAP_READ: 1, MAP_WRITE: 2, COPY_SRC: 4, COPY_DST: 8, INDEX: 16, VERTEX: 32, UNIFORM: 64, STORAGE: 128, INDIRECT: 256, QUERY_RESOLVE: 512 };
  if (!g.GPUTextureUsage) g.GPUTextureUsage = { COPY_SRC: 1, COPY_DST: 2, TEXTURE_BINDING: 4, STORAGE_BINDING: 8, RENDER_ATTACHMENT: 16 };
  if (!g.GPUShaderStage) g.GPUShaderStage = { VERTEX: 1, FRAGMENT: 2, COMPUTE: 4 };
}
const GL_UNIT = (g, b) => g * 5 + b;   // where a group's binding sits among the texture units and uniform points
function glDevice(cv) {
  const gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' }); if (!gl) return null;
  glUsage();
  const hdr = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('KHR_parallel_shader_compile');
  gl.disable(gl.DITHER); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  const FMT = { rgba32float: [gl.RGBA32F, gl.RGBA, gl.FLOAT, gl.NEAREST], rgba16float: hdr ? [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, gl.LINEAR] : [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR], rgba8unorm: [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR] };
  const CMP = { always: gl.ALWAYS, less: gl.LESS, 'less-equal': gl.LEQUAL, never: gl.NEVER, equal: gl.EQUAL, greater: gl.GREATER, 'greater-equal': gl.GEQUAL }, FAC = { one: gl.ONE, zero: gl.ZERO, 'src-alpha': gl.SRC_ALPHA, 'one-minus-src-alpha': gl.ONE_MINUS_SRC_ALPHA };
  const VF = { float32: [1, gl.FLOAT, false], float32x2: [2, gl.FLOAT, false], float32x3: [3, gl.FLOAT, false], float32x4: [4, gl.FLOAT, false], snorm8x4: [4, gl.BYTE, true], unorm8x4: [4, gl.UNSIGNED_BYTE, true] };
  const CANVAS = { canvas: true }, cut = (data, from, size) => ArrayBuffer.isView(data) ? new Uint8Array(data.buffer, data.byteOffset + (from || 0) * data.BYTES_PER_ELEMENT, (size === undefined ? data.length - (from || 0) : size) * data.BYTES_PER_ELEMENT) : new Uint8Array(data, from || 0, size);
  const shader = (kind, code) => { const s = gl.createShader(kind); gl.shaderSource(s, code); gl.compileShader(s); return s; };
  let cur = null, on = 0;   // the program in use, and the vertex streams switched on (bits)
  const ready = p => {   // first use: by now the driver has had time to build it in the background
    if (p.ok) return p; p.ok = true;
    if (!gl.getProgramParameter(p.prog, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('WebGL shader: ' + (gl.getShaderInfoLog(p.vs) || gl.getShaderInfoLog(p.fs) || gl.getProgramInfoLog(p.prog) || '').slice(0, 300));
    gl.useProgram(p.prog); cur = p.prog; p.flip = gl.getUniformLocation(p.prog, 'w_flip'); p.first = gl.getUniformLocation(p.prog, 'w_first');
    for (const r of p.ubo) { const i = gl.getUniformBlockIndex(p.prog, r.name); if (i !== gl.INVALID_INDEX) gl.uniformBlockBinding(p.prog, i, GL_UNIT(r.g, r.b)); }
    for (const r of p.tex) { const l = gl.getUniformLocation(p.prog, r.name); if (l) gl.uniform1i(l, GL_UNIT(r.g, r.b)); }
    return p;
  };
  const pass = d => {
    const flat = !d.colorAttachments.length, ds = d.depthStencilAttachment, view = flat ? ds.view : d.colorAttachments[0].view, c = flat ? { r: 0, g: 0, b: 0, a: 0 } : d.colorAttachments[0].clearValue, screen = view.canvas;   // flat: only depth is drawn (the sun's shadows)
    if (flat) {
      if (!view.fbo) { view.fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, view.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, view.t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); } else gl.bindFramebuffer(gl.FRAMEBUFFER, view.fbo);
      gl.viewport(0, 0, view.w, view.h);
    } else if (screen) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); }
    else {
      if (!view.fbo || view.fboD !== (ds && ds.view)) { if (view.fbo) gl.deleteFramebuffer(view.fbo); view.fbo = gl.createFramebuffer(); view.fboD = ds && ds.view; gl.bindFramebuffer(gl.FRAMEBUFFER, view.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, view.t, 0); if (ds) gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, ds.view.rb); }
      else gl.bindFramebuffer(gl.FRAMEBUFFER, view.fbo); gl.viewport(0, 0, view.w, view.h);
    }
    gl.clearColor(c.r, c.g, c.b, c.a); gl.depthMask(true); if (ds) gl.clearDepth(ds.depthClearValue); gl.clear((flat ? 0 : gl.COLOR_BUFFER_BIT) | (ds ? gl.DEPTH_BUFFER_BIT : 0));
    let P = null, V = null, I = null, iType = 0, iSize = 0, base = -1;
    const streams = b => {   // WebGL has no "base vertex": the streams are pointed further along instead
      if (b === base) return; base = b; const L = P.d.vertex.buffers && P.d.vertex.buffers[0]; let want = 0;
      if (L) { gl.bindBuffer(gl.ARRAY_BUFFER, V.b); for (const a of L.attributes) { const f = VF[a.format]; gl.vertexAttribPointer(a.shaderLocation, f[0], f[1], f[2], L.arrayStride, a.offset + b * L.arrayStride); want |= 1 << a.shaderLocation; } }
      for (let i = 0; i < 8; i++) if ((want ^ on) >> i & 1) { if (want >> i & 1) gl.enableVertexAttribArray(i); else gl.disableVertexAttribArray(i); } on = want;
    };
    return {
      setPipeline(p) {
        if (P === p) return; P = ready(p); base = -1; if (cur !== p.prog) { gl.useProgram(p.prog); cur = p.prog; }
        gl.uniform2f(p.flip, screen ? 1 : -1, screen ? cv.height : 0); p.at = 0; gl.uniform1i(p.first, 0);
        const D = p.d.depthStencil, B = p.d.fragment && p.d.fragment.targets[0].blend; gl.frontFace(screen ? gl.CCW : gl.CW);   // upside down turns every triangle round
        if (D && ds) { gl.enable(gl.DEPTH_TEST); gl.depthFunc(CMP[D.depthCompare]); gl.depthMask(D.depthWriteEnabled); } else gl.disable(gl.DEPTH_TEST);
        if (D && D.depthBias) { gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(D.depthBiasSlopeScale || 0, D.depthBias); } else gl.disable(gl.POLYGON_OFFSET_FILL);
        if (B) { gl.enable(gl.BLEND); gl.blendFuncSeparate(FAC[B.color.srcFactor], FAC[B.color.dstFactor], FAC[B.alpha.srcFactor], FAC[B.alpha.dstFactor]); } else gl.disable(gl.BLEND);
      },
      setBindGroup(g, G, off) {
        let k = 0; for (const e of G.entries) {
          const r = e.resource, u = GL_UNIT(g, e.binding);
          if (r.buffer) { const o = (r.offset || 0) + (e.dyn ? off[k++] : 0); gl.bindBufferRange(gl.UNIFORM_BUFFER, u, r.buffer.b, o, r.size || r.buffer.size - o); } else if (r.t) { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, r.t); }
        }
      },
      setViewport(x, y, w, h) { gl.viewport(x, y, w, h); },   // (only into images, where the rows run as in WebGPU: the top left stays the top left)
      setVertexBuffer(_, b) { V = b; base = -1; },
      setIndexBuffer(b, f) { I = b; iType = f === 'uint32' ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT; iSize = f === 'uint32' ? 4 : 2; },
      draw(n, inst = 1, first = 0, from = 0) { if (!n || !inst) return; streams(0); if (P.at !== from) { P.at = from; gl.uniform1i(P.first, from); } gl.drawArraysInstanced(P.mode, first, n, inst); },
      drawIndexed(n, inst = 1, first = 0, b = 0, from = 0) { if (!n || !inst) return; streams(b); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, I.b); if (P.at !== from) { P.at = from; gl.uniform1i(P.first, from); } gl.drawElementsInstanced(P.mode, n, iType, first * iSize, inst); },
      end() { if (ds && !screen && !flat) gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH_ATTACHMENT]); },   // the depth is done with: a phone need not write it out
    };
  };
  const free = k => function () { if (this.fbo) gl.deleteFramebuffer(this.fbo); if (this.rb) gl.deleteRenderbuffer(this.rb); else if (k) gl.deleteTexture(this.t); else gl.deleteBuffer(this.b); };
  const dev = {
    gl, limits: { minUniformBufferOffsetAlignment: gl.getParameter(gl.UNIFORM_BUFFER_OFFSET_ALIGNMENT) }, features: new Set(), lost: new Promise(r => cv.addEventListener('webglcontextlost', e => { e.preventDefault(); r({ reason: 'unknown', message: 'WebGL context lost' }); })),
    queue: {
      writeBuffer(b, o, data, from, size) { gl.bindBuffer(b.target, b.b); gl.bufferSubData(b.target, o, cut(data, from, size)); },
      writeTexture(d, data, l, s) { const t = d.texture, f = FMT[t.format], o = d.origin || [0, 0]; gl.activeTexture(gl.TEXTURE0 + 15); gl.bindTexture(gl.TEXTURE_2D, t.t); const raw = ArrayBuffer.isView(data) ? data.buffer : data, at = (ArrayBuffer.isView(data) ? data.byteOffset : 0) + (l.offset || 0); gl.texSubImage2D(gl.TEXTURE_2D, 0, o[0], o[1], s[0], s[1], f[1], f[2], new Float32Array(raw, at, s[0] * s[1] * 4)); },
      submit() { }, onSubmittedWorkDone: () => Promise.resolve(),
    },
    createBuffer(d) { const b = { b: gl.createBuffer(), size: d.size, target: d.usage & GPUBufferUsage.INDEX ? gl.ELEMENT_ARRAY_BUFFER : d.usage & GPUBufferUsage.UNIFORM ? gl.UNIFORM_BUFFER : gl.ARRAY_BUFFER, destroy: free(0) }; gl.bindBuffer(b.target, b.b); gl.bufferData(b.target, d.size, d.usage & GPUBufferUsage.INDEX ? gl.STATIC_DRAW : gl.DYNAMIC_DRAW); return b; },
    createTexture(d) {
      const [w, h] = d.size, o = { w, h, format: d.format, destroy: free(1), createView() { return this; } };
      if (/^depth/.test(d.format) && d.usage & GPUTextureUsage.TEXTURE_BINDING) {   // a depth picture the shaders read back, answering "nearer than this?" smoothed over four texels
        o.t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + 15); gl.bindTexture(gl.TEXTURE_2D, o.t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, w, h);
        for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
        return o;
      }
      if (/^depth/.test(d.format)) { o.rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, o.rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); return o; }
      const f = FMT[d.format]; o.t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + 15); gl.bindTexture(gl.TEXTURE_2D, o.t); gl.texStorage2D(gl.TEXTURE_2D, 1, f[0], w, h);
      for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, f[3]); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
      return o;
    },
    createSampler: () => ({ sampler: true }), createBindGroupLayout: d => d, createPipelineLayout: d => d,
    createBindGroup: d => ({ entries: d.entries.map(e => { const l = d.layout.entries.find(q => q.binding === e.binding); return { ...e, dyn: !!(l && l.buffer && l.buffer.hasDynamicOffset) }; }) }),
    createShaderModule: d => ({ code: d.code, tree: null, parse() { return this.tree || (this.tree = wgslParse(this.code)); } }),
    createRenderPipeline(d) {
      const v = wgslToGlsl(d.vertex.module.parse(), 'vertex'), f = d.fragment ? wgslToGlsl(d.fragment.module.parse(), 'fragment') : { ubo: [], tex: [], code: '#version 300 es\nprecision mediump float;\nvoid main() {}\n' }, prog = gl.createProgram(), vs = shader(gl.VERTEX_SHADER, v.code), fs = shader(gl.FRAGMENT_SHADER, f.code);
      gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
      return { d, prog, vs, fs, ubo: [...v.ubo, ...f.ubo], tex: [...v.tex, ...f.tex], mode: d.primitive.topology === 'line-list' ? gl.LINES : gl.TRIANGLES, ok: false, at: 0 };
    },
    createQuerySet() { throw new Error('no timers'); },
    createCommandEncoder: () => ({ beginRenderPass: pass, finish: () => 0 }),
  };
  return { dev, ctx: { configure() { }, getCurrentTexture: () => ({ createView: () => CANVAS }) } };
}
