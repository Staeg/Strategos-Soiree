"""Shared modelling kit. Every asset is built from parts that carry their own
colour, surface kind and bone, joined into one mesh with one material, so a
whole model is one draw call. Occlusion and wear are baked into the vertices:
there are no per-model textures to download."""
import bpy, math, os, sys
import numpy as np
from mathutils import Vector, Matrix, Euler, noise

TAU = math.tau
# Must match KINDS in packages/game/src/stage/surface.ts.
KINDS = ['wax', 'metal', 'stone', 'brick', 'cloth', 'leaf', 'glass', 'flame', 'floor', 'water', 'ground', 'roof', 'skin', 'cobble', 'glow', 'iron']

IVORY, GOLD, BRASS, BRONZE = (.84, .76, .60), (.78, .47, .13), (.56, .33, .095), (.30, .165, .065)
IRON, SOOT, TEAL, ROSE = (.075, .08, .095), (.03, .03, .035), (.022, .27, .25), (.40, .035, .07)

_parts = []

def hexc(h):
    """sRGB hex to linear."""
    c = [((h >> s) & 255) / 255 for s in (16, 8, 0)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)

def reset():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    _parts.clear()

def obj(verts, faces):
    me = bpy.data.meshes.new('m')
    me.from_pydata([tuple(v) for v in verts], [], faces)
    me.update()
    o = bpy.data.objects.new('o', me)
    bpy.context.collection.objects.link(o)
    return o

def place(o, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
    s = (scale,) * 3 if isinstance(scale, (int, float)) else scale
    o.data.transform(Matrix.LocRotScale(Vector(loc), Euler(rot), Vector(s)))
    return o

def lathe(profile, seg=32, shape=None, sx=1, sy=1, cap=True, arc=(0, TAU)):
    """Revolves (radius, height) pairs; `shape(theta, k, r, z)` may bend each point."""
    full = abs(arc[1] - arc[0] - TAU) < 1e-6
    n = seg if full else seg + 1
    vs, fs = [], []
    for k, (r, z) in enumerate(profile):
        for i in range(n):
            t = arc[0] + (arc[1] - arc[0]) * i / seg
            rr, zz = shape(t, k / (len(profile) - 1), r, z) if shape else (r, z)
            vs.append((math.cos(t) * rr * sx, math.sin(t) * rr * sy, zz))
    for k in range(len(profile) - 1):
        for i in range(seg if full else seg):
            j = (i + 1) % n
            fs.append((k * n + i, k * n + j, (k + 1) * n + j, (k + 1) * n + i))
    if cap and full:
        for k, flip in ((0, True), (len(profile) - 1, False)):
            if profile[k][0] > 1e-4:
                ring = [k * n + i for i in range(n)]
                fs.append(tuple(reversed(ring)) if flip else tuple(ring))
    return obj(vs, fs)

def tube(points, radius, seg=8, cap=True):
    """A pipe along points; radius is a number or a function of 0..1 along it."""
    P = [Vector(p) for p in points]
    vs, fs = [], []
    up = None
    for k, p in enumerate(P):
        d = (P[min(k + 1, len(P) - 1)] - P[max(k - 1, 0)]).normalized()
        if up is None: up = d.orthogonal().normalized()
        up = (up - d * up.dot(d)).normalized()
        side = d.cross(up)
        r = radius(k / (len(P) - 1)) if callable(radius) else radius
        for i in range(seg):
            a = TAU * i / seg
            vs.append(p + (up * math.cos(a) + side * math.sin(a)) * r)
    for k in range(len(P) - 1):
        for i in range(seg):
            j = (i + 1) % seg
            fs.append((k * seg + i, k * seg + j, (k + 1) * seg + j, (k + 1) * seg + i))
    if cap:
        fs.append(tuple(reversed(range(seg)))); fs.append(tuple((len(P) - 1) * seg + i for i in range(seg)))
    return obj(vs, fs)

def curve(pts, n=16):
    """Catmull-Rom through the points."""
    P = [Vector(p) for p in pts]; P = [2 * P[0] - P[1]] + P + [2 * P[-1] - P[-2]]
    out = []
    for i in range(1, len(P) - 2):
        for s in range(n):
            t = s / n; a, b, c, d = P[i - 1:i + 3]
            out.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out + [P[-2]]

def box(size, loc=(0, 0, 0), rot=(0, 0, 0), bevel=0, segs=1):
    x, y, z = (s / 2 for s in size)
    o = obj([(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z), (-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)],
            [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)])
    if bevel:
        m = o.modifiers.new('b', 'BEVEL'); m.width = bevel; m.segments = segs; m.harden_normals = False
        apply(o)
    return place(o, loc, rot)

