import { installCrashReporter, LocalSession, watch } from '@soiree/app-core';
import { createAgent } from '@soiree/sim';
import { Game } from './game.ts';
import { button, h, Page, picture } from './hud.ts';
import { doors, lineup } from './lobby.ts';
import { Press } from './press.ts';
import { Studio } from './studio.ts';
import { SIGNS } from './moves.ts';
import { WALLS } from './world.ts';
import './page.css';

/** Every piece of every hero: all ten are in every match. */
const PARTS = 'wing,armLow,armUp,footA,footB,skirt,torso,ruff,head,flame,flameEye,iris,ruffFront,snuffer,armGrip,wheel,shrine,halo,saint,bell0,bell1,bell2,doorOut,doorIn,horn,gnDial,gnFin,gnTorso,gnHead,gnThigh,gnShin,gnArmUp,gnArmLow,gnSword,veCloak,veBody,veHead,veArm,veScythe,veStar,caFrame,caBeads,caCoat,caNeck,caHead,caWing,caLeg,moMantle,moBody,moHead,moAntenna,moArm,moLantern,moFoot,laSuit,laCollar,laSquare,laHat,laGlove,laFist,laShoe,haBody,haCape,haLamp,haRoof,haArm,haBuoy,haBoot,viTail,viCoat,viHead,viArm,viNapkin,viCarafe,viTray,scCoat,scHead,scHat,scFish,scArm,scTusk,scCoil,scBoot'.split(',');

const $ = <T extends Element>(q: string): T => document.querySelector<T>(q)!; const el = $<HTMLCanvasElement>('#stage'), title = $<HTMLElement>('#title'), ui = $<HTMLElement>('#ui'), wait = $('#wait'); performance.mark('title'); installCrashReporter();
try {
  const press = new Press(el), studio = new Studio(press), g = new Game(press, studio), page = new Page(g, studio, press, () => home()); g.hud = page; { const s = h('span', 'sr', 'Strategos Soirée'), w = Math.min(600, innerWidth * 0.8); $('#title h1').replaceChildren(picture(studio, 'logo:', w, Math.round((w / 8.7) * 3.35)), s); }
  let screen: HTMLElement | null = null; const put = (e: HTMLElement | null) => { screen?.remove(); screen = e; if (e) ui.append(e); };
  const home = () => { watch(null); g.leave(); put(null); page.root.remove(); title.hidden = false; $('#doors').replaceChildren(doors(choose, play)); };
  const choose = (d: Parameters<typeof lineup>[2]) => { title.hidden = true; put(lineup(studio, page, d, home, play)); };
  /** Sits down to a match: the wall turns over as soon as there is enough behind it. */
  const play = (s: LocalSession) => {
    performance.mark('pressed'); title.hidden = true; put(null); g.begin(s); g.ready = false; page.start(); if (press.ready()) wait.textContent = ''; const w = g.world!; const note = h('p', 'waking', 'Waking the house…'); ui.append(note); g.open(() => { note.remove(); ui.append(page.root); });
    void studio.all(w.need(), true).then(async () => { g.ready = true; await studio.all(PARTS); await studio.all([...w.later(), ...SIGNS, ...'0123456789+'.split('').flatMap((c) => [`num:${c}:r`, `num:${c}:g`])]); performance.mark('dressed'); await keep(); }).catch(fail);
  };
  let jammed = false; home(); const t0 = performance.now(); let last = t0;
  const loop = (t: number) => { requestAnimationFrame(loop); if (jammed) return; try { if (!press.ready()) return; } catch (e) { jammed = true; return fail(e); } const now = Math.max(0, (t - t0) / 1000); try { g.frame(now, Math.min(0.05, Math.max(0, (t - last) / 1000))); last = t; if (g.playing) page.frame(); } catch (e) { jammed = true; throw e; } };
  requestAnimationFrame(loop); void studio.all(WALLS, true);

  // The graphics driver can take the picture away at any time. The match is saved, so a fresh page picks it up.
  el.addEventListener('webglcontextlost', () => { jammed = true; ui.replaceChildren(h('div', 'finale', h('div', '', h('h2', '', 'The lights went out'), h('p', '', 'Your graphics driver dropped the picture. Your match is saved up to the start of this stage.'), button('Light them again', () => location.reload(), 'go big')))); });
  let down: { far: number } | null = null; addEventListener('pointermove', (e) => { g.mouse.x = e.clientX / innerWidth; g.mouse.y = e.clientY / innerHeight; g.mouse.seen = true; g.mouse.over = e.target === el; if (down) { down.far += Math.abs(e.movementX) + Math.abs(e.movementY); if (g.playing && g.k === 0 && down.far > 5) g.pan(e.movementX, e.movementY); } });
  el.addEventListener('pointerdown', (e) => { if (e.button === 0) down = { far: 0 }; }); addEventListener('pointerup', () => { if (down && down.far <= 5) g.clickBoard(); down = null; }); addEventListener('pointercancel', () => { down = null; }); document.documentElement.addEventListener('pointerleave', () => { g.mouse.over = false; }); el.addEventListener('contextmenu', (e) => { e.preventDefault(); if (g.playing) g.cancel(); }); el.addEventListener('wheel', (e) => { if (g.playing && g.k === 0) g.zoom(e.deltaY); }, { passive: true });
  addEventListener('keydown', (e) => { if (!g.playing || e.repeat || e.altKey || e.metaKey || (e.ctrlKey && e.key !== 'Control')) return; const k = e.key.toLowerCase(), t = e.target as HTMLElement; if (k === 'control' || t.tagName === 'INPUT' || ((k === ' ' || k === 'enter') && (t.tagName === 'BUTTON'))) return; if (k === 'tab' && !g.world?.fight) return; if ([' ', 'tab', 'enter'].includes(k)) e.preventDefault(); if (!page.key(k)) g.key(k); });
  if (import.meta.env.DEV || location.search === '?probe') Object.assign(globalThis, { __g: { g, press, studio, page, play, LocalSession, createAgent } });
} catch (e) { fail(e); }
/** Keeps the files for next time, once nobody is waiting for anything. */
async function keep(): Promise<void> { if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return; const r = await navigator.serviceWorker.register('./sw.js').then(() => navigator.serviceWorker.ready).catch(() => null); r?.active?.postMessage(performance.getEntriesByType('resource').map((e) => e.name)); }
function fail(e: unknown): void { console.error(e); title.hidden = false; wait.textContent = 'The press has jammed: this browser could not start the drawing engine.'; }
