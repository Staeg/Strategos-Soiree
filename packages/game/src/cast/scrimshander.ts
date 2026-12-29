import { at, BLACK, CORAL, GREEN, hash, ink, oval, PAPER, swell, taper, type P } from '../pen.ts';
import { hand } from '../motifs.ts';
import type { Art } from '../land.ts';
/** Scrimshander: she went down after a whale and came up with the sea still in her hat. */
const SLATE = ink(0.38);
export const scrimshander: Record<string, Art> = {
  scCoat: [[-220, -400, 220, 60], (p) => {
    const b: P[] = [[-30, -372], [-120, -350], [-178, -260], [-176, -140], [-196, 0], [-206, 40], [0, 52], [186, 38], [170, -40], [138, -160], [120, -260], [84, -340]]; p.shape(b, SLATE, 6); p.hatch(b, (x, y) => 0.14 + Math.max(0, -x / 210) * 0.8 + 0.2 * Math.max(0, Math.sin(x * 0.06 + y * 0.01)), { angle: 1.25, gap: 7 });
    p.stroke([[60, -340], [52, -180], [66, 40]], 6); p.stroke([[84, -330], [78, -180], [94, 36]], 3, PAPER); for (let i = 0; i < 5; i++) { p.stroke([[40, -290 + i * 66], [96, -294 + i * 66]], 9, GREEN); p.shape(oval(100, -294 + i * 66, 9), PAPER, 3); }
    p.shape([[-214, 24], [0, 38], [196, 22], [198, 48], [0, 62], [-212, 50]], BLACK, 3); const w: P[] = [[-128, -118], [-96, -150], [-42, -150], [4, -122], [30, -146], [24, -110], [36, -88], [-4, -98], [-50, -88], [-104, -92]]; p.shape(w, PAPER, 4); p.dot(-98, -122, 5, BLACK); p.stroke([[-84, -96], [-50, -108], [-20, -106]], 3); for (let i = 0; i < 3; i++) p.stroke([[-112 + i * 9, -156], [-124 + i * 16, -180]], taper(5), CORAL);
  }],
  /** A porthole. The tenant is not hers. */
  scHead: [[-150, -230, 170, 40], (p) => {
    p.shape([[-70, 30], [-86, -10], [86, -10], [70, 30]], BLACK, 4); p.shape(oval(6, -84, 100, 96), GREEN, 6); p.hatch(oval(6, -84, 100, 96), (x, y) => 0.1 + Math.max(0, -x / 100) + Math.max(0, (y + 60) / 110), { angle: 0.8, gap: 6 }); for (let i = 0; i < 12; i++) p.dot(...at(22, -80, 82, (i / 12) * 6.283), 5.5, BLACK);
    p.shape(oval(22, -80, 70, 70), PAPER, 7); p.within(oval(22, -80, 66, 66), () => { p.fill([[-60, -92], [0, -100], [40, -90], [110, -100], [110, 20], [-60, 20]], ink(0.7, 0, 0.4)); p.stroke([[-60, -92], [0, -100], [40, -90], [110, -100]], 5); for (let i = 0; i < 5; i++) p.stroke(oval(-10 + 60 * hash(i, 2), -112 - 26 * hash(i, 4), 3 + 4 * hash(i, 5)), 2.4, BLACK, { closed: true }); });
    p.stroke([[-22, -122], [-34, -86], [-22, -46]], swell(8, 0.2), PAPER);
  }],
  scHat: [[-190, -150, 180, 60], (p) => { const b: P[] = [[-176, 46], [-116, 0], [-92, -78], [-30, -122], [44, -116], [92, -64], [106, 2], [164, 22], [90, 28], [0, 18], [-90, 40]]; p.shape(b, BLACK, 5); p.stroke([[-108, 2], [-10, -14], [100, 0]], 10, CORAL); for (let i = 0; i < 4; i++) p.stroke([[-60 + i * 36, -90 + 6 * i], [-76 + i * 42, -24]], swell(5, 0.2), PAPER); p.shape([[60, -8], [84, -30], [104, -8], [84, 14]], GREEN, 3.4, { smooth: false }); }],
  scFish: [[-50, -30, 50, 30], (p) => { p.shape([[36, 0], [16, -20], [-14, -14], [-24, 0], [-14, 14], [16, 20]], CORAL, 3.6); p.shape([[-20, 0], [-44, -20], [-36, 0], [-44, 20]], CORAL, 3.4, { smooth: false }); p.dot(18, -5, 6, PAPER); p.dot(19, -5, 3, BLACK); p.stroke([[2, -12], [-2, 0], [2, 12]], 2.6); }],
  scArm: [[-60, -24, 60, 280], (p) => { p.limb([[0, 0], [14, 90], [0, 180]], (t) => 60 - 16 * t, SLATE, 5, 0.6); p.stroke([[-26, 60], [6, 70], [34, 58]], 4); p.shape([[-28, 172], [28, 172], [32, 204], [-32, 204]], GREEN, 4, { smooth: false }); hand(p, 0, 204, 62, { turn: Math.PI, col: PAPER, curl: [1.05, 1.1, 1.15, 1.15], spread: 0.6 }); }],
  /** The harpoon: a tusk, with everybody she has met written on it. */
  scTusk: [[-60, -560, 60, 330], (p) => { p.stroke([[0, 320], [2, 60], [0, -170]], 17); p.stroke([[-4, 310], [-2, 60], [-4, -160]], 3, PAPER); for (const y of [240, 120, 0]) p.stroke([[-10, y], [10, y - 10]], 7, CORAL); const t: P[] = [[-30, -160], [-26, -300], [-14, -440], [0, -552], [14, -440], [26, -300], [30, -160]]; p.shape(t, PAPER, 5); for (let i = 0; i < 13; i++) { const y = -176 - i * 27, a = 28 * (1 + (y + 160) / 400); p.stroke([[-a, y], [0, y - 4], [a, y - 17]], swell(4, 0.4), i % 4 === 2 ? CORAL : BLACK); } for (const s of [-1, 1]) p.shape([[s * 22, -200], [s * 54, -140], [s * 26, -156]], BLACK, 3, { smooth: false }); p.shape([[-32, -166], [32, -166], [28, -138], [-28, -138]], GREEN, 4, { smooth: false }); }],
  scCoil: [[-90, -90, 90, 130], (p) => { for (let i = 0; i < 5; i++) { p.stroke(oval(0, i * 7 - 10, 66 - i * 4, 62 - i * 4), 13, BLACK, { closed: true }); p.stroke(oval(0, i * 7 - 10, 66 - i * 4, 62 - i * 4), 7, i % 2 ? CORAL : PAPER, { closed: true }); } p.stroke([[50, 40], [66, 90], [40, 120]], 9); }],
  scBoot: [[-60, -90, 100, 34], (p) => { p.shape([[-40, -84], [36, -84], [34, -20], [88, 2], [92, 28], [-44, 28]], BLACK, 4.4); p.stroke([[-38, -66], [34, -66]], 9, CORAL); p.stroke([[-32, 14], [74, 14]], 3.4, PAPER); }],
};
