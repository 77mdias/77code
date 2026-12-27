import { test, expect, type Page } from '@playwright/test';
import { waitLoader, isPinned, scrollThrough, watch } from './helpers.js';
import { stories } from '../../src/content/stories.ts';
import { CASES } from '../../src/content/cases.ts';

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
});

const folds = (page: Page) => page.locator('#projects [data-testid="project"]');
const file = (page: Page) => page.getByTestId('project-file');
// Qual dobra a rolagem abriu (-1: nenhuma).
const active = (page: Page) => folds(page).evaluateAll((els) => els.findIndex((e) => e.hasAttribute('data-active')));

test('os projetos aparecem na ordem, com nome, resumo e botão para a ficha', async ({ page }) => {
  await page.goto('/');
  await waitLoader(page);
  await expect(folds(page)).toHaveCount(CASES.length);
  await expect(folds(page).locator('button')).toHaveCount(CASES.length);
  for (const [i, c] of CASES.entries()) {
    await expect(folds(page).nth(i)).toContainText(c.name);
    await expect(folds(page).nth(i)).toContainText(c.theCase);
  }
});

test('a lista fica presa e a rolagem abre um projeto de cada vez', async ({ page }) => {
  await page.goto('/');
  await waitLoader(page);
  expect(await isPinned(page, '#projects')).toBe(true);
  await scrollThrough(page, '#projects', 0.05);
  await expect.poll(() => active(page)).toBe(-1);
  await scrollThrough(page, '#projects', 0.1);
  await expect.poll(() => active(page)).toBe(0);
  await scrollThrough(page, '#projects', 0.95);
  await expect.poll(() => active(page)).toBe(CASES.length - 1);
});

test('a dobra aberta é mais larga que as outras; passar o mouse abre outra', async ({ page }) => {
  await page.goto('/');
  await waitLoader(page);
  await scrollThrough(page, '#projects', 0.1);
  const widths = () => folds(page).evaluateAll((els) => els.map((e) => (e as HTMLElement).offsetWidth));
  await expect.poll(async () => { const w = await widths(); return w[0] > w[1] * 2; }, { timeout: 3000 }).toBe(true);
  // O mouse de verdade, e não hover(): ele rola a página para achar o elemento, e a rolagem escolhe outra dobra.
  const center = async (i: number) => { const b = (await folds(page).nth(i).boundingBox())!; return [b.x + b.width / 2, b.y + b.height / 2] as const; };
  await page.mouse.move(...await center(2));
  await expect.poll(async () => { const w = await widths(); return w[2] > w[0] * 2; }, { timeout: 3000 }).toBe(true);
  // Mouse parado em cima: a rolagem continua abrindo as outras.
  await scrollThrough(page, '#projects', 0.95);
  await expect.poll(() => active(page)).toBe(CASES.length - 1);
  // Com o mouse em cima o leque está inclinado em 3D: o clique tem que continuar chegando no link.
  await page.mouse.move(...await center(2));
  await expect.poll(() => active(page)).toBe(2);
  await page.mouse.click(...await center(2));
  await expect(file(page).locator('h2')).toHaveText(CASES[2].name);
});

test('clicar abre a ficha do projeto; voltar fecha', async ({ page }) => {
  const w = watch(page);
  await page.goto('/');
  await waitLoader(page);
  await scrollThrough(page, '#projects', 0.5);
  await folds(page).nth(1).locator('button').click();
  // A ficha não mexe no endereço: nada de /#.
  expect(new URL(page.url()).hash).toBe('');
  await expect(file(page)).toBeVisible();
  await expect(file(page).locator('h2')).toHaveText('ATELIESYS');
  await expect(file(page)).toContainText(stories.ateliesys.intro);
  await expect(file(page).locator('ul[aria-label="Stack"] > li')).toHaveText(CASES[1].stack);
  for (const chapter of stories.ateliesys.chapters) {
    await expect(file(page).getByRole('heading', { name: chapter.lines.join(' ') })).toHaveCount(1);
    await expect(file(page)).toContainText(chapter.text);
  }
  const link = file(page).getByRole('link', { name: /View the site/i });
  await expect(link).toHaveAttribute('href', CASES[1].url!);
  expect((await link.getAttribute('rel'))!.split(/\s+/)).toContain('noopener');

  await file(page).getByRole('button', { name: /Projects/i }).click();
  await expect(file(page)).toBeHidden();
  expect(w.errors).toEqual([]);
  expect(w.bad).toEqual([]);
});

