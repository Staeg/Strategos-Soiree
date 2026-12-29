"""A corner of the estate: mid lane with our outer tower, streets, gardens, and the unmapped country round it."""
import os, sys, random; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
import cast
reset(); random.seed(3)
STONE, BRICK, SLATE = (.30, .245, .175), (.27, .085, .042), (.125, .15, .185)
GRASS, HEDGE, LEAFC, AUT = (.13, .17, .045), (.055, .115, .03), (.09, .16, .035), (.38, .17, .035)
A = lambda o, c, k, **kw: add(o, c, k, None, **kw)
at = lambda q, r, x=0, y=0, z=0: Vector((17.3205 * (q + r / 2) + x, -15 * r + y, z))
LANE_DIR = math.radians(60)
IN = 10 * math.sqrt(3) / 2

def tile(q, r, color, kind, n=8, h=None, edge=(.085, .05, .022)):
    """One hex: a bevelled top with a brass-dark groove round it, so cells read at a glance."""
    c = at(q, r); vs, fs, index = [], [], {}
    for a in range(-n, n + 1):
        for b in range(-n, n + 1):
            if abs(a + b) > n: continue
            x, y = 10 / n * (math.sqrt(3) * (a + b / 2)) / math.sqrt(3), 10 / n * (1.5 * b) / math.sqrt(3)
            x, y = -y, x # turn point-up
            m = max(abs(a), abs(b), abs(a + b)); k = .972 * n / (n - 1) if m == n - 1 else 1; x *= k; y *= k; z = -.45 if m == n else (h(x, y) if h else 0)
            index[a, b] = len(vs); vs.append((x, y, z))
    for a, b in index:
        for d1, d2 in (((1, 0), (0, 1)), ((0, 1), (-1, 1))):
            p, s = (a + d1[0], b + d1[1]), (a + d2[0], b + d2[1])
            if p in index and s in index: fs.append((index[a, b], index[p], index[s]))
    o = place(obj(vs, fs), c)
    def col(p):
        d = p - c; e = max(abs(d.x * math.cos(k * math.pi / 3) + d.y * math.sin(k * math.pi / 3)) for k in range(3)) / IN
        return edge if e > .985 else (color(d) if callable(color) else color)
    A(o, col, kind, smooth=60)

def cell_noise(d, a, b, s=.35): k = .5 + .5 * noise.noise(d * s); return tuple(a[i] * (1 - k) + b[i] * k for i in range(3))

