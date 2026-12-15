const { Bridge } = require('./bridge');
(async () => { const b = new Bridge(); await b.start();
  console.log(await b.page.evaluate(async () => { const a = await navigator.gpu.requestAdapter(); return JSON.stringify(a.info) + ' dpr ' + devicePixelRatio + ' vis ' + document.visibilityState + ' focus ' + document.hasFocus(); }));
  await b.stop(); })();
