// Game bridge: drives Billing Sky in a real, visible Chrome (WebGPU) through Playwright.
// Everything a player can do goes through real key presses and real clicks; the state comes from game.agentState().
// Used by the MCP server (mcp-server.js), the vision-model agent (agent.js) and the self test (selftest.js).
const { chromium } = require('playwright-core');
const fs = require('fs'), path = require('path'), http = require('http');

const ROOT = path.join(__dirname, '..', '..');
const OUT = path.join(ROOT, 'marketing', 'videos', 'agent');

// a tiny static server for index.html, so the agent needs nothing else running
function serve(port) {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
  return new Promise(res => {
    const s = http.createServer((q, r) => {
      const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(ROOT, u === '/' ? 'index.html' : u);
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
      r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
    }).listen(port, '127.0.0.1', () => res(s)).on('error', () => s.listen(0, '127.0.0.1', () => res(s)));   // taken: any free port
  });
}

// key names the model may use -> Playwright key names
const KEYMAP = { space: 'Space', esc: 'Escape', escape: 'Escape', enter: 'Enter', tab: 'Tab', shift: 'Shift', up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };
const keyName = k => KEYMAP[String(k).toLowerCase()] || (String(k).length === 1 ? String(k).toLowerCase() : String(k));

class Bridge {
  constructor() { this.log = []; this.errors = []; this.rec = null; }

  // keep the display and the Mac awake while a run is going: a sleeping display stops Chrome drawing frames
  keepAwake() { if (process.platform === 'darwin' && !this.awake) { this.awake = require('child_process').spawn('caffeinate', ['-dimsu', '-w', String(process.pid)], { stdio: 'ignore' }); } }

  async start({ port = 8140, width = 960, height = 540, fresh = true } = {}) {
    this.keepAwake();
    this.server = await serve(port);
    const dir = path.join(__dirname, '.profile-' + process.pid);   // one browser profile per run, so runs never share one
    if (fresh) fs.rmSync(dir, { recursive: true, force: true });   // a new player every run: no saved progress
    this.ctx = await chromium.launchPersistentContext(dir, {
      channel: 'chrome', headless: false, viewport: { width, height }, deviceScaleFactor: 1,
      args: ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--autoplay-policy=no-user-gesture-required']
    });
    this.page = this.ctx.pages()[0] || await this.ctx.newPage();
    this.page.on('console', m => { if (m.type() === 'error') this.errors.push({ t: Date.now(), text: m.text() }); });
    this.page.on('pageerror', e => this.errors.push({ t: Date.now(), text: 'pageerror: ' + e.message }));
    await this.page.exposeFunction('__agentChunk', (name, b64) => { fs.appendFileSync(path.join(OUT, name), Buffer.from(b64, 'base64')); });
    await this.page.goto('http://127.0.0.1:' + this.server.address().port + '/');
    await this.page.waitForFunction(() => window.game && window.game.ready, null, { timeout: 60000 });
    await this.page.waitForTimeout(1500);
    return this.state();
  }

  async stop() { if (this.rec) await this.recordStop(); await this.ctx.close(); this.server.close(); fs.rmSync(path.join(__dirname, '.profile-' + process.pid), { recursive: true, force: true }); if (this.awake) this.awake.kill(); }

  state() { return this.page.evaluate(() => game.agentState()); }

  // pause / resume drawing while the vision model runs on the same GPU
  hold(on) { return this.page.evaluate(v => { game.hold = v; }, !!on); }

  // screenshot as base64 JPEG (small enough for a local vision model) + state + visible text
  async observe({ width = 896 } = {}) {
    let buf = null;
    for (let i = 0; i < 3 && !buf; i++) buf = await this.page.screenshot({ type: 'jpeg', quality: 70, scale: 'css', timeout: 20000 }).catch(() => null);
    if (!buf) buf = this.lastShot || Buffer.alloc(0);   // a busy GPU can miss a frame: keep the last picture, never crash the run
    this.lastShot = buf;
    const st = await this.state();
    const ui = await this.uiList();
    let img = buf;
    try { const sharp = require('sharp'); img = await sharp(buf).resize({ width }).jpeg({ quality: 70 }).toBuffer(); } catch { }
    return { image: img.toString('base64'), state: st, ui };
  }

  // press (and optionally hold) a key: W S A D Space C R Y E F L J G P Tab Escape, digits, arrows...
  async key(k, holdMs = 0) {
    const name = keyName(k);
    this.log.push({ t: Date.now(), act: 'key', k: name, holdMs });
    if (holdMs > 0) { await this.page.keyboard.down(name); await this.page.waitForTimeout(holdMs); await this.page.keyboard.up(name); }
    else await this.page.keyboard.press(name);
    await this.page.waitForTimeout(120);
    return this.state();
  }

