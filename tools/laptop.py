"""Model the hero laptop as ten parts that lift apart.

Run from the repo root with Blender's Python package (bpy 5.3):
    python tools/laptop.py OUTPUT_DIR [--art]
Writes laptop.glb and keys.json. With --art it also renders the two detailed
surfaces, deck.png and board.png, that tools/laptop-art.mjs packs with the
screen and the key letters into one texture.

Plain parts follow kit.py. The laptop adds a depth for the cards that float off
its screen, and a delay for each key.
"""
import json
import random
import sys

from pathlib import Path

import bpy
import math as m

import kit as o
from kit import UP, lathe, paint_uv, part, rim, screw, slab, tile, tray, tube

out = Path(sys.argv[1]).resolve()
out.mkdir(parents=True, exist_ok=True)

W, D = 3.5, 2.36
SIZE = 2048
# Pixel boxes in the packed texture: x, y, width, height.
ATLAS = {
    "screen": (0, 0, 1280, 800), "keys": (0, 808, 1280, 530), "board": (0, 1346, 1280, 465),
    "chart": (1288, 0, 585, 549), "tasks": (1288, 556, 403, 549), "chips": (1700, 556, 214, 78),
    "deck": (1288, 1112, 752, 930), "bar": (0, 1830, 56, 200), "today": (70, 1830, 56, 200),
}
KEYS = (-1.45, -.29, 2.9, 1.2)  # left, front, width, depth
BOARD = (-1.65, -.09, 3.3, 1.2)
VIEW = (3.26, 2.0375)

o.PALETTE.update({
    "Shell": ((.17, .19, .24), .95, .3, 0),
    "Edge": ((.66, .71, .82), 1, .18, 0),
    "Inner": ((.045, .054, .078), .8, .4, 0),
    "Glass": ((.004, .005, .008), 0, .07, 0),
    "Cell": ((.012, .014, .02), .1, .42, 0),
    "Mask": ((.008, .02, .038), .1, .45, 0),
    "Steel": ((.42, .46, .55), 1, .26, 0),
    "Copper": ((.72, .3, .1), 1, .24, 0),
    "Light": ((1, .42, .09), 0, .5, 1),
    "Art": ((1, 1, 1), .9, .36, 0),
    "Screen": ((1, 1, 1), 0, .1, 1),
    "Keycap": ((.02, .024, .034), 0, .5, 0),
})

ROWS = [
    (.108, [("esc", 1.35)] + [(f"F{i}", 1) for i in range(1, 13)] + [("⏻", 1.35)]),
    (.172, [(c, 1) for c in "`1234567890-="] + [("delete", 1.62)]),
    (.172, [("tab", 1.62)] + [(c, 1) for c in "QWERTYUIOP[]\\"]),
    (.172, [("caps", 1.9)] + [(c, 1) for c in "ASDFGHJKL;'"] + [("return", 1.9)]),
    (.172, [("shift", 2.45)] + [(c, 1) for c in "ZXCVBNM,./"] + [("shift", 2.45)]),
    (.172, [("fn", 1), ("ctrl", 1), ("alt", 1), ("cmd", 1.3), ("", 5.4), ("cmd", 1.3), ("alt", 1), ("←", 1), ("↓", 1), ("→", 1)]),
]


def layout():
    """Every key as label, centre x, centre y, width, depth."""
    left, front, width, depth = KEYS
    gap, y, keys = .024, front + depth - .02, []
    for deep, row in ROWS:
        unit = (width - .04 - gap * (len(row) - 1)) / sum(w for _, w in row)
        x = left + .02
        for label, w in row:
            keys.append((label, x + unit * w / 2, y - deep / 2, unit * w, deep))
            x += unit * w + gap
        y -= deep + gap
    return keys


def pixels(box, u, v):
    """Atlas UV for a point given as shares of a box, v measured from its top."""
    x, y, w, h = box
    return (x + u * w) / SIZE, 1 - (y + v * h) / SIZE


