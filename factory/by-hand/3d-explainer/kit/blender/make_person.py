# make_person.py: builds one dressed person with a skeleton and face shapes, and writes it as a small .glb for the engine.
# Needs Blender 4.2 or newer with the free add-on MPFB (MakeHuman). Load the asset pack "MakeHuman system assets" (CC0) in
# the add-on first: MPFB panel > Apply assets > Library settings > Load pack from zip file.
#   blender -b --python make_person.py -- --out man.glb --spec man.json
# The add-on is GPL software. The people it makes are CC0: use them for anything.
import bpy, addon_utils, bmesh, glob, importlib, json, os, sys

args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else sys.argv[1:]
opt = {args[i][2:]: args[i + 1] for i in range(0, len(args), 2)}
SPEC = {
    "macro": {"gender": 1.0, "age": 0.5, "muscle": 0.55, "weight": 0.5, "height": 0.5, "proportions": 0.6, "race": {"african": 0.0, "asian": 0.0, "caucasian": 1.0}},
    "skin": "young_caucasian_male", "eyebrows": "eyebrow001", "hair": "short02", "clothes": "male_casualsuit06", "shoes": "shoes06",
    "wipe": {"clothes": [[0.19, 0.11, 0.3, 0.17], [0.44, 0.115, 0.63, 0.21], [0.73, 0.15, 0.755, 0.18], [0.83, 0.955, 1, 0.995]]},
}
if "spec" in opt: SPEC.update(json.load(open(opt["spec"])))

bpy.ops.wm.read_factory_settings(use_empty=True)
name = next(m.__name__ for m in addon_utils.modules(refresh=True) if m.__name__.split(".")[-1] == "mpfb")
if name not in bpy.context.preferences.addons: addon_utils.enable(name, default_set=True)
service = lambda n: importlib.import_module(f"{name}.services.{n}")
Human, Target = service("humanservice").HumanService, service("targetservice").TargetService
Place = service("locationservice").LocationService
A = Place.get_user_data()  # where the add-on keeps the asset pack

macro = Target.get_default_macro_info_dict()
macro.update(SPEC["macro"])
body = Human.create_human(macro_detail_dict=macro)
Human.add_builtin_rig(body, "game_engine")
rig = body.parent
first = lambda p: glob.glob(os.path.join(A, p))[0]
Human.set_character_skin(first(f"skins/{SPEC['skin']}/*.mhmat"), body, skin_type="MAKESKIN")
parts = {}
for key, kind, where in [("eyes", "Eyes", "eyes/high-poly"), ("brows", "Eyebrows", f"eyebrows/{SPEC['eyebrows']}"), ("lashes", "Eyelashes", "eyelashes/eyelashes01"),
                         ("teeth", "Teeth", "teeth/teeth_base"), ("tongue", "Tongue", "tongue/tongue01"), ("hair", "Hair", f"hair/{SPEC['hair']}"),
                         ("clothes", "Clothes", f"clothes/{SPEC['clothes']}"), ("shoes", "Clothes", f"clothes/{SPEC['shoes']}")]:
    parts[key] = Human.add_mhclo_asset(first(f"{where}/*.mhclo"), body, asset_type=kind, subdiv_levels=0, material_type="MAKESKIN")
    parts[key].name = key

# Face shapes: each one is a mix of small face movements that come with the add-on.
Target.bake_targets(body)
units = os.path.join(Place.get_mpfb_data("targets"), "expression", "units", SPEC.get("face", "caucasian"))
FACES = {
    "blink": {"eye-left-closure": 1, "eye-right-closure": 1},
    "wide": {"eye-left-opened-up": 1, "eye-right-opened-up": 1},
    "brows_up": {"eyebrows-left-up": 1, "eyebrows-right-up": 1, "eyebrows-left-inner-up": 0.5, "eyebrows-right-inner-up": 0.5},
    "brows_down": {"eyebrows-left-down": 1, "eyebrows-right-down": 1},
    "worry": {"eyebrows-left-inner-up": 1, "eyebrows-right-inner-up": 1, "mouth-depression": 0.6},
    "open": {"mouth-open": 1},
    "smile": {"mouth-corner-puller": 1},
    "pain": {"eye-left-slit": 0.9, "eye-right-slit": 0.9, "eyebrows-left-down": 0.8, "eyebrows-right-down": 0.8, "mouth-retraction": 0.8, "nose-compression": 0.6},
    "pursed": {"mouth-pursing": 1},
}
import numpy as np
def coords(o):
    a = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get("co", a); return a
rest = {"body": coords(body), **{k: coords(o) for k, o in parts.items()}}
moved = {}
for face, mix in FACES.items():
    for unit, value in mix.items(): Target.load_target(body, os.path.join(units, unit + ".target.gz"), weight=value)
    keys = body.data.shape_keys.key_blocks
    base = np.empty(len(body.data.vertices) * 3, np.float32); keys[0].data.foreach_get("co", base)
    total = base.copy()
    for k in keys[1:]:
        c = np.empty_like(base); k.data.foreach_get("co", c); total += (c - base) * k.value
    # The attached parts follow the face: put the mixed shape on the body, fit them again, and note where they went.
    Human.refit(body)
    moved[face] = {"body": total, **{k: coords(o) for k, o in parts.items()}}
    for k in list(keys)[::-1]: body.shape_key_remove(k)
    body.data.vertices.foreach_set("co", rest["body"]); body.data.update()
