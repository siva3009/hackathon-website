"""
Project Doomsday — Procedural Sovereign Architect 3D Character, Rig, Animation & GLB Pipeline
Target Event: Prince iSOLVE Hack'27
Compatibility: Blender 3.6 LTS / 4.x / 5.3+ (Headless or GUI execution)
Original Sovereign Architect prototype — not an authorized Marvel Doctor Doom asset.
"""

import os
import json
import math
import time
import bpy
import bmesh
from mathutils import Vector, Euler, Matrix

# ---------------------------------------------------------------------------
# 0. PATHS & VERSION COMPATIBILITY
# ---------------------------------------------------------------------------
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))
MODELS_DIR = os.path.join(PROJECT_ROOT, "models")
TEXTURES_DIR = os.path.join(PROJECT_ROOT, "textures", "character-textures")
RENDERS_DIR = os.path.join(PROJECT_ROOT, "renders")
DOCS_DIR = os.path.join(PROJECT_ROOT, "documentation")

for d in (MODELS_DIR, TEXTURES_DIR, RENDERS_DIR, DOCS_DIR):
    os.makedirs(d, exist_ok=True)

BLENDER_VERSION = bpy.app.version
FPS = 30
TARGET_HEIGHT = 2.00  # 2.0 meters standing ground-to-hood apex


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    for mesh in list(bpy.data.meshes):
        bpy.data.meshes.remove(mesh)
    for mat in list(bpy.data.materials):
        bpy.data.materials.remove(mat)
    for arm in list(bpy.data.armatures):
        bpy.data.armatures.remove(arm)
    for act in list(bpy.data.actions):
        bpy.data.actions.remove(act)
    for img in list(bpy.data.images):
        bpy.data.images.remove(img)


# ---------------------------------------------------------------------------
# 1. TILEABLE PROCEDURAL PBR TEXTURES & GLTF-COMPATIBLE MATERIALS
# ---------------------------------------------------------------------------
def hex_to_rgba(hex_str, alpha=1.0):
    hex_str = hex_str.lstrip("#")
    r = int(hex_str[0:2], 16) / 255.0
    g = int(hex_str[2:4], 16) / 255.0
    b = int(hex_str[4:6], 16) / 255.0
    return (pow(r, 2.2), pow(g, 2.2), pow(b, 2.2), alpha)


def generate_packed_pbr_textures(resolution=256):
    """
    Generates seamless, periodically tileable brushed-titanium ORM (Occlusion/Roughness/Metallic)
    and woven cloak normal maps, packed directly into .blend/.glb for lightweight zero-dependency loading.
    Using periodic frequencies (2*pi*k) keeps seams invisible across UV repeats while keeping GLB under ~600 KB.
    """
    orm_name = f"Armor_ORM_{resolution}"
    orm_img = bpy.data.images.new(orm_name, width=resolution, height=resolution, alpha=False)
    pixels = [0.0] * (resolution * resolution * 4)
    two_pi = 2.0 * math.pi
    for y in range(resolution):
        v = y / float(resolution)
        scratch = math.sin(two_pi * 72.0 * v) * 0.008 + math.cos(two_pi * 118.0 * v) * 0.006
        for x in range(resolution):
            u = x / float(resolution)
            grain = math.sin(two_pi * (46.0 * u + 19.0 * v)) * 0.006
            rough = max(0.24, min(0.36, 0.29 + scratch + grain))
            idx = (y * resolution + x) * 4
            pixels[idx + 0] = 0.96   # R: Occlusion
            pixels[idx + 1] = rough  # G: Roughness
            pixels[idx + 2] = 0.92   # B: Metallic
            pixels[idx + 3] = 1.0
    orm_img.pixels.foreach_set(pixels)
    orm_img.colorspace_settings.name = "Non-Color"
    orm_img.filepath_raw = os.path.join(TEXTURES_DIR, f"{orm_name}.png")
    orm_img.file_format = "PNG"
    orm_img.save()
    orm_img.pack()

    nrm_name = f"Cloak_Normal_{resolution}"
    nrm_img = bpy.data.images.new(nrm_name, width=resolution, height=resolution, alpha=False)
    npix = [0.0] * (resolution * resolution * 4)
    for y in range(resolution):
        v = y / float(resolution)
        wy = math.cos(two_pi * 32.0 * v) * 0.09
        for x in range(resolution):
            u = x / float(resolution)
            wx = math.sin(two_pi * 32.0 * u) * 0.09
            idx = (y * resolution + x) * 4
            npix[idx + 0] = 0.5 + wx
            npix[idx + 1] = 0.5 + wy
            npix[idx + 2] = 0.98
            npix[idx + 3] = 1.0
    nrm_img.pixels.foreach_set(npix)
    nrm_img.colorspace_settings.name = "Non-Color"
    nrm_img.filepath_raw = os.path.join(TEXTURES_DIR, f"{nrm_name}.png")
    nrm_img.file_format = "PNG"
    nrm_img.save()
    nrm_img.pack()

    return orm_img, nrm_img


def set_principled_socket(bsdf, name, value):
    if name in bsdf.inputs:
        bsdf.inputs[name].default_value = value


def create_materials(orm_img, nrm_img):
    mats = {}

    def make_pbr(
        name,
        hex_col,
        metallic,
        roughness,
        emission_hex=None,
        emission_strength=0.0,
        use_orm=False,
        use_nrm=False,
        uv_scale=4.0,
        sheen=0.0,
    ):
        mat = bpy.data.materials.new(name=name)
        if BLENDER_VERSION < (5, 0, 0) and hasattr(mat, "use_nodes"):
            mat.use_nodes = True
        nt = mat.node_tree
        nt.nodes.clear()

        out = nt.nodes.new("ShaderNodeOutputMaterial")
        out.location = (440, 0)

        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
        bsdf.location = (60, 0)
        set_principled_socket(bsdf, "Base Color", hex_to_rgba(hex_col))
        set_principled_socket(bsdf, "Metallic", metallic)
        set_principled_socket(bsdf, "Roughness", roughness)
        if sheen > 0.0:
            set_principled_socket(bsdf, "Sheen Weight", sheen)
            set_principled_socket(bsdf, "Sheen Roughness", 0.65)
            set_principled_socket(bsdf, "Sheen Tint", hex_to_rgba(hex_col))

        if emission_hex and emission_strength > 0.0:
            em_col = hex_to_rgba(emission_hex)
            if "Emission Color" in bsdf.inputs:
                bsdf.inputs["Emission Color"].default_value = em_col
                bsdf.inputs["Emission Strength"].default_value = emission_strength
            elif "Emission" in bsdf.inputs:
                bsdf.inputs["Emission"].default_value = em_col

        uv_node = None
        map_node = None
        if use_orm or use_nrm:
            uv_node = nt.nodes.new("ShaderNodeTexCoord")
            uv_node.location = (-860, -180)
            map_node = nt.nodes.new("ShaderNodeMapping")
            map_node.location = (-660, -180)
            map_node.inputs["Scale"].default_value = (uv_scale, uv_scale, uv_scale)
            nt.links.new(uv_node.outputs["UV"], map_node.inputs["Vector"])

        if use_orm and orm_img:
            tex = nt.nodes.new("ShaderNodeTexImage")
            tex.image = orm_img
            tex.location = (-430, -60)
            nt.links.new(map_node.outputs["Vector"], tex.inputs["Vector"])
            sep = nt.nodes.new(
                "ShaderNodeSeparateColor" if BLENDER_VERSION >= (3, 3, 0) else "ShaderNodeSeparateRGB"
            )
            sep.location = (-180, -60)
            nt.links.new(tex.outputs["Color"], sep.inputs[0])
            nt.links.new(sep.outputs[1], bsdf.inputs["Roughness"])
            nt.links.new(sep.outputs[2], bsdf.inputs["Metallic"])

        if use_nrm and nrm_img:
            tex_n = nt.nodes.new("ShaderNodeTexImage")
            tex_n.image = nrm_img
            tex_n.location = (-430, -320)
            nt.links.new(map_node.outputs["Vector"], tex_n.inputs["Vector"])
            nmap = nt.nodes.new("ShaderNodeNormalMap")
            nmap.inputs["Strength"].default_value = 0.28
            nmap.location = (-180, -320)
            nt.links.new(tex_n.outputs["Color"], nmap.inputs["Color"])
            nt.links.new(nmap.outputs["Normal"], bsdf.inputs["Normal"])

        nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
        mats[name] = mat
        return mat

    # Sovereign Dark Gunmetal Titanium, Chrome-Steel Mask, Royal Gold & Deep Emerald Hood/Cloak
    make_pbr("Titanium_Armour", "#525E69", metallic=0.90, roughness=0.29, use_orm=True, uv_scale=2.0)
    make_pbr("Polished_Steel_Mask", "#94A2AE", metallic=0.95, roughness=0.20)
    make_pbr("Dark_Mechanical_Joints", "#141A1E", metallic=0.45, roughness=0.50)
    make_pbr("Forest_Green_Cloak", "#08291A", metallic=0.0, roughness=0.86, use_nrm=True, uv_scale=6.0, sheen=0.08)
    make_pbr("Dark_Emerald_Hood", "#052014", metallic=0.0, roughness=0.84, use_nrm=True, uv_scale=5.0, sheen=0.08)
    make_pbr(
        "Emerald_Accents",
        "#059669",
        metallic=0.08,
        roughness=0.18,
        emission_hex="#00FF7F",
        emission_strength=1.85,
    )
    make_pbr("Gold_Detailing", "#D4AF37", metallic=0.94, roughness=0.22)

    return mats


# ---------------------------------------------------------------------------
# 2. UV GENERATION & SCULPTED PROCEDURAL GEOMETRY BUILDERS (BMESH)
# ---------------------------------------------------------------------------
def assign_material(obj, mat):
    if obj.data.materials:
        obj.data.materials[0] = mat
    else:
        obj.data.materials.append(mat)


