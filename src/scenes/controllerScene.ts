import gsap from 'gsap';
import { Color, DirectionalLight, Group, MathUtils, Mesh, MeshPhysicalMaterial, NeutralToneMapping, Raycaster, Vector2, Vector3, type Object3D } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { Finish } from './ControllerStudio.tsx';
import { createStage } from './stage.ts';

// Peças, vista desmontada, cursos e acabamentos copiados do próprio site (src/product e src/three/phoenix.ts do gseven-phoenix).
// Peça → [ordem de saída, x, y, z em mm, giro x, y, z em graus]. Só o lado esquerdo das que têm par espelhado.
type Path = [order: number, x: number, y: number, z: number, rx?: number, ry?: number, rz?: number];
const mirrored: Record<string, Path> = {
  LEDLeft: [0.24, -15, -5, 36],
  BumperLeft: [0.3, -14, 34, 14, -8, 0, 10],
  TriggerLeft: [0.34, -20, 28, -34, 16, 0, 8],
  TriggerPadLeft: [0.34, -20, 28, -34, 16, 0, 8],
  GripLeft: [0.32, -40, -12, -10, 0, -12],
  PaddleUpperLeft: [0.22, -14, -4, -74, 0, 14],
  PaddleLowerLeft: [0.2, -14, -14, -82, 0, 14],
  RearButtonLeft: [0.26, -6, 0, -62],
};
export const PARTS: Record<string, Path> = {
  PhoenixEmblem: [0, 0, 3, 86.6], PhoenixButton: [0, 0, 3, 86], PhoenixRing: [0.03, 0, 2, 62, 0, 0, 40],
  StickLeft: [0.06, -14, 11, 78, 14, -12, 60], NeckLeft: [0.08, -12, 9, 62, 14, -12], RingLeft: [0.12, -10, 7, 44, 0, 0, 30],
  StickRight: [0.09, 7, -13, 78, -12, 12, 60], NeckRight: [0.11, 6, -11, 62, -12, 12], RingRight: [0.14, 5, -9, 44, 0, 0, 30],
  DPad: [0.1, -6, -7, 58, 10, 12], DPadTicks: [0.26, 0, 0, 28],
  ButtonY: [0.13, 5, 9, 62, -10], GlyphY: [0.13, 5, 9, 62, -10],
  ButtonB: [0.15, 12, 1, 57, 0, 12], GlyphB: [0.15, 12, 1, 57, 0, 12],
  ButtonX: [0.16, -2, 0, 57, 0, -12], GlyphX: [0.16, -2, 0, 57, 0, -12],
  ButtonA: [0.17, 5, -8, 52, 10], GlyphA: [0.17, 5, -8, 52, 10],
  ButtonView: [0.18, -3, 1, 53], GlyphView: [0.18, -3, 1, 53], ButtonMenu: [0.18, 3, 1, 53], GlyphMenu: [0.18, 3, 1, 53],
  CenterPlate: [0.2, 0, 26, 40, -12], SyncButton: [0.17, -5, 44, 42, -12], UsbPort: [0.18, 0, 45, 26, -12], BottomTab: [0.22, 0, -13, 38, 14],
  FrontShell: [0.26, 0, 0, 28], Chassis: [0.4, 0, 0, 0], RearShell: [0.36, 0, 0, -40],
  Screw1: [0.3, 0, 0, -66, 0, 0, 200], Screw2: [0.32, 0, 0, -66, 0, 0, 200], Screw3: [0.34, 0, 0, -66, 0, 0, 200],
  Screw4: [0.36, 0, 0, -66, 0, 0, 200], Screw5: [0.34, 0, 0, -66, 0, 0, 200], Screw6: [0.36, 0, 0, -66, 0, 0, 200],
  ...mirrored,
  ...Object.fromEntries(Object.entries(mirrored).map(([name, [order, x, y, z, rx = 0, ry = 0, rz = 0]]) =>
    [name.replace('Left', 'Right'), [order, -x, y, z, rx, -ry, -rz] satisfies Path])),
};

