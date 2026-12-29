"""Clay. Forms are distance fields: blended, carved and creased at full
resolution, then skinned with a mesh. Used for faces, hands and anything that
grew rather than being turned or cast."""
from lib import *
import openvdb

def V(*a): return np.array(a, np.float32)
def R(rx=0, ry=0, rz=0): return np.array(Euler((math.radians(rx), math.radians(ry), math.radians(rz))).to_matrix(), np.float32)

class Clay:
    def __init__(self, lo, hi, step):
        self.lo, self.step = V(*lo), step
        n = [int((h - l) / step) + 1 for l, h in zip(lo, hi)]
        self.x, self.y, self.z = np.meshgrid(*[np.float32(l) + np.arange(k, dtype=np.float32) * np.float32(step) for l, k in zip(lo, n)], indexing='ij', sparse=True)
        self.d = np.full(n, 1e3, np.float32)

    # -- shapes: each returns a distance field over the block
    def ell(self, c, r, rot=None):
        p = [self.x - c[0], self.y - c[1], self.z - c[2]]
        if rot is not None: p = [rot[0][i] * p[0] + rot[1][i] * p[1] + rot[2][i] * p[2] for i in range(3)]
        a = np.sqrt(sum((q / k) ** 2 for q, k in zip(p, r))); b = np.sqrt(sum((q / (k * k)) ** 2 for q, k in zip(p, r)))
        return a * (a - 1) / np.maximum(b, 1e-6)
    def cap(self, a, b, ra, rb=None):
        a, b = V(*a), V(*b); rb = ra if rb is None else rb; ab = b - a
        h = np.clip(((self.x - a[0]) * ab[0] + (self.y - a[1]) * ab[1] + (self.z - a[2]) * ab[2]) / max(1e-9, float(ab @ ab)), 0, 1)
        return np.sqrt((self.x - a[0] - h * ab[0]) ** 2 + (self.y - a[1] - h * ab[1]) ** 2 + (self.z - a[2] - h * ab[2]) ** 2) - (ra + (rb - ra) * h)
    def path(self, pts, r, k=.0):
        """A rope through points; r is a number or a function of 0..1."""
        f = r if callable(r) else (lambda t: r); n = len(pts) - 1; d = None
        for i in range(n):
            e = self.cap(pts[i], pts[i + 1], f(i / n), f((i + 1) / n)); d = e if d is None else (np.minimum(d, e) if not k else smin(d, e, k))
        return d
    def plane(self, p, n):
        n = V(*n); n /= np.linalg.norm(n); return (self.x - p[0]) * n[0] + (self.y - p[1]) * n[1] + (self.z - p[2]) * n[2]

    # -- handling the clay
    def on(self, d, k=.02): self.d = smin(self.d, d, k); return self
    def cut(self, d, k=.02): self.d = -smin(-self.d, d, k); return self
    def press(self, d, depth, width):
        """A soft crease (or, with negative depth, a ridge) along a shape, without breaking the surface."""
        self.d = self.d + depth * np.exp(-(np.maximum(d, 0) / width) ** 2); return self
    def mesh(self, adapt=.0, iso=0):
        g = openvdb.FloatGrid(1.0); band = self.step * 4
        g.copyFromArray(np.clip(self.d, -band, band) / self.step)
        p, t, q = g.convertToPolygons(isovalue=iso / self.step, adaptivity=adapt)
        me = bpy.data.meshes.new('m'); f = [tuple(reversed([int(i) for i in a])) for a in q] + [tuple(reversed([int(i) for i in a])) for a in t]
        me.from_pydata((np.asarray(p) * self.step + self.lo).tolist(), [], f); me.update()
        o = bpy.data.objects.new('o', me); bpy.context.collection.objects.link(o)
        import bmesh
        b = bmesh.new(); b.from_mesh(me); b.verts.ensure_lookup_table()
        top = max(b.verts, key=lambda v: v.co.z); b.normal_update()   # the topmost point must face up
        if top.normal.z < 0: bmesh.ops.reverse_faces(b, faces=b.faces)
        b.to_mesh(me); b.free(); me.update()
        return o

def smin(a, b, k):
    if k <= 0: return np.minimum(a, b)
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k * .25

def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def lerp(a, b, t): return tuple(x + (y - x) * t for x, y in zip(a, b))

def relax(o, n=2, f=.5):
    m = o.modifiers.new('s', 'SMOOTH'); m.iterations = n; m.factor = f; return apply(o)
def slim(o, ratio):
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = ratio; return apply(o)

def preview(name, views, aim=(0, 0, 0), fov=28, size=(620, 760), samples=48, key=1):
    """A quick turntable of whatever has been added, for judging form by eye. views: (angle, height, distance)."""
    sc = cycles(samples); sc.render.resolution_x, sc.render.resolution_y = size; sc.cycles.use_denoising = True
    m = bpy.data.materials.new('pv'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .42
    at = nt.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'alb'; nt.links.new(at.outputs['Color'], b.inputs['Base Color'])
    metal = nt.nodes.new('ShaderNodeAttribute'); metal.attribute_name = 'mtl'; nt.links.new(metal.outputs['Fac'], b.inputs['Metallic'])
    for o in _all(): 
        o.data.materials.clear(); o.data.materials.append(m)
        k = int(o.data.uv_layers['UVMap'].data[0].uv[0] * 16)
        a = o.data.attributes.get('mtl') or o.data.attributes.new('mtl', 'FLOAT', 'POINT'); a.data.foreach_set('value', [1. if KINDS[k] in ('metal', 'iron') else 0.] * len(o.data.vertices))
    w = bpy.data.worlds.new('pw'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.10, .13, .16, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .8
    A = Vector(aim); ls = []
    for loc, col, e, s in (((-2.2, -3, 2.4), (1, .80, .58), 170, 1.2), ((3, 1.6, 1.2), (.4, .75, .9), 190, 1.0), ((2.6, -3, -.2), (.9, .8, .75), 26, 2)):
        n = len(bpy.data.objects); light('AREA', tuple(A + Vector(loc)), col, e * key, s, tuple(A))
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); bpy.context.collection.objects.link(cam); sc.camera = cam; cam.data.angle = math.radians(fov)
    for i, (a, h, d) in enumerate(views):
        a = math.radians(a); cam.location = A + Vector((math.sin(a) * d, -math.cos(a) * d, h)); cam.rotation_euler = (A - cam.location).to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = os.path.join(os.environ['PREVIEW'], f'{name}-{i}.png'); bpy.ops.render.render(write_still=True)
def _all(): import lib; return lib._parts

def thin(o, ratio):
    """Thins a finished model everywhere but its faces and hands."""
    me = o.data; uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers['UVMap'].data.foreach_get('uv', uv); li = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', li)
    fine = set(li[np.floor(uv[::2] * 16) == KINDS.index('skin')].tolist()); g = o.vertex_groups.new(name='thin')
    g.add([i for i in range(len(me.vertices)) if i not in fine], 1, 'REPLACE'); bpy.context.view_layer.objects.active = o
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = ratio; m.vertex_group = 'thin'; m.vertex_group_factor = 10; bpy.ops.object.modifier_apply(modifier='d'); o.vertex_groups.remove(o.vertex_groups['thin'])
    print('INFO thinned to', len(o.data.vertices)); return o
