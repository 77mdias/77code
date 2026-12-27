"""Vídeo de abertura da ficha de cada projeto: mesa de nanquim, monitor e celular passando o filme de rolagem do site.

O mundo é preto e papel (DESIGN_V1.md §1); só as telas têm cor. Os filmes de rolagem saem do
scripts/capture-projects.mjs (design/capturas/projetos/<slug>/{d,m}-film/0000.png ...).

Uso: blender -b --python scripts/make-reels.py -- <slug> [--still] [--dive]
  --dive: em vez do vídeo, quadros do mergulho na tela (largo: monitor, 120; em pé: celular, 90) para a ficha.
  --still: renderiza só o primeiro, o do meio e o último quadro em design/capturas/projetos/<slug>/reel-still-N.png.
Saída: public/static/projects/<slug>/reel.mp4 (720p, H.264) e reel.webp (poster, primeiro quadro).
Testado no Blender 5.3 (EEVEE). Sem semente: a cena é determinística.
"""
import math
import shutil
import subprocess
import sys
from pathlib import Path

import bpy
from mathutils import Matrix

ROOT = Path(__file__).resolve().parent.parent
args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
if not args:
    sys.exit("uso: blender -b --python scripts/make-reels.py -- <slug> [--still]")
SLUG = args[0]
STILL = "--still" in args
SRC = ROOT / "design/capturas/projetos" / SLUG
FRAMES = 144  # 6 s a 24 fps, igual ao filme de rolagem
INK, PAPER, RED = (0.004, 0.004, 0.004, 1), (0.89, 0.86, 0.80, 1), (0.55, 0.016, 0.012, 1)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def material(name, color, rough=0.6, metal=0.0):
    m = bpy.data.materials.new(name)
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = color
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    return m


def screen_material(name, film_dir):
    """Emissão com a sequência de quadros: a tela mostra o site rolando, nas cores do site."""
    m = bpy.data.materials.new(name)
    nt = m.node_tree
    nt.nodes.clear()
    img = bpy.data.images.load(str(film_dir / "0000.png"))
    img.source = "SEQUENCE"
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    tex.image_user.frame_duration = FRAMES
    tex.image_user.frame_start = 1
    tex.image_user.frame_offset = -1  # o arquivo 0000 é o quadro 1
    tex.image_user.use_auto_refresh = True
    emit = nt.nodes.new("ShaderNodeEmission")
    emit.inputs["Strength"].default_value = 1.0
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
        mod.width = bevel
        mod.segments = 4
    o.data.materials.append(mat)
    return o


def screen(name, w, h, body, mat, z_off):
    """Plano da tela um pouco à frente da carcaça, na mesma inclinação."""
    bpy.ops.mesh.primitive_plane_add(size=1)
    s = bpy.context.active_object
    s.name = name
    s.scale = (w, h, 1)
    s.rotation_euler = (math.radians(90), 0, 0)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    bpy.context.view_layer.update()
    s.matrix_world = body.matrix_world @ Matrix.Translation((0, -z_off, 0))
    s.data.materials.append(mat)
    return s


def print_material(name, path):
    """Foto impressa em preto e branco: o print do site vira prova de papel (o mundo é nanquim)."""
    m = material(name, PAPER, rough=0.9)
    nt = m.node_tree
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(str(path))
    tex.extension = "CLIP"
    bw = nt.nodes.new("ShaderNodeRGBToBW")
    # Moldura de papel: a imagem ocupa o centro da folha, um pouco menor que ela.
    coord = nt.nodes.new("ShaderNodeTexCoord")
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Location"].default_value = (-0.03, -0.03, 0)
    mapping.inputs["Scale"].default_value = (1.06, 1.06, 1)
    nt.links.new(coord.outputs["UV"], mapping.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], tex.inputs["Vector"])
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.inputs["A"].default_value = PAPER
    nt.links.new(tex.outputs["Alpha"], mix.inputs["Factor"])
    gamma = nt.nodes.new("ShaderNodeGamma")  # escurece os meios-tons: print de site claro não some no papel
    gamma.inputs["Gamma"].default_value = 2.2
    nt.links.new(bw.outputs["Val"], gamma.inputs["Color"])
    nt.links.new(gamma.outputs["Color"], mix.inputs["B"])
    nt.links.new(tex.outputs["Color"], bw.inputs["Color"])
    nt.links.new(mix.outputs["Result"], nt.nodes["Principled BSDF"].inputs["Base Color"])
    return m


ink = material("nanquim", INK, rough=0.35)
desk = material("mesa", (0.012, 0.011, 0.010, 1), rough=0.28)
red = material("fio", RED, rough=0.5)