test('Esc fecha a ficha', async ({ page }) => {
  await page.goto('/');
  await waitLoader(page);
  await scrollThrough(page, '#projects', 0.5);
  await folds(page).nth(0).locator('button').click();
  await expect(file(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(file(page)).toBeHidden();
});

test('o botão voltar do navegador fecha a ficha e a página continua na lista', async ({ page }) => {
  await page.goto('/');
  await waitLoader(page);
  await scrollThrough(page, '#projects', 0.5);
  await folds(page).nth(0).locator('button').click();
  await expect(file(page)).toBeVisible();
  await page.goBack();
  await expect(file(page)).toBeHidden();
  await expect(page.locator('#projects')).toBeInViewport();
});

test('o fim da ficha leva ao próximo projeto, e o último volta ao primeiro', async ({ page }) => {
  await page.goto('/');
  await waitLoader(page);
  await scrollThrough(page, '#projects', 0.5);
  await folds(page).nth(CASES.length - 2).locator('button').click();
  const next = page.getByTestId('next-project');
  for (const c of [CASES[CASES.length - 1], CASES[0]]) {
    await expect(next).toContainText(c.name);
    await next.click();
    await expect(file(page).locator('h2')).toHaveText(c.name);
    // O foco vai para o nome do projeto novo (o botão do fim saiu de cena).
    await expect(file(page).locator('h2')).toBeFocused();
    // A ficha nova começa do topo.
    await expect.poll(() => file(page).evaluate((d) => d.scrollTop)).toBe(0);
  }
  // Um voltar só fecha tudo, mesmo depois de passar por vários projetos.
  await page.goBack();
  await expect(file(page)).toBeHidden();
});

test('menos movimento: sem pin, sem chuva, todos os resumos à mostra', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await waitLoader(page);
  expect(await isPinned(page, '#projects')).toBe(false);
  await expect(page.locator('#projects canvas')).toHaveCount(0);
  expect(await folds(page).evaluateAll((els) => els.every((e) => e.hasAttribute('data-active')))).toBe(true);
});

test('Ana Julia mostra o ritual e a aproximação da tela quadro a quadro, inclusive ao voltar', async ({ page }) => {
  // Registra a imagem só depois de desenhada pelo navegador. Um poster estático não passa.
  await page.addInitScript(() => {
    const proto = CanvasRenderingContext2D.prototype;
    proto.drawImage = new Proxy(proto.drawImage, {
      apply(draw, context, args) {
        const result = Reflect.apply(draw, context, args);
        if (args[0] instanceof HTMLImageElement && context.canvas.closest('[data-sequence]')) {
          context.canvas.dataset.drawn = new URL(args[0].src).pathname;
        }
        return result;
      },
    });
  });
  const w = watch(page);
  await page.goto('/');
  await waitLoader(page);
  await scrollThrough(page, '#projects', 0.5);
  await folds(page).nth(2).locator('button').click();
  const dialog = file(page);
  await expect(dialog.locator('h2')).toHaveText(CASES[2].name);
  await expect(dialog.locator('[data-sequence] canvas')).toHaveCount(2);
  for (const name of ['film', 'dive'] as const) {
    const scene = dialog.locator(`[data-sequence="${name}"]`);
    const { dir, count } = CASES[2].episode[name].wide;
    for (const frame of [1, count, 1]) {
      await scene.evaluate((el, end) => {
        const d = el.closest('dialog')!;
        d.scrollTop += el.getBoundingClientRect().top + (end ? el.clientHeight - d.clientHeight : 0);
      }, frame === count);
      await expect(scene.locator('canvas')).toHaveAttribute('data-drawn', dir + String(frame).padStart(3, '0') + '.webp');
    }
  }
  expect(w.errors).toEqual([]);
  expect(w.bad).toEqual([]);
});

test('menos movimento: o episódio aparece pronto, sem 3D nem pin', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await waitLoader(page);
  await folds(page).nth(0).locator('button').click();
  await expect(file(page).locator('[data-sequence] img')).toHaveCount(2);
  await expect(file(page).locator('canvas, [data-cue]')).toHaveCount(0);
  expect(await file(page).evaluate((d) => d.querySelectorAll('.pin').length)).toBe(0);
});

