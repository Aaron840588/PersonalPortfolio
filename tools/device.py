"""Generate the three independent assemblies. Run from the repo root with Blender 5.3 -b -P tools/device.py."""
import bpy
import sys
import math as m
from pathlib import Path

bpy.ops.wm.read_factory_settings(use_empty=True)
materials = {}
meshes = {}
for name, color in [('Titanium',(.36,.4,.48)), ('Slate',(.044,.056,.085)), ('Black',(.009,.012,.018)), ('Amber',(1,.32,.04)), ('Glass',(.014,.021,.035)), ('Nickel',(.28,.30,.34)), ('Glow',(1,.48,.085)), ('Brass',(.6,.27,.06))]:
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color,1)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color,1)
    bsdf.inputs["Metallic"].default_value = .85
    bsdf.inputs["Roughness"].default_value = .27
    if name == "Glass":
        bsdf.inputs["Metallic"].default_value = .32
        bsdf.inputs["Coat Weight"].default_value = .9
        bsdf.inputs["Coat Roughness"].default_value = .11
    if name in ("Amber", "Glow"):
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

def ring(name, radius, w, height, mat):
    # Lathed trim on the smoked cover, with a narrow polished chamfer.
    verts, faces = [], []
    profile = [(-w,0),(-w*.72,.006),(w*.72,.006),(w,0)]
    for i in range(96):
        a = i*m.tau/96
        for r,z in profile:
            verts.append(((radius+r)*m.cos(a),(radius+r)*m.sin(a),z))
        for j in range(3):
            k = 4*i + j
            faces.append((k,k+1,(k+5)%384,(k+4)%384))
    place(name,verts,faces,mat,0,0,height)

def emblem(name, pts):
    verts=[(x*.49,y*.49,0) for x,y in pts]
    place(name,verts,[tuple(range(len(verts)))], 'Glow' if name=='Top' else 'Amber',0,0,.249)

for layer, name in enumerate(['Systems','Process','People']):
    root = bpy.data.objects.new(name,None)
    bpy.context.collection.objects.link(root)
    root.location.z = (layer-1)*.73
    plate('Chassis',3.32,3.32,.32,.32,.044,'Slate',0)
    plate('LowerLip',3.27,3.27,.064,.31,.019,'Titanium',-.173)
    plate('BrightEdge',3.33,3.33,.075,.33,.018,'Titanium',.155)
    plate('Face',3.22,3.22,.032,.28,.009,'Black',.19)
    plate('Inset',3.15,3.15,.035,.26,.012,'Glass',.198)
    plate('Seam',3.318,3.318,.016,.31,.005,'Black',-.115)
    plate('Chamfer',3.306,3.306,.019,.31,.005,'Nickel',-.128)
    if layer<2:
        plate('Insulator',2.99,2.99,.105,.26,.018,'Black',.25)
        plate('LightGuide',3.065,3.065,.034,.27,.009,'Amber',.314)
        plate('Spreader',3.02,3.02,.04,.27,.012,'Nickel',.35)
        plate('Bus',2.84,2.84,.035,.22,.01,'Brass',.363)
        plate('Die',2.74,2.74,.033,.21,.008,'Black',.371)
        for side in range(4):
            a=side*m.pi/2
            for j in range(-6,7):
                u=j*.109
                def pad(label,width,depth,v,mat,z):
                    plate(label,width,depth,.012,.006,.002,mat,z,u*m.cos(a)-v*m.sin(a),u*m.sin(a)+v*m.cos(a),a,1)
                pad('Trace',.016,.44,1.02,'Brass',.395)
                pad('Pin',.06,.13,1.194,'Nickel',.398)
                pad('Contact',.052,.086,.876,'Brass',.406)
        plate('CoreBase',1.68,1.68,.063,.16,.018,'Brass',.414)
        plate('Core',1.59,1.59,.035,.13,.009,'Amber',.46)
        plate('Chip',1.52,1.52,.036,.13,.012,'Glass',.492)
        # Stagger the etched light paths around each processor.
        plate('DieMark',.62,.62,.012,.065,.004,'Nickel',.516)
        for corner in range(4):
            a=corner*m.pi/2+m.pi/4
            x,y=1.525*m.cos(a),1.525*m.sin(a)
            plate('Socket',.21,.21,.056,.104,.012,'Titanium',.415,x,y,steps=4)
            plate('InnerSocket',.157,.157,.025,.078,.005,'Black',.45,x,y,steps=4)
            plate('Optic',.083,.083,.022,.041,.007,'Amber',.468,x,y,steps=4)
            for i in range(3):
                t=corner*m.pi/2
                v=.422+.09*i
                plate('Gate',.71,.024,.009,.011,.003,'Brass' if i!=layer else 'Amber',.517,
                      -.065*m.cos(t)-v*m.sin(t),v*m.cos(t)-.065*m.sin(t),t,2)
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
        plate('Medallion',1.43,1.43,.022,.714,.007,'Black',.23,steps=24)
        ring('Trim',.72,.018,.235,'Nickel')
        ring('Copper',.78,.007,.218,'Brass')
        ring('Dial',.91,.006,.217,'Nickel')
        for i in range(48):
            a=m.tau*i/48
            plate('Beacon' if i%12==0 else 'Index',.068,.014,.009,.006,.002,'Glow' if i%12==0 else 'Brass',.222,.846*m.cos(a),.846*m.sin(a),a,1)
        # The three facets echo the cube in the site navigation.
        emblem('Top',[(-.88,.47),(0,.02),(.88,.47),(0,.94)])
        emblem('Left',[(-.88,.36),(-.88,-.49),(-.06,-.94),(-.06,-.08)])
        emblem('Right',[(.06,-.08),(.06,-.94),(.88,-.49),(.88,.36)])

bpy.ops.export_scene.gltf(filepath=str(Path('studio.glb').resolve()),export_format='GLB',export_texcoords=False,export_cameras=False)

if '--save-source' in sys.argv:
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(Path('Flow-Device.blend').resolve()),compress=True)
