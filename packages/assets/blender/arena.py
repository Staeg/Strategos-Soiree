"""The arcade behind the opera house: marble, brass and seawater. Its light is baked into its vertices."""
import os, sys, random; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sculpt import *
import duchess_head
reset(); random.seed(5)
M, DK, VEL = (.50, .45, .37), (.10, .12, .125), (.30, .022, .035)
def P(o, *a, step=.9, **k): return add(dense(o, step) if step else o, *a, bone=None, **k)
def polar(R, deg, z=0): a = math.radians(deg); return Vector((math.cos(a) * R, math.sin(a) * R, z))
def facing(deg): return (0, 0, math.radians(deg) - math.pi / 2)

# Floor
vs, fs, n = [(0, 0, 0)], [], 0
rings = 36
for r in range(1, rings + 1):
    for i in range(6 * r):
        a = TAU * i / (6 * r); vs.append((math.cos(a) * r * .44, math.sin(a) * r * .44, 0))
idx = lambda r, i: 0 if r == 0 else 1 + 3 * r * (r - 1) + i % (6 * r)
for r in range(1, rings + 1):
    for s in range(6):
        for k in range(r):
            fs.append((idx(r - 1, s * (r - 1) + k), idx(r, s * r + k), idx(r, s * r + k + 1)))
            if k < r - 1: fs.append((idx(r - 1, s * (r - 1) + k), idx(r, s * r + k + 1), idx(r - 1, s * (r - 1) + k + 1)))
add(obj(vs, fs), (.8, .8, .8), 'floor', None, vary=0, wear=0)
P(ring(4.6, .035, (0, 1, .01), seg=96, sides=5), BRASS, 'metal', step=0)

# Columns: fluted black marble with fanned deco capitals
s0 = mark()
P(lathe([(.95, 0), (.95, .35), (.80, .42), (.80, .62), (.66, .72)], 8), M, 'stone', smooth=20)
P(lathe([(.56, .70 + 6.2 * k / 12) for k in range(13)], 40, lambda t, k, r, z: (r - .05 * abs(math.sin(8 * t)), z), cap=False), DK, 'glass', step=0, smooth=30)
for z in (.78, 3.6, 6.85): P(ring(.60, .06, (0, 0, z), seg=28), BRASS, 'metal', step=0)
for k in range(12):
    a = TAU * k / 12; r = Matrix.Rotation(a, 3, 'Z')
    P(tube([r @ Vector(p) for p in ((.52, 0, 6.8), (.62, 0, 7.5), (1.0, 0, 8.05))], lambda t: .05 + .10 * t, 6), BRASS, 'metal', step=0)
P(box((2.1, 2.1, .3), (0, 0, 8.15), bevel=.06), M, 'stone')
column = group(s0)
BAYS = [18 + 24 * i for i in range(7)]
for d in [BAYS[0] - 12 + 24 * i for i in range(8)]: stamp(column, polar(13.2, d), math.radians(d))

