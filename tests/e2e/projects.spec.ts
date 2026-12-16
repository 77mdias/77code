import { test, expect, type Page } from '@playwright/test';
import { waitLoader, isPinned, scrollThrough, watch } from './helpers.js';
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
  await scrollThrough(page, '#projects', 0.3);
  await expect.poll(() => active(page)).toBe(0);
  await scrollThrough(page, '#projects', 0.95);
  await expect.poll(() => active(page)).toBe(CASES.length - 1);
});

test('a dobra aberta é mais larga que as outras; passar o mouse abre outra', async ({ page }) => {
  await page.goto('/');
  await waitLoader(page);
  await scrollThrough(page, '#projects', 0.3);
  const widths = () => folds(page).evaluateAll((els) => els.map((e) => (e as HTMLElement).offsetWidth));
  await expect.poll(async () => { const w = await widths(); return w[0] > w[1] * 2; }, { timeout: 3000 }).toBe(true);
  await folds(page).nth(2).hover();
  await expect.poll(async () => { const w = await widths(); return w[2] > w[0] * 2; }, { timeout: 3000 }).toBe(true);
  // Com o mouse em cima o leque está inclinado em 3D: o clique tem que continuar chegando no link.
  await folds(page).nth(2).locator('button').click();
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
  await expect(file(page)).toContainText(CASES[1].solution);
  await expect(file(page).locator('ul[aria-label="Stack"] > li')).toHaveText(CASES[1].stack);
  // A ficha conta a história: cabeçalho do dossiê, vídeo do Blender, capítulos e o mural de provas.
  await expect(file(page).locator('dl dd')).toHaveText(Object.values(CASES[1].meta));
  await expect(file(page).locator(`video[src="${CASES[1].reel!.video}"]`)).toHaveCount(1);
  await expect(file(page).locator('#project-story + ol > li h4')).toHaveText(CASES[1].story.map((c) => c.title));
  await expect(file(page).getByText('Exhibit', { exact: false })).toHaveCount(
    1 + CASES[1].story.filter((c) => c.exhibit).length + CASES[1].board.length);
  // O vídeo toca quando aparece na ficha (está no topo).
  await expect.poll(() => file(page).locator('video').first().evaluate((v: HTMLVideoElement) => !v.paused)).toBe(true);
  const link = file(page).getByRole('link', { name: 'View the site' });
  await expect(link).toHaveAttribute('href', CASES[1].url!);
  expect((await link.getAttribute('rel'))!.split(/\s+/)).toContain('noopener');

  await file(page).getByRole('button', { name: 'Back to the files' }).click();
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

test('menos movimento: a ficha não toca vídeo sozinha e os quadros já estão à mostra', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await waitLoader(page);
  await folds(page).nth(0).locator('button').click();
  const video = file(page).locator('video').first();
  await expect(video).toHaveAttribute('controls', '');
  expect(await video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
  const clip = await file(page).locator('[data-reveal] > *').first().evaluate((e) => getComputedStyle(e).clipPath);
  expect(clip).toBe('none');
});

test('a ficha da Ana Julia é um episódio: cenas presas, 3D e filmes que andam com a rolagem', async ({ page }) => {
  const w = watch(page);
  await page.goto('/');
  await waitLoader(page);
  await scrollThrough(page, '#projects', 0.5);
  const i = CASES.findIndex((c) => c.episode);
  await folds(page).nth(i).locator('button').click();
  await expect(file(page).locator('h2')).toHaveText(CASES[i].name);
  // abertura em WebGL + os dois filmes do Blender
  await expect(file(page).locator('canvas')).toHaveCount(3);
  expect(await file(page).evaluate((d) => d.querySelectorAll('.pin-spacer').length)).toBeGreaterThanOrEqual(5);
  // rolar a ficha leva até o filme do ritual e acende outro passo
  const film = file(page).locator('[data-film] ol').first();
  await file(page).evaluate((d) => { d.scrollTop = d.querySelectorAll('.pin-spacer')[3].getBoundingClientRect().top + d.scrollTop; });
  await page.mouse.move(700, 450);
  for (let k = 0; k < 20; k++) { await page.mouse.wheel(0, 300); await page.waitForTimeout(40); }
  await expect.poll(() => film.evaluate((ol) => [...ol.children].findIndex((li) => li.hasAttribute('data-on')))).toBeGreaterThan(0);
  expect(w.errors).toEqual([]);
  expect(w.bad).toEqual([]);
});

test('menos movimento: o episódio aparece pronto, sem 3D nem pin', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await waitLoader(page);
  await folds(page).nth(CASES.findIndex((c) => c.episode)).locator('button').click();
  await expect(file(page).locator('canvas')).toHaveCount(0);
  expect(await file(page).evaluate((d) => d.querySelectorAll('.pin-spacer').length)).toBe(0);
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
});