# ---- stamps ------------------------------------------------------------------
def house(w, d, floors, brick, seed):
    R = random.Random(seed); s = mark(); H = 1.25 * floors + .5
    A(box((w, d, H), (0, 0, H / 2), bevel=.05), brick, 'brick')
    A(box((w + .16, d + .16, .42), (0, 0, .21), bevel=.04), STONE, 'stone')
    for f in range(1, floors + 1): A(box((w + .12, d + .12, .09), (0, 0, .5 + 1.25 * f - .06)), STONE, 'stone')
    A(box((w + .34, d + .34, .16), (0, 0, H + .05), bevel=.03), STONE, 'stone')
    for side, (span, off) in enumerate(((w, d), (d, w), (w, d), (d, w))):
        turn = side * math.pi / 2; n = max(2, round(span / .95)); rot = Matrix.Rotation(turn, 4, 'Z')
        for f in range(floors):
            for k in range(n):
                x = (k + .5) / n * span - span / 2; z = 1.12 + 1.25 * f; lit = R.random() < .38; door = side == 0 and f == 0 and k == n // 2
                fr = box((.58, .10, .92 if not door else 1.15), (x, -off / 2 - .02, z if not door else .95)); fr.data.transform(rot); A(fr, STONE, 'stone')
                pn = box((.40, .06, .72 if not door else .95), (x, -off / 2 - .07, z if not door else .9)); pn.data.transform(rot)
                if door: A(pn, TEAL if seed % 2 else (.22, .05, .03), 'cloth')
                else: A(pn, (.85, .36, .09) if lit else (.04, .06, .08), 'glow' if lit else 'glass', emit=R.uniform(0, .05) if lit else 0, vary=.05)
    rh = R.uniform(1.0, 1.5); x, y = w / 2 + .1, d / 2 + .1; u, v = x - .55, y - .55
    A(obj([(-x, -y, H + .1), (x, -y, H + .1), (x, y, H + .1), (-x, y, H + .1), (-u, -v, H + rh), (u, -v, H + rh), (u, v, H + rh), (-u, v, H + rh), (-u * .5, 0, H + rh + .3), (u * .5, 0, H + rh + .3)],
          [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 9, 8), (6, 7, 8, 9), (5, 6, 9), (7, 4, 8)]), SLATE, 'roof', smooth=20)
    A(tube([(-u, -v, H + rh), (u, -v, H + rh), (u, v, H + rh), (-u, v, H + rh), (-u, -v, H + rh)], .045, 5), BRASS, 'metal')
    for k in (-1, 1):
        if w > 2.6: A(box((.62, .7, .8), (k * w * .24, -y + .34, H + .62), bevel=.03), STONE, 'stone'); A(box((.36, .04, .46), (k * w * .24, -y - .02, H + .66)), (1, .52, .16), 'glow', emit=.08); A(place(lathe([(.46, 0), (.0001, .42)], 4), (k * w * .24, -y + .34, H + 1.02), (0, 0, .785)), SLATE, 'roof', smooth=10)
    for k in range(R.randint(1, 2)):
        cx = (R.choice((-1, 1)) if k == 0 else 0) * u * .9; A(box((.5, .75, 1.5), (cx, v * .3, H + rh + .35), bevel=.03), brick, 'brick'); A(box((.6, .85, .12), (cx, v * .3, H + rh + 1.1)), STONE, 'stone')
        for j in (-.2, .2): A(cyl(.11, .09, .34, (cx, v * .3 + j, H + rh + 1.14), seg=7), BRICK, 'brick')
    return group(s)
HOUSES = [repeat('house%d' % i, h) for i, h in enumerate((house(3.2, 3.0, 3, BRICK, 1), house(2.6, 3.0, 4, (.40, .30, .19), 2), house(3.8, 3.1, 2, (.25, .10, .065), 3), house(2.8, 2.8, 3, (.36, .33, .27), 4)))]

def tree(seed, c):
    s = mark(); R = random.Random(seed)
    A(tube([(0, 0, 0), (.08, 0, .9), (0, .06, 1.7)], lambda t: .19 - .09 * t, 7), (.07, .045, .03), 'cloth')
    for k in range(9): a = k * 2.4; r = R.uniform(.40, .72); q = .72 * (k > 1); A(rough(rough(ball(r, (math.cos(a) * q, math.sin(a) * q, 1.7 + .23 * (k % 5) + (.75 if k < 2 else 0)), seg=10, rings=7), .5, 2.4, seed + k), .22, 6, k), lambda p: tuple(x * (.30 + .42 * max(0, p.z - 1.1)) for x in c), 'leaf', smooth=60)
    return group(s)
TREES = [repeat('tree%d' % i, t) for i, t in enumerate((tree(1, LEAFC), tree(2, (.15, .17, .035)), tree(3, AUT)))]
s = mark(); A(rough(place(lathe([(.62, .2), (.55, .7), (.36, 1.5), (.14, 2.2), (.0001, 2.5)], 14, lambda t, k, r, z: (r * (1 + .16 * math.sin(z * 5 + t)), z), cap=False)), .05, 3), HEDGE, 'leaf', smooth=80); A(cyl(.36, .42, .3, seg=10), STONE, 'stone'); SPIRAL = repeat('spiral', group(s))
s = mark(); A(cyl(.07, .05, 1.0, seg=6), (.07, .045, .03), 'cloth')
for z, r in ((1.1, .46), (1.8, .33), (2.3, .2)): A(rough(ball(r, (0, 0, z), seg=11, rings=8), .06, 3), HEDGE, 'leaf', smooth=80)
BALLS = repeat('balls', group(s))
s = mark(); A(tube([(0, 0, 0), (0, 0, 2.5)], lambda t: .09 - .045 * t, 7), IRON, 'iron'); A(cyl(.18, .12, .3, seg=8), IRON, 'iron'); A(lathe([(.10, 2.5), (.22, 2.85), (.16, 2.95)], 6), (1, .62, .24), 'glow', emit=.5); A(place(lathe([(.27, 0), (.08, .2), (.0001, .36)], 6), (0, 0, 2.95)), IRON, 'iron', smooth=10); LAMP = repeat('lamp', group(s))

