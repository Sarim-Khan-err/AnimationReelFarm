# cutaway.py: the slow, high-quality way. Renders the cutaway shot of the example with Blender's Cycles: real light,
# light inside the skin, soft shadows. Uses the same models as the browser engine.
#   blender -b --python cutaway.py -- --out out --frames 1            one picture
#   blender -b --python cutaway.py -- --out out --seconds 3           all frames of a 3 second shot, as PNG files
#   options: --samples 128  --width 1080  --cut 0.03  (where the front is cut away, in metres)  --models ../engine/models
# Then: ffmpeg -framerate 30 -i out/%04d.png -c:v libx264 -pix_fmt yuv420p shot.mp4
# Needs Blender 4.4 or newer. Run  node pack.mjs --unpack ../engine/models plain  first and pass --models plain,
# because Blender cannot read the small packed files of the engine.
import bpy, bmesh, math, os, sys
from mathutils import Vector

args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else sys.argv[1:]
opt = {args[i][2:]: args[i + 1] for i in range(0, len(args), 2)}
here = os.path.dirname(os.path.abspath(__file__))
MODELS, OUT = opt.get("models", os.path.join(here, "plain")), os.path.abspath(opt.get("out", "out"))
FPS, CUT, WIDTH = 30, float(opt.get("cut", 0.03)), int(opt.get("width", 1080))
FRAMES = int(opt["frames"]) if "frames" in opt else round(float(opt.get("seconds", 3)) * FPS)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
linear = lambda h: [((c / 255 + 0.055) / 1.055) ** 2.4 if c > 10 else c / 3294.6 for c in bytes.fromhex(h[1:])] + [1]


# Surfaces. "deep" is how far light travels inside, in metres: this is what makes tissue look soft and wet.
def surface(name, colour, rough=0.35, deep=0.0, coat=0.0, metal=0.0, bump=0.0, size=60, spots=None):
    m = bpy.data.materials.new(name)
    if hasattr(m, "use_nodes"): m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    b = n.get("Principled BSDF")
    b.inputs["Base Color"].default_value = linear(colour)
    b.inputs["Roughness"].default_value, b.inputs["Metallic"].default_value = rough, metal
    b.inputs["Coat Weight"].default_value, b.inputs["Coat Roughness"].default_value = coat, 0.12
    if deep:
        b.inputs["Subsurface Weight"].default_value, b.inputs["Subsurface Scale"].default_value = 1, deep
        b.inputs["Subsurface Radius"].default_value = (1, 0.32, 0.2)
    if bump or spots:
        where, noise = n.new("ShaderNodeTexCoord"), n.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value, noise.inputs["Detail"].default_value = size, 6
        l.new(where.outputs["Object"], noise.inputs["Vector"])
        if bump:
            h = n.new("ShaderNodeBump"); h.inputs["Strength"].default_value, h.inputs["Distance"].default_value = 0.6, bump
            l.new(noise.outputs["Fac"], h.inputs["Height"]); l.new(h.outputs["Normal"], b.inputs["Normal"])
        if spots:
            r = n.new("ShaderNodeValToRGB")
            r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = 0.38, 0.62
            r.color_ramp.elements[0].color, r.color_ramp.elements[1].color = linear(spots), linear(colour)
            l.new(noise.outputs["Fac"], r.inputs["Fac"]); l.new(r.outputs["Color"], b.inputs["Base Color"])
    return m


LUNG = surface("lung", "#e8938d", 0.34, 0.006, 0.5, bump=0.0012, size=90, spots="#cf7472")
LUNG_IN = surface("lung inside", "#b8433f", 0.45, 0.004, 0.35, bump=0.0015, size=140, spots="#8f2b2b")
HEART, HEART_IN = surface("heart", "#b93a33", 0.28, 0.005, 0.7, bump=0.001, size=60, spots="#96302c"), surface("heart inside", "#8a2222", 0.4, 0.003, 0.5, bump=0.001, size=90)
PIPE, MUSCLE = surface("windpipe", "#dfe6e6", 0.35, 0.004, 0.4), surface("muscle", "#b8302a", 0.35, 0.004, 0.6, bump=0.0012, size=80, spots="#93231f")
SKIN_IN = surface("inside of the body", "#a2503f", 0.45, 0.003, 0.35, bump=0.0015, size=70, spots="#86382e")
SKIN = surface("skin", "#c98662", 0.45, 0.006, 0.05, bump=0.0003, size=900)


def load(name):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(MODELS, name + ".glb"))
    new = [o for o in bpy.data.objects if o not in before]
    meshes = [o for o in new if o.type == "MESH" and not o.name.startswith("Icosphere")]
    for o in meshes:  # work the place of every part into its points
        o.data = o.data.copy(); o.data.transform(o.matrix_world); o.parent = None; o.matrix_world.identity(); o.data.shade_smooth()
    for o in new:
        if o not in meshes: bpy.data.objects.remove(o)
    return meshes


# Blender: z is up and the body looks to -y. Everything in front of y = -cut goes, and a solid part gets a new face there.
def slice_front(o, y, inside, close=True):
    o.data.materials.append(inside)
    b = bmesh.new(); b.from_mesh(o.data)
    bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-5)
    r = bmesh.ops.bisect_plane(b, geom=b.verts[:] + b.edges[:] + b.faces[:], plane_co=(0, y, 0), plane_no=(0, -1, 0), clear_outer=True)
    rim = [e for e in r["geom_cut"] if isinstance(e, bmesh.types.BMEdge)]
    if rim and close:
        for f in bmesh.ops.triangle_fill(b, use_beauty=True, use_dissolve=False, edges=rim, normal=(0, -1, 0))["geom"]:
            if isinstance(f, bmesh.types.BMFace): f.material_index, f.smooth = len(o.data.materials) - 1, False
    b.to_mesh(o.data); b.free()


