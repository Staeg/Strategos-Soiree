"""The Tallow Duchess: a tall candle in a melting wax gown, a flame for a head."""
import os, sys; sys.path.insert(0, os.path.dirname(__file__))
from lib import *
reset()
WAX, WAX2, ORANGE = (.76, .63, .42), (.66, .45, .24), hexc(0xf0882a)

def smooth(a, b, x): t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def gown_bone(co):
    w = smooth(1.05, .25, co.z) * .85
    return {'hem': w, 'hips': 1 - w}
def warm(co):
    """Wax glows warmer towards the flame and dirtier at the hem."""
    k = smooth(0, 1.6, co.z); d = smooth(.35, 0, co.z)
    c = [WAX2[i] * (1 - k) + WAX[i] * k for i in range(3)]
    return [c[i] * (1 - d * (.35, .5, .6)[i]) for i in range(3)]

def drips(theta, seed, n):
    """0..1: how far a run of wax has slid down at this angle."""
    s = 0
    for i in range(n):
        a = TAU * (i + .33 * math.sin(i * 7.3 + seed)) / n; w = .10 + .05 * math.sin(i * 3.1 + seed)
        d = math.atan2(math.sin(theta - a), math.cos(theta - a))
        s = max(s, math.exp(-(d / w) ** 2) * (.45 + .55 * abs(math.sin(i * 5.7 + seed * 2))))
    return s

def tier(top, bottom, r0, r1, seed, n, drop, seg=112, folds=11):
    """One wax skirt: hangs from `top`, its rim running down in drips."""
    prof = [(r0 + (r1 - r0) * (t ** .72), top + (bottom - top) * t) for t in [k / 15 for k in range(16)]]
    def shape(th, t, r, z):
        d = drips(th, seed, n)
        pleat = 1 + .075 * t * math.cos(folds * th + seed + 1.3 * math.sin(2 * th + seed))
        z -= d * drop * t ** 4
        bulge = .022 * d * smooth(.45, .9, t) + .02 * math.exp(-((t - .97) / .05) ** 2)
        return r * pleat + bulge, z
    o = lathe(prof, seg, shape, cap=False)
    m = o.modifiers.new('t', 'SOLIDIFY'); m.thickness = .022; m.offset = -1
    apply(o)
    add(o, warm, 'wax', gown_bone, wear=.7, smooth=70)

tier(1.16, .05, .15, .80, 1.0, 15, .06, folds=13)
tier(1.17, .42, .16, .66, 2.2, 13, .24)
tier(1.18, .74, .165, .47, 4.1, 11, .22, folds=9)
tier(1.19, .98, .17, .31, 5.3, 9, .16, seg=80, folds=7)
# The puddle she leaves
pool = lathe([(1.0, 0), (.97, .018), (.86, .035), (.55, .04), (.0001, .035)], 72, lambda t, k, r, z: (r * (1 + .10 * math.sin(3 * t + 1) + .06 * math.sin(7 * t)), z), cap=False)
add(pool, WAX2, 'wax', 'root', smooth=80)
for i in range(7):
    a = i * 2.4 + .4; add(ball(.05 + .03 * (i % 3), (math.cos(a) * (.97 + .03 * (i % 4)), math.sin(a) * (.97 + .03 * (i % 4)), .006), (1, 1, .28), 12, 6), WAX2, 'wax', 'root')

# Bodice: corseted, brass busks, team sash
torso = lathe([(.17, 1.14), (.150, 1.20), (.142, 1.27), (.160, 1.36), (.195, 1.46), (.205, 1.53), (.185, 1.60), (.12, 1.665), (.066, 1.70)], 40, sx=1.08, sy=.80)
add(torso, warm, 'wax', lambda c: {'spine': smooth(1.45, 1.25, c.z), 'chest': 1 - smooth(1.45, 1.25, c.z)}, wear=.4)
corset = lathe([(.176, 1.15), (.156, 1.205), (.148, 1.27), (.167, 1.36), (.201, 1.45), (.207, 1.475)], 40, lambda t, k, r, z: (r + .004 * math.cos(20 * t), z + .035 * k ** 3 * math.cos(2 * t + math.pi)), sx=1.09, sy=.82, cap=False)
add(corset, (.016, .125, .115), 'cloth', 'spine')
for i in range(6): add(ball(.011, (0, -.128 - .0065 * i, 1.19 + i * .045), seg=8, rings=6), GOLD, 'metal', 'spine')
add(ring(.172, .013, (0, 0, 1.165), seg=40), GOLD, 'metal', 'spine')
sash = lathe([(.182, 1.10), (.200, 1.13), (.196, 1.17), (.176, 1.19)], 40, sx=1.06, sy=.9, cap=False)
add(sash, TEAL, 'cloth')
# Bustle bow and trailing ribbons in the team's colour
for s in (-1, 1):
    add(ball(.13, (s * .13, .21, 1.13), (1.15, .5, .72), 18, 10, (0, s * .35, s * .3)), TEAL, 'cloth', 'hips')
    pts = curve([(s * .04, .22, 1.12), (s * .13, .38, .92), (s * .17, .58, .58), (s * .27, .74, .22)], 6)
    vs, fs = [], []
    for k, p in enumerate(pts):
        w = .05 + .05 * k / len(pts); vs += [(p.x - w, p.y, p.z), (p.x, p.y + .025, p.z + .01), (p.x + w, p.y, p.z)]
        if k: b = k * 3; fs += [(b - 3, b - 2, b + 1, b), (b - 2, b - 1, b + 2, b + 1)]
    rb = obj(vs, fs); m = rb.modifiers.new('t', 'SOLIDIFY'); m.thickness = .012; apply(rb)
    add(rb, TEAL, 'cloth', gown_bone)