def hedge(p, q, h=.85, w=.6):
    p, q = Vector(p), Vector(q); d = q - p
    A(rough(dense(box((d.length, w, h), (p + q) / 2 + Vector((0, 0, h / 2)), (0, 0, math.atan2(d.y, d.x)), .10), .95), .09, 2.2, p.x), HEDGE, 'leaf', smooth=80)

PEDESTALS = []
def bracket(e, r0, r1, z):
    """A corbelled ledge for a gun to stand on."""
    s = Vector((-e.y, e.x, 0)); w = 1.05; up = Vector((0, 0, 1)); ring_ = lambda zz, r, ww: [e * r0 - s * ww + up * zz, e * r - s * ww + up * zz, e * r + s * ww + up * zz, e * r0 + s * ww + up * zz]
    vs = ring_(z - 1.5, r0 + .12, .25) + ring_(z - .75, (r0 + r1) / 2, .75) + ring_(z - .22, r1, w) + ring_(z, r1, w)
    return vs, [(k * 4 + i, k * 4 + (i + 1) % 4, k * 4 + 4 + (i + 1) % 4, k * 4 + 4 + i) for k in range(3) for i in range(4)] + [(12, 13, 14, 15)]
def tower(side):
    s = mark(); team = (TEAL, ROSE)[side]
    A(lathe([(3.5, 0), (3.5, .5), (3.1, .7), (3.1, 1.1), (2.7, 1.3)], 8), STONE, 'stone', smooth=20)
    A(lathe([(2.35, 1.2), (2.15, 4.2), (2.05, 7.6)], 8, cap=False), (.42, .32, .20), 'brick', smooth=20)
    for k in range(8):
        a = TAU * k / 8; q = Vector((math.cos(a), math.sin(a), 0)); A(tube([q * 2.42 + Vector((0, 0, 1.2)), q * 2.15 + Vector((0, 0, 7.8))], .20, 6), STONE, 'stone'); b = TAU * (k + .5) / 8; e = Vector((math.cos(b), math.sin(b), 0)); rot = (0, 0, b + math.pi / 2)
        for z in (2.9, 5.0): A(box((.62, .12, 1.15), e * 2.06 + Vector((0, 0, z)), rot), STONE, 'stone'); A(box((.40, .08, .9), e * 2.13 + Vector((0, 0, z)), rot), (1, .52, .17), 'glow', emit=.14)
        if k % 2 == 0:
            A(disc(.92, e * 2.52 + Vector((0, 0, 9.2)), (math.pi / 2, 0, b + math.pi / 2), 24), (1, .66, .30), 'glow', emit=.06); A(ring(.98, .11, e * 2.52 + Vector((0, 0, 9.2)), (math.pi / 2, 0, b + math.pi / 2), 24, 6), BRASS, 'metal')
            for ang, l in ((.9, .55), (2.3, .78)): t = Matrix.Translation(e * 2.62 + Vector((0, 0, 9.2))) @ Matrix.Rotation(b + math.pi / 2, 4, 'Z'); A(tube([t @ Vector((0, 0, 0)), t @ Vector((math.cos(ang) * l, 0, math.sin(ang) * l))], .05, 5), IRON, 'iron')
            vs, fs = [], []
            for i in range(9):
                for j in (-1, 0, 1): vs.append(e * (2.42 + .10 * math.sin(i * .9) + (.05 if j == 0 else 0)) + Vector((-e.y, e.x, 0)) * j * .52 + Vector((0, 0, 7.9 - i * .52 - (.4 if j == 0 and i == 8 else 0))))
            for i in range(8):
                for j in (0, 1): v = i * 3 + j; fs.append((v, v + 1, v + 4, v + 3))
            f = obj(vs, fs); m = f.modifiers.new('t', 'SOLIDIFY'); m.thickness = .05; apply(f); A(f, team, 'cloth')
        else: # guns look out from the gallery
            M = Matrix.Translation(e * 2.95 + Vector((0, 0, 8.16))) @ Matrix.Rotation(b - math.pi / 2, 4, 'Z') @ Matrix.Scale(1.15, 4); cast.gun(A, M, team)
            A(obj(*bracket(e, 2.2, 3.55, 8.16)), STONE, 'stone', smooth=20)
            for lx in (-.95, .95): A(tube([e * 3.4 + Vector((-e.y, e.x, 0)) * lx + Vector((0, 0, 8.16)), e * 3.4 + Vector((-e.y, e.x, 0)) * lx + Vector((0, 0, 8.75))], .06, 6), BRASS, 'metal'); A(ball(.11, e * 3.4 + Vector((-e.y, e.x, 0)) * lx + Vector((0, 0, 8.85)), seg=8, rings=6), GOLD, 'metal')
            cast.carved(A, Matrix.Translation(e * 2.72 + Vector((0, 0, 1.25))) @ Matrix.Rotation(b + math.pi / 2, 4, 'Z'), 3.3, STONE)
    A(lathe([(2.1, 7.6), (2.75, 7.9), (2.75, 8.15), (2.4, 8.2), (2.4, 10.3), (2.85, 10.5), (2.85, 10.75)], 8), STONE, 'stone', smooth=20)
    A(lathe([(2.55, 10.7), (2.6, 11.2), (2.2, 12.3), (1.35, 13.1), (.55, 13.5), (.5, 13.6)], 32, lambda t, k, r, z: (r * (1 + .035 * abs(math.sin(8 * t))), z)), (.10, .27, .20) if side == 0 else BRONZE, 'metal')
    A(lathe([(.42, 13.5), (.42, 14.5), (.62, 14.6), (.3, 15.1), (.06, 15.6), (.0001, 17.2)], 12), BRASS, 'metal'); A(ball(.24, (0, 0, 15.9), seg=12, rings=8), GOLD, 'metal')
    return group(s)

