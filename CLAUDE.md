# 77code — portfólio DIAS77

React 19 + TypeScript + Vite 8, identidade "Case File 77". Publicado na Cloudflare (Workers static assets + Worker em `src/worker/` para o chat da Flora). O histórico das decisões está em `docs/superpowers/` (spec e plano de 2026-11-22). **`DESIGN_V1.md` é a fonte da verdade visual** (o `DESIGN_V2.md` é o estudo de outro site, só referência) (tokens, tipografia, japonês §4, elementos §5, movimento §6, texto §9); ler antes de mexer em UI.

## Comandos

| O quê | Comando |
|---|---|
| Dev (Vite, porta 5177) | `pnpm dev` (ou `docker compose up`) |
| Build | `pnpm build` (gera `dist/`) |
| Tipos | `pnpm typecheck` |
| Testes unitários + auditoria de arquivos | `pnpm test` (`node scripts/check-assets.mjs` mostra o relatório) |
| Testes no navegador | `pnpm test:e2e` (sobe o `cf:dev`) |
| Tudo | `pnpm check` (inclui o e2e: na máquina de dev, pela fila, `pesado -- pnpm check`) |
| Como na Cloudflare (local, porta 8778) | `pnpm cf:dev` (build + `wrangler dev`; aplica `public/_headers`) |
| Publicar | `pnpm run deploy` |
| Imagens derivadas | `python3 -I scripts/make-images.py` (fundo da abertura, quadros em 960px, ícones e `public/og.jpg`; a logo vem de `design/logo/77code.svg`) |
| Prévia de link dos projetos sem og:image | `python3 -I scripts/make-og.py` (Lene, AutoGiro, RANGE77 → `public/static/projects/<slug>/og.webp`) |
| Capturas dos projetos | `node scripts/capture-projects.mjs [slug...] [--shots \| --pages]` (prints e filme de rolagem dos sites no ar → `design/capturas/projetos/`, fora do git; usa o Google Chrome) |
| Mergulho da ficha | `blender -b --python scripts/make-reels.py -- <slug> --dive [--still]` (câmera da mesa noir até a tela → `public/static/projects/<slug>/dive-w|dive-t/`) |
| Filme da ficha | `blender -b --python scripts/make-film.py -- <slug> [--still] [--samples N] [--cycles]` (EEVEE: cena com os modelos da Meshy de `design/meshy/` → `film-w|film-t/`; ~2 s por quadro e ~2 GB de RAM; `--cycles` leva 23 s e 3 GB, pesado demais para este PC) |
| Versão de render dos modelos | `blender -b --python scripts/make-web-model.py -- <slug> --render` (original 8K da Meshy → `design/meshy/<slug>/render.glb`, 600 mil triângulos e textura 4K, que os filmes usam) |
| Controle 3D do GSeven | `node scripts/make-controller.mjs` (reduz o `phoenix.glb` do projeto vizinho `gseven-phoenix` → `gseven/controller.glb`); com o `pnpm dev` no ar, `node scripts/make-controller-posters.mjs` refaz as fotos usadas sem WebGL |
| Abertura da ficha | `blender -b --python scripts/make-film.py -- <slug> --open` (o modelo girando no pedestal → `open-w|open-t/`; o modelo 3D em tempo real no navegador ficou feio e saiu) |
| Todos os filmes | `bash scripts/render-films.sh [slug...]` (filme + mergulho, um projeto por vez; ~15 min cada) |

E2E contra um servidor seu em outra porta (a 8778 pode estar servindo build velho; a 8787 é de outro projeto): `pnpm build && pnpm exec wrangler dev --port 8779 --var TURNSTILE_SECRET_KEY:1x0000000000000000000000000000000AA`, depois `PLAYWRIGHT_BASE_URL=http://localhost:8779 pnpm test:e2e --workers=2`.

## Onde fica cada coisa