def ball(r=1, loc=(0, 0, 0), scale=(1, 1, 1), seg=16, rings=10, rot=(0, 0, 0)):
    o = lathe([(max(1e-5, math.sin(math.pi * k / rings)) * r, -math.cos(math.pi * k / rings) * r) for k in range(rings + 1)], seg, cap=False)
    return place(o, loc, rot, scale)

def disc(r, loc=(0, 0, 0), rot=(0, 0, 0), seg=32):
    return place(lathe([(r, 0), (r * .5, 0), (.0001, 0)], seg, cap=False), loc, rot)

def cyl(r1, r2, h, loc=(0, 0, 0), rot=(0, 0, 0), seg=16):
    return place(lathe([(r1, 0), (r2, h)], seg), loc, rot)

def ring(R, r, loc=(0, 0, 0), rot=(0, 0, 0), seg=40, sides=8, arc=TAU):
    n = seg + (0 if arc >= TAU else 1)
    vs = [((R + r * math.cos(TAU * j / sides)) * math.cos(arc * i / seg), (R + r * math.cos(TAU * j / sides)) * math.sin(arc * i / seg), r * math.sin(TAU * j / sides)) for i in range(n) for j in range(sides)]
    fs = [(i * sides + j, ((i + 1) % n) * sides + j, ((i + 1) % n) * sides + (j + 1) % sides, i * sides + (j + 1) % sides) for i in range(seg) for j in range(sides)]
    return place(obj(vs, fs), loc, rot)

def apply(o):
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    o.modifiers.clear(); o.data = me
    return o

def subdivide(o, levels=1, simple=False):
    m = o.modifiers.new('s', 'SUBSURF'); m.levels = levels
    if simple: m.subdivision_type = 'SIMPLE'
    return apply(o)

def warp(o, fn):
    for v in o.data.vertices: v.co = fn(v.co.copy())
    o.data.update()
    return o

def rough(o, amount, scale=1, seed=0):
    """Pushes the surface about with noise, along its normals."""
    ns = [v.normal.copy() for v in o.data.vertices]
    for v, n in zip(o.data.vertices, ns): v.co += n * (noise.noise(v.co * scale + Vector((seed * 7.1, 0, 0))) * amount)
    o.data.update()
    return o