test('celular: o leque cabe na largura e o toque abre a ficha', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await waitLoader(page);
  await scrollThrough(page, '#projects', 0.5);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await folds(page).nth(0).locator('button').click();
  await expect(file(page).locator('h2')).toHaveText('CRIPTENV');
  expect(await file(page).evaluate((d) => d.scrollWidth <= d.clientWidth)).toBe(true);
  // O filme ocupa a ficha inteira: menor que ela, o próximo capítulo aparecia embaixo antes da hora.
  expect(await file(page).evaluate((d) => [...d.querySelectorAll('[data-film]')].map((f) => (f as HTMLElement).offsetHeight - d.clientHeight))).toEqual([0, 0]);
});

test('celular: a faixa e a navegação da ficha usam ícones gráficos', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await waitLoader(page);
  await scrollThrough(page, '#projects', 0.5);
  await folds(page).nth(1).locator('button').click();

  const dialog = file(page);
  await expect(dialog.locator('h2')).toHaveText('ATELIESYS');
  const controls = dialog.getByRole('button', { name: /^(Pause|Play) marquee$/ });
  const track = controls.locator('..').locator('div[aria-hidden="true"]');
  await expect(track.locator('svg[aria-hidden="true"]')).toHaveCount(stories.ateliesys.marquee.length * 2);
  await expect(track).toContainText('book');
  await expect(dialog).not.toContainText(/[✳↗▶]/);
  await expect(controls).toHaveAccessibleName('Pause marquee');
  await controls.click();
  await expect(track).toHaveCSS('animation-play-state', 'paused');
  await expect(controls).toHaveAccessibleName('Play marquee');
  await expect(controls.locator('svg[aria-hidden="true"]')).toBeVisible();
  await controls.click();
  await expect(track).toHaveCSS('animation-play-state', 'running');

  const link = dialog.getByRole('link', { name: 'View the site' });
  await expect(link.locator('svg[aria-hidden="true"]')).toBeVisible();
  const next = dialog.getByRole('button', { name: 'Next project ANA JULIA NAIL DESIGN' });
  await expect(next.locator('svg[aria-hidden="true"]')).toBeVisible();
  await next.click();
  await expect(dialog.locator('h2')).toHaveText('ANA JULIA NAIL DESIGN');
});

test('CriptEnv sincroniza as frases com os dois filmes nos dois sentidos', async ({ page }) => {
  await page.goto('/');
  await waitLoader(page);
  await scrollThrough(page, '#projects', 0.5);
  await folds(page).first().locator('button').click();
  const dialog = file(page);
  await expect(dialog.locator('[data-sequence] canvas')).toHaveCount(2);
  for (const name of ['film', 'dive'] as const) {
    const scene = dialog.locator(`[data-sequence="${name}"]`);
    const captions = scene.locator('[data-cue]');
    const cues = stories.criptenv[name];
    const points = cues.map(({ start, end }, i) => [(start + end) / 2, i]);
    for (const [progress, active] of [...points, [1, -1], points[0]]) {
      await scene.evaluate((el, fraction) => {
        const parent = el.closest('dialog')!;
        parent.scrollTop += el.getBoundingClientRect().top + fraction * (el.clientHeight - parent.clientHeight);
      }, progress);
      await expect.poll(() => captions.evaluateAll(els =>
        els.map(el => getComputedStyle(el).opacity)
      )).toEqual(cues.map((_, i) => i === active ? '1' : '0'));
    }
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(dialog.locator('canvas, [data-cue]')).toHaveCount(0);
});

test('Ana Julia muda o esmalte e os destaques pelo teclado sem afetar o próximo projeto', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await waitLoader(page);
  await folds(page).nth(2).locator('button').click();
  const dialog = file(page);
  const palette = dialog.getByRole('group', { name: 'Choose a nail polish color' });
  await expect(palette.getByRole('button')).toHaveCount(5);
  await expect(palette.getByRole('button', { name: 'Wine' })).toHaveAttribute('aria-pressed', 'true');
  const blue = palette.getByRole('button', { name: 'Blue' });
  await blue.press('Enter');
  await expect(blue).toHaveAttribute('aria-pressed', 'true');
  await expect(palette.locator('[aria-pressed=true]')).toHaveCount(1);
  await expect(dialog.locator('em')).toHaveCSS('color', 'rgb(26, 53, 168)');
  await expect(dialog.locator('header svg')).toHaveCSS('fill', 'rgb(142, 175, 255)');
  await expect(dialog.getByRole('img', { name: /blue polish/ })).toBeVisible();
  await dialog.getByTestId('next-project').click();
  await expect(palette).toHaveCount(0);
  await expect(dialog.locator('header svg')).not.toHaveCSS('fill', 'rgb(142, 175, 255)');
});

