#!/usr/bin/env node
// Self test through the real UI: every flight key does what it should, every title-menu item opens and closes,
// and no console errors appear. Usage: node tools/agent/selftest.js
const { Bridge } = require('./bridge');
let fails = 0;
const check = (n, ok, d) => { console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d ? '  (' + d + ')' : '')); if (!ok) fails++; };

(async () => {
  const b = new Bridge();
  await b.start();
  const snap = async () => JSON.stringify((await b.uiList()).map(e => e.text)) + (await b.page.evaluate(() => document.body.innerText.length));

  // ---- every menu item on the title screen opens something, and Escape brings the title back ----
  const items = await b.uiList();
  check('title screen lists the menu', items.length >= 5, items.length + ' items');
  for (const it of items) {
    const before = await snap();
    const det = () => b.page.evaluate(() => [...document.querySelectorAll('details')].map(d => d.open).join());
    // the real install dialog belongs to Chrome, not the page, and would steal the keyboard: stand in for it
    await b.page.evaluate(() => { window.__installAsked = 0; if (pwa.prompt) pwa.prompt = { prompt() { window.__installAsked++; }, userChoice: Promise.resolve({ outcome: 'dismissed' }) }; });
    const d0 = await det(), p0 = false;
    const r = await b.click(it.text.slice(0, 12));
    await b.wait(600);
    const after = await snap(), st = await b.state(), d1 = await det(), p1 = await b.page.evaluate(() => window.__installAsked > 0);
    check('menu: "' + it.text.slice(0, 40) + '" responds', r.ok && (after !== before || st.mode !== 'title' || d1 !== d0 || p0 !== p1), st.mode + ' ' + (r.clicked || r.error + JSON.stringify(r.visible)) + ' same=' + (after === before));
    const home = async () => (await b.state()).mode === 'title' && (await b.uiList()).some(e => e.text.startsWith(items[2].text.slice(0, 10)));
    for (let k = 0; k < 4 && !(await home()); k++) { await b.key('Escape'); await b.wait(500); }
    const back = await home(); check('menu: Escape returns to the title', back);
    if (!back) { await b.page.reload(); await b.page.waitForFunction(() => window.game && game.ready); await b.wait(1500); }
  }

  if (process.argv.includes('--menus')) { await b.stop(); process.exit(fails ? 1 : 0); }
  // ---- flight keys on the Billing launch ----
  await b.launchBilling();
  let s = await b.key('w', 4500);
  s = await b.until(x => x.state === 'flying' || x.state === 'crashed', 20000, 300);
  check('W: hold to inflate and take off', s.state === 'flying', s.state);
  await b.wait(6000);   // clear of the hill
  const avg = async (key, ms, f) => { await b.page.keyboard.down(key); await b.wait(ms); const v = f(await b.state()); await b.page.keyboard.up(key); return v; };
  const base = (await b.state()).airspeed;
  const bar = await avg('w', 3000, x => x.airspeed);
  check('W: speed bar makes it faster', bar > base + 0.3, base + ' -> ' + bar + ' m/s');
  await b.wait(2500);
  const trim = (await b.state()).airspeed;
  const brk = await avg('s', 3000, x => x.airspeed);
  check('S: brakes make it slower', brk < trim - 0.3, trim + ' -> ' + brk + ' m/s');
  await b.wait(2500);
  const turn = async k => { const h0 = (await b.state()).heading; await b.key(k, 2000); const h1 = (await b.state()).heading; return ((h1 - h0 + 540) % 360) - 180; };
  const da = await turn('a'); check('A: turns left (heading down)', da < -5, da + '°');
  await b.wait(2000);
  const dd = await turn('d'); check('D: turns right (heading up)', dd > 5, dd + '°');
  await b.wait(2000);
  const v0 = (await b.state()).vario;
  const ears = await avg('Space', 4000, x => x.vario);
  check('Space: big ears sink faster', ears < v0 - 0.3, v0 + ' -> ' + ears + ' m/s');
  for (let i = 0; i < 3; i++) { const c0 = (await b.state()).cam; const c1 = (await b.key('c')).cam; check('C: camera ' + c0 + ' -> ' + c1, c1 !== c0); }
  const pos = await b.state();
  const back = await b.key('r'); await b.wait(800);
  const r = await b.state();
  check('R: back to the launch meadow', Math.hypot(r.x, r.z - 40) < 60 && Math.hypot(pos.x, pos.z - 40) > 100, '(' + pos.x + ',' + pos.z + ') -> (' + r.x + ',' + r.z + ') ' + r.state);

  // ---- the pilot through the real game loop: launch and land at Bir, sped up ----
  await b.launchBilling(); await b.pilot('land', {});
  const end = await b.until(x => x.state === 'landed' || x.state === 'crashed', 25 * 60000, 2000);
  check('pilot: launches and lands at Bir in the real game', end.state === 'landed' && end.toField < 330, end.state + ' ' + end.message + ', ' + end.toField + ' m from the field');

  check('no console errors', b.errors.length === 0, b.errors.slice(0, 3).map(e => e.text).join(' | '));
  await b.stop();
  console.log(fails ? fails + ' FAILED' : 'all UI tests passed');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
