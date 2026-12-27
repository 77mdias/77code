// Versão leve do controle do GSeven para o palco interativo da ficha (src/scenes/controllerScene.ts).
// O original (440 mil triângulos, compactado em meshopt) e as bibliotecas vêm do projeto gseven-phoenix, vizinho deste.
// Sai sem meshopt de propósito: o descompactador é WebAssembly, e a CSP do site não libera.
// Uso: node scripts/make-controller.mjs  → public/static/projects/gseven/controller.glb
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { join } from 'node:path';

const SITE = join(homedir(), 'projects/gseven/gseven-phoenix');
const require = createRequire(join(SITE, 'package.json'));
const { NodeIO } = require('@gltf-transform/core');
const { ALL_EXTENSIONS } = require('@gltf-transform/extensions');
const { compactPrimitive, dequantize, prune, quantize } = require('@gltf-transform/functions');
const { MeshoptDecoder, MeshoptSimplifier } = require('meshoptimizer');
await Promise.all([MeshoptDecoder.ready, MeshoptSimplifier.ready]);

// Desvio máximo, em fração do tamanho da peça. As da frente fazem o contorno e o reflexo: pedem malha mais fina.
const error = (name) => (/^(FrontShell|Grip)/.test(name) ? 0.0012 : /^(CenterPlate|Bumper|Trigger(Left|Right))/.test(name) ? 0.002
  : /^Stick/.test(name) ? 0.012 : 0.005);
const OUT = join(import.meta.dirname, '../public/static/projects/gseven/controller.glb');

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(join(SITE, 'public/models/phoenix.glb'));
await doc.transform(dequantize({ pattern: /^(POSITION|NORMAL)$/ }));
const root = doc.getRoot();
root.listNodes().find((n) => n.getName() === 'Branding').dispose(); // gravação de nome: só o configurador usa

let triangles = 0;
for (const mesh of root.listMeshes()) {
  for (const primitive of mesh.listPrimitives()) {
    primitive.setAttribute('TEXCOORD_0', null);
    const indices = primitive.getIndices();
    const [simple] = MeshoptSimplifier.simplifyWithAttributes(
      new Uint32Array(indices.getArray()), primitive.getAttribute('POSITION').getArray(), 3,
      primitive.getAttribute('NORMAL').getArray(), 3, [1, 1, 1], null, 0, error(mesh.getName()),
    );
    indices.setArray(simple);
    compactPrimitive(primitive);
    triangles += simple.length / 3;
  }
}
root.listExtensionsUsed().find((e) => e.extensionName === 'EXT_meshopt_compression').dispose();
await doc.transform(prune({ keepAttributes: true }), quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeGeneric: 8 }));
await io.write(OUT, doc);
console.log(`${Math.round(triangles)} triângulos → ${OUT}`);