add(ball(.05, (0, .245, 1.13), seg=12, rings=8), GOLD, 'metal')

# High ruffed collar: a fan of ribs behind the flame
n = 56; vs, fs = [], []
for i in range(n + 1):
    a = math.radians(-28 + 236 * i / n); f = .5 + .5 * math.cos(i * math.pi / 2)
    for k in range(7):
        t = k / 6; r = .085 + .30 * t ** 1.1; lift = .30 * t * (.55 + .45 * max(0, math.sin(a)))
        vs.append((math.cos(a) * r * 1.05, math.sin(a) * r * .72 + .02, 1.665 + lift + .018 * f * t + .03 * t * t * abs(math.cos(i * math.pi / 8))))
for i in range(n):
    for k in range(6): b = i * 7 + k; fs.append((b, b + 7, b + 8, b + 1))
c = obj(vs, fs); m = c.modifiers.new('t', 'SOLIDIFY'); m.thickness = .008; apply(c)
add(c, lambda co: (.74, .66, .50) if co.z < 1.86 else (.56, .34, .11), 'cloth', 'chest', smooth=60)
add(ring(.088, .014, (0, .01, 1.672), seg=28), GOLD, 'metal', 'chest')
add(ball(.022, (0, -.098, 1.655), seg=10, rings=6), ORANGE, 'glass', 'chest', emit=.5)

# Neck and head: a candle in a crown-shaped holder, melted at the lip
def lip(t, k, r, z): d = drips(t, 3.3, 7); return r + .008 * d * (1 - abs(2 * k - 1)), z - (.0 if k < .5 else .02 * d)
candle = lathe([(.070, 1.67), (.058, 1.74), (.056, 1.80), (.075, 1.85), (.092, 1.90), (.094, 1.97), (.098, 2.045), (.092, 2.07), (.075, 2.062), (.045, 2.03), (.0001, 2.02)], 36, lip, cap=False)
add(candle, lambda c: (.95, .78, .50) if c.z > 1.95 else WAX, 'wax', lambda c: {'head': 1} if c.z > 1.82 else {'neck': 1}, emit=.10, smooth=70)
for i in range(7):
    a = i * TAU / 7 + .3; l = .07 + .06 * abs(math.sin(i * 4.1))
    add(tube([(math.cos(a) * .099, math.sin(a) * .099, 2.05), (math.cos(a) * .108, math.sin(a) * .108, 2.03 - l * .5), (math.cos(a) * .106, math.sin(a) * .106, 2.03 - l)], lambda t: .011 + .008 * t, 8), WAX, 'wax', 'head')
holder = lathe([(.06, 1.845), (.10, 1.852), (.155, 1.875), (.165, 1.895), (.150, 1.898), (.098, 1.885)], 36, cap=False)
add(holder, GOLD, 'metal', 'head')
for i in range(9):
    a = i * TAU / 9 + TAU / 18; big = i % 3 == 0
    add(tube([(math.cos(a) * .16, math.sin(a) * .16, 1.89), (math.cos(a) * .172, math.sin(a) * .172, 1.96), (math.cos(a) * .165, math.sin(a) * .165, 2.06 if big else 2.0)], lambda t: .011 * (1 - t) + .002, 6), GOLD, 'metal', 'head')
    add(ball(.013 if big else .009, (math.cos(a) * .165, math.sin(a) * .165, 2.07 if big else 2.005), seg=8, rings=6), ORANGE, 'glass', 'head', emit=.6)
# A porcelain half-mask hung before the flame: the face she wears for company
mask = lathe([(.112, 1.90), (.118, 1.95), (.119, 2.0), (.113, 2.05), (.098, 2.09)], 22, lambda t, k, r, z: (r + .02 * math.exp(-((t - 1.5 * math.pi) / .13) ** 2) * math.sin(math.pi * k), z), cap=False, arc=(math.pi * 1.17, math.pi * 1.83))
m = mask.modifiers.new('t', 'SOLIDIFY'); m.thickness = .007; apply(mask)
add(mask, (.90, .86, .78), 'skin', 'head', smooth=70)
for s in (-1, 1):
    add(ball(.030, (s * .048, -.106, 2.006), (1.15, .42, .66), 14, 8, (0, s * -.18, s * .42)), (.012, .006, .004), 'skin', 'head', wear=0)
    add(ball(.011, (s * .045, -.1165, 2.003), (1.1, .5, 1), 10, 6), (1.0, .42, .08), 'glow', 'head', emit=1)
    add(tube([(s * .016, -.123, 2.036), (s * .05, -.113, 2.056), (s * .084, -.086, 2.044)], lambda t: .006 - .004 * t, 5), (.05, .02, .01), 'skin', 'head')
    add(tube([(s * .048, -.110, 1.985), (s * .050, -.1125, 1.95), (s * .049, -.111, 1.915)], lambda t: .0045 - .003 * t, 5), (.05, .02, .01), 'skin', 'head')