parts = {}
for name, outside, inside in [("lung-male", LUNG, LUNG_IN), ("heart-male", HEART, HEART_IN), ("trachea-male", PIPE, PIPE), ("larynx-male", PIPE, PIPE), ("diaphragm", MUSCLE, MUSCLE), ("skin-male", SKIN, SKIN_IN)]:
    parts[name] = load(name)
    for o in parts[name]:
        o.data.materials.clear(); o.data.materials.append(outside)
        # The skin stays open like a shell. Its cut sits 4 mm in front of the others, so that two faces never share a place.
        if name in ("lung-male", "heart-male"): slice_front(o, -CUT, inside)
        if name in ("skin-male", "diaphragm"): slice_front(o, -CUT - (0.004 if name == "skin-male" else 0), inside, close=False)
for name, thick in (("skin-male", 0.009), ("diaphragm", 0.004)):  # thin sheets in the model: give them a body
    for o in parts[name]:
        o.data.materials.append(SKIN_IN if name == "skin-male" else MUSCLE)
        s = o.modifiers.new("thick", "SOLIDIFY"); s.thickness, s.offset, s.material_offset, s.material_offset_rim = thick, -1, len(o.data.materials) - 1, len(o.data.materials) - 1

# The organs move with the breath: 0 = out, 1 = in.
hold = bpy.data.objects.new("breath", None); scene.collection.objects.link(hold); hold.location.z = 0.615
for o in parts["lung-male"]: o.parent = hold; o.matrix_parent_inverse = hold.matrix_basis.inverted()
for k in range(0, FRAMES + 1, 5):
    b = 0.5 - 0.5 * math.cos(k / FPS * math.pi)
    hold.scale = (1 + 0.04 * b, 1 + 0.05 * b, 1 + 0.12 * b); hold.keyframe_insert("scale", frame=k + 1)
    for o in parts["diaphragm"]: o.location.z = -0.02 * b; o.keyframe_insert("location", frame=k + 1)

# A plain bright room: a warm lamp from the upper left, a wide cool one from the right, a thin light from behind.
wall = surface("wall", "#d3dce4", 0.9)
bpy.ops.mesh.primitive_plane_add(size=12, location=(0, 1.6, 0), rotation=(math.pi / 2, 0, 0)); bpy.context.object.data.materials.append(wall)
def lamp(where, size, power, colour):
    d = bpy.data.lights.new("lamp", "AREA"); d.shape, d.size, d.energy, d.color = "DISK", size, power, linear(colour)[:3]
    o = bpy.data.objects.new("lamp", d); scene.collection.objects.link(o); o.location = where
    o.rotation_euler = (Vector((0, 0, 0.45)) - Vector(where)).to_track_quat("-Z", "Y").to_euler()
lamp((-1.3, -1.7, 1.7), 0.7, 42, "#fff0dc"); lamp((1.9, -1.2, 0.7), 1.6, 16, "#dfeaff"); lamp((0.9, 1.1, 1.4), 0.6, 40, "#ffffff")
w = scene.world = bpy.data.worlds.new("room")
if hasattr(w, "use_nodes"): w.use_nodes = True
w.node_tree.nodes["Background"].inputs[0].default_value, w.node_tree.nodes["Background"].inputs[1].default_value = linear("#dfe8f0"), 0.45

cam = bpy.data.objects.new("camera", bpy.data.cameras.new("camera")); scene.collection.objects.link(cam); scene.camera = cam
cam.data.sensor_fit, cam.data.angle = "VERTICAL", math.radians(30)
cam.data.dof.use_dof, cam.data.dof.aperture_fstop = True, 4
for k in range(0, FRAMES + 1, 5):  # a slow arc with a push in: 35 degrees in 3 seconds
    u = k / max(1, 3 * FPS); u = u * u * (3 - 2 * u); a, far = math.radians(-28 + 35 * u), 1.35 - 0.3 * u
    cam.location = (math.sin(a) * far, -math.cos(a) * far, 0.62 - 0.05 * u)
    cam.rotation_euler = (Vector((0, 0, 0.5)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    cam.data.dof.focus_distance = far
    cam.keyframe_insert("location", frame=k + 1); cam.keyframe_insert("rotation_euler", frame=k + 1); cam.data.dof.keyframe_insert("focus_distance", frame=k + 1)

r = scene.render
r.engine, r.resolution_x, r.resolution_y, r.fps = "CYCLES", WIDTH, WIDTH * 16 // 9, FPS
r.use_motion_blur, r.motion_blur_shutter = True, 0.5
scene.cycles.samples, scene.cycles.use_denoising = int(opt.get("samples", 128)), True
scene.view_settings.view_transform = "AgX"
for look in ("AgX - High Contrast", "High Contrast", "AgX - Medium High Contrast"):
    try: scene.view_settings.look = look; break
    except TypeError: pass
scene.view_settings.exposure = -0.35
for kind in ("METAL", "OPTIX", "CUDA", "HIP", "ONEAPI"):  # use the graphics card if there is one
    try:
        p = bpy.context.preferences.addons["cycles"].preferences; p.compute_device_type = kind; p.get_devices()
        if any(d.type == kind for d in p.devices):
            for d in p.devices: d.use = d.type != "CPU"
            scene.cycles.device = "GPU"; print("renders on", kind); break
    except (TypeError, KeyError): continue
scene.frame_start, scene.frame_end = 1, FRAMES
r.filepath = os.path.join(OUT, "####")
bpy.ops.render.render(animation=True)
print("done:", OUT)
