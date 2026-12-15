const { Bridge } = require('./bridge');
(async () => { const b = new Bridge(); await b.start();
  console.log(await b.page.evaluate(() => { const btn = document.querySelector('#pwaSlot button'); const before = !!pwa.prompt; let called = 0; const o = window.pwaInstall;
    btn.click(); return JSON.stringify({ html: btn.outerHTML.slice(0, 120), before, after: !!pwa.prompt, hasKey: typeof uiKeys.install }); }));
  await b.stop(); })();