def plate(corners, at, mat, uv, r=.1):
    """One flat rounded face pointing up."""
    (x0, y0, x1, y1), pts, steps = corners, [], 8
    for cx, cy, start in ((x1 - r, y1 - r, 0), (x0 + r, y1 - r, 90), (x0 + r, y0 + r, 180), (x1 - r, y0 + r, 270)):
        for i in range(steps + 1):
            a = m.radians(start + 90 * i / steps)
            pts.append((cx + r * m.cos(a), cy + r * m.sin(a), 0))
    mesh = bpy.data.meshes.new("Plate")
    mesh.from_pydata(pts, [], [tuple(range(len(pts)))])
    obj = o.add(mesh, mat, (0, 0, at), smooth=False)
    paint_uv(obj, uv)
    return obj


def port(side, y, wide, tall, z, r=.02):
    x = side * (W / 2 - .012)
    turn = (m.pi / 2, 0, m.pi / 2)
    slab(wide + .022, tall + .022, .03, "Edge", (x, y, z), r=r + .01, bevel=.004, turn=turn, steps=3)
    slab(wide, tall, .036, "Glass", (x, y, z), r=r, bevel=.002, turn=turn, steps=3)
    # The tongue inside the socket, with its row of contacts on top.
    if wide > tall * 2:
        slab(wide * .66, tall * .2, .039, "Steel", (x, y, z - tall * .04), steps=0, turn=turn)
        slab(wide * .5, tall * .08, .0396, "Copper", (x, y, z + tall * .1), steps=0, turn=turn)


def base():
    part("Base", (0, 0, -.06))
    tray(W, D, .105, .05, .03, .17, "Shell")
    tube([(x, y, .1045) for x, y in rim(W - .05, D - .05, .145)], .0075, "Edge", 4, closed=True)
    for side, items in ((-1, [(.84, .13, .042), (.62, .13, .042), (.3, .3, .05)]), (1, [(.84, .24, .046), (.55, .13, .042), (.34, .055, .055)])):
        for y, wide, tall in items:
            port(side, y, wide, tall, .056, min(wide, tall) / 2 - .003)
    for x in (-1.6, 1.6):
        for y in (-1.03, 1.03):
            lathe([(0, .03), (.055, .03), (.055, .085), (.03, .085), (.03, .05), (0, .05)], "Steel", (x, y, 0), steps=14)
    # Ribs and vents across the floor.
    for i in range(5):
        slab(.03, .8, .012, "Steel", (-1.2 + .6 * i, -.62, .034), r=.008, bevel=.003, steps=1)
    for side in (-1, 1):
        for i in range(9):
            slab(.6, .02, .006, "Glass", (side * 1.17, .2 + .07 * i, .032), r=.008, bevel=.001, steps=1)
    # Where the fans blow out, across the back edge.
    for side in (-1, 1):
        slab(.86, .046, .012, "Glass", (side * 1.02, D / 2, .06), r=.02, bevel=.002, turn=UP, steps=3)
        for i in range(12):
            slab(.012, .046, .016, "Steel", (side * 1.02 - .385 + .07 * i, D / 2, .06), steps=0, turn=UP)


def battery():
    part("Battery", (0, 0, -.02))
    for x, w in ((-1.11, .98), (0, 1.12), (1.11, .98)):
        slab(w, .78, .045, "Cell", (x, -.63, 0), r=.05, bevel=.014, steps=4)
        slab(w - .1, .3, .003, "Inner", (x, -.72, .0235), r=.02, bevel=.001, steps=2)
        for k, (length, mat) in enumerate(((.34, "Steel"), (.22, "Inner"), (.28, "Inner"))):
            slab(length, .022, .003, mat, (x - w / 2 + .1 + length / 2, -.4 - .05 * k, .0238), r=.006, bevel=.001, steps=1)
        slab(.07, .07, .004, "Light", (x + w / 2 - .12, -.42, .0238), r=.015, bevel=.001, steps=2)
    slab(3.1, .05, .02, "Steel", (0, -.2, 0), r=.01, bevel=.004, steps=2)
    tube([(.1, -.2, .01), (.1, -.13, .03), (.22, -.07, .03)], .016, "Copper", 6)
    tube([(.15, -.2, .01), (.15, -.14, .03), (.27, -.07, .03)], .016, "Glass", 6)


