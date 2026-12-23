"""Model the hero laptop and the three section objects.

Run from the repo root with Blender's Python package (bpy 5.3):
    python tools/objects.py OUTPUT_DIR [--stills]
Writes laptop.glb, server.glb, clipboard.glb and headset.glb, and with
--stills a transparent Cycles render of each for loading and reduced motion.
"""
import bpy
import bmesh
import math as m
import sys
from pathlib import Path
from mathutils import Matrix, Vector

args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
out = Path(args[0]).resolve()
out.mkdir(parents=True, exist_ok=True)
SCREEN = Path("tools/screen.png").resolve()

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
    "Screen": ((1, 1, 1), 0, .3, 1),
}
root = None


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
        if name == "Screen":
            image = mat.node_tree.nodes.new("ShaderNodeTexImage")
            image.image = bpy.data.images.load(str(SCREEN))
            bsdf.inputs["Base Color"].default_value = (0, 0, 0, 1)
            bsdf.inputs["Specular IOR Level"].default_value = .08
            mat.node_tree.links.new(image.outputs["Color"], bsdf.inputs["Emission Color"])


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
    """A rounded rectangle standing h tall, with rolled top and bottom edges."""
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
    """The AT mark, drawn with four bars."""
    base = Matrix.Translation(at) @ turn.to_matrix().to_4x4()
    for x, y, w, h, lean in [(-.62, 0, .2, 1.24, -.36), (-.18, 0, .2, 1.24, .36), (-.4, -.18, .42, .16, 0), (.58, .5, .92, .2, 0), (.58, -.1, .2, 1.04, 0)]:
        bar = slab(w * size, h * size, .008, mat, r=.01, bevel=.002, steps=2)
        bar.matrix_basis = base @ Matrix.Translation((x * size, y * size, 0)) @ Matrix.Rotation(lean, 4, "Z")


