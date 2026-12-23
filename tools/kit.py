"""Shared modelling tools for the laptop and the section objects.

Every plain part ends up as one mesh whose material lives on its vertices, so
the browser draws it in a single call. Vertex colour holds colour and baked
shadow. The first UV holds (metal, roughness), the second (glow, delay).
"""
import math as m

import bpy
import bmesh
from mathutils import Euler, Matrix, Vector

# name: colour, metallic, roughness, emission strength (linear colours)
PALETTE = {
    "Shell": ((.105, .125, .175), .9, .34, 0),
    "Edge": ((.42, .47, .58), 1, .24, 0),
    "Dark": ((.011, .014, .022), .3, .5, 0),
    "Key": ((.022, .027, .04), .1, .55, 0),
    "Board": ((.012, .03, .05), .2, .5, 0),
    "Copper": ((.62, .27, .08), 1, .3, 0),
    "Paper": ((.78, .81, .88), 0, .75, 0),
    "Ink": ((.05, .065, .1), 0, .7, 0),
    "Soft": ((.02, .024, .034), 0, .85, 0),
    "Amber": ((1, .45, .107), 0, .4, 1.4),
    "Blue": ((.25, .46, 1), 0, .4, 1.1),
}
root = None
UP = (m.pi / 2, 0, 0)


# Materials that read a picture instead of their vertices.
ART = ("Screen", "Art", "Keycap")


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for name, (color, metal, rough, power) in PALETTE.items():
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
        bsdf = mat.node_tree.nodes["Principled BSDF"]
        bsdf.inputs["Base Color"].default_value = (*color, 1)
        bsdf.inputs["Metallic"].default_value = metal
        bsdf.inputs["Roughness"].default_value = rough
        if power:
            bsdf.inputs["Emission Color"].default_value = (*color, 1)
            bsdf.inputs["Emission Strength"].default_value = power


def part(name, at=(0, 0, 0)):
    global root
    root = bpy.data.objects.new(name, None)
    root.location = at
    bpy.context.scene.collection.objects.link(root)
    return root


def add(mesh, mat, at=(0, 0, 0), turn=(0, 0, 0), smooth=True):
    mesh.materials.append(bpy.data.materials[mat])
    for face in mesh.polygons:
        face.use_smooth = smooth
    obj = bpy.data.objects.new(mesh.name, mesh)
    obj.parent = root
    obj.location = at
    obj.rotation_euler = turn
    bpy.context.scene.collection.objects.link(obj)
    return obj


def slab(w, d, h, mat, at=(0, 0, 0), r=.05, bevel=.012, turn=(0, 0, 0), steps=5):
    """A rounded rectangle standing h tall, with rolled top and bottom edges.

    With steps=0 it is a plain box, for parts too small for their edges to show.
    """
    if not steps:
        x, y, z = w / 2, d / 2, h / 2
        mesh = bpy.data.meshes.new("Box")
        mesh.from_pydata([(a, b, c) for c in (-z, z) for a, b in ((-x, -y), (x, -y), (x, y), (-x, y))], [],
                         [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)])
        return add(mesh, mat, at, turn, smooth=False)
    r = min(r, w / 2 - 1e-4, d / 2 - 1e-4)
    bevel = min(bevel, r * .9, h * .49)
    rings = [(bevel, 0), (bevel * .29, bevel * .29), (0, bevel), (0, h - bevel), (bevel * .29, h - bevel * .29), (bevel, h)]
    if steps <= 2:  # Small parts get a single chamfer.
        rings = [rings[0], rings[2], rings[3], rings[5]]
    verts, faces = [], []
    n = 4 * (steps + 1)
    for j, (inset, z) in enumerate(rings):
        for k in range(4):
            cx = (1 if k in (0, 3) else -1) * (w / 2 - r)
            cy = (1 if k < 2 else -1) * (d / 2 - r)
            for i in range(steps + 1):
                t = k * m.pi / 2 + i * m.pi / (2 * steps)
                verts.append((cx + (r - inset) * m.cos(t), cy + (r - inset) * m.sin(t), z - h / 2))
        if j:
            faces += [((j - 1) * n + i, (j - 1) * n + (i + 1) % n, j * n + (i + 1) % n, j * n + i) for i in range(n)]
    faces += [tuple(reversed(range(n))), tuple(range(len(verts) - n, len(verts)))]
    mesh = bpy.data.meshes.new("Slab")
    mesh.from_pydata(verts, [], faces)
    obj = add(mesh, mat, at, turn)
    # Keep the broad faces flat while the rolled edges stay smooth.
    for face in mesh.polygons[-2:]:
        face.use_smooth = False
    return obj


