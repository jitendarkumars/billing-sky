const { Bridge } = require('./bridge');
(async () => { const b = new Bridge(); await b.start(); await b.launchBilling(); await b.recordStart('diag'); await b.pilot('thermal');
  for (let i = 0; i < 36; i++) {
    const t0 = Date.now(); let ok = 'ok';
    try { await b.page.screenshot({ type: 'jpeg', quality: 70, timeout: 20000 }); } catch (e) { ok = 'TIMEOUT'; }
    const shot = Date.now() - t0;
    const f = await b.page.evaluate(() => new Promise(r => { let n = 0; const t = performance.now(); (function g() { n++; if (performance.now() - t < 1000) requestAnimationFrame(g); else r(n); })(); }));
    const s = await b.state();
    console.log(i * 5 + 's', 'shot', shot + 'ms', ok, 'fps', f, s.state, s.agl, s.pilot.slice(0, 30), 'vis', await b.page.evaluate(() => document.visibilityState));
    await b.wait(4000);
  }
  await b.recordStop(); await b.stop(); })().catch(e => { console.error('FAILED', e.message); process.exit(1); });
