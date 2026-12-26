// The title answers before anything heavy exists. This file must stay tiny: no engine, no simulation.
import board from '../packs/board.glb?url';
import env from '../packs/env-board.webp?url';
import detail from '../packs/detail.webp?url';
import duchess from '../packs/duchess-small.glb?url';
import reliquary from '../packs/reliquary-small.glb?url';

const enter = document.querySelector<HTMLButtonElement>('#enter')!;
const wait = document.querySelector('#wait')!;

/** The board's models travel beside the engine rather than after it; packs.ts picks them up. */
function early(): void {
  globalThis.__early = new Map([board, duchess, reliquary, env, detail].map((u) => { const r = fetch(u, { priority: u === detail ? 'low' : 'high' }).then((x) => (x.ok ? x.arrayBuffer() : null)).catch(() => null); return [u, r]; }));
}

/** Waking a laptop's fast graphics chip can take a second; it does so while the downloads run. */
function wake(): void {
  document.querySelector<HTMLCanvasElement>('#stage')!.getContext('webgl2', { alpha: false, antialias: false, depth: true, stencil: false, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
}

// The board starts loading the moment the title has been painted.
const game = new Promise<typeof import('../app.ts')>((ok, no) => {
  requestAnimationFrame(() => requestAnimationFrame(() => { performance.mark('title'); import('../app.ts').then(ok, no); early(); wake(); }));
});
const ready = game.then((g) => g.prepare(document.querySelector<HTMLCanvasElement>('#stage')!, document.querySelector('#ui')!));
ready.catch(() => { wait.textContent = 'The doors are stuck: the game could not start in this browser.'; enter.disabled = true; });

enter.addEventListener('click', async () => {
  performance.mark('pressed'); enter.disabled = true;
  const late = setTimeout(() => { wait.textContent = 'Lighting the lamps…'; }, 250);
  const app = await ready; clearTimeout(late);
  document.querySelector('#title')!.classList.add('gone'); app.enter();
}, { once: true });

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  addEventListener('load', async () => {
    await navigator.serviceWorker.register('./sw.js'); const sw = (await navigator.serviceWorker.ready).active;
    // Whatever arrived before the worker did is handed to it, so the next visit has everything.
    const send = () => sw?.postMessage(performance.getEntriesByType('resource').map((e) => e.name).filter((u) => u.includes('/assets/')));
    send(); addEventListener('soiree:loaded', send);
  });
}