def lathe(profile, mat, at=(0, 0, 0), turn=(0, 0, 0), steps=40):
    """Spin (radius, height) points around the vertical axis."""
    verts, faces, k = [], [], len(profile)
    for i in range(steps):
        a = i * m.tau / steps
        verts += [(r * m.cos(a), r * m.sin(a), z) for r, z in profile]
        for j in range(k - 1):
            faces.append((i * k + j, ((i + 1) % steps) * k + j, ((i + 1) % steps) * k + j + 1, i * k + j + 1))
    mesh = bpy.data.meshes.new("Lathe")
    mesh.from_pydata(verts, [], faces)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    return add(mesh, mat, at, turn)


def tube(points, radius, mat, steps=10, squash=1.0, closed=False):
    """Sweep a round or flattened section along a list of points."""
    points = [Vector(p) for p in points]
    count = len(points)
    verts, faces = [], []
    side = None
    for i, p in enumerate(points):
        before = points[i - 1] if i or closed else p
        after = points[(i + 1) % count] if i < count - 1 or closed else p
        along = (after - before).normalized()
        if side is None:
            side = along.orthogonal().normalized() if abs(along.y) > .9 else along.cross(Vector((0, 1, 0))).normalized()
        side = (side - along * side.dot(along)).normalized()
        up = along.cross(side)
        for j in range(steps):
            a = j * m.tau / steps
            verts.append(p + side * radius * squash * m.cos(a) + up * radius * m.sin(a))
    for i in range(count if closed else count - 1):
        k = (i + 1) % count
        faces += [(i * steps + j, i * steps + (j + 1) % steps, k * steps + (j + 1) % steps, k * steps + j) for j in range(steps)]
    if not closed:
        faces += [tuple(reversed(range(steps))), tuple(range((count - 1) * steps, count * steps))]
    mesh = bpy.data.meshes.new("Tube")
    mesh.from_pydata(verts, [], faces)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    return add(mesh, mat)


def arc(radius, start, end, count, centre=(0, 0, 0), plane="xz"):
    pts = []
    for i in range(count):
        a = m.radians(start + (end - start) * i / (count - 1))
        u, v = radius * m.cos(a), radius * m.sin(a)
        pts.append(Vector(centre) + (Vector((u, 0, v)) if plane == "xz" else Vector((u, v, 0)) if plane == "xy" else Vector((0, u, v))))
    return pts


def monogram(at, size, turn, mat="Amber"):
    """The AT mark, drawn with five bars."""
    base = Matrix.Translation(at) @ turn.to_matrix().to_4x4()
    for x, y, w, h, lean in [(-.62, 0, .2, 1.24, -.36), (-.18, 0, .2, 1.24, .36), (-.4, -.18, .42, .16, 0), (.58, .5, .92, .2, 0), (.58, -.1, .2, 1.04, 0)]:
        bar = slab(w * size, h * size, .008, mat, r=.01, bevel=.002, steps=2)
        bar.matrix_basis = base @ Matrix.Translation((x * size, y * size, 0)) @ Matrix.Rotation(lean, 4, "Z")


def paint_uv(obj, uv, second=(0, 0)):
    mesh = obj.data
    first = mesh.uv_layers.new(name="UVMap")
    other = mesh.uv_layers.new(name="Extra")
    for loop in mesh.loops:
        co = mesh.vertices[loop.vertex_index].co
        first.data[loop.index].uv = [min(1, max(0, share)) for share in uv(co)]
        other.data[loop.index].uv = (second[0], 1 - second[1])
    obj["done"] = True


def tile(x, y, w, d, z, mat):
    """A flat rectangle with clipped corners."""
    c, a, b = min(w, d) * .14, w / 2, d / 2
    mesh = bpy.data.meshes.new("Tile")
    mesh.from_pydata([(-a + c, -b, 0), (a - c, -b, 0), (a, -b + c, 0), (a, b - c, 0), (a - c, b, 0), (-a + c, b, 0), (-a, b - c, 0), (-a, -b + c, 0)], [], [tuple(range(8))])
    return add(mesh, mat, (x, y, z), smooth=False)


def rim(w, d, r, steps=8):
    pts = []
    for k in range(4):
        cx = (1 if k in (0, 3) else -1) * (w / 2 - r)
        cy = (1 if k < 2 else -1) * (d / 2 - r)
        pts += [(cx + r * m.cos(a), cy + r * m.sin(a)) for a in [k * m.pi / 2 + i * m.pi / (2 * steps) for i in range(steps + 1)]]
    return pts


def tray(w, d, h, wall, floor, r, mat):
    """An open case: rolled outer wall, bright rim, recessed floor."""
    rings, n, steps = [], 0, 8
    outline = [(-.03, 0), (-.008, .008), (0, .03), (0, h - .008), (-.004, h), (-wall, h), (-wall, floor)]
    verts, faces = [], []
    for j, (grow, z) in enumerate(outline):
        n = 0
        for k in range(4):
            cx = (1 if k in (0, 3) else -1) * (w / 2 - r)
            cy = (1 if k < 2 else -1) * (d / 2 - r)
            for i in range(steps + 1):
                a = k * m.pi / 2 + i * m.pi / (2 * steps)
                q = max(.01, r + grow)
                verts.append((cx + q * m.cos(a), cy + q * m.sin(a), z))
                n += 1
        if j:
            faces += [((j - 1) * n + i, (j - 1) * n + (i + 1) % n, j * n + (i + 1) % n, j * n + i) for i in range(n)]
    faces += [tuple(reversed(range(n))), tuple(range(len(verts) - n, len(verts)))]
    mesh = bpy.data.meshes.new("Tray")
    mesh.from_pydata(verts, [], faces)
    obj = add(mesh, mat)
    for face in mesh.polygons:
        face.use_smooth = abs(face.normal.z) < .9
    return obj