# Bays: teal sea-windows with brass sunbursts, stone arches, velvet
for i, d in enumerate(BAYS):
    R, rot = 14.4, facing(d); c = polar(R, d); mid = i == 3
    T = Matrix.Translation(c) @ Matrix.Rotation(rot[2], 4, 'Z')
    def Q(o, *a, **k): o.data.transform(T); return P(o, *a, **k)
    w = 2.35
    if not mid:
        arch = [(-w, .9), (-w, 5.2)] + [(-w * math.cos(math.pi * k / 14), 5.2 + w * math.sin(math.pi * k / 14)) for k in range(1, 14)] + [(w, 5.2), (w, .9)]
        Q(obj([(x, .12, z) for x, z in arch], [tuple(reversed(range(len(arch))))]), (.055, .36, .43), 'glow', emit=0, step=.7, vary=.9)
        Q(tube([(x, 0, z) for x, z in arch], .15, 6), M, 'stone', step=0, smooth=80)
        Q(tube([(x * .93, -.08, z if z < 5.2 else 5.2 + (z - 5.2) * .93) for x, z in arch], .05, 6), BRASS, 'metal', step=0)
        for k in range(1, 8): a = math.pi * k / 8; Q(tube([(-.6 * math.cos(a), 0, 5.2 + .6 * math.sin(a)), (-w * math.cos(a), 0, 5.2 + w * math.sin(a))], .035, 5), BRASS, 'metal', step=0)
        Q(ring(.6, .05, (0, 0, 5.2), (HALF := math.pi / 2, 0, 0), 24, 6), BRASS, 'metal', step=0)
        for x in (-1.4, -.47, .47, 1.4): Q(tube([(x, 0, .9), (x, 0, 5.2)], .035, 5), BRASS, 'metal', step=0)
        for z in (2.2, 3.7, 5.2): Q(tube([(-w, 0, z), (w, 0, z)], .035, 5), BRASS, 'metal', step=0)
        Q(box((5.6, .5, .9), (0, .1, .45), bevel=.05), M, 'stone')
        for s in (-1, 1): # swagged curtains
            vs2, f2 = [], []
            for a in range(19):
                for b in range(13): u, v = a / 18, b / 12; pinch = 1 - .55 * math.exp(-((v - .68) / .13) ** 2); vs2.append((s * (2.75 - 1.35 * u * pinch), -.35 - .11 * math.sin(u * 24 + v * 2), 7.5 - 7.0 * v))
            for a in range(18):
                for b in range(12): k = a * 13 + b; f2.append((k, k + 1, k + 14, k + 13) if s > 0 else (k, k + 13, k + 14, k + 1))
            q = obj(vs2, f2); m = q.modifiers.new('t', 'SOLIDIFY'); m.thickness = .05; apply(q); Q(q, VEL, 'cloth', step=0)
    # Attic with stepped fins
    Q(box((6.2, .7, 1.1), (0, .1, 8.75), bevel=.06), M, 'stone')
    Q(box((6.2, .5, 3.0), (0, .3, 10.7)), DK, 'stone')
    for k in range(-4, 5): Q(box((.22, .4, 3.6 - abs(k) * .5), (k * .5, -.1, 9.3 + (3.6 - abs(k) * .5) / 2), bevel=.03), BRASS if k % 2 == 0 else DK, 'metal' if k % 2 == 0 else 'stone')
    for z in (8.35, 9.2): Q(tube([(-3.1, -.28, z), (3.1, -.28, z)], .07, 6), BRASS, 'metal', step=0)

# The middle bay: a clock as big as a house, lit from behind
C = Vector((0, 14.1, 5.1)); H = math.pi / 2
P(disc(3.0, C + Vector((0, .1, 0)), (H, 0, 0), 48), (1.0, .50, .16), 'glow', emit=.02, vary=.45, step=.6)
for r, t in ((3.05, .22), (2.45, .05), (1.1, .05)): P(ring(r, t, C, (H, 0, 0), 64, 8), BRASS, 'metal', step=0)
for k in range(12):
    a = TAU * k / 12; q = Vector((math.cos(a), 0, math.sin(a)))
    P(tube([C + q * 2.45, C + q * 2.95], .09 if k % 3 == 0 else .05, 6), IRON, 'iron', step=0); P(tube([C + q * .3, C + q * 1.1], .03, 5), BRASS, 'metal', step=0)
