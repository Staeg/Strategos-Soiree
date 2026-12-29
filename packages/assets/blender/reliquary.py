"""The Brass Reliquary: a saint who was also ordnance. Piece by piece: wheels, carriage, casket, mortar with its choir, shrine, saint."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sculpt import *
import lib
from sculpt_hand import build_hand
from duchess_hair import slim_keep, finish
from duchess_body import frame, Y2Z, solid, S1
import duchess_head as DH
import random

B, D, OAK, IVORY_, PEARL = (.40, .185, .060), (.17, .075, .032), (.055, .026, .014), (.62, .52, .36), hexc(0xf3e6cf)
CLOTH, CLOTHD = (.018, .185, .172), (.008, .075, .072)
AXLE, Y, Z, HALF = .62, .30, 1.06, math.pi / 2
def turned(prof, a, seg=14, shape=None): o = lathe(prof, seg, shape); o.data.transform(Matrix.Rotation(a, 4, 'Z') @ Matrix.Rotation(HALF, 4, 'Y')); return o

def arch(w, h, n=12):
    """A pointed arch from left springing to right, half-width w and height h, in x and z."""
    half = [(w * math.cos(HALF * i / n) ** .8 if i < n else 0, h * math.sin(HALF * i / n) ** 1.25) for i in range(n + 1)]
    return [(-x, z) for x, z in half] + [(x, z) for x, z in reversed(half[:-1])]

# ---- Wheels: rose windows that roll -------------------------------------------
def wheels():
    for s in (-1, 1):
        x = s * .625
        def W(o, *a, **k): return add(place(o, (x, 0, AXLE), (0, HALF, 0)), *a, bone='hem', **k)
        W(lathe([(.578, -.052), (.606, -.058), (.622, -.050), (.625, 0), (.622, .050), (.606, .058), (.578, .052), (.578, -.052)], 96, cap=False), IRON, 'iron', smooth=30, wear=1.4)
        W(lathe([(.492, -.030), (.500, -.044), (.520, -.040), (.545, -.046), (.572, -.050), (.580, -.044), (.580, .044), (.572, .050), (.545, .046), (.520, .040), (.500, .044), (.492, .030), (.492, -.030)], 96, cap=False), B, 'metal', smooth=30, wear=1)
        for i in range(24):    # strakes bolted across the tyre
            a = TAU * i / 24; o = box((.022, .040, .122), (0, 0, 0), bevel=.006); o.data.transform(Matrix.Rotation(a, 4, 'Z') @ Matrix.Translation((.620, 0, 0))); W(o, IRON, 'iron', wear=1.6)
        hub = [(.0001, -.150), (.030, -.150), (.040, -.138), (.036, -.126), (.058, -.112), (.088, -.100), (.112, -.076), (.104, -.060), (.128, -.046), (.132, 0), (.128, .046), (.104, .060), (.112, .076), (.088, .100), (.058, .112), (.036, .126), (.040, .138), (.030, .150), (.0001, .150)]
        W(lathe(hub, 40, lambda t, k, r, z: (r * (1 + .06 * abs(math.cos(6 * t)) * (.05 < r < .115)), z), cap=False), B, 'metal', wear=1.2)
        for i in range(12):
            a = TAU * i / 12
            W(turned([(.030, .115), (.034, .150), (.022, .165), (.030, .180), (.019, .200), (.024, .300), (.019, .395), (.030, .412), (.022, .428), (.036, .455), (.036, .498)], a, 12, lambda t, k, r, z: (r * (1 + .10 * math.cos(3 * t + z * 60) * (.2 < z < .395)), z)), D if i % 2 else B, 'metal', wear=1.2)
            for sd in (-1, 1):  # tracery: pointed arches springing from spoke to spoke, a trefoil in each
                m = a + TAU / 24; pts = []
                for px, pz in arch(.118, .125, 8): r = .340 + pz; q = m + math.atan2(px * (1 + pz * .9), .455); pts.append((math.cos(q) * r, math.sin(q) * r, sd * .018))
                W(tube(pts, .0095, 6), GOLD, 'metal', wear=1)
                for j in range(3): b = m + (j - 1) * .085; rr = .455 if j == 1 else .425; W(ring(.0165, .0055, (math.cos(b) * rr * 1.0, math.sin(b) * rr, sd * .018), seg=14, sides=5), GOLD, 'metal')
                W(ball(.012, (math.cos(a + TAU / 24) * .535, math.sin(a + TAU / 24) * .535, sd * .045), seg=8, rings=6), (.40, .02, .03), 'glass', emit=.12); W(ball(.0145, (math.cos(a) * .535, math.sin(a) * .535, sd * .045), (1, 1, .7), 8, 6), GOLD, 'metal')
    add(cyl(.045, .045, 1.24, (-.62, 0, AXLE), (0, HALF, 0), 16), IRON, 'iron', 'hem')

# ---- Carriage: black oak cheeks, blind arcading, a trail that ends in a scroll ----
def carriage():
    prof = [(-.60, .34), (-.30, .27), (.40, .215), (.95, .085), (1.03, .10), (1.05, .17), (.98, .215), (.70, .36), (.56, .56), (.30, .66), (.16, .84), (-.12, .92), (-.36, .80), (-.56, .66), (-.64, .50)]
    P = curve([(0, y, z) for y, z in prof] + [(0, *prof[0])], 4)[:-1]
    for s in (-1, 1):
        k = len(P); vs = [(s * .355, p.y, p.z) for p in P] + [(s * .462, p.y, p.z) for p in P]; f = [tuple(range(k)), tuple(range(2 * k - 1, k - 1, -1))] + [(i, i + k, (i + 1) % k + k, (i + 1) % k) for i in range(k)]
        if s > 0: f = [tuple(reversed(q)) for q in f]
        c = obj(vs, f); m = c.modifiers.new('b', 'BEVEL'); m.width = .014; m.segments = 2; m.limit_method = 'ANGLE'; apply(c); add(c, OAK, 'iron', wear=2, smooth=35)
        cen = Vector((0, .05, .50)); ins = lambda p, q: Vector((s * .468, cen.y + (p.y - cen.y) * q, cen.z + (p.z - cen.z) * q))
        for q, r in ((.985, .0105), (.90, .0055)): add(tube([ins(p, q) for p in P] + [ins(P[0], q)], r, 6), GOLD, 'metal', wear=1)
        for i, y in enumerate(np.linspace(-.46, .44, 9)):   # arcade
            top = float(np.interp(y, [-.5, -.36, -.1, .16, .3, .5], [.60, .70, .80, .72, .58, .47])); lo = float(np.interp(y, [-.6, .4], [.36, .285])) + .02; h = top - lo
            pts = [(s * .468, y - .043, lo)] + [(s * .470, y + ax, lo + h - .10 + az) for ax, az in arch(.043, .07, 6)] + [(s * .468, y + .043, lo)]
            add(tube(pts, .0062, 6), GOLD, 'metal', wear=1); add(ball(.0105, (s * .470, y - .043 , lo), seg=8, rings=6), GOLD, 'metal')
            if i % 2 == 0: add(ball(.018, (s * .466, y, lo + h - .115), (.45, 1, 1.4), 10, 8), (.42, .02, .03), 'glass', emit=.18)
        for q in ((.985, .14, .055),): add(tube([(s * .41, q[0] + .075 * (1 - t / 13) * math.cos(t) + .02, q[1] + .075 * (1 - t / 13) * math.sin(t) + .02) for t in np.linspace(-1.2, 11, 50)], .017, 8), GOLD, 'metal', wear=1)
        for y, z in ((-.62, .50), (-.45, .75), (.16, .85), (.60, .52)): add(place(ball(.020, seg=10, rings=8), (s * .468, y * .96, z * .97), scale=(.6, 1, 1)), GOLD, 'metal')
    for y, z in ((.8, .16), (.42, .42), (-.44, .46)): add(tube([(x, y, z) for x in np.linspace(-.37, .37, 9)], lambda t: .030 + .010 * math.cos(t * TAU * 2), 12), D, 'metal')
    # Casket slung under the muzzle: somebody's bones, lit
    cx, cy, cz, w, d, h = 0, -.60, .47, .52, .17, .20
    for sx in (-1, 1):
        for sy in (-1, 1): add(tube([(cx + sx * w / 2, cy + sy * d / 2, cz - h / 2), (cx + sx * w / 2, cy + sy * d / 2, cz + h / 2 + .03)], .0125, 8), GOLD, 'metal'); add(ball(.019, (cx + sx * w / 2, cy + sy * d / 2, cz + h / 2 + .045), (1, 1, 1.4), 10, 8), GOLD, 'metal')
    for zz in (cz - h / 2, cz + h / 2): add(box((w + .03, d + .03, .022), (cx, cy, zz), bevel=.006), B, 'metal', wear=1.2)
    add(box((w - .02, d - .10, h - .03), (cx, cy + .045, cz)), (.75, .26, .05), 'glow', emit=.22)
    for i in range(6):
        x = cx - .205 + i * .082; add(tube([(x + ax, cy - d / 2, cz - h / 2 + .012 + az) for ax, az in [(-.036, 0), (-.036, .09)] + [(a, b + .10) for a, b in arch(.036, .06, 5)] + [(.036, .09), (.036, 0)]], .0055, 6), GOLD, 'metal')
        for j in range(2):
            q = random.Random(i * 5 + j); p0 = Vector((x + q.uniform(-.02, .02), cy - .045, cz - .075 + j * .02)); p1 = p0 + Vector((q.uniform(-.035, .035), .01, .135)); add(tube([p0, p0.lerp(p1, .5), p1], lambda t: .0075 + .006 * abs(2 * t - 1) ** 3, 8), IVORY_, 'skin')
            for p in (p0, p1): add(ball(.0125, p, (1.2, .9, .9), 8, 6), IVORY_, 'skin')

# ---- The mortar: a bell cast mouth-up, with a choir round it -------------------
MUZ = Matrix.Translation((0, -.08, .80)) @ Matrix.Rotation(math.radians(52), 4, 'X')
def chorister():
    """One singing face, cast in bronze: round, hollow-eyed, mouth open."""
    c = Clay((-.56, -.52, -.66), (.56, .50, .72), .022)
    c.on(c.ell((0, 0, .02), (.34, .33, .44)), 0); c.on(c.ell((0, -.17, -.24), (.20, .16, .20)), .12)
    for s in (-1, 1):
        c.on(c.ell((s * .17, -.22, -.08), (.09, .08, .07)), .08); c.cut(c.ell((s * .125, -.345, .055), (.075, .06, .042), R(0, s * -12, 0)), .05)
        c.on(c.path([(s * .04, -.31, .13), (s * .13, -.30, .165), (s * .24, -.20, .12)], .026), .04); c.on(c.ell((s * .125, -.275, .045), (.055, .04, .035)), .02)
    c.on(c.path([(0, -.31, .10), (0, -.38, -.08)], lambda t: .025 + .025 * t), .04); c.on(c.ell((0, -.30, -.27), (.105, .07, .125)), .03); c.cut(c.ell((0, -.36, -.275), (.062, .12, .088)), .025)
    th = np.arctan2(c.x, -c.y); hair = np.abs(c.ell((0, .05, .08), (.40, .33, .50))) - .035 - .012 * np.cos(th * 22); c.on(-smin(-hair, c.ell((0, -.40, -.06), (.30, .40, .40)), .03), .02)
    for i in range(9):  # curls
        a = -1.9 + 3.8 * i / 8; c.on(c.ell((math.sin(a) * .36, -.10, .10 + math.cos(a) * .36), (.085, .08, .085)), .03)
    return slim(relax(c.mesh(), 1, .3), .30)
def cannon():
    def M(o, *a, **k): k.setdefault('bone', 'prop'); o.data.transform(MUZ); return add(o, *a, **k)
    prof = [(.0001, -.40), (.030, -.395), (.045, -.370), (.030, -.345), (.060, -.330), (.14, -.325), (.25, -.27), (.305, -.18), (.318, -.06), (.300, .02), (.282, .08), (.278, .30), (.270, .46), (.278, .54), (.300, .62), (.338, .70), (.372, .77), (.385, .81), (.372, .835), (.330, .835), (.285, .80), (.245, .72), (.225, .58), (.215, .40), (.18, .20), (.0001, .15)]
    M(lathe(prof, 96, cap=False), B, 'metal', smooth=35, wear=1.3)
    for z, r, t in ((-.20, .305, .014), (-.03, .324, .020), (.035, .306, .011), (.115, .290, .008), (.185, .286, .010), (.545, .284, .012), (.595, .300, .009), (.70, .345, .012)): M(ring(r, t, (0, 0, z), seg=72), GOLD, 'metal', wear=1)
    # Gadroons at the breech, beading at the bands
    for i in range(24): a = TAU * i / 24; M(tube([(math.cos(a) * r, math.sin(a) * r, z) for r, z in ((.13, -.325), (.235, -.275), (.290, -.215))], lambda t: .010 + .012 * t, 6), D if i % 2 else B, 'metal', wear=1)
    for z, r, n, b in ((.010, .318, 56, .0075), (.57, .296, 56, .007), (.80, .392, 64, .009)):
        for i in range(n): a = TAU * i / n; M(ball(b, (math.cos(a) * r, math.sin(a) * r, z), seg=6, rings=5), GOLD, 'metal')
    face = chorister()
    for i in range(9):
        a = TAU * i / 9 + HALF; o = obj([v.co for v in face.data.vertices], [tuple(p.vertices) for p in face.data.polygons])
        o.data.transform(Matrix.Rotation(a + HALF, 4, 'Z') @ Matrix.Translation((0, -.268, .335)) @ Matrix.Scale(.245, 4)); M(o, B, 'metal', smooth=180, wear=1.5)
        b = a + TAU / 18; M(tube([(math.cos(b) * .290, math.sin(b) * .290, z) for z in (.19, .28, .40, .535)], lambda t: .012 + .004 * math.cos(t * TAU * 2), 8), GOLD, 'metal', wear=1)
    bpy.data.objects.remove(face)
    # Fleurs-de-lis for a crown
    for i in range(12):
        a = TAU * i / 12; T = Matrix.Rotation(a, 4, 'Z') @ Matrix.Translation((.375, 0, .83)) @ Matrix.Rotation(.20, 4, 'Y'); F = lambda o, c=GOLD, k='metal', **kw: (o.data.transform(T), M(o, c, k, **kw))
        h = 1.25 if i % 3 == 0 else .9
        F(place(ball(.024, seg=12, rings=10), (0, 0, .070 * h), scale=(.5, .95, 2.4 * h)), wear=1.2); F(ball(.011, (0, 0, .018), (1, 2.6, 1), 10, 8))
        for s in (-1, 1): F(tube([(0, s * (.010 + .040 * math.sin(q)), .018 + .062 * h * (1 - math.cos(q)) * .75) for q in np.linspace(0, 2.5, 12)], lambda t: .0095 * (1 - .5 * t), 7))
        if i % 3 == 0: F(ball(.011, (.012, 0, .070 * h), (.7, 1, 1.4), 8, 6), hexc(0xffb04a), 'glass', emit=.4)
    M(lathe([(.205, .34), (.13, .25), (.0001, .24)], 32, cap=False), (1, .30, .05), 'glow', emit=.75)
    for i in range(8): a = TAU * i / 8; M(tube([(math.cos(a) * .215, math.sin(a) * .215, .60), (math.cos(a) * .18, math.sin(a) * .18, .42), (math.cos(a) * .05, math.sin(a) * .05, .31)], .011, 6), SOOT, 'iron')
    for s in (-1, 1):   # trunnions with sunburst caps, and lifting dolphins
        M(cyl(.075, .072, .20, (s * .27, 0, -.02), (0, s * HALF, 0), 24), IRON, 'iron'); o = lathe([(.0001, .030), (.03, .026), (.05, .010), (.095, 0), (.0001, -.002)], 32, lambda t, k, r, z: (r * (1 + .16 * abs(math.cos(8 * t)) * (r > .08)), z), cap=False); place(o, (s * .475, 0, -.02), (0, s * HALF, 0)); M(o, GOLD, 'metal', smooth=30)
        dl = curve([(s * .14, -.255, .06), (s * .15, -.33, .10), (s * .13, -.355, .20), (s * .15, -.325, .32), (s * .13, -.250, .40)], 6); M(tube(dl, lambda t: .015 + .011 * math.sin(math.pi * t), 10), GOLD, 'metal', wear=1.2)

# ---- Shrine: columns, pinnacles and a rose window for a halo --------------------
HZ, HY = 2.080, Y + .165
def shrine():
    A = lambda o, c=GOLD, k='metal', bone='spine', **kw: add(o, c, k, bone, **kw)
    A(place(lathe([(.36, -.135), (.37, -.12), (.37, -.085), (.335, -.07), (.33, -.02), (.355, 0), (.355, .022), (.0001, .022)], 8, cap=False), (0, Y + .02, Z + .045), (0, 0, TAU / 16)), OAK, 'iron', 'hips', smooth=25, wear=2)
    for z, r in ((-.10, .378), (.012, .362)): A(place(lathe([(r - .010, -.009), (r, 0), (r - .010, .009)], 8, cap=False), (0, Y + .02, Z + .045 + z), (0, 0, TAU / 16)), GOLD, 'metal', 'hips', smooth=25)
    # Glass: petals and quatrefoils, leaded, lit from nowhere
    C = lambda a, r, y=0: Vector((math.cos(a) * r, HY + y, HZ + math.sin(a) * r)); N = 12
    COL = [hexc(0xe8891c), hexc(0xb01c10), hexc(0xf0b850), hexc(0x1a5fa8)]
    def pane(poly, c, e): o = obj(poly, [tuple(range(len(poly)))]); m = o; o.data.update(); (o.data.polygons[0].normal.y > 0) and o.data.flip_normals(); A(solid(o, .004, 0), c, 'glow', emit=.02 * e, vary=.35, wear=0)
    for i in range(N):
        a = TAU * i / N + TAU / 24; w = TAU / N * .44
        pane([C(a - w * .55, .150), C(a - w * .95, .225), C(a - w * .8, .262), C(a - w * .35, .285), C(a, .290), C(a + w * .35, .285), C(a + w * .8, .262), C(a + w * .95, .225), C(a + w * .55, .150)], COL[i % 2], 1.0)
        pane([C(a - w * 1.0, .068), C(a - w * 1.0, .138), C(a + w * 1.0, .138), C(a + w * 1.0, .068)], COL[2 if i % 2 else 3], .9)
        b = a + TAU / 24; pane([C(b, .312) + Vector((math.cos(q) * .021, 0, math.sin(q) * .021)) for q in np.linspace(0, TAU, 9)[:-1]], COL[3 if i % 2 else 2], 1.0)
        A(tube([C(b, .145), C(b, .20), C(b, .275)], lambda t: .0085 - .002 * t, 6), wear=1)
        pts = [C(b + TAU / N * (u * .5 + .5) , .262 + .038 * (1 - abs(u) ** 1.6), -.003) for u in np.linspace(-1, 1, 11)]; A(tube(pts, .0072, 6))
        A(ring(.0245, .0050, C(b, .312, -.004), (HALF, 0, 0), 14, 5))
        # Rays between the swords
        for j in (-1, 0, 1): q = b + j * TAU / N / 3.2; l = .455 if j == 0 else .405; A(tube([C(q, .352), C(q, l)], lambda t: .0075 * (1 - t) + .0008, 5), wear=.6)
    for r, t in ((.345, .0165), (.142, .0095), (.066, .0085)): A(ring(r, t, (0, HY, HZ), (HALF, 0, 0), 84, 8), wear=1)
    for i in range(48): p = C(TAU * i / 48, .345, -.017); A(ball(.0062, p, seg=6, rings=5), PEARL, 'glass')
    # Seven sorrows
    for i in range(7):
        a = math.radians(-14 + 208 * i / 6); u = Vector((math.cos(a), 0, math.sin(a))); v = Vector((-u.z, 0, u.x)); o_ = Vector((0, HY + .020, HZ)); P = lambda r, w=0, y=0: o_ + u * r + v * w + Vector((0, y, 0))
        bl = obj([P(.30), P(.36, .017), P(.60, .020), P(.60, -.020), P(.36, -.017), P(.36, 0, -.007), P(.60, 0, -.008), P(.36, 0, .007), P(.60, 0, .008)], [(0, 1, 5), (1, 2, 6, 5), (4, 0, 5), (3, 4, 5, 6), (1, 0, 7), (2, 1, 7, 8), (0, 4, 7), (4, 3, 8, 7)]); bl.data.update()
        import bmesh; bm = bmesh.new(); bm.from_mesh(bl.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(bl.data); bm.free(); A(bl, (.62, .58, .50), smooth=15, wear=1.5)
        A(tube([P(.608, x) for x in np.linspace(-.062, .062, 9)], lambda t: .0085 + .005 * abs(2 * t - 1) ** 3, 8)); A(tube([P(.61), P(.65), P(.70)], .0095, 8), (.30, .015, .025), 'cloth'); A(ball(.0165, P(.715), seg=12, rings=8)); A(ball(.0085, P(.608, 0, -.011), seg=8, rings=6), hexc(0xff6a2a), 'glass', emit=.5)
    # Clustered columns either side, with pinnacles and crockets
    for s in (-1, 1):
        cx, cy = s * .315, Y + .13
        for dx, dy, r in ((0, -.018, .014), (.018, .010, .012), (-.018, .010, .012)): A(tube([(cx + dx, cy + dy, z) for z in np.linspace(Z + .06, Z + .74, 8)], r, 10), B, wear=1)
        for z, r in ((Z + .075, .040), (Z + .10, .034), (Z + .40, .034), (Z + .725, .036), (Z + .75, .044)): A(place(lathe([(r * .8, -.011), (r, 0), (r * .8, .011)], 16), (cx, cy, z)))
        A(place(lathe([(.040, 0), (.044, .012), (.036, .020), (.034, .10), (.044, .108), (.040, .118), (.026, .13), (.0015, .36)], 4, cap=False), (cx, cy, Z + .755), (0, 0, TAU / 8)), B, smooth=20, wear=1.4)
        for k in range(5):
            for q in range(4): a = TAU * q / 4 + TAU / 8; r = .030 * (1 - k / 6); A(ball(.0085 - .0008 * k, (cx + math.cos(a) * r, cy + math.sin(a) * r, Z + .895 + k * .042), (1, 1, 1.2), 6, 5))
        A(ball(.013, (cx, cy, Z + 1.125), seg=8, rings=6))
        A(tube([(cx, cy, Z + .74), (cx * .985, cy + .02, Z + .86), (s * .335, HY, HZ - .08)], .011, 8), B)
        # Hanging censers
        for k in range(9): A(ring(.0115, .0032, (cx + s * .075, cy - .04, Z + .70 - k * .0195), (HALF, 0, HALF * (k % 2)), 10, 5))
        A(tube([(cx, cy, Z + .74), (cx + s * .05, cy - .02, Z + .755), (cx + s * .075, cy - .04, Z + .715)], .006, 6)); q = (cx + s * .075, cy - .04, Z + .485)
        A(place(lathe([(.0001, -.062), (.030, -.050), (.046, -.018), (.042, .008), (.030, .030), (.018, .044), (.008, .062)], 16, lambda t, k, r, z: (r * (1 + .06 * math.cos(8 * t)), z), cap=False), q), B); A(place(ring(.0445, .0065, seg=18, sides=6), (q[0], q[1], q[2] + .004)), (1, .4, .1), 'glow', emit=.6)
    # Candles crowded at the feet
    rnd = random.Random(3)
    for i in range(11):
        a = -math.pi + math.pi * (i + .5) / 11; r = .315 + .02 * (i % 2); x, y = math.cos(a) * r, Y + .02 + math.sin(a) * r; h = rnd.uniform(.05, .15); w = rnd.uniform(.017, .024)
        if abs(x) < .12: h *= .45
        A(place(lathe([(w * 1.5, 0), (w * 1.15, .010), (w, h * .5), (w * 1.05, h * .95), (w * .8, h), (.0001, h * .93)], 14, lambda t, k, rr, z: (rr + .004 * max(0, math.cos(2 * t + i)) ** 3, z), cap=False), (x, y, Z + .066)), lambda p, zz=Z + .066 + h * .5: (.90, .60, .28) if p.z > zz else (.66, .50, .30), 'wax', 'hips', emit=.08, smooth=70)
        for k, col, e in ((1, (1, .30, .035), .6), (.55, (1, .74, .30), 1)): A(place(lathe([(.0095 * k * (math.sin(math.pi * min(1, t ** .6)) ** .85 + .002), .048 * t * (.72 + .28 * k)) for t in np.linspace(0, 1, 9)], 8, cap=False), (x, y, Z + .070 + h)), col, 'flame', 'hips', emit=e, smooth=180, vary=0, wear=0)

# ---- The saint -------------------------------------------------------------------
CRACKS = [[(.05, -.38, .30), (.09, -.36, .20), (.07, -.36, .12), (.12, -.35, .04), (.17, -.32, -.05), (.15, -.32, -.14), (.20, -.25, -.22)], [(.09, -.36, .20), (.16, -.32, .22), (.24, -.22, .20)], [(.15, -.32, -.14), (.09, -.34, -.18), (.05, -.36, -.24)], [(-.20, -.27, .16), (-.17, -.31, .07), (-.22, -.24, -.02)], [(-.03, -.32, -.42), (-.08, -.31, -.36), (-.07, -.33, -.30)]]
def saint():
    S = lambda o, c, k, bone='spine', **kw: add(place(o, (0, Y, Z)), c, k, bone=bone, **kw)
    HM = Matrix.Translation((0, Y - .020, Z + .955)) @ Euler((.16, 0, 0)).to_matrix().to_4x4() @ Matrix.Scale(.245, 4)
    # Face
    runs = DH.RUNS[:]; DH.RUNS[:] = []; o = relax(DH.face(.0066, asleep=True).mesh(), 1, .35); DH.RUNS[:] = runs
    import bmesh; bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z > .33 or v.co.y > .10], context='VERTS'); bm.to_mesh(o.data); bm.free()
    def pt(p):
        a, z, y = abs(p.x), p.z, p.y; c = lerp(IVORY_, (.36, .21, .10), .35 * max(0, noise.noise(p * 5)))
        q = min(DH.near((p.x, 0, p.z), [(u, 0, w) for u, _, w in k]) for k in CRACKS)
        if y < -.05: c = lerp(lerp(c, (.10, .045, .02), float(smooth(.016, .006, q)) * .8), (.95, .58, .14), float(smooth(.0065, .0040, q)))
        lid = math.exp(-(((a - .126) / .085) ** 4 + ((z - .004) / .045) ** 4)) * (y < -.25); c = lerp(c, (.24, .115, .06), .55 * lid)
        if y < -.30 and -.36 < z < -.24: q = min(DH.near(p, DH.UP) - .0165 * max(0, 1 - (a / .088) ** 2.2) ** .5, DH.near(p, DH.LO) - .0215 * max(0, 1 - (a / .078) ** 2.2) ** .5); c = lerp(c, (.42, .17, .09), .7 * float(smooth(.0125, .006, q)))
        return c
    cs = [pt(v.co) for v in o.data.vertices]; keen = lambda p: .9 if p.y < -.22 else .3
    o = slim_keep(o, cs, .30, keen); o.data.transform(HM); finish(o, 'skin', 'head', wear=.3)
    for s in (-1, 1):   # one gold tear each
        for pts, r in (([(s * .118, -.350, -.055), (s * .124, -.337, -.12), (s * .128, -.318, -.20)], .009),): t = tube(pts, lambda k: r * (.5 + .6 * k), 8); t.data.transform(HM); add(t, GOLD, 'metal', 'head', emit=.3); b = ball(.0145, pts[-1], (1, .8, 1.4), 10, 8); b.data.transform(HM); add(b, GOLD, 'metal', 'head', emit=.3)
    # Wimple and veil, modelled as cloth over the skull
    c = Clay((-.62, -.50, -.98), (.62, .64, .70), .0135); th = np.arctan2(c.x, -(c.y - .05))
    c.on(c.ell((0, .07, .14), (.405, .43, .455)), 0); c.on(c.cap((0, .02, -.20), (0, .03, -.60), .335, .30), .12); c.on(c.cap((0, .10, -.60), (0, .10, -1.1), .33, .56), .25)
    c.d = c.d - .030 * np.cos(th * 9 + 2.5 * np.sin(c.z * 3) + c.z * 2) * smooth(.15, -.5, c.z) - .010 * np.cos(c.z * 32 + np.cos(th) * 7) * smooth(-.30, -.42, c.z) * smooth(-.85, -.62, c.z) * smooth(1.6, .8, np.abs(th)); c.cut(c.ell((0, -.42, -.045), (.272, .36, .412)), .030)
    v = relax(c.mesh(), 2, .4); cs = [lerp((.050, .034, .042), (.022, .014, .020), float(smooth(-.2, -.95, p.co.z))) for p in v.data.vertices]; v = slim_keep(v, cs, .30); v.data.transform(HM); finish(v, 'cloth', lambda p: {'head': S1(Z + .74, Z + .86, p.z), 'chest': 1 - S1(Z + .74, Z + .86, p.z)}, wear=1.1)
    e = [(math.sin(a) * .288, -.135 - .20 * math.cos(a) ** 2 * 0 - .05 * math.cos(a), -.045 + math.cos(a) * .418) for a in np.linspace(-2.6, 2.6, 60)]; t = tube(e, .0105, 6); t.data.transform(HM); add(t, GOLD, 'metal', 'head')
    crown = [(math.sin(a) * .402, .07 - math.cos(a) * .428, .325 + .02 * math.cos(a)) for a in np.linspace(0, TAU, 73)]; t = tube(crown, .020, 8, cap=False); t.data.transform(HM); add(t, GOLD, 'metal', 'head', wear=1)
    for i in range(12):
        a = TAU * i / 12; p = Vector((math.sin(a) * .410, .07 - math.cos(a) * .436, .345)); h = .17 if i % 2 == 0 else .10; t = tube([p, p + Vector((math.sin(a) * .015, -math.cos(a) * .015, h * .6)), p + Vector((math.sin(a) * .03, -math.cos(a) * .03, h))], lambda k: .017 * (1 - k) + .003, 6); t.data.transform(HM); add(t, GOLD, 'metal', 'head'); b = ball(.020, p + Vector((math.sin(a) * .018, -math.cos(a) * .018, -.018)), seg=10, rings=8); b.data.transform(HM); add(b, (.42, .02, .03) if i % 2 else PEARL, 'glass', 'head', emit=.12)
    # Robe: long carved folds breaking over the plinth
    def fold(t, k, r, z):
        n = abs(math.cos(8 * t + .9 * math.sin(3 * t) + .35 * math.sin(k * 6))) ** .65; return r * (1 - .20 * (1 - k) ** .7 * (1 - n)) + .016 * math.sin(5 * t + 2) * (1 - k) ** 4, z + .012 * n * (1 - k) ** 6
    def robe(p):
        a = math.atan2((p.y - Y) / .86, p.x); z = p.z - Z; c = lerp((.30, .175, .080), (.10, .045, .020), float(smooth(.40, .05, z)) * .7)
        g = max(float(smooth(.030, .024, abs(z - .150))), float(smooth(.010, .006, abs(z - .205))), .8 * float(smooth(.35, .75, math.cos(a * 24) * math.cos(z * 62)) * smooth(.24, .30, z)))
        return lerp(c, (.62, .37, .10), g)
    o = slim(subdivide(lathe([(.268, .066), (.262, .085), (.236, .16), (.205, .28), (.180, .40), (.168, .48), (.172, .56), (.180, .64), (.168, .71), (.12, .78), (.085, .82)], 170, fold, sy=.86, cap=False), 1), .30)
    S(o, robe, 'cloth', wear=1.3, smooth=75)
    S(place(ring(.178, .011, seg=48), scale=(1, .88, 1), loc=(0, 0, .485)), GOLD, 'metal')
    S(tube(curve([(.012, -.158, .48), (.020, -.172, .36), (.012, -.205, .22), (.022, -.235, .10)], 6), .0085, 7), GOLD, 'metal')
    for i in range(7): S(ball(.0115, (.013 + .004 * math.sin(i), -.166 - i * .0105, .40 - i * .045), seg=8, rings=6), (.42, .02, .03) if i % 3 == 0 else PEARL, 'glass')
    # Cope: a great stiff cloak in the team's colour, orphrey down each edge
    A0, A1 = -HALF + .62, 1.5 * math.pi - .62
    def cope(t, k, r, z): f = abs(math.cos(7 * t + .5 * math.sin(4 * t))) ** .7; front = max(0, -math.sin(t)); return r * (1 - .13 * (1 - k) * (1 - f)) + .03 * (1 - k) * front, z
    prof = [(.330, .075), (.322, .10), (.295, .22), (.268, .36), (.248, .50), (.236, .60), (.215, .69), (.165, .765), (.115, .81), (.098, .845)]; cp = [Vector((r, 0, z)) for r, z in prof]; cp = [(p.x, p.z) for p in curve(cp, 4)]
    o = slim(solid(lathe(cp, 210, cope, sy=.90, cap=False, arc=(A0, A1)), .010), .35)
    def brocade(p):
        a = math.atan2((p.y - Y) / .9, p.x); d = min(abs(a - A0), abs(((a - A1) + math.pi) % TAU - math.pi)); m = math.cos(a * 13) * math.cos((p.z - Z) * 34 + math.pi * (int(math.floor(a * 13 / math.pi + .5)) % 2)); c = lerp(CLOTH, CLOTHD, float(smooth(.2, .5, m)) * .7)
        return lerp(c, (.55, .33, .09), max(float(smooth(.27, .23, d)) * float(smooth(.03, .06, d)), float(smooth(Z + .155, Z + .14, p.z)) * float(smooth(Z + .09, Z + .10, p.z))))
    S(o, brocade, 'cloth', lambda p: {'spine': 1 - S1(Z + .4, Z + .7, p.z), 'chest': S1(Z + .4, Z + .7, p.z)}, smooth=70, wear=1.2)
    for a, sg in ((A0, 1), (A1, -1)):
        for da in (0, .27):
            pts = []
            for r, z in cp: rr, zz = cope(a + sg * da, (z - .075) / .77, r, z); pts.append((math.cos(a + sg * da) * (rr + .004), math.sin(a + sg * da) * (rr + .004) * .90, zz))
            S(tube(pts, .0068 if da == 0 else .0042, 6), GOLD, 'metal')
        for k in range(8): r, z = cp[3 + k * 4]; rr, zz = cope(a + sg * .14, k / 8, r, z); S(ball(.0125, (math.cos(a + sg * .14) * (rr + .005), math.sin(a + sg * .14) * (rr + .005) * .9, zz), (1, .6, 1), 10, 8), (.42, .02, .03) if k % 2 else PEARL, 'glass', emit=.08)
    S(ball(.040, (0, -.150, .765), (1, .5, 1), 24, 14), GOLD, 'metal', 'chest'); S(ball(.027, (0, -.164, .765), (1, .5, 1), 20, 12), hexc(0xffb04a), 'glass', 'chest', emit=.6)
    for i in range(10): a = TAU * i / 10; S(ball(.0065, (math.cos(a) * .037, -.160, .765 + math.sin(a) * .037), seg=8, rings=6), PEARL, 'glass', 'chest')
    # Hands in prayer out of deep bell sleeves
    for s, L in ((1, 'L'), (-1, 'R')):
        wr = Vector((s * .0165, Y - .262, Z + .575)); el = Vector((s * .205, Y - .075, Z + .46)); sh = Vector((s * .120, Y - .03, Z + .62))
        d = Vector((-s * .06, -.20, 1)); build_hand('flat', frame(wr, d, (s, 0, 0)) @ Matrix.Scale(.98, 4), IVORY_, 'fore' + L, mirror=s < 0)
        add(tube([wr + d.normalized() * .008, wr.lerp(el, .4), wr.lerp(el, .8)], lambda t: .021 + .008 * t, 16), IVORY_, 'skin', 'fore' + L)
        ax = curve([sh, el + Vector((s * .02, 0, 0)), wr.lerp(el, .28)], 9); n = len(ax); vs, fs = [], []; Q = 60
        for k, p in enumerate(ax):
            t = (ax[min(k + 1, n - 1)] - ax[max(k - 1, 0)]).normalized(); up = (Vector((0, 0, 1)) - t * t.z).normalized(); sd = t.cross(up); u = k / (n - 1); r = .050 + .024 * math.sin(math.pi * min(1, u * 1.4)) + .055 * u ** 3
            for i in range(Q):
                a = TAU * i / Q; low = max(0, -math.cos(a)); rr = r * (1 + .07 * math.cos(7 * a + 4 * u) * u + .05 * math.sin(u * 26 + 2 * math.sin(a)) * (1 - u)); vs.append(p + (up * math.cos(a) * rr + sd * math.sin(a) * rr * .8) + Vector((0, 0, -.150 * low ** 1.5 * u ** 3)))
        fs = [(k * Q + i, k * Q + (i + 1) % Q, (k + 1) * Q + (i + 1) % Q, (k + 1) * Q + i) for k in range(n - 1) for i in range(Q)]
        o = solid(obj(vs, fs), .006, 0); add(o, lambda p: lerp(CLOTH, CLOTHD, .35), 'cloth', 'arm' + L, smooth=70, wear=1.2); add(tube(vs[-Q:] + vs[-Q:-Q + 1], .0068, 6, cap=False), GOLD, 'metal', 'arm' + L)

PIECES = dict(wheels=wheels, carriage=carriage, cannon=cannon, shrine=shrine, saint=saint)
if __name__ == '__main__':
    reset()
    for name, make in PIECES.items():
        if os.environ.get('ONLY', name) == name or not os.environ.get('PREVIEW'): n = mark(); make(); print('INFO', name, sum(len(o.data.vertices) for o in lib._parts[n:]))
    if os.environ.get('PREVIEW'): preview('reliquary', [(22, .3, 5.4), (75, .4, 5.4), (180, .4, 5.4)], aim=(0, .05, 1.25), key=1.6); preview('saint', [(10, .05, 2.0), (-45, .1, 2.0), (10, -.2, 1.0)], aim=(0, .2, 1.95), key=.8)
    else:
        o = join(); thin(o, .55); paint(o, ao_dist=.35, samples=96, ao_floor=.16, patina=.8)
        at = {'hips': (0, 0, .5), 'hem': (0, 0, AXLE), 'prop': (0, -.08, .80), 'spine': (0, Y, Z + .1), 'chest': (0, Y, Z + .4), 'neck': (0, Y, Z + .8), 'head': (0, Y, Z + .84),
              'armL': (.16, Y, Z + .7), 'foreL': (.1, Y - .19, Z + .5), 'handL': (.02, Y - .23, Z + .56), 'armR': (-.16, Y, Z + .7), 'foreR': (-.1, Y - .19, Z + .5), 'handR': (-.02, Y - .23, Z + .56)}
        export([rig(o, at), o], 'reliquary')
