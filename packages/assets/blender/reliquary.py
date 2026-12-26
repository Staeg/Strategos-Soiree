"""Brass Reliquary: a small saint enshrined on a bronze mortar with cart wheels."""
import os, sys; sys.path.insert(0, os.path.dirname(__file__))
from lib import *
reset()
B, D = (.62, .32, .105), (.30, .145, .06)
AXLE = .62
HALF = math.pi / 2

# Wheels: iron tyres, brass felloes, turned spokes. They share an axle, so they share a bone.
for s in (-1, 1):
    x = s * .62
    def W(o, *a, **k): return add(place(o, (x, 0, AXLE), (0, HALF, 0)), *a, bone='hem', **k)
    W(lathe([(.575, -.05), (.62, -.05), (.62, .05), (.575, .05), (.575, -.05)], 48, cap=False), IRON, 'iron', smooth=30)
    W(lathe([(.49, -.035), (.575, -.040), (.575, .040), (.49, .035), (.49, -.035)], 48, cap=False), B, 'metal', smooth=30)
    W(lathe([(.0001, -.10), (.05, -.105), (.09, -.08), (.115, -.05), (.12, .05), (.09, .08), (.05, .105), (.0001, .10)], 24, cap=False), B, 'metal')
    for i in range(10):
        a = TAU * i / 10
        sp = lathe([(.026, .10), (.034, .16), (.018, .22), (.026, .32), (.018, .42), (.032, .50)], 10)
        sp.data.transform(Matrix.Rotation(a, 4, 'Z') @ Matrix.Rotation(HALF, 4, 'Y')); W(sp, D, 'metal')
    for i in range(20):
        a = TAU * i / 20; W(ball(.014, (math.cos(a) * .533, math.sin(a) * .533, .04), seg=6, rings=5), GOLD, 'metal'); W(ball(.014, (math.cos(a) * .533, math.sin(a) * .533, -.04), seg=6, rings=5), GOLD, 'metal')
add(cyl(.05, .05, 1.3, (-.65, 0, AXLE), (0, HALF, 0), 14), IRON, 'iron', 'hem')

# Carriage: two stepped iron cheeks and a trail
for s in (-1, 1):
    prof = [(-.55, .30), (.95, .07), (1.02, .16), (.62, .42), (.50, .62), (.22, .68), (.12, .86), (-.18, .92), (-.38, .78), (-.60, .60)]
    vs = [(s * .36, y, z) for y, z in prof] + [(s * .46, y, z) for y, z in prof]; k = len(prof)
    f = [tuple(range(k)), tuple(range(2 * k - 1, k - 1, -1))] + [(i, i + k, (i + 1) % k + k, (i + 1) % k) for i in range(k)]
    if s > 0: f = [tuple(reversed(q)) for q in f]
    c = obj(vs, f); m = c.modifiers.new('b', 'BEVEL'); m.width = .018; m.segments = 2; apply(c)
    add(c, IRON, 'iron', wear=1.2, smooth=30)
    for y, z in [(-.45, .52), (-.3, .72), (-.05, .82), (.1, .72), (.4, .58), (.6, .36), (.85, .17), (-.4, .38), (0, .38), (.35, .30)]:
        add(ball(.022, (s * .465, y, z), (.6, 1, 1), 8, 6), GOLD, 'metal')
    # Reliquary windows set in the cheeks, lit from inside
    add(place(lathe([(.001, 0), (.10, .002), (.125, .02), (.125, .0)], 28, cap=False), (s * .462, -.10, .56), (0, s * HALF, 0)), B, 'metal')
    add(place(lathe([(.09, .012), (.07, .030), (.0001, .042)], 20, cap=False), (s * .464, -.10, .56), (0, s * HALF, 0)), (1, .52, .14), 'glow', emit=.7)
for y, z in ((.8, .16), (.45, .42), (-.4, .42)): add(cyl(.035, .035, .8, (-.4, y, z), (0, HALF, 0), 10), D, 'metal')

