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


def backing():
    part("Backing")
    slab(2.15, 2.9, .09, "Shell", r=.16, bevel=.03, turn=UP, steps=8)
    slab(2.16, 2.91, .016, "Edge", (0, -.01, 0), r=.165, bevel=.005, turn=UP, steps=8)
    slab(1.98, 2.6, .006, "Inner", (0, -.045, -.08), r=.06, bevel=.002, turn=UP, steps=4)
    slab(1.04, .34, .05, "Steel", (0, -.06, 1.3), r=.06, bevel=.015, turn=UP)
    for x in (-.36, .36):
        lathe([(0, .012), (.03, .012), (.036, 0)], "Edge", (x, -.085, 1.3), UP, 14)


def clip():
    """The sprung jaw, turning about its hinge."""
    part("Clip", (0, -.12, 1.38))
    tube([(-.44, 0, 0), (.44, 0, 0)], .042, "Steel", 14)
    slab(1.0, .34, .05, "Edge", (0, -.035, -.09), r=.06, bevel=.02, turn=UP)
    slab(.62, .3, .045, "Edge", (0, -.03, .14), r=.12, bevel=.018, turn=UP)
    lathe([(.08, 0), (.08, .02), (.05, .02), (.05, 0)], "Steel", (0, -.052, .18), UP, 28)
    lathe([(0, .004), (.05, .004)], "Dark", (0, -.052, .18), UP, 20)
    tube([(-.44, -.05, -.25), (.44, -.05, -.25)], .03, "Dark", 12)


def page(name, k):
    part(name, (.02 * k, -.085 + .012 * k, -.12 - .02 * k))
    slab(*SHEET, .008, "Paper", r=.03, bevel=.002, turn=UP, steps=3)
    x, y, w, h = PAGES[name]
    mesh = bpy.data.meshes.new("Page")
    a, b, inset = SHEET[0] / 2, SHEET[1] / 2, .012
    mesh.from_pydata([(-a + inset, 0, -b + inset), (a - inset, 0, -b + inset), (a - inset, 0, b - inset), (-a + inset, 0, b - inset)], [], [(0, 1, 2, 3)])
    obj = add(mesh, "Art", (0, -.0052, 0), smooth=False)
    paint_uv(obj, lambda co: ((x + (co.x + a) / (2 * a) * w) / ART[0], 1 - (y + (b - co.z) / (2 * b) * h) / ART[1]))


def tick(i):
    part(f"Tick{i}", (-.66, -.1, .32 - .42 * i))
    slab(.26, .26, .022, "Amber", r=.055, bevel=.006, turn=UP)
    for x, z, length, lean in ((-.04, -.025, .1, -45), (.02, .008, .17, 45)):
        slab(length, .038, .014, "Ink", (x, -.016, z), r=.012, bevel=.003, turn=(m.pi / 2, -m.radians(lean), 0), steps=2)


def pen():
    """Origin at the writing tip, standing straight up."""
    part("Pen")
    lathe([(0, 0), (.012, .02), (.02, .05)], "Steel", steps=16)
    lathe([(.02, .05), (.056, .22), (.062, .26)], "Edge", steps=24)
    lathe([(.062, .26), (.068, .28), (.068, .5), (.064, .52)], "Soft", steps=24)
    lathe([(.064, .52), (.068, .54), (.068, 1.16), (.06, 1.18)], "Copper", steps=24)
    lathe([(.06, 1.18), (.066, 1.2), (.066, 1.42), (.05, 1.46), (.03, 1.46), (.03, 1.52), (0, 1.52)], "Edge", steps=24)
    slab(.035, .02, .44, "Edge", (0, -.085, 1.18), r=.008, bevel=.004, steps=2)
    slab(.035, .05, .03, "Edge", (0, -.07, 1.39), r=.008, bevel=.004, steps=1)


# ---- Headset ----------------------------------------------------------------
R = 1.12


def band():
    centre = (0, 0, .52)
    part("Band", (0, 0, -.42))
    tube(arc(R, 4, 176, 44, centre), .055, "Edge", 12, squash=.55)
    tube(arc(R + .035, 22, 158, 36, centre), .15, "Soft", 14, squash=.4)
    for a in (30, 150):
        tube(arc(R + .045, a - 1.2, a + 1.2, 3, centre), .158, "Copper", 14, squash=.42)
    part("Pad", (0, 0, -.42))
    tube(arc(R - .1, 36, 144, 30, centre), .19, "Fabric", 16, squash=.42)
    for k in range(6):
        a = 50 + 16 * k
        tube(arc(R - .185, a - .7, a + .7, 3, centre), .176, "Dark", 12, squash=.12)


