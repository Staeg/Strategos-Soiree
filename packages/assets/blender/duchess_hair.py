"""Her coiffure: a court wig that was once a stack of candles. Rolls, drips, a tiara, and the flame."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sculpt import *
import random
HW, HW2 = (.50, .31, .13), (.17, .070, .022)

CANDLES = [(-.235, .02, .62, .20, .052), (.225, .06, .58, .15, .050), (-.12, .24, .80, .22, .050), (.15, .20, .84, .16, .046), (-.03, -.12, .74, .13, .044)]

def coil(center, axis, r, w, turns=2.2, n=30):
    """A rolled curl seen end on: a spiral ribbon thick enough to be wax."""
    a = Vector(axis).normalized(); u = a.orthogonal().normalized(); v = a.cross(u); c = Vector(center)
    return [tuple(c + (u * math.cos(t) + v * math.sin(t)) * (r * (1 - .78 * i / n)) + a * (w * .5 * i / n)) for i in range(n + 1) for t in (turns * TAU * i / n,)]

def hair(step=.0085):
    rnd = random.Random(4); c = Clay((-.52, -.44, -.42), (.52, .62, 1.12), step)
    # The mass, swept up and back off the forehead
    c.on(c.ell((0, .10, .24), (.350, .385, .34)), 0); c.on(c.ell((0, .12, .52), (.300, .300, .34)), .16); c.on(c.ell((0, .10, .82), (.205, .205, .20)), .16)
    c.on(c.ell((0, .30, .02), (.26, .19, .30)), .12)
    # Clear of the face
    c.cut(c.ell((0, -.40, -.06), (.265, .30, .385)), .05)
    # Combed strands: ridges running up from the hairline, slightly twisted
    th = np.arctan2(c.x, -(c.y - .10)); up = c.z
    c.d = c.d - .0085 * np.cos(th * 34 + up * 7 + .7 * np.sin(up * 9 + th * 3)) * smooth(-.35, .05, up) - .006 * np.cos(th * 13 - up * 11)
    # Rolled curls banked at the temples and behind the ears
    for s in (-1, 1):
        for i, (x, y, z, r) in enumerate([(.345, -.02, .30, .080), (.365, .02, .135, .078), (.350, .05, -.025, .070), (.315, .09, -.165, .062), (.300, .20, .42, .078), (.330, .22, .245, .075)]):
            ax = (s, -.25 + .1 * i, .05); p = Vector((s * x, y, z)); a = Vector(ax).normalized()
            roll = smin(c.cap(p - a * .075, p + a * .06, r, r * .95), c.cap(p - a * .06, p - a * .055, r * 1.1), .02); face_ = c.plane(p + a * .034, a)
            c.on(-smin(-roll, -face_, .02), .020)
            c.press(c.path(coil(p + a * .034, ax, r * .84, .0), .003), .016, .0085)
        # Two long ringlets falling on the shoulder
        for x, y, z, l, ph in ((.30, .10, -.18, .40, 0), (.255, .17, -.20, .34, 2)):
            pts = [(s * (x + .018 * math.cos(t * 17 + ph) + .03 * t), y + .018 * math.sin(t * 17 + ph) - .05 * t, max(-.41, z - l * t)) for t in np.linspace(0, .62, 26)]
            c.on(c.path(pts, lambda t: .034 - .012 * t), .02)
    # Tallow running down through it
    for i in range(26):
        a = rnd.uniform(0, TAU); z0 = rnd.uniform(.50, .92); r0 = np.interp(z0, [.5, .75, .95], [.30, .255, .19]); l = rnd.uniform(.10, .34); r1 = np.interp(z0 - l, [.1, .3, .5, .75, .95], [.365, .345, .305, .255, .19])
        p0 = (math.sin(a) * r0, .11 - math.cos(a) * r0, z0); p1 = (math.sin(a) * r1 * 1.01, .11 - math.cos(a) * r1 * 1.03, z0 - l); pm = tuple((u + v) / 2 * k for u, v, k in zip(p0, p1, (1.05, 1.05, 1)))
        c.on(c.path([p0, pm, p1], lambda t: .013 + .007 * t), .026); c.on(c.ell(p1, (.021, .021, .031)), .02)
    # Sockets of melted wax round every candle, and the bowl of the great flame
    for x, y, z, h, r in CANDLES: c.on(c.ell((x, y + .02, z - .05), (r * 1.7, r * 1.7, .06)), .07)
    c.on(c.cap((0, .10, .86), (0, .10, 1.02), .125, .115), .06); c.cut(c.ell((0, .10, 1.09), (.095, .095, .075)), .02)
    for i in range(9):
        a = i * 2.39; l = .06 + .10 * ((i * 37) % 10) / 10; q = (math.sin(a) * .118, .10 - math.cos(a) * .118); c.on(c.path([(*q, 1.02), (q[0] * 1.08, .10 + (q[1] - .10) * 1.08, 1.02 - l)], lambda t: .012 + .008 * t), .016)
    return c

def build_hair(M, bone='head', step=.0072):
    o = relax(hair(step).mesh(), 1, .3)
    def paint(p):
        k = float(smooth(-.3, .95, p.z)); c = lerp(HW, (.74, .50, .22), k); g = .5 + .5 * math.cos(math.atan2(p.x, -(p.y - .10)) * 34 + p.z * 7 + .7 * math.sin(p.z * 9 + math.atan2(p.x, -(p.y - .10)) * 3))
        return lerp(c, HW2, .62 * (1 - g) ** 1.4 + .25 * (1 - k))
    cs = [paint(v.co) for v in o.data.vertices]; o = slim_keep(o, cs, .30); o.data.transform(M); finish(o, 'wax', bone, wear=.9)
    T = lambda q: (q.data.transform(M), q)[1]
    rnd = random.Random(8)
    for x, y, z, h, r in CANDLES:
        def lip(t, k, rr, zz): d = max(0, math.cos(3 * t + x * 40)) ** 3; return rr + (.007 * d if .3 < k < .9 else 0), zz - (.018 * d if k > .7 else 0)
        lean = (rnd.uniform(-.12, .12) - x * .25, rnd.uniform(-.1, .1))
        cd = place(lathe([(r * 1.02, -.06), (r * .92, h * .4), (r * .90, h * .8), (r * 1.0, h * .96), (r * .92, h), (r * .72, h * .985), (r * .45, h * .93), (.0001, h * .91)], 28, lip, cap=False), (x, y, z), (lean[1], lean[0], 0))
        add(T(cd), lambda p, zz=(M @ Vector((x, y, z + h * .5))).z: (.97, .72, .40) if p.z > zz else (.84, .70, .48), 'wax', bone, emit=.10, smooth=70)
        tip = Vector((x, y, z)) + Matrix.Rotation(lean[1], 3, 'X') @ (Matrix.Rotation(lean[0], 3, 'Y') @ Vector((0, 0, h * .92)))
        add(T(tube([tip, tip + Vector((.003, 0, .035))], .004, 6)), SOOT, 'iron', bone)
        flame(M, tip + Vector((0, 0, .02)), .036, .155, bone, 14)
    flame(M, Vector((0, .10, 1.03)), .115, .80, bone, 28)
    # Tiara: a band, seven spires and wire scrolls between, set forward on the brow
    def at(a, z, r=1): a = math.radians(a); return Vector((math.sin(a) * .352 * r, .085 - math.cos(a) * .388 * r, z))
    band = lambda a: .335 + .085 * math.cos(math.radians(a) * .9) - .06
    G = lambda o, c=GOLD, k='metal', **kw: add(T(o), c, k, bone, **kw)
    for dz, r in ((0, .0115), (.040, .0075)): G(tube([at(a, band(a) + dz, 1.015) for a in range(-104, 105, 4)], r, 8))
    for i, a in enumerate(range(-96, 97, 12)): G(ball(.0105, at(a, band(a) + .020, 1.03), seg=10, rings=8), hexc(0xf3e6cf), 'glass')
    for i in range(-4, 5):
        a = i * 20; h = .19 - .018 * i * i * .6 + (.05 if i == 0 else 0); b = at(a, band(a) + .04, 1.02); t = at(a, band(a) + .04 + h, 1.10)
        G(tube([b, b.lerp(t, .5) + (t - b).orthogonal() * .0, t], lambda t: .0085 * (1 - .75 * t), 7)); G(ball(.017 if i % 2 == 0 else .012, t, (1, 1, 1.35), 14, 10), hexc(0xd8621a), 'glass', emit=.35)
        G(ring(.019 if i % 2 == 0 else .0135, .0032, tuple(t), (0, 0, 0), 16, 6))
        if i < 4:
            for sgn in (-1, 1):
                a2 = a + 10; pts = [at(a2 + sgn * 9.5 * math.sin(u * 1.9) * (1 - .25 * u), band(a2) + .045 + .115 * u - .045 * max(0, u - .7) * 3, 1.03 + .03 * u) for u in np.linspace(0, 1, 12)]
                G(tube(pts, .0052, 6)); G(ball(.0085, pts[-1], seg=8, rings=6))

def finish(o, kind, bone, **kw):
    import numpy as np
    a = o.data.attributes['pc']; b = np.empty(len(o.data.vertices) * 4, np.float32); a.data.foreach_get('color', b); it = iter(b.reshape(-1, 4)[:, :3].tolist()); o.data.attributes.remove(a)
    return add(o, lambda _: next(it), kind, bone, smooth=180, **{'vary': .04, **kw})
def slim_keep(o, cs, ratio, guard=None):
    """Thins a mesh but carries its paint along; `guard` says 0..1 how much each point deserves keeping."""
    a = o.data.attributes.new('pc', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.array([(*c, 1) for c in cs], np.float32).ravel())
    if not guard: return slim(o, ratio)
    g = o.vertex_groups.new(name='guard')
    for v in o.data.vertices: g.add([v.index], 1 - guard(v.co), 'REPLACE')
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = ratio; m.vertex_group = 'guard'; m.vertex_group_factor = 6; o = apply(o); o.vertex_groups.clear(); return o

def flame(M, p, r, h, bone, seg):
    for k, c, e in ((1, (1, .30, .035), .55), (.55, (1, .74, .30), 1)):
        f = lathe([(r * k * (math.sin(math.pi * min(1, t ** .60)) ** .85 + .002), h * (.72 + .28 * k) * t) for t in [i / 16 for i in range(17)]], seg, cap=False)
        f.data.transform(M @ Matrix.Translation(p)); add(f, c, 'flame', bone, emit=e, smooth=180, vary=0, wear=0)

if __name__ == '__main__':
    from duchess_head import build_head
    reset(); build_head(Matrix(), None, .008); build_hair(Matrix(), None, .0095)
    preview('hair', [(12, .1, 4.4), (-60, .2, 4.4), (180, .3, 4.4)], aim=(0, .05, .36), key=1.2)