def board():
    part("Board", (0, 0, -.018))
    def uv(co):
        return pixels(ATLAS["board"], (co.x - BOARD[0]) / BOARD[2], 1 - (co.y - BOARD[1]) / BOARD[3])
    for x0, y0, x1, y1 in ((-.74, .02, .74, 1.09), (-1.62, -.07, 1.62, .05)):
        slab(x1 - x0, y1 - y0, .022, "Mask", ((x0 + x1) / 2, (y0 + y1) / 2, 0), r=.03, bevel=.003, steps=3)
        plate((x0 + .003, y0 + .003, x1 - .003, y1 - .003), .0115 + (.0006 if x0 < -1 else 0), "Art", uv, .028)
    # The parts tall enough to matter in silhouette; the rest is drawn on.
    slab(.44, .44, .02, "Inner", (-.3, .62, .02), r=.02, bevel=.004, steps=2)
    slab(.27, .27, .022, "Steel", (-.3, .62, .036), r=.015, bevel=.005, steps=2)
    slab(.3, .3, .02, "Inner", (.34, .62, .02), r=.02, bevel=.004, steps=2)
    slab(.18, .18, .02, "Steel", (.34, .62, .034), r=.012, bevel=.004, steps=2)
    for i in range(4):
        slab(.13, .2, .024, "Cell", (-.51 + .16 * i, .22, .022), r=.008, bevel=.003, steps=1)
    slab(.46, .15, .02, "Cell", (.42, .2, .022), r=.01, bevel=.003, steps=1)
    slab(.12, .11, .024, "Steel", (.55, .2, .024), r=.008, bevel=.003, steps=1)
    for i in range(6):
        slab(.05, .05, .03, "Steel", (.6, .4 + .075 * i, .024), r=.02, bevel=.006, steps=2)
        slab(.045, .045, .026, "Cell", (-.62, .4 + .075 * i, .022), r=.008, bevel=.004, steps=1)
    slab(.34, .06, .04, "Cell", (0, 1.0, .028), r=.008, bevel=.004, steps=1)
    # Power coils beside each chip, with the winding showing on top.
    for x, y in ((-.64, .9), (-.5, .93), (-.36, .93), (.2, .93), (.34, .93), (.48, .9)):
        slab(.085, .085, .034, "Cell", (x, y, .026), r=.012, bevel=.006, steps=1)
        lathe([(.016, .0435), (.021, .0465), (.028, .0465), (.032, .0435)], "Copper", (x, y, 0), steps=10)
    # Tin capacitors: bright cans with a dark band.
    for x, y in ((.69, .22), (.69, .3), (-.04, .42), (-.04, .5), (.12, .34)):
        lathe([(0, .056), (.021, .056), (.026, .051), (.026, .02), (.03, .011)], "Steel", (x, y, 0), steps=10)
        lathe([(.0265, .032), (.0268, .032), (.0268, .023), (.0265, .023)], "Cell", (x, y, 0), steps=10)
    # Sockets where the keyboard, trackpad and fan cables plug in.
    for x, y, w in ((-.2, .07, .26), (.16, .07, .3), (-1.1, -.01, .2), (1.1, -.01, .2)):
        slab(w, .05, .022, "Inner", (x, y, .022), r=.005, bevel=.003, steps=1)
        slab(w - .03, .014, .008, "Steel", (x, y - .012, .036), r=.003, bevel=.001, steps=1)
    # Chip markings and a pin-one dot.
    for i in range(4):
        slab(.07, .008, .002, "Steel", (-.51 + .16 * i, .26, .0345), r=.002, bevel=.0005, steps=0)
        slab(.045, .008, .002, "Steel", (-.52 + .16 * i, .24, .0345), r=.002, bevel=.0005, steps=0)
    for x, y in ((-.68, 1.03), (.68, 1.03), (-1.55, -.01), (1.55, -.01)):
        screw(x, y, .013, "Copper", .03)