def apply_box_uvs(bm, scale=2.5):
    """Generates clean box/triplanar UVs directly on BMesh loops so packed textures sample smoothly."""
    uv_layer = bm.loops.layers.uv.verify()
    bm.normal_update()
    for face in bm.faces:
        n = face.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for loop in face.loops:
            co = loop.vert.co
            if az >= ax and az >= ay:
                u, v = co.x * scale, co.y * scale
            elif ax >= ay and ax >= az:
                u, v = co.y * scale, co.z * scale
            else:
                u, v = co.x * scale, co.z * scale
            loop[uv_layer].uv = (u + 0.5, v + 0.5)


def add_bevel_and_smooth(obj, width=0.003, segments=2, auto_smooth_deg=40.0):
    if width > 0:
        bev = obj.modifiers.new(name="Bevel", type="BEVEL")
        bev.width = width
        bev.segments = segments
        bev.limit_method = "ANGLE"
        bev.angle_limit = math.radians(36.0)

    # Set smooth shading directly on polygons (no operator selection gotchas across Blender versions)
    n_polys = len(obj.data.polygons)
    if n_polys > 0:
        obj.data.polygons.foreach_set("use_smooth", [True] * n_polys)

    if BLENDER_VERSION < (4, 1, 0) and hasattr(obj.data, "use_auto_smooth"):
        obj.data.use_auto_smooth = True
        obj.data.auto_smooth_angle = math.radians(auto_smooth_deg)
    elif width == 0 and auto_smooth_deg < 179.0:
        # Sharp mechanical edges stay crisp while curves stay glassy smooth
        es = obj.modifiers.new(name="EdgeSplit", type="EDGE_SPLIT")
        es.split_angle = math.radians(auto_smooth_deg)


def create_mesh_object(name, bm, mat, location=(0, 0, 0), bevel_w=0.003, segs=2, smooth_deg=44.0):
    # Triangulate N-gon caps (>4 verts) so glTF MikkTSpace tangent calculation never warns or skips
    ngons = [f for f in bm.faces if len(f.verts) > 4]
    if ngons:
        bmesh.ops.triangulate(bm, faces=ngons)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    apply_box_uvs(bm)
    mesh = bpy.data.meshes.new(name)
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = location
    assign_material(obj, mat)
    add_bevel_and_smooth(obj, width=bevel_w, segments=segs, auto_smooth_deg=smooth_deg)
    return obj


def bm_tapered_limb(r_top_x, r_top_y, r_bot_x, r_bot_y, length, segs_rad=24, segs_len=10, facet=True, bulge_amp=0.09):
    bm = bmesh.new()
    rings = []
    for i in range(segs_len + 1):
        t = i / float(segs_len)
        z = -t * length
        bulge = 1.0 + bulge_amp * math.sin(t * math.pi)
        rx = (r_top_x * (1.0 - t) + r_bot_x * t) * bulge
        ry = (r_top_y * (1.0 - t) + r_bot_y * t) * bulge
        ring = []
        for j in range(segs_rad):
            ang = (2.0 * math.pi * j) / segs_rad
            chamfer = 1.0 + (0.045 * math.cos(4.0 * ang) if facet else 0.0)
            x = math.cos(ang) * rx * chamfer
            y = math.sin(ang) * ry * chamfer
            ring.append(bm.verts.new((x, y, z)))
        rings.append(ring)

    for i in range(segs_len):
        for j in range(segs_rad):
            jn = (j + 1) % segs_rad
            bm.faces.new((rings[i][j], rings[i][jn], rings[i + 1][jn], rings[i + 1][j]))

    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])
    return bm


def bm_curved_shield_plate(w_top, w_bot, height, radius_y, arc_deg, segs_u=10, segs_v=6, thickness=0.012, keel=0.018):
    """Builds a curved multi-faceted shield plate with front ridge (negative Y forward) and clean thickness."""
    bm = bmesh.new()
    grid = []
    half_arc = math.radians(arc_deg) * 0.5
    for iv in range(segs_v + 1):
        tv = iv / float(segs_v)  # 0=top, 1=bottom
        z = (0.5 - tv) * height
        w = w_top * (1.0 - tv) + w_bot * tv
        row = []
        for iu in range(segs_u + 1):
            tu = (iu / float(segs_u)) * 2.0 - 1.0  # -1..+1
            theta = tu * half_arc
            crest = keel * (1.0 - abs(tu)) * math.sin((0.15 + 0.7 * tv) * math.pi)
            x = math.sin(theta) * w
            y = -math.cos(theta) * radius_y - crest
            row.append(bm.verts.new((x, y, z)))
        grid.append(row)

    for iv in range(segs_v):
        for iu in range(segs_u):
            bm.faces.new((grid[iv][iu], grid[iv][iu + 1], grid[iv + 1][iu + 1], grid[iv + 1][iu]))

    bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=thickness)
    return bm


