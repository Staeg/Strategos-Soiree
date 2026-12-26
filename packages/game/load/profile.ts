// Where the first seconds go: main-thread time by function and long tasks, from an unthrottled cold start. Build with --minify false for names.
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';
import { chromium } from 'playwright-core';
import { serve } from './serve.ts';
const s = await serve(process.argv[2] ?? join(import.meta.dirname, '../dist')); const b = await chromium.launch({ channel: 'chrome', headless: !process.argv.includes('--show') });
const p = await (await b.newContext({ viewport: { width: 1920, height: 1080 } })).newPage(); const c = await p.context().newCDPSession(p);
await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', { interval: 500 }); await c.send('Profiler.start');
await p.addInitScript('globalThis.__long=[];new PerformanceObserver(l=>{for(const e of l.getEntries())__long.push([Math.round(e.startTime),Math.round(e.duration)])}).observe({entryTypes:["longtask"]})');
await p.goto(`http://127.0.0.1:${(s.address() as AddressInfo).port}/`); await p.waitForFunction('performance.getEntriesByName("title").length'); await p.click('#enter');
await p.waitForFunction('performance.getEntriesByName("playable").length'); await p.waitForTimeout(600);
const { profile } = await c.send('Profiler.stop');
console.log(JSON.stringify(await p.evaluate('Object.fromEntries(performance.getEntriesByType("mark").map(m=>[m.name,Math.round(m.startTime)]))')), JSON.stringify(await p.evaluate('__long')));
const self = new Map<number, number>(); profile.samples!.forEach((id, i) => self.set(id, (self.get(id) ?? 0) + profile.timeDeltas![i]! / 1000));
const kids = new Map(profile.nodes.map((n) => [n.id, n])); const total = new Map<string, number>(), own = new Map<string, number>();
const walk = (id: number, seen: Set<string>): number => { const n = kids.get(id)!, k = `${n.callFrame.functionName || 'anon'}:${n.callFrame.lineNumber}`, first = !seen.has(k); const next = new Set(seen).add(k); let t = self.get(id) ?? 0; own.set(k, (own.get(k) ?? 0) + t); for (const x of n.children ?? []) t += walk(x, next); if (first) total.set(k, (total.get(k) ?? 0) + t); return t; };
walk(profile.nodes[0]!.id, new Set());
const top = (m: Map<string, number>, n: number) => [...m].filter(([k]) => !/^\((idle|root|program)/.test(k)).sort((a, z) => z[1] - a[1]).slice(0, n).map(([k, v]) => `${v.toFixed(0)} ${k}`).join('\n  ');
console.log('own\n ', top(own, 16), '\ntotal\n ', top(total, 45)); await b.close(); process.exit(0);
