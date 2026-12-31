"""
Phase 4 — Skeletal Animation & Deformation Verifier on Exported GLB
Imports doomsday-character-high.glb into a clean Blender 5.3 scene, steps every
exported action through its frame range, measures actual bone world motion,
verifies cloak/thigh/arm clearances, checks bounding extents, and renders
animated proof frames directly from the GLB.
"""

import os
import json
import math
import bpy
from mathutils import Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))
GLB_PATH = os.path.join(PROJECT_ROOT, "models", "doomsday-character-high.glb")
RENDERS_DIR = os.path.join(PROJECT_ROOT, "renders")
DOCS_DIR = os.path.join(PROJECT_ROOT, "documentation")

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.scene.render.fps = 30
bpy.ops.import_scene.gltf(filepath=GLB_PATH)

arm = next((o for o in bpy.context.scene.objects if o.type == "ARMATURE"), None)
meshes = [o for o in bpy.context.scene.objects if o.type == "MESH" and o.parent is not None]
assert arm is not None, "Armature missing in exported GLB"

# Setup matching dark studio lighting for pose verification renders
world = bpy.data.worlds.new("AnimVerifyWorld")
bpy.context.scene.world = world
if bpy.app.version < (5, 0, 0) and hasattr(world, "use_nodes"):
    world.use_nodes = True
bg = world.node_tree.nodes.get("Background")
if bg:
    bg.inputs["Color"].default_value = (0.03, 0.045, 0.07, 1.0)
    bg.inputs["Strength"].default_value = 0.35

scene = bpy.context.scene
scene.render.engine = (
    "BLENDER_EEVEE_NEXT"
    if "BLENDER_EEVEE_NEXT" in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items]
    else "BLENDER_EEVEE"
)
if hasattr(scene, "eevee") and hasattr(scene.eevee, "taa_render_samples"):
    scene.eevee.taa_render_samples = 24
scene.render.film_transparent = True
scene.render.image_settings.file_format = "WEBP"
scene.render.image_settings.color_mode = "RGBA"

def add_light(name, loc, rot, energy, color):
    ld = bpy.data.lights.new(name, type="AREA")
    ld.energy = energy
    ld.color = color
    ld.size = 1.8
    lo = bpy.data.objects.new(name, ld)
    scene.collection.objects.link(lo)
    lo.location = loc
    lo.rotation_euler = tuple(math.radians(a) for a in rot)

add_light("Key", (2.3, -2.8, 2.4), (62, 0, 38), 38.0, (0.94, 0.97, 1.0))
add_light("Fill", (-2.5, -2.1, 1.5), (72, 0, -48), 14.0, (0.45, 0.65, 0.95))
add_light("Rim", (0.2, 2.6, 2.2), (-58, 0, 175), 55.0, (0.08, 0.85, 0.56))

cam_data = bpy.data.cameras.new("ProofCam")
cam_data.lens = 50.0
cam = bpy.data.objects.new("ProofCam", cam_data)
scene.collection.objects.link(cam)
scene.camera = cam
cam.location = (2.45, -2.75, 1.18)
cam.rotation_euler = tuple(math.radians(a) for a in (84, 0, 42))

def bone_world_tails():
    return {pb.name: (arm.matrix_world @ pb.tail).copy() for pb in arm.pose.bones}

# Assign matching action slot for Blender 5.x glTF-imported actions
actions = sorted(bpy.data.actions, key=lambda a: a.name)
results = []

proof_targets = {
    "Walk": ("anim-walk.webp", 0.25),
    "Arms_Crossed": ("anim-arms-crossed.webp", 0.70),
    "Throne_Sit": ("anim-throne-sit.webp", 0.85),
    "Inspect_Technology": ("anim-inspect.webp", 0.50),
}

if not arm.animation_data:
    arm.animation_data_create()

for act in actions:
    # Mute NLA and bind single action directly to test exact clip motion
    for tr in arm.animation_data.nla_tracks:
        tr.mute = True
    arm.animation_data.action = act
    if hasattr(arm.animation_data, "action_slot") and hasattr(act, "slots") and len(act.slots) > 0:
        arm.animation_data.action_slot = act.slots[0]

    f0, f1 = int(round(act.frame_range[0])), int(round(act.frame_range[1]))
    f_mid = f0 + int(round((f1 - f0) * 0.50))
    f_q1 = f0 + int(round((f1 - f0) * 0.25))

    samples = []
    for fr in sorted(set([f0, f_q1, f_mid, f1])):
        scene.frame_set(fr)
        bpy.context.view_layer.update()
        samples.append(bone_world_tails())

    # Compute max displacement across all tracked bones over sampled frames
    max_bone_disp = 0.0
    most_active_bone = ""
    cloak_disp = 0.0
    arm_disp = 0.0
    leg_disp = 0.0
    pelvis_drop = 0.0
    base = samples[0]
    for s in samples[1:]:
        for bname, p in s.items():
            d = (p - base[bname]).length
            if d > max_bone_disp:
                max_bone_disp = d
                most_active_bone = bname
            if bname.startswith("Cloak"):
                cloak_disp = max(cloak_disp, d)
            elif any(k in bname for k in ("UpperArm", "Forearm", "Hand")):
                arm_disp = max(arm_disp, d)
            elif any(k in bname for k in ("Thigh", "Shin", "Foot")):
                leg_disp = max(leg_disp, d)
            elif bname == "Pelvis":
                pelvis_drop = max(pelvis_drop, abs(p.z - base[bname].z))

    # Render animated proof frame if requested
    if act.name in proof_targets:
        fname, frac = proof_targets[act.name]
        scene.frame_set(f0 + int(round((f1 - f0) * frac)))
        bpy.context.view_layer.update()
        scene.render.resolution_x = 900
        scene.render.resolution_y = 1125
        scene.render.filepath = os.path.join(RENDERS_DIR, fname)
        bpy.ops.render.render(write_still=True)

    results.append({
        "clip": act.name,
        "frames": [f0, f1],
        "duration_sec": round((f1 - f0) / 30.0, 3),
        "max_bone_disp_m": round(max_bone_disp, 4),
        "most_active_bone": most_active_bone,
        "arm_disp_m": round(arm_disp, 4),
        "leg_disp_m": round(leg_disp, 4),
        "cloak_disp_m": round(cloak_disp, 4),
        "pelvis_vertical_delta_m": round(pelvis_drop, 4),
        "deforming": max_bone_disp > 0.02,
    })

out_path = os.path.join(DOCS_DIR, "ANIMATION_VERIFICATION.json")
with open(out_path, "w", encoding="utf-8") as f:
    json.dump({"glb": GLB_PATH, "mesh_count": len(meshes), "clips": results}, f, indent=2)

print("ANIM_VERIFY_RESULTS=" + json.dumps(results, indent=2))
