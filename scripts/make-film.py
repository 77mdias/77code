"""Filme por rolagem de um projeto (cena 4 da ficha contada na rolagem, DESIGN_V1.md §5 "Episódio").

Cena completa no mundo de nanquim: a mesa com o site rolando no monitor e no celular (filmes de
scripts/capture-projects.mjs), o modelo principal do projeto num pedestal sob o feixe do abajur e os modelos
extras em volta (originais da Meshy, geometria Ultra e textura 8K, em design/meshy/). A câmera passa por quatro
estações, uma por passo do capítulo. Render em EEVEE com raytracing (ou Cycles com --cycles).
Saída: public/static/projects/<slug>/film-w (1600×900, 150 quadros) e film-t (810×1440, 110 quadros).

Uso: blender -b --python scripts/make-film.py -- <slug> [--still] [--samples N] [--cycles] [--open]
  --open: a abertura da ficha (só o modelo no pedestal girando, 90 quadros largos e 70 em pé → open-w|open-t/).
  --cycles: Cycles na GPU em vez do EEVEE (mais realista, ~23 s por quadro e ~3 GB de RAM).
  --still: só 4 quadros (um por estação) de cada enquadramento em design/capturas/projetos/<slug>/film-still-*.png
"""
import math
import shutil
import subprocess
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parent.parent
args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
if not args:
    sys.exit("uso: blender -b --python scripts/make-film.py -- <slug> [--still] [--samples N]")
SLUG = args[0]
STILL = "--still" in args
SAMPLES = int(args[args.index("--samples") + 1]) if "--samples" in args else 96
CYCLES = "--cycles" in args
OPEN = "--open" in args  # abertura da ficha: só o modelo no pedestal, girando, com a câmera chegando perto
MESHY = ROOT / "design/meshy"
PHOENIX = Path.home() / "projects/gseven/gseven-phoenix/public/models/phoenix.glb"
CAP = ROOT / "design/capturas/projetos" / SLUG
CAP.mkdir(parents=True, exist_ok=True)

