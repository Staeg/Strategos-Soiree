"""Everything below her chin, each garment its own piece: bust, corset, collar, sleeves, overskirt, petticoat, hem, staff."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sculpt import *
from sculpt_hand import build_hand
import random
HALF = math.pi / 2
WAX, WAX2, AMBER = (.62, .48, .32), (.60, .37, .17), hexc(0xd8621a)
SILK, SILKD, PEARL = (.018, .185, .172), (.008, .075, .072), hexc(0xf3e6cf)
S1 = lambda a, b, x: float(smooth(a, b, x))
def gown(co): w = S1(1.05, .22, co.z) * .85; return {'hem': w, 'hips': 1 - w}
def torso_bone(c): k = S1(1.45, 1.25, c.z); h = S1(1.22, 1.10, c.z); return {'spine': k * (1 - h), 'hips': k * h, 'chest': 1 - k}
def solid(o, t, off=-1): m = o.modifiers.new('t', 'SOLIDIFY'); m.thickness = t; m.offset = off; return apply(o)
def coloured(o, fn, kind, bone, ratio=1, **kw):
    from duchess_hair import slim_keep, finish
    cs = [fn(v.co) for v in o.data.vertices]; return finish(slim_keep(o, cs, ratio), kind, bone, **kw)

# ---- Bust: neck, collarbones, shoulders --------------------------------------
def bust():
    c = Clay((-.27, -.20, 1.30), (.27, .17, 1.84), .0040)
    c.on(c.ell((0, .010, 1.42), (.160, .108, .20)), 0)
    c.on(c.cap((-.150, .018, 1.578), (.150, .018, 1.578), .048), .09)
    c.on(c.path([(0, .030, 1.56), (0, .022, 1.68), (0, .006, 1.83)], lambda t: .052 - .010 * math.sin(math.pi * min(1, t * 1.1))), .055)
    for s in (-1, 1):
        c.on(c.ell((s * .205, .010, 1.572), (.056, .055, .060)), .05)
        c.on(c.path([(s * .018, -.066, 1.590), (s * .075, -.074, 1.602), (s * .140, -.044, 1.618), (s * .185, -.010, 1.622)], .0085), .024)          # collarbone
        c.on(c.path([(s * .012, -.062, 1.592), (s * .030, -.030, 1.70), (s * .050, .030, 1.80)], lambda t: .0085 + .004 * t), .022)              # the cord of the neck
        c.press(c.path([(s * .03, -.07, 1.622), (s * .11, -.03, 1.640)], .006), .009, .020)
    c.press(c.ell((0, -.066, 1.606), (.004, .006, .008)), .009, .013)
    # Wax sliding from the shoulders
    for x, y0, z0, l in ((-.176, -.045, 1.60, .10), (-.150, -.072, 1.585, .07), (.168, -.050, 1.60, .085), (.12, -.088, 1.57, .05)):
        c.on(c.path([(x, y0, z0), (x * 1.02, y0 - .016, z0 - l * .5), (x * 1.02, y0 - .022, z0 - l)], lambda t: .0045 + .004 * t), .012)
    o = relax(c.mesh(), 1, .3)
    coloured(o, lambda p: lerp(WAX, (.72, .40, .24), .28 * math.exp(-((p.z - 1.60) / .03) ** 2) * (p.y < 0)), 'skin', lambda p: {'neck': S1(1.66, 1.76, p.z), 'chest': 1 - S1(1.66, 1.76, p.z)}, .18, wear=.2)
    add(ring(.0555, .0075, (0, .018, 1.712), (-.12, 0, 0), 40, 8), SILKD, 'cloth', 'neck')
    for dz in (-.010, .010): add(ring(.0565, .0024, (0, .018, 1.712 + dz), (-.12, 0, 0), 48, 6), GOLD, 'metal', 'neck')
    add(ball(.019, (0, -.040, 1.702), (.85, .40, 1.1), 20, 12), GOLD, 'metal', 'neck'); add(ball(.0145, (0, -.0455, 1.702), (.85, .40, 1.1), 20, 12), AMBER, 'glass', 'neck', emit=.5)
    for i in range(-4, 5): add(ball(.0052, (i * .0115, -.034 + .0011 * i * i * .55, 1.694 - .012 + .0008 * i * i), (1, 1, 1.5), 8, 6), PEARL, 'glass', 'neck')

# ---- Corset: boned silk over a wax body, laced in gold ------------------------
def shape_r(t, z):
    """The figure under the clothes: radius at an angle and height."""
    r = np.interp(z, [1.02, 1.08, 1.14, 1.20, 1.27, 1.34, 1.41, 1.47, 1.52, 1.56], [.190, .186, .166, .1465, .1420, .1560, .1800, .1920, .1890, .180])
    front = max(0, -math.sin(t)); b = .030 * math.exp(-((z - 1.468) / .055) ** 2) * front ** 1.2
    return r, b
def on_corset(t, z, out=0):
    r, b = shape_r(t, z); return Vector((math.cos(t) * (r * 1.05 + out), math.sin(t) * (r * .79 + b + out), z))
def corset():
    seg, rows = 176, 58; vs, fs = [], []
    top = lambda t: 1.500 + .030 * abs(math.cos(t)) ** 1.5 + .018 * math.exp(-((abs(math.cos(t)) - .42) / .22) ** 2) * (math.sin(t) < 0)
    bot = lambda t: 1.130 - .115 * math.exp(-((t - 1.5 * math.pi) / .30) ** 2) - .03 * math.exp(-((t - .5 * math.pi) / .5) ** 2) - .02 * math.cos(2 * t)
    for k in range(rows + 1):
        for i in range(seg):
            t = TAU * i / seg; z = bot(t) + (top(t) - bot(t)) * k / rows
            bone = math.cos(t * 22) ; e = .0050 + .0030 * max(0, bone) ** 1.6 + (.0035 * math.exp(-((k - rows) / 1.5) ** 2) + .0035 * math.exp(-(k / 1.5) ** 2))
            e += .0016 * math.sin(k * 1.1 + 3 * math.sin(t * 6)) * S1(1.30, 1.20, z)    # strain at the waist
            vs.append(on_corset(t, z, e))
    for k in range(rows):
        for i in range(seg): j = (i + 1) % seg; fs.append((k * seg + i, k * seg + j, (k + 1) * seg + j, (k + 1) * seg + i))
    o = slim(solid(obj(vs, fs), .008), .5)
    def silk(p):
        t = math.atan2(p.y, p.x); d = abs(((t + HALF + math.pi) % TAU) - math.pi)
        st = S1(.30 + .22 * (p.z - 1.2), .26 + .22 * (p.z - 1.2), d)
        dam = .85 * (.5 - .5 * math.cos(t * 22)) ** 2
        return lerp(lerp(SILK, SILKD, .75 * dam), lerp((.70, .56, .36), (.42, .26, .10), dam), st)
    add(o, silk, 'cloth', torso_bone, smooth=70, vary=.05, wear=.9)
    edge = lambda f, out, r, n=120: add(tube([on_corset(TAU * i / n, f(TAU * i / n), out) for i in range(n + 1)], r, 8, cap=False), GOLD, 'metal', torso_bone)
    edge(top, .010, .0048); edge(bot, .011, .0058); edge(lambda t: top(t) - .017, .0095, .0022)
    # Pearls along the neckline, and the picot of melted wax above it
    for i in range(58): t = TAU * i / 58; add(ball(.0056, on_corset(t, top(t) + .0085, .008), seg=8, rings=6), PEARL, 'glass', torso_bone)
    # Stomacher: a gilded border, lacing drawn tight, and enamelled busks
    for s in (-1, 1):
        add(tube([on_corset(1.5 * math.pi + s * (.28 + .22 * (z - 1.2)) * (1 - S1(1.12, 1.03, z)), z, .0125) for z in np.linspace(1.024, 1.488, 26)], .0042, 8), GOLD, 'metal', torso_bone)
    zs = np.linspace(1.13, 1.470, 11); wd = lambda z: (.24 + .22 * (z - 1.2)) * (1 - S1(1.12, 1.03, z)) * .92
    for i, z in enumerate(zs):
        for s in (-1, 1):
            add(ring(.0062, .0022, on_corset(1.5 * math.pi + s * wd(z), z, .013), (HALF, 0, 0), 14, 6), GOLD, 'metal', torso_bone)
            if i < len(zs) - 1: z2 = zs[i + 1]; add(tube([on_corset(1.5 * math.pi + s * (wd(z) + (-wd(z2) - wd(z)) * u), z + (z2 - z) * u, .0135 + .004 * math.sin(math.pi * u) + .001 * s) for u in np.linspace(0, 1, 8)], .0026, 6), (.45, .02, .03), 'cloth', torso_bone)
    p = on_corset(1.5 * math.pi, 1.478, .018)
    add(ball(.021, p, (1, .45, 1.25), 20, 12), GOLD, 'metal', 'chest'); add(ball(.0155, p + Vector((0, -.006, 0)), (1, .5, 1.25), 18, 12), AMBER, 'glass', 'chest', emit=.55)
    for a in range(-3, 4):
        q = p + Vector((math.sin(a * .42) * .030, -.001, -math.cos(a * .42) * .036)); add(ball(.0050, q, (1, .8, 1.5), 8, 6), PEARL, 'glass', 'chest')
    # Shoulder straps of rolled silk
    for s in (-1, 1): add(tube(curve([(s * .125, -.095, 1.480), (s * .178, -.055, 1.585), (s * .180, .02, 1.630), (s * .15, .085, 1.58), (s * .125, .105, 1.47)], 7), .0105, 10), SILK, 'cloth', 'chest')

# ---- Standing collar of wired lace --------------------------------------------
def collar():
    n, m = 26, 11
    def at(a, u, out=0):
        """a: -1..1 round the back; u: 0 at the neck, 1 at the edge."""
        th = HALF + a * 2.02; pl = math.cos(a * n * math.pi) * .5 + .5
        r = .075 + .285 * u ** 1.05; back = math.cos(a * 1.55)
        z = 1.572 + .055 * back + (.365 * back ** .8 + .035) * u ** .92 + (.030 * u * pl * u)
        return Vector((math.cos(th) * r * 1.02 + 0, .030 + math.sin(th) * r * (.80 - .10 * u) + .10 * u * u * back, z)) + Vector((math.cos(th), math.sin(th) * .8, -.2)) * (.022 * u * (pl - .5) + out)
    cols = n * 8; vs, fs = [], []
    for i in range(cols + 1):
        for k in range(m + 1): vs.append(at(-1 + 2 * i / cols, k / m))
    for i in range(cols):
        for k in range(m):
            # Lace: open lozenges between the ribs
            f, u = (i % 8) / 7, k / m
            if k in (4, 5, 8) and 2 <= i % 8 <= 5 and not (k == 8 and i % 8 in (2, 5)): continue
            b = i * (m + 1) + k; fs.append((b, b + 1, b + m + 2, b + m + 1))
    add(solid(obj(vs, fs), .0032, 0), lambda p: lerp((.62, .47, .27), (.36, .17, .06), S1(1.92, 1.62, p.z) * .7), 'cloth', 'chest', smooth=50, wear=1)
    for i in range(n + 1):
        a = -1 + 2 * i / n
        add(tube([at(a, u, .003) for u in np.linspace(0, 1.0, 9)], lambda t: .0032 - .0012 * t, 6), GOLD, 'metal', 'chest')
        e = at(a, 1.0); d = (at(a, 1.0) - at(a, .9)).normalized(); add(ball(.0068, e + d * .008, seg=10, rings=8), PEARL if i % 2 else GOLD, 'glass' if i % 2 else 'metal', 'chest')
        if i < n:
            am = a + 1 / n
            for w, off in ((.78, .0), (.45, .0)):
                pts = [at(a + (2 / n) * (.5 + w * .5 * math.cos(q)), 1.0 + .115 * w * math.sin(q) / 1.0) for q in np.linspace(0, math.pi, 11)]
                add(tube(pts, .0024, 5), (.86, .77, .60), 'cloth', 'chest')
            for u0 in (.42, .74): add(tube([at(a + (2 / n) * (.5 + .34 * math.cos(q)), u0 + .11 * math.sin(q), .002) for q in np.linspace(0, TAU, 13)], .0019, 5), (.86, .77, .60), 'cloth', 'chest')
    for u, r in ((1.0, .0036), (.62, .0026), (.02, .0048)): add(tube([at(a, u, .003) for a in np.linspace(-1, 1, n * 4 + 1)], r, 6), GOLD, 'metal', 'chest')

# ---- Arms ---------------------------------------------------------------------
def frame(o, d, up=(0, 0, 1)):
    """A matrix whose Y runs along d, Z as near `up` as it can be."""
    y = Vector(d).normalized(); z = (Vector(up) - y * y.dot(Vector(up))).normalized(); x = y.cross(z); M = Matrix.Identity(4)
    for i, a in enumerate((x, y, z)): M[0][i], M[1][i], M[2][i] = a
    M.translation = Vector(o); return M
Y2Z = Matrix.Rotation(-HALF, 4, 'X')   # things modelled up Z, laid along Y

def arm(s, S):
    A, F, H = Vector((s * .2, 0, 1.6)), Vector((s * .44, 0, 1.36)), Vector((s * .6, -.14, 1.14))
    up = frame(A, F - A, (0, -1, .3)) @ Y2Z; L = (F - A).length
    # Paned sleeve: silk straps over a puff of wax-coloured lawn
    puff = lambda z: .052 + .070 * math.sin(math.pi * min(1, max(0, (z + .035) / .235)) ** .85)
    inner = lathe([(puff(z) * .93, z) for z in np.linspace(-.03, .205, 30)], 96, lambda t, k, r, z: (r * (1 + .050 * abs(math.sin(t * 15 + 1.5 * math.sin(k * 5))) * math.sin(math.pi * k) + .02 * math.sin(k * 40 + 5 * math.sin(t * 3)) * math.sin(math.pi * k)), z), cap=False)
    inner.data.transform(up); add(inner, lambda p: (.80, .69, .50), 'cloth', 'arm' + S, smooth=80, wear=1)
    for i in range(11):
        a0 = TAU * i / 11; w = .185; vs, fs = [], []; R_ = 26; C = 6
        for k in range(R_ + 1):
            z = -.032 + .238 * k / R_; rr = puff(z) * 1.04 + .004
            for j in range(C + 1): u = j / C * 2 - 1; vs.append((math.cos(a0 + u * w) * (rr + .0045 * (1 - u * u)), math.sin(a0 + u * w) * (rr + .0045 * (1 - u * u)), z))
        for k in range(R_):
            for j in range(C): b = k * (C + 1) + j; fs.append((b, b + 1, b + C + 2, b + C + 1))
        o = solid(obj(vs, fs), .005); o.data.transform(up)
        add(o, lambda p: lerp(SILK, SILKD, .3), 'cloth', 'arm' + S, smooth=60, wear=1)
        for u in (-1, 1): t = tube([(math.cos(a0 + u * w) * (puff(z) * 1.04 + .0045), math.sin(a0 + u * w) * (puff(z) * 1.04 + .0045), z) for z in np.linspace(-.03, .204, 18)], .0021, 5); t.data.transform(up); add(t, GOLD, 'metal', 'arm' + S)
        bd = ball(.0066, (math.cos(a0 + TAU / 22) * (puff(.09) * 1.0 + .004), math.sin(a0 + TAU / 22) * (puff(.09) + .004), .09), seg=10, rings=8); bd.data.transform(up); add(bd, PEARL, 'glass', 'arm' + S)
    for z, r in ((-.034, .052), (.206, .056)):
        g = ring(r, .0068, (0, 0, z), seg=36); g.data.transform(up); add(g, GOLD, 'metal', 'arm' + S)
    # Epaulette wing: a scalloped shoulder roll
    for i in range(9):
        a = -1.25 + 2.5 * i / 8; w = ball(.021, (math.cos(a + math.pi * (s < 0) * 0) * .060, math.sin(a) * .060, -.040), (1, 1, .75), 14, 10); w.data.transform(up); add(w, SILK if i % 2 else (.80, .69, .50), 'cloth', 'arm' + S)
    # Tight lower sleeve with a row of buttons
    def limb(a, b, f, bone, col, kind, n=22, seg=40, fold=0):
        M = frame(a, b - a, (0, -1, .3)) @ Y2Z; l = (b - a).length
        o = lathe([(f(k / n), l * k / n) for k in range(n + 1)], seg, (lambda t, k, r, z: (r * (1 + fold * math.sin(k * 38 + 2.4 * math.sin(t + 1) + 1.2 * math.sin(t * 2)) * (.4 + .6 * abs(math.sin(k * math.pi)))), z)), cap=False)
        o.data.transform(M); add(o, col, kind, bone, smooth=80, wear=1); return M, l
    M, l = limb(A.lerp(F, .55), F, lambda k: .051 - .010 * k, 'arm' + S, SILKD, 'cloth', fold=.05)
    add(ball(.0412, F, seg=24, rings=16), SILKD, 'cloth', 'fore' + S)
    M, l = limb(F, F.lerp(H, .50), lambda k: .0412 - .003 * k, 'fore' + S, SILKD, 'cloth', fold=.045)
    for i in range(6): b = ball(.0052, (0, .0410 - .0006 * i, .012 + i * .022), seg=8, rings=6); b.data.transform(M); add(b, GOLD, 'metal', 'fore' + S)
    # Engageantes: three falls of lace, each running into wax
    C = F.lerp(H, .42); d = (H - F).normalized()
    for j, (r0, r1, le) in enumerate(((.040, .112, .150), (.041, .092, .108), (.042, .074, .070))):
        N = 11 + j * 2; seg = N * 12
        def f(t, k, r, z, j=j, N=N):
            sc = abs(math.sin(t * N / 2 + j)); dr = max(0, math.sin(t * 5 + j * 2.1 + s)) ** 6
            return r * (1 + .13 * k * math.cos(t * N * 2 + j)), z - k ** 3 * (.020 * sc + .055 * dr)
        o = lathe([(r0 + (r1 - r0) * (k / 14) ** 1.3, -le * k / 14) for k in range(15)], seg, f, cap=False); solid(o, .0032); slim(o, .5)
        place(o, C + d * (.012 * j)); shear = Vector((0, .03, 0)); warp(o, lambda c, j=j: c + Vector((d.x * .32, d.y * .32, 0)) * max(0, C.z - c.z))
        add(o, lambda p, z0=C.z, le=le: lerp((.88, .80, .64), (.62, .38, .17), S1(z0 - le * .55, z0 - le * 1.25, p.z)), 'cloth' if j else 'wax', 'fore' + S, smooth=60, wear=1)
    add(ring(.041, .0062, tuple(C + d * -.004), tuple(Vector((0, 0, 1)).rotation_difference(d).to_euler()), 32, 8), GOLD, 'metal', 'fore' + S)
    limb(F.lerp(H, .46), H, lambda k: .0345 - .0115 * k, 'fore' + S, WAX, 'skin', 14, 28)
    return H, d

def arms():
    for s, S in ((1, 'L'), (-1, 'R')):
        H, d = arm(s, S)
        if S == 'R':
            # Fist closed round the upright staff at STAFF: palm faces it, fingers wrap
            M = frame(H, Vector((-.10, -.95, .18)), (-1, .1, 0)); build_hand('grip', M, WAX, 'handR', mirror=True)
        else: build_hand('languid', frame(H, Vector((.42, -.75, -.42)), (.45, -.15, .85)), WAX, 'handL', mirror=False)
    if 1:   # rings and a bracelet
        H = Vector((.6, -.14, 1.14)); M = frame(H, Vector((.42, -.75, -.42)), (.45, -.15, .85))
        for x, y, r in ((.0095, .118, .0098), (-.0275, .098, .0085)): g = ring(r, .0021, (x, y, .001), (HALF, 0, 0), 20, 6); g.data.transform(M); add(g, GOLD, 'metal', 'handL')
        g = ball(.0068, (.0095, .118, .0115), (1, 1, .8), 12, 8); g.data.transform(M); add(g, AMBER, 'glass', 'handL', emit=.5)

# ---- Petticoat: wax that remembers being silk ---------------------------------
def drip(theta, seed, n):
    s = 0
    for i in range(n):
        a = TAU * (i + .33 * math.sin(i * 7.3 + seed)) / n; w = .055 + .03 * math.sin(i * 3.1 + seed); d = math.atan2(math.sin(theta - a), math.cos(theta - a))
        s = max(s, math.exp(-(d / w) ** 2) * (.35 + .65 * abs(math.sin(i * 5.7 + seed * 2))))
    return s
def pipes(t, n, seed=0, sharp=.62):
    """Organ-pipe folds: round crests, tight valleys, never quite even."""
    p = n * t + 1.1 * math.sin(2 * t + seed) + .8 * math.sin(5 * t + seed * 2); return abs(math.cos(p / 2)) ** sharp
def warm(p):
    k = S1(0, 1.1, p.z); return lerp((.50, .27, .11), (.70, .55, .35), .25 + .75 * k)
def train(t): return max(0, math.sin(t)) ** 3
def skirt_r(t, z):
    """The big shape: a bell, flatter in front, sweeping out behind."""
    k = max(0, min(1, (1.10 - z) / 1.06)); return (.165 + .555 * (1 - (1 - k) ** 1.9) * .80 + .16 * k ** 2.4) * (1 + .36 * train(t) * k ** .8 + .10 * math.exp(-((k - .16) / .16) ** 2) * max(0, math.sin(t)))
def petticoat():
    rows = 36; n = 30
    def main(t, k, r, z):
        g = min(1, .25 + k * 1.3); return (skirt_r(t, z) - .012) * (1 - .105 * g * (1 - pipes(t, n))), z
    o = slim(lathe([(1, .06 + 1.02 * k / rows) for k in range(rows + 1)], 420, lambda t, k, r, z: main(t, 1 - k, r, z), cap=False), .30); add(o, warm, 'wax', gown, smooth=75, vary=.06, wear=1.1)
    # Three flounces standing off it, their edges fluted like a pie crust and beginning to run
    for j, (top, bot, m, seed) in enumerate(((.265, .105, 74, 1.7), (.415, .245, 66, 3.1), (.555, .385, 58, 5.2))):
        rs = 16
        def f(t, k, r, z, top=top, m=m, seed=seed):
            base = skirt_r(t, z) - .006 + .008 * math.sin(math.pi * min(1, k * 3)); sw = 1.0 * m * t + .9 * math.sin(3 * t + seed); w = math.sin(sw)
            dr = drip(t, seed + 1, 19); fl = k ** 1.2
            return base + .044 * k ** 1.5 + .0235 * w * fl + .006 * math.sin(2 * sw + 1) * fl + .010 * dr * k ** 6, z - k ** 4 * (.012 * math.cos(sw) * .5 + .085 * dr ** 1.5) + .018 * math.sin(5 * t + seed)
        o = slim(solid(lathe([(1, top + (bot - top) * k / rs) for k in range(rs + 1)], m * 9, f, cap=False), .008), .30); add(o, warm, 'wax', gown, smooth=75, vary=.06, wear=1.2)
        pts = [Vector((math.cos(t) * r, math.sin(t) * r, top - .006 + .018 * math.sin(5 * t + seed))) for t in np.linspace(0, TAU, 181) for r in (skirt_r(t, top) + .004,)]
        add(tube(pts, .0065, 6, cap=False), GOLD, 'metal', gown)
        for t in np.linspace(0, TAU, 46): r = skirt_r(t, top) + .010; add(ball(.0085, (math.cos(t) * r, math.sin(t) * r, top - .006 + .018 * math.sin(5 * t + seed)), seg=8, rings=6), PEARL, 'glass', gown)
def slim_plain(o, r): return slim(o, r)

# ---- Overskirt: looped silk ----------------------------------------------------
KNOTS = [1.5 * math.pi + a for a in (.50, 1.18, 1.92, 2.62, math.pi + .52, math.pi + 1.22, math.pi + 1.96, TAU - .50)]  # where it is caught up
def swag(t):
    """Between which two knots an angle falls, and where, -1..1."""
    t = (t - KNOTS[0]) % TAU
    for a, b in zip(KNOTS, KNOTS[1:]):
        a, b = a - KNOTS[0], b - KNOTS[0]
        if a <= t <= b: return (t - a) / (b - a) * 2 - 1
    return None
def rim(t):
    u = swag(t); back = train(t); return .70 - .33 * back - (1 - abs(u or 0) ** 2.2) * (.215 + .06 * back)
def over(t, k, out=0):
    u = swag(t); z0 = 1.165; zr = rim(t); z = z0 + (zr - z0) * k; back = train(t)
    catch = 1 - (1 - abs(u)) * 1.0; catch = max(0, catch) ** 5
    hang = 1 - abs(u) ** 2; q = k - .34 * (1 - hang) * k
    fold = math.sin((k * (1.0 + .0 * hang) + .30 * abs(u) ** 1.7) * 23 + 1.2 * math.sin(3 * t)) * S1(.12, .5, k)          # chains of hanging folds
    pleat = pipes(t, 46, 2) * (1 - S1(.05, .55, k))                                                # gathers off the waist
    puff = .085 * math.sin(math.pi * min(1, k * .98)) ** .8 * (1 - .45 * catch) + .030 * k * hang
    r = skirt_r(t, z) + .012 + puff + .024 * math.copysign(abs(fold) ** .75, fold) * (.30 + .70 * hang) * (1 - .6 * S1(.9, 1, k)) + 0.018 * pleat - .050 * catch * k + out
    r -= .030 * max(0, k - .93) / .07 * hang                                                       # rolls under at the rim
    return Vector((math.cos(t) * r, math.sin(t) * r, z))
def overskirt():
    a0, a1 = KNOTS[0], KNOTS[-1]; seg, rows = 520, 46; vs, fs = [], []
    for k in range(rows + 1):
        for i in range(seg + 1): vs.append(over(a0 + (a1 - a0) * i / seg, k / rows))
    for k in range(rows):
        for i in range(seg): b = k * (seg + 1) + i; fs.append((b, b + seg + 1, b + seg + 2, b + 1))
    o = slim_plain(solid(obj(vs, fs), .009), .24)
    def damask(p):
        t = math.atan2(p.y, p.x); m = math.cos(t * 17) * math.cos(p.z * 42 + math.pi * (int(math.floor(t * 17 / math.pi + .5)) % 2)); u = swag(t); k = 0 if u is None else (p.z - rim(t))
        c = lerp(SILK, SILKD, S1(.15, .5, m) * .55); return lerp(c, (.50, .30, .08), .8 * S1(.052, .044, k) * S1(.026, .032, k))
    add(o, damask, 'cloth', gown, smooth=70, vary=.05, wear=1.2)
    # Gilt edging, then a bullion fringe
    ts = np.linspace(a0, a1, 260); add(tube([over(t, 1, .004) for t in ts], .0088, 7), GOLD, 'metal', gown); add(tube([over(t, .945, .008) for t in ts], .0040, 6), GOLD, 'metal', gown)
    for t in np.linspace(a0 + .02, a1 - .02, 150): p = over(t, 1, .002); add(tube([p, p + Vector((0, 0, -.022)), p + Vector((math.cos(t) * .003, math.sin(t) * .003, -.046))], lambda k: .0032 + .0022 * k, 5), (.70, .40, .10), 'metal', gown)
    for t in (a0, a1): add(tube([over(t, k, .004) for k in np.linspace(0, 1, 24)], .0088, 7), GOLD, 'metal', gown)
    # A bow and tassel at every knot
    for t in KNOTS:
        p = over(t, .985, .020); n = Vector((math.cos(t), math.sin(t), 0)); sd = Vector((-n.y, n.x, 0))
        M = Matrix((( *(sd.x, n.x, 0), p.x), (*(sd.y, n.y, 0), p.y), (*(sd.z, 0, 1), p.z), (0, 0, 0, 1)))
        P = lambda o: (o.data.transform(M), o)[1]
        CR = (.44, .018, .030)
        for s in (-1, 1):
            def c_(u): q = u * TAU; return Vector((s * (.058 - .058 * math.cos(q)), .020 + .020 * math.sin(q), .012 + .010 * (1 - math.cos(q))))
            vs, fs = [], []
            for i in range(29):
                u = i / 28; c = c_(u); h = .010 + .026 * math.sin(u * math.pi) ** .8
                for j in range(5): v = j / 2 - 1; vs.append(c + Vector((s * -.010 * v * v * math.sin(u * math.pi), .004 * math.cos(v * 5) * (1 - math.sin(u * math.pi) * .4), v * h)))
                if i: q = i * 5; fs += [(q - 5 + j, q - 4 + j, q + 1 + j, q + j) for j in range(4)]
            add(P(solid(obj(vs, fs), .0045, 0)), CR, 'cloth', gown, smooth=70, wear=1.2)
            vs, fs = [], []
            for i in range(17):
                u = i / 16; c = Vector((s * (.012 + .062 * u + .010 * math.sin(u * 7)), .020 + .014 * math.sin(u * 8 + s), -.012 - .19 * u)); h = .012 + .020 * u
                for j in range(5): v = j / 2 - 1; vs.append(c + Vector((v * h, .005 * math.cos(v * 4 + u * 5), .022 * abs(v) * (u > .97) * -1 + .3 * h * v * s * -1)))
                if i: q = i * 5; fs += [(q - 5 + j, q - 4 + j, q + 1 + j, q + j) for j in range(4)]
            add(P(solid(obj(vs, fs), .0040, 0)), CR, 'cloth', gown, smooth=70, wear=1.2)
        add(P(ball(.021, (0, .026, 0), (1, .7, 1), 16, 12)), GOLD, 'metal', gown); add(P(ball(.013, (0, .038, 0), (1, .7, 1), 14, 10)), AMBER, 'glass', gown, emit=.5)
def band(center, half, n):
    """A ribbon: strip along `center(u)`, spread by `half(u)`."""
    vs, fs = [], []
    for i in range(n + 1): c, h = center(i / n), half(i / n); vs += [c - h, c, c + h]
    for i in range(n): b = i * 3; fs += [(b, b + 1, b + 4, b + 3), (b + 1, b + 2, b + 5, b + 4)]
    return vs, fs

# ---- Hem: where the gown gives up being a gown ---------------------------------
STUBS = [(3.75, .84, .13, .034), (3.95, .90, .07, .030), (5.45, .86, .10, .036), (5.72, .93, .16, .030), (.35, .98, .09, .034), (1.2, 1.16, .12, .036), (2.6, .98, .15, .032), (2.8, 1.05, .06, .038)]
def hem():
    c = Clay((-1.12, -1.00, -.012), (1.12, 1.34, .235), .0098); rnd = random.Random(5)
    th = np.arctan2(c.y, c.x); rad = np.sqrt(c.x ** 2 + c.y ** 2); tr = np.maximum(0, np.sin(th)) ** 3
    base = (.165 + .555 * .80 + .16) * (1 + .36 * tr)
    edge = base * (1.10 + .055 * np.sin(3 * th + 1) + .035 * np.sin(7 * th + .5) + .022 * np.sin(13 * th))
    q = rad - edge; h = .028 + .030 * np.exp(-((q + .16) / .11) ** 2)
    c.d = np.broadcast_to(np.where(q < 0, c.z - h, np.sqrt(np.maximum(q, 0) ** 2 + np.maximum(c.z - .004, 0) ** 2) - .010), c.d.shape).astype(np.float32).copy()
    c.d = smin(c.d, np.sqrt(np.maximum(q + .02, 0) ** 2 + (c.z / 1.0) ** 2) - .026, .03)
    # Tongues of wax reaching across the floor, and beads thrown further
    for i in range(17):
        a = i * TAU / 17 + rnd.uniform(-.12, .12); e = (.765 * (1 + .36 * max(0, math.sin(a)) ** 3)); l = rnd.uniform(.06, .17); p = lambda r: (math.cos(a) * r, math.sin(a) * r, .010)
        c.on(c.path([p(e), p(e + l * .6), p(e + l)], lambda t: .030 - .010 * t), .05); c.on(c.ell(p(e + l), (.034, .034, .024)), .03)
    # Runs coming down off the folds
    for i in range(46):
        a = i * TAU / 46 + rnd.uniform(-.04, .04); e = .725 * (1 + .36 * max(0, math.sin(a)) ** 3); z = rnd.uniform(.10, .22)
        c.on(c.path([(math.cos(a) * (e - .03), math.sin(a) * (e - .03), z), (math.cos(a) * (e + .004), math.sin(a) * (e + .004), z * .5), (math.cos(a) * (e + .040), math.sin(a) * (e + .040), .02)], lambda t: .012 + .012 * t), .035)
    for a, r, h_, w in STUBS: c.on(c.ell((math.cos(a) * r, math.sin(a) * r, .030), (w * 1.9, w * 1.9, .030)), .04)
    c.d = np.maximum(c.d, -(c.z + .002))
    o = relax(c.mesh(), 2, .4)
    coloured(o, lambda p: lerp((.44, .235, .095), (.80, .62, .38), S1(.0, .075, p.z) * .8 + .2 * S1(.6, 1.0, math.hypot(p.x, p.y))), 'wax', lambda p: {'root': 1 - .5 * S1(.05, .2, p.z), 'hem': .5 * S1(.05, .2, p.z)}, .20, wear=1)
    for a, r, h_, w in STUBS:
        x, y = math.cos(a) * r, math.sin(a) * r
        o = place(lathe([(w * 1.05, 0), (w * .94, h_ * .4), (w * .92, h_ * .85), (w, h_ * .97), (w * .85, h_), (w * .5, h_ * .95), (.0001, h_ * .92)], 22, lambda t, k, rr, z: (rr + .005 * max(0, math.cos(3 * t + a)) ** 3, z - .012 * max(0, math.cos(3 * t + a)) ** 3 * (k > .6)), cap=False), (x, y, .025))
        add(o, lambda p, zz=.025 + h_ * .5: (.95, .68, .36) if p.z > zz else (.82, .66, .43), 'wax', 'root', emit=.10, smooth=70)
        add(tube([(x, y, .02 + h_ * .92), (x + .003, y, .05 + h_)], .003, 5), SOOT, 'iron', 'root')
        for k, col, e in ((1, (1, .30, .035), .6), (.55, (1, .74, .30), 1)): add(place(lathe([(.0125 * k * (math.sin(math.pi * min(1, t ** .6)) ** .85 + .002), .062 * t * (.72 + .28 * k)) for t in np.linspace(0, 1, 11)], 12, cap=False), (x, y, .038 + h_)), col, 'flame', 'root', emit=e, smooth=180, vary=0, wear=0)
    # Lost things set in it: pearls, a key
    for i in range(26): a = rnd.uniform(3.4, 6.1); r = rnd.uniform(.80, .92); add(ball(rnd.uniform(.006, .011), (math.cos(a) * r, math.sin(a) * r, .038), seg=8, rings=6), PEARL, 'glass', 'root')
    K = Matrix.Translation((-.20, -.835, .046)) @ Matrix.Rotation(.7, 4, 'Z')
    for o in (ring(.022, .0055, (0, 0, 0), seg=20, sides=6), tube([(.022, 0, 0), (.095, 0, .002)], .0050, 6), box((.010, .022, .007), (.088, .012, .002)), box((.008, .016, .007), (.070, .010, .002))): o.data.transform(K); add(o, GOLD, 'metal', 'root')

# ---- Snuffer staff --------------------------------------------------------------
STAFF = (-.612, -.262)
def staff():
    x, y = STAFF; B = 'handR'; T = lambda o: place(o, (x, y, 0)); ap = lambda o, c=GOLD, k='metal', **kw: add(T(o), c, k, B, **kw)
    ap(lathe([(.0125, z) for z in np.linspace(.14, 2.02, 90)], 16, lambda t, k, r, z: (r * (1 + .16 * math.cos(3 * t - z * 34)), z), cap=False), IRON, 'iron', smooth=60)
    for z in (.16, .60, 1.00, 1.30, 1.70, 1.98):
        ap(lathe([(.013, z - .030), (.020, z - .022), (.017, z - .012), (.026, z), (.017, z + .012), (.020, z + .022), (.013, z + .030)], 20))
        for i in range(6): a = TAU * i / 6; ap(ball(.0048, (math.cos(a) * .026, math.sin(a) * .026, z), seg=8, rings=6), AMBER if z in (1.30, 1.98) else GOLD, 'glass' if z in (1.30, 1.98) else 'metal')
    ap(lathe([(.0001, .02), (.007, .06), (.018, .115), (.013, .14)], 12))
    # Head: spear-leaf, crook, and the bell
    leaf = obj([(0, 0, 2.03), (.034, 0, 2.11), (.026, 0, 2.20), (0, 0, 2.40), (-.026, 0, 2.20), (-.034, 0, 2.11), (0, .010, 2.13), (0, -.010, 2.13)], [(0, 1, 7), (1, 2, 7), (2, 3, 7), (3, 4, 7), (4, 5, 7), (5, 0, 7), (1, 0, 6), (2, 1, 6), (3, 2, 6), (4, 3, 6), (5, 4, 6), (0, 5, 6)]); ap(leaf, (.62, .58, .50), smooth=20, wear=1.4)
    # A crescent blade opposite the bell: she trims wicks with it
    vs, fs = [], []
    for i in range(29):
        u = i / 28; a = -1.15 + 2.3 * u; w = .052 * math.sin(math.pi * u) ** .7 + .002; o_ = Vector((.075 + .105 * math.cos(a) - .055, 0, 1.985 + .150 * math.sin(a))); n = Vector((math.cos(a), 0, math.sin(a)))
        vs += [o_ - n * w, o_ - n * w * .45 + Vector((0, .0065, 0)), o_, o_ - n * w * .45 - Vector((0, .0065, 0))]
        if i: b = i * 4; fs += [(b - 4 + j, b - 4 + (j + 1) % 4, b + (j + 1) % 4, b + j) for j in range(4)]
    cr = obj(vs, fs); cr.data.flip_normals(); ap(cr, (.60, .56, .48), smooth=25, wear=1.6)
    for z in (1.93, 2.04): ap(tube([(.010, 0, z), (.080, 0, z + (z - 1.985) * .4)], .0065, 8))
    crook = curve([(0, 0, 1.99), (-.035, 0, 2.10), (-.120, 0, 2.185), (-.215, 0, 2.165), (-.255, 0, 2.085), (-.250, 0, 2.03)], 8); ap(tube(crook, lambda t: .0115 - .004 * t, 10))
    for p0, R0, turn, sg in (((-.085, 0, 2.085), .046, 1.9, 1), ((-.185, 0, 2.115), .032, 1.7, -1)):
        ap(tube([(p0[0] + sg * math.cos(q) * R0 * (1 - q / 12), 0, p0[2] + math.sin(q) * R0 * (1 - q / 12)) for q in np.linspace(0, turn * TAU, 44)], .0048, 6)); ap(ball(.009, p0, seg=10, rings=8))
    bx = -.250
    ap(place(lathe([(.108, -.205), (.112, -.196), (.100, -.180), (.088, -.140), (.074, -.085), (.052, -.040), (.030, -.015), (.018, 0), (.022, .010), (.012, .022), (.0001, .026)], 48, lambda t, k, r, z: (r * (1 + (.045 * abs(math.cos(6 * t)) - .02) * (.1 < k < .75)), z - .010 * abs(math.sin(6 * t)) * (k < .08)), cap=False), (bx, 0, 2.03)), BRASS, smooth=50, wear=1.3)
    for z, r in ((-.196, .113), (-.140, .0915), (-.085, .078)): ap(ring(r, .0044, (bx, 0, 2.03 + z), seg=48, sides=6))
    ap(place(lathe([(.098, -.198), (.066, -.085), (.0001, -.030)], 28, cap=False), (bx, 0, 2.03)), (.95, .30, .05), 'glow', emit=.35)
    for i in range(12): a = TAU * i / 12; ap(ball(.0075, (bx + math.cos(a) * .111, math.sin(a) * .111, 1.818), (1, 1, 1.5), 8, 6), AMBER, 'glass', emit=.35)

PIECES = dict(bust=bust, corset=corset, collar=collar, arms=arms, petticoat=petticoat, overskirt=overskirt, hem=hem, staff=staff)
VIEWS = dict(
    bodice=(('bust', 'corset', 'collar', 'arms'), [(0, .15, 2.4), (-40, .2, 2.4), (180, .2, 2.4)], (0, 0, 1.45)),
    skirt=(('petticoat', 'overskirt', 'hem'), [(0, .7, 5.6), (-60, .7, 5.6), (180, .7, 5.6)], (0, .1, .52)),
    staff=(('staff',), [(0, .1, 1.7), (-40, .1, 1.7), (0, .1, 1.7)], (-.65, -.26, 2.02)))
if __name__ == '__main__':
    for name, (ps, v, aim) in VIEWS.items():
        if os.environ.get('ONLY', name) != name: continue
        reset(); [PIECES[p]() for p in ps]; import lib; print('ASSET', name, sum(len(o.data.vertices) for o in lib._parts)); preview(name, v, aim=aim, key=1.0)