def laptop():
    # Front faces -Y. Parts are named for the page's three layers.
    W, D = 3.5, 2.36
    part("Systems", (0, 0, 0))
    slab(W, D, .1, "Shell", r=.17, bevel=.035, steps=8)
    slab(W - .1, D - .1, .012, "Board", (0, 0, .052), r=.13, bevel=.003, steps=6)
    # Battery cells along the front, logic board and cooling behind.
    for i in range(4):
        slab(.74, .74, .035, "Dark", (-1.17 + .78 * i, -.66, .073), r=.05, bevel=.01)
        slab(.5, .045, .004, "Edge", (-1.17 + .78 * i, -.42, .092), r=.01, bevel=.001, steps=2)
    slab(1.62, .9, .016, "Dark", (0, .42, .064), r=.05, bevel=.004)
    slab(.44, .44, .03, "Edge", (-.3, .42, .084), r=.03, bevel=.008)
    slab(.3, .3, .012, "Amber", (-.3, .42, .102), r=.03, bevel=.004)
    slab(.34, .34, .026, "Edge", (.34, .44, .082), r=.03, bevel=.008)
    for i in range(3):
        slab(.09, .5, .024, "Key", (.62 + .11 * i - .02, .42, .082), r=.01, bevel=.004, steps=2)
    for i in range(12):
        slab(.03, .12, .006, "Copper", (-.7 + .125 * i, .05, .075), r=.004, bevel=.001, steps=2)
    for side in (-1, 1):
        lathe([(0, .1), (.1, .1), (.12, .085), (.12, .06)], "Edge", (side * 1.22, .5, 0), steps=24)
        lathe([(.4, .058), (.4, .098), (.36, .098), (.36, .058)], "Edge", (side * 1.22, .5, 0), steps=48)
        for i in range(17):
            a = i * m.tau / 17
            slab(.24, .022, .03, "Shell", (side * 1.22 + .235 * m.cos(a), .5 + .235 * m.sin(a), .078), r=.006, bevel=.002, turn=(0, 0, a + .5), steps=1)
        tube([(side * .84, .62, .096), (side * .6, .66, .1), (side * .34, .5, .108), (side * .12 - .16, .44, .112)], .034, "Copper", 8)
    for x in (-1.6, 1.6):
        for y in (-1.03, 1.03):
            lathe([(0, .07), (.036, .07), (.04, .056)], "Copper", (x, y, 0), steps=16)

    part("Process", (0, 0, .13))
    slab(W, D, .05, "Shell", r=.17, bevel=.018, steps=8)
    slab(W + .008, D + .008, .012, "Edge", (0, 0, .012), r=.174, bevel=.004, steps=8)
    slab(2.94, 1.12, .012, "Dark", (0, .37, .021), r=.05, bevel=.004)
    slab(2.86, 1.04, .004, "Amber", (0, .37, .027), r=.03, bevel=.001, steps=2)
    rows = [[1] * 14, [1] * 13 + [1.5], [1.5] + [1] * 13, [1.8] + [1] * 11 + [1.9], [1.2, 1, 1, 5, 1, 1, 1, 1, 1.3]]
    y = .8
    for index, row in enumerate(rows):
        depth = .13 if index == 0 else .205
        gap = .028
        unit = (2.84 - gap * (len(row) - 1)) / sum(row)
        x = -1.42
        for col, width in enumerate(row):
            w = unit * width
            lit = (index, col) in {(3, 12), (0, 13)}
            slab(w, depth, .03, "Amber" if lit else "Key", (x + w / 2, y - depth / 2 + .08, .043), r=.022, bevel=.01, steps=2)
            x += w + gap
        y -= depth + gap
    slab(1.2, .74, .006, "Edge", (0, -.67, .025), r=.07, bevel=.002)
    slab(1.18, .72, .008, "Shell", (0, -.67, .026), r=.065, bevel=.002)
    for side in (-1, 1):
        for i in range(3):
            for j in range(12):
                slab(.018, .018, .004, "Dark", (side * (1.56 + .045 * i), .82 - .08 * j, .026), r=.008, bevel=.001, steps=1)

    # The lid's origin is its hinge; it is modelled standing, screen to the front.
    part("People", (0, 1.14, .17))
    H = 2.3
    flat = (m.pi / 2, 0, 0)
    slab(W, H, .06, "Shell", (0, .02, H / 2 + .03), r=.17, bevel=.022, turn=flat, steps=8)
    slab(W + .008, H + .008, .012, "Edge", (0, -.004, H / 2 + .03), r=.174, bevel=.004, turn=flat, steps=8)
    slab(W - .07, H - .07, .008, "Dark", (0, -.012, H / 2 + .03), r=.14, bevel=.002, turn=flat, steps=6)
    mesh = bpy.data.meshes.new("Display")
    w, h, z = 3.26, 2.0375, H / 2 + .055
    mesh.from_pydata([(-w / 2, -.018, z - h / 2), (w / 2, -.018, z - h / 2), (w / 2, -.018, z + h / 2), (-w / 2, -.018, z + h / 2)], [], [(0, 1, 2, 3)])
    uv = mesh.uv_layers.new(name="UVMap")
    for loop, co in zip(uv.data, [(0, 0), (1, 0), (1, 1), (0, 1)]):
        loop.uv = co
    add(mesh, "Screen", smooth=False)
    lathe([(0, 0), (.018, 0), (.02, .004)], "Edge", (0, -.016, H - .01), turn=flat, steps=12)
    from mathutils import Euler
    monogram((0, .053, H / 2 + .03), .3, Euler((m.pi / 2, 0, m.pi)))
    for side in (-1, 1):
        tube([(side * .75, 0, .01), (side * 1.35, 0, .01)], .045, "Dark", 14)


