// Abertura 3D da ficha da Ana Julia: as cinco unhas do site dela (malha procedural) em leque e o vidro de
// esmalte gerado na Meshy. A rolagem abre o leque, aproxima a câmera e "pinta" as unhas de outra cor,
// da cutícula à ponta. Adaptado do hero3d.js do próprio projeto (~/projects/ana-julia-nail-design).
import {
  ACESFilmicToneMapping, Color, DoubleSide, Group, Mesh, MeshPhysicalMaterial, Object3D, PerspectiveCamera,
  PMREMGenerator, PointLight, Scene, SpotLight, WebGLRenderer, type BufferGeometry,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const COLORS = ['#5A0E1F', '#F2A9C0', '#DDAE97', '#141012'].map((c) => new Color(c)); // vinho, rosa, nude, preto
const SIZES = [0.8, 0.94, 1, 0.94, 0.84];
const RADIUS = 6.2;

type Uniforms = { uFrom: { value: Color }; uTo: { value: Color }; uPaint: { value: number } };

function gel(): { material: MeshPhysicalMaterial; u: Uniforms } {
  const material = new MeshPhysicalMaterial({
    roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 0.8, side: DoubleSide,
  });
  material.defines = { ...material.defines, USE_UV: '' };
  const u: Uniforms = { uFrom: { value: COLORS[0].clone() }, uTo: { value: COLORS[1].clone() }, uPaint: { value: 0 } };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uFrom;\nuniform vec3 uTo;\nuniform float uPaint;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float v = 1.0 - vUv.y; // o glTF inverte o V: 0 = cutícula, 1 = ponta
        float front = smoothstep(uPaint - 0.1, uPaint, v + 0.035 * sin(vUv.x * 14.0));
        diffuseColor.rgb = mix(uTo, uFrom, front);`);
  };
  return { material, u };
}

export type Stage = { progress(p: number): void; destroy(): void };

export async function startNails(canvas: HTMLCanvasElement, models: { nail: string; bottle: string }): Promise<Stage> {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.9;
  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = env.texture;
  const camera = new PerspectiveCamera(28, 1, 0.1, 80);
  // Feixe de abajur de cima (o mundo da ficha é nanquim; a luz é papel sobre preto) e um reflexo móvel.
  const spot = new SpotLight(0xfff1dc, 260, 40, 0.5, 0.6, 1.4);
  spot.position.set(-6, 10, 8);
  scene.add(spot, spot.target);
  const glint = new PointLight(0xffffff, 60, 0, 2);
  scene.add(glint);

  const loader = new GLTFLoader();
  let nailGltf, bottleGltf;
  try {
    [nailGltf, bottleGltf] = await Promise.all([loader.loadAsync(models.nail), loader.loadAsync(models.bottle)]);
  } catch (err) {
    env.dispose(); pmrem.dispose(); renderer.dispose();
    throw err;
  }
  const geo = (nailGltf.scene.getObjectByProperty('isMesh', true) as Mesh).geometry as BufferGeometry;
  geo.rotateX(Math.PI / 2); // comprimento para cima, face da unha para a câmera

  const fan = new Group();
  scene.add(fan);
  const nails = SIZES.map((s) => {
    const { material, u } = gel();
    const mesh = new Mesh(geo, material);
    mesh.scale.setScalar(s * 1.25);
    const pivot = new Group();
    pivot.add(mesh);
    fan.add(pivot);
    return { pivot, u, material };
  });

  // Vidro de esmalte: escala pela caixa, para qualquer tamanho que a Meshy tenha exportado.
  const bottle: Object3D = bottleGltf.scene;
  bottle.updateMatrixWorld(true);
  let maxY = 0;
  bottle.traverse((o) => {
    if ((o as Mesh).isMesh) {
      const g = (o as Mesh).geometry;
      g.computeBoundingBox();
      maxY = Math.max(maxY, g.boundingBox!.max.y - g.boundingBox!.min.y);
    }
  });
  const holder = new Group();
  holder.add(bottle);
  holder.scale.setScalar(4.2 / (maxY || 1));
  scene.add(holder);

  let p = 0;
  let wide = true;
  const frame = (t: number) => {
    // Três trechos: leque abre (0–0,4), cor nova pinta (0,3–0,9), câmera chega perto (0–1).
    const open = Math.min(1, p / 0.4);
    const paint = Math.min(3, Math.max(0, (p - 0.3) / 0.2)); // 0..3: vinho → rosa → nude → preto
    const step = Math.min(2, Math.floor(paint));
    const local = Math.min(1, paint - step);
    fan.rotation.set(-0.15 - p * 0.25, (wide ? -0.35 : 0) + p * 0.55, -0.06 + p * 0.08);
    fan.position.set(wide ? 3.6 : 0, (wide ? 0.4 : 1.8) - p * 0.4, 0);
    const spread = 0.12 + open * 0.2;
    nails.forEach(({ pivot, u }, i) => {
      const a = (i - 2) * spread;
      pivot.position.set(Math.sin(a) * RADIUS, Math.cos(a) * RADIUS - RADIUS - 1.35 + Math.sin(t * 0.9 + i * 1.1) * 0.06, 0);
      pivot.rotation.set(-0.22 + Math.sin(t * 0.8 + i) * 0.05, Math.sin(t * 0.6 + i * 1.7) * 0.12, -a);
      u.uFrom.value.copy(COLORS[step]);
      u.uTo.value.copy(COLORS[step + 1]);
      // cada unha pinta um pouco depois da vizinha
      u.uPaint.value = -0.15 + Math.min(1, Math.max(0, local * 1.4 - i * 0.08)) * 1.4;
    });
    // o vidro fica atrás e à direita do leque, longe do nome (que ocupa o canto de baixo à esquerda)
    holder.position.set(wide ? camera.aspect * 4.2 - p * 0.8 : 3.4, wide ? -3.4 : 5.2, -4 + p * 1.5);
    holder.rotation.set(0.1, t * 0.25 + p * 3, 0.08);
    glint.position.set(Math.sin(t * 0.5) * 6, 3, 7);
    camera.position.set(0, 0.2, (wide ? 18 : 22) - p * 3.5);
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  };

  let visible = true;
  let raf = 0;
  const loop = (ms: number) => { raf = requestAnimationFrame(loop); if (visible && !document.hidden) frame(ms / 1000); };
  raf = requestAnimationFrame(loop);
  const fit = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    wide = camera.aspect > 1;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(fit);
  ro.observe(canvas);
  fit();
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
  io.observe(canvas);

  return {
    progress: (v) => { p = v; },
    destroy() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      nails.forEach(({ material }) => material.dispose());
      geo.dispose();
      bottle.traverse((o) => {
        const m = o as Mesh;
        if (m.isMesh) { m.geometry.dispose(); (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.dispose()); }
      });
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
