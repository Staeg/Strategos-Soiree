"""The supporting cast: footmen for the board, and the carved figures and guns that dress the towers and the hall."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sculpt import *
HALF = math.pi / 2

def doll_face(step=.026, ratio=.30):
    """A small bisque mask: brows, nose, lips, cheeks. Unit head, facing -Y."""
    c = Clay((-.46, -.52, -.56), (.46, .42, .52), step)
    c.on(c.ell((0, 0, .04), (.34, .34, .42)), 0); c.on(c.ell((0, -.14, -.22), (.21, .19, .23)), .14)
    for s in (-1, 1): c.on(c.ell((s * .18, -.22, -.11), (.09, .08, .07)), .07); c.cut(c.ell((s * .125, -.355, .03), (.075, .055, .042)), .05); c.on(c.ell((s * .125, -.285, .02), (.055, .04, .034)), .02); c.on(c.path([(s * .04, -.32, .11), (s * .13, -.31, .14), (s * .23, -.22, .10)], .024), .04)
    c.on(c.path([(0, -.32, .08), (0, -.40, -.10)], lambda t: .024 + .026 * t), .035); c.on(c.ell((0, -.325, -.225), (.065, .035, .022)), .02); c.on(c.ell((0, -.325, -.268), (.050, .036, .022)), .015)
    return slim(relax(c.mesh(), 1, .3), ratio)

def minion():
    """A footman of the house: wound up, liveried, and entirely without opinions. White where the game tints the livery."""
    LIV, CREAM = (.62, .62, .62), (.70, .60, .44); A = lambda o, c, k, **kw: add(o, c, k, 'hips', **kw)
    # Boots, breeches
    for s in (-1, 1):
        y = -.05 * s
        A(tube([(s * .085, y * .2, .46), (s * .095, y, .28)], lambda t: .072 - .014 * t, 9), CREAM, 'cloth'); A(tube([(s * .095, y, .30), (s * .098, y, .16), (s * .10, y, .05)], lambda t: .062 - .012 * math.sin(t * 3), 10), SOOT, 'glass')
        A(place(ball(.062, seg=10, rings=6), (s * .10, y - .035, .032), scale=(.8, 1.5, .6)), SOOT, 'glass'); A(ring(.061, .010, (s * .095, y, .30), seg=12, sides=5), GOLD, 'metal')
    # Coat: waisted, with tails that kick behind
    def coat(t, k, r, z): back = max(0, math.sin(t)); fr = max(0, -math.sin(t)); lo = (1 - k); return r * (1 + .10 * lo ** 3 * abs(math.sin(4 * t)) + .28 * back * lo ** 3), z + (.17 * fr ** 2 - .10 * back) * max(0, lo - .55) / .45
    A(lathe([(.205, .33), (.185, .43), (.150, .54), (.158, .64), (.182, .74), (.172, .83), (.10, .895), (.07, .91)], 24, coat, sy=.84), LIV, 'cloth', smooth=60, wear=1.2)
    A(place(ring(.156, .019, seg=22, sides=6), (0, 0, .545), scale=(1, .84, 1)), SOOT, 'glass'); A(box((.055, .02, .05), (0, -.142, .545), bevel=.006), GOLD, 'metal')
    for s in (-1, 1):   # facings, buttons, crossbelts, epaulettes
        for i in range(4): A(ball(.0125, (s * (.045 + i * .008), -.140 - .008 * i + (.02 if i == 3 else 0), .60 + i * .062), seg=6, rings=5), GOLD, 'metal')
        A(place(lathe([(.082, 0), (.078, .022), (.045, .042), (.0001, .048)], 12, cap=False), (s * .185, 0, .835), (0, s * .30, 0)), GOLD, 'metal')
        for i in range(7): a = TAU * i / 7; q = (s * .19 + math.cos(a) * .078, math.sin(a) * .078, .835 - s * math.cos(a) * .024); A(tube([q, (q[0] * 1.01, q[1], q[2] - .055)], .010, 4), (.62, .36, .10), 'metal')
        A(tube([(s * .15, -.055, .82), (s * .03, -.152, .69), (-s * .13, -.095, .56)], .017, 5), CREAM, 'cloth')
    # Arms: one swings, one shoulders a halberd
    A(tube([(.19, 0, .81), (.245, -.03, .67), (.225, -.13, .56)], lambda t: .058 - .016 * t, 9), LIV, 'cloth', wear=1); A(ring(.046, .013, (.225, -.125, .565), (1.0, 0, 0), 10, 5), CREAM, 'cloth'); A(ball(.040, (.222, -.165, .535), seg=8, rings=6), CREAM, 'cloth')
    A(tube([(-.19, 0, .81), (-.27, -.05, .69), (-.255, -.17, .68)], lambda t: .058 - .016 * t, 9), LIV, 'cloth', wear=1); A(ring(.046, .013, (-.256, -.155, .68), (HALF, 0, 0), 10, 5), CREAM, 'cloth'); A(ball(.042, (-.255, -.20, .68), seg=8, rings=6), CREAM, 'cloth')
    A(tube([(-.255, -.20, .10), (-.255, -.20, 1.58)], .0165, 6), (.10, .045, .022), 'iron')
    A(place(lathe([(.030, 0), (.020, .03), (.045, .11), (.0001, .34)], 4), (-.255, -.20, 1.55), scale=(1, .4, 1)), (.60, .56, .42), 'metal', smooth=15); A(obj([(-.27, -.20, 1.62), (-.40, -.20, 1.70), (-.43, -.20, 1.58), (-.40, -.20, 1.46), (-.27, -.20, 1.53), (-.29, -.186, 1.58), (-.29, -.214, 1.58)], [(0, 5, 1), (1, 5, 2), (2, 5, 3), (3, 5, 4), (0, 1, 6), (1, 2, 6), (2, 3, 6), (3, 4, 6)]), (.60, .56, .42), 'metal', smooth=15)
    A(tube([(-.255, -.20, 1.44), (-.30, -.185, 1.36), (-.27, -.19, 1.28)], lambda t: .024 * (1 - t * .7), 6), LIV, 'cloth')
    # Head: bisque face, high stock, bicorne with a cockade and plume
    A(tube([(0, 0, .88), (0, 0, .955)], .056, 10), CREAM, 'cloth'); f = doll_face(); place(f, (0, -.006, 1.055), scale=.262)
    def face(p):
        x, z = p.x / .262, (p.z - 1.055) / .262; y = p.y / .262; c = (.66, .52, .37)
        if y > -.15: return c
        c = lerp(c, (.60, .16, .09), .75 * math.exp(-(((abs(x) - .19) / .075) ** 2 + ((z + .11) / .06) ** 2))); c = lerp(c, (.02, .012, .010), float(smooth(1.25, .85, math.hypot((abs(x) - .125) / .058, (z - .02) / .036)))); return lerp(c, (.40, .03, .03), float(smooth(1.3, .8, math.hypot(x / .06, (z + .245) / .035))))
    A(f, face, 'skin', smooth=180, vary=.03, wear=.2)
    A(place(ball(.10, seg=12, rings=8), (0, .03, 1.075), scale=(.98, .95, 1.0)), (.70, .62, .50), 'cloth'); A(tube([(0, .11, 1.03), (0, .145, .95), (0, .13, .86)], lambda t: .026 * (1 - .5 * t), 7), (.70, .62, .50), 'cloth'); A(ball(.022, (0, .148, .965), (1.8, .8, .8), 8, 6), SOOT, 'cloth')
    hat = []; fs = []; n = 24
    for i in range(n + 1):
        u = i / n * 2 - 1; w = 1 - abs(u) ** 2.4; x = u * .235
        for (dy, dz) in ((-.012, .0), (-.062 * w - .010, .055 * w + .01), (-.030 * w - .006, .155 * w + .015), (.030 * w + .006, .165 * w + .015), (.062 * w + .010, .055 * w + .01), (.012, 0)): hat.append((x, dy + .010, 1.128 + dz - .050 * abs(u) ** 2))
        if i: b = i * 6; fs += [(b - 6 + j, b + j, b + (j + 1) % 6, b - 6 + (j + 1) % 6) for j in range(6)]
    h = obj(hat, fs); import bmesh; bm = bmesh.new(); bm.from_mesh(h.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(h.data); bm.free(); A(h, (.022, .02, .026), 'cloth', smooth=50, wear=2)
    A(tube([(u * .235, .010 - .036 * (1 - abs(u) ** 2.4), 1.143 + .155 * (1 - abs(u) ** 2.4) - .05 * u * u) for u in np.linspace(-1, 1, 17)], .0085, 5), GOLD, 'metal')
    A(place(ball(.034, seg=10, rings=6), (.075, -.055, 1.215), scale=(1, .4, 1)), LIV, 'cloth'); A(ball(.014, (.075, -.070, 1.215), seg=6, rings=5), GOLD, 'metal')
    A(rough(tube(curve([(.08, -.045, 1.23), (.095, -.03, 1.34), (.07, .02, 1.42), (.02, .06, 1.43)], 4), lambda t: .012 + .030 * math.sin(math.pi * min(1, t * .9 + .1)), 8), .012, 30), LIV, 'leaf')
    # The key in his back
    A(tube([(0, .12, .69), (0, .215, .69)], .013, 6), GOLD, 'metal')
    for s in (-1, 1): A(ring(.034, .011, (s * .040, .225, .69), (HALF, 0, 0), 14, 6), GOLD, 'metal')

def gun(A, M, team):
    """A gallery gun: a chased barrel on a little stepped carriage, looking out along +Y of M."""
    B = lambda o, *a, **k: (o.data.transform(M), A(o, *a, **k)); rot = (-HALF + -.10, 0, 0)
    G = lambda o, *a, **k: B(place(o, (0, -.35, .42), rot), *a, **k)
    G(lathe([(.0001, -.52), (.06, -.50), (.08, -.44), (.05, -.40), (.20, -.36), (.27, -.26), (.285, -.10), (.255, 0), (.265, .04), (.235, .08), (.205, .70), (.22, .74), (.195, .78), (.175, 1.35), (.20, 1.42), (.255, 1.52), (.265, 1.58), (.235, 1.62), (.135, 1.60), (.12, 1.2), (.0001, 1.15)], 20, cap=False), BRONZE, 'metal', smooth=35, wear=1.5)
    for z, r in ((-.16, .29), (.05, .268), (.74, .225), (1.55, .268)): G(ring(r, .026, (0, 0, z), seg=20, sides=6), GOLD, 'metal')
    for s in (-1, 1):
        q = obj([(s * .22 + d, y, z) for d in (0, s * .10) for y, z in ((-.85, 0), (.45, 0), (.45, .34), (.10, .44), (-.20, .30), (-.55, .24), (-.85, .12))], [(0, 1, 2, 3, 4, 5, 6), (13, 12, 11, 10, 9, 8, 7)] + [(i, i + 7, (i + 1) % 7 + 7, (i + 1) % 7) for i in range(7)])
        import bmesh; bm = bmesh.new(); bm.from_mesh(q.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(q.data); bm.free(); B(q, (.10, .03, .022), 'iron', smooth=20, wear=1.5)
        for y in (-.55, .25): B(cyl(.15, .15, .07, (s * .33, y, .05), (0, s * HALF, 0), 12), GOLD, 'metal', smooth=30)

def carved(A, M, h, col, kind='stone', arms='down'):
    """A draped figure standing `h` high at M, facing -Y: for niches, corners and parapets."""
    k = h / 3.1; T = M @ Matrix.Scale(k, 4); B = lambda o, *a, **kw: (o.data.transform(T), A(o, *a, **kw))
    def fold(t, u, r, z): n = abs(math.cos(6 * t + .8 * math.sin(2 * t) + u * 1.5)) ** .7; return r * (1 - .24 * (1 - u) ** .6 * (1 - n)), z
    B(lathe([(.58, 0), (.56, .12), (.46, .7), (.38, 1.25), (.31, 1.62), (.36, 1.95), (.42, 2.2), (.36, 2.38), (.13, 2.5), (.11, 2.62)], 34, fold, sy=.78, cap=False), col, kind, smooth=70, wear=1.4)
    f = doll_face(.034, .34); B(place(f, (0, -.03, 2.79), (.10, 0, 0), .50), col, kind, smooth=180, wear=1.4)
    B(rough(lathe([(.30, 2.42), (.27, 2.7), (.26, 2.88), (.19, 3.04), (.0001, 3.10)], 18, lambda t, u, r, z: (r * (.45 if -2.35 < math.atan2(math.sin(t), math.cos(t)) < -.79 and u < .75 else 1), z), cap=False), .02, 6), col, kind, smooth=70, wear=1.2)
    for s in (-1, 1):
        P = {'down': [(s * .38, 0, 2.28), (s * .52, -.10, 1.85), (s * .14, -.42, 1.72)], 'up': [(s * .36, 0, 2.28), (s * .62, -.08, 2.62), (s * .46, -.10, 3.25)]}[arms]
        B(tube(curve(P, 5), lambda t: .125 - .05 * t, 10), col, kind, wear=1.2); B(ball(.075, P[-1], (1, 1, 1.3), 8, 6), col, kind)
    return T