  // every visible clickable element with its text: buttons, cards, links, anything with a pointer cursor
  uiList() {
    return this.page.evaluate(() => {
      const out = [], seen = new Set();
      for (const el of document.querySelectorAll('body *')) {
        const cs = getComputedStyle(el);
        if (cs.cursor !== 'pointer' && !/^(BUTTON|A|SELECT|SUMMARY)$/.test(el.tagName) && !el.onclick) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 4 || r.height < 4 || cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) continue;
        const onScreen = !(r.bottom < 0 || r.right < 0 || r.top > innerHeight || r.left > innerWidth);
        const hit = onScreen && document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        if (onScreen && (!hit || !(hit === el || el.contains(hit) || hit.contains(el)))) continue;   // covered by something else
        if (!onScreen) { let sc = el.parentElement; while (sc && !/(auto|scroll)/.test(getComputedStyle(sc).overflowY)) sc = sc.parentElement; if (!sc) continue; }   // below the fold of a scrolling panel: still reachable
        const text = (el.innerText || el.getAttribute('aria-label') || el.title || el.value || '').replace(/\s+/g, ' ').trim().slice(0, 80);
        if (!text || seen.has(text)) continue;
        let up = el.parentElement, inner = false;   // keep the outermost clickable: a card, not each line inside it
        for (; up; up = up.parentElement) if (out.some(o => o.el === up)) { inner = true; break; }
        if (inner) continue;
        seen.add(text);
        out.push({ el, i: out.length, text, x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) });
      }
      return out.map(o => ({ i: o.i, text: o.text, x: o.x, y: o.y }));
    });
  }

  // click a UI element by (part of) its text, or by index from uiList
  async click(target) {
    const list = await this.uiList();
    const t = String(target).toLowerCase();
    const el = typeof target === 'number' ? list[target] : list.find(e => e.text.toLowerCase() === t) || list.find(e => e.text.toLowerCase().includes(t));
    if (!el) return { ok: false, error: 'no visible element matching "' + target + '"', visible: list.map(e => e.text) };
    this.log.push({ t: Date.now(), act: 'click', text: el.text });
    // scroll it into view first (a panel may have grown since the list was read), then click its centre like a mouse
    const p = await this.page.evaluate(txt => {
      for (const e of document.querySelectorAll('body *')) {
        if ((e.innerText || e.getAttribute('aria-label') || e.title || e.value || '').replace(/\s+/g, ' ').trim().slice(0, 80) !== txt) continue;
        const r0 = e.getBoundingClientRect(); if (r0.width < 4 || r0.height < 4) continue;   // wrappers with display: contents have no box
        e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      }
      return null;
    }, el.text);
    await this.page.mouse.click(p ? p.x : el.x, p ? p.y : el.y);
    await this.page.waitForTimeout(400);
    return { ok: true, clicked: el.text, state: await this.state() };
  }

  async clickAt(x, y) { await this.page.mouse.click(x, y); await this.page.waitForTimeout(300); return this.state(); }

  // hand a goal to the in-game pilot: glide | heading | thermal | wingover | land | off
  async pilot(goal, args = {}) {
    this.log.push({ t: Date.now(), act: 'pilot', goal, args });
    if (args.hdgDeg !== undefined) args.hdg = args.hdgDeg / 57.2958;
    return this.page.evaluate(([g, a]) => { game.pilotGo(g, a); return game.agentState(); }, [goal, args]);
  }

  async camera(n) { await this.page.evaluate(n => game.setCam(n), n); return this.state(); }

  // start a flight from the launch at Billing (the first mission), the same way the menu does
  async launchBilling() { await this.page.evaluate(() => { game.startMission(0, 0); }); await this.page.waitForTimeout(800); return this.state(); }

  wait(ms) { return this.page.waitForTimeout(ms); }

  // wait until the pilot's goal is done or the glider lands/crashes; returns the final state
  async until(pred, timeoutMs = 600000, everyMs = 1000) {
    const t0 = Date.now();
    for (;;) {
      const s = await this.state();
      if (pred(s) || Date.now() - t0 > timeoutMs) return s;
      await this.page.waitForTimeout(everyMs);
    }
  }

  // smooth recording: fixed 1/60 s game step per drawn frame, so the file is re-timed to 60 fps later
  async recordStart(name) {
    fs.mkdirSync(OUT, { recursive: true });
    const file = name.replace(/[^\w.-]/g, '_') + '.rec';
    fs.rmSync(path.join(OUT, file), { force: true });
    await this.page.evaluate(file => {
      game.fixedStep = true;
      const s = document.querySelector('canvas').captureStream(60);
      const mt = ['video/mp4;codecs=avc1.640028', 'video/webm;codecs=h264', 'video/webm;codecs=vp8'].find(t => MediaRecorder.isTypeSupported(t));
      const mr = new MediaRecorder(s, { mimeType: mt, videoBitsPerSecond: 12e6 });
      let q = Promise.resolve();
      mr.ondataavailable = e => { q = q.then(async () => { const b = new Uint8Array(await e.data.arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); await window.__agentChunk(file, btoa(s)); }); };
      mr.onstop = () => { window.__recDone = q; };
      mr.start(1000); window.__mr = mr;
    }, file);
    this.rec = file;
    return file;
  }

  async recordStop() {
    if (!this.rec) return null;
    await this.page.evaluate(async () => { window.__mr.stop(); await new Promise(r => setTimeout(r, 300)); await window.__recDone; game.fixedStep = false; });
    const f = path.join(OUT, this.rec); this.rec = null;
    return f;
  }

  async screenshot(name) { fs.mkdirSync(OUT, { recursive: true }); const f = path.join(OUT, name + '.jpg'); await this.page.screenshot({ path: f, type: 'jpeg', quality: 85 }); return f; }
}

module.exports = { Bridge, OUT };
