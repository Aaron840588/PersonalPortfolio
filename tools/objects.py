"""Model the three section objects as parts that come apart.

Run from the repo root with Blender's Python package (bpy 5.3):
    python tools/objects.py OUTPUT_DIR
Writes server.glb, clipboard.glb and headset.glb. Plain parts follow kit.py;
a part's delay staggers its lights, drives and sound waves in the scene.
"""
import sys
from pathlib import Path

import bpy
import math as m
from mathutils import Euler, Vector

import kit
from kit import UP, add, arc, lathe, paint_uv, part, slab, tube

out = Path(sys.argv[1]).resolve()
out.mkdir(parents=True, exist_ok=True)

kit.PALETTE.update({
    "Shell": ((.17, .19, .24), .95, .3, 0),
    "Edge": ((.66, .71, .82), 1, .18, 0),
    # Powder coat: a little less metal than "Shell", which is how the shader tells them apart.
    "Coat": ((.17, .19, .24), .9, .34, 0),
    "Inner": ((.045, .054, .078), .8, .4, 0),
    "Dark": ((.011, .013, .02), .2, .5, 0),
    "Mask": ((.008, .024, .044), .1, .45, 0),
    "Steel": ((.42, .46, .55), 1, .26, 0),
    "Copper": ((.72, .3, .1), 1, .24, 0),
    "Soft": ((.02, .023, .032), 0, .8, 0),
    "Fabric": ((.034, .038, .052), 0, .95, 0),
    "Thread": ((.17, .195, .27), 0, .6, 0),
    "Piping": ((.085, .1, .14), 0, .55, 0),
    "Paper": ((.74, .77, .84), 0, .8, 0),
    "Ink": ((.05, .065, .1), 0, .7, 0),
    "Amber": ((1, .42, .09), 0, .5, 1),
    "Blue": ((.22, .43, 1), 0, .5, 1),
    "Art": ((1, 1, 1), 0, .8, 0),
})


def late(obj, delay):
    obj["delay"] = delay
    return obj


# ---- Server -----------------------------------------------------------------
W, D = 2.2, 1.7
FRONT = -D / 2


def height(i):
    return -.87 + .58 * i


def holes(spots, size, mat, at, turn=UP, sides=6):
    """Flat punched holes in one mesh: `spots` are their centres across the sheet."""
    mesh = bpy.data.meshes.new("Holes")
    r = size / 2 / m.cos(m.pi / sides)
    verts = [(x + r * m.cos((k + .5) * m.tau / sides), y + r * m.sin((k + .5) * m.tau / sides), 0) for x, y in spots for k in range(sides)]
    mesh.from_pydata(verts, [], [tuple(range(i * sides, (i + 1) * sides)) for i in range(len(spots))])
    return add(mesh, mat, at, turn, smooth=False)


def plate(w, h, mat, at, turn=UP):
    """One flat rectangle, for a face that is only ever seen from the front."""
    a, b = w / 2, h / 2
    mesh = bpy.data.meshes.new("Plate")
    mesh.from_pydata([(-a, -b, 0), (a, -b, 0), (a, b, 0), (-a, b, 0)], [], [(0, 1, 2, 3)])
    return add(mesh, mat, at, turn, smooth=False)