def build_character_meshes(mats, high_detail=True):
    """
    Constructs a 2.00m proportional Sovereign Architect armor prototype at ground origin (0, 0, 0).
    All meshes have articulated armor layering, clean clearances, smooth shading + crisp bevels.
    """
    rad_scale = 1.0 if high_detail else 0.7
    def rseg(n):
        return max(10, int(n * rad_scale))

    parts = []

    # --- A. UNDER-SUIT & MECHANICAL CORE (Z: 0.94 to 1.66) ---
    # Undersuit interior kept comfortably recessed (0.145 x 0.105 max) so chestplate never clips
    bm_core = bm_tapered_limb(0.165, 0.118, 0.132, 0.100, 0.52, rseg(24), rseg(10), facet=False, bulge_amp=0.05)
    torso_core = create_mesh_object("UnderSuit_Torso", bm_core, mats["Dark_Mechanical_Joints"], (0, 0, 1.54), bevel_w=0.002)
    parts.append((torso_core, "DEFORM"))

    # Neck armored bellows column (Z: 1.54 to 1.66)
    bm_neck = bm_tapered_limb(0.066, 0.070, 0.080, 0.084, 0.14, rseg(20), 6, facet=True, bulge_amp=0.04)
    neck_obj = create_mesh_object("Mechanical_Neck", bm_neck, mats["Dark_Mechanical_Joints"], (0, -0.004, 1.67), bevel_w=0.002)
    parts.append((neck_obj, "Neck"))

    # --- B. HEROIC V-TAPER CHESTPLATE, GORGET, ABDOMEN PLATES & REACTOR ---
    # Chestplate (Z: 1.24 to 1.56): closed clean shell with sculpted pectorals & backspine ridge
    bm_chest = bmesh.new()
    segs_u = rseg(28)
    segs_v = rseg(10)
    grid = []
    for iv in range(segs_v + 1):
        tv = iv / float(segs_v)  # 0 = collar (1.56), 1 = lower sternum (1.24)
        z = 1.56 - tv * 0.32
        w = 0.215 - tv * 0.058  # Athletic V-taper
        d_front = 0.146 + 0.036 * math.sin(tv * math.pi)
        d_back = 0.128 + 0.018 * math.sin(tv * math.pi)
        # Taper front sternum upward cleanly at bottom so no jagged edge shows
        sternum_drop = 0.015 * (1.0 - tv) if tv > 0.7 else 0.0
        row = []
        for iu in range(segs_u):
            ang = (2.0 * math.pi * iu) / segs_u
            ca, sa = math.cos(ang), math.sin(ang)
            depth = d_front if sa < 0 else d_back
            # Sculpted left/right pectoral bevel + central sternum valley
            pec_crest = 0.018 * abs(ca) * (1.0 - abs(ca)) * 3.0 * math.sin(tv * math.pi) if sa < -0.25 else 0.0
            center_ridge = 0.010 * math.exp(-(ca / 0.16) ** 2) if sa < -0.25 else 0.0
            x = ca * w
            y = sa * depth - pec_crest - center_ridge
            row.append(bm_chest.verts.new((x, y, z + sternum_drop * (1.0 if sa < 0 else 0.0))))
        grid.append(row)

    for iv in range(segs_v):
        for iu in range(segs_u):
            iun = (iu + 1) % segs_u
            bm_chest.faces.new((grid[iv][iu], grid[iv][iun], grid[iv + 1][iun], grid[iv + 1][iu]))
    bm_chest.faces.new(list(reversed(grid[0])))
    bm_chest.faces.new(grid[-1])
    chest_plate = create_mesh_object("Armor_ChestPlate", bm_chest, mats["Titanium_Armour"], (0, 0, 0), bevel_w=0.003)
    parts.append((chest_plate, "Chest"))

    # Segmented Overlapping Abdominal Plates (3 stacked bands from Z=1.24 down to 1.03)
    bm_ab = bmesh.new()
    ab_segs_u = rseg(24)
    ab_bands = [(1.255, 1.185, 0.162, 0.126), (1.190, 1.115, 0.156, 0.122), (1.120, 1.035, 0.152, 0.120)]
    for z_top, z_bot, rx_b, ry_b in ab_bands:
        ring_top = []
        ring_bot = []
        for iu in range(ab_segs_u):
            ang = (2.0 * math.pi * iu) / ab_segs_u
            ca, sa = math.cos(ang), math.sin(ang)
            ab_bulge = 1.0 + (0.04 * (1.0 - abs(ca)) if sa < -0.2 else 0.0)
            ring_top.append(bm_ab.verts.new((ca * rx_b * 0.98, sa * ry_b * ab_bulge, z_top)))
            ring_bot.append(bm_ab.verts.new((ca * rx_b, sa * ry_b * ab_bulge * 1.03, z_bot)))
        for iu in range(ab_segs_u):
            iun = (iu + 1) % ab_segs_u
            bm_ab.faces.new((ring_top[iu], ring_top[iun], ring_bot[iun], ring_bot[iu]))
        bm_ab.faces.new(list(reversed(ring_top)))
        bm_ab.faces.new(ring_bot)
    ab_plate = create_mesh_object("Armor_Abdomen", bm_ab, mats["Titanium_Armour"], (0, -0.004, 0.0), bevel_w=0.0025)
    parts.append((ab_plate, "Spine"))

    # Emerald Chest Reactor Core & Gold Sovereign Bezel
    bm_core_em = bmesh.new()
    bmesh.ops.create_icosphere(bm_core_em, subdivisions=2 if high_detail else 1, radius=0.025)
    for v in bm_core_em.verts:
        v.co.y *= 0.42
        v.co.z *= 1.32
    em_core = create_mesh_object("Accent_ChestCore", bm_core_em, mats["Emerald_Accents"], (0, -0.196, 1.42), bevel_w=0)
    parts.append((em_core, "Chest"))

    bm_bezel = bmesh.new()
    bmesh.ops.create_circle(bm_bezel, cap_ends=False, radius=0.036, segments=rseg(16))
    for v in bm_bezel.verts:
        v.co = Vector((v.co.x, 0.0, v.co.y * 1.32))
    ext_res = bmesh.ops.extrude_edge_only(bm_bezel, edges=bm_bezel.edges[:])
    inner_verts = [g for g in ext_res["geom"] if isinstance(g, bmesh.types.BMVert)]
    for v in inner_verts:
        v.co *= 0.76
    bm_bezel.normal_update()
    bmesh.ops.solidify(bm_bezel, geom=bm_bezel.faces[:], thickness=0.010)
    gold_bezel = create_mesh_object("Trim_ChestBezel", bm_bezel, mats["Gold_Detailing"], (0, -0.190, 1.42), bevel_w=0.001)
    parts.append((gold_bezel, "Chest"))

    # --- C. PELVIS, SOVEREIGN WAIST BELT, BUCKLE & SIDE HIP TASSETS ---
    bm_pelvis = bm_tapered_limb(0.172, 0.130, 0.146, 0.118, 0.16, rseg(24), 5, facet=True, bulge_amp=0.05)
    pelvis_obj = create_mesh_object("Armor_Pelvis", bm_pelvis, mats["Titanium_Armour"], (0, -0.002, 1.05), bevel_w=0.003)
    parts.append((pelvis_obj, "Pelvis"))

    # Armored Front Codpiece Crest + Sculpted Gold Belt & Front Center Buckle
    bm_belt = bm_tapered_limb(0.180, 0.138, 0.182, 0.140, 0.048, rseg(26), 2, facet=True, bulge_amp=0.0)
    bmesh.ops.create_cone(
        bm_belt, cap_ends=True, cap_tris=False, segments=6, radius1=0.044, radius2=0.036, depth=0.026,
        matrix=Matrix.Translation((0.0, -0.142, -0.024)) @ Matrix.Rotation(math.radians(90.0), 4, "X")
    )
    belt_obj = create_mesh_object("Trim_WaistBelt", bm_belt, mats["Gold_Detailing"], (0, -0.002, 1.055), bevel_w=0.0025)
    parts.append((belt_obj, "Pelvis"))

    # Lateral Armored Hip Tassets (bridge pelvis-to-thigh silhouette seamlessly)
    for side, sgn in [("L", 1.0), ("R", -1.0)]:
        bm_tasset = bm_curved_shield_plate(
            w_top=0.088, w_bot=0.072, height=0.175, radius_y=0.048, arc_deg=96.0,
            segs_u=8, segs_v=5, thickness=0.011, keel=0.012
        )
        for v in bm_tasset.verts:
            vx, vy = v.co.x, v.co.y
            ang_t = math.radians(sgn * 54.0)
            v.co.x = vx * math.cos(ang_t) - vy * math.sin(ang_t)
            v.co.y = vx * math.sin(ang_t) + vy * math.cos(ang_t)
        tasset_obj = create_mesh_object(
            f"Armor_Tasset_{side}", bm_tasset, mats["Titanium_Armour"],
            (sgn * 0.168, -0.015, 0.945), bevel_w=0.0025
        )
        parts.append((tasset_obj, f"Thigh.{side}"))

    # --- D. SCULPTED FUTURISTIC STEEL MASK & EMERALD EYES (Z: 1.67 to 1.92) ---
    bm_mask = bmesh.new()
    m_rows = rseg(24)
    m_cols = rseg(34)
    m_grid = []
    for ir in range(m_rows + 1):
        tr = ir / float(m_rows)
        z = 1.925 - tr * 0.255
        jaw_taper = 1.0 if tr < 0.40 else max(0.52, 1.0 - (tr - 0.40) * 0.84)
        rx = 0.096 * jaw_taper
        ry = 0.112 * (0.88 + 0.12 * math.sin(tr * math.pi))
        row = []
        for ic in range(m_cols):
            ang = (2.0 * math.pi * ic) / m_cols
            ca, sa = math.cos(ang), math.sin(ang)
            x = ca * rx
            y = sa * ry
            if sa < -0.10:
                orbit = 0.020 * math.exp(-((tr - 0.41) / 0.05) ** 2) * math.exp(-((abs(ca) - 0.36) / 0.13) ** 2)
                brow = 0.017 * math.exp(-((tr - 0.31) / 0.045) ** 2)
                cheek = 0.013 * abs(ca) * math.exp(-((tr - 0.56) / 0.08) ** 2)
                crest = 0.022 * math.exp(-(ca / 0.14) ** 2) * (1.0 - abs(tr - 0.50) * 0.85)
                # Horizontal layered respirator chin vents (clean non-aliased ribs)
                vent = 0.006 * max(0.0, math.sin((tr - 0.68) * math.pi * 12.0)) * (1.0 if 0.68 < tr < 0.88 and abs(ca) < 0.38 else 0.0)
                chin = 0.015 * math.exp(-((tr - 0.90) / 0.065) ** 2)
                y -= (brow + cheek + crest + chin + vent - orbit)
            row.append(bm_mask.verts.new((x, y, z)))
        m_grid.append(row)

    for ir in range(m_rows):
        for ic in range(m_cols):
            icn = (ic + 1) % m_cols
            bm_mask.faces.new((m_grid[ir][ic], m_grid[ir][icn], m_grid[ir + 1][icn], m_grid[ir + 1][ic]))
    bm_mask.faces.new(list(reversed(m_grid[0])))
    bm_mask.faces.new(m_grid[-1])
    mask_obj = create_mesh_object("Head_SteelMask", bm_mask, mats["Polished_Steel_Mask"], (0, -0.012, 0), bevel_w=0.0015)
    parts.append((mask_obj, "Head"))

    # Glowing Emerald Optical Eye Lenses proudly seated inside orbital recesses
    for side_name, sx in [("L", 0.032), ("R", -0.032)]:
        bm_eye = bmesh.new()
        bmesh.ops.create_icosphere(bm_eye, subdivisions=2 if high_detail else 1, radius=1.0)
        for v in bm_eye.verts:
            v.co.x *= 0.020
            v.co.y *= 0.012
            v.co.z *= 0.0072
            v.co.z += (v.co.x * (0.24 if sx > 0 else -0.24))
        eye_obj = create_mesh_object(f"Head_EyeSlit_{side_name}", bm_eye, mats["Emerald_Accents"], (sx, -0.114, 1.817), bevel_w=0)
        parts.append((eye_obj, "Head"))

    # --- E. SCULPTED ORGANIC DARK EMERALD HOOD & DRAPED COLLAR MANTLE (Z: 1.50 to 2.00) ---
    bm_hood = bmesh.new()
    h_rows = rseg(24)
    h_cols = rseg(30)
    h_grid = []
    for ir in range(h_rows + 1):
        tr = ir / float(h_rows)  # 0 = rounded crown (2.00), 1 = draped collar mantle (1.50)
        z = 2.00 - tr * 0.50
        dome = 0.26 + 0.74 * math.sin(min(1.0, tr / 0.28) * math.pi * 0.5) if tr < 0.28 else 1.0
        # Slight inward neck pinch around tr=0.68..0.80 (makes cowl drape organically instead of a pipe!)
        neck_pinch = 1.0 - 0.10 * math.exp(-((tr - 0.66) / 0.14) ** 2)
        row = []
        for ic in range(h_cols):
            ang = (2.0 * math.pi * ic) / h_cols
            ca, sa = math.cos(ang), math.sin(ang)
            back_lat_weight = max(0.0, 0.35 + 0.65 * sa + 0.35 * abs(ca))
            flare = 1.0 + (0.68 * back_lat_weight * ((tr - 0.72) / 0.28) ** 1.4 if tr > 0.72 else 0.0)
            rx = (0.122 * dome + 0.014 * math.sin(tr * math.pi)) * neck_pinch * flare
            ry = (0.136 * dome + 0.018 * math.sin(tr * math.pi)) * neck_pinch * (1.0 + 0.25 * (flare - 1.0))
            peak_y = 0.028 * (1.0 - dome)
            x = ca * rx
            y = sa * ry + 0.022 + peak_y
            # Draped cowl front arch framing mask tightly around cheeks/jaw & folding onto collar
            if sa < -0.18 and 0.06 < tr < 0.92:
                arch = math.sin(((tr - 0.06) / 0.86) * math.pi)
                y += 0.075 * (-sa - 0.18) * arch
            if sa > 0.12:
                y += 0.009 * math.cos(ang * 4.0 + tr * 3.5)
            row.append(bm_hood.verts.new((x, y, z)))
        h_grid.append(row)

    for ir in range(h_rows):
        for ic in range(h_cols):
            icn = (ic + 1) % h_cols
            bm_hood.faces.new((h_grid[ir][ic], h_grid[ir][icn], h_grid[ir + 1][icn], h_grid[ir + 1][ic]))
    bm_hood.faces.new(list(reversed(h_grid[0])))
    bmesh.ops.solidify(bm_hood, geom=bm_hood.faces[:], thickness=0.011)
    hood_obj = create_mesh_object("Garment_EmeraldHood", bm_hood, mats["Dark_Emerald_Hood"], (0, 0, 0), bevel_w=0.002)
    parts.append((hood_obj, "DEFORM"))

    # --- F. ARMS, SEATED PAULDRONS, CLASPS, VAMBRACES & SCULPTED GAUNTLET HANDS ---
    for side, sgn in [("L", 1.0), ("R", -1.0)]:
        bm_sh = bmesh.new()
        bmesh.ops.create_icosphere(bm_sh, subdivisions=2 if high_detail else 1, radius=0.072)
        sh_obj = create_mesh_object(f"Joint_Shoulder_{side}", bm_sh, mats["Dark_Mechanical_Joints"], (sgn * 0.215, 0.0, 1.48), bevel_w=0)
        parts.append((sh_obj, f"UpperArm.{side}"))

        # Full-Coverage Spherical-Cap Sovereign Pauldron hugging shoulder ball & outer deltoid seamlessly
        bm_pauld = bmesh.new()
        pu_segs = rseg(16)
        pv_segs = rseg(10)
        p_grid = []
        for iv in range(pv_segs + 1):
            tv = iv / float(pv_segs)  # 0 = dome crown above shoulder, 1 = outer arm cuff (covers deltoid cleanly)
            lat = 0.14 + tv * (math.pi * 0.56)
            row = []
            for iu in range(pu_segs + 1):
                tu = (iu / float(pu_segs)) * 2.0 - 1.0
                lon = tu * (math.pi * 0.58)
                px = math.sin(lat) * 0.086 * sgn
                py = math.sin(lon) * math.sin(lat) * 0.092
                pz = math.cos(lat) * 0.078
                row.append(bm_pauld.verts.new((px, py, pz)))
            p_grid.append(row)
        for iv in range(pv_segs):
            for iu in range(pu_segs):
                v00, v01 = p_grid[iv][iu], p_grid[iv][iu + 1]
                v11, v10 = p_grid[iv + 1][iu + 1], p_grid[iv + 1][iu]
                if sgn > 0:
                    bm_pauld.faces.new((v00, v01, v11, v10))
                else:
                    bm_pauld.faces.new((v00, v10, v11, v01))
        bmesh.ops.solidify(bm_pauld, geom=bm_pauld.faces[:], thickness=0.011)
        pauld_obj = create_mesh_object(
            f"Armor_Pauldron_{side}", bm_pauld, mats["Titanium_Armour"],
            (sgn * 0.242, 0.0, 1.482), bevel_w=0.002
        )
        parts.append((pauld_obj, f"UpperArm.{side}"))

        # Gold Sovereign Cloak Clasp Disk + Raised Hexagon on Chest Shoulder Strap
        bm_clasp = bmesh.new()
        bmesh.ops.create_cone(bm_clasp, cap_ends=True, cap_tris=False, segments=rseg(18), radius1=0.028, radius2=0.024, depth=0.014)
        for v in bm_clasp.verts:
            v.co = Vector((v.co.x, v.co.z, v.co.y))
        clasp_obj = create_mesh_object(
            f"Trim_CloakClasp_{side}", bm_clasp, mats["Gold_Detailing"],
            (sgn * 0.156, -0.118, 1.515), bevel_w=0.0015
        )
        parts.append((clasp_obj, "Chest"))

        # Contoured Upper Arm Rerebrace (Z: 1.48 down to 1.21)
        bm_uarm = bm_tapered_limb(0.064, 0.064, 0.052, 0.052, 0.27, rseg(18), 6, facet=True)
        uarm_obj = create_mesh_object(
            f"Armor_UpperArm_{side}", bm_uarm, mats["Titanium_Armour"],
            (sgn * 0.255, 0.0, 1.48), bevel_w=0.002
        )
        parts.append((uarm_obj, f"UpperArm.{side}"))

        # Articulated Mechanical Elbow Cowl
        bm_elbow = bmesh.new()
        bmesh.ops.create_icosphere(bm_elbow, subdivisions=2 if high_detail else 1, radius=0.054)
        elbow_obj = create_mesh_object(
            f"Joint_Elbow_{side}", bm_elbow, mats["Dark_Mechanical_Joints"],
            (sgn * 0.260, 0.005, 1.21), bevel_w=0
        )
        parts.append((elbow_obj, f"Forearm.{side}"))

        # Sculpted Forearm Vambrace (Z: 1.21 down to 0.96)
        bm_farm = bm_tapered_limb(0.058, 0.060, 0.044, 0.044, 0.25, rseg(18), 6, facet=True)
        farm_obj = create_mesh_object(
            f"Armor_Forearm_{side}", bm_farm, mats["Titanium_Armour"],
            (sgn * 0.265, -0.005, 1.21), bevel_w=0.003
        )
        parts.append((farm_obj, f"Forearm.{side}"))

        # Articulated Multi-Part Armored Gauntlet Hand (Palm + Knuckle Plate + Thumb + 4 Curled Fingers)
        bm_hand = bmesh.new()
        # 1. Palm / Metacarpal Shell
        bmesh.ops.create_cube(
            bm_hand, size=1.0,
            matrix=Matrix.Translation((0.0, -0.004, -0.042)) @ Matrix.Diagonal((0.034, 0.072, 0.082, 1.0))
        )
        # 2. Outer Knuckle Guard Dome
        bmesh.ops.create_cube(
            bm_hand, size=1.0,
            matrix=Matrix.Translation((sgn * 0.015, -0.008, -0.052)) @ Matrix.Diagonal((0.016, 0.076, 0.030, 1.0))
        )
        # 3. Opposable Armored Thumb (angled forward -Y and slightly inward)
        bmesh.ops.create_cone(
            bm_hand, cap_ends=True, cap_tris=False, segments=8, radius1=0.011, radius2=0.0085, depth=0.052,
            matrix=Matrix.Translation((-sgn * 0.010, -0.046, -0.056)) @ Matrix.Rotation(math.radians(-38.0), 4, "X")
        )
        # 4. 4 Curled Segmented Armored Fingers
        for fi, y_off in enumerate([-0.025, -0.008, 0.009, 0.026]):
            len_scale = 0.062 if fi in (1, 2) else (0.055 if fi == 0 else 0.046)
            m_f = (
                Matrix.Translation((-sgn * 0.006, y_off, -0.082 - len_scale * 0.45))
                @ Matrix.Rotation(math.radians(sgn * 14.0), 4, "Y")
                @ Matrix.Rotation(math.radians(-8.0), 4, "X")
            )
            bmesh.ops.create_cone(bm_hand, cap_ends=True, cap_tris=False, segments=8, radius1=0.0088, radius2=0.0070, depth=len_scale, matrix=m_f)

        hand_obj = create_mesh_object(
            f"Armor_Gauntlet_{side}", bm_hand, mats["Polished_Steel_Mask"],
            (sgn * 0.268, -0.008, 0.96), bevel_w=0.002
        )
        parts.append((hand_obj, f"Hand.{side}"))

    # --- G. LEGS, SCULPTED POLEYN KNEE SHIELDS & SABATON BOOTS (NO BOXES!) ---
    for side, sgn in [("L", 1.0), ("R", -1.0)]:
        hip_x = sgn * 0.105

        # Thigh Cuisses (Z: 0.94 down to 0.51)
        bm_thigh = bm_tapered_limb(0.094, 0.100, 0.072, 0.076, 0.43, rseg(20), 7, facet=True)
        thigh_obj = create_mesh_object(
            f"Armor_Thigh_{side}", bm_thigh, mats["Titanium_Armour"],
            (hip_x, 0.0, 0.94), bevel_w=0.003
        )
        parts.append((thigh_obj, f"Thigh.{side}"))

        # Curved Keel Poleyn Knee Shield (wrapping patella at Z: 0.51)
        bm_knee = bm_curved_shield_plate(
            w_top=0.080, w_bot=0.066, height=0.125, radius_y=0.072, arc_deg=118.0,
            segs_u=10 if high_detail else 6, segs_v=6 if high_detail else 4, thickness=0.012, keel=0.022
        )
        knee_obj = create_mesh_object(
            f"Armor_Knee_{side}", bm_knee, mats["Polished_Steel_Mask"],
            (hip_x, -0.016, 0.515), bevel_w=0.0025
        )
        parts.append((knee_obj, f"Shin.{side}"))

        # Armored Ankle Joint Actuator & Hip Joint Sphere (closes leg articulation seams)
        bm_hipj = bmesh.new()
        bmesh.ops.create_icosphere(bm_hipj, subdivisions=1, radius=0.088)
        hipj_obj = create_mesh_object(f"Joint_Hip_{side}", bm_hipj, mats["Dark_Mechanical_Joints"], (hip_x, 0.0, 0.935), bevel_w=0)
        parts.append((hipj_obj, f"Thigh.{side}"))

        bm_ankj = bmesh.new()
        bmesh.ops.create_icosphere(bm_ankj, subdivisions=1, radius=0.048)
        ankj_obj = create_mesh_object(f"Joint_Ankle_{side}", bm_ankj, mats["Dark_Mechanical_Joints"], (hip_x, 0.005, 0.095), bevel_w=0)
        parts.append((ankj_obj, f"Foot.{side}"))

        # Greaves / Contoured Lower Leg (Z: 0.51 down to 0.09)
        bm_shin = bm_tapered_limb(0.074, 0.078, 0.058, 0.062, 0.42, rseg(20), 7, facet=True, bulge_amp=0.12)
        shin_obj = create_mesh_object(
            f"Armor_Shin_{side}", bm_shin, mats["Titanium_Armour"],
            (hip_x, 0.004, 0.51), bevel_w=0.003
        )
        parts.append((shin_obj, f"Shin.{side}"))

        # Multi-Part Sculpted Sabaton Boot (Exact base Z = 0.000, ankle cuff + arched vamp + tapered armored toe)
        bm_boot = bmesh.new()
        # Heel & Sole chassis flush at Z: 0.000 .. 0.055
        bmesh.ops.create_cone(
            bm_boot, cap_ends=True, cap_tris=False, segments=12, radius1=0.058, radius2=0.052, depth=0.055,
            matrix=Matrix.Translation((0.0, 0.008, 0.0275)) @ Matrix.Diagonal((0.95, 1.35, 1.0, 1.0))
        )
        # Forward Tapered Armored Sabaton Toe Bridge (Y: -0.03 to -0.18, Z: 0.00 to 0.08)
        toe_rings = []
        for ti in range(5):
            tt = ti / 4.0  # 0=instep (y=-0.01, z=0.095), 1=toe tip (y=-0.185, z=0.032)
            cy = -0.01 - tt * 0.175
            cz_top = 0.095 * (1.0 - tt) + 0.032 * tt
            tw = 0.054 * (1.0 - tt * 0.34)
            ring = [
                bm_boot.verts.new((-tw, cy, 0.0)),
                bm_boot.verts.new((tw, cy, 0.0)),
                bm_boot.verts.new((tw * 0.72, cy, cz_top)),
                bm_boot.verts.new((0.0, cy - 0.008, cz_top + 0.012 * (1.0 - tt))),
                bm_boot.verts.new((-tw * 0.72, cy, cz_top)),
            ]
            toe_rings.append(ring)
        for ti in range(4):
            for kj in range(5):
                kjn = (kj + 1) % 5
                bm_boot.faces.new((toe_rings[ti][kj], toe_rings[ti][kjn], toe_rings[ti + 1][kjn], toe_rings[ti + 1][kj]))
        bm_boot.faces.new(list(reversed(toe_rings[0])))
        bm_boot.faces.new(toe_rings[-1])

        boot_obj = create_mesh_object(
            f"Armor_Boot_{side}", bm_boot, mats["Dark_Mechanical_Joints"],
            (hip_x, 0.0, 0.0), bevel_w=0.003
        )
        parts.append((boot_obj, f"Foot.{side}"))

    # --- H. MAJESTIC FOREST-GREEN CLOAK (Zero Chest Penetration + Soft Draped Folds) ---
    bm_cloak = bmesh.new()
    c_rows = 28 if high_detail else 16
    c_cols = 24 if high_detail else 14
    c_grid = []
    for ir in range(c_rows + 1):
        tr = ir / float(c_rows)  # 0 = shoulders (Z=1.54), 1 = hem (Z=0.09)
        z = 1.54 - tr * 1.45
        half_w = 0.25 + tr * 0.29  # Wide sovereign sweep toward hem
        # Positioned comfortably behind back armor corners (Z=1.54 -> +0.198) and behind boots (+0.335)
        base_y = 0.204 + tr * 0.135
        row = []
        for ic in range(c_cols + 1):
            tc = (ic / float(c_cols)) * 2.0 - 1.0
            x = tc * half_w
            # Pull forward smoothly only beyond lateral shoulder traps (|tc| > 0.55) so rear shoulder armor never pokes through
            wrap_y = -0.085 * (max(0.0, (abs(tc) - 0.55) / 0.45) ** 2) * (1.0 - min(1.0, tr * 1.5))
            # Soft multi-harmonic cloth pleats toward hem
            pleat = 0.024 * (0.2 + 0.8 * tr) * math.cos(tc * math.pi * 3.0)
            y = base_y + wrap_y + pleat
            row.append(bm_cloak.verts.new((x, y, z)))
        c_grid.append(row)

    for ir in range(c_rows):
        for ic in range(c_cols):
            bm_cloak.faces.new((c_grid[ir][ic], c_grid[ir][ic + 1], c_grid[ir + 1][ic + 1], c_grid[ir + 1][ic]))

    bmesh.ops.solidify(bm_cloak, geom=bm_cloak.faces[:], thickness=0.010)
    cloak_obj = create_mesh_object("Garment_ForestCloak", bm_cloak, mats["Forest_Green_Cloak"], (0, 0, 0), bevel_w=0.001)
    parts.append((cloak_obj, "CLOAK_SKIN"))

    return parts


