/**
 * The manual load tests' instrument (docs/redesign/PLAN.md, section 5). It
 * opens Chrome with an empty profile (no window; --show gives one), sets the line speed, presses
 * the buttons, and leaves a filmstrip to look at. Runs go one after another.
 *   tsx load/run.ts --test L1,L2,L5 [--net home|slow|none] [--runs 5] [--gpu low|high] [--url https://…] [--old] [--out dir]
 */
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, type BrowserContext, type Page } from 'playwright-core';
import type { AddressInfo } from 'node:net';
import { sent, serve } from './serve.ts';

const arg = (k: string, d = ''): string => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : process.argv[i + 1] ?? d; };
const has = (k: string) => process.argv.includes(`--${k}`);
const NET = { home: { mbps: 20, ms: 40 }, slow: { mbps: 4, ms: 100 }, none: null } as const;
const net = arg('net', 'home') as keyof typeof NET, runs = Number(arg('runs', '5')), tests = arg('test', 'L1,L2,L5').split(',');
const out = arg('out', join(tmpdir(), 'soiree-load')); mkdirSync(out, { recursive: true });
const old = has('old');
const server = arg('url') ? null : await serve(arg('dist') || join(import.meta.dirname, old ? '../../client/dist' : '../dist'));
const url = arg('url') || `http://127.0.0.1:${(server!.address() as AddressInfo).port}/`;

