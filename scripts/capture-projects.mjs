// Captura os sites no ar para as fichas dos projetos: prints a cada meia tela e o "filme de rolagem"
// (quadros seguidos enquanto a página rola), que vira a tela do monitor e do celular no Blender.
// Uso: node scripts/capture-projects.mjs [slug...] [--pages | --shots]  → design/capturas/projetos/<slug>/ (fora do git)
// Precisa do Google Chrome instalado (channel 'chrome'); o Chromium do Playwright do projeto pode faltar.
import { chromium } from '@playwright/test';
import { mkdirSync, readdirSync, rmSync } from 'node:fs';

const SITES = {
  criptenv: 'https://criptenv.77mdevseven.tech/',
  ateliesys: 'https://ateliesys.tech/',
  'ana-julia-nail-design': 'https://anajulia.ateliesys.tech/',
  'lene-studio-beauty': 'https://lenestudiobeauty.vercel.app/',
  atrio: 'https://atrio.wdias.tech/',
  autogiro: 'https://autogiro.wdias.tech/',
  nexa: 'https://nexa.wdias.tech/',
  range77: 'https://range77.vercel.app/',
  gseven: 'https://gseven.77code.com.br/',
};
const VIEWS = {
  d: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 },
  m: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 },
};
// Páginas internas públicas: um print cada (node scripts/capture-projects.mjs --pages) → p-<nome>.png.
const PAGES = [
  ['criptenv', 'd', 'cli', 'https://criptenv.77mdevseven.tech/docs/cli/commands'],
  ['criptenv', 'd', 'integrations', 'https://criptenv.77mdevseven.tech/docs/integrations'],
  ['ateliesys', 'm', 'studio', 'https://ateliesys.tech/studiodabia'],
  ['ateliesys', 'm', 'subdomain', 'https://anasouza.ateliesys.tech/'],
  ['ateliesys', 'd', 'signin', 'https://ateliesys.tech/entrar'],
  ['nexa', 'd', 'en', 'https://nexa.wdias.tech/en'],
  ['range77', 'd', 'player', 'https://range77.vercel.app/players/br/ValCoachDemo/DEMO'],
  ['range77', 'm', 'player', 'https://range77.vercel.app/players/br/ValCoachDemo/DEMO'],
  ['range77', 'd', 'console', 'https://range77.vercel.app/console'],
];
const FILM_FRAMES = 144; // 6 s a 24 fps
const FILM_SCREENS = 3.2; // quanto o filme rola, em telas
const MAX_SHOTS = 30;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
process.chdir(new URL('..', import.meta.url).pathname); // caminhos relativos à raiz do repo
const pagesOnly = process.argv.includes('--pages');
const shotsOnly = process.argv.includes('--shots'); // refaz só os prints, sem o filme
const picked = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const slugs = pagesOnly ? [] : picked.length ? picked : Object.keys(SITES);
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--use-angle=gl-egl', '--ignore-gpu-blocklist', '--enable-gpu'], // GSeven: a cena é WebGL e, sem a placa de vídeo, trava
});
try {

  for (const [slug, v, name, url] of pagesOnly ? PAGES : []) {
    if (picked.length && !picked.includes(slug)) continue;
    const ctx = await browser.newContext(VIEWS[v]);
    const page = await ctx.newPage();
    await page.goto(url, { waitUntil: 'load', timeout: 60_000 }); // docs com conexão aberta nunca chegam a networkidle
    await sleep(6000);
    mkdirSync(`design/capturas/projetos/${slug}`, { recursive: true });
    await page.screenshot({ path: `design/capturas/projetos/${slug}/p-${v}-${name}.png` });
    await ctx.close();
    console.log(`${slug} ${v} ${name} ok`);
  }

  for (const slug of slugs) {
    const url = SITES[slug];
    if (!url) throw new Error(`slug desconhecido: ${slug}`);
    for (const [v, opts] of Object.entries(VIEWS)) {
      const out = `design/capturas/projetos/${slug}`;
      if (!shotsOnly) rmSync(`${out}/${v}-film`, { recursive: true, force: true });
      mkdirSync(`${out}/${v}-film`, { recursive: true });
      const ctx = await browser.newContext({ ...opts, reducedMotion: 'no-preference' });
      const page = await ctx.newPage();
      const h = opts.viewport.height;
      await page.goto(url, { waitUntil: 'networkidle', timeout: 60_000 });
      await page.mouse.move(opts.viewport.width / 2, h / 2);
      await sleep(5000); // entrada da hero

      // Filme: a roda do mouse anda o mesmo tanto a cada quadro (o Lenis suaviza e o scrub acompanha).
      const dy = (h * FILM_SCREENS) / FILM_FRAMES;
      for (let f = 0; f < (shotsOnly ? 0 : FILM_FRAMES); f++) {
        await page.screenshot({ path: `${out}/${v}-film/${String(f).padStart(4, '0')}.png` });
        await page.mouse.wheel(0, dy);
        await sleep(40);
      }

      // Prints: do topo ao fim, a cada 0,9 tela, esperando a animação assentar.
      // Recarrega em vez de scrollTo(0): o Lenis guarda o alvo e devolvia a página ao meio.
      for (const f of readdirSync(out)) if (f.startsWith(`${v}-`) && f.endsWith('.png')) rmSync(`${out}/${f}`);
      await page.reload({ waitUntil: 'networkidle', timeout: 60_000 });
      await sleep(5000);
      for (let i = 0; i < MAX_SHOTS; i++) {
        await page.screenshot({ path: `${out}/${v}-${String(i).padStart(2, '0')}.png` });
        const end = await page.evaluate(() => scrollY + innerHeight >= document.documentElement.scrollHeight - 4);
        if (end) break;
        for (let k = 0; k < 9; k++) { await page.mouse.wheel(0, h / 10); await sleep(60); }
        await sleep(1100);
      }
      await ctx.close();
      console.log(`${slug} ${v} ok`);
    }
  }
} finally {
  await browser.close();
}