# ---------------------------------------------------------------------------
# 3. HUMANOID + CLOAK ARMATURE & SMOOTH SKINNING
# ---------------------------------------------------------------------------
def build_armature():
    arm_data = bpy.data.armatures.new("Doomsday_Armature")
    arm_obj = bpy.data.objects.new("Doomsday_Armature", arm_data)
    bpy.context.collection.objects.link(arm_obj)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="EDIT")

    eb = arm_data.edit_bones

    def add_bone(name, head, tail, parent=None, connect=False, deform=True):
        b = eb.new(name)
        b.head = Vector(head)
        b.tail = Vector(tail)
        b.use_deform = deform
        if parent:
            b.parent = eb[parent]
            b.use_connect = connect
        return b

    add_bone("Root", (0, 0, 0), (0, -0.25, 0), parent=None, deform=True)
    add_bone("Pelvis", (0, 0, 0.96), (0, 0, 1.08), parent="Root")
    add_bone("Spine", (0, 0, 1.08), (0, 0, 1.28), parent="Pelvis", connect=True)
    add_bone("Chest", (0, 0, 1.28), (0, 0, 1.54), parent="Spine", connect=True)
    add_bone("Neck", (0, 0, 1.54), (0, -0.005, 1.66), parent="Chest", connect=True)
    add_bone("Head", (0, -0.005, 1.66), (0, -0.01, 1.92), parent="Neck", connect=True)

    for side, sgn in [("L", 1.0), ("R", -1.0)]:
        add_bone(f"Clavicle.{side}", (sgn * 0.04, 0, 1.49), (sgn * 0.22, 0, 1.49), parent="Chest")
        add_bone(f"UpperArm.{side}", (sgn * 0.24, 0, 1.48), (sgn * 0.26, 0.005, 1.21), parent=f"Clavicle.{side}")
        add_bone(f"Forearm.{side}", (sgn * 0.26, 0.005, 1.21), (sgn * 0.268, -0.008, 0.96), parent=f"UpperArm.{side}", connect=True)
        add_bone(f"Hand.{side}", (sgn * 0.268, -0.008, 0.96), (sgn * 0.270, -0.012, 0.82), parent=f"Forearm.{side}", connect=True)

    for side, sgn in [("L", 1.0), ("R", -1.0)]:
        hx = sgn * 0.105
        add_bone(f"Thigh.{side}", (hx, 0, 0.94), (hx, -0.01, 0.51), parent="Pelvis")
        add_bone(f"Shin.{side}", (hx, -0.01, 0.51), (hx, 0.008, 0.10), parent=f"Thigh.{side}", connect=True)
        add_bone(f"Foot.{side}", (hx, 0.008, 0.10), (hx, -0.14, 0.02), parent=f"Shin.{side}", connect=True)
        add_bone(f"Toe.{side}", (hx, -0.14, 0.02), (hx, -0.22, 0.02), parent=f"Foot.{side}", connect=True)

    for side, sgn in [("L", 1.0), ("R", -1.0)]:
        cx = sgn * 0.19
        add_bone(f"Cloak_1.{side}", (cx, 0.185, 1.52), (cx * 1.15, 0.22, 1.16), parent="Chest")
        add_bone(f"Cloak_2.{side}", (cx * 1.15, 0.22, 1.16), (cx * 1.30, 0.26, 0.80), parent=f"Cloak_1.{side}", connect=True)
        add_bone(f"Cloak_3.{side}", (cx * 1.30, 0.26, 0.80), (cx * 1.45, 0.30, 0.45), parent=f"Cloak_2.{side}", connect=True)
        add_bone(f"Cloak_4.{side}", (cx * 1.45, 0.30, 0.45), (cx * 1.60, 0.34, 0.10), parent=f"Cloak_3.{side}", connect=True)

    bpy.ops.object.mode_set(mode="OBJECT")
    for pb in arm_obj.pose.bones:
        pb.rotation_mode = "XYZ"
    return arm_obj