async function open(profile: string): Promise<BrowserContext> {
  const c = await chromium.launchPersistentContext(profile, { channel: 'chrome', headless: !process.argv.includes('--show'), viewport: { width: Number(arg('w', '1920')), height: Number(arg('h', '1080')) }, args: ['--window-position=0,0', '--no-first-run', ...(arg('gpu') === 'high' ? ['--force_high_performance_gpu'] : arg('gpu') === 'low' ? ['--force_low_power_gpu'] : [])] });
  await c.addInitScript('globalThis.__name = (f) => f'); return c;
}
async function line(p: Page): Promise<{ bytes: number }> {
  const s = await p.context().newCDPSession(p), n = NET[net], seen = { bytes: 0 }; await s.send('Network.enable');
  s.on('Network.loadingFinished', (e) => { seen.bytes += e.encodedDataLength; });
  if (n) await s.send('Network.emulateNetworkConditions', { offline: false, latency: n.ms, downloadThroughput: n.mbps * 125000, uploadThroughput: n.mbps * 125000 / 4 });
  return seen;
}
const marks = (p: Page) => p.evaluate(() => Object.fromEntries(performance.getEntriesByType('mark').map((m) => [m.name, Math.round(m.startTime)])));
const mark = (p: Page, k: string) => p.waitForFunction((n) => performance.getEntriesByName(n).length > 0, k, { timeout: 60000, polling: 16 });
const film = async (p: Page, name: string, until: () => boolean) => { const t0 = Date.now(); for (let i = 0; !until() && i < 60; i++) { await p.screenshot({ path: join(out, `${name}-${String(Date.now() - t0).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 60 }).catch(() => {}); await new Promise((ok) => setTimeout(ok, 200)); } };
/** A plain mouse press the moment the title shows. Playwright's own click first waits for a quiet page, which added up to a second. */
async function press(p: Page): Promise<void> { const b = (await p.locator('#enter').boundingBox())!; await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await mark(p, 'pressed'); }
const hero = (p: Page) => p.evaluate(() => { const { stage, board } = (globalThis as any).__soiree; const v = board.heroes.duchess.position.clone(); v.y = 2.6; v.project(stage.cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight] as const; });

/** What crossed the wire: our server's own count, or the page's for a remote address. */
const kb = (p: Page) => server ? Promise.resolve(Math.round(sent.bytes / 1024)) : p.evaluate(() => Math.round((performance.getEntriesByType('resource').reduce((n, e) => n + (e as PerformanceResourceTiming).transferSize, 0) + (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming).transferSize) / 1024));
type Row = Record<string, number | string>;
const rows: Record<string, Row[]> = {};
const log = (t: string, r: Row) => { (rows[t] ??= []).push(r); console.log(t, JSON.stringify(r)); };

for (let i = 0; i < runs; i++) {
  sent.bytes = 0; const profile = mkdtempSync(join(tmpdir(), 'soiree-profile-'));
  try {
    let c = await open(profile); let p = c.pages()[0] ?? await c.newPage(); let wire = await line(p); const wrong: string[] = []; p.on('pageerror', (e) => wrong.push(String(e)));
    if (old) {
      let done = false; const strip = i === 0 ? film(p, 'old', () => done) : null; const t0 = Date.now();
      await p.goto(url); await p.waitForSelector('canvas', { timeout: 60000 }); const seen = await p.evaluate(() => new Promise<number>((ok) => requestAnimationFrame(() => requestAnimationFrame(() => ok(Math.round(performance.now()))))));
      done = true; await strip; log('old title', { ms: seen, wall: Date.now() - t0, KB: Math.round(wire.bytes / 1024) }); await c.close(); continue;
    }
    let done = false; const strip = i === 0 && !tests.includes('L5') ? film(p, `cold-${net}`, () => done) : null;
    await p.goto(url, { waitUntil: 'commit' }); await mark(p, 'title'); await press(p); await mark(p, 'playable');
    // Playable means it answers: a click on a hero opens their page.
    for (let k = 0; k < 40 && !(await p.locator('.panel').count()); k++) { const [x, y] = await hero(p); await p.mouse.click(x, y); await p.waitForTimeout(30); }
    const answered = await p.evaluate(() => Math.round(performance.now())); await mark(p, 'dressed'); done = true; await strip;
    if (tests.includes('L7') && i === 0) { const cdp = await c.newCDPSession(p); await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 }); await p.waitForTimeout(3000); const alive = await p.evaluate(async () => { const s = (globalThis as any).__soiree.stage, n = s.time; await new Promise((ok) => setTimeout(ok, 500)); return s.time > n; }); const early = 'combat' in await marks(p); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 40, downloadThroughput: 2.5e6, uploadThroughput: 6e5 }); const t = Date.now(); await mark(p, 'combat'); log('L7', { 'ran while offline': String(alive), 'combat already in': String(early), 'resumed after ms': Date.now() - t }); }
    await mark(p, 'combat'); const m = await marks(p); const KB = await kb(p); if (i === 0) console.log(JSON.stringify(m));
    const gpu = await p.evaluate(() => { const g = (globalThis as any).__soiree.stage.r.getContext(); return String(g.getParameter(g.getExtension('WEBGL_debug_renderer_info')!.UNMASKED_RENDERER_WEBGL)).replace(/.*?, (.*?) \(.*/, '$1'); });
    if (tests.includes('L1')) log('L1', { title: m.title! });
    if (tests.includes('L2')) log(net === 'slow' ? 'L3' : 'L2', { playable: m.playable!, fromPress: m.playable! - m.pressed!, answered, dressed: m.dressed!, combat: m.combat!, KB, gpu });
    if (tests.includes('L5')) {
      await p.waitForTimeout(700); await p.evaluate(() => { (globalThis as any).__soiree.stage.frames.length = 0; }); await p.click('text=Begin the fight'); await mark(p, 'landed'); await p.waitForTimeout(4900);
      const f = await p.evaluate(() => { const s = (globalThis as any).__soiree.stage; const raw = s.frames.slice(1), dive = performance.getEntriesByName('dive')[0]!.startTime, top = raw.indexOf(Math.max(...raw)); const at = Math.round(performance.now() - raw.slice(top + 1).reduce((n: number, v: number) => n + v, 0) - dive); const x = raw.sort((a: number, b: number) => a - b); return { worst: Math.round(x.at(-1)!), 'ms after the dive began': at, p99: +x[Math.floor(x.length * 0.99)]!.toFixed(1), median: +x[x.length >> 1]!.toFixed(1), frames: x.length, tier: s.tier }; }); log('L5', { ...f, gpu });
    }
    if (tests.includes('smooth')) { await p.waitForTimeout(500); await p.evaluate(() => { (globalThis as any).__soiree.stage.frames.length = 0; }); await p.waitForTimeout(4000); log('board fps', await p.evaluate(() => { const s = (globalThis as any).__soiree.stage; const raw = s.frames.slice(1), dive = performance.getEntriesByName('dive')[0]!.startTime, top = raw.indexOf(Math.max(...raw)); const at = Math.round(performance.now() - raw.slice(top + 1).reduce((n: number, v: number) => n + v, 0) - dive); const x = raw.sort((a: number, b: number) => a - b); return { median: +x[x.length >> 1]!.toFixed(1), p99: +x[Math.floor(x.length * 0.99)]!.toFixed(1), tier: s.tier }; })); }
    if (tests.includes('L8')) { const mem = () => p.evaluate(() => { const g = (globalThis as any).__soiree.stage.r.info; return `${g.memory.geometries} meshes ${g.memory.textures} textures ${g.programs.length} programs`; }); const a = await mem(); for (let k = 0; k < 3; k++) { if (await p.locator('.fight:not(.off)').count()) { await p.waitForSelector('text=Return to the estate >> visible=true'); await p.click('text=Return to the estate', { timeout: 15000 }); await p.waitForTimeout(2200); } await p.click('text=Begin the fight'); await p.waitForTimeout(2600); await p.waitForFunction(() => !(document.querySelector('.foot button') as HTMLButtonElement).disabled, null, { timeout: 15000 }); } log('L8', { before: a, after: await mem() }); }
    if (wrong.length) log('errors', { text: wrong.join(' | ').slice(0, 400) });
    if (tests.includes('L4')) {
      await p.waitForTimeout(1500); await c.close(); sent.bytes = 0; c = await open(profile); p = c.pages()[0] ?? await c.newPage(); wire = await line(p);
      await p.goto(url, { waitUntil: 'commit' }); await mark(p, 'title'); await press(p); await mark(p, 'combat'); const w = await marks(p);
      log('L4', { title: w.title!, playable: w.playable!, dressed: w.dressed!, combat: w.combat!, KB: await kb(p) });
    }
    await c.close();
  } catch (e) { log('FAILED', { why: String(e).slice(0, 300) }); } finally { try { rmSync(profile, { recursive: true, force: true, maxRetries: 8, retryDelay: 250 }); } catch { console.log(`could not remove ${profile}`); } }
}
server?.close();
console.log('\nmedian / worst');
for (const [t, rs] of Object.entries(rows)) console.log(t.padEnd(10), Object.keys(rs[0]!).filter((k) => typeof rs[0]![k] === 'number').map((k) => { const v = rs.map((r) => r[k] as number).sort((a, b) => a - b); return `${k} ${v[v.length >> 1]} / ${v.at(-1)}`; }).join('   '));
process.exit(0);