// Acabamento: [rugosidade, metal].
const MATTE = [0.62, 0], GLOSS = [0.28, 0], SATIN = [0.4, 0.72], RUBBER = [0.86, 0], ANODIZED = [0.22, 1], BRUSHED = [0.3, 1];
type Coat = [color: string, surface: number[]];
type Paint = Record<'shell' | 'rear' | 'plate' | 'grip' | 'stick' | 'ring' | 'dpad' | 'trigger' | 'bumper' | 'paddle', Coat>;
const paints: Record<Finish['key'], Paint> = {
  Y: { shell: ['#626267', SATIN], rear: ['#222224', MATTE], plate: ['#343437', MATTE], grip: ['#232325', RUBBER], stick: ['#252528', RUBBER], ring: ['#0b0b0c', GLOSS], dpad: ['#7a756f', ANODIZED], trigger: ['#716d67', SATIN], bumper: ['#7f7a73', SATIN], paddle: ['#716d67', SATIN] },
  B: { shell: ['#6e0f0b', ANODIZED], rear: ['#0e0808', MATTE], plate: ['#170c0b', SATIN], grip: ['#120a0a', RUBBER], stick: ['#140b0a', RUBBER], ring: ['#b0651c', ANODIZED], dpad: ['#b87324', ANODIZED], trigger: ['#3a0c0a', SATIN], bumper: ['#a3611f', BRUSHED], paddle: ['#a3611f', BRUSHED] },
  A: { shell: ['#0c5a45', ANODIZED], rear: ['#141716', MATTE], plate: ['#1d2422', SATIN], grip: ['#111413', RUBBER], stick: ['#131716', RUBBER], ring: ['#5d6f68', ANODIZED], dpad: ['#7d8f88', ANODIZED], trigger: ['#26302d', SATIN], bumper: ['#74867f', BRUSHED], paddle: ['#74867f', BRUSHED] },
  X: { shell: ['#e4e9ee', SATIN], rear: ['#c3ccd5', MATTE], plate: ['#f2f5f7', GLOSS], grip: ['#5e6b78', RUBBER], stick: ['#2e3740', RUBBER], ring: ['#b9c4ce', ANODIZED], dpad: ['#d5dce2', ANODIZED], trigger: ['#8e9ba8', SATIN], bumper: ['#c9d2da', BRUSHED], paddle: ['#c9d2da', BRUSHED] },
};
// Começo do nome da peça → pintura; a primeira que casa vale. O que sobra é metal fixo.
const painted: [RegExp, keyof Paint | 'led'][] = [
  [/^FrontShell/, 'shell'], [/^RearShell/, 'rear'], [/^(CenterPlate|BottomTab|SyncButton)/, 'plate'], [/^(Grip|TriggerPad)/, 'grip'],
  [/^Stick/, 'stick'], [/^Ring/, 'ring'], [/^DPad$/, 'dpad'], [/^Trigger/, 'trigger'], [/^Bumper/, 'bumper'], [/^Paddle/, 'paddle'],
  [/^(LED|PhoenixRing|PhoenixEmblem)/, 'led'],
];

const DEG = MathUtils.DEG2RAD;
const side = (name: string) => (name.endsWith('Left') ? 1 : -1);
// O comando a que a peça pertence: a letra impressa aperta o botão embaixo dela.
const controlOf = (name: string) => name.replace('Glyph', 'Button').replace('Neck', 'Stick').replace('TriggerPad', 'Trigger')
  .replace(/^Phoenix.+/, 'PhoenixButton');
