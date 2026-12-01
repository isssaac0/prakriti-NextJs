"""
Prakriti — Blender model generator.
Run:  blender --background --python blender/generate_produce.py
Builds the produce models used in the hero scene (tomato, orange, carrot,
chilli, brinjal, leaf) and exports each as a .glb into ./public/models/.
The site's hero scene (src/components/HeroScene.jsx) builds the same six
shapes procedurally in Three.js so it runs without these files; the .glb
exports are the Blender source-of-truth for the 3D assets.
"""
import bpy, bmesh, math, os

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "models")
os.makedirs(OUT, exist_ok=True)

def clear():
    bpy.ops.object.select_all(action="SELECT"); bpy.ops.object.delete()

def mat(name, rgba, rough=0.35, coat=0.8):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = rgba; b.inputs["Roughness"].default_value = rough
    if "Coat Weight" in b.inputs: b.inputs["Coat Weight"].default_value = coat
    return m

def assign(obj, m):
    obj.data.materials.clear(); obj.data.materials.append(m)

def export(name):
    path = os.path.join(OUT, name + ".glb")
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=False)
    print("exported", path)

GREEN = (0.18, 0.49, 0.24, 1)

def tomato():
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=48, radius=1)
    t = bpy.context.object; t.name = "Tomato"; t.scale = (1, 1, 0.86); bpy.ops.object.shade_smooth()
    assign(t, mat("TomatoRed", (0.85, 0.2, 0.12, 1), 0.3, 1.0))
    for i in range(6):
        a = i / 6 * math.tau
        bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=0.16, depth=0.6, location=(math.cos(a) * .26, math.sin(a) * .26, .8),
                                        rotation=(math.sin(a) * 1.25, -math.cos(a) * 1.25, 0))
        assign(bpy.context.object, mat("Leaf", GREEN, 0.55, 0.2))

def orange():
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=48, radius=0.85)
    o = bpy.context.object; o.name = "Orange"; bpy.ops.object.shade_smooth()
    tex = bpy.data.textures.new("peel", "CLOUDS"); tex.noise_scale = 0.05
    d = o.modifiers.new("peel", "DISPLACE"); d.texture = tex; d.strength = 0.012
    assign(o, mat("OrangePeel", (0.95, 0.54, 0.07, 1), 0.5, 0.3))

def carrot():
    bpy.ops.mesh.primitive_cone_add(vertices=40, radius1=0.42, radius2=0.02, depth=2.3, location=(0, 0, 0))
    c = bpy.context.object; c.name = "Carrot"; bpy.ops.object.shade_smooth()
    assign(c, mat("CarrotOrange", (0.95, 0.42, 0.1, 1), 0.5, 0.3))
    for i in range(5):
        a = i / 5 * math.tau
        bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=0.07, depth=1.0, location=(math.cos(a) * .12, math.sin(a) * .12, 1.5))
        assign(bpy.context.object, mat("CarrotTop", GREEN, 0.55, 0.2))

def chilli():
    pts = [(0, 0, 0), (0.15, 0, -0.5), (0.45, 0, -1.0), (0.9, 0, -1.4)]
    cu = bpy.data.curves.new("chilliCurve", "CURVE"); cu.dimensions = "3D"; sp = cu.splines.new("NURBS"); sp.points.add(len(pts) - 1)
    for p, c in zip(sp.points, pts): p.co = (*c, 1)
    cu.bevel_depth = 0.2; cu.bevel_resolution = 8; cu.use_fill_caps = True
    o = bpy.data.objects.new("Chilli", cu); bpy.context.collection.objects.link(o)
    o.data.materials.append(mat("ChilliRed", (0.77, 0.09, 0.11, 1), 0.25, 1.0))

def brinjal():
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=32, radius=0.7)
    b = bpy.context.object; b.name = "Brinjal"; b.scale = (0.8, 0.8, 1.5); bpy.ops.object.shade_smooth()
    assign(b, mat("BrinjalPurple", (0.24, 0.09, 0.35, 1), 0.2, 1.0))

def leaf():
    bpy.ops.mesh.primitive_plane_add(size=2); l = bpy.context.object; l.name = "Leaf"
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.subdivide(number_cuts=12); bpy.ops.object.mode_set(mode="OBJECT")
    for v in l.data.vertices:
        t = (v.co.y + 1) / 2; v.co.x *= math.sin(t * math.pi) * 0.9; v.co.z = abs(v.co.x) * 0.35
    l.modifiers.new("solid", "SOLIDIFY").thickness = 0.03; bpy.ops.object.shade_smooth()
    assign(l, mat("LeafGreen", (0.25, 0.6, 0.29, 1), 0.5, 0.3))

for fn in (tomato, orange, carrot, chilli, brinjal, leaf):
    clear(); fn(); export(fn.__name__)
print("Done — 6 models exported to", OUT)