def add(o, color, kind, bone='hips', emit=0, smooth=45, vary=.10, wear=.5):
    """Finishes a part. `color` may be a function of position; `bone` a name or position -> {bone: weight}."""
    me = o.data
    me.shade_smooth()
    me.set_sharp_from_angle(angle=math.radians(smooth))
    n = len(me.vertices)
    cols = np.ones((n, 4), np.float32)
    for i, v in enumerate(me.vertices):
        c = color(v.co) if callable(color) else color
        f = 1 + vary * (noise.noise(v.co * 3.1) + .6 * noise.noise(v.co * 9.7))
        cols[i] = (c[0] * f, c[1] * f, c[2] * f, wear)
    a = me.attributes.new('alb', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', cols.ravel())
    uv = me.uv_layers.new(name='UVMap')
    uv.data.foreach_set('uv', np.tile(np.array([(KINDS.index(kind) + .5) / 16, emit], np.float32), len(me.loops)))
    if bone:
        groups = {}
        for v in me.vertices:
            for b, w in (bone(v.co).items() if callable(bone) else ((bone, 1),)):
                if w > .004:
                    if b not in groups: groups[b] = o.vertex_groups.new(name=b)
                    groups[b].add([v.index], w, 'REPLACE')
    _parts.append(o)
    return o

def join():
    bpy.ops.object.select_all(action='DESELECT')
    for o in _parts: o.select_set(True)
    o = bpy.context.view_layer.objects.active = _parts[0]
    bpy.ops.object.join()
    _parts.clear()
    if not o.data.materials: o.data.materials.append(bpy.data.materials.new('surface'))
    return o

def cycles(samples):
    bpy.ops.preferences.addon_enable(module='cycles')
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    p = bpy.context.preferences.addons['cycles'].preferences
    try:
        p.compute_device_type = 'OPTIX'; p.get_devices()
        for d in p.devices: d.use = d.type == 'OPTIX'
        sc.cycles.device = 'GPU'
    except Exception: sc.cycles.device = 'CPU'
    sc.cycles.samples = samples
    sc.render.bake.target = 'VERTEX_COLORS'
    return sc

def bake(o, kind, samples, **kw):
    """Bakes into a point colour attribute and returns it as an (n, 3) array."""
    cycles(samples)
    me = o.data
    a = me.color_attributes.new('bk', 'FLOAT_COLOR', 'POINT')
    me.color_attributes.active_color = a
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.bake(type=kind, target='VERTEX_COLORS', **kw)
    a = me.color_attributes['bk']
    out = np.empty(len(me.vertices) * 4, np.float32); a.data.foreach_get('color', out)
    me.color_attributes.remove(a)
    return out.reshape(-1, 4)[:, :3]

def convexity(me):
    """How far each vertex stands proud of its neighbours: edges > 0, creases < 0."""
    n = len(me.vertices)
    co = np.empty(n * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    no = np.empty(n * 3, np.float32); me.vertices.foreach_get('normal', no); no = no.reshape(-1, 3)
    e = np.empty(len(me.edges) * 2, np.int32); me.edges.foreach_get('vertices', e); e = e.reshape(-1, 2)
    acc, cnt = np.zeros(n), np.zeros(n)
    for a, b in ((0, 1), (1, 0)):
        d = co[e[:, a]] - co[e[:, b]]; d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-9
        np.add.at(acc, e[:, a], (d * no[e[:, a]]).sum(1)); np.add.at(cnt, e[:, a], 1)
    return acc / np.maximum(cnt, 1)

def paint(o, light=None, ao_dist=.6, samples=64, ao_floor=.22, patina=0):
    """Colour x occlusion x worn edges (or x baked light), square-rooted so 8 bits hold the darks."""
    me = o.data
    alb = np.empty(len(me.vertices) * 4, np.float32); me.attributes['alb'].data.foreach_get('color', alb); alb = alb.reshape(-1, 4)
    edge = np.clip(convexity(me), -.6, .6)
    col = alb[:, :3] * (1 + (edge * alb[:, 3] * 1.3)[:, None])
    if light is None:
        w = bpy.context.scene.world or bpy.data.worlds.new('w'); bpy.context.scene.world = w
        w.light_settings.distance = ao_dist
        ao = np.clip(bake(o, 'AO', samples)[:, 0], 0, 1)
        # Occlusion falls towards a warm brown, not black: painted, not photographed.
        k = (ao_floor + (1 - ao_floor) * ao)[:, None]
        if patina:  # brass greens and blackens where no hand has polished it
            ks = np.zeros(len(me.vertices)); uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers['UVMap'].data.foreach_get('uv', uv); li = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', li); ks[li] = np.floor(uv[::2] * 16)
            q = ((ks == KINDS.index('metal')) * patina * np.clip((1 - ao) * 1.7 - .25 - edge, 0, 1))[:, None]; col = col * (1 - q) + np.array([.085, .125, .095]) * q
        col = col * (k * np.array([1, 1, 1]) + (1 - k) * np.array([.16, .05, .02]))
    else: col = col * light
    me.attributes.remove(me.attributes['alb'])
    out = np.ones((len(me.vertices), 4), np.float32); out[:, :3] = np.sqrt(np.clip(col, 0, 1))
    c = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', out.ravel())
    me.color_attributes.active_color = c
    me.color_attributes.render_color_index = 0

# The one skeleton every hero shares: name -> (parent, head). Facing -Y in Blender, +Z in the game.
BONES = {
    'root': (None, (0, 0, 0)), 'hips': ('root', (0, 0, 1.0)), 'hem': ('hips', (0, 0, .55)), 'spine': ('hips', (0, 0, 1.15)), 'chest': ('spine', (0, 0, 1.4)),
    'neck': ('chest', (0, 0, 1.68)), 'head': ('neck', (0, 0, 1.82)),
    'armL': ('chest', (.2, 0, 1.6)), 'foreL': ('armL', (.44, 0, 1.36)), 'handL': ('foreL', (.6, -.14, 1.14)),
    'armR': ('chest', (-.2, 0, 1.6)), 'foreR': ('armR', (-.44, 0, 1.36)), 'handR': ('foreR', (-.6, -.14, 1.14)),
    'prop': ('hips', (0, 0, 1.0)),
}

def skeleton(moved=None):
    arm = bpy.data.objects.new('rig', bpy.data.armatures.new('rig'))
    bpy.context.collection.objects.link(arm)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode='EDIT')
    for name, (parent, head) in BONES.items():
        b = arm.data.edit_bones.new(name)
        b.head = Vector((moved or {}).get(name, head)); b.tail = b.head + Vector((0, 0, .1))
        if parent: b.parent = arm.data.edit_bones[parent]
    bpy.ops.object.mode_set(mode='OBJECT')
    return arm

def rig(o, moved=None):
    arm = skeleton(moved)
    o.parent = arm
    m = o.modifiers.new('rig', 'ARMATURE'); m.object = arm
    return arm

def export(objs, name):
    out = sys.argv[sys.argv.index('--') + 1]
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(out, name + '.glb'), export_format='GLB', use_selection=True,
        export_vertex_color='ACTIVE', export_animations=False, export_skins=True, export_all_influences=False, export_yup=True, export_apply=False)
    print('ASSET', name, sum(len(o.data.vertices) for o in objs if o.type == 'MESH'), 'verts')