for a, l, t in ((2.2, 1.6, .10), (1.05, 2.3, .07)): q = Vector((math.cos(a), 0, math.sin(a))); P(tube([C + Vector((0, -.2, 0)) - q * .4, C + Vector((0, -.2, 0)) + q * l], lambda u, t=t: t * (1.25 - u), 6), IRON, 'iron', step=0)
P(ball(.24, C + Vector((0, -.2, 0))), BRASS, 'metal', step=0)
P(box((6.4, .9, 1.7), (0, 14.3, .85), bevel=.08), M, 'stone')
# Neon over the clock
t = bpy.data.curves.new('t', 'FONT'); t.body = 'SOIRÉE'; t.size = 1.75; t.align_x = 'CENTER'; t.fill_mode = 'NONE'; t.bevel_depth = .035; t.bevel_resolution = 1; t.resolution_u = 4; t.space_character = 1.15
to = bpy.data.objects.new('t', t); bpy.context.collection.objects.link(to); bpy.context.view_layer.update()
me = bpy.data.meshes.new_from_object(to.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(to)
no = bpy.data.objects.new('n', me); bpy.context.collection.objects.link(no); me.materials.clear(); place(no, (0, 12.9, 9.0), (H, 0, 0)); P(no, (1, .16, .045), 'glow', emit=.55, step=0, vary=0)

# Colossi carrying lamps, either side
s0 = mark()
P(lathe([(1.35, 0), (1.35, .9), (1.15, 1.0), (1.15, 1.3)], 8), DK, 'stone', smooth=20)
P(lathe([(1.0, 1.3), (.92, 2.2), (.70, 3.6), (.55, 4.7), (.66, 5.4), (.74, 5.9), (.55, 6.35), (.22, 6.6), (.2, 6.85)], 48, lambda t, k, r, z: (r * (1 + .10 * math.cos(12 * t) * max(0, 1 - 1.7 * k)), z), sy=.8), BRONZE, 'metal', step=.6)
f_ = slim(relax(duchess_head.face(.012, asleep=True).mesh(), 1, .4), .12); P(place(f_, (0, -.10, 7.22), (.18, 0, 0), 1.12), BRONZE, 'metal', step=0, smooth=180, wear=1.6)
for s in (-1, 1): # a hood falling to the shoulders
    P(tube(curve([(s * .10, .10, 7.80), (s * .44, .06, 7.45), (s * .46, .02, 7.0), (s * .62, -.02, 6.45)], 6), lambda t: .13 + .05 * t, 12), BRONZE, 'metal', step=0)
P(place(ball(.50, seg=24, rings=14), (0, .16, 7.32), scale=(.95, .85, 1.1)), BRONZE, 'metal', step=0)
for k in range(7): a = math.radians(20 + 140 * k / 6); P(tube([(math.cos(a) * .3, .12, 7.3 + math.sin(a) * .3), (math.cos(a) * .95, .15, 7.3 + math.sin(a) * .95)], lambda t: .07 * (1.1 - t), 5), BRASS, 'metal', step=0)
for s in (-1, 1): P(tube(curve([(s * .6, 0, 6.05), (s * 1.0, -.3, 6.4), (s * .75, -.7, 7.4), (s * .16, -.8, 8.2)], 5), lambda t: .23 - .10 * t, 12), BRONZE, 'metal', step=0)
P(ball(.46, (0, -.8, 8.65), seg=20, rings=12), (1, .66, .30), 'glow', emit=.55, step=0); P(ring(.48, .05, (0, -.8, 8.65), seg=24), BRASS, 'metal', step=0); P(cyl(.3, .16, .2, (0, -.8, 8.1)), BRASS, 'metal', step=0)
colossus = group(s0)
for s in (-1, 1): stamp(colossus, (s * 9.6, 6.6, 0), s * -.95, .86)

# Chandelier
Zc = 9.2
P(tube([(0, 4, 14), (0, 4, Zc)], .05, 6), BRASS, 'metal', step=0); P(lathe([(.05, 0), (.35, -.3), (.18, -.7), (.42, -1.1), (.0001, -1.6)], 20, cap=False), BRASS, 'metal', step=0).data.transform(Matrix.Translation((0, 4, Zc)))
for R, z, n in ((2.1, -.9, 14), (1.25, -.2, 9)):
    P(ring(R, .05, (0, 4, Zc + z), seg=48), BRASS, 'metal', step=0)
    for k in range(n):
        a = TAU * k / n; q = Vector((math.cos(a) * R, 4 + math.sin(a) * R, Zc + z))
        P(cyl(.045, .04, .30, q, seg=8), (.86, .77, .58), 'wax', step=0); P(ball(.06, q + Vector((0, 0, .40)), (.8, .8, 1.9), 8, 8), (1, .62, .25), 'glow', emit=.9, step=0)
        P(place(lathe([(.0001, -.30), (.05, -.1), (.0001, 0)], 6, cap=False), q - Vector((0, 0, .06))), (.55, .7, .7), 'glass', step=0, emit=.3); P(tube([(0, 4, Zc + z + .3), q], .018, 4), BRASS, 'metal', step=0)

# Oil tanks: brass cages about something that glows
s0 = mark()
P(lathe([(.62, 0), (.62, .3), (.5, .36)], 20), IRON, 'iron', smooth=25); P(lathe([(.42, .34), (.42, 1.65)], 20), (.05, .55, .52), 'glow', emit=.06, vary=1.0, step=.3)
P(lathe([(.5, 1.62), (.62, 1.68), (.62, 1.86), (.3, 2.05), (.12, 2.1)], 20), BRASS, 'metal', smooth=25, step=0)
for k in range(6): a = TAU * k / 6; P(tube([(math.cos(a) * .52, math.sin(a) * .52, .3), (math.cos(a) * .52, math.sin(a) * .52, 1.7)], .04, 6), BRASS, 'metal', step=0)
P(tube(curve([(0, 0, 2.05), (0, .3, 2.6), (0, 1.2, 2.7), (0, 1.8, 2.0)], 5), .09, 8), BRONZE, 'metal', step=0)
tank = group(s0)
for x, y, t in ((-6.6, 9.3, .2), (6.5, 9.5, -.2), (-5.4, 10.2, .1), (11.2, 2.0, -1.4), (-11.4, 1.2, 1.4)): stamp(tank, (x, y, 0), t)

# Ruin: a fallen column, rubble
for k, (x, y, a) in enumerate(((-9.4, -1.8, .5), (-7.7, -3.0, .62))): P(rough(dense(lathe([(.5, 0), (.5, 1.9)], 18), .3), .05, 2, k), DK, 'glass', step=0).data.transform(Matrix.Translation((x, y, .48)) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Rotation(H, 4, 'Y'))
for k in range(46):
    a = random.uniform(-.7, math.pi + .7); R = random.uniform(8.2, 13); s = random.uniform(.10, .42) * (1.3 if R > 10 else .8)
    P(rough(place(ball(s, seg=7, rings=5), (math.cos(a) * R, math.sin(a) * R, s * .3), (random.random() * 3, random.random() * 3, 0), (1.3, .9, .7)), s * .5, 3, k), M if k % 3 else DK, 'stone', step=0, smooth=15)

# Light: the clock, the sea outside, neon, candles
light('AREA', (0, 13.0, 5.4), (1, .56, .22), 620, 5, (0, 0, 0)); light('POINT', (0, 4, 8.0), (1, .66, .32), 300, 1.4); light('POINT', (0, 12.0, 9.6), (1, .13, .05), 330, 1)
for d in (18, 42, 66, 114, 138, 162): light('AREA', polar(13.6, d, 4.2), (.10, .55, .70), 260, 3, (0, 0, 1))
for s in (-1, 1): light('POINT', (s * 9.2, 5.6, 7.4), (1, .58, .24), 150, .5)
for x, y in ((-6.6, 8.4), (6.5, 8.6), (11, 1.2), (-11.2, .4)): light('POINT', (x, y, 1.2), (.08, .85, .78), 46, .4)
light('AREA', (0, -16, 12), (.36, .50, .60), 150, 14, (0, 2, 0))
o = join(); o.data.validate()
for me in o.data.materials: me.use_nodes = True
L = bake(o, 'DIFFUSE', 128, pass_filter={'DIRECT', 'INDIRECT'})
paint(o, light=np.clip(L, 0, 6) * .5 + .012)
export([o], 'arena')