def bind_meshes_to_armature(arm_obj, parts):
    """
    Applies rigid bone weighting to armor plates and smooth gradient skinning to undersuit,
    hood (Chest -> Neck -> Head blend), and 8-bone cloak chains so joints articulate without creasing.
    """
    for obj, tag in parts:
        obj.parent = arm_obj
        mod = obj.modifiers.new(name="Armature", type="ARMATURE")
        mod.object = arm_obj

        if tag == "CLOAK_SKIN":
            chains = [
                "Cloak_1.L", "Cloak_2.L", "Cloak_3.L", "Cloak_4.L",
                "Cloak_1.R", "Cloak_2.R", "Cloak_3.R", "Cloak_4.R",
            ]
            vgs = {name: obj.vertex_groups.new(name=name) for name in chains}
            for v in obj.data.vertices:
                z, x = v.co.z, v.co.x
                w_l = max(0.0, min(1.0, (x + 0.12) / 0.24))
                w_r = 1.0 - w_l
                t = max(0.0, min(3.0, ((1.53 - z) / 1.44) * 3.0))
                idx0 = int(math.floor(t))
                idx1 = min(3, idx0 + 1)
                frac = t - idx0
                tiers = [0.0, 0.0, 0.0, 0.0]
                tiers[idx0] += (1.0 - frac)
                tiers[idx1] += frac
                for ti, w_tier in enumerate(tiers):
                    if w_tier > 0.001:
                        if w_l > 0.001:
                            vgs[f"Cloak_{ti+1}.L"].add([v.index], w_tier * w_l, "REPLACE")
                        if w_r > 0.001:
                            vgs[f"Cloak_{ti+1}.R"].add([v.index], w_tier * w_r, "REPLACE")

        elif tag == "DEFORM":
            bones_z = [("Pelvis", 1.00), ("Spine", 1.20), ("Chest", 1.45), ("Neck", 1.61), ("Head", 1.80)]
            vgs = {bn: obj.vertex_groups.new(name=bn) for bn, _ in bones_z}
            is_hood = "Hood" in obj.name
            for v in obj.data.vertices:
                z = v.co.z
                if is_hood:
                    # Smooth Chest -> Neck -> Head falloff so cowl mantle rests solidly on shoulders while upper cowl turns with Head
                    w_head = max(0.0, min(1.0, (z - 1.62) / 0.15))
                    w_neck = max(0.0, min(1.0, 1.0 - abs(z - 1.61) / 0.12)) * (1.0 - w_head)
                    w_chest = max(0.0, 1.0 - w_head - w_neck)
                    if w_chest > 0.001: vgs["Chest"].add([v.index], w_chest, "REPLACE")
                    if w_neck > 0.001: vgs["Neck"].add([v.index], w_neck, "REPLACE")
                    if w_head > 0.001: vgs["Head"].add([v.index], w_head, "REPLACE")
                else:
                    # Smooth undersuit torso blending
                    weights = {}
                    total = 0.0
                    for bn, bz in bones_z:
                        w = math.exp(-((z - bz) / 0.15) ** 2)
                        weights[bn] = w
                        total += w
                    for bn, w in weights.items():
                        wn = w / total if total > 0 else 0.0
                        if wn > 0.01:
                            vgs[bn].add([v.index], wn, "REPLACE")
        else:
            vg = obj.vertex_groups.new(name=tag)
            vg.add([v.index for v in obj.data.vertices], 1.0, "REPLACE")


