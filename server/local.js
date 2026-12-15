// ---- local development server: serves the game and speaks the multiplayer protocol on /ws. No dependencies. ----
// node server/local.js [port] [data file]   ->   open http://localhost:8124
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { handle, memoryStore } = require('./core');

const PORT = +process.argv[2] || 8124, ROOT = path.join(__dirname, '..'), DATA = process.argv[3] || path.join(__dirname, 'data.json');   // node server/local.js [port] [data file]
let data; try { data = JSON.parse(fs.readFileSync(DATA, 'utf8')); } catch (e) { data = { players: {}, weeks: {} }; }
const store = memoryStore(data);
let dirty = false; setInterval(() => { if (dirty) { dirty = false; fs.writeFile(DATA, JSON.stringify(data), () => {}); } }, 3000);
setInterval(() => { store.prune(); dirty = true; }, 3600000).unref();   // shared shots older than 90 days go (TTL does this on AWS)

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const u = decodeURIComponent((req.url || '/').split('?')[0]);
  const f = path.normalize(path.join(ROOT, u === '/' ? 'index.html' : u));
  if (!f.startsWith(ROOT) || f.startsWith(path.join(ROOT, 'server'))) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (err, buf) => { if (err) { res.writeHead(404); return res.end('not found'); } res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(buf); });
});

// ---- minimal WebSocket (RFC 6455): text frames, masking, ping/close ----
const conns = new Set();
function wsSend(sock, obj) {
  if (sock.destroyed) return;
  const p = Buffer.from(JSON.stringify(obj)); let h;
  if (p.length < 126) h = Buffer.from([0x81, p.length]);
  else if (p.length < 65536) { h = Buffer.alloc(4); h[0] = 0x81; h[1] = 126; h.writeUInt16BE(p.length, 2); }
  else { h = Buffer.alloc(10); h[0] = 0x81; h[1] = 127; h.writeBigUInt64BE(BigInt(p.length), 2); }
  sock.write(Buffer.concat([h, p]));
}
server.on('upgrade', (req, sock) => {
  if (req.url.split('?')[0] !== '/ws' || !req.headers['sec-websocket-key']) return sock.destroy();
  const acc = crypto.createHash('sha1').update(req.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + acc + '\r\n\r\n');
  const ctx = { id: null, sock }; conns.add(ctx);
  let buf = Buffer.alloc(0);
  sock.on('data', async chunk => {
    buf = Buffer.concat([buf, chunk]);
    while (buf.length >= 2) {
      const op = buf[0] & 15, masked = buf[1] & 128; let len = buf[1] & 127, off = 2;
      if (len === 126) { if (buf.length < 4) return; len = buf.readUInt16BE(2); off = 4; }
      else if (len === 127) { if (buf.length < 10) return; len = Number(buf.readBigUInt64BE(2)); off = 10; }
      if (len > 120000) return sock.destroy();
      if (buf.length < off + (masked ? 4 : 0) + len) return;
      const mask = masked ? buf.slice(off, off + 4) : null; off += masked ? 4 : 0;
      const pl = Buffer.from(buf.slice(off, off + len)); buf = buf.slice(off + len);
      if (mask) for (let i = 0; i < pl.length; i++) pl[i] ^= mask[i & 3];
      if (op === 8) { sock.end(); return; }
      if (op === 9) { sock.write(Buffer.concat([Buffer.from([0x8a, pl.length]), pl])); continue; }
      if (op !== 1) continue;
      let msg; try { msg = JSON.parse(pl.toString('utf8')); } catch (e) { continue; }
      const out = await handle(store, ctx, msg); dirty = true;
      if (out.reply) wsSend(sock, out.reply);
      for (const p of out.push) for (const c of conns) if (c.id === p.to) wsSend(c.sock, p.msg);
    }
  });
  const gone = () => { conns.delete(ctx); if (ctx.id) store.dropLive(ctx.id); };
  sock.on('close', gone); sock.on('error', gone);
});
server.listen(PORT, () => console.log('Billing Sky local server on http://localhost:' + PORT + '  (multiplayer on /ws)'));
