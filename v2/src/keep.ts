// Playing without internet: which files are on this device, saving a place or all of India, and moving to a new version.
// The helper (tools/sw.js) answers from the same store. Nothing about the player leaves the device.
export type Files = Record<string, [string, number]>;   // path: fingerprint, bytes
const STORE = 'bs2', WANT = 'billing-sky.v2.keep', SMALL = 8e6;
const land = (id: string) => 'places/' + id + '.bin.gz', shared = /^(models|rites|insides)\//;
export const placesIn = (f: Files) => Object.keys(f).filter(p => /^places\/.+\.bin\.gz$/.test(p)).map(p => p.slice(7, -7));
/** the files still to fetch for some places: their land, and the shapes, temples and rooms every place shares */
export function missing(f: Files, have: Set<string>, ids: string[] | 'all'): string[] { const l = ids === 'all' ? placesIn(f) : ids; return !l.length ? [] : [...l.map(land).filter(p => p in f), ...Object.keys(f).filter(p => shared.test(p))].filter(p => !have.has(p)); }
export const weigh = (f: Files, l: Iterable<string>) => { let n = 0; for (const p of l) n += f[p]?.[1] ?? 0; return n; };
export const mb = (n: number) => { const v = n / 1e6; return (v >= 10 ? Math.round(v) : Math.max(0.1, Math.round(v * 10) / 10)) + ' MB'; };
export function readWant(s: string | null): string[] | 'all' { try { const v = JSON.parse(s ?? '[]'); return v === 'all' ? 'all' : Array.isArray(v) ? [...new Set(v.filter(q => typeof q === 'string' && /^[a-z0-9-]{2,40}$/.test(q)))] as string[] : []; } catch { return []; } }
const print = async (b: ArrayBuffer) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].slice(0, 6).map(v => v.toString(16).padStart(2, '0')).join('');

