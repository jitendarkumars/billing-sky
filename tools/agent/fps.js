const { Bridge } = require('./bridge');
(async () => { const b = new Bridge(); await b.start(); await b.launchBilling(); await b.pilot('land', {});
  const m = () => b.page.evaluate(() => new Promise(r => { let n = 0; const t0 = performance.now(); (function f() { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else r(n / 3); })(); }));
  await b.wait(3000); console.log('fps plain', await m());
  await b.recordStart('fps'); console.log('fps recording', await m()); await b.recordStop(); await b.stop(); })();