# The mortar: tilted, ringed, a crown at the muzzle and embers in its throat
MUZ = Matrix.Translation((0, -.08, .80)) @ Matrix.Rotation(math.radians(52), 4, 'X')
def M(o, *a, **k): o.data.transform(MUZ); return add(o, *a, bone='prop', **k)
M(lathe([(.0001, -.34), (.13, -.335), (.25, -.27), (.31, -.16), (.325, -.02), (.30, .10), (.285, .30), (.275, .52), (.285, .60), (.33, .66), (.355, .74), (.355, .80), (.30, .83), (.245, .81), (.225, .72), (.215, .40), (.18, .20), (.0001, .15)], 48, cap=False), B, 'metal', smooth=35)
for z, r in ((-.02, .33), (.10, .305), (.16, .30), (.50, .282), (.56, .286)): M(ring(r, .018, (0, 0, z), seg=48), GOLD, 'metal')
for i in range(12):
    a = TAU * i / 12; q = Vector((math.cos(a), math.sin(a), 0))
    M(tube([q * .30 + Vector((0, 0, .17)), q * .305 + Vector((0, 0, .32)), q * .288 + Vector((0, 0, .49))], lambda t: .006 + .016 * math.sin(math.pi * t), 8), D, 'metal')
    M(ball(.026, q * .36 + Vector((0, 0, .77)), seg=8, rings=6), GOLD, 'metal')
    sp = lathe([(.028, .82), (.014, .90), (.001, .97)], 6); sp.data.transform(Matrix.Translation(q * .32)); M(sp, GOLD, 'metal')
M(lathe([(.19, .30), (.12, .25), (.0001, .24)], 24, cap=False), (1, .30, .05), 'glow', emit=.8)
M(cyl(.07, .07, .96, (-.48, 0, 0), (0, HALF, 0), 16), IRON, 'iron')

# Boiler plumbing behind: a gauge, two pipes, a safety valve
for s in (-1, 1):
    add(tube(curve([(s * .25, .22, .78), (s * .33, .42, .95), (s * .30, .55, .72), (s * .22, .62, .45)], 6), .032, 10), D, 'metal')
    for p in ((s * .33, .42, .95), (s * .22, .62, .47)): add(ball(.046, p, seg=10, rings=8), B, 'metal')
add(cyl(.10, .10, .05, (.30, .30, 1.02), (.9, 0, 0), 24), B, 'metal'); add(cyl(.085, .08, .056, (.30, .30, 1.02), (.9, 0, 0), 24), (.9, .85, .7), 'skin', emit=.15)

# The saint, on a plinth over the breech
Z = 1.06; Y = .30
def S(o, c, k, bone='spine', **kw): return add(place(o, (0, Y, Z)), c, k, bone=bone, **kw)
S(lathe([(.30, -.12), (.30, -.05), (.26, -.03), (.25, .02), (.28, .05), (.28, .08), (.0001, .08)], 8, cap=False), IRON, 'iron', 'hips', smooth=25)
S(ring(.285, .012, (0, 0, .065), seg=32), GOLD, 'metal', 'hips')
def fold(t, k, r, z): return r * (1 + (.09 * math.cos(9 * t) + .04 * math.cos(17 * t + 1)) * (1 - k) ** .8), z
S(lathe([(.235, .08), (.215, .16), (.18, .32), (.155, .48), (.165, .60), (.175, .68), (.15, .76), (.08, .81), (.055, .84)], 54, fold, sy=.85), B, 'metal', smooth=60)
# Team mantle over her shoulders
man = lathe([(.262, .22), (.235, .40), (.215, .56), (.195, .70), (.13, .80), (.085, .83)], 40, lambda t, k, r, z: (r * (1 + .05 * math.cos(11 * t) * (1 - k)), z - .05 * math.sin(t) * (1 - k)), sy=.9, cap=False, arc=(-.35, math.pi + .35))
m = man.modifiers.new('t', 'SOLIDIFY'); m.thickness = .014; apply(man); S(man, TEAL, 'cloth', smooth=70)
S(ball(.03, (0, -.10, .80), seg=10, rings=8), hexc(0xfff1aa), 'glass', emit=.6)
# Hooded head, a smooth face with one lit slot
S(ball(.105, (0, .015, .945), (.92, 1.0, 1.18), 24, 16), B, 'metal', 'head')
hood = lathe([(.12, .80), (.135, .88), (.135, .97), (.105, 1.06), (.04, 1.115), (.0001, 1.12)], 28, cap=False, arc=(-.55, math.pi + .55)); m = hood.modifiers.new('t', 'SOLIDIFY'); m.thickness = .016; apply(hood)
S(hood, D, 'metal', 'head', smooth=70)
S(ball(.078, (0, -.045, .94), (.86, .72, 1.18), 20, 14), (.88, .82, .66), 'skin', 'head')
for s in (-1, 1): S(ball(.017, (s * .030, -.097, .955), (1.2, .4, .34), 10, 6, (0, 0, s * .25)), (1, .75, .25), 'glow', 'head', emit=1)
S(tube([(0, -.104, .950), (0, -.112, .915), (0, -.100, .905)], .006, 6), (.88, .82, .66), 'skin', 'head')
# Halo: a ring and rays, wide enough to read from the sky
hz = .98
S(ring(.27, .014, (0, .10, hz), (HALF, 0, 0), 56), GOLD, 'metal', 'head', emit=.12); S(ring(.225, .007, (0, .10, hz), (HALF, 0, 0), 48, 6), hexc(0xfff1aa), 'glow', 'head', emit=.55)
for i in range(24):
    a = TAU * i / 24; l = .42 if i % 2 == 0 else .345; q = (math.cos(a), math.sin(a))
    S(tube([(q[0] * .27, .10, hz + q[1] * .27), (q[0] * l, .10, hz + q[1] * l)], lambda t: .011 * (1 - t) + .001, 6), GOLD, 'metal', 'head')
