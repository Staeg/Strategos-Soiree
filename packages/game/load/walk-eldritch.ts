// Plays the eldritch prototype and photographs it: tsx load/walk-eldritch.ts <url> <out-dir>
import { chromium } from 'playwright-core';
const [url, out] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chrome', headless: true });
const p = await (await b.newContext({ viewport: { width: Number(process.env.W ?? 1600), height: Number(process.env.H ?? 900) } })).newPage();
p.on('console', (m) => { if (m.type() !== 'debug') console.log(m.type(), m.text().slice(0, 900)); }); p.on('pageerror', (e) => console.log(String(e.stack).slice(0, 900)));
const snap = (n: string) => p.screenshot({ path: `${out}/x-${n}.jpg`, quality: 90, type: 'jpeg' }); const mark = (n: string) => p.waitForFunction((k) => performance.getEntriesByName(k).length > 0, n, { timeout: 25000 }); const rest = (ms: number) => p.waitForTimeout(ms);
try {
  await p.goto(url!); await mark('title'); await rest(1200); await p.mouse.move(400, 300); await rest(400); await snap('0title'); await mark('dressed'); await p.click('#enter'); await mark('playable'); await rest(700); await snap('1waking'); await p.mouse.move(1250, 330); await rest(2300); await snap('2board');
  console.log('cards drawn', await p.evaluate(() => (globalThis as any).__e?.press.drawn));
  await p.mouse.click(1330, 420); await rest(300); const at = await p.evaluate(() => (globalThis as any).__e.press.project(-3.4, 1.4, 3.2)); await p.mouse.click(at[0], at[1]); await p.hover('.card:nth-child(2)'); await rest(500); await snap('3read');
  await p.click('button.big'); await rest(620); await snap('4fall'); await rest(200); await snap('5bite'); await mark('landed'); await snap('6hall'); await rest(1500); await snap('7duchess'); await rest(1900); await snap('8reliquary'); await rest(1200);
  // The blows, by the hall's own clock, since a photograph takes time.
  for (const [n, who, act, t] of [['9windup', 'left', 'strike', 0.3], ['10hit', 'right', 'struck', 0.02], ['11after', 'right', 'struck', 0.35], ['12volley', 'right', 'answer', 0.42], ['13struck', 'left', 'struck', 0.2]] as const) { await p.waitForFunction(([w, a, k]) => { const h = (globalThis as any).__e.d.hall[w as string]; return h.act === a && h.t >= (k as number); }, [who, act, t] as const, { timeout: 9000, polling: 'raf' }); await snap(n); }
  await p.waitForFunction(() => !document.querySelector<HTMLButtonElement>('.foot button')!.disabled); await snap('14rest'); await p.click('.foot button:nth-child(2)'); await rest(1700); await snap('15back');
  console.log(await p.evaluate(() => performance.getEntriesByType('mark').map((m) => `${m.name} ${Math.round(m.startTime)}`).join('  ')));
} catch (e) { console.log(String(e).slice(0, 600)); await snap('error'); }
await b.close();