# ---- the land ----------------------------------------------------------------
LANE = [(k, -k) for k in range(-2, 3)]
INNER = [(q, r) for q in range(-2, 3) for r in range(-2, 3) if abs(q + r) <= 2]
mound = lambda k: (lambda x, y: .28 * noise.noise(Vector((x * .22, y * .22, k))) * max(0, 1 - (math.hypot(x, y) / 9.5) ** 4))
for q, r in INNER:
    if (q, r) in LANE: tile(q, r, lambda d: cell_noise(d, (.235, .185, .125), (.155, .125, .09)), 'stone')
    elif (q, r) in ((-1, 0), (0, 1), (-2, 1), (-1, 2)): tile(q, r, lambda d: cell_noise(d, (.17, .135, .095), (.115, .092, .068)), 'cobble')
    else: tile(q, r, lambda d: cell_noise(d, GRASS, (.20, .185, .06)), 'ground', h=mound(q * 3 + r))

# The boulevard, its kerbs, rails and lamps
a, b = at(-2, 2) - Vector((math.cos(LANE_DIR), math.sin(LANE_DIR), 0)) * 8.6, at(2, -2) + Vector((math.cos(LANE_DIR), math.sin(LANE_DIR), 0)) * 8.6
L = (b - a).length; mid = (a + b) / 2; rot = (0, 0, LANE_DIR); side = Vector((-math.sin(LANE_DIR), math.cos(LANE_DIR), 0)); along = Vector((math.cos(LANE_DIR), math.sin(LANE_DIR), 0))
A(dense(box((L, 6.4, .16), mid + Vector((0, 0, .02)), rot), 1.3), (.125, .108, .09), 'cobble')
for s in (-1, 1):
    A(dense(box((L, .26, .30), mid + side * s * 3.3 + Vector((0, 0, .06)), rot, .03), 1.6), (.55, .48, .37), 'stone')
    A(dense(box((L, .08, .10), mid + side * (s * .42 + 1.75) + Vector((0, 0, .12)), rot), 2.5), (.55, .42, .26), 'metal')
    for k in range(9):
        p = a + along * (4 + k * (L - 8) / 8) + side * s * 4.3
        if min((p - at(*c)).length for c in ((0, 0), (2, -2))) > 3.9: put(LAMP, p, 0, 1.15)
