// Filme por rolagem num canvas (receita do Átrio, vault "Filme por rolagem com quadros do Blender"):
// o progresso vira o número do quadro; os quadros baixam em passadas (pontas, depois de 32 em 32, 16 em 16…)
// e, enquanto falta um, desenha o vizinho mais perto já pronto.
import { nearestLoaded } from '../../lib/frames.ts';
import type { Frames } from '../../content/cases.ts';

export const frameSrc = (f: Frames, i: number) => `${f.dir}${String(i).padStart(3, '0')}.webp`;

function passes(count: number): number[] {
  const order: number[] = [1, count];
  for (let step = 32; step >= 1; step /= 2) {
    for (let i = 1; i <= count; i += step) if (!order.includes(i)) order.push(i);
  }
  return order;
}

export function createFilm(canvas: HTMLCanvasElement, frames: Frames) {
  const ctx = canvas.getContext('2d')!;
  const images = new Map<number, HTMLImageElement>();
  const loaded = new Set<number>();
  let want = 1;
  let drawn = -1;
  let dead = false;

  const draw = () => {
    if (!loaded.size) return;
    const n = nearestLoaded(want, loaded);
    if (n === drawn) return;
    const img = images.get(n)!;
    const { width: cw, height: ch } = canvas;
    // cover: o quadro cobre o canvas inteiro, cortando o que sobra
    const s = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
    const w = img.naturalWidth * s;
    const h = img.naturalHeight * s;
    ctx.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h);
    drawn = n;
  };

  const queue = passes(frames.count);
  let active = 0;
  const pump = () => {
    while (!dead && active < 6 && queue.length) {
      const i = queue.shift()!;
      const img = new Image();
      img.src = frameSrc(frames, i);
      active++;
      img.decode().then(() => {
        if (dead) return;
        images.set(i, img);
        loaded.add(i);
        drawn = -1;
        draw();
      }).catch(() => {}).finally(() => { active--; pump(); });
    }
  };

  const fit = () => {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(r.width * dpr);
    canvas.height = Math.round(r.height * dpr);
    drawn = -1;
    draw();
  };
  const ro = new ResizeObserver(fit);
  ro.observe(canvas);
  fit();

  return {
    start: pump,
    progress(p: number) {
      want = Math.round(Math.min(1, Math.max(0, p)) * (frames.count - 1)) + 1;
      draw();
    },
    destroy() { dead = true; ro.disconnect(); images.clear(); },
  };
}
