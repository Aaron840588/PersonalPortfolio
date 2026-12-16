"""Generate the three independent assemblies. Run from the repo root with Blender 5.3 -b -P tools/device.py."""
import bpy
import math as m
from pathlib import Path

bpy.ops.wm.read_factory_settings(use_empty=True)
materials = {}
meshes = {}
for name, color in [('Titanium',(.36,.4,.48)), ('Slate',(.044,.056,.085)), ('Black',(.009,.012,.018)), ('Amber',(1,.32,.04)), ('White',(.9,.93,1)), ('Brass',(.6,.27,.06))]:
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color,1)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color,1)
    bsdf.inputs["Metallic"].default_value = .85
    bsdf.inputs["Roughness"].default_value = .27
    if name == "Amber":
        bsdf.inputs["Emission Color"].default_value = (*color,1)
        bsdf.inputs["Emission Strength"].default_value = 1.45
    materials[name] = mat

def place(name, verts, faces, material, x, y, z, angle=0):
    if name not in meshes:
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(verts, [], faces)
        mesh.materials.append(materials[material])
        for face in mesh.polygons:
            face.use_smooth = len(face.vertices)==4
        meshes[name] = mesh
    obj = bpy.data.objects.new(name,meshes[name])
    bpy.context.collection.objects.link(obj)
    obj.parent = root
    obj.location = (x,y,z)
    obj.rotation_euler.z = angle

def plate(name, w, d, h, r, b, mat, z, x=0, y=0, angle=0, steps=8):
    # Six contours define the rolled edge on each side of a CNC plate.
    verts, faces = [], []
    n = 4*(steps+1)
    for j,(inset,level) in enumerate([(b,0),(.29*b,.29*b),(0,b),(0,h-b),(.29*b,h-.29*b),(b,h)]):
        for k in range(4):
            a = k*m.pi/2
            cx = (1 if k in (0,3) else -1)*(w/2-r)
            cy = (1 if k<2 else -1)*(d/2-r)
            for i in range(steps+1):
                t = a+i*m.pi/(2*steps)
                verts.append((cx+(r-inset)*m.cos(t),cy+(r-inset)*m.sin(t),level-h/2))
        if j:
            for i in range(n):
                u,v = (j-1)*n+i,(j-1)*n+(i+1)%n
                faces.append((u,v,v+n,u+n))
    faces.extend([tuple(reversed(range(n))),tuple(range(5*n,6*n))])
    place(name,verts,faces,mat,x,y,z,angle)

def emblem(name, pts):
    verts=[(x*.58,y*.58,0) for x,y in pts]
    place(name,verts,[tuple(range(len(verts)))],'Amber',0,0,.23)

for layer, name in enumerate(['Systems','Process','People']):
    root = bpy.data.objects.new(name,None)
    bpy.context.collection.objects.link(root)
    root.location.z = (layer-1)*.62
    plate('Chassis',3.32,3.32,.32,.32,.044,'Slate',0)
    plate('LowerLip',3.27,3.27,.064,.31,.019,'Titanium',-.173)
    plate('BrightEdge',3.33,3.33,.075,.33,.018,'Titanium',.155)
    plate('Face',3.22,3.22,.032,.28,.009,'Black',.19)
    plate('Inset',3.18,3.18,.03,.26,.009,'Slate',.198)
    if layer<2:
        plate('Insulator',2.99,2.99,.105,.26,.018,'Black',.25)
        plate('LightGuide',3.04,3.04,.064,.27,.019,'Amber',.321)
        plate('Bus',2.84,2.84,.035,.22,.01,'Brass',.363)
        plate('Die',2.74,2.74,.033,.21,.008,'Black',.371)
        for i in range(11):
            plate('Trace',2.35,.019,.009,.008,.002,'Brass',.391,0,(i-5)*.198,steps=2)
        plate('Core',1.26,1.26,.04,.15,.012,'Amber',.405)
    for side in range(4):
        a = side*m.pi/2
        def edge(label,w,h,offset,material,depth=1.661):
            plate(label,w,.014,h,.006,.002,material,0,offset*m.cos(a)+depth*m.sin(a),offset*m.sin(a)-depth*m.cos(a),a,1)
        for i in range(18):
            edge('Fin',.036,.176,.13+i*.063,'Black')
        edge('Display',.91,.146,-.78,'Black')
        for i in range(layer+1):
            edge('Indicator',.094,.047,-1.12+i*.134,'Amber',1.67)
        edge('Serial',.24,.016,-.51,'Titanium',1.67)
    if layer==2:
        for i in range(4):
            a=m.pi/2*i+m.pi/4
            x,y=1.81*m.cos(a),1.81*m.sin(a)
            plate('Bolt',.119,.119,.017,.059,.005,'Titanium',.216,x,y,steps=4)
            plate('Slot',.076,.017,.004,.008,.001,'Black',.226,x,y,a,2)
        # The three facets echo the cube in the site navigation.
        emblem('Top',[(-.88,.47),(0,.02),(.88,.47),(0,.94)])
        emblem('Left',[(-.88,.36),(-.88,-.49),(-.06,-.94),(-.06,-.08)])
        emblem('Right',[(.06,-.08),(.06,-.94),(.88,-.49),(.88,.36)])

bpy.ops.export_scene.gltf(filepath=str(Path('public/device.glb').resolve()),export_format='GLB',export_texcoords=False,export_cameras=False)