const isPressed = (control: string) => /^(Button|RearButton|Phoenix|Trigger|Bumper|Paddle|SyncButton)/.test(control);
// Curso mecânico de cada peça, de 0 a 1.
function press(name: string, pivot: Object3D, amount: number) {
  if (/^(Button|Glyph|Phoenix(Button|Emblem))/.test(name)) pivot.position.z -= amount * 0.0015;
  else if (/^RearButton/.test(name)) pivot.position.z += amount * 0.001;
  else if (/^SyncButton/.test(name)) pivot.position.y -= amount * 0.0006;
  else if (/^Trigger/.test(name)) pivot.rotation.x -= amount * 9 * DEG;
  else if (/^Bumper/.test(name)) pivot.rotation.z += amount * 1.5 * DEG * side(name);
  else if (/^Paddle/.test(name)) pivot.rotation.y += amount * 3.7 * DEG * side(name);
}

export async function createControllerScene(
  canvas: HTMLCanvasElement, initial: Finish, finishes: readonly Finish[], reduced: boolean,
  select: (finish: Finish) => void, onFailure: () => void,
) {
  const model = (await new GLTFLoader().loadAsync('/static/projects/gseven/controller.glb')).scene;

  // Uma onda só, em pixels da tela: nasce no botão apertado e pinta o controle e a sala atrás dele.
  const wave = { uOrigin: { value: new Vector2() }, uFlood: { value: 1e6 }, uGlow: { value: new Color(initial.led) }, uPulse: { value: 0 }, uOpen: { value: 0 } };
  function coat(color: string, [roughness, metalness]: number[], emit: 0 | 1 = 0) {
    const material = new MeshPhysicalMaterial({ color, roughness, metalness, clearcoat: 0.18, clearcoatRoughness: 0.25, envMapIntensity: 0.62, toneMapped: !emit });
    const next = { uColor: { value: new Color(color) }, uSurface: { value: new Vector2(roughness, metalness) }, uEmit: { value: emit }, uKnurl: { value: 0 } };
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, wave, next);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec4 _aomask;\nvarying vec2 vMask;\nvarying vec3 vSpot, vFacing;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMask = _aomask.xy;\nvSpot = position;\nvFacing = normal;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec2 vMask;
          varying vec3 vSpot, vFacing;
          uniform mat3 normalMatrix;
          uniform vec2 uOrigin, uSurface;
          uniform vec3 uColor, uGlow;
          uniform float uFlood, uPulse, uOpen, uEmit, uKnurl;
          vec2 knurl(vec2 p) {
            p.x *= 1.155;
            p.y += 0.5 * mod(floor(p.x), 2.0);
            vec2 q = fract(p) - 0.5;
            return q * smoothstep(0.5, 0.34, length(q));
          }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          float ahead = distance(gl_FragCoord.xy, uOrigin) - uFlood;
          float done = 1.0 - smoothstep(-1.0, 1.0, ahead);
          diffuseColor.rgb = mix(diffuseColor.rgb, uColor, done);`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, uSurface.x, done);')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, uSurface.y, done);')
        // A trama da empunhadura: domos em colmeia, projetados pelos três eixos da peça.
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          if (uKnurl > 0.0) {
            vec3 p = vSpot * uKnurl, w = pow(abs(normalize(vFacing)), vec3(4.0)), bump = vec3(0.0);
            w /= w.x + w.y + w.z;
            bump.zy += knurl(p.zy) * w.x;
            bump.xz += knurl(p.xz) * w.y;
            bump.xy += knurl(p.xy) * w.z;
            normal = normalize(normal + normalize(normalMatrix[0]) * bump.x * vMask.y * 2.4
              + normalize(normalMatrix[1]) * bump.y * vMask.y * 2.4 + normalize(normalMatrix[2]) * bump.z * vMask.y * 2.4);
          }`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          totalEmissiveRadiance += diffuseColor.rgb * uEmit * (1.0 + uPulse) + uGlow * 1.4 * smoothstep(90.0, 0.0, abs(ahead));
          diffuseColor.rgb *= 1.0 - uEmit;`)
        .replace('#include <aomap_fragment>', `#include <aomap_fragment>
          float shade = mix(vMask.x, 1.0, uOpen * 0.5);
          reflectedLight.indirectDiffuse *= shade;
          reflectedLight.indirectSpecular *= shade;
          reflectedLight.directSpecular *= mix(1.0, shade, 0.5);`);
    };
    material.customProgramCacheKey = () => 'controller';
    return { material, ...next };
  }
  const coats = {
    ...Object.fromEntries(Object.entries(paints[initial.key]).map(([name, [color, surface]]) => [name, coat(color, surface)])),
    led: coat(initial.led, MATTE, 1),
    button: coat('#070708', GLOSS), print: coat('#8a8a8e', MATTE), metal: coat('#6b6865', [0.3, 1]),
    ...Object.fromEntries(finishes.map(({ key, room }) => [`Glyph${key}`, coat(room, MATTE, 1)])),
  } as Record<string, ReturnType<typeof coat>>;

  const rig = new Group();
  rig.scale.setScalar(25); // o modelo vem em metros
  model.position.y = 0.01;
  rig.add(model);
  const parts = Object.entries(PARTS).map(([name, [order, x, y, z, rx = 0, ry = 0, rz = 0]]) => {
    const pivot = model.getObjectByName(name);
    const mesh = pivot?.getObjectByProperty('isMesh', true);
    if (!pivot || !(mesh instanceof Mesh)) throw new Error(`Missing controller part: ${name}`);
    const own = painted.find(([start]) => start.test(name))?.[1] ?? (coats[name] ? name
      : /^(Button|RearButton|PhoenixButton)/.test(name) ? 'button' : /^(Glyph|DPadTicks)/.test(name) ? 'print' : 'metal');
    mesh.material = coats[own].material;
    if (/^(RearShell|Chassis|Screw|UsbPort)/.test(name)) mesh.raycast = () => {}; // atrás da frente: só custaria tempo a cada movimento do mouse
    if (/^Grip/.test(name)) coats.grip.uKnurl.value = mesh.scale.x * 1000 / 2.3; // um domo a cada 2,3 mm
    return {
      name, pivot, order, control: controlOf(name), home: pivot.position.clone(),
      to: new Vector3(x, y, z).multiplyScalar(0.001), turn: new Vector3(rx, ry, rz).multiplyScalar(DEG),
      rest: name.startsWith('Paddle') ? -2.5 * DEG * side(name) : 0, amount: 0,
    };
  });

  const held = new Set<string>();
  const stick = new Vector2(), tilt = new Vector2(), pointer = new Vector2(), lean = new Vector2();
  let steering = 'StickRight', hovered = '';
  let pull = 0, open = 0, turn = 0, elapsed = 0;
  const lights = [new DirectionalLight('#fff', 1.6), new DirectionalLight(initial.room, 2.4), new DirectionalLight(initial.room, 2.4)];
  lights[0].position.set(-2.6, 5.5, 5.2);
  lights[1].position.set(6, 2.4, -2.4);
  lights[2].position.set(-6, 2.4, -2.4);
  const roomColor = new Color(initial.room);

  function update(delta: number) {
    const ease = (rate: number) => (reduced ? 1 : 1 - Math.exp(-rate * delta));
    elapsed += delta;
    tilt.lerp(stick, ease(14));
    lean.lerp(pointer, ease(4));
    // Bumper também desmonta: de frente ele cobre quase todo o gatilho.
    const squeeze = [...held].some((control) => /^(Trigger|Bumper)/.test(control)) ? 1 : pull;
    open += (squeeze - open) * ease(squeeze > open ? 3.2 : 5);
    wave.uOpen.value = open;
    wave.uPulse.value += ((held.size ? 0.45 : 0) - wave.uPulse.value) * ease(9);
    lights[1].color.lerp(roomColor, ease(5));
    lights[2].color.copy(lights[1].color);

    // O analógico gira enquanto está inclinado, como a câmera de um jogo. Aberto, o controle dá a volta sozinho.
    if (reduced) turn = stick.x * Math.PI;
    else if (stick.x || squeeze > 0.95) turn += (tilt.x * 3.4 + (stick.x ? 0 : open * 0.4)) * delta;
    else turn += (Math.round(turn / (2 * Math.PI)) * 2 * Math.PI - turn) * ease(3.5);
    const spread = MathUtils.smootherstep(open, 0, 1);
    rig.rotation.set(0.42 + lean.y * 0.14 - tilt.y * 0.7 - spread * 0.14, turn + lean.x * 0.3 - spread * 0.8, Math.sin(elapsed * 0.7) * 0.012);
    rig.position.y = Math.sin(elapsed * 0.9) * 0.045;
    rig.scale.setScalar(25 * (1 - spread * 0.32));

    for (const part of parts) {
      const { name, pivot, control, home, to } = part;
      const away = MathUtils.smootherstep(open * 1.42 - part.order, 0, 1);
      pivot.position.copy(home).addScaledVector(to, away);
      pivot.rotation.set(part.turn.x * away, part.rest + part.turn.y * away, part.turn.z * away);
      // O gatilho acompanha o controle deslizante; sob o mouse, a peça já cede um pouco.
      const goal = held.has(control) ? 1 : /^Trigger/.test(control) ? Math.max(pull, hovered === control ? 0.25 : 0) : hovered === control ? 0.25 : 0;
      part.amount += (goal - part.amount) * ease(22);
      press(name, pivot, part.amount);
      if (/^(Stick|Neck|DPad$)/.test(name) && control === steering) {
        const reach = (name === 'DPad' ? 4.5 : 17) * DEG;
        pivot.rotation.x -= tilt.y * reach;
        pivot.rotation.y += tilt.x * reach;
      }
    }
  }

  const panel = canvas.closest('section') ?? canvas;
  const raycaster = new Raycaster(), ndc = new Vector2(), spot = new Vector3();
  const toScreen = (name: string) => {
    model.getObjectByName(name)!.getWorldPosition(spot).project(stage.camera);
    return { x: (spot.x + 1) / 2 * canvas.clientWidth, y: (1 - spot.y) / 2 * canvas.clientHeight };
  };
  // Comando sob o ponteiro; vazio fora do controle. No dedo vale o botão mais perto: na tela do celular ele tem 19 px.
  function controlAt({ clientX, clientY, pointerType }: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left, y = clientY - rect.top;
    ndc.set(x / rect.width * 2 - 1, 1 - y / rect.height * 2);
    raycaster.setFromCamera(ndc, stage.camera);
    const hit = raycaster.intersectObject(model)[0]?.object.parent;
    const control = hit ? controlOf(hit.name) : '';
    if (pointerType === 'mouse' || isPressed(control)) return control;
    const near = finishes.map(({ key }) => {
      const at = toScreen(`Button${key}`);
      return { control: `Button${key}`, distance: Math.hypot(at.x - x, at.y - y) };
    }).sort((a, b) => a.distance - b.distance)[0];
    return near.distance < 24 ? near.control : control;
  }

  // Com movimento, o próximo quadro já mostra a mudança; sem ele, é preciso pedir.
  const show = () => { if (reduced) stage.render(); };
  let grab: { id: number; control: string; x: number; y: number } | undefined;
  function down(event: PointerEvent) {
    if (event.button || grab) return;
    const control = controlAt(event);
    if (!control) return;
    grab = { id: event.pointerId, control, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
    if (isPressed(control)) held.add(control);
    else steering = /^(Stick|DPad$)/.test(control) ? control : 'StickRight';
    canvas.style.cursor = isPressed(control) ? 'pointer' : 'grabbing';
    show();
  }
  function move(event: PointerEvent) {
    if (grab?.id === event.pointerId) {
      if (isPressed(grab.control)) return;
      stick.set((event.clientX - grab.x) / 80, (grab.y - event.clientY) / 80).clampLength(0, 1);
      return show();
    }
    if (event.pointerType !== 'mouse' || grab) return;
    hovered = controlAt(event);
    canvas.style.cursor = !hovered ? '' : isPressed(hovered) ? 'pointer' : 'grab';
    if (!reduced) pointer.set(ndc.x, -ndc.y);
    show();
  }
  function up(event: PointerEvent) {
    if (grab?.id !== event.pointerId) return;
    const { control } = grab;
    grab = undefined;
    stick.set(0, 0);
    canvas.style.cursor = '';
    release(control);
    const finish = finishes.find(({ key }) => control === `Button${key}`);
    if (finish && event.type === 'pointerup') select(finish);
  }
  function leave() {
    hovered = '';
    pointer.set(0, 0);
    show();
  }
  // Um toque rápido ainda mostra a peça descer.
  function release(control: string) {
    if (reduced) held.delete(control);
    else gsap.delayedCall(0.12, () => held.delete(control));
    show();
  }

  let flood: gsap.core.Tween | undefined;
  function settle() {
    flood?.kill();
    wave.uFlood.value = 1e6;
    panel.style.background = '';
    for (const { material, uColor, uSurface } of Object.values(coats)) {
      material.color.copy(uColor.value);
      material.roughness = uSurface.value.x;
      material.metalness = uSurface.value.y;
    }
  }
  let room = initial.room;
  function paint(finish: Finish) {
    if (disposed) return;
    settle();
    for (const [name, [color, surface]] of Object.entries(paints[finish.key])) {
      coats[name].uColor.value.set(color);
      coats[name].uSurface.value.fromArray(surface);
    }
    coats.led.uColor.value.set(finish.led);
    wave.uGlow.value.set(finish.led);
    roomColor.set(finish.room);
    const before = room;
    room = finish.room;
    if (reduced) return settle(), show();
    const control = `Button${finish.key}`;
    held.add(control);
    release(control);
    const { x, y } = toScreen(control);
    const ratio = stage.renderer.getPixelRatio();
    wave.uOrigin.value.set(x * ratio, (canvas.clientHeight - y) * ratio);
    wave.uFlood.value = 0;
    flood = gsap.to(wave.uFlood, {
      value: Math.hypot(canvas.clientWidth, canvas.clientHeight) * ratio, duration: 1.1, ease: 'power2.in',
      onUpdate: () => {
        const radius = wave.uFlood.value / ratio;
        panel.style.background = `radial-gradient(circle at ${x}px ${y}px, ${room} ${radius}px, ${before} ${radius + 1}px)`;
      },
      onComplete: settle,
    });
  }

  let disposed = false;
  const stage = createStage({
    canvas, reduced, onFailure, update, exposure: 1,
    // Largura da cena em unidades (o controle tem 3,9): sobra ar no computador, quase a tela toda no celular.
    fit: (camera) => camera.position.set(0, 0, Math.max(8.6, (camera.aspect < 1 ? 4.5 : 6.9) / (camera.aspect * 0.4987))),
    onDispose: () => {
      disposed = true;
      settle();
      canvas.style.cursor = '';
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', up);
      canvas.removeEventListener('pointerleave', leave);
      parts.forEach(({ pivot }) => pivot.traverse((object) => { if (object instanceof Mesh) object.geometry.dispose(); }));
      Object.values(coats).forEach(({ material }) => material.dispose());
    },
  });
  stage.renderer.toneMapping = NeutralToneMapping; // o ACES das unhas lava as cores do controle
  stage.scene.add(rig, ...lights);
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('pointerleave', leave);

  return {
    paint,
    pull(amount: number) {
      pull = amount;
      show();
    },
    dispose: stage.dispose,
  };
}