def screw(x, y, z, mat="Steel", r=.034):
    lathe([(0, z + .006), (r * .45, z + .006), (r * .5, z + .014), (r * .85, z + .014), (r, z + .004), (r, z - .01)], mat, (x, y, 0), steps=8)


def join():
    """One mesh per part and material keeps draw calls low in the browser."""
    for holder in [o for o in bpy.data.objects if o.type == "EMPTY"]:
        groups = {}
        for child in list(holder.children):
            child.data = child.data.copy() if child.data.users > 1 else child.data
            # matrix_basis is current without a scene update; matrix_local is not.
            child.data.transform(child.matrix_basis)
            child.matrix_basis = Matrix()
            groups.setdefault(child.data.materials[0].name, []).append(child)
        for mat, objs in groups.items():
            with bpy.context.temp_override(active_object=objs[0], selected_editable_objects=objs, selected_objects=objs, object=objs[0]):
                bpy.ops.object.join()
            objs[0].name = f"{holder.name}-{mat}"


def trim(obj):
    """Remove faces that look straight down; the scene is only seen from above."""
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    spin = obj.rotation_euler.to_matrix()
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if (spin @ f.normal).z < -.6], context="FACES")
    bm.to_mesh(obj.data)
    bm.free()


def finish(group, below=(), reach=.22):
    """Bake soft contact shadows into vertex colours, then merge each part.

    `group` gives the parts that shade each other the same number, and `below`
    names the parts whose undersides can be removed.
    """
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 48
    world = bpy.data.worlds.new("Bake")
    scene.world = world
    world.light_settings.distance = reach
    for holder in [x for x in bpy.data.objects if x.type == "EMPTY"]:
        for child in holder.children:
            if holder.name in below:
                trim(child)
            mesh, mat = child.data, PALETTE[child.data.materials[0].name]
            (r, g, b), metal, rough, glow = mat
            if not child.get("done"):
                paint_uv(child, lambda co: (metal, 1 - rough), (glow, child.get("delay", 0)))
            tint = mesh.color_attributes.new("Tint", "FLOAT_COLOR", "CORNER")
            for item in tint.data:
                item.color = (r, g, b, 1)
            mesh.color_attributes.new("Shade", "FLOAT_COLOR", "CORNER")
            mesh.color_attributes.active_color = mesh.color_attributes["Shade"]
            mesh.color_attributes.render_color_index = 1
            name = mesh.materials[0].name
            if name not in ART:
                mesh.materials.clear()
                mesh.materials.append(bpy.data.materials["Shell"])
    join()
    meshes = [x for x in bpy.data.objects if x.type == "MESH"]
    for obj in meshes:
        kind = obj.data.materials[0].name
        if kind not in ART:
            for other in meshes:
                other.hide_render = group[other.parent.name] != group[obj.parent.name]
            with bpy.context.temp_override(active_object=obj, object=obj, selected_objects=[obj], selected_editable_objects=[obj]):
                bpy.context.view_layer.objects.active = obj
                bpy.ops.object.select_all(action="DESELECT")
                obj.select_set(True)
                bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")
        tint, shade = obj.data.color_attributes["Tint"], obj.data.color_attributes["Shade"]
        plain = kind in ART
        for a, b in zip(tint.data, shade.data):
            dark = 1 if plain else .22 + .78 * min(1, b.color[0] * 1.25)
            # Square roots keep dark tones smooth in eight bits.
            b.color = (*[m.sqrt(c * dark) for c in a.color[:3]], 1)
        obj.data.color_attributes.remove(tint)
        names = {"Screen": "Screen", "Art": "Art", "Keycap": "Keys"}
        final = bpy.data.materials.get(names.get(kind, "Paint")) or bpy.data.materials.new(names.get(kind, "Paint"))
        obj.data.materials.clear()
        obj.data.materials.append(final)


def export(path):
    bpy.ops.export_scene.gltf(filepath=str(path), export_format="GLB", export_cameras=False, export_image_format="NONE", export_vertex_color="ACTIVE", export_all_vertex_colors=False)
    meshes = [x for x in bpy.data.objects if x.type == "MESH"]
    for obj in meshes:
        print("PART", obj.name, obj.data.materials[0].name, sum(len(p.vertices) - 2 for p in obj.data.polygons))
    print("MODEL", path.name, sum(len(p.vertices) - 2 for x in meshes for p in x.data.polygons), "triangles")
