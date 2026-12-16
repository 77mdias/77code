// Abertura 3D genérica da ficha contada na rolagem: o modelo do projeto (versão leve do original da Meshy,
// scripts/make-web-model.py) sob o feixe do abajur, sobre um disco de nanquim com o fio vermelho.
// A rolagem gira o modelo e aproxima a câmera; o ponteiro inclina de leve.
import {
  ACESFilmicToneMapping, Box3, CircleGeometry, Group, Mesh, MeshStandardMaterial, PerspectiveCamera, PMREMGenerator,
  PointLight, RingGeometry, Scene, SpotLight, Vector3, WebGLRenderer, type Material, type Object3D,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { Stage } from './nails3d.ts';

export async function startModel(canvas: HTMLCanvasElement, src: string): Promise<Stage> {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.35; // pouca luz ambiente: quem ilumina é o feixe
  const camera = new PerspectiveCamera(30, 1, 0.05, 100);
  const spot = new SpotLight(0xfff1dc, 420, 30, 0.55, 0.6, 1.2);
  spot.position.set(-3.5, 6, 4.5);
  const rim = new PointLight(0xd8e4ff, 30, 0, 2);
  rim.position.set(3, 2.5, -3);
  scene.add(spot, spot.target, rim);

  let gltf;
  try {
    gltf = await new GLTFLoader().loadAsync(src);
  } catch (err) {
    env.dispose(); pmrem.dispose(); renderer.dispose();
    throw err;
  }
  // Normaliza: maior medida = 2, base no chão, centro no eixo.
  const model: Object3D = gltf.scene;
  const box = new Box3().setFromObject(model);
  const size = box.getSize(new Vector3());
  const k = 2 / Math.max(size.x, size.y, size.z);
  model.scale.setScalar(k);
  const c = box.getCenter(new Vector3());
  model.position.set(-c.x * k, -box.min.y * k, -c.z * k);
  const turn = new Group();
  turn.add(model);
  scene.add(turn);
  const h = size.y * k;
  spot.target.position.set(0, h * 0.5, 0);

  const disc = new Mesh(new CircleGeometry(1.7, 96), new MeshStandardMaterial({ color: 0x141210, roughness: 0.35, metalness: 0.3 }));
  disc.rotation.x = -Math.PI / 2;
  const ring = new Mesh(new RingGeometry(1.7, 1.72, 128), new MeshStandardMaterial({ color: 0xc4231c, roughness: 0.5 }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.002;
  scene.add(disc, ring);

  let p = 0;
  let wide = true;
  let px = 0;
  let py = 0;
  let ax = 0;
  let ay = 0;
  const frame = (t: number) => {
    ax += (px - ax) * 0.06;
    ay += (py - ay) * 0.06;
    turn.rotation.y = -0.5 + p * Math.PI * 1.1 + Math.sin(t * 0.4) * 0.04 + ax * 0.25;
    turn.position.x = wide ? 1.1 - p * 0.6 : 0;
    const dist = (wide ? 6.2 : 8) - p * 2.2;
    camera.position.set(Math.sin(-0.35 + p * 0.3) * dist * 0.25, h * 0.55 + 1.4 - p * 0.8 - ay * 0.3, dist);
    camera.lookAt(turn.position.x * 0.6, h * 0.5, 0);
    renderer.render(scene, camera);
  };

  let visible = true;
  let raf = 0;
  const loop = (ms: number) => { raf = requestAnimationFrame(loop); if (visible && !document.hidden) frame(ms / 1000); };
  raf = requestAnimationFrame(loop);
  const fit = () => {
    const w = canvas.clientWidth;
    const hh = canvas.clientHeight;
    if (!w || !hh) return;
    renderer.setSize(w, hh, false);
    camera.aspect = w / hh;
    wide = camera.aspect > 1;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(fit);
  ro.observe(canvas);
  fit();
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
  io.observe(canvas);
  const onMove = (e: PointerEvent) => { px = (e.clientX / innerWidth) * 2 - 1; py = (e.clientY / innerHeight) * 2 - 1; };
  if (matchMedia('(pointer: fine)').matches) addEventListener('pointermove', onMove, { passive: true });

  return {
    progress: (v) => { p = v; },
    destroy() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      removeEventListener('pointermove', onMove);
      scene.traverse((o) => {
        const m = o as Mesh;
        if (m.isMesh) {
          m.geometry.dispose();
          (Array.isArray(m.material) ? m.material : [m.material]).forEach((x: Material) => {
            Object.values(x).forEach((v) => (v as { isTexture?: boolean; dispose?: () => void })?.isTexture && (v as { dispose: () => void }).dispose());
            x.dispose();
          });
        }
      });
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