# Praying hands and sleeves
for s, A in ((1, 'L'), (-1, 'R')):
    add(tube(curve([(s * .16, Y, Z + .72), (s * .215, Y - .06, Z + .56), (s * .10, Y - .19, Z + .50), (s * .018, Y - .235, Z + .56)], 5), lambda t: .058 - .024 * t + .02 * math.exp(-((t - .8) / .1) ** 2), 14), B, 'metal', 'arm' + A)
    add(ball(.045, (s * .014, Y - .25, Z + .62), (.34, .7, 1.75), 12, 10, (.25, 0, 0)), (.88, .82, .66), 'skin', 'fore' + A)
# Candles guttering on the carriage, censers on chains
for x, y, h in ((-.41, -.28, .13), (-.41, -.17, .09), (.41, -.26, .11), (.41, .02, .10), (-.41, .03, .15)):
    z = .80 if y < 0 else .87; add(cyl(.032, .028, h, (x, y, z), seg=12), (.86, .77, .58), 'wax'); add(place(ball(.016, (0, 0, 0), (1, 1, 2.6), 8, 8), (x, y, z + h + .035)), (1, .6, .2), 'flame', emit=1, vary=0, wear=0)
for s in (-1, 1):
    for k in range(6): add(ring(.016, .0045, (s * .42, -.52, .54 - k * .026), (HALF, 0, HALF * (k % 2)), 10, 5), GOLD, 'metal')
    add(place(lathe([(.0001, -.075), (.035, -.06), (.055, -.02), (.05, .02), (.028, .05), (.012, .075)], 14), (s * .42, -.52, .33)), B, 'metal'); add(ring(.054, .008, (s * .42, -.52, .32), seg=14, sides=6), (1, .4, .1), 'glow', emit=.7)
# Banner over the trail
vs, fs = [], []
for i in range(9):
    for j in range(9): u, v = j / 8 - .5, i / 8; vs.append((u * .5, .56 + v * .30 + .015 * math.sin(u * 14), 1.02 - v * .62 - .06 * (abs(u) < .2) * (i == 8)))
for i in range(8):
    for j in range(8): b = i * 9 + j; fs.append((b, b + 1, b + 10, b + 9))
bn = obj(vs, fs); m = bn.modifiers.new('t', 'SOLIDIFY'); m.thickness = .012; apply(bn); add(bn, lambda c: GOLD if abs(c.x) > .21 else TEAL, 'cloth')

o = join(); paint(o, ao_dist=.4)
at = {'hips': (0, 0, .5), 'hem': (0, 0, AXLE), 'prop': (0, -.08, .80), 'spine': (0, Y, Z + .1), 'chest': (0, Y, Z + .4), 'neck': (0, Y, Z + .8), 'head': (0, Y, Z + .84),
      'armL': (.16, Y, Z + .7), 'foreL': (.1, Y - .19, Z + .5), 'handL': (.02, Y - .23, Z + .56), 'armR': (-.16, Y, Z + .7), 'foreR': (-.1, Y - .19, Z + .5), 'handR': (-.02, Y - .23, Z + .56)}
export([rig(o, at), o], 'reliquary')
