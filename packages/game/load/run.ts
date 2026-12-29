/** Cold loads and frame times on the home line: tsx load/run.ts [runs]. Build first. */
import { mkdtempSync, rmSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { sent, serve } from './serve.ts';
const server = await serve(join(import.meta.dirname, '../dist')), url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/?probe`; const rows: Record<string, number>[] = [];
for (let i = 0; i < Number(process.argv[2] ?? 5); i++) {
  sent.bytes = 0; const dir = mkdtempSync(join(tmpdir(), 'soiree-profile-')); const c = await chromium.launchPersistentContext(dir, { channel: 'chrome', headless: true, viewport: { width: 1920, height: 1080 } }); await c.addInitScript('globalThis.__name = (f) => f'); const p = c.pages()[0]!; p.on('console', (m) => { if (m.text().startsWith('LONG')) console.log(m.text()); }); p.on('pageerror', (e) => console.log('ERROR', String(e)));
  const s = await c.newCDPSession(p); await s.send('Network.enable'); await s.send('Network.emulateNetworkConditions', { offline: false, latency: 40, downloadThroughput: 2.5e6, uploadThroughput: 625000 }); const mark = (n: string) => p.waitForFunction((k) => performance.getEntriesByName(k).length > 0, n, { timeout: 30000, polling: 16 });
  await p.goto(url, { waitUntil: 'commit' }); await mark('title'); await p.click('.pair button:last-child'); await p.click('.lineup .go'); await mark('playable'); await mark('dressed'); await p.waitForTimeout(1500);
  const frames = (ms: number) => p.evaluate((t) => new Promise<number[]>((ok) => { const f: number[] = [], long: string[] = [], t0 = performance.now(); let l = t0; const go = (n: number) => { f.push(n - l); if (n - l > 20) long.push(`${Math.round(n - l)} ms at ${Math.round(n - t0)}`); l = n; if (n - t0 < t) requestAnimationFrame(go); else { if (long.length) console.log('LONG', long.join(', ')); f.shift(); f.sort((x, y) => x - y); ok([f[f.length >> 1]!, f[Math.floor(f.length * 0.99)]!, f.at(-1)!].map((x) => Math.round(x * 10) / 10)); } }; requestAnimationFrame(go); }), ms);
  const board = await frames(2500); await p.evaluate(() => new Promise<void>((ok) => { const q = (globalThis as any).__g, me = q.createAgent('tactician', 5); const go = () => { const g = q.g; if (g.world.fight) { g.speed = 1; ok(); return; } g.speed = 60; if (g.planning) for (const c of me.act(g.v, 0)) { const { side: _, ...r } = c; g.submit(r); } requestAnimationFrame(go); }; go(); })); const fight = await frames(7600); const m = await p.evaluate(() => Object.fromEntries(performance.getEntriesByType('mark').map((x) => [x.name, Math.round(x.startTime)])));
  const r = { title: m.title!, pressed: m.pressed!, playable: m.playable!, dressed: m.dressed!, KB: Math.round(sent.bytes / 1024), 'board median': board[0]!, 'board p99': board[1]!, 'fight median': fight[0]!, 'fight p99': fight[1]!, 'fight worst': fight[2]! }; rows.push(r); console.log(JSON.stringify(r)); await c.close(); try { rmSync(dir, { recursive: true, force: true, maxRetries: 8, retryDelay: 250 }); } catch { console.log(`could not remove ${dir}`); }
}
server.close(); console.log('median / worst', Object.keys(rows[0]!).map((k) => { const v = rows.map((r) => r[k]!).sort((a, b) => a - b); return `${k} ${v[v.length >> 1]} / ${v.at(-1)}`; }).join('   ')); process.exit(0);