def dense(o, step):
    """Splits long edges, so baked light has vertices to live on."""
    import bmesh
    bm = bmesh.new(); bm.from_mesh(o.data)
    for _ in range(9):
        es = [e for e in bm.edges if e.calc_length() > step]
        if not es: break
        bmesh.ops.subdivide_edges(bm, edges=es, cuts=1, use_grid_fill=True)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    bm.to_mesh(o.data); bm.free(); o.data.update()
    return o

def group(start):
    """Joins every part added since `start` into one stamp, out of the way until it is used."""
    global _parts
    mine = _parts[start:]; del _parts[start:]
    bpy.ops.object.select_all(action='DESELECT')
    for o in mine: o.select_set(True)
    bpy.context.view_layer.objects.active = mine[0]
    if len(mine) > 1: bpy.ops.object.join()
    me = mine[0].data.copy(); bpy.data.objects.remove(mine[0])
    return me

def mark(): return len(_parts)

def stamp(me, loc=(0, 0, 0), turn=0, scale=1, tint=None):
    m = me.copy()
    if tint:
        a = m.attributes['alb']; c = np.empty(len(m.vertices) * 4, np.float32); a.data.foreach_get('color', c); c = c.reshape(-1, 4); c[:, :3] *= tint; a.data.foreach_set('color', c.ravel())
    o = bpy.data.objects.new('s', m); bpy.context.collection.objects.link(o)
    place(o, loc, (0, 0, turn), scale); _parts.append(o)
    return o

def light(kind, loc, color, power, size=1, aim=None):
    d = bpy.data.lights.new('l', kind); d.color = color; d.energy = power
    if kind == 'AREA': d.size = size
    elif kind == 'POINT': d.shadow_soft_size = size
    o = bpy.data.objects.new('l', d); o.location = loc
    if aim: o.rotation_euler = (Vector(aim) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.collection.objects.link(o)

# ---- repeated things ----------------------------------------------------------
# Exported once, with a list of where they stand; copies exist here only to cast occlusion on the ground.
_kinds, _places = {}, {}

def repeat(name, me):
    """Names a stamp as something the game will draw many of."""
    _kinds[name] = me; _places[name] = []; me['repeat'] = name
    return me

def put(me, loc=(0, 0, 0), turn=0, scale=1, tint=(1, 1, 1)):
    o = bpy.data.objects.new('copy', me); o.location = loc; o.rotation_euler = (0, 0, turn); o.scale = (scale,) * 3
    bpy.context.collection.objects.link(o)
    _places[me['repeat']].append([round(x, 3) for x in (*loc, turn, scale, *(math.sqrt(t) for t in tint))])

def repeated(**kw):
    """Paints each repeated thing on its own and returns them with their placements."""
    out = []
    for o in [o for o in bpy.data.objects if o.name.startswith('copy')]: bpy.data.objects.remove(o)
    for i, (name, me) in enumerate(_kinds.items()):
        o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
        if not me.materials: me.materials.append(bpy.data.materials.new('surface'))
        hidden = [h for h in bpy.data.objects if h is not o and not h.hide_render]
        for h in hidden: h.hide_render = True
        paint(o, **kw)
        for h in hidden: h.hide_render = False
        out.append(o)
    return out, dict(_places)

def notes(name, data):
    import json
    json.dump(data, open(os.path.join(sys.argv[sys.argv.index('--') + 1], name + '.json'), 'w'), separators=(',', ':'))