# ---------------------------------------------------------------------------
# 4. SKELETAL ANIMATION ENGINE (12 NAMED CLIPS + NLA PUSH-DOWN FOR BLENDER 3.6–5.3+)
# ---------------------------------------------------------------------------
def reset_pose(arm_obj):
    for pb in arm_obj.pose.bones:
        pb.location = (0.0, 0.0, 0.0)
        pb.rotation_euler = (0.0, 0.0, 0.0)
        pb.scale = (1.0, 1.0, 1.0)


def key_all_bones(arm_obj, frame):
    for pb in arm_obj.pose.bones:
        # Only Pelvis translates cleanly inside clips; omitting static (0,0,0) location curves cuts GLB anim buffer ~40%
        if pb.name == "Pelvis":
            pb.keyframe_insert(data_path="location", frame=frame)
        pb.keyframe_insert(data_path="rotation_euler", frame=frame)


def set_rot(arm_obj, bone_name, rx_deg, ry_deg, rz_deg):
    pb = arm_obj.pose.bones.get(bone_name)
    if pb:
        pb.rotation_euler = (math.radians(rx_deg), math.radians(ry_deg), math.radians(rz_deg))


def set_loc(arm_obj, bone_name, x, y, z):
    pb = arm_obj.pose.bones.get(bone_name)
    if pb:
        pb.location = (x, y, z)


def apply_cloak_wave(arm_obj, phase_rad, amp_deg=4.0, drag_deg=0.0):
    for side, offset in [("L", 0.0), ("R", 0.6)]:
        for i in range(1, 5):
            wave = math.sin(phase_rad - i * 0.65 + offset) * (amp_deg * (0.5 + 0.25 * i))
            set_rot(arm_obj, f"Cloak_{i}.{side}", max(0.0, drag_deg) + wave, 0.0, wave * 0.22)


def build_all_animations(arm_obj):
    if not arm_obj.animation_data:
        arm_obj.animation_data_create()

    clip_specs = [
        ("Idle", 150, True),
        ("Walk", 36, True),
        ("Turn_Left", 45, False),
        ("Turn_Right", 45, False),
        ("Arms_Crossed", 75, False),
        ("Hand_Gesture", 75, False),
        ("Inspect_Technology", 105, True),
        ("Throne_Sit", 90, False),
        ("Stand_Up", 90, False),
        ("Cloak_Idle", 150, True),
        ("Presentation", 105, False),
        ("Final_Pose", 120, True),
    ]

    recorded_clips = []

    for clip_name, total_frames, is_loop in clip_specs:
        action = bpy.data.actions.new(name=clip_name)
        arm_obj.animation_data.action = action
        reset_pose(arm_obj)

        step = 3
        for f in range(0, total_frames + 1, step):
            t = f / float(total_frames)
            ang = t * 2.0 * math.pi
            reset_pose(arm_obj)

            # Broad sovereign shoulder clearance baseline (prevents upper arms touching torso/cloak)
            set_rot(arm_obj, "UpperArm.L", 0, 0, -9.0)
            set_rot(arm_obj, "UpperArm.R", 0, 0, 9.0)
            set_rot(arm_obj, "Forearm.L", -10.0, 0, 0)
            set_rot(arm_obj, "Forearm.R", -10.0, 0, 0)

            if clip_name == "Idle":
                breath = math.sin(ang)
                set_loc(arm_obj, "Pelvis", 0, 0.005 * breath, 0)
                set_rot(arm_obj, "Chest", -1.6 * breath, 0, 0)
                set_rot(arm_obj, "Head", 1.2 * breath, 3.2 * math.sin(ang * 0.5), 0)
                set_rot(arm_obj, "UpperArm.L", 0, 0, -9.0 - 1.5 * breath)
                set_rot(arm_obj, "UpperArm.R", 0, 0, 9.0 + 1.5 * breath)
                apply_cloak_wave(arm_obj, ang, amp_deg=3.0, drag_deg=2.0)

            elif clip_name == "Walk":
                stride = math.sin(ang)
                bounce = abs(math.cos(ang))
                set_loc(arm_obj, "Pelvis", 0.014 * stride, -0.020 * (1.0 - bounce), 0)
                set_rot(arm_obj, "Pelvis", 2.0, -4.0 * stride, 2.2 * stride)
                set_rot(arm_obj, "Chest", 3.0, 5.0 * stride, -1.8 * stride)
                set_rot(arm_obj, "Head", -2.0, -2.0 * stride, 0)

                set_rot(arm_obj, "Thigh.L", -24.0 * stride, 0, 0)
                set_rot(arm_obj, "Shin.L", max(0.0, 38.0 * math.cos(ang - 0.6)), 0, 0)
                set_rot(arm_obj, "Foot.L", -8.0 * stride, 0, 0)

                set_rot(arm_obj, "Thigh.R", 24.0 * stride, 0, 0)
                set_rot(arm_obj, "Shin.R", max(0.0, -38.0 * math.cos(ang - 0.6)), 0, 0)
                set_rot(arm_obj, "Foot.R", 8.0 * stride, 0, 0)

                set_rot(arm_obj, "UpperArm.L", 16.0 * stride, 0, -10.0)
                set_rot(arm_obj, "Forearm.L", -14.0 - 8.0 * max(0.0, -stride), 0, 0)
                set_rot(arm_obj, "UpperArm.R", -16.0 * stride, 0, 10.0)
                set_rot(arm_obj, "Forearm.R", -14.0 - 8.0 * max(0.0, stride), 0, 0)
                apply_cloak_wave(arm_obj, ang * 2.0, amp_deg=5.0, drag_deg=10.0)

            elif clip_name == "Turn_Left":
                ease = 0.5 - 0.5 * math.cos(math.pi * t)
                step_lift = math.sin(math.pi * t)
                set_rot(arm_obj, "Pelvis", 0, 58.0 * ease, 0)
                set_rot(arm_obj, "Chest", 0, 10.0 * math.sin(math.pi * t), 0)
                set_rot(arm_obj, "Head", 0, 14.0 * math.sin(math.pi * t), 0)
                set_rot(arm_obj, "Thigh.L", -14.0 * step_lift, 0, 0)
                set_rot(arm_obj, "Shin.L", 22.0 * step_lift, 0, 0)
                apply_cloak_wave(arm_obj, ang, amp_deg=5.0, drag_deg=5.0 * step_lift + 2.0)

            elif clip_name == "Turn_Right":
                ease = 0.5 - 0.5 * math.cos(math.pi * t)
                step_lift = math.sin(math.pi * t)
                set_rot(arm_obj, "Pelvis", 0, -58.0 * ease, 0)
                set_rot(arm_obj, "Chest", 0, -10.0 * math.sin(math.pi * t), 0)
                set_rot(arm_obj, "Head", 0, -14.0 * math.sin(math.pi * t), 0)
                set_rot(arm_obj, "Thigh.R", -14.0 * step_lift, 0, 0)
                set_rot(arm_obj, "Shin.R", 22.0 * step_lift, 0, 0)
                apply_cloak_wave(arm_obj, ang, amp_deg=5.0, drag_deg=5.0 * step_lift + 2.0)

            elif clip_name == "Arms_Crossed":
                ramp = min(1.0, t / 0.45)
                ease = 0.5 - 0.5 * math.cos(math.pi * ramp)
                set_rot(arm_obj, "Chest", -2.0 * ease, 0, 0)
                # Forward clearance (-32 deg upper arm) prevents gauntlet clipping through ChestPlate
                set_rot(arm_obj, "UpperArm.L", -34.0 * ease, 16.0 * ease, -20.0 * ease - 9.0)
                set_rot(arm_obj, "Forearm.L", -80.0 * ease, 26.0 * ease, 38.0 * ease)
                set_rot(arm_obj, "UpperArm.R", -26.0 * ease, -16.0 * ease, 20.0 * ease + 9.0)
                set_rot(arm_obj, "Forearm.R", -74.0 * ease, -26.0 * ease, -38.0 * ease)
                apply_cloak_wave(arm_obj, ang, amp_deg=2.5, drag_deg=2.0)

            elif clip_name == "Hand_Gesture":
                arc = math.sin(math.pi * t)
                set_rot(arm_obj, "Chest", -2.5 * arc, -6.0 * arc, 0)
                set_rot(arm_obj, "Head", -3.0 * arc, -8.0 * arc, 0)
                set_rot(arm_obj, "UpperArm.R", -48.0 * arc, -12.0 * arc, 14.0 * arc + 9.0)
                set_rot(arm_obj, "Forearm.R", -42.0 * arc, 0, -15.0 * arc)
                set_rot(arm_obj, "Hand.R", -12.0 * arc, 18.0 * arc, 0)
                apply_cloak_wave(arm_obj, ang, amp_deg=3.5, drag_deg=2.5)

            elif clip_name == "Inspect_Technology":
                scan = math.sin(ang)
                set_rot(arm_obj, "Chest", 7.0, 4.0 * scan, 0)
                set_rot(arm_obj, "Head", 7.5, 11.0 * scan, 0)
                set_rot(arm_obj, "UpperArm.R", -38.0, -10.0, 14.0)
                set_rot(arm_obj, "Forearm.R", -52.0 + 6.0 * scan, 0, -12.0)
                set_rot(arm_obj, "UpperArm.L", -15.0, 0, -11.0)
                set_rot(arm_obj, "Forearm.L", -25.0, 0, 8.0)
                apply_cloak_wave(arm_obj, ang, amp_deg=3.0, drag_deg=2.5)

            elif clip_name == "Throne_Sit":
                ease = 0.5 - 0.5 * math.cos(math.pi * min(1.0, t / 0.75))
                # Pelvis bone local +Y is armature +Z (up), local +Z is armature -Y (forward) -> drop -0.39m & shift +0.18m back
                set_loc(arm_obj, "Pelvis", 0, -0.39 * ease, -0.18 * ease)
                set_rot(arm_obj, "Pelvis", -6.0 * ease, 0, 0)
                set_rot(arm_obj, "Chest", 6.0 * ease, 0, 0)
                set_rot(arm_obj, "Thigh.L", -84.0 * ease, 0, -5.0 * ease)
                set_rot(arm_obj, "Shin.L", 86.0 * ease, 0, 0)
                set_rot(arm_obj, "Thigh.R", -84.0 * ease, 0, 5.0 * ease)
                set_rot(arm_obj, "Shin.R", 86.0 * ease, 0, 0)
                set_rot(arm_obj, "UpperArm.L", -18.0 * ease, 0, -14.0 * ease - 9.0)
                set_rot(arm_obj, "Forearm.L", -55.0 * ease, 0, 10.0 * ease)
                set_rot(arm_obj, "UpperArm.R", -18.0 * ease, 0, 14.0 * ease + 9.0)
                set_rot(arm_obj, "Forearm.R", -55.0 * ease, 0, -10.0 * ease)
                apply_cloak_wave(arm_obj, ang, amp_deg=1.8, drag_deg=13.0 * ease + 2.0)

            elif clip_name == "Stand_Up":
                ease = 1.0 - (0.5 - 0.5 * math.cos(math.pi * min(1.0, t / 0.80)))
                set_loc(arm_obj, "Pelvis", 0, -0.39 * ease, -0.18 * ease)
                set_rot(arm_obj, "Pelvis", -6.0 * ease, 0, 0)
                set_rot(arm_obj, "Chest", 9.0 * math.sin(math.pi * t) + 6.0 * ease, 0, 0)
                set_rot(arm_obj, "Thigh.L", -84.0 * ease, 0, -5.0 * ease)
                set_rot(arm_obj, "Shin.L", 86.0 * ease, 0, 0)
                set_rot(arm_obj, "Thigh.R", -84.0 * ease, 0, 5.0 * ease)
                set_rot(arm_obj, "Shin.R", 86.0 * ease, 0, 0)
                apply_cloak_wave(arm_obj, ang, amp_deg=3.5, drag_deg=13.0 * ease + 2.0)

            elif clip_name == "Cloak_Idle":
                apply_cloak_wave(arm_obj, ang, amp_deg=6.0, drag_deg=4.5)

            elif clip_name == "Presentation":
                ramp = math.sin(math.pi * min(1.0, t * 1.15))
                set_rot(arm_obj, "Chest", -2.0 * ramp, 8.0 * ramp, 0)
                set_rot(arm_obj, "Head", 0, 10.0 * ramp, 0)
                set_rot(arm_obj, "UpperArm.L", -36.0 * ramp, 14.0 * ramp, -18.0 * ramp - 9.0)
                set_rot(arm_obj, "Forearm.L", -35.0 * ramp, -22.0 * ramp, 12.0 * ramp)
                set_rot(arm_obj, "UpperArm.R", -12.0 * ramp, 0, 11.0)
                set_rot(arm_obj, "Forearm.R", -28.0 * ramp, 0, -10.0 * ramp)
                apply_cloak_wave(arm_obj, ang, amp_deg=4.0, drag_deg=3.0)

            elif clip_name == "Final_Pose":
                breath = math.sin(ang)
                set_rot(arm_obj, "Pelvis", 0, -10.0, 0)
                set_rot(arm_obj, "Chest", -3.2 - 1.2 * breath, 10.0, 0)
                set_rot(arm_obj, "Head", -2.0, -4.0, 0)
                set_rot(arm_obj, "UpperArm.L", -10.0, 0, -13.0)
                set_rot(arm_obj, "Forearm.L", -24.0, 0, 10.0)
                set_rot(arm_obj, "UpperArm.R", 6.0, 0, 12.0)
                set_rot(arm_obj, "Forearm.R", -16.0, 0, -8.0)
                apply_cloak_wave(arm_obj, ang, amp_deg=4.5, drag_deg=4.0)

            key_all_bones(arm_obj, f)

        # Cross-version Slotted Actions (Blender 5.x) & Legacy FCurves (Blender 3.6/4.x)
        active_slot = getattr(arm_obj.animation_data, "action_slot", None)
        fcurve_collections = []
        if hasattr(action, "fcurves"):
            fcurve_collections.append(action.fcurves)
        elif hasattr(action, "layers"):
            for layer in action.layers:
                for lstrip in layer.strips:
                    if active_slot is not None and hasattr(lstrip, "channelbag"):
                        bag = lstrip.channelbag(active_slot)
                        if bag is not None:
                            fcurve_collections.append(bag.fcurves)
                    elif hasattr(lstrip, "channelbags"):
                        for bag in lstrip.channelbags:
                            fcurve_collections.append(bag.fcurves)

        for fcurves in fcurve_collections:
            for fc in fcurves:
                for kp in fc.keyframe_points:
                    kp.interpolation = "BEZIER"

        track = arm_obj.animation_data.nla_tracks.new()
        track.name = clip_name
        strip = track.strips.new(clip_name, 0, action)
        strip.name = clip_name
        if active_slot is not None and hasattr(strip, "action_slot"):
            strip.action_slot = active_slot
        arm_obj.animation_data.action = None

        recorded_clips.append({
            "name": clip_name,
            "frames": total_frames,
            "duration_sec": round(total_frames / float(FPS), 3),
            "loop": is_loop,
        })

    reset_pose(arm_obj)
    return recorded_clips


