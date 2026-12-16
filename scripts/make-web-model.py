"""Versão leve de um modelo da Meshy para o navegador (cena de abertura em Three.js da ficha).

O original (geometria Ultra, textura 8K, centenas de MB) fica em design/meshy/<slug>/ e serve ao Blender; o site
recebe a malha reduzida no Decimate (normais pesadas pela área, sem quebrar as quinas) e as texturas em 2048 px.
Uso: blender -b --python scripts/make-web-model.py -- <slug> [triangulos=60000]
Saída: public/static/projects/<slug>/model.glb
"""
import sys
from pathlib import Path

import bpy

ROOT = Path(__file__).resolve().parent.parent
args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
if not args:
    sys.exit("uso: blender -b --python scripts/make-web-model.py -- <slug> [triangulos]")
SLUG = args[0]
TARGET = int(args[1]) if len(args) > 1 else 60_000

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
    if img.size[0] > 2048:
        img.scale(2048, round(2048 * img.size[1] / img.size[0]))
out = ROOT / "public/static/projects" / SLUG / "model.glb"
out.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(out), export_format="GLB", export_image_format="WEBP",
                          export_image_quality=82, export_apply=True)
print("saida", out, out.stat().st_size)
