import { Director } from './director.ts';
import { BLACK, CORAL, letter, measure } from './pen.ts';
import { page, print } from './page.ts';
import { Press } from './press.ts';
import { Studio } from './studio.ts';
import { World } from './world.ts';
import './page.css';

const $ = <T extends Element>(q: string): T => document.querySelector<T>(q)!; const el = $<HTMLCanvasElement>('#stage'), enter = $<HTMLButtonElement>('#enter'), wait = $('#wait');
performance.mark('title');
try {
  const press = new Press(el), studio = new Studio(press); const ui = page($<HTMLElement>('#ui')); const d = new Director(press, studio, { ...ui, mode(m) { ui.mode(m); $('#title').classList.toggle('gone', m !== 'title'); } }); ui.bind(d);
  // The name, in the house hand. An O here is always occupied.
  { const h = $('h1'), k = Math.min(92, innerWidth * 0.058), a = 'Strategos', b = 'Soirée'; const w = Math.max(measure(a, k), measure(b, k * 1.24)) + k, c = print(Math.ceil(w), Math.ceil(k * 3.5), (p) => { letter(p, a, (w - measure(a, k)) / 2, k * 0.12, k, { weight: 0.2 }); letter(p, b, (w - measure(b, k * 1.24)) / 2 + 5, k * 1.80 + 5, k * 1.24, { weight: 0.19, col: CORAL }); letter(p, b, (w - measure(b, k * 1.24)) / 2, k * 1.80, k * 1.24, { weight: 0.15, col: BLACK }); }); c.setAttribute('aria-hidden', 'true'); const s = document.createElement('span'); s.className = 'sr'; s.textContent = 'Strategos Soirée'; h.replaceChildren(c, s); }
  const t0 = performance.now(); let last = t0;
const loop = (t: number) => { requestAnimationFrame(loop); try { if (!press.ready()) return; } catch (e) { d.frame = () => {}; fail(e); return; } const now = Math.max(0, (t - t0) / 1000); d.frame(now, Math.min(0.05, Math.max(0, (t - last) / 1000))); last = t; };
  const free = async () => { while (d.busy) await new Promise((r) => setTimeout(r, 60)); };
  const work = (async () => {
    await studio.ahead(World.WALL.slice(0, 7)); requestAnimationFrame(loop); await studio.ahead(World.WALL); await studio.ahead(d.world.need()); await studio.ahead(World.CAST); while (!press.ready()) await new Promise((r) => setTimeout(r, 8)); d.ready = true; performance.mark('ready'); wait.textContent = '';
    await free(); for (const n of [World.STAGE, ...World.FIGHT]) { await free(); await studio.ahead([n], 8); await new Promise((r) => setTimeout(r)); } for (const [s, h, c] of [['Gutter', 50], ['Grapeshot', 48], ['173', 96, 1], ['81', 96, 1]] as const) { await free(); studio.word(s, h); studio.word(s, h, 'rgba(0,0,0,1)'); if (c) studio.word(s, h, 'rgba(0,255,0,1)'); await new Promise((r) => setTimeout(r)); }
    performance.mark('dressed'); console.info(`everything drawn in ${Math.round(studio.spent)} ms`);
    // Keep the files for next time, once nobody is waiting for anything.
    if (import.meta.env.PROD && 'serviceWorker' in navigator) { const r = await navigator.serviceWorker.register('./sw.js').then(() => navigator.serviceWorker.ready).catch(() => null); r?.active?.postMessage(performance.getEntriesByType('resource').map((e) => e.name)); }
  })(); work.catch(fail);
  enter.addEventListener('click', () => { performance.mark('pressed'); if (!d.ready) wait.textContent = 'Waking them…'; d.enter(); });
  let down: { x: number; y: number; far: number } | null = null; addEventListener('pointermove', (e) => { d.mouse.x = e.clientX / innerWidth; d.mouse.y = e.clientY / innerHeight; d.mouse.seen = true; if (down) { down.far += Math.abs(e.movementX) + Math.abs(e.movementY); if (d.mode === 'board' && down.far > 5) d.pan(e.movementX, e.movementY); } });
  el.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, far: 0 }; }); addEventListener('pointerup', (e) => { if (down && down.far <= 5 && e.target === el) d.click((performance.now() - t0) / 1000); down = null; }); el.addEventListener('wheel', (e) => { if (d.mode === 'board') d.zoom(e.deltaY); }, { passive: true }); addEventListener('keydown', (e) => { if (e.key === 'Escape') d.select(null); });
  if (import.meta.env.DEV) Object.assign(globalThis, { __e: { d, press, studio } });
} catch (e) { fail(e); }
function fail(e: unknown): void { console.error(e); wait.textContent = 'The press has jammed: this browser could not start the drawing engine.'; enter.disabled = true; }