add(ball(.013, (0, -.119, 1.93), (1.25, .5, .75), 10, 6), (.45, .03, .02), 'skin', 'head')
# Flame: outer and core, bent by the shader
wick = tube([(0, 0, 2.02), (.004, 0, 2.09)], .006, 6); add(wick, SOOT, 'iron', 'head')
for r, h, c, e in ((.085, .50, (1, .36, .05), .72), (.048, .30, (1, .80, .36), 1)):
    f = lathe([(r * (math.sin(math.pi * min(1, t ** .62)) ** .9 + .001), 2.055 + h * t) for t in [k / 14 for k in range(15)]], 18, cap=False)
    add(f, c, 'flame', 'head', emit=e, smooth=180, vary=0, wear=0)

# Arms: leg-of-mutton sleeves, long gloves, longer fingers
for s, S in ((1, 'L'), (-1, 'R')):
    arm, fore, hand = Vector((s * .2, 0, 1.6)), Vector((s * .44, 0, 1.36)), Vector((s * .6, -.14, 1.14))
    puff = ball(.135, (0, 0, 0), (1, .95, 1.2), 28, 16)
    warp(puff, lambda c: c * (1 + .07 * math.cos(9 * math.atan2(c.y, c.x))))
    place(puff, arm.lerp(fore, .36), (0, -s * .78 if s > 0 else .78, 0))
    add(puff, lambda c: (.020, .155, .143), 'cloth', 'arm' + S)
    add(tube([arm.lerp(fore, .55), arm.lerp(fore, .8), fore], lambda t: .058 - .014 * t, 14), WAX, 'wax', 'arm' + S)
    add(ring(.056, .010, arm.lerp(fore, .74), (0, s * 2.36, 0), 20, 6), GOLD, 'metal', 'arm' + S)
    add(ball(.047, fore, seg=14, rings=8), WAX, 'wax', 'fore' + S)
    add(tube([fore, fore.lerp(hand, .5), hand], lambda t: .046 - .020 * t, 14), WAX, 'wax', 'fore' + S)
    d = (hand - fore).normalized()
    # Lace of wax at the elbow
    lace = lathe([(.046, 0), (.075, -.05), (.095, -.13)], 24, lambda t, k, r, z: (r, z - .07 * drips(t, s + 2, 6) * k), cap=False)
    m = lace.modifiers.new('t', 'SOLIDIFY'); m.thickness = .006; apply(lace); place(lace, fore + Vector((0, 0, .02)))
    add(lace, WAX, 'wax', 'fore' + S, smooth=70)
    add(ball(.034, hand + d * .03, (.8, .8, 1.25), 12, 8), WAX, 'wax', 'hand' + S)
    side = d.cross(Vector((s, 0, 0))).normalized()
    for f in range(4):
        o = side * ((f - 1.5) * .017); b = hand + d * .06 + o
        add(tube([b, b + d * .055 + Vector((0, -.012, 0)), b + d * .11 + Vector((-s * .012, -.04, 0))], lambda t: .0095 - .005 * t, 7), WAX, 'wax', 'hand' + S)

# Her weapon: a candle-snuffer as tall as a halberd, held upright in the right hand
hx, hy = -.62, -.20
add(tube([(hx, hy, .12), (hx, hy, 1.0), (hx, hy, 2.02)], .015, 12), IRON, 'iron', 'handR')
for z in (.14, .55, .98, 1.26, 1.72, 2.0): add(place(lathe([(.016, -.02), (.028, -.008), (.028, .008), (.016, .02)], 14), (hx, hy, z)), GOLD, 'metal', 'handR')
add(tube(curve([(hx, hy, 2.0), (hx + .02, hy, 2.20), (hx - .10, hy, 2.33), (hx - .24, hy, 2.27), (hx - .27, hy, 2.17)], 5), .012, 10), GOLD, 'metal', 'handR')
add(place(lathe([(.105, -.20), (.098, -.17), (.070, -.08), (.030, -.01), (.012, .03)], 24, cap=False), (hx - .27, hy, 2.14)), GOLD, 'metal', 'handR')
add(place(lathe([(.090, -.19), (.060, -.08), (.0001, -.03)], 20, cap=False), (hx - .27, hy, 2.14)), (1, .35, .06), 'glow', 'handR', emit=.6)
add(place(lathe([(.045, -.0), (.034, .10), (.0001, .30)], 4), (hx, hy, 2.05), (0, 0, .785), (.45, 1, 1)), (.62, .60, .56), 'metal', 'handR', smooth=20)
add(place(lathe([(.030, 0), (.0001, -.12)], 8), (hx, hy, .12)), GOLD, 'metal', 'handR')

o = join(); paint(o, ao_dist=.45)
export([rig(o), o], 'duchess')