def server():
    part("Object")
    W, D, U = 2.2, 1.7, .5
    slab(W + .14, D + .1, .09, "Edge", (0, 0, -1.2), r=.1, bevel=.03)
    slab(W + .14, D + .1, .09, "Edge", (0, 0, 1.2), r=.1, bevel=.03)
    for x in (-1, 1):
        for y in (-1, 1):
            slab(.09, .09, 2.36, "Edge", (x * (W / 2 + .01), y * (D / 2 - .03), 0), r=.02, bevel=.008, steps=2)
    for i in range(4):
        z = -.87 + .58 * i
        slab(W - .06, D - .06, U, "Shell", (0, 0, z), r=.05, bevel=.02)
        front = -D / 2 + .02
        slab(W - .12, .03, U - .05, "Dark", (0, front, z), r=.012, bevel=.004, steps=2)
        # Drive bays, one status row each; the third unit is a switch.
        if i != 2:
            for j in range(6):
                x = -.84 + .255 * j
                slab(.225, .03, U - .13, "Shell", (x, front - .018, z), r=.012, bevel=.006, steps=2)
                slab(.15, .012, .03, "Edge", (x, front - .036, z - .1), r=.005, bevel=.002, steps=1)
                slab(.045, .012, .045, "Blue" if (i + j) % 5 == 0 else "Amber", (x, front - .036, z + .11), r=.005, bevel=.002, steps=1)
            lathe([(0, 0), (.055, 0), (.06, .012)], "Amber", (.84, front - .03, z + .07), turn=(m.pi / 2, 0, 0), steps=20)
            lathe([(.085, 0), (.085, .02), (.066, .02), (.066, 0)], "Edge", (.84, front - .02, z + .07), turn=(m.pi / 2, 0, 0), steps=24)
        else:
            for j in range(9):
                for k in range(2):
                    x, dz = -.86 + .165 * j, -.09 + .17 * k
                    slab(.125, .03, .11, "Edge", (x, front - .014, z + dz), r=.008, bevel=.004, steps=1)
                    slab(.095, .012, .075, "Dark", (x, front - .03, z + dz), r=.004, bevel=.002, steps=1)
                    slab(.03, .012, .014, "Amber", (x, front - .031, z + dz + .073), r=.002, bevel=.001, steps=1)
            for j in range(3):
                a = Vector((-.695 + .33 * j, front - .03, z - .09))
                b = Vector((.5 + .1 * j, front - .03, z + .33 + .0 * j))
                mid = (a + b) / 2 + Vector((0, -.2 - .04 * j, -.2))
                pts = [a * (1 - t) ** 2 + mid * 2 * t * (1 - t) + b * t * t for t in [k / 14 for k in range(15)]]
                tube(pts, .02, ("Amber", "Blue", "Amber")[j], 8)
        # Vented back and sides, so a full turn stays interesting.
        for j in range(2):
            x = -.5 + 1.0 * j
            lathe([(.2, 0), (.2, .03), (.17, .03), (.17, 0)], "Edge", (x, D / 2 - .035, z), turn=(-m.pi / 2, 0, 0), steps=32)
            lathe([(0, .012), (.168, .012)], "Dark", (x, D / 2 - .035, z), turn=(-m.pi / 2, 0, 0), steps=24)
            for k in range(7):
                a = k * m.tau / 7
                slab(.13, .03, .012, "Edge", (x + .09 * m.cos(a), D / 2 - .012, z + .09 * m.sin(a)), r=.005, bevel=.002, turn=(m.pi / 2, a + .5, 0), steps=1)
        for side in (-1, 1):
            for j in range(9):
                slab(.03, .055, .26, "Dark", (side * (W / 2 - .035), -.48 + .12 * j, z), r=.01, bevel=.003, steps=1)
    for x in (-1, 1):
        for y in (-1, 1):
            lathe([(0, -.08), (.1, -.08), (.11, 0)], "Dark", (x * .9, y * .65, -1.25), steps=16)