# Mesa: um plano grande e escuro que pega o reflexo das telas.
bpy.ops.mesh.primitive_plane_add(size=30)
bpy.context.active_object.data.materials.append(desk)

# Monitor 16:10 num pé.
mon = box("monitor", (1.72, 0.06, 1.1), (-0.15, 0.35, 0.98), ink, bevel=0.012)
screen("tela-monitor", 1.66, 1.04, mon, screen_material("site-desktop", SRC / "d-film"), 0.031)
box("pe", (0.08, 0.08, 0.44), (-0.15, 0.42, 0.22), ink)
box("base", (0.5, 0.32, 0.03), (-0.15, 0.42, 0.015), ink, bevel=0.01)

# Celular em pé, inclinado para trás, à direita e na frente do monitor.
phone = box("celular", (0.39, 0.03, 0.82), (1.0, -0.95, 0.43), ink, rot=(math.radians(-12), 0, math.radians(-16)), bevel=0.035)
screen("tela-celular", 0.36, 0.78, phone, screen_material("site-celular", SRC / "m-film"), 0.016)

# Provas do caso: prints do site em nanquim (cinza) na mesa, e o fio vermelho que liga a prova ao celular.
desk_shots = sorted(SRC.glob("d-[0-9][0-9].png"))
phone_shots = sorted(SRC.glob("m-[0-9][0-9].png"))
prints = ((desk_shots[len(desk_shots) // 4], (0.8, 0.5), (-1.15, -1.0, 8)),
          (phone_shots[len(phone_shots) // 3], (0.36, 0.78), (-0.6, -1.35, -6)),
          (desk_shots[len(desk_shots) // 2], (0.8, 0.5), (0.05, -1.5, 12)))
for i, (img, (w, h), (x, y, r)) in enumerate(prints):
    box(f"prova-{i}", (w + 0.05, h + 0.05, 0.004), (x, y, 0.002 + i * 0.004), print_material(f"prova-{i}", img),
        rot=(0, 0, math.radians(r)))
curve = bpy.data.curves.new("fio", "CURVE")
curve.dimensions = "3D"
curve.bevel_depth = 0.006
spline = curve.splines.new("BEZIER")
spline.bezier_points.add(2)
for p, co in zip(spline.bezier_points, ((-1.0, -1.05, 0.012), (0.1, -1.35, 0.02), (0.92, -1.02, 0.12))):
    p.co = co
    p.handle_left_type = p.handle_right_type = "AUTO"
fio = bpy.data.objects.new("fio", curve)
fio.data.materials.append(red)
scene.collection.objects.link(fio)

# Luz: um feixe de abajur da esquerda (papel sobre preto) e um contorno frio atrás.
bpy.ops.object.light_add(type="SPOT", location=(-2.6, -2.2, 3.4))
spot = bpy.context.active_object
spot.data.energy = 2600
spot.data.spot_size = math.radians(48)
spot.data.spot_blend = 0.5
spot.data.color = (1.0, 0.95, 0.86)
spot.data.shadow_soft_size = 0.15
look = spot.constraints.new("TRACK_TO")
bpy.ops.object.empty_add(location=(-0.2, -0.9, 0.3))
look.target = bpy.context.active_object
bpy.ops.object.light_add(type="AREA", location=(0.4, 2.2, 2.6))
rim = bpy.context.active_object
rim.data.energy = 120
rim.data.size = 3
rim.rotation_euler = (math.radians(-120), 0, 0)

# Mundo quase preto com névoa fina: o feixe aparece no ar.
world = bpy.data.worlds.new("mundo")
scene.world = world
wn = world.node_tree.nodes
wn["Background"].inputs["Color"].default_value = (0.002, 0.002, 0.002, 1)
vol = wn.new("ShaderNodeVolumePrincipled")
vol.inputs["Density"].default_value = 0.006
world.node_tree.links.new(vol.outputs["Volume"], wn["World Output"].inputs["Volume"])

# Câmera: aproxima devagar e gira um pouco em volta do monitor.
bpy.ops.object.empty_add(location=(0.2, 0.0, 0.95))
target = bpy.context.active_object
bpy.ops.object.camera_add()
cam = bpy.context.active_object
cam.data.lens = 34
cam.data.dof.use_dof = True
cam.data.dof.focus_object = target
cam.data.dof.aperture_fstop = 2.8
track = cam.constraints.new("TRACK_TO")
track.target = target
scene.camera = cam
for frame, loc, tgt in ((1, (1.9, -5.2, 1.5), (0.2, -0.3, 0.72)), (FRAMES, (0.5, -4.1, 1.32), (0.1, -0.2, 0.92))):
    cam.location = loc
    target.location = tgt
    cam.keyframe_insert("location", frame=frame)
    target.keyframe_insert("location", frame=frame)

scene.render.engine = "BLENDER_EEVEE"
scene.render.fps = 24
scene.frame_start, scene.frame_end = 1, FRAMES
scene.render.resolution_x, scene.render.resolution_y = 1280, 720
scene.render.image_settings.file_format = "PNG"
scene.view_settings.view_transform = "Standard"  # as telas com as cores reais dos sites
scene.eevee.taa_render_samples = 32
for prop in ("use_raytracing", "use_shadows", "use_gtao", "use_volumetric_shadows"):
    if hasattr(scene.eevee, prop):
        setattr(scene.eevee, prop, True)

# Quadro do filme de rolagem em que o mergulho termina (largo, em pé): longe de preço e de número de exemplo.
DIVE_END = {"autogiro": (45, 45), "lene-studio-beauty": (45, 45), "gseven": (8, 8)}

if "--dive" in args:
    # Mergulho para a ficha contada na rolagem: a câmera sai da mesa e entra na tela (monitor no largo,
    # celular em pé). Quadros .webp que a rolagem passa um a um (public/static/projects/<slug>/dive-w|dive-t).
    from mathutils import Vector
    cam.animation_data_clear()
    target.animation_data_clear()
    bpy.context.view_layer.update()
    variants = (("w", mon, 1280, 720, 120, 1.42), ("t", phone, 720, 1280, 90, 0.78))
    for v, body, w, h, n, dist in variants:
        scene.render.resolution_x, scene.render.resolution_y = w, h
        scene.frame_end = n
        cam.data.lens = 34 if v == "w" else 30
        end = body.matrix_world @ Vector((0, -dist, 0))
        start = (1.9, -5.2, 1.5) if v == "w" else (2.2, -4.6, 1.4)
        for frame, loc, tgt in ((1, start, (0.2, -0.3, 0.72)), (n, tuple(end), tuple(body.matrix_world.translation))):
            cam.location, target.location = loc, tgt
            cam.keyframe_insert("location", frame=frame)
            target.keyframe_insert("location", frame=frame)
        cam.data.dof.aperture_fstop = 4.0
        # A tela começa parada no topo do site e só rola no fim do mergulho: a câmera chega no começo
        # da página (assinatura no largo, hero no celular), nunca na faixa de preços que vem logo abaixo.
        for m in ("site-desktop", "site-celular"):
            next(nd for nd in bpy.data.materials[m].node_tree.nodes if nd.type == "TEX_IMAGE").image_user.frame_offset = -1 - (n - DIVE_END.get(SLUG, (45, 8))[0 if v == "w" else 1])
        out_png = SRC / f"dive-{v}"
        shutil.rmtree(out_png, ignore_errors=True)
        if STILL:
            for f in (1, n // 2, n):
                scene.frame_set(f)
                scene.render.filepath = str(SRC / f"dive-still-{v}-{f}.png")
                bpy.ops.render.render(write_still=True)
            continue
        scene.render.filepath = str(out_png / "f_")
        bpy.ops.render.render(animation=True)
        out = ROOT / "public/static/projects" / SLUG / f"dive-{v}"
        shutil.rmtree(out, ignore_errors=True)
        out.mkdir(parents=True)
        for k in range(1, n + 1):
            subprocess.run(["magick", str(out_png / f"f_{k:04d}.png"), "-quality", "66", "-define", "webp:method=6",
                            str(out / f"{k:03d}.webp")], check=True)
    sys.exit(0)

if STILL:
    for f in (1, FRAMES // 2, FRAMES):
        scene.frame_set(f)
        scene.render.filepath = str(SRC / f"reel-still-{f}.png")
        bpy.ops.render.render(write_still=True)
    sys.exit(0)

frames = SRC / "reel"
shutil.rmtree(frames, ignore_errors=True)  # quadros de uma renderização mais longa não entram no vídeo
scene.render.filepath = str(frames / "f_")
bpy.ops.render.render(animation=True)

out = ROOT / "public/static/projects" / SLUG
out.mkdir(parents=True, exist_ok=True)
subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-framerate", "24", "-i", str(frames / "f_%04d.png"),
                "-an", "-c:v", "libx264", "-preset", "slow", "-crf", "27", "-pix_fmt", "yuv420p",
                "-movflags", "+faststart", str(out / "reel.mp4")], check=True)
subprocess.run(["magick", str(frames / "f_0001.png"), "-quality", "80", str(out / "reel.webp")], check=True)
