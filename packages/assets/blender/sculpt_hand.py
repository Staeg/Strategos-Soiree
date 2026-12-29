"""Hands, one at a time. Local frame: fingers along +Y, thumb towards +X, palm facing -Z, wrist at the origin."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sculpt import *

LEN = [(.040, .029, .023), (.045, .033, .024), (.041, .030, .023), (.032, .023, .020)]  # index .. little
BASE = [(.028, .092, .002), (.009, .097, .005), (-.011, .093, .003), (-.028, .083, -.002)]

def hand(curl, spread=(6, 1, -4, -10), thumb=((.62, .62, -.35), (.30, .92, -.35)), nails=.014, step=.0021, wrist=.05):
    """`curl`: three joint angles per finger, in degrees towards the palm."""
    c = Clay((-.075, -.075, -.115), (.085, .235, .055), step); tips = []
    c.on(c.cap((0, -.07, 0), (0, .012, 0), .0215, .0205), 0); c.d = np.maximum(c.d, -(c.y + wrist))
    c.on(c.ell((.001, .052, -.001), (.036, .050, .0135)), .026)
    c.on(c.ell((.026, .035, -.010), (.016, .032, .014), R(0, 0, -22)), .018)      # ball of the thumb
    c.on(c.ell((-.027, .040, -.008), (.011, .034, .012)), .014)                    # heel
    for (x, y, z), L, cu, sp in zip(BASE, LEN, curl, spread):
        p = V(x, y, z); a = 0; side = math.radians(sp); j = [p]
        for l, k in zip(L, cu):
            a += math.radians(k); q = V(math.sin(side) * math.cos(a), math.cos(side) * math.cos(a), -math.sin(a)); j.append(j[-1] + q * l)
        f = .0086 if x > -.02 else .0074
        c.on(c.cap(p * V(.62, .45, 1), p, .0075, f * .96), .010)                    # tendon over the back
        for i, (r0, r1) in enumerate(((1, .90), (.90, .80), (.80, .62))): c.on(c.cap(j[i], j[i + 1], f * r0, f * r1), .0025)
        for i in (0, 1, 2): c.on(c.ell(j[i] + V(0, 0, .0012), (f * .97, f * .98, f * .93)), .003)   # knuckles
        tips.append((j[3], q, f))
    t0 = V(.024, .022, -.006); d1, d2 = (V(*t) / np.linalg.norm(t) for t in thumb); t1 = t0 + d1 * .040; t2 = t1 + d2 * .034; t3 = t2 + (d2 * .9 + V(0, .1, -.1)) * .026
    c.on(c.path([t0, t1, t2, t3], lambda t: .0118 - .0042 * t), .010); c.on(c.ell(t1, (.0100,) * 3), .004); c.on(c.ell(t2, (.0086,) * 3), .003); tips.append((t3, d2, .0096))
    for p, q, f in tips: c.on(c.cap(p, p + q * nails, f * .52, .0012), .004)                                # long hard nails
    return c, tips

GRIP = [(62, 78, 46), (66, 82, 48), (68, 84, 50), (70, 84, 52)]
LANGUID = [(4, 16, 12), (22, 26, 18), (30, 32, 20), (12, 20, 14)]

FLAT = [(1, 4, 3), (0, 3, 2), (1, 4, 3), (3, 6, 4)]

def build_hand(kind, M, color, bone, mirror=False, k='skin'):
    c, tips = hand({'grip': GRIP, 'flat': FLAT}.get(kind, LANGUID), nails=0.004 if kind == 'flat' else .014, spread=(1, 0, -1, -3) if kind == 'flat' else (6, 1, -4, -10), thumb=((.55, .60, -.55), (-.30, .72, -.62)) if kind == 'grip' else ((.70, .62, -.25), (.42, .88, -.22)))
    o = relax(c.mesh(), 1, .3); T = [(Vector(p), Vector(q)) for p, q, _ in tips]
    def paint(p):
        t = min((p - (a + b * .008)).length for a, b in T); red = float(smooth(.013, .008, t)); pink = math.exp(-(min((p - a).length for a, _ in T) / .03) ** 2)
        if kind == 'flat': return lerp(color, (.46, .27, .12), .4 * pink)
        return lerp(lerp(color, (.62, .30, .17), .35 * pink), (.24, .02, .018), red)
    cs = [paint(v.co) for v in o.data.vertices]; from duchess_hair import slim_keep, finish; o = slim_keep(o, cs, .30)
    if mirror: M = M @ Matrix.Scale(-1, 4, (1, 0, 0))
    o.data.transform(M)
    if mirror: o.data.flip_normals()
    return finish(o, k, bone, wear=.15)

if __name__ == '__main__':
    reset(); build_hand('grip', Matrix.Translation((-.13, 0, -.03)) @ Matrix.Rotation(1.57, 4, 'X'), (.80, .66, .46), None); build_hand('languid', Matrix.Translation((.11, 0, -.09)) @ Matrix.Rotation(1.57, 4, 'X'), (.80, .66, .46), None)
    preview('hands', [(0, .1, .75), (180, .15, .75), (60, .15, .75)], key=.4)