def clipboard():
    part("Object")
    up = (m.pi / 2, 0, 0)
    slab(2.15, 2.9, .09, "Shell", r=.16, bevel=.03, turn=up, steps=8)
    slab(2.16, 2.91, .016, "Edge", (0, -.01, 0), r=.165, bevel=.005, turn=up, steps=8)
    for i, (dx, dz) in enumerate([(.03, -.03), (0, 0)]):
        slab(1.86, 2.42, .014, "Paper", (dx, -.056 - .012 * i, -.12 + dz), r=.03, bevel=.003, turn=up, steps=3)
    face = -.078
    slab(.95, .1, .01, "Ink", (-.32, face, .8), r=.02, bevel=.002, turn=up, steps=2)
    slab(.6, .05, .01, "Edge", (-.5, face, .64), r=.015, bevel=.002, turn=up, steps=2)
    # Four steps, three done: requirements, build, test, then sign-off.
    for i in range(4):
        z = .32 - .42 * i
        done = i < 3
        slab(.25, .25, .012, "Amber" if done else "Ink", (-.66, face, z), r=.05, bevel=.003, turn=up)
        if done:
            for x, dz, length, lean in [(-.7, -.025, .1, m.radians(-45)), (-.64, .008, .17, m.radians(45))]:
                slab(length, .036, .014, "Ink", (x, face - .01, z + dz), r=.01, bevel=.002, turn=(m.pi / 2, -lean, 0), steps=2)
        else:
            slab(.18, .18, .014, "Paper", (-.66, face - .002, z), r=.03, bevel=.002, turn=up, steps=3)
        slab([1.0, .82, .94, .7][i], .062, .01, "Ink", (-.4 + [1.0, .82, .94, .7][i] / 2, face, z + .055), r=.02, bevel=.002, turn=up, steps=2)
        slab([.7, .95, .6, .5][i], .036, .008, "Edge", (-.4 + [.7, .95, .6, .5][i] / 2, face, z - .065), r=.012, bevel=.002, turn=up, steps=2)
    # Sprung metal clip.
    slab(1.0, .3, .13, "Edge", (0, -.09, 1.32), r=.06, bevel=.03, turn=up)
    slab(.62, .24, .1, "Edge", (0, -.08, 1.5), r=.1, bevel=.03, turn=up)
    lathe([(.075, 0), (.075, .02), (.045, .02), (.045, 0)], "Dark", (0, -.125, 1.52), turn=up, steps=24)
    tube([(-.42, -.16, 1.2), (.42, -.16, 1.2)], .035, "Dark", 12)
    # A pen resting across the corner, with an amber barrel.
    start, end = Vector((.98, -.2, -1.1)), Vector((.62, -.2, .3))
    way = (end - start).normalized()
    turn = way.to_track_quat("Z", "Y").to_euler()
    length = (end - start).length
    lathe([(0, 0), (.014, .02), (.052, .2), (.062, .24)], "Edge", start, turn, 24)
    lathe([(.062, .24), (.066, .26), (.066, length - .3), (.06, length - .28)], "Amber", start, turn, 24)
    lathe([(.06, length - .28), (.064, length - .26), (.064, length - .03), (.05, length), (0, length)], "Edge", start, turn, 24)
    slab(.035, .02, .42, "Edge", start + way * (length - .26) + Vector((0, -.085, 0)), r=.008, bevel=.004, turn=turn, steps=1)
    # Back: the mark, so the turn has a second face.
    from mathutils import Euler
    monogram((0, .05, .1), .42, Euler((m.pi / 2, 0, m.pi)))


def headset():
    part("Object")
    R = 1.12
    centre = (0, 0, .1)
    band = arc(R, 4, 176, 48, centre)
    tube(band, .055, "Edge", 12, squash=.55)
    tube(arc(R + .035, 22, 158, 40, centre), .15, "Soft", 14, squash=.42)
    tube(arc(R - .1, 34, 146, 32, centre), .19, "Soft", 14, squash=.4)
    for side in (-1, 1):
        x = side * (R + .01)
        turn = (0, side * m.pi / 2, 0)
        # Yoke, cup, cushion and glowing trim.
        slab(.075, .2, .52, "Edge", (x + side * .035, 0, -.02), r=.03, bevel=.015, steps=3)
        lathe([(0, .2), (.3, .2), (.42, .165), (.49, .09), (.5, 0), (.48, -.07), (.4, -.1), (0, -.1)], "Shell", (x, 0, -.42), turn, 56)
        lathe([(.505, .03), (.512, .015), (.505, 0)], "Edge", (x, 0, -.42), turn, 56)
        lathe([(.33, .194), (.335, .206), (.29, .212), (.285, .2)], "Amber", (x, 0, -.42), turn, 56)
        lathe([(0, .2), (.2, .2), (.21, .206), (.2, .212), (0, .212)], "Dark", (x, 0, -.42), turn, 40)
        ring = [(.36 + .115 * m.cos(a), -.19 + .115 * m.sin(a)) for a in [k * m.tau / 14 for k in range(15)]]
        lathe(ring, "Soft", (x, 0, -.42), turn, 48)
        lathe([(0, -.1), (.27, -.11)], "Dark", (x, 0, -.42), turn, 32)
    # Boom microphone, swung round to the front.
    a, b, c, d = Vector((-R - .1, -.12, -.58)), Vector((-R - .12, -.85, -.95)), Vector((-.95, -1.25, -1.12)), Vector((-.36, -1.22, -1.14))
    pts = [a * (1 - t) ** 3 + b * 3 * t * (1 - t) ** 2 + c * 3 * t * t * (1 - t) + d * t ** 3 for t in [k / 24 for k in range(25)]]
    tube(pts, .034, "Edge", 10)
    lathe([(0, -.17), (.06, -.16), (.095, -.11), (.1, 0), (.095, .11), (.06, .16), (0, .17)], "Soft", (-.24, -1.2, -1.14), (0, m.pi / 2, 0), 24)
    lathe([(.103, -.02), (.108, 0), (.103, .02)], "Amber", (-.32, -1.205, -1.14), (0, m.pi / 2, 0), 24)
    lathe([(0, -.03), (.075, -.03), (.08, .03), (0, .03)], "Edge", (-R - .1, -.12, -.58), (0, m.pi / 2, 0), 20)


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


