import { at, BLACK, CORAL, GREEN, hash, mix, move, oval, PAPER, swell, taper, type P } from '../pen.ts';
import { hand, shutEye } from '../motifs.ts';
import type { Art } from '../land.ts';
/** Gnomon: a knight who carries the time on his back and is always a little late himself. */
const TAU = Math.PI * 2;
export const gnomon: Record<string, Art> = {
  gnDial: [[-222, -222, 222, 222], (p) => {
    p.shape(oval(0, 0, 208, 208, 0, 44), BLACK, 5); p.shape(oval(0, 0, 192, 192, 0, 44), PAPER, 4); p.shape(oval(0, 0, 146, 146, 0, 40), GREEN, 5); p.hatch(oval(0, 0, 146, 146, 0, 40), (x, y) => 0.1 + Math.max(0, (x + y) / 260), { angle: 0.7, gap: 7 });
    for (let i = 0; i < 60; i++) p.stroke([at(0, 0, i % 5 ? 176 : 156, (i / 60) * TAU), at(0, 0, 188, (i / 60) * TAU)], i % 5 ? 3 : 8);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, n = 1 + (i % 3); for (let j = 0; j < n; j++) p.stroke([at(0, 0, 118, a + (j - (n - 1) / 2) * 0.09), at(0, 0, 139, a + (j - (n - 1) / 2) * 0.09)], 5); }
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; p.shape([at(0, 0, 52, a - 0.16), at(0, 0, i % 2 ? 84 : 104, a), at(0, 0, 52, a + 0.16)], i % 2 ? PAPER : CORAL, 3, { smooth: false }); }
    p.shape(oval(0, 0, 58), PAPER, 4.5); shutEye(p, -20, -4, 11, 5); shutEye(p, 22, -4, 11, 5); p.stroke([[1, 2], [-4, 20], [6, 24]], 3.4);
  }],
  /** The blade the shadow falls from. */
  gnFin: [[-30, -262, 190, 20], (p) => { const b: P[] = [[-14, 6], [-10, -244], [26, -176], [74, -106], [172, 6]]; p.shape(b, CORAL, 5, { smooth: false }); p.hatch(b, (x, y) => 0.1 + (x - y * 0.2) / 260, { angle: 1.1, gap: 6, smooth: false }); for (const [x, y, r] of [[20, -112, 13], [34, -58, 19], [86, -30, 15]] as const) { p.fill(oval(x, y, r), BLACK); p.dot(x, y, r * 0.35, PAPER); } p.stroke([[-10, 0], [-7, -240]], 9); }],
  gnTorso: [[-96, -272, 96, 30], (p) => {
    const b: P[] = [[-36, 12], [-42, -30], [-34, -76], [-70, -140], [-82, -206], [-52, -244], [0, -254], [52, -244], [82, -206], [70, -140], [34, -76], [42, -30], [36, 12], [0, 22]]; p.shape(b, GREEN, 5); p.hatch(b, (x, y) => Math.max(0, x / 74) * 0.95 + 0.4 * Math.max(0, (y + 90) / 90), { angle: 0.5, gap: 5.6, bend: 0.1 });
    p.shape([[-22, -222], [22, -222], [34, -168], [0, -96], [-34, -168]], PAPER, 3.6); p.shape([[-13, -210], [13, -210], [2, -168], [13, -128], [-13, -128], [-2, -168]], CORAL, 3, { smooth: false }); p.stroke([[-18, -211], [18, -211]], 4); p.stroke([[-18, -127], [18, -127]], 4);
    for (const s of [-1, 1]) { p.stroke([[s * 40, -236], [s * 54, -170], [s * 30, -92]], swell(5, 0.3)); for (let i = 0; i < 4; i++) p.dot(s * mix(60, 38, i / 3), -196 + i * 30, 3.4, BLACK); }
    for (let i = 0; i < 3; i++) p.stroke([[-40, -44 + i * 18], [0, -34 + i * 18], [40, -44 + i * 18]], 4);
    for (let i = 0; i < 5; i++) { const x = -40 + i * 20; p.shape([[x - 11, 4], [x + 11, 4], [x + 8, 24], [x, 28], [x - 8, 24]], i % 2 ? CORAL : BLACK, 3, { smooth: false }); }
  }],
  gnHead: [[-90, -240, 150, 24], (p) => {
    p.limb([[0, 18], [2, -36]], () => 34, BLACK, 0, 0); p.stroke([[-14, -4], [16, -4]], 4, PAPER);
    for (let i = 0; i < 7; i++) { const a = mix(-2.9, -1.7, i / 6); p.stroke([[-18, -150], at(-18, -150, 44, a), at(-14, -146, 78 + 8 * hash(i), a - 0.18)], taper(15, 0.2), i % 2 ? CORAL : BLACK); }
    const h: P[] = [[-46, -30], [-56, -96], [-40, -150], [2, -168], [44, -146], [54, -104], [48, -44], [20, -22], [-22, -20]]; p.shape(h, GREEN, 5); p.hatch(h, (x, y) => 0.1 + Math.max(0, -x / 60) * 0.7 + Math.max(0, (y + 60) / 60) * 0.5, { angle: 0.9, gap: 5.4 });
    p.shape([[8, -138], [138, -86], [44, -52], [14, -60]], PAPER, 4.6, { smooth: false }); p.fill([[16, -94], [128, -86], [44, -70], [18, -72]], CORAL, { smooth: false }); p.stroke([[10, -98], [128, -87]], 4.6); for (let i = 0; i < 3; i++) p.dot(30 + i * 17, -68 - i * 3, 3.4, BLACK); p.fill(oval(28, -114, 13, 7, 0.38), BLACK); p.dot(31, -114, 3, CORAL); p.dot(8, -99, 7, BLACK);
    p.stroke([[-46, -152], [0, -174], [46, -150]], 7); p.shape(oval(-14, -170, 10), CORAL, 3);
  }],
  gnThigh: [[-40, -20, 40, 236], (p) => { p.limb([[0, 0], [5, 100], [0, 208]], (t) => 44 - 14 * t, GREEN, 4, 0.6); p.stroke([[-16, 50], [2, 60], [20, 50]], 4); p.shape([[-26, 184], [0, 172], [26, 184], [22, 218], [0, 230], [-22, 218]], CORAL, 4); p.dot(0, 202, 6, BLACK); }],
  gnShin: [[-40, -20, 104, 246], (p) => { p.limb([[0, 0], [-8, 90], [0, 204]], (t) => 32 - 8 * t, PAPER, 4, 0.55); for (const y of [40, 90, 140]) p.stroke([[-18, y], [-4, y + 8], [14, y]], 4); p.shape([[-20, 206], [14, 200], [50, 216], [96, 236], [-20, 238]], BLACK, 4, { smooth: false }); p.stroke([[-10, 222], [44, 226]], 3, GREEN); }],
  gnArmUp: [[-46, -36, 46, 172], (p) => { p.limb([[0, 10], [4, 80], [0, 150]], (t) => 28 - 8 * t, BLACK, 0, 0); const s: P[] = [[-40, 6], [-30, -24], [0, -32], [30, -24], [40, 6], [30, 36], [0, 44], [-30, 36]]; p.shape(s, CORAL, 4.4); p.hatch(s, (x) => x / 50, { angle: 1.2, gap: 5.4 }); p.stroke([[-36, 14], [0, 24], [36, 14]], 4); p.dot(0, -8, 6, BLACK); p.shape([[-15, 128], [15, 128], [18, 160], [-18, 160]], GREEN, 3.4); }],
  gnArmLow: [[-50, -14, 60, 214], (p) => { p.limb([[0, 0], [4, 60], [0, 126]], (t) => 28 - 6 * t, GREEN, 4, 0.6); for (const y of [30, 60, 90]) p.stroke([[-13, y], [2, y + 7], [16, y]], 3.4); hand(p, 0, 130, 56, { turn: Math.PI, col: PAPER, curl: [1.1, 1.15, 1.2, 1.2], spread: 0.6 }); }],
  /** An hour hand, off a very large clock. It hangs from the grip and points up the page. */
  gnSword: [[-60, -470, 60, 90], (p) => { p.stroke([[0, 80], [0, -120]], 12); p.stroke([[-34, 14], [0, 22], [34, 14]], 9); p.shape(oval(0, 76, 14), CORAL, 4); const b: P[] = [[-12, -110], [-48, -190], [-22, -258], [-14, -330], [0, -462], [14, -330], [22, -258], [48, -190], [12, -110]]; p.shape(b, BLACK, 4, { smooth: false }); p.fill([[0, -146], [-26, -194], [0, -244], [26, -194]], CORAL, { smooth: false }); p.fill([[0, -166], [-12, -194], [0, -222], [12, -194]], PAPER, { smooth: false }); p.stroke([[0, -262], [0, -440]], taper(6), GREEN); }],
};
