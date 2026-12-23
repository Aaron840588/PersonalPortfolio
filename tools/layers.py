"""Render a scroll-driven turn of each hero layer with Cycles.

Run from the repo root with Blender 5.3 (or the bpy package):
    blender -b --factory-startup -P tools/layers.py -- OUTPUT_DIR [frames] [layer]
Then stack the frames with tools/pack-layers.py.
"""
import bpy
import math as m
import sys
from pathlib import Path
from mathutils import Vector

args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
out = Path(args[0]).resolve()
frames = int(args[1]) if len(args) > 1 else 32
only = args[2] if len(args) > 2 else None

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(Path("public/device.glb").resolve()))
scene = bpy.context.scene

# (metallic, roughness, coat, emission strength); amber stays below clipping.
finish = {
    "Titanium": (1, .27, 0, 0), "Slate": (.85, .36, .15, 0), "Black": (.35, .42, .2, 0),
    "Glass": (.2, .16, 1, 0), "Nickel": (1, .2, 0, 0), "Brass": (1, .3, 0, 0),
    "Amber": (0, .4, 0, 1.1), "Glow": (0, .4, 0, 1.2),
}
for mat in bpy.data.materials:
    metal, rough, coat, power = finish[mat.name.split(".")[0]]
    tree = mat.node_tree
    bsdf = tree.nodes["Principled BSDF"]
    bsdf.inputs["Metallic"].default_value = metal
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Coat Weight"].default_value = coat
    bsdf.inputs["Coat Roughness"].default_value = .08
    bsdf.inputs["Emission Strength"].default_value = power
    if power:
        bsdf.inputs["Emission Color"].default_value = (1, .44, .1, 1)
    if metal > .5:
        # Fine brushing: noise stretched along one axis of the plate.
        coords = tree.nodes.new("ShaderNodeTexCoord")
        scale = tree.nodes.new("ShaderNodeMapping")
        scale.inputs["Scale"].default_value = (2, 160, 160)
        noise = tree.nodes.new("ShaderNodeTexNoise")
        noise.inputs["Detail"].default_value = 3
        level = tree.nodes.new("ShaderNodeMapRange")
        level.inputs["To Min"].default_value = rough - .06
        level.inputs["To Max"].default_value = rough + .1
        tree.links.new(coords.outputs["Object"], scale.inputs["Vector"])
        tree.links.new(scale.outputs["Vector"], noise.inputs["Vector"])
        tree.links.new(noise.outputs["Fac"], level.inputs["Value"])
        tree.links.new(level.outputs["Result"], bsdf.inputs["Roughness"])

world = bpy.data.worlds.new("Night")
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (.03, .042, .075, 1)
world.node_tree.nodes["Background"].inputs[1].default_value = .7
scene.world = world

def panel(at, size, color, power):
    light = bpy.data.lights.new("Panel", "AREA")
    light.shape, light.size, light.size_y = "RECTANGLE", *size
    light.color, light.energy = color, power
    obj = bpy.data.objects.new("Panel", light)
    obj.location = at
    obj.rotation_euler = (-Vector(at)).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(obj)

# The same studio as the live scene: cool key, thin rim, warm kicker.
panel((-4.5, -2, 5), (3, 7), (.9, .94, 1), 520)
panel((4.5, 4, 2.5), (.8, 8), (.6, .76, 1), 620)
panel((5, -2.5, .6), (1.2, 4), (1, .66, .36), 260)
panel((0, 4, 5), (7, 1.6), (.75, .85, 1), 240)

camera = bpy.data.objects.new("Camera", bpy.data.cameras.new("Camera"))
camera.data.angle = m.radians(26)
camera.location = (0, -10.9 * m.cos(.56), 10.9 * m.sin(.56))
camera.rotation_euler = (-camera.location).to_track_quat("-Z", "Y").to_euler()
scene.collection.objects.link(camera)
scene.camera = camera

scene.render.engine = "CYCLES"
scene.cycles.samples = 40
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 6
scene.render.resolution_x, scene.render.resolution_y = 480, 336
scene.render.film_transparent = True
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.view_settings.view_transform = "Khronos PBR Neutral"
scene.render.use_persistent_data = True

layers = {name: bpy.data.objects[name] for name in ("Systems", "Process", "People")}
# Different starting angles keep the two circuit layers from looking alike.
turns = {"Systems": (18, 80), "Process": (128, -80), "People": (-40, 80)}
for name, layer in layers.items():
    if only and name != only:
        continue
    for other, root in layers.items():
        for part in root.children_recursive:
            part.hide_render = other != name
    layer.rotation_mode = "XYZ"
    layer.location = (0, 0, 0)
    for frame in range(frames):
        t = frame / max(1, frames - 1)
        layer.rotation_euler = (0, 0, m.radians(turns[name][0] + turns[name][1] * t))
        scene.render.filepath = str(out / name.lower() / f"{frame:02}.png")
        bpy.ops.render.render(write_still=True)
