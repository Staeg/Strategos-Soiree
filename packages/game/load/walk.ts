// Plays the prototype and photographs it: tsx load/walk.ts <url> <out-dir>
import { chromium } from 'playwright-core';
const [url, out] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chrome', headless: true });
const p = await (await b.newContext({ viewport: { width: Number(process.env.W ?? 1600), height: Number(process.env.H ?? 900) } })).newPage();
p.on('console', (m) => { if (m.type() !== 'debug') console.log(m.type(), m.text().slice(0, 900)); }); p.on('pageerror', (e) => console.log(String(e.stack).slice(0, 900)));
const snap = (n: string) => p.screenshot({ path: `${out}/x-${n}.jpg`, quality: 90, type: 'jpeg' }); const mark = (n: string) => p.waitForFunction((k) => performance.getEntriesByName(k).length > 0, n, { timeout: 25000 }); const rest = (ms: number) => p.waitForTimeout(ms);
/** Holds the zoom at a given point, so a slow photograph cannot miss it. */
const hold = (k: number, mode: string) => p.evaluate(([v, m]) => { const d = (globalThis as any).__e.d; d.mode = 'held'; d.k = v; (globalThis as any).__m = m; }, [k, mode] as const); const go = () => p.evaluate(() => { (globalThis as any).__e.d.mode = (globalThis as any).__m; });
try {
  await p.goto(url!); await mark('title'); await rest(1200); await p.mouse.move(400, 300); await rest(400); await snap('0title'); await mark('dressed'); await p.click('#enter'); await mark('playable'); await snap('1opening'); await p.mouse.move(1130, 360); await rest(2300); await snap('2board');
  console.log('cards drawn', await p.evaluate(() => (globalThis as any).__e?.press.drawn));
  const at = await p.evaluate(() => (globalThis as any).__e.press.project(-2.944, 1.4, 0.2)); await p.mouse.click(at[0], at[1]); await p.hover('.card:nth-child(2)'); await rest(500); await snap('3read');
  await p.click('button.big'); for (const k of [0.25, 0.45, 0.62, 0.8]) { await hold(k, 'fall'); await rest(220); await snap(`4zoom${Math.round(k * 100)}`); } await go(); await mark('landed');
  // The blows, by the fight's own clock, since a photograph takes time.
  for (const [n, who, act, t] of [['5windup', 'left', 'strike', 0.3], ['6hit', 'right', 'struck', 0.02], ['7after', 'right', 'struck', 0.35], ['8volley', 'right', 'answer', 0.42], ['9struck', 'left', 'struck', 0.2]] as const) { await p.waitForFunction(([w, a, k]) => { const h = (globalThis as any).__e.d.world[w as string]; return h.act === a && h.t >= (k as number); }, [who, act, t] as const, { timeout: 9000, polling: 'raf' }); await snap(n); }
  await p.waitForFunction(() => !document.querySelector<HTMLButtonElement>('.foot button')!.disabled); await rest(500); await snap('a-rest'); await p.click('.foot button:nth-child(2)'); await rest(2600); await snap('b-back');
  console.log(await p.evaluate(() => performance.getEntriesByType('mark').map((m) => `${m.name} ${Math.round(m.startTime)}`).join('  ')));
} catch (e) { console.log(String(e).slice(0, 600)); await snap('error'); }
await b.close();
