import { test, expect, type Page } from '@playwright/test';
import { waitLoader, scrollThrough, onTop } from './helpers.js';
import { CASES } from '../../src/content/cases.ts';

// Celular: tela de toque e sem mouse (o ScrollTrigger se vê como "só toque").
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

const FLORA = 'section#flora';
const CONTACT = 'section#contact';

// Um dedo que toca em (x, y) e arrasta `distance` px para cima: o Chromium rola como no aparelho.
async function swipeUp(page: Page, x: number, y: number, distance: number) {
  const cdp = await page.context().newCDPSession(page);
  const at = (py: number) => ({ touchPoints: [{ x, y: py, id: 1 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', ...at(y) });
  for (let i = 1; i <= 10; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', ...at(y - (distance * i) / 10) });
    await page.waitForTimeout(16);
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await cdp.detach();
}

// A cena que está no meio da tela.
const sceneAtCenter = (page: Page) =>
  page.evaluate(() => document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest('section, footer')?.id ?? null);

// Distância, em px, entre a rolagem e o fim do trecho preso da cena (onde ela está inteira na tela).
const fromPinEnd = (page: Page, selector: string) =>
  page.locator(selector).evaluate((el) => {
    const spacer = el.parentElement!;
    return Math.abs(scrollY - (spacer.getBoundingClientRect().top + scrollY + spacer.offsetHeight - (el as HTMLElement).offsetHeight));
  });

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await waitLoader(page);
  expect(await page.evaluate(() => matchMedia('(hover: none), (pointer: coarse)').matches)).toBe(true);
});

// O histórico ocupa o meio da tela: se ele segurar o gesto, ninguém sai da cena da Flora.
test('arrastar o dedo sobre o histórico do chat rola a página', async ({ page }) => {
  await scrollThrough(page, FLORA, 0.5);
  const box = (await page.locator('[data-testid="chat-log"]').boundingBox())!;
  const before = await page.evaluate(() => scrollY);
  await swipeUp(page, box.x + box.width / 2, box.y + box.height - 30, 250);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(before + 100);
});

// Em vários navegadores de celular (os embutidos do Instagram e do WhatsApp, o Firefox) o teclado
// encolhe a janela. Se o ScrollTrigger recalcular ali, ele desmonta a cena presa: o campo perde o
// foco (o teclado fecha) e a página vai parar em outra cena.
for (const [name, scene, field] of [['Flora', FLORA, '#chat-input'], ['contato', CONTACT, '#contact-form input[name="name"]']] as const) {
  test(`o teclado encolhendo a janela não tira o foco nem troca de cena (${name})`, async ({ page }) => {
    await scrollThrough(page, scene, 0.9);
    await page.tap(field);
    // Com teclado na tela o campo não pode estar num elemento fixo: o navegador não consegue rolar até ele.
    await expect.poll(() => page.locator(scene).evaluate((el) => getComputedStyle(el).position)).not.toBe('fixed');

    // Teclado abre e fecha duas vezes. Com 330px a janela fica mais larga que alta: a orientação troca e o
    // GSAP recalcula por conta própria; a âncora de rolagem (motion.ts) tem que devolver a mesma cena.
    for (const height of [500, 844, 330, 844]) {
      await page.setViewportSize({ width: 390, height });
      await page.waitForTimeout(600); // o recálculo espera 200 ms depois do resize
      expect(await page.locator(field).evaluate((el) => el === document.activeElement), `foco com ${height}px`).toBe(true);
      // Teclado fechou: a página, que o navegador tinha rolado para mostrar o campo, volta ao fim do pin.
      if (height === 844) await expect.poll(() => fromPinEnd(page, scene), 'volta ao fim do pin').toBeLessThanOrEqual(1);
      // O navegador rola até o campo em foco quando o teclado sobe; o Chromium do teste não tem teclado.
      await page.locator(field).evaluate((el) => el.scrollIntoView({ block: 'nearest' }));
      expect(await sceneAtCenter(page), `cena com ${height}px`).toBe(scene.split('#')[1]);
      expect(await onTop(page, field), `campo à vista com ${height}px`).toBe(true);
    }
  });
}

// No iPhone (e no Chrome do Android) o teclado não encolhe a janela: ele cobre a página, e quem diminui é a
// área visível (visualViewport). O Chromium do teste não tem teclado, então a área visível é trocada à mão.
const setVisible = (page: Page, top: number, height: number) =>
  page.evaluate(([offsetTop, h]) => {
    const vv = visualViewport!;
    Object.defineProperty(vv, 'offsetTop', { get: () => offsetTop, configurable: true });
    Object.defineProperty(vv, 'height', { get: () => h, configurable: true });
    vv.dispatchEvent(new Event('resize'));
    vv.dispatchEvent(new Event('scroll'));
  }, [top, height]);

// Quem digita precisa ver o que escreve: o campo em foco fica logo acima do teclado.
for (const [name, scene, field] of [['Flora', FLORA, '#chat-input'], ['contato', CONTACT, '#contact-form textarea']] as const) {
  test(`com o teclado cobrindo a página o campo em foco fica acima dele (${name})`, async ({ page }) => {
    await scrollThrough(page, scene, 0.9);
    await page.tap(field);
    await expect.poll(() => fromPinEnd(page, scene), 'o foco estaciona no fim do pin').toBeLessThanOrEqual(1);
    const bottom = () => page.locator(field).evaluate((el) => el.getBoundingClientRect().bottom);
    const rest = await bottom();
    expect(rest, 'sem teclado o campo fica na metade de baixo da cena').toBeGreaterThan(400);

    await setVisible(page, 0, 400); // teclado na tela: sobram os 400px de cima
    await expect.poll(bottom, 'acima do teclado').toBeLessThanOrEqual(400);
    expect(await bottom(), 'rente ao teclado, não no alto da tela').toBeGreaterThan(340);

    // O navegador desloca a área visível 150px para mostrar o campo: a cena devolve o que tinha subido a mais.
    await setVisible(page, 150, 400);
    await expect.poll(bottom, 'acima do teclado, área visível deslocada').toBeLessThanOrEqual(550);
    expect(await bottom(), 'rente ao teclado, área visível deslocada').toBeGreaterThan(490);

    await setVisible(page, 0, 844); // teclado fecha: tudo volta para o lugar
    await expect.poll(bottom, 'de volta ao lugar').toBeCloseTo(rest, 0);
    expect(await fromPinEnd(page, scene)).toBeLessThanOrEqual(1);
  });
}

// Girar o aparelho muda a largura: aí o recálculo tem que acontecer, e a pessoa continua na cena em que estava.
test('girar o aparelho recalcula as cenas presas e mantém a cena', async ({ page }) => {
  const pinLength = () => page.locator(FLORA).evaluate((el) => el.parentElement!.offsetHeight - (el as HTMLElement).offsetHeight);
  await scrollThrough(page, FLORA, 0.5);
  const before = await pinLength();
  await page.setViewportSize({ width: 700, height: 390 }); // deitado, ainda no layout de celular
  await expect.poll(pinLength).toBeLessThan(before * 0.6);
  expect(await sceneAtCenter(page)).toBe('flora');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(pinLength).toBe(before);
  expect(await sceneAtCenter(page)).toBe('flora');
});

// O dedo precisa de pelo menos 44px de altura para acertar: os links de contato tinham 15px.
test('links de contato e o botão do chat têm altura de toque', async ({ page }) => {
  const heights = (sel: string) => page.locator(sel).evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().height)));
  const targets = { contato: `${CONTACT} ul a`, rodape: 'footer ul a', enviar: '#chat-form button' };
  for (const [name, sel] of Object.entries(targets)) {
    const all = await heights(sel);
    expect(all.length, name).toBeGreaterThan(0);
    for (const h of all) expect(h, name).toBeGreaterThanOrEqual(44);
  }
});

