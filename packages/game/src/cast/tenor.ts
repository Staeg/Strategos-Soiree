import { at, BLACK, CORAL, GREEN, hash, ink, mix, oval, PAPER, swell, taper, type P, type Pen } from '../pen.ts';
import { hand } from '../motifs.ts';
import type { Art } from '../land.ts';
/** Moth Tenor: a very large voice in a very large coat. */
const TAU = Math.PI * 2;
const fuzz = (p: Pen, x: number, y: number, rx: number, ry: number, n: number, len: number, seed: number): void => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU, c: P = [x + Math.cos(a) * rx, y + Math.sin(a) * ry]; p.stroke([[x + Math.cos(a) * rx * 0.86, y + Math.sin(a) * ry * 0.86], at(c[0], c[1], len * (0.6 + 0.8 * hash(i, seed)), a + (hash(i, seed + 1) - 0.5) * 0.9 + 0.3)], taper(5)); } };
const mantle: P[] = [[0, 0], [70, -26], [150, 10], [212, 120], [244, 270], [250, 430], [228, 520], [196, 556], [160, 552], [136, 566], [106, 584], [74, 572], [48, 580], [20, 590], [0, 572]];
export const tenor: Record<string, Art> = {
  moMantle: [[-24, -50, 276, 616], (p) => {
    p.shape(mantle, ink(0, 0, 0.45), 5.5); p.within(mantle, () => { for (let i = 0; i < 16; i++) { const a = mix(0.62, 1.62, i / 15); p.stroke([[4, -10], at(0, 0, 320, a + 0.05), at(0, 0, 640, a)], taper(5.5, 0.3)); } for (const [k, c] of [[540, BLACK], [508, PAPER], [476, CORAL]] as const) p.stroke(Array.from({ length: 12 }, (_, i) => at(0, 0, k + 12 * Math.sin(i * 1.7), mix(0.5, 1.7, i / 11))), 16, c); });
    const [x, y] = [146, 236]; for (const [r, c] of [[88, BLACK], [76, GREEN], [58, PAPER], [44, CORAL], [27, BLACK]] as const) p.fill(oval(x, y, r * 0.86, r), c); p.dot(x - 10, y - 14, 8, PAPER); for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU; p.stroke([[x + Math.cos(a) * 77, y + Math.sin(a) * 90], [x + Math.cos(a) * 92, y + Math.sin(a) * 108]], taper(5)); }
    p.stroke(mantle, 5.5, BLACK, { closed: true });
  }],
  /** All chest. */
  moBody: [[-190, -330, 190, 220], (p) => {
    const b: P[] = [[-60, -300], [-136, -236], [-168, -110], [-150, 40], [-96, 160], [0, 200], [96, 160], [150, 40], [168, -110], [136, -236], [60, -300]]; fuzz(p, 0, -56, 158, 240, 90, 30, 2); p.shape(b, BLACK, 4);
    const f: P[] = [[-50, -290], [50, -290], [104, -180], [112, -30], [70, 110], [0, 160], [-70, 110], [-112, -30], [-104, -180]]; p.shape(f, PAPER, 4); p.hatch(f, (x, y) => Math.max(0, x / 110) ** 1.6 * 0.9 + Math.max(0, (y - 20) / 220), { angle: 1.3, gap: 6, bend: 0.12 }); for (let i = 0; i < 6; i++) p.stroke([[-8 - i * 15, -262 + i * 8], [-10 - i * 17, -90], [-6 - i * 11, 90 - i * 6]], swell(3, 0.2)); for (let i = 0; i < 5; i++) p.shape(oval(6, -200 + i * 66, 11), i % 2 ? CORAL : GREEN, 3.4);
    for (const s of [-1, 1]) p.shape([[0, -272], [s * 62, -314], [s * 74, -268], [s * 60, -234]], CORAL, 4.4); p.shape(oval(0, -272, 16, 18), CORAL, 4);
  }],
  moHead: [[-140, -210, 140, 60], (p) => {
    fuzz(p, 0, -74, 92, 86, 56, 26, 5); p.shape(oval(0, -74, 94, 86), ink(0, 0, 0.5), 5); p.dots(oval(0, -74, 90, 82), 60, [1.6, 3.4], BLACK, (x, y) => 0.3 + (x + y + 74) / 200);
    for (const s of [-1, 1]) { const e = oval(s * 48 + 6, -88, 33, 38, s * 0.2); p.shape(e, BLACK, 4); for (let i = 0; i < 16; i++) p.dot(s * 48 + 6 - 16 + (i % 4) * 11 + (i >> 2) % 2 * 5, -106 + (i >> 2) * 12, 2.4, i % 5 ? PAPER : CORAL); }
    p.stroke(Array.from({ length: 34 }, (_, i) => { const a = i * 0.36, r = 34 * Math.exp(-0.085 * i); return [18 + r * Math.cos(a - 1.4), -4 + r * Math.sin(a - 1.4)] as P; }), (t) => 9 - 5 * t, BLACK); p.stroke([[4, -46], [10, -40], [22, -37]], 9);
    p.shape([[-52, -150], [-46, -196], [50, -196], [56, -150], [0, -162]], BLACK, 3, { smooth: false }); p.fill([[-50, -158], [53, -158], [53, -170], [-49, -170]], CORAL, { smooth: false }); p.stroke([[-86, -148], [0, -162], [90, -148]], 10);
  }],
  moAntenna: [[-30, -210, 170, 20], (p) => { const s: P[] = [[0, 0], [20, -70], [74, -140], [150, -186]]; p.stroke(s, taper(7, 0.4)); for (let i = 0; i < 17; i++) { const t = (i + 2) / 19, x = 150 * t ** 1.35, y = -186 * t ** 0.82, L = 34 * Math.sin(Math.PI * Math.min(1, t * 0.85 + 0.12)); p.stroke([[x, y], [x - L * 0.72, y - L * 0.62]], taper(5, 0.3)); p.stroke([[x, y], [x + L * 0.5, y + L * 0.8]], taper(5, 0.3), i % 4 ? BLACK : CORAL); } }],
  moArm: [[-52, -20, 52, 268], (p) => { p.limb([[0, 0], [14, 80], [0, 176]], (t) => 50 - 20 * t, BLACK, 0, 0); p.stroke([[-20, 10], [-6, 80], [-12, 160]], swell(3, 0.2), PAPER); p.shape([[-20, 168], [20, 168], [22, 192], [-22, 192]], PAPER, 3.4, { smooth: false }); hand(p, 0, 194, 54, { turn: Math.PI, col: ink(0, 0, 0.5), curl: [0.7, 0.7, 0.7, 0.7], spread: 0.8 }); }],
  moLantern: [[-76, -40, 76, 220], (p) => { p.stroke(oval(0, -14, 18), 6, BLACK, { closed: true }); p.shape([[-20, 4], [20, 4], [56, 46], [-56, 46]], CORAL, 4.4, { smooth: false }); const g: P[] = [[-48, 46], [48, 46], [60, 160], [-60, 160]]; p.shape(g, PAPER, 4.4, { smooth: false }); for (let i = 0; i < 12; i++) p.stroke([at(0, 112, 22, (i / 12) * TAU), at(0, 112, 46, (i / 12) * TAU)], taper(6), GREEN); p.shape(oval(0, 112, 21, 25), GREEN, 4); p.dot(0, 116, 7, CORAL); for (const x of [-20, 20]) p.stroke([[x, 46], [x * 1.2, 160]], 3.6); p.shape([[-68, 158], [68, 158], [58, 184], [-58, 184]], BLACK, 3, { smooth: false }); for (const x of [-30, 0, 30]) p.stroke([[x, 184], [x, 206]], taper(5), CORAL); }],
  moFoot: [[-50, -30, 70, 60], (p) => { p.stroke([[0, -24], [2, 26]], 16); p.shape([[-24, 24], [10, 18], [58, 44], [56, 52], [-24, 52]], BLACK, 3); p.stroke([[-18, 34], [14, 30]], 6, PAPER); }],
};
