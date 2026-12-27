// Fotos do controle do GSeven para quem não tem WebGL (e enquanto o 3D carrega): a própria cena, parada e sem fundo.
// Uso: pnpm dev, e em outro terminal: node scripts/make-controller-posters.mjs → public/static/projects/gseven/controller-*.webp
import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const OUT = join(import.meta.dirname, '../public/static/projects/gseven');
const [W, H] = [1440, 900];
// Recorte no centro da tela. A largura é a do controle na câmera (3,9 de 6,9 unidades); o CSS conta com isso.
const crop = { width: Math.round(W * 0.566), height: Math.round(W * 0.566 / 1.35) };
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1.5, reducedMotion: 'reduce' });
await page.goto('http://localhost:5177/?preview=gseven');
const studio = page.locator('[aria-label="Try the GSeven controller"]');
await page.waitForFunction(() => document.querySelector('[aria-label="Try the GSeven controller"] canvas')?.style.opacity === '1');
await page.addStyleTag({ content: `
  html, body, body *, dialog::backdrop { background: transparent !important; visibility: hidden !important; }
  [aria-label="Try the GSeven controller"] canvas { visibility: visible !important; }
` });
for (const [key, name] of [['Y', 'phoenix'], ['X', 'glacier'], ['B', 'inferno'], ['A', 'aurora']]) {
  await page.evaluate((k) => document.querySelector(`[data-key=${k}]`).click(), key);
  await studio.evaluate((el) => { el.closest('dialog').scrollTop += el.getBoundingClientRect().top; });
  const box = await studio.boundingBox();
  const png = await page.screenshot({
    omitBackground: true,
    clip: { x: (W - crop.width) / 2, y: box.y + (box.height - crop.height) / 2, ...crop },
  });
  execFileSync('magick', ['png:-', '-quality', '82', join(OUT, `controller-${name}.webp`)], { input: png });
}
await browser.close();
