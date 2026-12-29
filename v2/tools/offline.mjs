// After a build: writes the licences, the list of files with their fingerprints, and the helper that keeps them for play without internet.
import { createHash } from 'node:crypto'; import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'; import { join, relative, sep } from 'node:path';
const ROOT = new URL('../', import.meta.url).pathname;
// The narrator's 2,200 small recordings are left out of the list: src/narrator.ts keeps each line after it is first heard.
/** what the game needs to open and play at Bir; the rest is kept as it is used, or when the player asks */
export const isCore = p => p === 'index.html' || p === 'manifest.webmanifest' || p === 'licences.txt' || p.startsWith('icons/icon') || /^(places|rites|insides)\/index\.json$/.test(p) || p === 'places/india.json' || p === 'places/bir.bin.gz' || p === 'models/hero.bin.gz' || p === 'models/hero.webp' || p.startsWith('assets/') && !/\.woff$|vietnamese/.test(p);
export function listFiles(dir) {
  const out = {}; const walk = d => { for (const f of readdirSync(d).sort()) { const q = join(d, f); if (f[0] === '.') continue; if (statSync(q).isDirectory()) { if (relative(dir, q) !== 'voice') walk(q); continue; } const p = relative(dir, q).split(sep).join('/'); if (p === 'sw.js' || p === 'files.json') continue; const b = readFileSync(q); out[p] = [createHash('sha256').update(b).digest('hex').slice(0, 12), b.length]; } }; walk(dir); return out;
}
export const helper = files => { const t = readFileSync(ROOT + 'tools/sw.js', 'utf8'), put = (s, a, b) => { if (s.split(a).length !== 2) throw new Error('tools/sw.js has lost its place for ' + a); return s.replace(a, () => b); }; return put(put(t, '/*FILES*/{}', JSON.stringify(files)), '/*CORE*/[]', JSON.stringify(Object.keys(files).filter(isCore))); };
export function writeOffline(dir) {
  // the bundle drops licence comments, so the notices ship next to it
  writeFileSync(join(dir, 'licences.txt'), readFileSync(ROOT + 'credits.txt', 'utf8') + ['three', '@fontsource-variable/baloo-2', '@fontsource/hind'].map(p => `==== ${p}\n${readFileSync(`${ROOT}node_modules/${p}/LICENSE`, 'utf8')}\n`).join(''));
  const f = listFiles(dir); writeFileSync(join(dir, 'files.json'), JSON.stringify(f)); writeFileSync(join(dir, 'sw.js'), helper(f)); return f;
}
export const offline = () => { let dir = ''; return { name: 'offline', apply: 'build', configResolved(c) { dir = join(c.root, c.build.outDir); if (c.build.outDir.startsWith('/')) dir = c.build.outDir; }, closeBundle() { writeOffline(dir); } }; };
