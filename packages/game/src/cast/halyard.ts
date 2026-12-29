import { at, BLACK, CORAL, GREEN, hash, mix, oval, PAPER, swell, taper, type P } from '../pen.ts';
import { eye, hand, keyhole } from '../motifs.ts';
import type { Art } from '../land.ts';
/** Saint Halyard: a lighthouse that got tired of waiting for people to come to it. */
const TAU = Math.PI * 2;
const w = (y: number): number => mix(118, 172, (y + 470) / 470);
export const halyard: Record<string, Art> = {
  haBody: [[-196, -500, 196, 40], (p) => {
    const b: P[] = [[-118, -470], [-172, 0], [172, 0], [118, -470]]; p.shape(b, PAPER, 6, { smooth: false }); for (let i = 0; i < 3; i++) { const y = -430 + i * 158, a = w(y), c = w(y + 80); p.shape([[-a, y + 14], [a, y - 14], [c, y + 66], [-c, y + 94]], CORAL, 4.4, { smooth: false }); }
    p.hatch(b, (x, y) => Math.max(0, x / w(y)) ** 1.5 * 0.95, { angle: 1.45, gap: 7, smooth: false }); p.within(b, () => { for (let i = 0; i < 26; i++) { const y = -460 + 18 * i, x = (hash(i, 4) - 0.5) * 220; p.stroke([[x, y], [x + 30, y - 2]], 2.4); } }, false);
    p.shape([[-44, 0], [-44, -84], [-22, -118], [22, -118], [44, -84], [44, 0]], GREEN, 5); keyhole(p, 24, -46, 13); for (const y of [-26, -74]) p.stroke([[-42, y], [-8, y - 3]], taper(7)); for (const [x, y] of [[-70, -236], [58, -320]] as const) { p.shape(oval(x, y, 23, 27), BLACK, 4); p.stroke(oval(x, y, 23, 27), 5, GREEN, { closed: true }); p.stroke([[x - 20, y], [x + 20, y]], 3, PAPER); p.stroke([[x, y - 24], [x, y + 24]], 3, PAPER); }
    p.shape([[-184, -8], [184, -8], [188, 30], [-188, 30]], BLACK, 5, { smooth: false }); for (let i = 0; i < 11; i++) p.dot(-160 + i * 32, 11, 5, i % 2 ? PAPER : GREEN);
  }],
  /** Oilskins, for the weather she brings along. */
  haCape: [[-220, -60, 220, 210], (p) => { const b: P[] = [[-90, -40], [-176, 10], [-206, 120], [-184, 184], [-120, 150], [-64, 192], [0, 156], [64, 192], [120, 150], [184, 184], [206, 120], [176, 10], [90, -40]]; p.shape(b, BLACK, 5); for (let i = 0; i < 9; i++) { const t = i / 8; p.stroke([[mix(-70, 70, t), -24], [mix(-120, 120, t), 60], [mix(-176, 176, t), 150]], swell(4, 0.2), PAPER); } for (const s of [-1, 1]) p.shape([[0, -46], [s * 92, -44], [s * 74, 8], [s * 14, 20]], GREEN, 4.4); p.shape(oval(0, 0, 15), CORAL, 4); }],
  haLamp: [[-140, -220, 140, 20], (p) => {
    p.shape([[-124, 12], [-118, -16], [118, -16], [124, 12]], BLACK, 4, { smooth: false }); for (let i = 0; i < 9; i++) p.stroke([[-112 + i * 28, -14], [-112 + i * 28, -44]], 4); p.stroke([[-120, -44], [120, -44]], 6);
    const g: P[] = [[-78, -40], [-84, -186], [84, -186], [78, -40]]; p.shape(g, PAPER, 5, { smooth: false }); for (let i = 0; i < 20; i++) p.stroke([at(0, -112, 40, (i / 20) * TAU), at(0, -112, i % 2 ? 66 : 84, (i / 20) * TAU)], taper(8), i % 2 ? CORAL : GREEN); eye(p, 0, -112, 31, { iris: CORAL, lashes: 0, look: [0.7, 0] }); p.stroke([[-30, -42], [-32, -184]], 4); p.stroke([[34, -42], [36, -184]], 4);
  }],
  haRoof: [[-170, -170, 190, 30], (p) => { const b: P[] = [[-150, 20], [-100, -6], [-78, -76], [-20, -112], [34, -108], [84, -66], [104, -10], [176, 14], [90, 24], [0, 14], [-90, 26]]; p.shape(b, GREEN, 5.5); p.hatch(b, (x, y) => 0.15 + Math.max(0, x / 150) + Math.max(0, (y + 20) / 60), { angle: 0.4, gap: 6 }); p.stroke([[-96, -14], [0, -26], [100, -14]], 7, CORAL); p.stroke([[6, -108], [8, -152]], 7); p.shape(oval(8, -154, 11), CORAL, 3.4); }],
  haArm: [[-56, -24, 56, 270], (p) => { p.limb([[0, 0], [12, 90], [0, 180]], (t) => 58 - 14 * t, BLACK, 0, 0); p.stroke([[-22, 14], [-10, 90], [-16, 170]], swell(3.4, 0.2), PAPER); p.shape([[-27, 170], [27, 170], [30, 196], [-30, 196]], GREEN, 4, { smooth: false }); hand(p, 0, 196, 58, { turn: Math.PI, col: PAPER, curl: [1.0, 1.05, 1.1, 1.1], spread: 0.6 }); }],
  haBuoy: [[-130, -130, 130, 130], (p) => { p.shape(oval(0, 0, 116, 116, 0, 34), PAPER, 6); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.4; const q: P[] = []; for (let k = 0; k <= 5; k++) q.push(at(0, 0, 115, a + k * 0.13)); for (let k = 5; k >= 0; k--) q.push(at(0, 0, 55, a + k * 0.13)); p.shape(q, CORAL, 4.4, { smooth: false }); } p.hatch(oval(0, 0, 116, 116, 0, 34), (x, y) => (x + y) / 170, { gap: 6.5 }); p.shape(oval(0, 0, 54, 54, 0, 24), BLACK, 5); for (let i = 0; i < 8; i++) p.stroke([at(0, 0, 50, (i / 8) * TAU + 0.2), at(0, 0, 14, (i / 8) * TAU + 0.6)], 3, GREEN); p.shape(oval(0, 0, 15), GREEN, 3); p.stroke(Array.from({ length: 24 }, (_, i) => at(0, 0, 122 + 5 * Math.sin(i * 2.1), (i / 24) * TAU)), 4, BLACK, { closed: true }); }],
  haBoot: [[-60, -70, 90, 34], (p) => { p.shape([[-36, -64], [30, -64], [30, -14], [82, 6], [84, 26], [-40, 26]], BLACK, 4); p.stroke([[-34, -48], [28, -48]], 8, GREEN); p.stroke([[-30, 14], [70, 14]], 3, PAPER); }],
};