def ear(side):
    """Everything on one side, built pointing outwards along X."""
    name = "L" if side < 0 else "R"
    turn = (0, side * m.pi / 2, 0)
    at = (side * (R + .01), 0, -.42)
    part(f"Cup{name}", at)
    slab(.075, .2, .56, "Edge", (side * .035, 0, .4), r=.03, bevel=.015, steps=3)
    slab(.03, .1, .3, "Dark", (side * .07, 0, .42), r=.012, bevel=.006, steps=2)
    lathe([(.36, .17), (.42, .165), (.49, .09), (.5, 0), (.48, -.07), (.42, -.1), (.4, -.1), (.4, .1), (.36, .12)], "Shell", turn=turn, steps=48)
    lathe([(.505, .03), (.514, .015), (.505, 0)], "Edge", turn=turn, steps=48)
    for k in range(16):
        a = k * m.tau / 16
        slab(.05, .03, .012, "Dark", (side * .1, .468 * m.cos(a), .468 * m.sin(a)), r=.008, bevel=.003, turn=(a, 0, 0), steps=1)
    part(f"Cap{name}", at)
    lathe([(0, .19), (.2, .2), (.33, .19), (.36, .165), (.36, .14)], "Shell", turn=turn, steps=48)
    lathe([(.29, .196), (.295, .214), (.33, .21), (.336, .19)], "Amber", turn=turn, steps=48)
    lathe([(.0, .204), (.17, .21), (.18, .2)], "Inner", turn=turn, steps=36)
    # The speaker: basket, copper coil, cone and dust cap.
    part(f"Driver{name}", at)
    lathe([(.37, -.02), (.37, .02), (.33, .03), (.33, -.02)], "Steel", turn=turn, steps=40)
    for k in range(8):
        a = k * m.tau / 8
        slab(.02, .05, .2, "Steel", (side * .03, .24 * m.cos(a), .24 * m.sin(a)), r=.008, bevel=.004, turn=(a - m.pi / 2, 0, 0), steps=1)
    for k in range(5):
        ring = [(.15 + .012 * m.cos(t), .055 + .024 * k + .012 * m.sin(t)) for t in [j * m.tau / 6 for j in range(7)]]
        lathe(ring, "Copper", turn=turn, steps=28)
    lathe([(0, .19), (.17, .19), (.18, .18), (.18, .165)], "Inner", turn=turn, steps=28)
    lathe([(.33, -.02), (.12, .04), (.1, .02), (.06, -.005), (0, -.012)], "Copper", turn=turn, steps=36)
    part(f"Cushion{name}", at)
    ring = [(.365 + .115 * m.cos(a), -.19 + .1 * m.sin(a)) for a in [k * m.tau / 14 for k in range(15)]]
    lathe(ring, "Fabric", turn=turn, steps=44)
    lathe([(.255, -.17), (.25, -.15), (.26, -.13)], "Copper", turn=turn, steps=40)


def boom():
    """The microphone arm, turning about the left cup."""
    part("Boom", (-R - .1, 0, -.42))
    lathe([(0, .13), (.09, .13), (.1, .11), (.1, 0)], "Edge", turn=(0, -m.pi / 2, 0), steps=24)
    late(lathe([(.06, .131), (.064, .138), (.074, .138), (.078, .131)], "Amber", turn=(0, -m.pi / 2, 0), steps=24), 0)
    a, b, c, d = Vector((-.08, -.05, 0)), Vector((-.1, -.7, -.3)), Vector((.2, -1.2, -.62)), Vector((.74, -1.16, -.68))
    tube([a * (1 - t) ** 3 + b * 3 * t * (1 - t) ** 2 + c * 3 * t * t * (1 - t) + d * t ** 3 for t in [k / 24 for k in range(25)]], .032, "Edge", 10)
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
        {"Backing": 0, "Clip": 1, "Sheet0": 2, "Sheet1": 3, "Sheet2": 4, **{f"Tick{i}": 5 + i for i in range(4)}, "Pen": 9}, False),
    "headset": (
        (band, lambda: ear(-1), lambda: ear(1), boom),
        {"Band": 0, "Pad": 1, "CupL": 2, "CapL": 3, "DriverL": 4, "CushionL": 5, "CupR": 6, "CapR": 7, "DriverR": 8, "CushionR": 9, "Boom": 10, "Waves": 11}, False),
}
for name, (steps, groups, above) in SETS.items():
    kit.reset()
    for step in steps:
        step()
    kit.finish(groups, below=tuple(groups) if above else ())
    kit.export(out / f"{name}.glb")