def blades(name, x):
    """A fan that spins about its own centre."""
    part(name, (x, .55, .012))
    verts, faces, count = [], [], 37
    for i in range(count):
        a, k = i * m.tau / count, len(verts)
        for t in range(5):
            r, lean = .13 + .2 * t / 4, a + .74 * (t / 4) ** 1.4
            for z in (-.02, .02):
                verts.append((r * m.cos(lean), r * m.sin(lean), z))
        for t in range(4):
            p = k + 2 * t
            faces.append((p, p + 2, p + 3, p + 1))
    mesh = bpy.data.meshes.new("Blades")
    mesh.from_pydata(verts, [], faces)
    o.add(mesh, "Steel")
    lathe([(0, .03), (.09, .03), (.13, .018), (.135, -.02)], "Inner", steps=28)
    lathe([(.05, .0305), (.056, .034), (.066, .034), (.07, .0305)], "Light", steps=28)
    # The hub's bearing cap, and a hoop that ties the blade tips together.
    lathe([(0, .036), (.018, .036), (.024, .03)], "Steel", steps=12)
    lathe([(.322, .021), (.331, .021)], "Inner", steps=40)


def cooling():
    part("Cooling", (0, 0, .012))
    for side in (-1, 1):
        x = side * 1.17
        lathe([(.4, -.028), (.415, -.02), (.415, .02), (.4, .03), (.35, .03), (.342, .022), (.342, -.028)], "Inner", (x, .55, 0), steps=48)
        lathe([(.346, .0302), (.352, .034), (.36, .034), (.366, .0302)], "Steel", (x, .55, 0), steps=48)
        # Fin stack against the back edge.
        for i in range(20):
            slab(.012, .12, .05, "Copper", (x - .3 + .0316 * i, 1.03, 0), r=.002, bevel=.001, steps=1)
        slab(.66, .13, .006, "Steel", (x, 1.03, .028), r=.01, bevel=.002, steps=2)
        for a in (.7, 2.4, 4.0, 5.5):
            screw(x + .44 * m.cos(a) * .93, .55 + .44 * m.sin(a) * .93, .012, "Steel", .024)
    # Two flattened heat pipes sweep from fin to fin over the chips.
    for k, (dip, z) in enumerate(((.7, .034), (.56, .034))):
        pts = []
        for i in range(41):
            x = -1.42 + 2.84 * i / 40
            t = min(1, max(0, (abs(x) - .5) / .5))
            t = t * t * (3 - 2 * t)
            pts.append((x, dip + (1.055 - .07 * k - dip) * t, z))
        # The section stands on its edge here, so squashing it lays the pipe flat.
        tube(pts, .032, "Copper", 8, squash=.625)
    for x, w in ((-.3, .4), (.34, .3)):
        slab(w, .34, .014, "Copper", (x, .63, .017), r=.02, bevel=.004, steps=2)
        for dx in (-1, 1):
            for dy in (-1, 1):
                # Sprung screws hold the cold plate flat against its chip.
                px, py = x + dx * (w / 2 - .035), .63 + dy * .135
                lathe([(.026, .024), (.026, .03), (.021, .032), (.026, .034), (.021, .037), (.021, .042)], "Steel", (px, py, 0), steps=10)
                screw(px, py, .042, "Steel", .02)
    # Brackets clamp both pipes to the plates.
    for x in (-.4, -.2, .29, .39):
        slab(.05, .27, .01, "Steel", (x, .63, .0565), r=.008, bevel=.003, steps=1)


