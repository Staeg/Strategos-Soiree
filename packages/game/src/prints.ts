import type { CardId, HeroId } from '@soiree/sim';
import { ART } from './cast.ts';
import { at, BLACK, CORAL, GREEN, hash, ink, letter, measure, oval, PAPER, Pen, taper, type Ink, type P } from './pen.ts';
import { PRINT, shift, size, chain, type Look, type M4 } from './press.ts';
import { PUPPETS, type Rig } from './puppets.ts';
/** Pictures for the interface: the same drawings, assembled on a plain canvas and coloured there instead of on the press. */
export type Canvas = OffscreenCanvas | HTMLCanvasElement;
export const blank = (w: number, h: number): Canvas => (typeof OffscreenCanvas === 'undefined' ? Object.assign(document.createElement('canvas'), { width: w, height: h }) : new OffscreenCanvas(w, h));
export const pencil = (c: Canvas): CanvasRenderingContext2D => c.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D;
const TAU = Math.PI * 2;

/** Ink densities to colours, coral and green a little out of register. */
export function proof(c: Canvas): void {
  const g = pencil(c), W = c.width, H = c.height, d = g.getImageData(0, 0, W, H), s = new Uint8ClampedArray(d.data), o = d.data; const { black: K, coral: R, green: G, paper: B } = PRINT;
  for (let i = 0, n = 0; n < W * H; n++, i += 4) {
    if (!s[i + 3]) continue; const x = n % W, y = (n / W) | 0, i1 = i + (2 - W) * 4, i2 = i + (W * 2 - 1) * 4;
    const k = s[i]! / 255, v = (y > 0 && x < W - 2 && s[i1 + 3]! > 250 ? s[i1 + 1]! : s[i + 1]!) / 255, u = (y < H - 2 && x > 0 && s[i2 + 3]! > 250 ? s[i2 + 2]! : s[i + 2]!) / 255;
    const dot = (q: number) => (q < 0.03 ? 0 : q > 0.96 ? 1 : 0.62 * q + 0.38 * (((x + y) % 6 < 3) === ((x - y + 6000) % 6 < 3) ? 1 : 0) * Math.min(1, q * 1.6)); const c1 = dot(v), g1 = dot(u);
    for (let j = 0; j < 3; j++) o[i + j] = (B[j]! * (1 - c1 * (1 - R[j]!)) * (1 - g1 * (1 - G[j]!)) * (1 - k) + K[j]! * k) * 255;
  }
  g.putImageData(d, 0, 0);
}

const cache = new Map<string, Canvas>(), ROUGH = 0.7;
function piece(name: string, swap: boolean, cut: number, DETAIL: number): Canvas {
  const id = `${name}${swap ? '~' : ''}${cut} ${DETAIL}`, hit = cache.get(id); if (hit) return hit; const [[x0, y0, x1, y1], f] = ART[name]!, m = cut + 2; const c = blank(Math.ceil((x1 - x0 + 2 * m) * DETAIL), Math.ceil((y1 - y0 + 2 * m) * DETAIL)), g = pencil(c);
  g.scale(DETAIL, DETAIL); g.translate(m - x0, m - y0); f(new Pen(g));
  if (swap) { const d = g.getImageData(0, 0, c.width, c.height); for (let i = 0; i < d.data.length; i += 4) [d.data[i + 1], d.data[i + 2]] = [d.data[i + 2]!, d.data[i + 1]!]; g.putImageData(d, 0, 0); }
  if (cut) { const e = blank(c.width, c.height), q = pencil(e), r = cut * DETAIL; for (let i = 0; i < 12; i++) q.drawImage(c, Math.cos((i / 12) * TAU) * r, Math.sin((i / 12) * TAU) * r); q.globalCompositeOperation = 'source-in'; q.fillStyle = PAPER; q.fillRect(0, 0, e.width, e.height); q.globalCompositeOperation = 'source-over'; q.drawImage(c, 0, 0); cache.set(id, e); return e; }
  cache.set(id, c); return c;
}
/** Puts puppets together flat. `k` is pixels to a world unit. */
class Flat implements Rig {
  constructor(readonly g: CanvasRenderingContext2D, readonly k: number, readonly x: number, readonly y: number, readonly cut = 5) {}
  put(name: string, m: M4, o: Look = {}): void {
    const { g, k } = this, [[x0, y0]] = ART[name]!, p = this.cut + 2, u = k / 100, big = Math.hypot(m[0]!, m[1]!) * u, DETAIL = big > 1.1 ? 1.8 : big > 0.75 ? 1.1 : ROUGH, c = piece(name, !!o.swap, this.cut, DETAIL);
    g.setTransform(m[0]! * u, -m[1]! * u, -m[4]! * u, m[5]! * u, this.x + m[12]! * k, this.y - m[13]! * k); g.globalAlpha = o.fade ?? 1; g.drawImage(c, x0 - p, y0 - p, c.width / DETAIL, c.height / DETAIL); g.globalAlpha = 1; g.setTransform(1, 0, 0, 1, 0, 0);
  }
}
/** Where the face is, in each hero's own units: its middle, and how much to show. */
const FACE: Record<HeroId, [x: number, y: number, h: number]> = { tallowDuchess: [0, 7.6, 4.9], gnomon: [0.35, 7.7, 3.9], vespertine: [0, 7.8, 3.7], carrionAbacus: [0.75, 7.6, 4], mothTenor: [0.05, 6.7, 4], lacuna: [0, 8.0, 5.7], saintHalyard: [0, 6.4, 4.6], vintnerGhast: [0, 7.9, 4.4], scrimshander: [0.6, 5.3, 3.8], brassReliquary: [-0.1, 4.6, 5.6] };
/** A hero, from head to foot or only the face, filling the given room. */
export function hero(id: HeroId, W: number, H: number, face: boolean, act: 'idle' | 'attack' = 'idle', t = 0): Canvas {
  const c = blank(W, H), g = pencil(c), u = PUPPETS[id]; const [x, y, h] = face ? FACE[id] : [0, u.tall / 2, u.tall * 1.04], k = H / h;
  u.draw(new Flat(g, k, W / 2 - x * k, H / 2 + y * k), size(1), { w: 1.1, d: { act, t } }); proof(c); return c;
}