T0 = tower(0); stamp(T0, at(0, 0), 0, 1.0); stamp(tower(1), at(2, -2), 0, 1.0)

# Shops along the boulevard, and a formal avenue where the armies meet
R0 = random.Random(21)
for k in (-2, -1):
    for s in (-1, 1):
        for j in range(4):
            t = R0.uniform(.8, 1.15); put(HOUSES[R0.randrange(4)], at(k, -k) + along * (-5.3 + j * 3.45) + side * s * 6.75, LANE_DIR if s > 0 else LANE_DIR + math.pi, .92, (t, t * .96, t * .9))
for c0 in ((0, 0), (1, -1)):
    for s in (-1, 1):
        for j in (-6.2, -3.1, 0, 3.1, 6.2):
            p = at(*c0) + along * j + side * s * (7.0 if abs(j) < 5 else 5.6)
            if j in (-3.1, 3.1): put(BALLS, p, 0, 1.15)
            elif j == 0: PEDESTALS.append(p)
        hedge(at(*c0) + along * -5 + side * s * 7.9, at(*c0) + along * 5 + side * s * 7.9, .7)
for p in PEDESTALS: # little winged victories
    A(place(lathe([(.75, 0), (.75, .3), (.55, .4), (.5, 1.3), (.66, 1.4), (.0001, 1.42)], 8, cap=False), p), STONE, 'stone', smooth=20)
    cast.carved(A, Matrix.Translation(Vector(p) + Vector((0, 0, 1.4))) @ Matrix.Rotation(LANE_DIR + (0 if side.dot(p - at(0, 0)) > 0 else math.pi), 4, 'Z'), 2.3, BRONZE, 'metal', 'up')
    for s in (-1, 1): A(place(rough(ball(.5, seg=10, rings=6), .1, 3), p + along * s * .5 + Vector((0, 0, 2.75)), (0, 0, LANE_DIR), (1, .18, .75)), BRASS, 'metal')

# Streets
def terrace(q, r, rows, seed):
    R = random.Random(seed)
    for (x, y, turn, n) in rows:
        d = Vector((math.cos(turn), math.sin(turn), 0)); p = -(n - 1) / 2 * 3.3
        for k in range(n):
            t = R.uniform(.82, 1.2); put(HOUSES[R.randrange(4)], at(q, r) + Vector((x, y, 0)) + d * p, turn, R.uniform(.92, 1.08), (t, t * R.uniform(.92, 1.04), t * R.uniform(.88, 1.04))); p += 3.3
up = LANE_DIR
terrace(-1, 0, [(1.2, 1.6, up + math.pi, 4), (-4.2, -2.6, up, 3)], 1); terrace(0, 1, [(-1.6, -1.2, up, 4), (3.8, 2.8, up + math.pi, 3)], 2)
terrace(-2, 1, [(0, 0, up + math.pi, 4), (-4.6, 2.2, up, 2)], 3); terrace(-1, 2, [(0, -.5, up, 4), (4.9, .5, up + math.pi, 2)], 4)