Human.refit(body)
for k, o in {"body": body, **parts}.items():
    o.data.vertices.foreach_set("co", rest[k])
    if k in ("clothes", "shoes", "hair"): continue
    o.shape_key_add(name="Basis")
    for face in FACES:
        if np.abs(moved[face][k] - rest[k]).max() < 1e-5: continue
        key = o.shape_key_add(name=face, from_mix=False)
        key.data.foreach_set("co", moved[face][k])
        key.value = 0

# Body: drop the helper shapes. Skin below the clothes gets its own material, so that the engine can hide it or show it in an X-ray.
groups = {g.name: g.index for g in body.vertex_groups}
under = {i for n, i in groups.items() if n.startswith("Delete.")}
keep = [any(g.group == groups["body"] and g.weight > 0.5 for g in v.groups) for v in body.data.vertices]
hidden = [any(g.group in under and g.weight > 0.5 for g in v.groups) for v in body.data.vertices]
for m in [m for m in body.modifiers if m.type == "MASK"]: body.modifiers.remove(m)

def plain(o, name, picture=None, alpha=False, size=1024, relief=None):
    """One simple material with a picture, scaled down. SPEC["wipe"] lists boxes to paint over: prints on a shirt, for example."""
    m = bpy.data.materials.new(name); m.use_nodes = True
    shader = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    shader.inputs["Roughness"].default_value = 0.6
    if picture:
        image = bpy.data.images.load(picture); image.scale(size, size)
        boxes = SPEC.get("wipe", {}).get(name, [])
        if boxes:
            pixels = np.empty(size * size * 4, np.float32); image.pixels.foreach_get(pixels); pixels = pixels.reshape(size, size, 4)
            for x0, y0, x1, y1 in boxes:  # parts of the width and height, from the top left
                a, b, c, d = int((1 - y1) * size), int((1 - y0) * size), int(x0 * size), int(x1 * size)
                pixels[a:b, c:d] = pixels[a, c]
            image.pixels.foreach_set(pixels.ravel())
        image.pack()
        node = m.node_tree.nodes.new("ShaderNodeTexImage"); node.image = image
        m.node_tree.links.new(node.outputs["Color"], shader.inputs["Base Color"])
        if alpha: m.node_tree.links.new(node.outputs["Alpha"], shader.inputs["Alpha"])
    if relief and os.path.exists(relief):  # the folds of the cloth
        image = bpy.data.images.load(relief); image.colorspace_settings.name = "Non-Color"; image.scale(size, size); image.pack()
        node = m.node_tree.nodes.new("ShaderNodeTexImage"); node.image = image
        turn = m.node_tree.nodes.new("ShaderNodeNormalMap")
        m.node_tree.links.new(node.outputs["Color"], turn.inputs["Color"]); m.node_tree.links.new(turn.outputs["Normal"], shader.inputs["Normal"])
    return m
colour = lambda folder: next(p for p in glob.glob(os.path.join(A, folder, "*.png")) if not p.endswith(("_normal.png", "_ao.png")))
skin = plain(body, "skin", colour(f"skins/{SPEC['skin']}"), size=2048)
below = skin.copy(); below.name = "under"
body.data.materials.clear(); body.data.materials.append(skin); body.data.materials.append(below)
bm = bmesh.new(); bm.from_mesh(body.data); bm.verts.ensure_lookup_table()
for f in bm.faces: f.material_index = 1 if all(hidden[v.index] for v in f.verts) else 0
bmesh.ops.delete(bm, geom=[v for v in bm.verts if not keep[v.index]], context="VERTS")
bm.to_mesh(body.data); bm.free(); body.name = "body"
sizes = {"hair": 1024, "clothes": 1024, "shoes": 512, "teeth": 256, "tongue": 256, "eyes": 512, "brows": 256, "lashes": 256}
where = {"hair": f"hair/{SPEC['hair']}", "clothes": f"clothes/{SPEC['clothes']}", "shoes": f"clothes/{SPEC['shoes']}", "teeth": "teeth/teeth_base", "tongue": "tongue/tongue01",
         "brows": f"eyebrows/{SPEC['eyebrows']}", "lashes": "eyelashes/eyelashes01"}
for k, o in parts.items():
    picture = os.path.join(A, "eyes/materials", SPEC.get("eye_colour", "brown") + "_eye.png") if k == "eyes" else colour(where[k])
    o.data.materials.clear(); o.data.materials.append(plain(o, k, picture, alpha=k in ("hair", "brows", "lashes", "eyes"), size=sizes[k], relief=picture.replace("_diffuse", "_normal") if k == "clothes" else None))
for o in [body, *parts.values()]:
    for g in [g for g in o.vertex_groups if g.name not in rig.data.bones]: o.vertex_groups.remove(g)
    for p in o.data.polygons: p.use_smooth = True
    for m in [m for m in o.modifiers if m.type != "ARMATURE"]: o.modifiers.remove(m)
bpy.ops.export_scene.gltf(filepath=os.path.abspath(opt["out"]), export_format="GLB", export_morph=True, export_morph_normal=False, export_animations=False, export_skins=True,
                          export_image_format="WEBP", export_image_quality=82, export_yup=True, export_apply=False)
print("wrote", opt["out"], {o.name: len(o.data.vertices) for o in [body, *parts.values()]})
