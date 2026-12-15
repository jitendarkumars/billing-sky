const { Bridge } = require('./bridge');
(async () => {
  const b = new Bridge(); console.log('start', await b.start());
  console.log('ui', (await b.uiList()).map(e => e.text).slice(0, 20));
  console.log('billing', await b.launchBilling());
  await b.recordStart('smoke');
  console.log(await b.pilot('land', {}));
  await b.wait(15000);
  console.log(await b.state());
  console.log('file', await b.recordStop());
  console.log('errors', b.errors);
  await b.stop();
})().catch(e => { console.error(e); process.exit(1); });
