"""Her face, on its own: wax over nothing, heavy-lidded, one cheek starting to run."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sculpt import *

WAX, WAXD = (.62, .48, .32), (.46, .26, .11)

RUNS = [
    ([(.098, -.348, -.040), (.104, -.342, -.105), (.112, -.327, -.170), (.110, -.320, -.232)], .0045, .0065, .0125),
    ([(.150, -.330, -.040), (.160, -.306, -.110), (.166, -.288, -.160)], .0040, .0055, .0105),
    ([(-.120, -.348, -.040), (-.128, -.334, -.110), (-.132, -.314, -.200), (-.126, -.306, -.300), (-.118, -.303, -.372)], .0045, .0075, .0135),
    ([(-.176, -.308, -.035), (-.186, -.272, -.100), (-.190, -.250, -.140)], .0038, .0052, .0100),
]
UP = [(-.078, -.332, -.293), (-.046, -.364, -.283), (-.018, -.380, -.2735), (0, -.380, -.2785), (.018, -.380, -.2735), (.046, -.364, -.283), (.080, -.330, -.287)]
LO = [(-.066, -.338, -.303), (-.030, -.368, -.3155), (0, -.374, -.3185), (.030, -.368, -.3155), (.068, -.336, -.299)]
SLIT = [(-.086, -.334, -.297), (-.046, -.386, -.2965), (-.016, -.403, -.2935), (0, -.403, -.2965), (.016, -.403, -.2935), (.046, -.386, -.2945), (.088, -.332, -.287)]
def near(p, pts):
    p = Vector(p); best = 9
    for a, b in zip(pts, pts[1:]):
        a, b = Vector(a), Vector(b); h = max(0, min(1, (p - a).dot(b - a) / (b - a).length_squared)); best = min(best, (p - a - h * (b - a)).length)
    return best

def face(step=.0075, asleep=False):
    """Head height is 1, facing -Y, eyes at z = 0."""
    c = Clay((-.44, -.60, -.62), (.44, .52, .56), step)
    c.on(c.ell((0, .08, .14), (.325, .385, .37)), 0)
    c.on(c.ell((0, -.10, -.08), (.243, .265, .36)), .13)
    for s in (-1, 1):
        c.on(c.cap((s * .185, .02, -.20), (s * .050, -.265, -.400), .060, .045), .16)      # jaw
        c.on(c.ell((s * .160, -.225, -.092), (.080, .070, .048), R(0, s * 14, s * 30)), .10)    # cheekbone
        c.cut(c.ell((s * .175, -.335, -.255), (.050, .05, .085), R(0, s * 14, 0)), .13)      # hollow beneath it
        c.on(c.path([(s * .045, -.335, .075), (s * .12, -.335, .112), (s * .19, -.275, .096)], lambda t: .026 - .010 * t), .085)  # brow
        c.cut(c.ell((s * .122, -.375, .010), (.074, .065, .046)), .06)                      # socket
        c.cut(c.ell((s * .285, -.10, .06), (.05, .13, .12)), .10)                           # temple
    c.on(c.ell((0, -.312, -.415), (.052, .050, .045)), .07)                                 # chin
    c.press(c.cap((-.05, -.36, -.385), (.05, -.36, -.385), .004), .010, .022)               # fold under the lip
    # Nose: long, narrow, a little arch in it
    c.on(c.path([(0, -.325, .075), (0, -.362, .00), (0, -.405, -.085), (0, -.436, -.150)], lambda t: .019 + .013 * t), .045)
    c.on(c.ell((0, -.437, -.162), (.029, .029, .025)), .022); c.on(c.ell((0, -.365, -.135), (.030, .060, .062)), .03)
    for s in (-1, 1):
        c.on(c.ell((s * .034, -.392, -.176), (.021, .034, .021), R(0, 0, s * -18)), .018)
        c.cut(c.ell((s * .017, -.422, -.193), (.0095, .017, .012), R(0, 0, s * -16)), .010)
        c.press(c.path([(s * .056, -.385, -.165), (s * .078, -.355, -.215), (s * .092, -.325, -.275)], .003), .007, .020)
    # Muzzle and mouth: closed, amused, turned down at one end
    c.on(c.ell((0, -.282, -.292), (.098, .078, .085)), .10)
    c.press(c.cap((0, -.372, -.208), (0, -.372, -.246), .004), .009, .011)
    c.on(c.path(UP, lambda t: .0060 + .0135 * math.sin(math.pi * t) ** .75), .009)
    c.on(c.path(LO, lambda t: .0060 + .0190 * math.sin(math.pi * t) ** .85), .010)
    c.cut(c.path(SLIT, .0022), .009)
    for s in (-1, 1): c.press(c.ell((s * .089, -.328, -.294), (.004, .008, .004)), .012, .014)
    # Eyelids: a shell over each eye, slit where she can be bothered to look out
    for s in (-1, 1):
        e = (s * .122, -.272, -.004); shell = c.ell(e, (.0830, .0815, .0775)); inner = c.ell(e, (.0705, .0700, .0680))
        def at(az, el, r=.0760): az, el = math.radians(az), math.radians(el); return (e[0] + s * math.sin(az) * math.cos(el) * r, e[1] - math.cos(az) * math.cos(el) * r, e[2] + math.sin(el) * r)
        A = [-52, -40, -26, -12, 4, 20, 36, 50]; E = [-9, -4, 0, 2, 3, 2.5, 0, -5]; W = [.002, .0065, .0115, .0142, .0150, .0135, .0090, .0025]
        slit = c.path([at(a, l) for a, l in zip(A, E)], lambda t: float(np.interp(t, np.linspace(0, 1, 8), W)))
        c.on(shell, .020)
        c.press(c.path([at(a, l, .0845) for a, l in zip([-50, -30, -8, 16, 40, 58], [16, 34, 42, 41, 30, 10])], .002), .0075, .010)   # crease of the lid
        c.press(c.path([at(a, l, .080) for a, l in zip([-40, -18, 8, 34], [-30, -39, -40, -30])], .002), .006, .012)                  # tired beneath
        c.on(c.path([at(a, l + w * 640, .0825) for a, l, w in zip(A, E, W)], .0034), .007)                                        # thick lash line
        if asleep: c.press(c.path([at(a, l, .083) for a, l in zip([-52, -34, -12, 12, 34, 52], [-20, -31, -36, -36, -31, -20])], .0012), .016, .0065)
        else: c.cut(slit, .005); c.cut(inner, .003)
    # Wax: tears that have run and set, and one cheek beginning to slide
    for pts, r0, r1, bead in RUNS:
        c.on(c.path(pts, lambda t: r0 + (r1 - r0) * t), .014); c.on(c.ell(pts[-1], (bead * .9, bead * .7, bead * 1.25)), .016)
    # Ears, small and set back
    for s in (-1, 1):
        c.on(c.ell((s * .262, .03, -.035), (.022, .050, .078), R(-12, s * 10, s * 16)), .018); c.cut(c.ell((s * .288, .015, -.030), (.016, .026, .046), R(-12, 0, s * 16)), .014)
        c.on(c.ell((s * .262, .010, -.108), (.016, .024, .026)), .015)
    return c

def eyes(): return [(s * .122, -.272, -.004) for s in (-1, 1)]

def face_paint(p):
    x, y, z = p; a = abs(x); col = WAX
    col = lerp(col, (.50, .15, .08), .42 * math.exp(-(((a - .175) / .075) ** 2 + ((z + .13) / .062) ** 2)) * (y < -.12))                       # rouge
    if y < -.30 and -.36 < z < -.24:
        q = min(near(p, UP) - .0165 * max(0, 1 - (a / .088) ** 2.2) ** .5, near(p, LO) - .0215 * max(0, 1 - (a / .078) ** 2.2) ** .5)
        col = lerp(col, (.30, .012, .012), float(smooth(.0125, .0060, q))); col = lerp(col, (.035, .004, .004), .9 * math.exp(-(near((x, y, z), SLIT) / .0085) ** 2 * (1 if y > -.392 else 1)))
    lid = math.exp(-(((a - .126) / .085) ** 4 + ((z - .022) / .030) ** 4)) * (y < -.255); col = lerp(col, (.085, .030, .030), .82 * lid)      # smoke on the lids
    under = math.exp(-(((a - .125) / .075) ** 2 + ((z + .034) / .020) ** 2)) * (y < -.25); col = lerp(col, (.16, .06, .04), .6 * under)
    brow = math.exp(-((z - (.094 + .10 * a - .75 * max(0, a - .14) ** 1.15)) / .0085) ** 2) * (.045 < a < .235) * (y < -.15) * min(1, (a - .045) / .03) * min(1, max(0, (.215 - a) / .06)); col = lerp(col, (.06, .018, .010), .95 * brow)
    # soot under each tear
    if y < -.18 and z < 0:
        q = min(near(p, r[0]) for r in RUNS); col = lerp(col, (.17, .065, .035), .75 * math.exp(-(max(0, q - .006) / .007) ** 2)); 
        if q < .006: col = lerp(col, (.74, .58, .36), .8)
    mole = math.exp(-(((x + .062) ** 2 + (z + .232) ** 2) / .0052 ** 2)); col = lerp(col, (.03, .012, .01), min(1, mole * 1.3) * (y < -.3))
    return col

def build_head(M, bone='head', step=.0058, hidden=False):
    """Places the face with matrix M (head-height units to the model)."""
    o = relax(face(step).mesh(), 1, .35); 
    import bmesh; from duchess_hair import slim_keep, finish
    if hidden:      # nobody will see the back of her skull under all that wax
        bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z > .27 or v.co.y > .16], context='VERTS'); bm.to_mesh(o.data); bm.free()
    cs = [face_paint(v.co) for v in o.data.vertices]
    keen = lambda p: float(smooth(-.16, -.24, p.y)) * max(math.exp(-((abs(p.x) - .125) / .10) ** 2 - (p.z / .10) ** 2), math.exp(-(p.x / .11) ** 4 - ((p.z + .29) / .07) ** 4), .35)
    o = slim_keep(o, cs, .28, keen); o.data.transform(M); finish(o, 'skin', bone, wear=.15)
    for e in eyes():
        b = ball(.0690, e, seg=48, rings=60, rot=(HALF, 0, 0)); g = Vector((e[0] * .10, -1, -.10)).normalized()
        cs = []
        for v in b.data.vertices:
            a = math.degrees((v.co - Vector(e)).normalized().angle(g)); t = math.atan2(v.co.z - e[2], v.co.x - e[0])
            cs.append((.004, .002, .002) if a < 9 else lerp((1.0, .36, .04), (.45, .09, .01), min(1, (a - 9) / 15) * (.75 + .25 * math.sin(t * 23))) if a < 25 else (.02, .008, .005) if a < 28 else (.62, .50, .36))
        b.data.transform(M); it2 = iter(cs); add(b, lambda _: next(it2), 'glass', bone, emit=.25, smooth=180, vary=0, wear=0)
HALF = math.pi / 2

if __name__ == '__main__':
    reset(); build_head(Matrix())
    preview('face', [(0, .02, 2.5), (-38, .05, 2.5), (88, 0, 2.5)], aim=(0, -.05, -.03), key=.5)