def deck():
    part("Deck", (0, 0, .067))
    slab(W, D, .042, "Shell", r=.17, bevel=.014, steps=8)
    tube([(x, y, .0185) for x, y in rim(W - .012, D - .012, .164)], .0055, "Edge", 4, closed=True)
    def uv(co):
        return pixels(ATLAS["deck"], abs(co.x) / (W / 2), .5 - co.y / D)
    # Two mirrored halves share one half-width drawing.
    for side in (-1, 1):
        r, pts = .15, []
        for cx, cy, a0 in ((W / 2 - .02 - r, D / 2 - .02 - r, 90), (W / 2 - .02 - r, -D / 2 + .02 + r, 0)):
            pts += [(cx + r * m.cos(m.radians(a0 - 90 * i / 8)), cy + r * m.sin(m.radians(a0 - 90 * i / 8)), 0) for i in range(9)]
        pts = [(0, D / 2 - .02, 0)] + pts + [(0, -D / 2 + .02, 0)]
        pts = [(side * x, y, z) for x, y, z in pts]
        mesh = bpy.data.meshes.new("Half")
        mesh.from_pydata(pts, [], [tuple(range(len(pts))) if side < 0 else tuple(reversed(range(len(pts))))])
        obj = o.add(mesh, "Art", (0, 0, .0215), smooth=False)
        paint_uv(obj, uv)
    # The backlight under the keys, with a switch for each one.
    x, y, w, d = KEYS
    slab(w + .02, d + .02, .003, "Glass", (x + w / 2, y + d / 2, .0225), r=.03, bevel=.001, steps=3)
    for _, kx, ky, kw, kd in layout():
        tile(kx, ky, kw + .012, kd + .012, .0262, "Light")
    slab(1.24, .74, .006, "Glass", (0, -.75, .0205), r=.055, bevel=.001, steps=5)
    slab(1.225, .725, .007, "Shell", (0, -.75, .0212), r=.05, bevel=.002, steps=5)
    # A soft metal edge around the trackpad, wide enough not to break into dashes.
    # It stays clear of the pad, or its shadow would darken the whole surface.
    tube([(x, y - .75, .0215) for x, y in rim(1.245, .745, .058, 5)], .0082, "Steel", 4, closed=True)
    slab(.46, .03, .012, "Inner", (0, -D / 2 + .012, .017), r=.014, bevel=.003, steps=3)
    tube([(-1.2, D / 2 - .045, .02), (1.2, D / 2 - .045, .02)], .032, "Inner", 14)
    for x in (-1.22, 1.22):
        tube([(x - .06, D / 2 - .045, .02), (x + .06, D / 2 - .045, .02)], .034, "Edge", 14)
        # A turned collar at each end of the hinge, with a groove and a dark bush.
        for end in (-1, 1):
            lathe([(.034, -.016), (.041, -.013), (.041, -.004), (.036, -.001), (.036, .002), (.041, .005), (.041, .013), (.034, .016)],
                  "Edge", (x + end * .078, D / 2 - .045, .02), (0, m.pi / 2, 0), 16)
            tube([(x + end * .094, D / 2 - .045, .02), (x + end * .104, D / 2 - .045, .02)], .036, "Copper", 14)


def switches():
    """What sits under the keys. Its own part, so it can stay hidden until they lift."""
    part("Switches", (0, 0, .067))
    for _, kx, ky, kw, kd in layout():
        tile(kx, ky, kw - .02, kd - .02, .0276, "Glass")
        slab(min(kw * .5, .2), kd * .5, .012, "Inner", (kx, ky, .032), r=.012, bevel=.004, steps=1)
        tile(kx, ky, .03, .03, .039, "Light")