# Gardens
def wood(q, r, n, seed, clear=0):
    R = random.Random(seed); got = []
    while len(got) < n:
        x, y = R.uniform(-8, 8), R.uniform(-8.5, 8.5)
        if max(abs(x), abs(x * .5 + y * .866), abs(x * .5 - y * .866)) > 7.3 or math.hypot(x, y) < clear or any(math.hypot(x - a, y - b) < 1.5 for a, b in got): continue
        got.append((x, y)); t = R.uniform(.8, 1.25); put(TREES[R.choice((0, 0, 1, 1, 2))], at(q, r, x, y), R.random() * 6, R.uniform(.8, 1.35), (t, t, t))
wood(-1, -1, 17, 1); wood(1, 1, 16, 2); wood(-2, 0, 15, 3); wood(2, -1, 15, 5); wood(1, -2, 14, 6); wood(0, -2, 16, 7); wood(2, 0, 15, 8)
def path(c, R0, R1): A(place(lathe([(R0, .02), (R0, .09), (R1, .09), (R1, .02)], 40, cap=False), c), (.52, .42, .27), 'ground')
# a fountain court
c = at(0, -1); path(c, 1.9, 4.1)
A(place(lathe([(1.9, 0), (1.9, .55), (1.65, .6), (1.6, .3), (.0001, .28)], 32, cap=False), c), STONE, 'stone', smooth=30); A(disc(1.62, c + Vector((0, 0, .46)), seg=24), (.03, .16, .17), 'water')
A(place(lathe([(.35, .3), (.22, 1.2), (.95, 1.55), (1.0, 1.68), (.2, 1.6), (.14, 2.4), (.5, 2.6), (.5, 2.7), (.1, 2.7), (.08, 3.2), (.0001, 3.5)], 20, cap=False), c), (.20, .40, .32), 'metal')
for k in range(12):
    a1, a2 = TAU * (k + .16) / 12, TAU * (k + .84) / 12
    if k % 3: hedge(c + Vector((math.cos(a1) * 5.2, math.sin(a1) * 5.2, 0)), c + Vector((math.cos(a2) * 5.2, math.sin(a2) * 5.2, 0)))
    else: put(SPIRAL, c + Vector((math.cos(a1) * 5.4, math.sin(a1) * 5.4, .05)), k, 1.25)
wood(0, -1, 7, 9, 6.6)
# a hedge maze with a brass bandstand
c = at(1, 0)
for R, gap in ((7.0, 1), (5.2, 3), (3.4, 5)):
    for k in range(6):
        p, q = [c + Vector((math.cos(TAU * j / 6 + math.pi / 6) * R, math.sin(TAU * j / 6 + math.pi / 6) * R, .05)) for j in (k, k + 1)]
        if k == gap: hedge(p, p.lerp(q, .32)); hedge(p.lerp(q, .68), q)
        else: hedge(p, q)