# Modelo principal (pedestal, à direita da mesa) e extras: arquivo, tamanho (maior medida) e posição no chão.
CONFIG = {
    "criptenv": {"hero": (MESHY / "criptenv/model.glb", 1.7), "props": [(MESHY / "criptenv-rack/model.glb", 2.3, (-3.0, 1.4, 25))]},
    "ateliesys": {"hero": (MESHY / "ateliesys/model.glb", 1.5), "props": [(MESHY / "ateliesys-bell/model.glb", 0.55, (-1.5, -1.25, 0))]},
    "lene-studio-beauty": {"hero": (MESHY / "lene-studio-beauty/model.glb", 1.4),
                           "props": [(MESHY / "lene-studio-beauty-scissors/model.glb", 0.75, (-1.4, -1.3, 30))]},
    "autogiro": {"hero": (MESHY / "autogiro/model.glb", 2.6), "props": [(MESHY / "autogiro-key/model.glb", 0.5, (-1.4, -1.3, 35))]},
    "nexa": {"hero": (MESHY / "nexa/model.glb", 1.7), "props": [(MESHY / "nexa-arm/model.glb", 1.3, (-2.7, 0.9, 30))]},
    "range77": {"hero": (MESHY / "range77/model.glb", 1.3), "props": [(MESHY / "range77-mouse/model.glb", 0.5, (-1.4, -1.3, -20))]},
    # Átrio: só a abertura (o filme é o "Como funciona" do próprio site).
    "atrio": {"hero": (Path.home() / "projects/atrio/public/models/house.glb", 1.7),
              "props": [(Path.home() / "projects/atrio/public/models/key.glb", 0.7, (-1.5, -1.2, 20))]},
    # GSeven: o controle do próprio site; o segundo, de costas, mostra os quatro paddles em outro preset.
    "gseven": {"hero": (PHOENIX, 1.9), "props": [(PHOENIX, 1.15, (-1.75, -0.9, 200))], "paint": ("phoenix", "glacier")},
}
# Presets do configurador do GSeven (src/product/design.ts e finishes.ts de lá): o .glb vem sem cor, quem pinta é o site.
# Começo do nome da peça → (cor, rugosidade, metal); a primeira que casa vale. Os paddles do Glacier quase sem metal:
# escovados, como no site, eles refletiam a sala preta e sumiam.
SATIN, MATTE, RUBBER, GLOSS, ANOD, BRUSH = (0.4, 0.72), (0.62, 0), (0.86, 0), (0.28, 0), (0.22, 1), (0.3, 1)
PRESETS = {
    "phoenix": {"FrontShell": ("626267", *SATIN), "CenterPlate": ("343437", *MATTE), "BottomTab": ("343437", *MATTE),
                "Grip": ("232325", *RUBBER), "Stick": ("252528", *RUBBER), "Ring": ("0B0B0C", *GLOSS), "DPad": ("7A756F", *ANOD),
                "ButtonMenu": ("09090A", *GLOSS), "ButtonView": ("09090A", *GLOSS), "Button": ("070708", *GLOSS),
                "Glyph": ("8A8A8E", *MATTE), "Trigger": ("716D67", *SATIN), "Bumper": ("7F7A73", *SATIN),
                "Paddle": ("716D67", *SATIN), "LED": "FF5C00", "PhoenixRing": "FF6A12", "PhoenixEmblem": "FF6A12", "": ("222224", *MATTE)},
    "glacier": {"FrontShell": ("E4E9EE", *SATIN), "CenterPlate": ("F2F5F7", *GLOSS), "BottomTab": ("F2F5F7", *GLOSS),
                "Grip": ("5E6B78", *RUBBER), "Stick": ("2E3740", *RUBBER), "Ring": ("B9C4CE", *ANOD), "DPad": ("D5DCE2", *ANOD),
                "Button": ("22303D", *GLOSS), "Glyph": ("E4E9EE", *MATTE), "Trigger": ("8E9BA8", *SATIN), "Bumper": ("C9D2DA", *BRUSH),
                "Paddle": ("F2F5F7", 0.35, 0.15), "LED": "2E9BFF", "PhoenixRing": "5CB4FF", "PhoenixEmblem": "5CB4FF", "": ("C3CCD5", *MATTE)},
}
if SLUG not in CONFIG or (SLUG == "atrio" and not OPEN):
    # Átrio e Ana Julia usam o filme do Blender do próprio projeto (reamostrado), não uma cena nova.
    sys.exit(f"{SLUG}: usa o filme do próprio projeto")
cfg = CONFIG[SLUG]
HERO_AT = Vector((2.7, 0.1, 0.12))

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def material(name, color, rough, metal=0.0):
    m = bpy.data.materials.new(name)
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = color
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    return m


def place(path, size, at, yaw=0.0):
    path = path.with_name("render.glb") if path.with_name("render.glb").exists() else path
    """Importa um .glb, põe a base no chão em `at`, maior medida = `size`, girado `yaw` graus."""
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(path))
    new = [o for o in bpy.data.objects if o not in before]
    # (a versão de render de cada modelo vem pronta de make-web-model.py --render: 600 mil triângulos, 4K)
    bpy.ops.object.empty_add(location=(0, 0, 0))
    root = bpy.context.active_object
    for o in new:
        if o.parent is None:
            o.parent = root
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in new if o.type == "MESH" for c in o.bound_box]
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    s = size / max(hi - lo)
    root.scale = (s, s, s)
    root.rotation_euler = (0, 0, math.radians(yaw))
    bpy.context.view_layer.update()
    c = Matrix.Rotation(math.radians(yaw), 4, "Z") @ Vector(((lo.x + hi.x) / 2 * s, (lo.y + hi.y) / 2 * s, lo.z * s))
    root.location = (at[0] - c.x, at[1] - c.y, at[2] - c.z)
    return root


