import gsap from 'gsap';
import { ACESFilmicToneMapping, PerspectiveCamera, PMREMGenerator, Scene, WebGLRenderer } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

type Options = {
  canvas: HTMLCanvasElement;
  exposure: number;
  reduced: boolean;
  onFailure: () => void;
  // Enquadra a câmera sempre que o canvas muda de tamanho.
  fit: (camera: PerspectiveCamera) => void;
  // Posiciona a cena, `delta` segundos depois do quadro anterior (0 com menos movimento).
  update: (delta: number) => void;
  onActive?: (active: boolean) => void;
  onDispose: () => void;
};

// Palco 3D das fichas: só desenha na tela e com a aba visível. Com menos movimento, só quando `render` é chamado.
export function createStage({ canvas, exposure, reduced, onFailure, fit, update, onActive, onDispose }: Options) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = exposure;

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, 0.04);
  room.dispose();
  pmrem.dispose();
  scene.environment = environment.texture;
  const camera = new PerspectiveCamera(28, 1, 0.1, 80);
  let visible = false, disposed = false;
  const active = () => visible && !document.hidden && !disposed;

  function draw(delta: number) {
    update(delta);
    renderer.render(scene, camera);
  }
  function tick(_time: number, delta: number) { draw(delta / 1000); }
  function render() { if (active()) draw(0); }
  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    fit(camera);
    camera.updateProjectionMatrix();
    render();
  }
  function sync() {
    if (reduced) return render();
    onActive?.(active());
    if (active()) gsap.ticker.add(tick);
    else gsap.ticker.remove(tick);
  }
  function lost() {
    dispose();
    onFailure();
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    observer.disconnect();
    resizeObserver.disconnect();
    document.removeEventListener('visibilitychange', sync);
    canvas.removeEventListener('webglcontextlost', lost);
    gsap.ticker.remove(tick);
    onDispose();
    environment.dispose();
    renderer.dispose();
  }

  const observer = new IntersectionObserver(([entry]) => {
    if (disposed) return;
    visible = entry.isIntersecting;
    sync();
  });
  const resizeObserver = new ResizeObserver(resize);
  resize();
  resizeObserver.observe(canvas);
  observer.observe(canvas);
  document.addEventListener('visibilitychange', sync);
  canvas.addEventListener('webglcontextlost', lost);
  return { scene, camera, renderer, active, render, dispose };
}