A(place(lathe([(1.7, 0), (1.7, .4), (0.0001, .4)], 8, cap=False), c), STONE, 'stone', smooth=20)
for k in range(8): a = TAU * k / 8; A(tube([c + Vector((math.cos(a) * 1.5, math.sin(a) * 1.5, .4)), c + Vector((math.cos(a) * 1.5, math.sin(a) * 1.5, 2.3))], .06, 6), BRASS, 'metal')
A(place(lathe([(1.85, 2.3), (1.7, 2.45), (1.2, 3.0), (.4, 3.4), (.12, 3.6), (.0001, 4.2)], 24, cap=False), c), (.18, .42, .33), 'metal')
for k in range(6): a = TAU * k / 6; put(BALLS, c + Vector((math.cos(a) * 6.1, math.sin(a) * 6.1, .05)), 0, 1.0)
# a palm house
c = at(0, 2); tw = Matrix.Translation(c) @ Matrix.Rotation(.35, 4, 'Z')
def G(o, *a_, **k): o.data.transform(tw); return A(o, *a_, **k)
G(box((8.6, 4.6, .5), (0, 0, .25), bevel=.05), STONE, 'stone')
arc_ = [(2.1 * math.cos(math.pi * k / 10), .5 + 1.2 + 2.0 * math.sin(math.pi * k / 10)) for k in range(11)]; prof = [(2.1, .5)] + arc_ + [(-2.1, .5)]
G(obj([(x, y * .97, z * .985) for x in (-4, 4) for y, z in prof], [(k, k + 1, k + 1 + len(prof), k + len(prof)) for k in range(len(prof) - 1)] + [tuple(range(len(prof))), tuple(reversed(range(len(prof), 2 * len(prof))))]), (.10, .24, .20), 'glass', emit=.12)
for k in range(9): G(tube([(-4 + k, y, z) for y, z in prof], .055, 5), (.75, .72, .62), 'metal')
for y, z in prof[1:-1:2]: G(tube([(-4, y, z), (4, y, z)], .04, 5), (.75, .72, .62), 'metal')
G(lathe([(1.35, 3.4), (1.35, 4.2), (1.1, 5.1), (.5, 5.7), (.0001, 6.4)], 16), (.12, .30, .25), 'glass', smooth=30, emit=.12); G(ring(1.38, .08, (0, 0, 4.2), seg=24, sides=6), BRASS, 'metal')
wood(0, 2, 6, 11, 6.2)

# Beyond: country nobody has walked yet, enough of it to draw as a map
R_ = random.Random(9)
for q in range(-5, 6):
    for r in range(-5, 6):
        if abs(q + r) > 5 or (q, r) in INNER: continue
        lane = q + r == 0; tile(q, r, (.25, .20, .13) if lane else (.17, .17, .06), 'ground', n=4)
        if lane: A(box((17.2, 5.6, .14), at(q, r) + Vector((0, 0, .05)), rot), (.12, .10, .08), 'cobble')
        elif R_.random() < .30:
            for k in range(4): put(HOUSES[k], at(q, r, R_.uniform(-5, 5), R_.uniform(-5, 5)), R_.random() * 6, 1)
        else:
            for k in range(3): put(TREES[k % 2], at(q, r, R_.uniform(-6, 6), R_.uniform(-6, 6)), k, R_.uniform(.9, 1.3))
board = join(); paint(board, ao_dist=3.2, samples=48, ao_floor=.16); board.name = 'board'
things, places = repeated(ao_dist=1.6, samples=48, ao_floor=.16); notes('board', places)

# ---- things that move --------------------------------------------------------
cast.minion()
minion = join(); paint(minion, ao_dist=.16, ao_floor=.12); minion.name = 'minion'
A(box((3.6, 1.35, 1.25), (0, 0, 1.0), bevel=.08), (.05, .22, .20), 'cloth'); A(box((3.9, 1.5, .16), (0, 0, 1.72), bevel=.05), BRASS, 'metal'); A(box((2.6, 1.0, .3), (0, 0, 1.92), bevel=.08), (.4, .34, .25), 'stone')
for s in (-1, 1):
    for k in range(5): A(box((.46, .06, .5), (-1.3 + k * .65, s * .68, 1.2)), (1, .58, .2), 'glow', emit=.2)
    for x in (-1.1, 1.1): A(place(lathe([(.0001, -.05), (.30, -.05), (.30, .05), (.0001, .05)], 12, cap=False), (x, s * .5, .3), (math.pi / 2, 0, 0)), IRON, 'iron', smooth=30)
A(tube([(1.5, 0, 1.9), (1.5, 0, 2.7)], lambda t: .11 + .06 * t, 8), IRON, 'iron'); A(ball(.12, (1.85, 0, 1.0), seg=8, rings=6), (1, .8, .45), 'glow', emit=.9)
tram = join(); paint(tram, ao_dist=.5); tram.name = 'tram'
export([board, minion, tram, *things], 'board')
