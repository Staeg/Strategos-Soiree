import { at, BLACK, CORAL, GREEN, hash, mix, oval, PAPER, swell, taper, through, type P, type Pen } from '../pen.ts';
import { hand } from '../motifs.ts';
import type { Art } from '../land.ts';
/** Vespertine: a hole in the evening, cut to fit. */
const TAU = Math.PI * 2;
const star = (p: Pen, x: number, y: number, r: number, col = PAPER, n = 4, turn = 0): void => p.fill(Array.from({ length: n * 2 }, (_, k) => at(x, y, k % 2 ? r * 0.28 : r, (k / (n * 2)) * TAU + turn)), col, { smooth: false });
const sky = (p: Pen, q: P[], n: number, seed: number, lines = true): void => p.within(q, () => { const xs = q.map((a) => a[0]), ys = q.map((a) => a[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); const s = Array.from({ length: n }, (_, i): P => [mix(x0, x1, hash(i, seed)), mix(y0, y1, hash(i, seed + 1))]); if (lines) for (let i = 0; i < n - 1; i += 3) p.stroke([s[i]!, s[i + 1]!], 1.6, PAPER, { smooth: false }); s.forEach(([x, y], i) => { const r = 2 + 9 * hash(i, seed + 2) ** 3; if (r > 4) star(p, x, y, r * 2.1, i % 5 === 0 ? CORAL : PAPER); else p.dot(x, y, r, PAPER); }); });
export const vespertine: Record<string, Art> = {
  /** Half her cloak, hanging from the collar: the ribs of an umbrella, the night stretched over them. */
  veCloak: [[-20, -20, 310, 690], (p) => {
    const b: P[] = [[0, 0], [60, 6], [118, 60], [170, 190], [214, 350], [262, 520], [296, 660], [240, 616], [206, 668], [160, 610], [118, 664], [74, 604], [30, 650], [0, 596]]; p.fill(b, BLACK); sky(p, b, 44, 3); p.stroke(b, 4, BLACK, { closed: true });
    for (const [x, y, k] of [[296, 660, 0.9], [206, 668, 0.62], [118, 664, 0.36], [30, 650, 0.1]] as const) p.stroke([[8, 8], [x * 0.42 + 40 * k, y * 0.36], [x, y]], taper(6, 0.5), PAPER); for (const [x, y] of [[296, 660], [206, 668], [118, 664], [30, 650]] as const) p.shape(oval(x - 2, y - 4, 8), CORAL, 2.6);
  }],
  veBody: [[-80, -300, 80, 330], (p) => { const b: P[] = [[-20, -280], [-52, -246], [-46, -180], [-26, -110], [-34, -40], [-52, 60], [-44, 180], [-26, 316], [0, 322], [26, 316], [44, 180], [52, 60], [34, -40], [26, -110], [46, -180], [52, -246], [20, -280]]; p.fill(b, BLACK); sky(p, b, 40, 9, false); p.stroke(through([[-20, -280], [-52, -246], [-46, -180], [-26, -110], [-34, -40], [-52, 60], [-44, 180], [-26, 316]]), swell(4, 0.4), PAPER); p.stroke([[-26, -112], [0, -100], [26, -112]], 8, CORAL); star(p, 0, -104, 20, GREEN, 4); star(p, 0, -196, 26, PAPER, 6, 0.3); }],
  /** The moon is the only part of her that is there. */
  veHead: [[-130, -260, 130, 30], (p) => {
    const h: P[] = [[-34, 20], [-66, -30], [-86, -104], [-70, -172], [-20, -214], [20, -252], [38, -210], [78, -168], [90, -104], [66, -30], [34, 20]]; p.fill(h, BLACK); sky(p, h, 22, 17); p.stroke([[-34, 20], [-66, -30], [-86, -104], [-70, -172], [-20, -214], [20, -252]], swell(4, 0.4), PAPER);
    const m: P[] = []; for (let i = 0; i <= 14; i++) m.push(at(-6, -106, 70, mix(-1.35, 1.35, i / 14) )); for (let i = 14; i >= 0; i--) m.push(at(-34, -106, 58 + 10 * Math.cos(mix(-1.2, 1.2, i / 14)), mix(-1.18, 1.18, i / 14))); p.shape(m, PAPER, 4, { smooth: false }); p.hatch(m, (x) => 0.55 - (x - 10) / 70, { angle: 0.5, gap: 4.6, smooth: false });
    p.fill([[26, -122], [44, -134], [60, -124], [44, -118]], BLACK); p.dot(46, -126, 3, CORAL); p.stroke([[60, -98], [68, -92], [58, -84]], 3); star(p, 66, -152, 12, CORAL, 4, 0.4);
  }],
  veArm: [[-34, -20, 34, 306], (p) => { const q: P[] = [[0, 0], [10, 80], [-4, 160], [0, 226]]; p.limb(q, (t) => 27 - 13 * t, BLACK, 0, 0); p.stroke([[-10, 8], [-1, 80], [-12, 160], [-6, 220]], swell(3.4, 0.2), PAPER); for (let i = 0; i < 7; i++) p.dot(2 + 5 * Math.sin(i * 2.1), 20 + i * 28, 2 + 2 * hash(i), PAPER); hand(p, 0, 224, 46, { turn: Math.PI, col: BLACK, nail: PAPER, curl: [0.6, 0.6, 0.6, 0.6], long: 1.2 }); }],
  /** A slice of moon with a handle on it. */
  veScythe: [[-60, -300, 330, 300], (p) => { p.stroke([[0, 280], [8, 90], [-6, -90], [4, -250]], 12); p.stroke([[-3, 270], [5, 90], [-9, -90], [1, -240]], 2.6, PAPER); for (const y of [200, 60, -80]) p.shape(oval(0, y, 11, 7), CORAL, 2.6); const m: P[] = []; for (let i = 0; i <= 18; i++) m.push(at(60, -70, 218, mix(-2.0, 0.42, i / 18))); for (let i = 18; i >= 0; i--) m.push(at(40, -26, 196 - 26 * Math.sin((i / 18) * Math.PI), mix(-1.86, 0.36, i / 18))); p.shape(m, PAPER, 5, { smooth: false }); p.hatch(m, (x, y) => 0.15 + (y + 260) / 420, { angle: 0.2, gap: 6, smooth: false }); star(p, 0, -258, 26, GREEN, 5); }],
  veStar: [[-34, -34, 34, 34], (p) => { star(p, 0, 0, 32, BLACK, 4, 0.1); star(p, 0, 0, 25, PAPER, 4, 0.1); p.dot(0, 0, 4, CORAL); }],
};