// ---- the pictures on the cards -------------------------------------------------------------
type Part = readonly [name: string, x: number, y: number, s: number, turn?: number, o?: { swap?: 1; flip?: 1 }];
type Ground = 'rays' | 'night' | 'lines' | 'chess' | 'waves' | 'rings' | 'rain' | 'dots' | 'road';
const VW = 160, VH = 92;
/** Drawn on 160 by 92; the figure a part turns on goes at (x, y). */
const CARD: Record<CardId, readonly [Ground, Ink, Ink, ...Part[]]> = {
  sprint: ['road', GREEN, PAPER, ['minion0', 80, 84, 0.52, 0.22], ['fxDash', 6, 60, 0.13], ['fxDash', 2, 72, 0.12]], roam: ['road', PAPER, GREEN, ['lamp', 124, 84, 0.26], ['minion1', 74, 82, 0.4, 0.1], ['minion0', 36, 84, 0.34, 0.1]],
  skirmish: ['rays', CORAL, BLACK, ['gnSword', 62, 92, 0.2, 0.75], ['scTusk', 98, 84, 0.2, -0.75], ['burst', 80, 38, 0.13]], reinforce: ['lines', GREEN, PAPER, ['minion0', 36, 84, 0.42], ['minion1', 80, 88, 0.52], ['minion2', 124, 84, 0.42]],
  fallBack: ['road', BLACK, ink(0.6), ['door', 120, 86, 0.36], ['minion2', 54, 84, 0.46, 0.2]], pressTheAttack: ['rays', BLACK, CORAL, ['fxPoint', 80, 80, 0.52, 0], ['fxPoint', 36, 70, 0.34, 0.2], ['fxPoint', 124, 70, 0.34, -0.2]],
  secondWind: ['waves', PAPER, GREEN, ['feather', 40, 36, 0.6, 0.6], ['fxHelp', 82, 84, 0.52], ['feather', 124, 46, 0.6, -0.7]], holdTheLine: ['chess', PAPER, BLACK, ['stalk', 80, 98, 0.13], ['orb', 80, 42, 0.26], ['orbIris', 80, 42, 0.26]],
  snuff: ['rays', BLACK, CORAL, ['fxCandle', 80, 90, 0.36], ['fxSnuffer', 80, 58, 0.15]], waxSeal: ['lines', GREEN, ink(0.2, 0, 1), ['letter0', 80, 46, 0.25], ['fxShell', 80, 50, 0.22]], rekindle: ['rays', CORAL, PAPER, ['flame', 80, 84, 0.33], ['flameEye', 80, 60, 0.33], ['iris', 80, 60, 0.33]],
  highNoon: ['rays', PAPER, CORAL, ['fxSun', 80, 46, 0.2]], hourHand: ['rings', GREEN, BLACK, ['gnDial', 80, 46, 0.19], ['gnSword', 80, 62, 0.13, 1.1]], stoppedClock: ['night', BLACK, PAPER, ['gnDial', 80, 46, 0.19], ['scTusk', 116, 92, 0.18, -0.9]], rewind: ['rings', PAPER, CORAL, ['gnDial', 58, 46, 0.16], ['gnDial', 104, 46, 0.16], ['fxSpiral', 81, 46, 0.18]],
  outOfTheDark: ['night', BLACK, PAPER, ['veHead', 66, 84, 0.33], ['veScythe', 108, 94, 0.18, -0.2]], moonpath: ['night', BLACK, GREEN, ['moon', 118, 30, 0.07], ['veStar', 30, 60, 0.7], ['veStar', 58, 44, 0.8], ['veStar', 86, 52, 0.7], ['fxThread', 26, 60, 0.18, -0.1]], fade: ['rain', ink(0.65), BLACK, ['veCloak', 80, 12, 0.18], ['veCloak', 80, 12, 0.18, 0, { flip: 1 }]], nightfall: ['night', BLACK, CORAL, ['fxSun', 80, 92, 0.22], ['veHead', 80, 78, 0.27]],
  circling: ['rings', PAPER, CORAL, ['caHead', 44, 34, 0.4], ['caHead', 118, 66, 0.4, 0, { flip: 1 }]], updraught: ['waves', GREEN, PAPER, ['caWing', 74, 20, 0.3, 0.9], ['caWing', 86, 20, 0.3, -0.9, { flip: 1 }]], sumOfDebts: ['lines', PAPER, ink(0.35), ['caFrame', 80, 84, 0.28], ['caBeads', 62, 26, 0.28], ['caBeads', 98, 42, 0.28], ['caBeads', 74, 58, 0.28]],
  lure: ['rays', BLACK, GREEN, ['moLantern', 80, 6, 0.4], ['fxMoth', 34, 40, 0.42, 0.4], ['fxMoth', 126, 58, 0.42, -0.4]], flit: ['dots', PAPER, GREEN, ['fxMoth', 44, 58, 0.7, 0.3], ['fxMoth', 104, 36, 0.86, -0.2]], lampSeason: ['night', BLACK, GREEN, ['lamp', 40, 90, 0.28], ['lamp', 80, 88, 0.3], ['lamp', 120, 90, 0.28]], encore: ['rays', CORAL, BLACK, ['fxStaff', 8, 52, 0.36], ['fxNote0', 46, 56, 0.42], ['fxNote1', 108, 52, 0.42]],
  elision: ['lines', PAPER, ink(0.25), ['fxDash', 30, 46, 0.25], ['laShoe', 40, 80, 0.7], ['fxVoid', 124, 46, 0.18]], unwrite: ['dots', PAPER, BLACK, ['fxVoid', 100, 46, 0.2], ['laFist', 48, 70, 0.42, 0.7]], silenceBetween: ['lines', BLACK, ink(0.7), ['laCollar', 80, 26, 0.46]], lacuna: ['rings', PAPER, BLACK, ['fxVoid', 80, 50, 0.21], ['laHat', 80, 24, 0.3]],
  rescueLine: ['waves', GREEN, BLACK, ['haBuoy', 98, 46, 0.36], ['fxRope', 0, 46, 0.19]], foghorn: ['rays', BLACK, PAPER, ['horn', 14, 54, 0.26, -0.06], ['fxBlast', 122, 48, 0.3]], keepersOath: ['night', BLACK, GREEN, ['haLamp', 80, 78, 0.5]], beacon: ['night', BLACK, CORAL, ['fxBeam', 74, 34, 0.24], ['haBody', 40, 102, 0.17], ['haLamp', 40, 24, 0.17]],
  spikedCup: ['dots', PAPER, CORAL, ['fxGlass', 80, 86, 0.33], ['drop', 60, 20, 0.8], ['drop', 104, 26, 0.7]], secondGlass: ['lines', GREEN, PAPER, ['fxGlass', 52, 86, 0.3, 0.14], ['fxGlass', 108, 86, 0.3, -0.14]], vintage: ['lines', PAPER, ink(0.3), ['viCarafe', 52, 18, 0.5], ['viCarafe', 80, 14, 0.54], ['viCarafe', 108, 18, 0.5]],
  killLine: ['rays', CORAL, BLACK, ['fxRope', 0, 62, 0.16, -0.2], ['scTusk', 62, 50, 0.24, 1.37]], boneNeedle: ['dots', BLACK, PAPER, ['scTusk', 52, 84, 0.24, 0.9]], etch: ['waves', PAPER, BLACK, ['fxTail', 80, 86, 0.19]],
  rangingShot: ['rings', PAPER, CORAL, ['fxShell', 104, 40, 0.42, 0.5], ['fxBlast', 30, 50, 0.3]], tampPowder: ['dots', GREEN, BLACK, ['fxShell', 42, 60, 0.38], ['fxShell', 80, 50, 0.44], ['fxShell', 118, 60, 0.38]], brace: ['chess', PAPER, CORAL, ['wheel', 52, 50, 0.27], ['wheel', 110, 50, 0.27]], relicShell: ['rays', BLACK, CORAL, ['fxShell', 80, 46, 0.55], ['halo', 80, 40, 0.1]],
};
function ground(p: Pen, g: Ground, a: Ink, b: Ink): void {
  const all: P[] = [[0, 0], [VW, 0], [VW, VH], [0, VH]]; p.fill(all, a, { smooth: false });
  if (g === 'rays') for (let i = 0; i < 22; i++) { const q = (i / 22) * TAU; p.stroke([at(80, 50, 26, q), at(80, 50, 120, q)], (t) => 1 + 6 * t, b); }
  if (g === 'night') for (let i = 0; i < 26; i++) p.dot(VW * hash(i, 2), VH * hash(i, 3), 0.8 + 1.6 * hash(i, 4), b); if (g === 'dots') for (let i = 0; i < 60; i++) p.dot((i % 12) * 14 + ((i / 12) & 1 ? 3 : 10), ((i / 12) | 0) * 20 + 8, 3, b);
  if (g === 'lines') for (let i = 0; i < 12; i++) p.stroke([[0, i * 8 + 4], [VW, i * 8 + 5]], 2.6, b); if (g === 'rings') for (let i = 0; i < 8; i++) p.stroke(oval(80, 46, 20 + i * 12), 2.8, b, { closed: true });
  if (g === 'chess') for (let i = 0; i < 40; i++) { const x = (i % 8) * 20, y = ((i / 8) | 0) * 20; if ((x + y) % 40) p.fill([[x, y], [x + 20, y], [x + 20, y + 20], [x, y + 20]], b, { smooth: false }); }
  if (g === 'waves') for (let i = 0; i < 9; i++) p.stroke(Array.from({ length: 17 }, (_, k) => [k * 10, 6 + i * 11 + (k & 1 ? 3 : -3)] as P), 2.8, b); if (g === 'rain') for (let i = 0; i < 40; i++) { const x = VW * hash(i, 7), y = VH * hash(i, 8); p.stroke([[x, y], [x - 5, y + 18]], taper(3), b); }
  if (g === 'road') { p.fill([[0, 76], [VW, 70], [VW, VH], [0, VH]], b === PAPER ? ink(0.2) : b, { smooth: false }); p.stroke([[0, 76], [VW, 70]], 3.4); for (let i = 0; i < 9; i++) p.stroke([[i * 19, 88], [i * 19 + 9, 87]], 3, BLACK); }
}
export function cardPicture(id: CardId, W: number, H: number): Canvas {
  const [g, a, b, ...parts] = CARD[id], c = blank(W, H), q = pencil(c), k = W / VW; q.scale(k, k); ground(new Pen(q, 0.7), g, a, b); q.setTransform(1, 0, 0, 1, 0, 0); const f = new Flat(q, 100 * k, 0, 0, 7);
  for (const [n, x, y, s, r = 0, o = {}] of parts) { const co = Math.cos(-r) * s, si = Math.sin(-r) * s, fl = o.flip ? -1 : 1; f.put(n, new Float32Array([co * fl, si * fl, 0, 0, -si, co, 0, 0, 0, 0, 1, 0, x / 100, -y / 100, 0, 1]), o.swap ? { swap: 1 } : {}); }
  proof(c); return c;
}
/** The name of the house, in the house hand. */
export function logo(W: number): Canvas {
  const a = 'Strategos', b = 'Soirée', k = W / 8.7, c = blank(W, Math.ceil(k * 3.35)), g = pencil(c), p = new Pen(g, k / 90); const x = (W - measure(a, k)) / 2, y = (W - measure(b, k * 1.24)) / 2;
  letter(p, a, x, k * 0.1, k, { weight: 0.2 }); letter(p, b, y + k * 0.055, k * 1.755, k * 1.24, { weight: 0.19, col: CORAL }); letter(p, b, y, k * 1.7, k * 1.24, { weight: 0.15 }); proof(c); return c;
}
/** Any single drawing, coloured: small signs for the interface. */
export function sign(name: string, W: number, H: number, swap = false): Canvas { const c = blank(W, H), [[x0, y0, x1, y1]] = ART[name]!, k = Math.min(W / (x1 - x0), H / (y1 - y0)); new Flat(pencil(c), k * 100, W / 2 - ((x0 + x1) / 2) * k, H / 2 - ((y0 + y1) / 2) * k, 0).put(name, chain(shift(0, 0), size(1)), swap ? { swap: 1 } : {}); proof(c); return c; }