def keys():
    part("Keys", (0, 0, .067))
    box = ATLAS["keys"]
    for i, (_, x, y, w, d) in enumerate(layout()):
        obj = slab(w, d, .034, "Keycap", (x, y, .048), r=.026, bevel=.009, steps=2)
        delay = .62 * (x + 1.45) / 2.9 + .3 * (.91 - y) / 1.2
        first = lambda co, x=x, y=y: pixels(box, (co.x + x - KEYS[0]) / KEYS[2], 1 - (co.y + y - KEYS[1]) / KEYS[3])
        paint_uv(obj, first, (0, delay))


def lid():
    part("Lid", (0, D / 2 - .045, .087))
    H = 2.26
    slab(W, H, .046, "Shell", (0, .022, H / 2 + .02), r=.17, bevel=.018, turn=UP, steps=8)
    tube([(x, 0, z + H / 2 + .02) for x, z in rim(W - .01, H - .01, .165)], .006, "Edge", 4, closed=True)
    # The aerial seams across the back, as on any metal lid, and a foot that meets the hinge.
    for z in (.2, H - .14):
        slab(W - .022, .022, .003, "Inner", (0, .0455, z), steps=0, turn=UP)
    for x in (-1.32, 1.32):
        slab(.022, .16, .003, "Inner", (x, .0455, .12), steps=0, turn=UP)
    # Inside of the lid, seen once the display lifts away.
    slab(W - .12, H - .12, .004, "Inner", (0, -.002, H / 2 + .02), r=.12, bevel=.001, turn=UP, steps=6)
    for i in range(6):
        slab(.05, H - .5, .004, "Steel", (-1.25 + .5 * i, -.005, H / 2 + .02), r=.01, bevel=.001, turn=UP, steps=1)
    slab(2.4, .11, .006, "Mask", (0, -.006, .2), r=.02, bevel=.001, turn=UP, steps=2)
    for i in range(12):
        slab(.08, .05, .008, "Cell", (-1.0 + .18 * i, -.009, .2), r=.005, bevel=.002, turn=UP, steps=1)
    tube([(-.68, -.002, .0), (.68, -.002, .0)], .03, "Inner", 14)


def panel():
    """The display: glass, picture, and interface cards that can float forward."""
    H, z = 2.26, 2.26 / 2 + .02
    part("Panel", (0, D / 2 - .045, .087))
    slab(W - .05, H - .05, .012, "Glass", (0, -.008, z), r=.145, bevel=.003, turn=UP, steps=8)
    # The rubber seal that keeps the glass off the keys.
    tube([(x, -.0145, y + z) for x, y in rim(W - .058, H - .058, .141, 6)], .0075, "Inner", 4, closed=True)
    lathe([(0, 0), (.012, 0), (.016, .001), (.02, 0)], "Steel", (0, -.0145, H - .045), turn=UP, steps=14)
    px = VIEW[0] / 1280
    top = z + .022 + VIEW[1] / 2

    def card(x, y, w, h, box, depth, r):
        """x and y are pixels on the laptop's own screen."""
        obj = slab(w * px, h * px, .004, "Screen", (0, 0, 0), r=r * px, bevel=.0008, turn=UP, steps=5)
        obj.location = (-VIEW[0] / 2 + (x + w / 2) * px, -.017 - depth * .012, top - (y + h / 2) * px)
        paint_uv(obj, lambda co: pixels(box, .5 + co.x / (w * px), .5 - co.y / (h * px)), (depth, 0))
    card(0, 0, 1280, 800, ATLAS["screen"], 0, 22)
    card(228, 217, 585, 549, ATLAS["chart"], .4, 20)
    card(839, 217, 403, 549, ATLAS["tasks"], .62, 20)
    x, y, w, h = ATLAS["chips"]
    for i in range(4):
        card(228 + i * 266.7, 113, 214, 78, (x, y + i * 86, w, h), .5 - .06 * abs(i - 2), 18)
    # The chart's bars, standing a little further out than their card.
    for i, tall in enumerate((150, 190, 130, 220, 180, 270)):
        bx = 28 + 84 * i
        card(228 + bx, 217 + 492 - tall, 56, tall, ATLAS["today" if i == 5 else "bar"], .7 + .06 * i, 10)