// Qual dobra está aberta de verdade (a mais alta), e não só marcada; -1 se nenhuma se destaca.
const openFold = (page: Page) => page.locator('#projects [data-testid="project"]').evaluateAll((els) => {
  const h = els.map((e) => (e as HTMLElement).offsetHeight);
  const max = Math.max(...h);
  return max > 2 * Math.min(...h) ? h.indexOf(max) : -1;
});

// Um arrasto rápido andava umas três telas: a sanfona inteira passava sem abrir nenhum projeto.
test('cada arrasto rápido abre o projeto seguinte da sanfona, sem pular nenhum', async ({ page }) => {
  await scrollThrough(page, '#projects', 0.1);
  await expect.poll(() => openFold(page)).toBe(0);
  for (let i = 1; i < CASES.length; i++) {
    await swipeUp(page, 195, 700, 420);
    await expect.poll(() => openFold(page), `arrasto ${i}`).toBe(i);
    await page.waitForTimeout(400); // a rolagem assenta antes do próximo dedo
  }
});

// O toque deixa :hover e :focus-within presos na dobra tocada: a rolagem parava de abrir as outras.
test('depois de abrir e fechar uma ficha a rolagem continua abrindo os projetos', async ({ page }) => {
  await scrollThrough(page, '#projects', 0.3);
  await page.locator('#projects [data-active] button').tap();
  await expect(page.getByTestId('project-file')).toBeVisible();
  await page.goBack();
  await expect(page.getByTestId('project-file')).toBeHidden();
  await scrollThrough(page, '#projects', 0.95);
  await expect.poll(() => openFold(page)).toBe(CASES.length - 1);
});

test('no controle do GSeven, o dedo na vertical rola a ficha e o toque no botão pinta', async ({ page }) => {
  await scrollThrough(page, '#projects', 1);
  await page.locator('#projects [data-testid="project"]').nth(8).locator('button').tap();
  const studio = page.getByRole('region', { name: 'Try the GSeven controller' });
  await expect(studio.locator('canvas')).toHaveCSS('opacity', '1', { timeout: 30_000 });
  await studio.evaluate((el) => { el.closest('dialog')!.scrollTop += el.getBoundingClientRect().top; });
  const pressed = studio.locator('[aria-pressed=true]');
  const { y, height } = (await studio.locator('canvas').boundingBox())!;
  const b = { x: 310, y: y + height / 2 - 40 };
  const scroll = () => page.getByTestId('project-file').evaluate((el) => el.scrollTop);
  const before = await scroll();
  await swipeUp(page, b.x, b.y, 160);
  await expect.poll(scroll).toBeGreaterThan(before + 60);
  await expect(pressed).toHaveText(/Phoenix/);
  await studio.evaluate((el) => { el.closest('dialog')!.scrollTop += el.getBoundingClientRect().top; });
  await page.touchscreen.tap(b.x, b.y);
  await expect(pressed).toHaveText(/Inferno/);
});