def paint(root, preset):
    """Pinta as peças do controle com um preset; os LEDs (só a cor) viram luz."""
    linear = lambda h: (*((int(h[i:i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4)), 1)
    for o in (o for o in root.children_recursive if o.type == "MESH"):
        look = next(v for k, v in PRESETS[preset].items() if o.name.startswith(k))
        m = o.data.materials[0].copy()  # guarda o relevo que veio no arquivo
        b = m.node_tree.nodes["Principled BSDF"]
        color, rough, metal = (look, 0.5, 0) if isinstance(look, str) else look
        for name, value in (("Base Color", linear(color)), ("Roughness", rough), ("Metallic", metal)):
            for link in list(b.inputs[name].links):
                m.node_tree.links.remove(link)
            b.inputs[name].default_value = value
        if isinstance(look, str):
            b.inputs["Emission Color"].default_value = linear(color)
            b.inputs["Emission Strength"].default_value = 1.8  # mais que isso o AgX lava a cor
        o.data = o.data.copy()
        o.data.materials[0] = m


def screen_material(name, film_dir, n):
    """Emissão com o filme de rolagem do site: as telas mostram o site real, nas cores dele."""
    m = bpy.data.materials.new(name)
    nt = m.node_tree
    nt.nodes.clear()
    img = bpy.data.images.load(str(film_dir / "0000.png"))
    img.source = "SEQUENCE"
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    tex.image_user.frame_duration = 144
    tex.image_user.frame_start = 1
    tex.image_user.frame_offset = -1
    tex.image_user.use_auto_refresh = True
    tex.image_user.use_cyclic = False
    emit = nt.nodes.new("ShaderNodeEmission")
    emit.inputs["Strength"].default_value = 1.4
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(tex.outputs["Color"], emit.inputs["Color"])
    nt.links.new(emit.outputs["Emission"], out.inputs["Surface"])
    return m


def box(name, size, loc, mat, rot=(0, 0, 0), bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.scale = (size[0] / 2, size[1] / 2, size[2] / 2)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        mod = o.modifiers.new("bevel", "BEVEL")
        mod.width, mod.segments = bevel, 4
    o.data.materials.append(mat)
    return o


def screen(body, w, h, mat, off):
    bpy.ops.mesh.primitive_plane_add(size=1)
    s = bpy.context.active_object
    s.scale = (w, h, 1)
    s.rotation_euler = (math.radians(90), 0, 0)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    bpy.context.view_layer.update()
    s.matrix_world = body.matrix_world @ Matrix.Translation((0, -off, 0))
    s.data.materials.append(mat)


# --- O cenário ---
ink = material("nanquim", (0.004, 0.004, 0.004, 1), 0.35)
bpy.ops.mesh.primitive_plane_add(size=60)
bpy.context.active_object.data.materials.append(material("mesa", (0.011, 0.010, 0.009, 1), 0.24))
# Parede do fundo, longe, para o feixe ter onde morrer.
bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 9, 0), rotation=(math.radians(90), 0, 0))
bpy.context.active_object.data.materials.append(material("parede", (0.006, 0.006, 0.006, 1), 0.9))

cap_dir = CAP
mon = box("monitor", (1.72, 0.06, 1.1), (-0.15, 0.35, 0.98), ink, bevel=0.012)
screen(mon, 1.66, 1.04, screen_material("site-desktop", cap_dir / "d-film", 144), 0.031)
box("pe", (0.08, 0.08, 0.44), (-0.15, 0.42, 0.22), ink)
box("base", (0.5, 0.32, 0.03), (-0.15, 0.42, 0.015), ink, bevel=0.01)
phone = box("celular", (0.39, 0.03, 0.82), (1.0, -0.95, 0.43), ink, rot=(math.radians(-12), 0, math.radians(-16)), bevel=0.035)
screen(phone, 0.36, 0.78, screen_material("site-celular", cap_dir / "m-film", 144), 0.016)

# Pedestal do modelo principal, com o fio vermelho em volta (a única cor de interface, DESIGN_V1.md §2).
bpy.ops.mesh.primitive_cylinder_add(radius=1.25, depth=0.12, location=(HERO_AT.x, HERO_AT.y, 0.06), vertices=128)
ped = bpy.context.active_object
ped.data.materials.append(material("pedestal", (0.02, 0.018, 0.016, 1), 0.3, 0.4))
m = ped.modifiers.new("bevel", "BEVEL")
m.width, m.segments = 0.02, 4
bpy.ops.mesh.primitive_torus_add(major_radius=1.27, minor_radius=0.008, location=(HERO_AT.x, HERO_AT.y, 0.122), major_segments=160)
bpy.context.active_object.data.materials.append(material("fio", (0.55, 0.016, 0.012, 1), 0.5))
# Fio vermelho que liga o pedestal ao celular (o caso ligado à prova).
curve = bpy.data.curves.new("fio-caso", "CURVE")
curve.dimensions, curve.bevel_depth = "3D", 0.006
sp = curve.splines.new("BEZIER")
sp.bezier_points.add(2)
for p, co in zip(sp.bezier_points, ((HERO_AT.x - 1.2, HERO_AT.y - 0.4, 0.13), (1.8, -1.2, 0.02), (1.05, -1.0, 0.12))):
    p.co = co
    p.handle_left_type = p.handle_right_type = "AUTO"
fio = bpy.data.objects.new("fio-caso", curve)
fio.data.materials.append(bpy.data.materials["fio"])
scene.collection.objects.link(fio)

hero_path, hero_size = cfg["hero"]
hero = place(hero_path, hero_size, (HERO_AT.x, HERO_AT.y, 0.12), yaw=-25)
extras = []
for path, size, (x, y, yaw) in cfg["props"]:
    if path.exists():
        extras.append(place(path, size, (x, y, 0), yaw=yaw))
    else:
        print("sem o extra (ainda não baixado):", path)
for root, preset in zip([hero, *extras], cfg.get("paint", ())):
    paint(root, preset)

# --- A luz: abajur (feixe de papel sobre preto), contorno frio atrás, névoa fina ---
bpy.ops.object.empty_add(location=(HERO_AT.x - 0.4, HERO_AT.y, 0.8))
aim = bpy.context.active_object
bpy.ops.object.light_add(type="SPOT", location=(HERO_AT.x - 3.4, HERO_AT.y - 3.0, 5.4))
spot = bpy.context.active_object
spot.data.energy = 4200
spot.data.spot_size = math.radians(46)
spot.data.spot_blend = 0.5
spot.data.color = (1.0, 0.94, 0.84)
spot.data.shadow_soft_size = 0.25
spot.constraints.new("TRACK_TO").target = aim
bpy.ops.object.light_add(type="AREA", location=(HERO_AT.x + 2.0, HERO_AT.y + 3.4, 3.0))
rim = bpy.context.active_object
rim.data.energy = 600
rim.data.size = 3
rim.data.color = (0.85, 0.9, 1.0)
rim.constraints.new("TRACK_TO").target = aim
bpy.ops.object.light_add(type="AREA", location=(-0.5, -5.0, 2.2))
fill = bpy.context.active_object
fill.data.energy = 90
fill.data.size = 6
fill.constraints.new("TRACK_TO").target = aim
# Feixe próprio do extra principal (a estação 3 da câmera olha para ele).
_, _ps, (_px, _py, _) = cfg["props"][0]
bpy.ops.object.empty_add(location=(_px, _py, _ps * 0.4))
paim = bpy.context.active_object
bpy.ops.object.light_add(type="SPOT", location=(_px - 1.6, _py - 2.2, 3.6 + _ps))
pspot = bpy.context.active_object
pspot.data.energy = 1400 + 900 * _ps
pspot.data.spot_size = math.radians(38)
pspot.data.spot_blend = 0.6
pspot.data.color = (1.0, 0.95, 0.88)
pspot.constraints.new("TRACK_TO").target = paim
world = bpy.data.worlds.new("mundo")
scene.world = world
wn = world.node_tree.nodes
wn["Background"].inputs["Color"].default_value = (0.0015, 0.0015, 0.0015, 1)
vol = wn.new("ShaderNodeVolumePrincipled")
vol.inputs["Density"].default_value = 0.006
world.node_tree.links.new(vol.outputs["Volume"], wn["World Output"].inputs["Volume"])

# --- A câmera: quatro estações, uma por passo do capítulo ---
# (posição da câmera, alvo, lente): 1 a cena inteira · 2 o modelo de perto · 3 o extra com o site ao fundo ·
# 4 o modelo por baixo, heroico, com o fio vermelho até o celular.
H = HERO_AT
# Altura real do modelo principal: a agenda deitada e o carro são baixos, e mirar a 0,9 m mostrava só um canto.
bpy.context.view_layer.update()
_hz = [(o.matrix_world @ Vector(c)).z for o in hero.children_recursive if o.type == "MESH" for c in o.bound_box]
HC = max(0.25, (max(_hz) + 0.12) / 2)  # centro vertical do modelo
_, psize, (px, py, _y) = cfg["props"][0]
P = Vector((px, py, 0))
K = 0.6 + psize * 0.7  # extra grande (rack, braço robótico) pede a câmera mais longe
STATIONS = {
    "w": (((0.9, -6.2, 2.7), (1.0, 0, 0.75), 32), ((H.x - 1.3, H.y - 3.0, HC + 0.6), (H.x, H.y, HC), 50),
          ((P.x + 1.3 * K, P.y - 2.3 * K, 0.4 + psize * 0.45), (P.x, P.y, psize * 0.42), 50),
          ((H.x + 2.4, H.y - 3.2, 0.45), (H.x - 0.3, H.y, HC + 0.1), 32)),
    "t": (((1.2, -8.0, 3.2), (1.3, 0, 0.85), 26), ((H.x - 1.0, H.y - 3.4, HC + 0.5), (H.x, H.y, HC), 40),
          ((P.x + 1.2 * K, P.y - 2.6 * K, 0.4 + psize * 0.45), (P.x, P.y, psize * 0.42), 40),
          ((H.x + 2.0, H.y - 3.6, 0.5), (H.x - 0.2, H.y, HC + 0.2), 26)),
}
bpy.ops.object.empty_add()
target = bpy.context.active_object
bpy.ops.object.camera_add()
cam = bpy.context.active_object
cam.constraints.new("TRACK_TO").target = target
cam.data.dof.use_dof = True
cam.data.dof.focus_object = target
cam.data.dof.aperture_fstop = 3.2
scene.camera = cam


def animate(v, n):
    for o in (cam, target, hero):
        o.animation_data_clear()
    cam.data.animation_data_clear()
    seg = (n - 1) / 3
    for k, (loc, tgt, lens) in enumerate(STATIONS[v]):
        f = round(1 + k * seg)
        cam.location, target.location, cam.data.lens = loc, tgt, lens
        cam.keyframe_insert("location", frame=f)
        target.keyframe_insert("location", frame=f)
        cam.data.keyframe_insert("lens", frame=f)
    # o modelo principal gira devagar o filme inteiro
    base = hero.rotation_euler.z
    hero.keyframe_insert("rotation_euler", frame=1)
    hero.rotation_euler.z = base + math.radians(50)
    hero.keyframe_insert("rotation_euler", frame=n)
    hero.rotation_euler.z = base


if CYCLES:
    scene.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    try:
        prefs.compute_device_type = "HIP"
        prefs.get_devices()
        for d in prefs.devices:
            d.use = d.type == "HIP"
        scene.cycles.device = "GPU" if any(d.use for d in prefs.devices) else "CPU"
    except TypeError:
        scene.cycles.device = "CPU"
    scene.cycles.samples = SAMPLES
    scene.render.use_simplify = True
    scene.cycles.texture_limit_render = "4096"
    scene.cycles.use_denoising = True
    scene.cycles.denoiser = "OPENIMAGEDENOISE"
    scene.cycles.max_bounces = 6
else:
    # Padrão: EEVEE com raytracing. ~10× mais rápido e metade da RAM do Cycles; o PC do Jean não aguentou
    # o Cycles (Linux matou o Blender por falta de memória em 2026-12-16).
    scene.render.engine = "BLENDER_EEVEE"
    scene.eevee.taa_render_samples = SAMPLES
    for prop in ("use_raytracing", "use_shadows", "use_gtao", "use_volumetric_shadows", "use_fast_gi"):
        if hasattr(scene.eevee, prop):
            setattr(scene.eevee, prop, True)
    if hasattr(scene.eevee, "ray_tracing_options"):
        scene.eevee.ray_tracing_options.resolution_scale = "1"
# Retoma de onde parou: quadro já renderizado não é refeito.
scene.render.use_overwrite = False
scene.render.fps = 24
scene.render.image_settings.file_format = "PNG"
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"

def animate_open(v, n):
    """Abertura: o modelo gira 120° e a câmera vem de longe, à esquerda, até perto, à direita.
    No largo o modelo fica à direita (o nome da ficha ocupa a esquerda); em pé, na metade de cima."""
    for o in (cam, target, hero):
        o.animation_data_clear()
    k = 1.0 if v == "w" else 1.35
    for frame, ang, dist, up in ((1, -40, 6.4, 0.9), (n, 25, 3.4, 0.35)):
        a = math.radians(ang)
        cam.location = (H.x + math.sin(a) * dist * k, H.y - math.cos(a) * dist * k, HC + up)
        target.location = (H.x, H.y, HC)
        cam.keyframe_insert("location", frame=frame)
        target.keyframe_insert("location", frame=frame)
    cam.data.lens = 40 if v == "w" else 32
    cam.data.shift_x = -0.18 if v == "w" else 0
    cam.data.shift_y = 0 if v == "w" else -0.14
    base = hero.rotation_euler.z
    hero.keyframe_insert("rotation_euler", frame=1)
    hero.rotation_euler.z = base + math.radians(120)
    hero.keyframe_insert("rotation_euler", frame=n)
    hero.rotation_euler.z = base


if OPEN:
    # Só o modelo e o pedestal: mesa, telas, celular, fio da mesa e extras saem do quadro.
    for o in bpy.data.objects:
        mats = [m.name for m in (o.data.materials if o.type == "MESH" else []) if m]
        if o.name in {"monitor", "pe", "base", "celular", "fio-caso"} or any(m.startswith("site-") for m in mats):
            o.hide_render = True
    for root in extras:
        for o in [root, *root.children_recursive]:
            o.hide_render = True

KIND = "open" if OPEN else "film"
FORMATS = (("w", 1600, 900, 90), ("t", 810, 1440, 70)) if OPEN else (("w", 1600, 900, 150), ("t", 810, 1440, 110))
for v, w, h, n in FORMATS:
    scene.render.resolution_x, scene.render.resolution_y = w, h
    scene.frame_start, scene.frame_end = 1, n
    (animate_open if OPEN else animate)(v, n)
    # o site rola nas telas ao longo do filme inteiro
    for mname in ("site-desktop", "site-celular"):
        node = next(nd for nd in bpy.data.materials[mname].node_tree.nodes if nd.type == "TEX_IMAGE")
        node.image_user.frame_duration = 144
    if STILL:
        for f in (1, round(1 + (n - 1) / 3), round(1 + 2 * (n - 1) / 3), n):
            scene.frame_set(f)
            scene.render.filepath = str(CAP / f"{KIND}-still-{v}-{f}.png")
            bpy.ops.render.render(write_still=True)
        continue
    tmp = CAP / f"{KIND}-{v}"
    scene.render.filepath = str(tmp / "f_")  # sem apagar: os quadros que já existem ficam
    bpy.ops.render.render(animation=True)
    out = ROOT / "public/static/projects" / SLUG / f"{KIND}-{v}"
    shutil.rmtree(out, ignore_errors=True)
    out.mkdir(parents=True)
    for k in range(1, n + 1):
        subprocess.run(["magick", str(tmp / f"f_{k:04d}.png"), "-quality", "66", "-define", "webp:method=6",
                        str(out / f"{k:03d}.webp")], check=True)