def flat_material(name, color):
    """Colour times ambient occlusion, with no lighting."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    tree = mat.node_tree
    tree.nodes.clear()
    shade = tree.nodes.new("ShaderNodeAmbientOcclusion")
    shade.inputs["Color"].default_value = (*color, 1)
    shade.inputs["Distance"].default_value = .06
    shade.samples = 16
    emit = tree.nodes.new("ShaderNodeEmission")
    result = tree.nodes.new("ShaderNodeOutputMaterial")
    tree.links.new(shade.outputs["Color"], emit.inputs["Color"])
    tree.links.new(emit.outputs["Emission"], result.inputs["Surface"])


def shoot(name, centre, size, res):
    scene = bpy.context.scene
    camera = bpy.data.objects.new("Above", bpy.data.cameras.new("Above"))
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = max(size)
    camera.location = (*centre, 5)
    scene.collection.objects.link(camera)
    scene.camera = camera
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = False
    scene.render.resolution_x, scene.render.resolution_y = res
    scene.view_settings.view_transform = "Standard"
    scene.render.filepath = str(out / f"{name}.png")
    bpy.ops.render.render(write_still=True)


def art():
    """Detail far too fine to model in the browser, drawn from above instead."""
    colors = {
        "Metal": (.09, .098, .122), "Hole": (.004, .005, .008), "Green": (.008, .022, .042), "Trace": (.02, .058, .1), "Gold": (.72, .42, .12),
        "Chip": (.012, .014, .02), "Text": (.2, .24, .32), "Tin": (.4, .44, .52), "Tan": (.32, .18, .08), "Silk": (.42, .5, .62), "Lamp": (1, .5, .13),
    }
    # Half of the deck: speaker holes and a fine edge line.
    o.reset()
    for name, color in colors.items():
        flat_material(name, color)
    part("Art")
    slab(4, 3, .02, "Metal", (.875, 0, -.01), r=.01)
    for i in range(4):
        for j in range(44):
            lathe([(0, .002), (.0095, .002)], "Hole", (1.535 + .036 * i, .86 - .0255 * j + (.0127 if i % 2 else 0), 0), steps=10)
    slab(.05, .02, .004, "Lamp", (1.6, -.98, 0), r=.008, bevel=.001)
    shoot("deck", (W / 4, 0), (W / 2, D), (752, round(752 * D / (W / 2))))

    o.reset()
    for name, color in colors.items():
        flat_material(name, color)
    part("Art")
    rnd = random.Random(7)
    x0, y0, w, d = BOARD
    slab(w + .2, d + .2, .02, "Green", (0, y0 + d / 2, -.01), r=.01)
    # Parallel copper runs with 45 degree bends.
    for _ in range(46):
        x, y, lanes = rnd.uniform(-.7, .7), rnd.uniform(.05, 1.05), rnd.randint(3, 7)
        ends = [(x, y)]
        a = rnd.choice((0, 90, 180, 270))
        for _ in range(3):
            run = rnd.uniform(.08, .3)
            ends.append((ends[-1][0] + run * m.cos(m.radians(a)), ends[-1][1] + run * m.sin(m.radians(a))))
            a += rnd.choice((-45, 45))
        for k in range(lanes):
            tube([(px + .011 * k, py + .011 * k, .0002) for px, py in ends], .0028, "Trace", 4)
    for k in range(5):
        tube([(-1.6, -.05 + .012 * k, .0002), (1.6, -.05 + .012 * k, .0002)], .0028, "Trace", 4)
    taken = [(-.3, .62, .28), (.34, .62, .2)]

    def free(x, y, r):
        if any(abs(x - a) < r + b and abs(y - c) < r + b for a, c, b in taken):
            return False
        taken.append((x, y, r))
        return True
    for _ in range(900):
        strip = rnd.random() < .28
        x = rnd.uniform(-1.56, 1.56) if strip else rnd.uniform(-.7, .7)
        y = rnd.uniform(-.045, .03) if strip else rnd.uniform(.06, 1.05)
        kind = rnd.random()
        flip = rnd.random() < .5
        if kind < .07 and not strip and free(x, y, .07):
            s = rnd.uniform(.07, .11)
            slab(s, s, .014, "Chip", (x, y, .007), r=.004, bevel=.001, steps=1)
            for k in range(6):
                for side in (-1, 1):
                    off = -s / 2 + s * (k + .5) / 6
                    slab(.007, .012, .004, "Tin", (x + off, y + side * (s / 2 + .006), .002), r=.001, bevel=.0005, steps=1)
                    slab(.012, .007, .004, "Tin", (x + side * (s / 2 + .006), y + off, .002), r=.001, bevel=.0005, steps=1)
            for k in range(2):
                slab(s * .5, .006, .001, "Text", (x - s * .1, y + .012 - .02 * k, .0146), r=.001, bevel=.0002, steps=1)
            lathe([(0, .0148), (.005, .0148)], "Text", (x - s * .36, y + s * .36, 0), steps=8)
        elif free(x, y, .017):
            a, b = (.024, .012) if flip else (.012, .024)
            body = rnd.choice(("Tan", "Chip", "Chip", "Tan", "Trace"))
            slab(a, b, .009, "Tin", (x, y, .004), r=.001, bevel=.0005, steps=1)
            slab(a * (.5 if flip else 1.02), b * (1.02 if flip else .5), .011, body, (x, y, .005), r=.001, bevel=.0005, steps=1)
    # Stand-ins for the tall parts, so each one leaves a soft shadow around it.
    for x, y, wide, deep in ([(-.3, .62, .44, .44), (.34, .62, .3, .3), (.42, .2, .46, .15), (0, 1.0, .34, .06), (-.2, .07, .26, .05), (.16, .07, .3, .05)]
                       + [(-.51 + .16 * i, .22, .13, .2) for i in range(4)] + [(x, y, .085, .085) for x, y in ((-.64, .9), (-.5, .93), (-.36, .93), (.2, .93), (.34, .93), (.48, .9))]):
        slab(wide, deep, .05, "Chip", (x, y, .025), r=.008, bevel=.001, steps=1)
    for x, y in ((-.68, 1.03), (.68, 1.03), (-1.55, -.01), (1.55, -.01), (-.02, .33), (.62, .86)):
        lathe([(0, .013), (.044, .013), (.044, 0)], "Gold", (x, y, 0), steps=24)
    for x, y, s in ((-.3, .62, .5), (.34, .62, .36)):
        for k in range(4):
            c, sn = m.cos(k * m.pi / 2), m.sin(k * m.pi / 2)
            slab(.004 if k % 2 == 0 else s, s if k % 2 == 0 else .004, .001, "Silk", (x + c * s / 2, y + sn * s / 2, .001), r=.001, bevel=.0002, steps=1)
    for k in range(22):
        slab(.009, .035, .004, "Gold", (-.16 + .0152 * k, .93, .002), r=.001, bevel=.0005, steps=1)
    shoot("board", (0, y0 + d / 2), (w, d), (1280, 465))


if "--art" in sys.argv:
    art()
o.reset()
for build in (base, battery, board, cooling, lambda: blades("FanL", -1.17), lambda: blades("FanR", 1.17), deck, switches, keys, lid, panel):
    build()
o.finish(
    {"Base": 0, "Battery": 1, "Board": 1, "Cooling": 2, "FanL": 2, "FanR": 2, "Deck": 3, "Switches": 3, "Keys": 4, "Lid": 5, "Panel": 6},
    below=("Base", "Battery", "Board", "Cooling", "Deck", "Switches", "Keys"),
)
o.export(out / "laptop.glb")
(out / "keys.json").write_text(json.dumps({"box": KEYS, "keys": layout()}))
