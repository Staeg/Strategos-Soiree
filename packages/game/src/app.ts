import * as THREE from 'three';
import { Arena } from './combat/arena.ts';
import { Director } from './director/director.ts';
import { Board } from './overworld/board.ts';
import { blankDetail, loadDetail } from './stage/packs.ts';
import { shared } from './stage/surface.ts';
import { Stage, TIERS } from './stage/stage.ts';
import { mount, ui } from './ui/hud.tsx';

/** Builds the board behind the title. Combat and brushwork follow once it can be played. */
export async function prepare(canvas: HTMLCanvasElement, root: Element): Promise<{ enter(): void }> {
  performance.mark('engine'); const stage = new Stage(canvas); blankDetail();
  const board = await Board.load(stage.r, TIERS[stage.tier].shadow);
  const director = new Director(stage, board); director.home();
  root.toggleAttribute('inert', true); mount(root, director);
  await stage.warm(board); performance.mark('board-warm');
  stage.place = board; stage.onFrame = (dt) => director.update(dt); stage.start();
  addPointer(canvas, stage, director);

  const dressed = loadDetail(Math.min(8, stage.r.capabilities.getMaxAnisotropy())).then(() => new Promise<void>((ok) => {
    const t0 = performance.now(); const step = () => { const k = Math.min(1, (performance.now() - t0) / 500); shared.uDress.value = k; if (k < 1) requestAnimationFrame(step); else { performance.mark('dressed'); ok(); } }; step();
  }));
  dressed.then(async () => {
    const arena = await Arena.load(stage.r, TIERS[stage.tier].shadow, () => TIERS[stage.tier].mirror);
    await stage.warm(arena); await new Promise(requestAnimationFrame);
    director.rehearse(arena); await ui.rehearse(); performance.mark('combat'); ui.setReady(true); dispatchEvent(new Event('soiree:loaded'));
  });
  Object.assign(globalThis, { __soiree: { stage, director, board, shared, THREE } });
  return {
    enter() {
      root.removeAttribute('inert'); director.arrive();
      requestAnimationFrame(() => requestAnimationFrame(() => performance.mark('playable')));
    },
  };
}

function addPointer(el: HTMLCanvasElement, stage: Stage, d: Director): void {
  const ray = new THREE.Raycaster(); let down: { x: number; y: number; moved: boolean } | null = null;
  const pick = (e: PointerEvent) => { ray.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2), stage.cam); return d.board.pick(ray); };
  el.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, moved: false }; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', (e) => {
    if (!d.onBoard) { el.style.cursor = ''; return; }
    if (!down) { el.style.cursor = pick(e) ? 'pointer' : 'grab'; return; }
    const [dx, dy] = [e.clientX - down.x, e.clientY - down.y]; if (!down.moved && Math.hypot(dx, dy) < 5) return;
    down = { x: e.clientX, y: e.clientY, moved: true }; d.pan(dx, dy);
  });
  el.addEventListener('pointerup', (e) => { if (down && !down.moved && d.onBoard) d.select(pick(e)); down = null; });
  el.addEventListener('wheel', (e) => { e.preventDefault(); if (d.onBoard) d.zoom(e.deltaY); }, { passive: false });
}