def surround(rings, mat, at, turn=UP):
    """A folded rectangular frame: each ring is (width, height, how far it stands out)."""
    verts = [(x * w / 2, y * h / 2, z) for w, h, z in rings for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    faces = [(j * 4 + k, j * 4 + (k + 1) % 4, j * 4 + 4 + (k + 1) % 4, j * 4 + 4 + k) for j in range(len(rings) - 1) for k in range(4)]
    mesh = bpy.data.meshes.new("Surround")
    mesh.from_pydata(verts, [], faces)
    return add(mesh, mat, at, turn, smooth=False)


def grid(xs, ys, mat, at, turn=(0, 0, 0), skip=lambda x, y: False):
    """A flat sheet with extra vertices, so that contact shadows can fall across it."""
    n = len(xs)
    cells = [(i, j) for j in range(len(ys) - 1) for i in range(n - 1) if not skip((xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2)]
    mesh = bpy.data.meshes.new("Grid")
    mesh.from_pydata([(x, y, 0) for y in ys for x in xs], [], [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for i, j in cells])
    return add(mesh, mat, at, turn, smooth=False)


def bolt(at, turn=UP, r=.024):
    """A small socket-head screw."""
    lathe([(0, .01), (r * .72, .01), (r, 0)], "Edge", at, turn, 8)
    out = Euler(turn).to_matrix() @ Vector((0, 0, .0115))
    holes([(0, 0)], r * .95, "Dark", Vector(at) + out, turn)


def blades(size, at, turn=UP):
    """Seven swept blades and a hub, just in front of a fan's dark mouth."""
    verts, faces = [], []
    for k in range(7):
        for r, a, lift in ((.34, 0, 0), (1, .25, 0), (1, .82, .07), (.34, .75, .07)):
            a += k * m.tau / 7
            verts.append((size * r * m.cos(a), size * r * m.sin(a), size * lift))
        faces.append(tuple(range(4 * k, 4 * k + 4)))
    mesh = bpy.data.meshes.new("Blades")
    mesh.from_pydata(verts, [], faces)
    add(mesh, "Steel", at, turn, smooth=False)
    holes([(0, 0)], size * .7, "Inner", Vector(at) + Euler(turn).to_matrix() @ Vector((0, 0, size * .09)), turn, 10)


def frame():
    part("Frame")
    slab(W + .14, D + .1, .1, "Coat", (0, 0, -1.2), r=.1, bevel=.03)
    slab(W + .15, D + .11, .02, "Edge", (0, 0, -1.17), r=.105, bevel=.006)
    for x in (-1, 1):
        for y in (-1, 1):
            slab(.09, .09, 2.36, "Edge", (x * (W / 2 + .01), y * (D / 2 - .03), 0), r=.02, bevel=.008, steps=2)
            lathe([(.09, -.12), (.11, -.08), (.11, 0)], "Dark", (x * .9, y * .65, -1.25), steps=16)
        # Side panels: a folded sheet with a louvred vent beside each drawer.
        out = (m.pi / 2, 0, x * m.pi / 2)
        slab(.03, D - .16, 2.3, "Coat", (x * (W / 2 - .005), 0, 0), steps=0)
        near = lambda y, z: abs(y) < .53 and any(abs(z - height(i)) < .18 for i in range(4))
        grid([-.77, -.69, -.61, -.53, 0, .53, .61, .69, .77], [-1.15, *[height(i) + e for i in range(4) for e in (-.25, -.18, .18, .25)], 1.15], "Coat", (x * (W / 2 + .0115), 0, 0), out, near)
        for y in (-1, 1):
            slab(.02, .02, 2.2, "Edge", (x * (W / 2 + .014), y * (D / 2 - .16), 0), steps=0)
        for i in range(4):
            slab(.012, 1.06, .36, "Dark", (x * (W / 2 + .012), 0, height(i)), steps=0)
            for j in range(6):
                slab(.05, 1.02, .016, "Steel", (x * (W / 2 + .024), 0, height(i) - .14 + .056 * j), turn=(0, x * .7, 0), steps=0)
            surround([(1.12, .42, 0), (1.1, .4, .016), (1.075, .375, .016), (1.05, .35, .004)], "Coat", (x * (W / 2 + .012), 0, height(i)), out)
            for y in (-.62, .62):
                bolt((x * (W / 2 + .012), y, height(i)), out)
            if i:
                slab(.014, 1.3, .012, "Edge", (x * (W / 2 + .013), 0, height(i) - .29), steps=0)
        # Square holes down the front posts, as on any rack.
        holes([(0, -.99 + .11 * k) for k in range(19)], .034, "Dark", (x * (W / 2 + .01), -D / 2 - .0165, 0), sides=4)
        # Slide rails, seen once the drawers are out.
        for i in range(4):
            slab(.02, D - .24, .04, "Steel", (x * (W / 2 - .03), 0, height(i) - .1), steps=0)
    slab(W - .1, .03, 2.3, "Inner", (0, D / 2 - .06, 0), steps=0)
    for i in range(4):
        for x in (-.5, .5):
            lathe([(.2, 0), (.2, .03), (.17, .03), (.17, 0)], "Edge", (x, D / 2 - .045, height(i)), (-m.pi / 2, 0, 0), 16)
            blades(.165, (x, D / 2 - .043, height(i)), (-m.pi / 2, 0, 0))


def top():
    """Coated faces, with the rolled edges left as polished metal."""
    part("Top", (0, 0, 1.2))
    slab(W + .14, D + .1, .1, "Edge", r=.1, bevel=.03, steps=6)
    slab(W + .15, D + .11, .02, "Edge", (0, 0, -.03), r=.105, bevel=.006, steps=6)
    sheet, band = kit.rim(W + .08, D + .04, .07, 6), kit.rim(W + .144, D + .104, .102, 6)
    n = len(sheet)
    mesh = bpy.data.meshes.new("Coat")
    mesh.from_pydata([(x, y, .0506) for x, y in sheet], [], [tuple(range(n))])
    add(mesh, "Coat", smooth=False)
    mesh = bpy.data.meshes.new("Band")
    mesh.from_pydata([(x, y, z) for z in (-.02, .02) for x, y in band], [], [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)])
    add(mesh, "Coat")
    for i in range(12):
        kit.tile(.18 + .07 * i, .3, .045, .5, .0525, "Dark")
    for x in (-1, 1):
        for y in (-1, 1):
            bolt((x * (W / 2 - .1), y * (D / 2 - .1), .0506), (0, 0, 0), .028)


def fins(x, y, w, d, z, count):
    slab(w, d, .03, "Copper", (x, y, z), steps=0)
    for i in range(count):
        slab(w, .012, .17, "Steel", (x, y - d / 2 + .012 + (d - .024) * i / (count - 1), z + .1), steps=0)


def drawer(i):
    """A sled that slides out on its rails, open at the top."""
    part(f"Unit{i}", (0, 0, height(i)))
    w, d, floor = W - .14, D - .2, -.2
    slab(w, d, .025, "Inner", (0, .02, floor), steps=0)
    for x in (-1, 1):
        slab(.02, d, .36, "Steel", (x * (w / 2 - .01), .02, floor + .19), steps=0)
        # The moving half of the slide rail, with its lightening holes.
        slab(.016, d - .06, .07, "Edge", (x * (w / 2 + .006), .02, floor + .2), steps=0)
        holes([(.2 * k - .5, 0) for k in range(6)], .034, "Dark", (x * (w / 2 + .0155), .02, floor + .2), (m.pi / 2, 0, x * m.pi / 2))
    slab(w, .02, .3, "Steel", (0, D / 2 - .1, floor + .16), steps=0)
    # Bezel, rack ears and a blue release catch.
    slab(W - .1, .05, .47, "Shell", (0, FRONT + .03, 0), r=.015, bevel=.01, steps=2)
    for x in (-1, 1):
        # A grip standing clear of the bezel on two feet, between two screws.
        slab(.05, .03, .3, "Edge", (x * (W / 2 - .085), FRONT - .04, 0), r=.012, bevel=.01, steps=2)
        for z in (-1, 1):
            slab(.036, .04, .04, "Steel", (x * (W / 2 - .085), FRONT - .012, z * .12), steps=0)
            bolt((x * (W / 2 - .085), FRONT + .004, z * .198), r=.022)
    grid([-.93, -.72, -.62, -.42, -.22, 0, .22, .42, .62, .72, .93], [-.62, -.48, -.36, -.24, .04, .2, .32, .62], "Mask", (0, .16, floor + .027))
    if i == 2:
        # A network switch: two rows of ports and three patch cables.
        slab(1.72, .02, .38, "Dark", (-.06, FRONT + .002, 0), steps=0)
        for j in range(9):
            for k in range(2):
                x, z = -.86 + .165 * j, -.09 + .17 * k
                # A bright lip around a recessed socket, notched for the plug's clip.
                surround([(.124, .11, 0), (.124, .11, .024), (.1, .08, .024), (.094, .074, .004)], "Edge", (x, FRONT - .008, z))
                plate(.1, .08, "Dark", (x, FRONT - .013, z))
                plate(.042, .02, "Dark", (x, FRONT - .033, z + .044))
                plate(.058, .013, "Copper", (x, FRONT - .015, z - .022))
                late(slab(.034, .012, .016, "Amber" if (j + k) % 4 else "Blue", (x, FRONT - .027, z + .074), steps=0), .05 + .09 * j)
        for j in range(3):
            a, b = Vector((-.695 + .33 * j, FRONT - .03, -.09)), Vector((.68 + .07 * j, FRONT - .02, .1))
            mid = (a + b) / 2 + Vector((0, -.3 - .05 * j, -.2))
            tube([a * (1 - t) ** 2 + mid * 2 * t * (1 - t) + b * t * t for t in [k / 12 for k in range(13)]], .021, ("Copper", "Steel", "Copper")[j], 6)
            slab(.07, .09, .06, "Dark", (a.x, a.y - .03, a.z), steps=0)
            slab(.05, .06, .056, "Dark", (b.x + .01, b.y - .01, b.z), steps=0)
        for x in (-.55, .1):
            fins(x, .2, .42, .42, floor + .045, 9)
        for k in range(6):
            slab(.12, .17, .03, "Dark", (.55 + .16 * (k % 3), .05 + .3 * (k // 3), floor + .04), steps=0)
        return
    slab(1.62, .02, .4, "Dark", (-.17, FRONT + .002, 0), steps=0)
    late(lathe([(0, .012), (.05, .012), (.055, 0)], "Amber", (.84, FRONT, .07), UP, 20), .9)
    lathe([(.085, 0), (.085, .02), (.066, .02), (.066, 0)], "Edge", (.84, FRONT + .004, .07), UP, 24)
    slab(.12, .012, .03, "Edge", (.84, FRONT + .002, -.1), steps=0)
    # Fan wall, two coolers between memory banks, and the power supply.
    for k in range(6):
        x = -.78 + .312 * k
        slab(.27, .1, .28, "Dark", (x, -.36, floor + .17), steps=0)
        lathe([(.09, 0), (.1, .006), (.116, .006)], "Steel", (x, -.411, floor + .17), UP, 14)
        blades(.088, (x, -.412, floor + .17))
    for side in (-1, 1):
        fins(side * .42, .12, .36, .44, floor + .045, 9)
        for k in range(4):
            x = side * .42 + (-.34 + .055 * k if side < 0 else .185 + .055 * k)
            slab(.016, .5, .15, "Mask", (x, .12, floor + .1), steps=0)
            late(slab(.018, .5, .014, "Amber" if k % 2 else "Edge", (x, .12, floor + .18), steps=0), .3 + .12 * k)
    slab(.5, .36, .26, "Steel", (.62, .54, floor + .15), steps=0)
    slab(.9, .1, .07, "Dark", (-.35, .56, floor + .06), steps=0)


def drives(i):
    part(f"Drives{i}", (0, 0, height(i)))
    for j in range(6):
        x, wait = -.84 + .255 * j, j / 6
        pieces = [
            slab(.225, .42, .35, "Inner", (x, FRONT + .19, 0), steps=0),
            slab(.235, .03, .37, "Shell", (x, FRONT - .03, 0), r=.014, bevel=.008, steps=2),
            # Punched air holes, then a lever in its recess with a copper release latch.
            holes([(.038 * (c - 2 + r % 2 / 2), .034 * r) for r in range(4) for c in range(5 - r % 2)], .027, "Dark", (x, FRONT - .0462, -.032)),
            plate(.2, .062, "Dark", (x, FRONT - .0462, -.12)),
            slab(.142, .024, .034, "Edge", (x - .024, FRONT - .056, -.12), r=.008, bevel=.008, steps=1),
            slab(.036, .018, .034, "Copper", (x + .074, FRONT - .052, -.12), steps=0),
            plate(.17, .3, "Dark", (x, FRONT + .19, .1765), (0, 0, 0)),
            slab(.048, .012, .048, "Blue" if (i + j) % 5 == 0 else "Amber", (x, FRONT - .048, .12), steps=0),
        ]
        for piece in pieces:
            late(piece, wait)


# ---- Clipboard --------------------------------------------------------------
SHEET = (1.86, 2.42)
ART = (1024, 1264)
PAGES = {"Sheet0": (0, 0, 480, 624), "Sheet1": (512, 0, 480, 624), "Sheet2": (0, 640, 480, 624)}


kit.PALETTE.update({
    "Plate": ((.17, .19, .24), .9, .34, 0),  # Powder coated, so it takes the fine grain.
    "Brushed": ((.33, .375, .46), 1, .285, 0),
    "TabA": ((.9, .36, .08), 0, .62, 0),
    "TabB": ((.13, .27, .74), 0, .62, 0),
    "TabC": ((.3, .36, .48), 0, .62, 0),
})


def leaf(rows, thick, face, rim, front=None, roll=0):
    """A bent sheet seen from the front, given as lines of points from top to bottom.

    `roll` rounds the edge band; a sheet with no thickness is only its front.
    """
    rows = [[Vector(p) for p in row] for row in rows]
    n, k = len(rows), len(rows[0])
    out = [[(rows[i][min(j + 1, k - 1)] - rows[i][max(j - 1, 0)]).cross(rows[max(i - 1, 0)][j] - rows[min(i + 1, n - 1)][j]).normalized()
            for j in range(k)] for i in range(n)]
    back = [[p - q * thick for p, q in zip(*pair)] for pair in zip(rows, out)]
    made = []
    for grid, mat, order in ((rows, front or face, 1), (back, face, -1))[:2 if thick else 1]:
        mesh = bpy.data.meshes.new("Leaf")
        mesh.from_pydata([p for row in grid for p in row], [],
                         [(i * k + j, (i + 1) * k + j, (i + 1) * k + j + 1, i * k + j + 1)[::order] for i in range(n - 1) for j in range(k - 1)])
        made.append(add(mesh, mat))
    if thick:
        loop = [(i, 0) for i in range(n)] + [(n - 1, j) for j in range(1, k)] + [(i, k - 1) for i in range(n - 2, -1, -1)] + [(0, j) for j in range(k - 2, 0, -1)]
        verts, count, wide = [], len(loop), 3 if roll else 2
        for at, (i, j) in enumerate(loop):
            (a, b), (c, d) = loop[at - 1], loop[(at + 1) % count]
            away = (rows[c][d] - rows[a][b]).cross(out[i][j]).normalized()
            verts += [rows[i][j], (rows[i][j] + back[i][j]) / 2 + away * roll, back[i][j]] if roll else [rows[i][j], back[i][j]]
        mesh = bpy.data.meshes.new("Band")
        mesh.from_pydata(verts, [], [(wide * i + j, wide * i + j + 1, wide * ((i + 1) % count) + j + 1, wide * ((i + 1) % count) + j)
                                     for i in range(count) for j in range(wide - 1)])
        add(mesh, rim)
    return made[0]


def settle():
    """Give all corners that meet at a point one shadow: less noise, and far fewer points to store."""
    for mesh in [x.data for x in bpy.data.objects if x.type == "MESH"]:
        shade, met = mesh.color_attributes["Shade"].data, {}
        for loop in mesh.loops:
            met.setdefault(loop.vertex_index, []).append(loop.index)
        for corners in met.values():
            color = [sum(shade[i].color[c] for i in corners) / len(corners) for c in range(4)]
            for i in corners:
                shade[i].color = color


def backing():
    part("Backing")
    slab(2.15, 2.9, .09, "Plate", r=.16, bevel=.03, turn=UP, steps=8)
    slab(2.17, 2.92, .02, "Edge", (0, -.01, 0), r=.17, bevel=.006, turn=UP, steps=8)
    # A bright line around the recess. Flat, because raised edges this small would flicker.
    line = bpy.data.meshes.new("Line")
    ring = kit.rim(2.0, 2.62, .05, 3)
    line.from_pydata([(x, -.0465, z - .08) for x, z in ring], [], [range(len(ring))])
    add(line, "Edge", smooth=False)
    # Cut into strips near the clip, so its baked shadow has somewhere to land.
    leaf([[(x, -.048, z) for x in (-.977, -.74, -.52, 0, .52, .74, .977)] for z in (1.207, 1.13, 1.05, .94, .75, -1.367)], 0, "Inner", "Inner")
    slab(1.04, .34, .05, "Steel", (0, -.06, 1.3), r=.06, bevel=.015, turn=UP, steps=3)
    # The ears that hold the hinge pin.
    for x in (-1, 1):
        slab(.035, .12, .15, "Steel", (x * .49, -.12, 1.38), r=.03, bevel=.008, steps=2)
        lathe([(0, .03), (.03, .026), (.042, .008), (.042, 0)], "Edge", (x * .506, -.12, 1.38), (0, x * m.pi / 2, 0), 10)


# The jaw from thumb rest to lip, one bent plate: depth, height, half width.
JAW = ((-.076, .292, .2), (-.064, .28, .25), (-.054, .25, .28), (-.05, .19, .28), (-.058, .125, .28), (-.08, .078, .28), (-.098, .03, .28),
       (-.104, -.035, .28), (-.106, -.06, .42), (-.107, -.09, .48), (-.107, -.12, .5), (-.1, -.18, .5), (-.086, -.235, .49), (-.074, -.265, .46))


def clip():
    """The sprung jaw, turning about its hinge."""
    part("Clip", (0, -.12, 1.38))
    tube([(-.47, 0, 0), (.47, 0, 0)], .03, "Steel", 8)
    leaf([[(x, y, z) for x in (-w, 0, w)] for y, z, w in JAW], .026, "Brushed", "Edge", roll=.011)
    for x in (-1, 1):
        # The spring beside the thumb rest; only the side that can be seen.
        for t in range(4):
            tube([(x * (.315 + .041 * t + .004 * k), -.054 * m.cos(a), .054 * m.sin(a)) for k, a in enumerate(m.radians(d) for d in range(-50, 191, 60))], .0145, "Edge", 4)
        lathe([(0, .021), (.02, .017), (.034, .006), (.037, -.004)], "Edge", (x * .4, -.1, -.165), (m.pi / 2 + .1, 0, 0), 10)
    lathe([(.08, 0), (.08, .02), (.05, .02), (.05, 0)], "Steel", (0, -.046, .195), UP, 20)
    lathe([(0, .006), (.05, .006)], "Dark", (0, -.046, .195), UP, 14)
    tube([(-.46, -.042, -.262), (.46, -.042, -.262)], .034, "Dark", 8)


def page(name, k):
    """One sheet of paper, its free corners lifting a little towards the viewer."""
    part(name, (.02 * k, -.085 + .012 * k, -.12 - .02 * k))
    x, y, w, h = PAGES[name]
    a, b = SHEET[0] / 2, SHEET[1] / 2
    # Each sheet lifts less than the one before it, so the closed stack never crosses.
    fold, lift = ((1.08, .15), (1.2, .09), (1.3, .045))[k]

    def rise(u, v):
        low = max(0, (u - v) / m.sqrt(2) - fold) / (1.513 - fold)
        high = max(0, (u + v) / m.sqrt(2) - 1.2) / .313 if k == 0 else 0
        # The left side stays flat: the boxes, ticks and pen sit there.
        return .02 * max(0, (u + .1) / 1.03) ** 2 + lift * low ** 2 + .05 * high ** 2

    # Lines are closer together where a sheet bends or its shade changes.
    down = (*((1.08, .92, .7), (1.05, .88, .74), (1.05, .88, .74))[k], *((-.36, -.54, -.68) if k < 2 else (-.6,)), -.8, -.9, -.99, -1.07, -1.14)
    along = ((-.1, .3, .46, .57, .67, .76, .85), (-.25, -.05, .12, .3, .46, .57, .67, .76, .85), (.1, .28, .42, .56, .7, .82))[k]
    rows = [[(u, -.0052 - rise(u, v), v) for u in (-a + c, *along, a - c)]
            for v, c in ((b, .018), (b - .018, 0), *((v, 0) for v in down), (.018 - b, 0), (-b, .018))]
    front = leaf(rows, .01, "Paper", "Paper", "Art")
    # An index tab on the right edge, each lower than the one in front.
    v = .84 - .3 * k
    slab(.13, .25, .012, "Tab" + "ABC"[k], (a + .03, -.004 - rise(a, v), v), r=.035, bevel=.004, turn=UP, steps=3)
    paint_uv(front, lambda co: ((x + (co.x + a) / (2 * a) * w) / ART[0], 1 - (y + (b - co.z) / (2 * b) * h) / ART[1]))
    if k:
        # The soft shade of the sheet in front, placed for the open pose: that sheet hides it before then.
        def fade(value, start, end):
            t = min(1, max(0, (end - value) / (end - start)))
            return t * t * (3 - 2 * t)

        side = (.05, .4)[k - 1]
        for loop in front.data.loops:
            co = front.data.vertices[loop.vertex_index].co
            front.data.uv_layers["Extra"].data[loop.index].uv[0] = .3 * fade(co.x, side - .2, side + .3) * fade(co.z, .6, 1.15)


def tick(i):
    part(f"Tick{i}", (-.66, -.1, .32 - .42 * i))
    slab(.26, .26, .022, "Amber", r=.055, bevel=.006, turn=UP)
    for x, z, length, lean in ((-.04, -.025, .1, -45), (.02, .008, .17, 45)):
        slab(length, .038, .014, "Ink", (x, -.016, z), r=.012, bevel=.003, turn=(m.pi / 2, -m.radians(lean), 0), steps=2)


def pen():
    """Origin at the writing tip, standing straight up."""
    part("Pen")
    lathe([(0, 0), (.012, .02), (.02, .05)], "Steel", steps=22)
    lathe([(.02, .05), (.026, .055), (.052, .2), (.064, .235), (.064, .262), (.06, .266)], "Edge", steps=22)
    # Grip rings: soft rubber, pinched in at even steps.
    grip = [(0, .266), (.062, .266)]
    for i in range(5):
        grip += [(.07, .274 + .049 * i), (.07, .302 + .049 * i), (.06, .312 + .049 * i)]
    lathe([*grip, (.062, .52), (0, .52)], "Soft", steps=22)
    lathe([(.062, .515), (.071, .522), (.071, .545), (.066, .55)], "Edge", steps=22)
    lathe([(.066, .55), (.068, .57), (.068, 1.16), (.062, 1.17)], "Copper", steps=22)
    lathe([(.062, 1.17), (.071, 1.178), (.071, 1.2), (.064, 1.208), (.066, 1.22), (.066, 1.42), (.05, 1.455), (.038, 1.46)], "Edge", steps=22)
    lathe([(.038, 1.46), (.026, 1.462), (.026, 1.5), (.034, 1.504), (.034, 1.545), (.024, 1.556), (0, 1.558)], "Steel", steps=12)
    # The pocket clip: a sprung strip from the cap to a small ball.
    slab(.042, .018, .46, "Edge", (0, -.1, 1.19), r=.008, bevel=.005, turn=(-.02, 0, 0), steps=2)
    slab(.042, .06, .032, "Edge", (0, -.08, 1.4), r=.01, bevel=.006, steps=2)
    lathe([(.0, -.024), (.017, -.017), (.024, 0), (.017, .017), (0, .024)], "Edge", (0, -.09, .975), steps=8)


# ---- Headset ----------------------------------------------------------------
R = 1.12


def scatter(places, points, faces, mat, turn=(0, 0, 0), smooth=True):
    """Copy one tiny shape to many places, each given as (centre, along, up)."""
    verts, every = [], []
    for centre, along, up in places:
        along, up = Vector(along).normalized(), Vector(up).normalized()
        across, n = up.cross(along), len(verts)
        verts += [Vector(centre) + along * x + across * y + up * z for x, y, z in points]
        every += [tuple(n + i for i in face) for face in faces]
    mesh = bpy.data.meshes.new("Scatter")
    mesh.from_pydata(verts, [], every)
    return add(mesh, mat, turn=turn, smooth=smooth)


def stitches(places, turn=(0, 0, 0)):
    """Short raised threads lying along a seam."""
    a, b, h = .018, .008, .009
    scatter(places, [(-a, -b, 0), (a, -b, 0), (a, b, 0), (-a, b, 0), (-a * .6, 0, h), (a * .6, 0, h)],
            [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4)], "Thread", turn)


def mesh_holes(places, r, turn=(0, 0, 0), sides=6):
    scatter(places, [(r * m.cos(a), r * m.sin(a), 0) for a in [k * m.tau / sides for k in range(sides)]], [tuple(range(sides))], "Dark", turn, False)


def cup_bolt(at, turn, r=.032):
    lathe([(r * .4, .004), (r * .44, .012), (r * .8, .012), (r, .003), (r, -.004)], "Steel", at, turn, 12)
    lathe([(0, .006), (r * .44, .006)], "Dark", at, turn, 6)


def strap(radius, stops, section, mat, centre):
    """Bend a (across, outward) section around the head. Each stop is (angle, size, how deep the inside is)."""
    verts, faces, n = [], [], len(section)
    for a, size, deep in stops:
        out = Vector((m.cos(m.radians(a)), 0, m.sin(m.radians(a))))
        verts += [Vector(centre) + out * (radius + h * size * (deep if h < -.03 else 1)) + Vector((0, y * size, 0)) for y, h in section]
    for i in range(len(stops) - 1):
        faces += [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for j in range(n)]
    faces += [tuple(reversed(range(n))), tuple(range(len(verts) - n, len(verts)))]
    mesh = bpy.data.meshes.new("Strap")
    mesh.from_pydata(verts, [], faces)
    return add(mesh, mat)


def both(half):
    """Mirror a half section that starts in the middle outside and ends in the middle inside."""
    return half + [(-y, h) for y, h in reversed(half[1:-1])]


def band():
    centre = (0, 0, .52)
    part("Band", (0, 0, -.42))
    tube(arc(R, 4, 176, 36, centre), .055, "Edge", 12, squash=.55)
    # A padded panel, sewn down along a groove on each side.
    ends = [(22, .9), (23, 1), *[(27 + 126 * k / 28, 1) for k in range(29)], (157, 1), (158, .9)]
    strap(R + .035, [(a, size, 1) for a, size in ends],
          both([(0, .062), (.06, .059), (.096, .049), (.108, .034), (.12, .043), (.14, .029), (.15, 0), (.1, -.04), (0, -.06)]), "Soft", centre)
    sewn = []
    for a in [m.radians(33 + 114 * k / 45) for k in range(46)]:
        out = Vector((m.cos(a), 0, m.sin(a)))
        sewn += [(Vector(centre) + out * (R + .035 + .053) + Vector((0, y, 0)), (-out.z, 0, out.x), out + Vector((0, y * 2.5, 0))) for y in (-.084, .084)]
    stitches(sewn)
    for a in (30, 150):
        tube(arc(R + .045, a - 1.2, a + 1.2, 3, centre), .158, "Copper", 14, squash=.42)
    # Click stops on the sliding arms.
    for k in range(5):
        for t in (m.radians(10 + 2.4 * k), m.radians(170 - 2.4 * k)):
            slab(.012, .05, .014, "Dark", ((R + .028) * m.cos(t), 0, .52 + (R + .028) * m.sin(t)), turn=(0, -t, 0), steps=0)
    # The pad is quilted: it dips at every seam and is piped along both edges.
    part("Pad", (0, 0, -.42))
    stops = [(35.4, .8, .8), (36.5, .96, .95)]
    for k in range(7):
        a, b = (50 + 16 * (k - 1), 50 + 16 * k)
        stops += [(a + (b - a) * t, 1, deep) for t, deep in ((0, .35), (.1, .86), (.37, 1.12), (.63, 1.12), (.9, .86)) if k or t > .1]
    stops = [s for s in stops if s[0] < 143] + [(143.5, .96, .95), (144.6, .8, .8)]
    strap(R - .1, stops, both([(0, .08), (.11, .065), (.162, .03), (.17, .012), (.194, .009), (.194, -.009), (.17, -.012), (.162, -.034), (.11, -.068), (0, -.08)]), "Fabric", centre)


def ear(side):
    """Everything on one side, built pointing outwards along X."""
    name = "L" if side < 0 else "R"
    turn = (0, side * m.pi / 2, 0)
    at = (side * (R + .01), 0, -.42)
    ring = lambda count: [k * m.tau / count for k in range(count)]
    part(f"Cup{name}", at)
    slab(.075, .2, .56, "Edge", (side * .035, 0, .4), r=.03, bevel=.015, steps=3)
    slab(.03, .1, .3, "Dark", (side * .07, 0, .42), r=.012, bevel=.006, steps=2)
    # The braided lead from the band into the cup, held by a clip.
    lead = [Vector(p) for p in ((side * .05, .06, .7), (side * .1, .15, .69), (side * .15, .21, .6), (side * .15, .2, .5), (side * .13, .15, .43))]
    curve = [sum((lead[j] * m.comb(4, j) * (1 - t) ** (4 - j) * t ** j for j in range(5)), Vector()) for t in [k / 12 for k in range(13)]]
    tube(curve, .017, "Copper", 6)
    for t in (0, -1):
        tube([curve[t] - (curve[t] - curve[t - 1 if t else 1]) * .5, curve[t] + (curve[t] - curve[t - 1 if t else 1]) * .2], .028, "Edge", 8)
    for z in (.18, .625):
        cup_bolt((side * .0725, 0, z), turn)
    cup_bolt((side * -.0025, 0, .625), (0, -side * m.pi / 2, 0))
    lathe([(.36, .17), (.42, .165), (.49, .09), (.5, 0), (.48, -.07), (.42, -.1), (.4, -.1), (.4, .1), (.36, .12), (.36, .17)], "Shell", turn=turn, steps=48)
    lathe([(.505, .03), (.514, .015), (.505, 0)], "Edge", turn=turn, steps=48)
    for a in ring(16):
        slab(.05, .03, .012, "Dark", (side * .1, .468 * m.cos(a), .468 * m.sin(a)), turn=(a, 0, 0), steps=0)
    part(f"Cap{name}", at)
    lathe([(.17, .2), (.2, .2), (.29, .194), (.296, .184), (.34, .184), (.344, .196), (.352, .192), (.362, .165), (.36, .14), (.33, .14), (.32, .165), (.18, .182), (0, .182)], "Shell", turn=turn, steps=48)
    lathe([(.296, .19), (.302, .204), (.332, .202), (.338, .19)], "Amber", turn=turn, steps=48)
    lathe([(0, .207), (.092, .209), (.099, .209), (.102, .2), (.109, .2), (.112, .21), (.119, .21), (.162, .21), (.172, .204), (.178, .196)], "Inner", turn=turn, steps=40)
    mesh_holes([((.24 * m.cos(a), .24 * m.sin(a), .1995), (1, 0, 0), (0, 0, 1)) for a in ring(24)], .012, turn, 8)
    # The speaker: basket, copper coil, cone and dust cap, with a mesh towards the ear.
    part(f"Driver{name}", at)
    lathe([(.33, -.02), (.33, .03), (.37, .02), (.374, -.02), (.36, -.036), (.33, -.03), (.325, -.02)], "Steel", turn=turn, steps=44)
    for a in ring(8):
        slab(.09, .04, .2, "Steel", (side * -.008, .24 * m.cos(a), .24 * m.sin(a)), r=.008, bevel=.004, turn=(a - m.pi / 2, 0, 0), steps=1)
    lathe([(r, .043 + .02 * k) for k in range(7) for r in [.162 if k % 2 else .15]], "Copper", turn=turn, steps=28)
    lathe([(0, .19), (.17, .19), (.18, .18), (.18, .165)], "Inner", turn=turn, steps=28)
    # Two wires from the coil to solder tags on the basket.
    for k, mat in ((-1, "Copper"), (1, "Thread")):
        tube([(side * (.19 + .05 * m.sin(m.pi * t)), k * (.05 + .05 * t), .1 + .235 * t) for t in [i / 8 for i in range(9)]] + [(side * .04, k * .1, .345)], .011, mat, 5)
        slab(.05, .035, .03, "Edge", (side * .035, k * .1, .345), steps=0)
    lathe([(.33, -.02), (.12, .04), (.1, .02), (.06, -.005), (0, -.012)], "Copper", turn=turn, steps=32)
    lathe([(.335, -.024), (.24, -.034), (.1, -.041)], "Shell", turn=turn, steps=36)
    lathe([(.125, -.036), (.12, -.054), (.102, -.056), (.095, -.047), (.088, -.048), (.082, -.06), (.066, -.062), (.06, -.054), (.04, -.064), (0, -.07)], "Copper", turn=turn, steps=28)
    mesh = []
    for r, count in ((.15, 2), (.185, 3), (.22, 4), (.255, 5), (.29, 6)):
        for k in range(8 * count):
            a = (k // count + .5) * m.tau / 8 + ((k % count) - (count - 1) / 2) * .035 / r
            mesh.append(((r * m.cos(a), r * m.sin(a), -.043 + .05 * (r - .1) + .06 * max(0, r - .24)), (1, 0, 0), (0, 0, -1)))
    mesh_holes(mesh, .0125, turn)
    # Two piped seams around the outside, and a sewn one around the ear.
    part(f"Cushion{name}", at)
    shape = [(-46, 1), (-38, .93), (-30, 1), (0, 1), (30, 1), (38, .93), (46, 1), (72, 1), (100, 1), (130, 1), (160, 1), (190, 1), (218, 1), (238, 1), (246, .93), (254, 1), (284, 1), (-46, 1)]
    edge = lambda shape: [(.365 + .115 * k * m.cos(m.radians(a)), -.19 + .1 * k * m.sin(m.radians(a))) for a, k in shape]
    lathe(edge(shape), "Fabric", turn=turn, steps=44)
    for a in (-38, 38):
        lathe(edge([(a - 6, .96), (a - 3.5, 1.06), (a + 3.5, 1.06), (a + 6, .96)]), "Piping", turn=turn, steps=44)
    stitches([((.337 * m.cos(a), .337 * m.sin(a), -.286), (-m.sin(a), m.cos(a), 0), (-.2 * m.cos(a), -.2 * m.sin(a), -1)) for a in ring(40)], turn)
    lathe([(.255, -.17), (.25, -.15), (.26, -.13)], "Copper", turn=turn, steps=40)


def boom():
    """The microphone arm, turning about the left cup."""
    part("Boom", (-R - .1, 0, -.42))
    lathe([(0, .13), (.09, .13), (.1, .11), (.1, 0)], "Edge", turn=(0, -m.pi / 2, 0), steps=24)
    late(lathe([(.06, .131), (.064, .138), (.074, .138), (.078, .131)], "Amber", turn=(0, -m.pi / 2, 0), steps=24), 0)
    lathe([(0, .002), (.1, .002)], "Inner", turn=(0, m.pi / 2, 0), steps=24)
    cup_bolt((-.13, 0, 0), (0, -m.pi / 2, 0), .034)
    a, b, c, d = Vector((-.08, -.05, 0)), Vector((-.1, -.7, -.3)), Vector((.2, -1.2, -.62)), Vector((.74, -1.16, -.68))
    along = lambda t: a * (1 - t) ** 3 + b * 3 * t * (1 - t) ** 2 + c * 3 * t * t * (1 - t) + d * t ** 3
    tube([along(k / 24) for k in range(25)], .032, "Edge", 10)
    tube([along(t) for t in (.86, .98)], .046, "Inner", 12)
    lathe([(0, -.17), (.06, -.16), (.095, -.11), (.1, 0), (.095, .11), (.06, .16), (0, .17)], "Fabric", (.86, -1.14, -.68), (0, m.pi / 2, 0), 24)
    lathe([(.1, -.02), (.108, -.015), (.108, .015), (.1, .02)], "Amber", (.78, -1.145, -.68), (0, m.pi / 2, 0), 24)
    # Sound leaving the microphone, one arc after another.
    part("Waves", (-R + .86, -1.14, -1.1))
    for k in range(3):
        late(tube(arc(.24 + .15 * k, -42, 42, 16), .02, "Amber", 8), .3 * k)


SETS = {
    "server": (
        (frame, top, *[lambda i=i: drawer(i) for i in range(4)], *[lambda i=i: drives(i) for i in (0, 1, 3)]),
        {"Frame": 0, "Top": 1, "Unit0": 2, "Unit1": 3, "Unit2": 4, "Unit3": 5, "Drives0": 6, "Drives1": 7, "Drives3": 8}, True),
    "clipboard": (
        (backing, clip, *[lambda k=k: page(f"Sheet{k}", k) for k in range(3)], *[lambda i=i: tick(i) for i in range(4)], pen),
        {"Backing": 0, "Clip": 0, "Sheet0": 2, "Sheet1": 3, "Sheet2": 4, **{f"Tick{i}": 5 + i for i in range(4)}, "Pen": 9}, False),
    "headset": (
        (band, lambda: ear(-1), lambda: ear(1), boom),
        {"Band": 0, "Pad": 1, "CupL": 2, "CapL": 3, "DriverL": 4, "CushionL": 5, "CupR": 6, "CapR": 7, "DriverR": 8, "CushionR": 9, "Boom": 10, "Waves": 11}, False),
}
for name, (steps, groups, above) in SETS.items():
    kit.reset()
    for step in steps:
        step()
    kit.finish(groups, below=tuple(groups) if above else ())
    if name == "clipboard":
        settle()
    kit.export(out / f"{name}.glb")