export class Keeper {
  files: Files | null = null; looked = false; have = new Set<string>(); job: { what: string; done: number; total: number } | null = null; trouble: '' | 'net' | 'full' = ''; want: string[] | 'all' = []; onChange: () => void = () => { };
  readonly able: boolean; private base: string; private halt: AbortController | null = null; private prompt: any = null;
  constructor(base: string) {
    this.base = base; this.able = import.meta.env.PROD && 'serviceWorker' in navigator && 'caches' in window && !!crypto.subtle; try { this.want = readWant(localStorage.getItem(WANT)); } catch { /* private browsing */ }
    addEventListener('beforeinstallprompt', e => { e.preventDefault(); this.prompt = e; this.onChange(); }); for (const k of ['online', 'offline']) addEventListener(k, () => this.onChange());
  }
  /** our helper is in charge of this page. The first game's helper covers this address too, until ours arrives */
  private get mine() { const c = navigator.serviceWorker.controller; return c?.scriptURL === this.base + 'sw.js' ? c : null; }
  /** before the game starts: if a new version is waiting, let it in and open it. True when the page is about to reload */
  async renew(): Promise<boolean> {
    if (!this.able) return false; try {
      const r = await navigator.serviceWorker.getRegistration(), w = r?.scope === this.base ? r.waiting : null; if (!w || !this.mine) return false;
      const ok = await new Promise<boolean>(done => { navigator.serviceWorker.addEventListener('controllerchange', () => done(true), { once: true }); setTimeout(() => done(false), 1500); w.postMessage({ go: true }); }); if (ok) location.reload(); return ok;
    } catch { return false; }
  }
  /** once the game is running: start the helper, hand it what is already loaded, and finish a small update of saved places */
  async start() {
    if (!this.able) return; const S = navigator.serviceWorker; try {
      if (!(navigator as any).connection?.saveData || this.mine) await S.register('./sw.js', { scope: './', updateViaCache: 'none' });
      if (!this.mine) await new Promise<void>(done => { const f = () => { if (this.mine) { S.removeEventListener('controllerchange', f); done(); } }; S.addEventListener('controllerchange', f); f(); });
      const have = performance.getEntriesByType('resource').map(e => e.name.split('?')[0]).filter(u => u.startsWith(this.base)).map(u => decodeURIComponent(u.slice(this.base.length))); this.mine?.postMessage({ have });
      await this.look(); if (this.files && navigator.onLine && !this.job && !(navigator as any).connection?.saveData) { const l = missing(this.files, this.have, this.want); if (l.length && weigh(this.files, l) < SMALL) await this.fetch('', l); }
    } catch (e) { console.info('no offline play', e); }
  }
  /** reads what is on the device */
  async look() {
    if (!this.able) return; try {
      this.files ??= await fetch(this.base + 'files.json').then(r => { if (!r.ok) throw new Error('no list'); return r.json(); }); const f = this.files!, got = new Set<string>();
      if (await caches.has(STORE)) for (const r of await (await caches.open(STORE)).keys()) { const [u, h] = r.url.split('?h='), p = decodeURIComponent(u.slice(this.base.length)); if (f[p]?.[0] === h) got.add(p); } this.have = got;
    } catch (e) { console.info(e); } this.looked = true; this.onChange();
  }
  has(id: string) { return this.have.has(land(id)); }
  /** what is still to fetch for a place, or for all of India, in bytes */
  left(what: string) { return this.files ? weigh(this.files, missing(this.files, this.have, what === 'all' ? 'all' : [what])) : 0; }
  get used() { return this.files ? weigh(this.files, this.have) : 0; }
  get places() { return this.files ? placesIn(this.files).filter(id => this.has(id)).length : 0; }
  get canInstall() { return !!this.prompt; }
  async install() { const p = this.prompt; this.prompt = null; await p?.prompt(); this.onChange(); }
  private note(w: string[] | 'all') { this.want = w; try { localStorage.setItem(WANT, JSON.stringify(w)); } catch { /* private browsing */ } }
  async save(what: string) {
    if (this.job || !this.able) return; this.trouble = ''; this.job = { what, done: 0, total: 0 }; this.onChange(); await this.look(); if (!this.files) { this.job = null; this.trouble = 'net'; return this.onChange(); }
    const before = this.want, l = missing(this.files, this.have, what === 'all' ? 'all' : [what]); void navigator.storage?.persist?.().catch(() => { });
    const e = await navigator.storage?.estimate?.().catch(() => null); if (e?.quota && e.quota - (e.usage ?? 0) < weigh(this.files, l) * 1.1) { this.job = null; this.trouble = 'full'; return this.onChange(); }
    this.note(what === 'all' || before === 'all' ? 'all' : [...new Set([...before, what])]); if (!await this.fetch(what, l) && !this.trouble) this.note(before);   // stopped by the player
    this.onChange();
  }
  stop() { this.halt?.abort(); }
  private async fetch(what: string, l: string[]): Promise<boolean> {
    const f = this.files!, todo = l.slice(), halt = this.halt = new AbortController(), job = this.job = { what, done: 0, total: weigh(f, l) }; let ok = true, last = 0; this.onChange();
    const one = async (p: string) => {
      for (let n = 0; ; n++) try {
        const r = await fetch(this.base + p + '?keep', { signal: halt.signal, cache: 'no-cache' }); if (!r.ok) throw new Error(p + ' ' + r.status); const b = await r.arrayBuffer(); if (await print(b) !== f[p][0]) throw new Error('not the expected file: ' + p); if (halt.signal.aborted) return;
        await (await caches.open(STORE)).put(this.base + p + '?h=' + f[p][0], new Response(b, { headers: { 'content-type': r.headers.get('content-type') ?? 'application/octet-stream' } })); this.have.add(p); job.done += f[p][1]; if (performance.now() - last > 150) { last = performance.now(); this.onChange(); } return;
      } catch (e: any) { if (halt.signal.aborted) return; if (e?.name === 'QuotaExceededError') { this.trouble = 'full'; halt.abort(); return; } if (n === 2 || !navigator.onLine) { console.info(e); this.trouble = 'net'; halt.abort(); return; } await new Promise(r => setTimeout(r, 600 * (n + 1))); }
    };
    await Promise.all([0, 1, 2, 3].map(async () => { for (let p; !halt.signal.aborted && (p = todo.shift()) !== undefined;) await one(p); })); if (halt.signal.aborted) ok = false; this.job = null; this.halt = null; if (!what) this.trouble = ''; this.onChange(); return ok;
  }
  /** clears saved places; what the game needs to open stays, and progress is not touched */
  async drop(here: string) {
    if (this.job || !this.files) return; this.note([]); this.trouble = ''; void caches.delete('bs2-voice'); const c = await caches.open(STORE); for (const p of [...this.have]) if (shared.test(p) && !p.endsWith('index.json') || /^places\/.+\.bin\.gz$/.test(p) && p !== land('bir') && p !== land(here)) await c.delete(this.base + p + '?h=' + this.files[p][0]); await this.look();
  }
}