const studio = (page: Page) => file(page).getByRole('region', { name: 'Try the GSeven controller' });
async function openGSeven(page: Page) {
  await page.emulateMedia({ reducedMotion: 'reduce' }); // cena parada: a foto de antes e a de depois são comparáveis
  await page.goto('/');
  await waitLoader(page);
  await folds(page).nth(8).locator('button').click();
  await studio(page).evaluate((el) => { el.closest('dialog')!.scrollTop += el.getBoundingClientRect().top; });
}

test('GSeven: apertar o controle pinta a ficha, e o gatilho desmonta e remonta', async ({ page }) => {
  await openGSeven(page);
  await expect(studio(page).locator('canvas')).toHaveCSS('opacity', '1', { timeout: 30_000 });
  const [b, bumper] = [[1005, 378], [455, 215]];
  await page.mouse.click(b[0], b[1]);
  await expect(studio(page).getByRole('button', { name: 'B Inferno' })).toHaveAttribute('aria-pressed', 'true');
  await expect(file(page).locator('header svg')).toHaveCSS('fill', 'rgb(255, 82, 71)');

  const shot = () => studio(page).locator('canvas').screenshot();
  await page.mouse.move(bumper[0], bumper[1]);
  const whole = await shot();
  await page.mouse.down();
  const apart = await shot();
  expect(apart.equals(whole)).toBe(false);
  await page.mouse.up();
  expect((await shot()).equals(whole)).toBe(true);
  // O controle deslizante faz o mesmo pelo teclado.
  await page.mouse.move(5, 5);
  const rest = await shot();
  await studio(page).getByRole('slider', { name: /Pull the trigger/ }).press('End');
  expect((await shot()).equals(rest)).toBe(false);
});

test('GSeven sem WebGL: a foto acompanha o acabamento, e o próximo projeto fica com a cor dele', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args: Parameters<typeof original>) {
      return args[0].startsWith('webgl') ? null : original.apply(this, args);
    } as typeof original;
  });
  await openGSeven(page);
  const keys = studio(page).getByRole('group', { name: 'Choose a controller finish' });
  await expect(keys.getByRole('button')).toHaveCount(4);
  await expect(keys.getByRole('button', { name: 'Y Phoenix' })).toHaveAttribute('aria-pressed', 'true');
  await keys.getByRole('button', { name: 'A Aurora' }).press('Enter');
  await expect(keys.locator('[aria-pressed=true]')).toHaveText(/Aurora/);
  await expect(studio(page).locator('img')).toHaveAttribute('src', /controller-aurora/);
  await expect(studio(page).getByRole('slider')).toBeDisabled();
  await expect(file(page).locator('header svg')).toHaveCSS('fill', 'rgb(63, 224, 164)');
  await file(page).getByTestId('next-project').click();
  await expect(studio(page)).toHaveCount(0);
  await expect(file(page).locator('header svg')).not.toHaveCSS('fill', 'rgb(63, 224, 164)');
});