def still(name, spin, pitch, distance, size, aim=(0, 0, 0)):
    scene = bpy.context.scene
    world = bpy.data.worlds.new("Night")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (.03, .042, .075, 1)
    scene.world = world
    for at, (w, h), color, power in [((-4.5, -2, 5), (3, 7), (.9, .94, 1), 560), ((4.5, 4, 2.5), (.8, 8), (.6, .76, 1), 700), ((5, -2.5, .6), (1.2, 4), (1, .66, .36), 260), ((0, -5, 3), (5, 1.4), (.75, .85, 1), 160)]:
        light = bpy.data.lights.new("Panel", "AREA")
        light.shape, light.size, light.size_y, light.color, light.energy = "RECTANGLE", w, h, color, power
        obj = bpy.data.objects.new("Panel", light)
        obj.location = at
        obj.rotation_euler = (-Vector(at)).to_track_quat("-Z", "Y").to_euler()
        scene.collection.objects.link(obj)
    pivot = bpy.data.objects.new("Pivot", None)
    scene.collection.objects.link(pivot)
    for obj in [o for o in bpy.data.objects if o.type == "EMPTY" and o is not pivot and not o.parent]:
        obj.parent = pivot
    pivot.rotation_euler.z = spin
    camera = bpy.data.objects.new("Camera", bpy.data.cameras.new("Camera"))
    camera.data.angle = m.radians(26)
    camera.location = Vector(aim) + Vector((0, -distance * m.cos(pitch), distance * m.sin(pitch)))
    camera.rotation_euler = (Vector(aim) - camera.location).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(camera)
    scene.camera = camera
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 16 if "--draft" in sys.argv else 64
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = size
    scene.render.film_transparent = True
    scene.render.image_settings.color_mode = "RGBA"
    scene.view_settings.view_transform = "Khronos PBR Neutral"
    scene.render.filepath = str(out / f"{name}.png")
    bpy.ops.render.render(write_still=True)


LID = m.radians(-17)
for name, build, view in [
    ("laptop", laptop, (-.5, .3, 10.4, (1000, 900), (0, .25, .85))),
    ("server", server, (-.55, .26, 8.4, (560, 560))),
    ("clipboard", clipboard, (-.42, .16, 8.8, (560, 560))),
    ("headset", headset, (-.6, .2, 8.2, (560, 560), (0, 0, -.1))),
]:
    reset()
    build()
    join()
    bpy.ops.export_scene.gltf(filepath=str(out / f"{name}.glb"), export_format="GLB", export_cameras=False, export_image_format="NONE")
    tris = sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == "MESH" for p in o.data.polygons)
    print("OBJECT", name, tris, "triangles", (out / f"{name}.glb").stat().st_size // 1024, "KB")
    if "--stills" in sys.argv:
        if name == "laptop":
            bpy.data.objects["People"].rotation_euler.x = LID
        still(name, *view)
