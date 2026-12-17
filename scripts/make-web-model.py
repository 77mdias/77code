"""Versão leve de um modelo da Meshy para o navegador (cena de abertura em Three.js da ficha).

O original (geometria Ultra, textura 8K, centenas de MB) fica em design/meshy/<slug>/ e serve ao Blender; o site
recebe a malha reduzida no Decimate (normais pesadas pela área, sem quebrar as quinas) e as texturas em 2048 px.
Uso: blender -b --python scripts/make-web-model.py -- <slug> [triangulos=60000] [--render]
Saída: public/static/projects/<slug>/model.glb
  --render: versão para os filmes do Blender (600 mil triângulos, textura 4K) em design/meshy/<slug>/render.glb.
    Reduzir a malha Ultra pede ~6 GB de RAM: feito uma vez aqui, e não a cada filme (o Linux matava o Blender).
"""
import sys
from pathlib import Path

import bpy

ROOT = Path(__file__).resolve().parent.parent
args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
if not args:
    sys.exit("uso: blender -b --python scripts/make-web-model.py -- <slug> [triangulos]")
SLUG = args[0]
RENDER = "--render" in args
nums = [a for a in args[1:] if a.isdigit()]
TARGET = int(nums[0]) if nums else (600_000 if RENDER else 60_000)
TEX = 4096 if RENDER else 2048

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(ROOT / "design/meshy" / SLUG / "model.glb"))
for obj in [o for o in bpy.context.scene.objects if o.type == "MESH"]:
    bpy.context.view_layer.objects.active = obj
    tris = sum(len(p.vertices) - 2 for p in obj.data.polygons)
    if tris > TARGET:
        mod = obj.modifiers.new("reduzir", "DECIMATE")
        mod.ratio = TARGET / tris
        bpy.ops.object.modifier_apply(modifier=mod.name)
    wn = obj.modifiers.new("normais", "WEIGHTED_NORMAL")
    wn.mode, wn.weight, wn.keep_sharp = "FACE_AREA", 100, False
    bpy.ops.object.modifier_apply(modifier=wn.name)
for img in bpy.data.images:
    if img.size[0] > TEX:
        img.scale(TEX, round(TEX * img.size[1] / img.size[0]))
out = (ROOT / "design/meshy" / SLUG / "render.glb") if RENDER else (ROOT / "public/static/projects" / SLUG / "model.glb")
out.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(out), export_format="GLB", export_image_format="WEBP",
                          export_image_quality=92 if RENDER else 82, export_apply=True)
print("saida", out, out.stat().st_size)