# ---------------------------------------------------------------------------
# 5. GLB EXPORT & CLEAN RE-IMPORT VALIDATION
# ---------------------------------------------------------------------------
def count_triangles(objects):
    depsgraph = bpy.context.evaluated_depsgraph_get()
    total_tris = 0
    for obj in objects:
        if obj.type == "MESH":
            eval_obj = obj.evaluated_get(depsgraph)
            mesh = eval_obj.to_mesh()
            mesh.calc_loop_triangles()
            total_tris += len(mesh.loop_triangles)
            eval_obj.to_mesh_clear()
    return total_tris


def export_character_glb(filepath, arm_obj, mesh_objs):
    bpy.ops.object.select_all(action="DESELECT")
    arm_obj.select_set(True)
    for m in mesh_objs:
        m.select_set(True)
    bpy.context.view_layer.objects.active = arm_obj

    export_kwargs = {
        "filepath": filepath,
        "export_format": "GLB",
        "use_selection": True,
        "export_apply": False,
        "export_texcoords": True,
        "export_normals": True,
        "export_tangents": True,
        "export_materials": "EXPORT",
        "export_animations": True,
        "export_animation_mode": "NLA_TRACKS",
        "export_frame_range": False,
        "export_force_sampling": True,
        "export_anim_slide_to_zero": True,
        "export_nla_strips": True,
        "export_optimize_animation_size": True,
        "export_def_bones": True,
        "export_skins": True,
        "export_cameras": False,
        "export_lights": False,
    }
    valid_props = bpy.ops.export_scene.gltf.get_rna_type().properties.keys()
    filtered_kwargs = {k: v for k, v in export_kwargs.items() if k in valid_props}
    bpy.ops.export_scene.gltf(**filtered_kwargs)


def validate_exported_glb(filepath, expected_clips):
    """
    Re-imports the GLB into an empty temporary scene and inspects ONLY scene-linked character meshes
    (ignoring Blender 5 glTF importer internal bone-shape helper templates in bpy.data.objects).
    """
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=filepath)

    imported_meshes = [o for o in bpy.context.scene.objects if o.type == "MESH" and o.parent is not None]
    imported_arms = [o for o in bpy.context.scene.objects if o.type == "ARMATURE"]
    imported_actions = [a.name for a in bpy.data.actions]

    min_z, max_z = 999.0, -999.0
    for m in imported_meshes:
        for corner in m.bound_box:
            w_co = m.matrix_world @ Vector(corner)
            min_z = min(min_z, w_co.z)
            max_z = max(max_z, w_co.z)

    tri_count = count_triangles(imported_meshes)
    file_size_mb = round(os.path.getsize(filepath) / (1024.0 * 1024.0), 3)
    matched_clips = [c for c in expected_clips if any(c in act for act in imported_actions)]
    bone_count = len(imported_arms[0].data.bones) if imported_arms else 0

    return {
        "filepath": filepath,
        "file_size_mb": file_size_mb,
        "mesh_count": len(imported_meshes),
        "armature_count": len(imported_arms),
        "bone_count": bone_count,
        "triangle_count": tri_count,
        "measured_height_m": round(max_z - min_z, 3),
        "root_min_z": round(min_z, 4),
        "exported_clip_count": len(matched_clips),
        "exported_clips": matched_clips,
        "valid": (len(imported_meshes) > 0 and len(imported_arms) == 1 and len(matched_clips) == len(expected_clips)),
    }


