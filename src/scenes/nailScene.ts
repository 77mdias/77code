import gsap from 'gsap';
import { Color, DoubleSide, Group, Mesh, MeshPhysicalMaterial, PointLight } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createStage } from './stage.ts';

const sizes = [0.8, 0.94, 1, 0.94, 0.84];
const radius = 6.2;

function gel(initial: string) {
  const material = new MeshPhysicalMaterial({
    roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 0.8, side: DoubleSide,
  });
  material.defines = { ...material.defines, USE_UV: '' };
  const uniforms = {
    uFrom: { value: new Color(initial) },
    uTo: { value: new Color(initial) },
    uStroke: { value: 1.25 },
  };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform vec3 uFrom;
        uniform vec3 uTo;
        uniform float uStroke;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float v = 1.0 - vUv.y;
        float edge = smoothstep(uStroke - 0.1, uStroke, v + 0.035 * sin(vUv.x * 14.0));
        diffuseColor.rgb = mix(uTo, uFrom, edge);`);
  };
  return { material, uniforms };
}

export async function createNailScene(
  canvas: HTMLCanvasElement, initial: string, reduced: boolean, onFailure: () => void,
) {
  const model = await new GLTFLoader().loadAsync('/static/projects/ana-julia-nail-design/nail.glb');
  const nail = model.scene.getObjectByProperty('isMesh', true);
  if (!(nail instanceof Mesh)) throw new Error('Missing nail mesh');
  const geometry = nail.geometry.rotateX(Math.PI / 2);
  nail.material.dispose();

  const light = new PointLight(0xffffff, 90, 0, 2);
  const fan = new Group();
  const nails = sizes.map((size) => {
    const { material, uniforms } = gel(initial);
    const mesh = new Mesh(geometry, material);
    mesh.scale.setScalar(size * 1.25);
    fan.add(mesh);
    return { mesh, ...uniforms };
  });

  let x = 0, y = 0, targetX = 0, targetY = 0, elapsed = 0;
  let disposed = false;
  let brush: gsap.core.Tween | undefined;
  function update(delta: number) {
    const damping = 1 - Math.pow(0.94, delta * 60);
    x += (targetX - x) * damping;
    y += (targetY - y) * damping;
    elapsed += delta;
    fan.rotation.set(-y * 0.16, x * 0.32, 0);
    light.position.set(x * 7, 2 - y * 4, 6);
    nails.forEach(({ mesh }, i) => {
      const angle = (i - 2) * 0.235;
      mesh.position.set(Math.sin(angle) * radius,
        Math.cos(angle) * radius - radius - 1.35 + Math.sin(elapsed * 0.9 + i * 1.1) * 0.07, 0);
      mesh.rotation.set(-0.22 + Math.sin(elapsed * 0.8 + i) * 0.05, Math.sin(elapsed * 0.6 + i * 1.7) * 0.13, -angle);
    });
  }

  const panel = canvas.closest('section') ?? canvas;
  function move(event: PointerEvent) {
    if (event.pointerType === 'touch') return;
    const rect = panel.getBoundingClientRect();
    targetX = (event.clientX - rect.left) / rect.width * 2 - 1;
    targetY = (event.clientY - rect.top) / rect.height * 2 - 1;
  }
  function reset() { targetX = targetY = 0; }

  const stage = createStage({
    canvas, reduced, onFailure, update, exposure: 0.9,
    fit: (camera) => camera.position.set(0, -0.32, 11.8 * Math.max(1, 1.6 / camera.aspect)),
    onActive: (active) => brush?.paused(!active),
    onDispose: () => {
      disposed = true;
      panel.removeEventListener('pointermove', move);
      panel.removeEventListener('pointerleave', reset);
      brush?.kill();
      nails.forEach(({ mesh }) => mesh.material.dispose());
      geometry.dispose();
    },
  });
  stage.scene.add(light, fan);
  if (!reduced) {
    panel.addEventListener('pointermove', move);
    panel.addEventListener('pointerleave', reset);
  }

  function paint(hex: string) {
    if (disposed) return;
    brush?.kill();
    nails.forEach(({ uFrom, uTo, uStroke }) => {
      uFrom.value.copy(uTo.value);
      uTo.value.set(hex);
      uStroke.value = reduced ? 1.25 : -0.15;
    });
    if (reduced) return stage.render();
    brush = gsap.to(nails.map(({ uStroke }) => uStroke), {
      value: 1.25, duration: 0.9, stagger: 0.07, ease: 'power2.inOut', paused: !stage.active(),
    });
  }
  return { paint, dispose: stage.dispose };
}