- `src/App.tsx`, `src/main.tsx`: montagem das cenas.
- `src/scenes/`: Loading, Opening (rolagem presa com os 40 quadros), Helix (hélice 3D de telas, logo depois da abertura), Projects (leque de dobras) e ProjectFile (ficha de um projeto; fica no estado do histórico, sem mudar o endereço), NailStudio e ControllerStudio (palcos 3D das fichas da Ana Julia e do GSeven, sobre `stage.ts`), Profile, FloraStudio, NextEpisode (contato), Header, Footer; CSS Modules ao lado.
- `src/content/`: textos e dados (`cases.ts`: os 9 projetos (capa, resumo, stack e filmes); `stories.ts`: a história de cada ficha; `profile.ts`, `contact.ts`, `jp.ts` com a tabela de japonês do DESIGN_V1.md §4).
- `src/chat/`, `src/worker/`: chat da Flora no navegador e o Worker (`POST /api/chat`, Turnstile, API do Claude).
- `src/lib/`: quadros (`frames.ts`) e movimento (`motion.ts`).
- `public/static/`: imagens e vídeos servidos em `/static/...` (provas de cada ficha em `public/static/projects/<slug>/`; troca de imagem usa nome novo, o cache é de 24 h); `public/fonts/`: Humane e Cabinet Grotesk sem alteração; as outras fontes vêm do `@fontsource/*`.
- `tests/`: unitários e auditoria (`*.test.mjs/ts`), `tests/e2e/` (Playwright), `tests/worker/`.
- `design/`: `CREDITS.md` (obrigatório para toda fonte e imagem), referências locais (gitignored: `fonts/`, `fundos-delegacia/`, `capturas/`).

## Invariantes

- Versões **exatas** no `package.json` (`pnpm add -E`).
- `pnpm-workspace.yaml` na raiz é obrigatório: sem ele o pnpm usa o `~/pnpm-workspace.yaml` e instala fora do projeto.
- Segredos só via `wrangler secret put` (`ANTHROPIC_API_KEY`, `TURNSTILE_SECRET_KEY`); **nunca** `.env` com valores no disco.
- Contrato do Worker: `POST /api/chat` `{ messages, turnstileToken }` → `{ reply, expression }`; expressões `warm, explain, happy, thinking, shock, kind, return, aval_work`.
- CSP em `public/_headers`: fontes e scripts só de `'self'` (mais Turnstile e Cloudflare Insights); nada de CDN. `blob:` só em `img-src` e `connect-src`, para as texturas embutidas dos modelos `.glb` (o GLTFLoader do three.js as lê por blob).
- `scripts/check-assets.mjs` (rodado por `pnpm test`): nenhuma referência a `/static/...` sem arquivo, nenhum arquivo em `public/static` sem uso, nenhum nome com espaço, nenhum resto do autor do site original, toda fonte de `public/fonts` em `design/CREDITS.md`. Fontes proibidas: Space Grotesk, Noto Serif JP, Noto Sans JP, Dancing Script, Kaushan Script.
- Humane e Cabinet Grotesk: usar os `.woff2` oficiais sem converter nem cortar subconjunto (licença).
- `prefers-reduced-motion: reduce`: sem pin, parallax, chuva ou poeira; quadro 40 parado; carimbos visíveis.
- Site em inglês (`<html lang="en">`); japonês só pela tabela do DESIGN_V1.md §4, via `Sfx`.
- Cena presa fica dentro de `<Pin screens={n}>` (`src/ui/Pin.tsx`, `position: sticky`) e usa `...pinned(el)` (`src/lib/motion.ts`) no ScrollTrigger; nunca `pin: true`, que no toque prende quadros depois e deixa vazar uma faixa da próxima cena. Um gatilho dela mede o trilho (`el.parentElement`), não a seção.
- Cena presa tem `height: var(--scene-h)` (100lvh), nunca `100svh`: no celular a barra do navegador some ao rolar e sobraria uma faixa vazia embaixo. Conteúdo que não pode ficar atrás da barra fica dentro de `--safe-h` (ver `tokens.css` e `tests/e2e/viewport.spec.ts`).
- Toque e teclado do celular (`tests/e2e/touch.spec.ts`): o recálculo do ScrollTrigger no resize é nosso (`registerGsap` em `src/lib/motion.ts`; só de toque, apenas mudança de largura recalcula) e uma âncora devolve a mesma cena depois de qualquer recálculo. Cena presa com campo de texto: no celular o foco estaciona no fim do pin e `followKeyboard` cuida do resto: com o teclado na tela, põe em `--kb-lift` quantos px faltam para o campo em foco aparecer acima dele (o CSS da cena sobe o conteúdo por posição, nunca por transform, que o GSAP reescreve) e, quando o teclado fecha, devolve a página ao fim do pin (o navegador rola para mostrar o campo e não volta sozinho). Área rolável dentro de cena presa não leva `data-lenis-prevent` nem `overscroll-behavior: contain` (prende o gesto na cena); o `allowNestedScroll` do Lenis cuida da roda do mouse.
- Mudou algo visual? Conferir no navegador (desktop e celular) antes de dar por pronto.
- Docs, comentários e commits em português do Brasil (`feat:`, `fix:`, `test:`, `docs:`, `chore:`).
- Nada vai para a `main` sem o Jean aprovar o PR (Workers Builds publica a `main`).