# ---------------------------------------------------------------------------
# 6. TRANSPARENT STUDIO .WEBP FALLBACK RENDERS (HIGH-CONTRAST METALLIC LIGHTING)
# ---------------------------------------------------------------------------
def setup_studio_world(scene):
    world = bpy.data.worlds.new("DoomsdayStudioWorld")
    scene.world = world
    if BLENDER_VERSION < (5, 0, 0) and hasattr(world, "use_nodes"):
        world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.inputs["Color"].default_value = (0.03, 0.045, 0.07, 1.0)
    bg.inputs["Strength"].default_value = 0.35
    out = nt.nodes.new("ShaderNodeOutputWorld")
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])


def render_fallback_images(arm_obj, mesh_objs):
    scene = bpy.context.scene
    scene.render.engine = (
        "BLENDER_EEVEE_NEXT"
        if "BLENDER_EEVEE_NEXT" in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items]
        else "BLENDER_EEVEE"
    )
    if hasattr(scene, "eevee") and hasattr(scene.eevee, "taa_render_samples"):
        scene.eevee.taa_render_samples = 32
    setup_studio_world(scene)
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.quality = 92

    def add_area_light(name, loc, rot_deg, energy, color, size=1.6):
        ldata = bpy.data.lights.new(name=name, type="AREA")
        ldata.energy = energy
        ldata.color = color
        ldata.size = size
        lobj = bpy.data.objects.new(name, ldata)
        scene.collection.objects.link(lobj)
        lobj.location = loc
        lobj.rotation_euler = tuple(math.radians(a) for a in rot_deg)
        return lobj

    # Balanced dark cinematic studio lighting (deep forest-green cloak, dark emerald hood, crisp metallic reflections)
    add_area_light("Key_CoolSteel", (2.3, -2.8, 2.4), (62, 0, 38), 38.0, (0.94, 0.97, 1.0), 1.8)
    add_area_light("Fill_RoyalNavy", (-2.5, -2.1, 1.5), (72, 0, -48), 14.0, (0.45, 0.65, 0.95), 2.4)
    add_area_light("Rim_EmeraldEdge", (0.2, 2.6, 2.2), (-58, 0, 175), 55.0, (0.08, 0.85, 0.56), 1.6)
    add_area_light("Rim_WarmGold", (-1.8, 2.3, 1.9), (-62, 0, -142), 32.0, (0.95, 0.78, 0.35), 1.4)

    cam_data = bpy.data.cameras.new("RenderCam")
    cam_data.lens = 50.0
    cam_obj = bpy.data.objects.new("RenderCam", cam_data)
    scene.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    views = [
        ("character-front.webp", (0.0, -3.55, 1.04), (90, 0, 0), 1080, 1440),
        ("character-side.webp", (3.55, 0.0, 1.04), (90, 0, 90), 1080, 1440),
        ("character-rear.webp", (0.0, 3.55, 1.04), (90, 0, 180), 1080, 1440),
        ("character-perspective.webp", (2.45, -2.70, 1.24), (84, 0, 42), 1200, 1500),
        ("character-mobile.webp", (0.0, -3.65, 1.04), (90, 0, 0), 720, 960),
        ("character-hero.webp", (-1.95, -2.90, 1.18), (85, 0, -34), 1440, 1600),
    ]

    rendered_files = []
    for fname, loc, rot_deg, res_x, res_y in views:
        cam_obj.location = loc
        cam_obj.rotation_euler = tuple(math.radians(a) for a in rot_deg)
        scene.render.resolution_x = res_x
        scene.render.resolution_y = res_y
        out_path = os.path.join(RENDERS_DIR, fname)
        scene.render.filepath = out_path
        bpy.ops.render.render(write_still=True)
        rendered_files.append(fname)

    return rendered_files


# ---------------------------------------------------------------------------
# 7. MAIN PIPELINE EXECUTION
# ---------------------------------------------------------------------------
def main():
    t0 = time.time()
    print(f"[Project Doomsday] Running on Blender {BLENDER_VERSION}")

    # --- BUILD HIGH QUALITY ASSET ---
    clear_scene()
    bpy.context.scene.render.fps = FPS
    orm_hi, nrm_hi = generate_packed_pbr_textures(resolution=256)
    mats_high = create_materials(orm_hi, nrm_hi)
    parts_high = build_character_meshes(mats_high, high_detail=True)
    arm_high = build_armature()
    bind_meshes_to_armature(arm_high, parts_high)
    clips_meta = build_all_animations(arm_high)

    blend_path = os.path.join(SCRIPT_DIR, "doomsday-character.blend")
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)

    mesh_objs_high = [p[0] for p in parts_high]
    rendered_webps = render_fallback_images(arm_high, mesh_objs_high)

    high_glb_path = os.path.join(MODELS_DIR, "doomsday-character-high.glb")
    export_character_glb(high_glb_path, arm_high, mesh_objs_high)

    # --- BUILD MEDIUM / MOBILE ASSET ---
    clear_scene()
    bpy.context.scene.render.fps = FPS
    orm_mob, nrm_mob = generate_packed_pbr_textures(resolution=128)
    mats_mob = create_materials(orm_mob, nrm_mob)
    parts_mob = build_character_meshes(mats_mob, high_detail=False)
    arm_mob = build_armature()
    bind_meshes_to_armature(arm_mob, parts_mob)
    build_all_animations(arm_mob)

    mob_glb_path = os.path.join(MODELS_DIR, "doomsday-character-mobile.glb")
    export_character_glb(mob_glb_path, arm_mob, [p[0] for p in parts_mob])

    # --- VALIDATE BOTH GLB FILES VIA CLEAN RE-IMPORT ---
    expected_names = [c["name"] for c in clips_meta]
    val_high = validate_exported_glb(high_glb_path, expected_names)
    val_mob = validate_exported_glb(mob_glb_path, expected_names)

    transitions_map = {
        "Idle": ["Walk", "Turn_Left", "Turn_Right", "Arms_Crossed", "Hand_Gesture", "Inspect_Technology", "Throne_Sit", "Presentation", "Final_Pose"],
        "Walk": ["Idle", "Turn_Left", "Turn_Right"],
        "Turn_Left": ["Idle", "Walk"],
        "Turn_Right": ["Idle", "Walk"],
        "Arms_Crossed": ["Idle", "Hand_Gesture"],
        "Hand_Gesture": ["Idle", "Arms_Crossed", "Presentation"],
        "Inspect_Technology": ["Idle", "Walk"],
        "Throne_Sit": ["Stand_Up"],
        "Stand_Up": ["Idle", "Walk"],
        "Cloak_Idle": ["Idle", "Walk"],
        "Presentation": ["Idle", "Final_Pose"],
        "Final_Pose": ["Idle"],
    }

    anim_json = {
        "models": {
            "high": os.path.basename(high_glb_path),
            "mobile": os.path.basename(mob_glb_path),
        },
        "character_height_m": val_high["measured_height_m"],
        "bone_count": val_high["bone_count"],
        "coordinate_orientation": "glTF_RightHanded_Y_Up_Forward_PlusZ",
        "fps": FPS,
        "clips": [
            {
                "name": c["name"],
                "duration_sec": c["duration_sec"],
                "frames": c["frames"],
                "loop": c["loop"],
                "recommended_playback_speed": 1.0,
                "recommended_transitions": transitions_map.get(c["name"], ["Idle"]),
                "known_limitations": "Root world translation is intentionally zeroed for HTML-anchor GSAP/ScrollTrigger control; Throne_Sit lowers pelvis 0.44m for seat alignment.",
            }
            for c in clips_meta
        ],
    }
    with open(os.path.join(DOCS_DIR, "ANIMATION_CLIPS.json"), "w", encoding="utf-8") as f:
        json.dump(anim_json, f, indent=2)

    report_md = f"""# Project Doomsday — Verified Model Telemetry Report
- **Blender Build:** `{BLENDER_VERSION[0]}.{BLENDER_VERSION[1]}.{BLENDER_VERSION[2]}`
- **Execution Time:** `{round(time.time() - t0, 2)}s`
- **Asset Identity:** Original Sovereign Architect 3D prototype (not an authorized Marvel Doctor Doom asset).

| Metric | High Quality (`doomsday-character-high.glb`) | Mobile (`doomsday-character-mobile.glb`) |
| :--- | :--- | :--- |
| **File Size** | {val_high['file_size_mb']} MB | {val_mob['file_size_mb']} MB |
| **Triangle Count** | {val_high['triangle_count']} tris | {val_mob['triangle_count']} tris |
| **Scene Mesh Objects** | {val_high['mesh_count']} | {val_mob['mesh_count']} |
| **Skeleton Bones** | {val_high['bone_count']} | {val_mob['bone_count']} |
| **Character Height** | {val_high['measured_height_m']} m | {val_mob['measured_height_m']} m |
| **Root Ground Offset (Z)** | {val_high['root_min_z']} m | {val_mob['root_min_z']} m |
| **Texture Resolutions** | 256×256 tileable ORM & Cloak Normal | 128×128 tileable ORM & Cloak Normal |
| **Exported Clips Verified** | {val_high['exported_clip_count']} / {len(expected_names)} | {val_mob['exported_clip_count']} / {len(expected_names)} |
| **Re-import Integrity** | {'PASS' if val_high['valid'] else 'CHECK LOGS'} | {'PASS' if val_mob['valid'] else 'CHECK LOGS'} |

## Generated Fallback Renders (`renders/`)
{chr(10).join(f'- `renders/{r}`' for r in rendered_webps)}
"""
    with open(os.path.join(DOCS_DIR, "MODEL_REPORT.md"), "w", encoding="utf-8") as f:
        f.write(report_md)

    print("[Project Doomsday] Build & Validation Complete.")
    print(json.dumps({"high": val_high, "mobile": val_mob}, indent=2))


if __name__ == "__main__":
    main()
