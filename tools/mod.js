// ---- moderation for shared shots: look at what was posted and reported, hide or delete a post, stop a pilot sharing,
// give an abusive name a plain one. Works on the local server's data file (stop the server first: it rewrites the file
// every few seconds) or, with --aws, on the DynamoDB tables through the AWS CLI (needs `aws login` and the table
// names in POSTS and PLAYERS, from the stack's resources).
//
//   node tools/mod.js list [n]              newest posts, reported ones marked (default 40)
//   node tools/mod.js reported              only posts with reports, most reported first
//   node tools/mod.js hide <postId>         hide a post from everyone (its author still sees it, marked hidden)
//   node tools/mod.js show <postId>         undo a hide (the reports stay on the post)
//   node tools/mod.js delete <postId>       delete a post for good
//   node tools/mod.js ban <pilotId>         stop a pilot sharing (their posts are hidden too)
//   node tools/mod.js unban <pilotId>
//   node tools/mod.js rename <pilotId> <name>   a new name for a pilot (and on their posts)
//   add --data <file> for another local data file, or --aws for DynamoDB
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');

const argv = process.argv.slice(2), flag = k => { const i = argv.indexOf(k); if (i < 0) return null; const v = argv[i + 1]; argv.splice(i, k === '--aws' ? 1 : 2); return v || true; };
const AWS = !!flag('--aws'), DATA = flag('--data') || path.join(__dirname, '..', 'server', 'data.json');
const [cmd, a1, ...rest] = argv;
const clean = s => String(s || '').replace(/[\u0000-\u001f<>&"'`]/g, '').trim().slice(0, 18);
const reports = post => Object.values(post.rp || {});
const line = post => {
  const rp = reports(post), rx = Object.values(post.rx || {}).length;
  return [post.id.padEnd(13), new Date(post.t).toISOString().slice(0, 16).replace('T', ' '), (post.name || '').padEnd(18), 'pilot ' + post.by,
    'world ' + post.r.w, rx + ' reactions', rp.length ? '⚠ ' + rp.length + ' report' + (rp.length > 1 ? 's' : '') + ' (' + rp.join(', ') + ')' : '', post.hide ? 'HIDDEN' : ''].filter(Boolean).join('  ');
};

// ---- the two back ends: the same few operations ----
function localDb() {
  if (!fs.existsSync(DATA)) throw new Error('No data file at ' + DATA);
  const data = JSON.parse(fs.readFileSync(DATA, 'utf8')); data.posts = data.posts || {};
  const save = () => fs.writeFileSync(DATA, JSON.stringify(data));
  return {
    posts: () => Object.values(data.posts),
    post: id => data.posts[id] || null,
    setPost(id, f) { const p = data.posts[id]; if (!p) return false; f(p); save(); return true; },
    dropPost(id) { if (!data.posts[id]) return false; delete data.posts[id]; save(); return true; },
    setPlayer(id, f) { const p = data.players[id]; if (!p) return false; f(p); save(); return true; },
  };
}
function awsDb() {
  const { POSTS, PLAYERS } = process.env;
  if (!POSTS || !PLAYERS) throw new Error('Set POSTS and PLAYERS to the table names (the stack\'s Posts and Players tables)');
  const aws = args => { const out = execFileSync('aws', ['dynamodb', ...args, '--output', 'json'], { encoding: 'utf8' }); return out ? JSON.parse(out) : {}; };
  const un = v => v.S !== undefined ? v.S : v.N !== undefined ? Number(v.N) : v.BOOL !== undefined ? v.BOOL : v.NULL ? null
    : v.M ? Object.fromEntries(Object.entries(v.M).map(([k, x]) => [k, un(x)])) : v.L ? v.L.map(un) : v.SS || v.NS || null;
  const item = o => Object.fromEntries(Object.entries(o).map(([k, x]) => [k, un(x)]));
  const upd = (table, id, expr, names, values) => {
    try { aws(['update-item', '--table-name', table, '--key', JSON.stringify({ id: { S: id } }), '--update-expression', expr, '--condition-expression', 'attribute_exists(id)',
      '--expression-attribute-names', JSON.stringify(names), '--expression-attribute-values', JSON.stringify(values)]); return true; }
    catch (e) { if (/ConditionalCheckFailed/.test(String(e.stderr || e.message))) return false; throw e; }
  };
  return {
    posts: () => aws(['query', '--table-name', POSTS, '--index-name', 'byTime', '--key-condition-expression', 'g = :g', '--expression-attribute-values', '{":g":{"S":"all"}}', '--no-scan-index-forward']).Items.map(item),
    post: id => { const r = aws(['get-item', '--table-name', POSTS, '--key', JSON.stringify({ id: { S: id } })]); return r.Item ? item(r.Item) : null; },
    setPost(id, f) {   // only the fields moderation changes
      const p = this.post(id); if (!p) return false; const q = { ...p }; f(q);
      return upd(POSTS, id, 'SET #h = :h, #n = :n', { '#h': 'hide', '#n': 'name' }, { ':h': { BOOL: !!q.hide }, ':n': { S: q.name || '' } });
    },
    dropPost(id) { if (!this.post(id)) return false; aws(['delete-item', '--table-name', POSTS, '--key', JSON.stringify({ id: { S: id } })]); return true; },
    setPlayer(id, f) {
      const q = {}; f(q); const names = {}, values = {}, sets = [];
      for (const [k, v] of Object.entries(q)) { names['#' + k] = k; values[':' + k] = typeof v === 'boolean' ? { BOOL: v } : { S: String(v) }; sets.push('#' + k + ' = :' + k); }
      return upd(PLAYERS, id, 'SET ' + sets.join(', '), names, values);
    },
  };
}

function main() {
  const db = AWS ? awsDb() : localDb();
  const need = what => { if (!a1) { console.error('Which ' + what + '?'); process.exit(1); } };
  if (cmd === 'list' || cmd === 'reported') {
    let all = db.posts().sort((a, b) => b.t - a.t);
    if (cmd === 'reported') all = all.filter(p => reports(p).length).sort((a, b) => reports(b).length - reports(a).length || b.t - a.t);
    else all = all.slice(0, +a1 || 40);
    console.log(all.length ? all.map(line).join('\n') : 'No posts.');
  } else if (cmd === 'hide' || cmd === 'show') {
    need('post'); console.log(db.setPost(a1, p => { p.hide = cmd === 'hide'; }) ? (cmd === 'hide' ? 'Hidden: ' : 'Shown again: ') + a1 : 'No post ' + a1);
  } else if (cmd === 'delete') {
    need('post'); console.log(db.dropPost(a1) ? 'Deleted: ' + a1 : 'No post ' + a1);
  } else if (cmd === 'ban' || cmd === 'unban') {
    need('pilot'); const ban = cmd === 'ban';
    if (!db.setPlayer(a1, p => { p.shotsBan = ban; })) { console.log('No pilot ' + a1); return; }
    let n = 0; if (ban) for (const p of db.posts()) if (p.by === a1 && !p.hide) { db.setPost(p.id, q => { q.hide = true; }); n++; }
    console.log(ban ? 'Pilot ' + a1 + ' can no longer share; ' + n + ' post(s) hidden' : 'Pilot ' + a1 + ' can share again (hidden posts stay hidden: show them one by one)');
  } else if (cmd === 'rename') {
    need('pilot'); const name = clean(rest.join(' '));
    if (name.length < 2) { console.error('Give the new name: node tools/mod.js rename <pilotId> <name>'); process.exit(1); }
    if (!db.setPlayer(a1, p => { p.name = name; })) { console.log('No pilot ' + a1); return; }
    let n = 0; for (const p of db.posts()) if (p.by === a1) { db.setPost(p.id, q => { q.name = name; }); n++; }
    console.log('Pilot ' + a1 + ' is now "' + name + '" to everyone else (and on ' + n + ' post(s)). A pilot without an account sends a name again on every hello, where the name filter applies; ban them if it comes back.');
  } else {
    console.log(fs.readFileSync(__filename, 'utf8').split('\n').filter(l => l.startsWith('//')).slice(0, 15).map(l => l.slice(3)).join('\n'));
  }
}
try { main(); } catch (e) { console.error(e.message); process.exit(1); }
