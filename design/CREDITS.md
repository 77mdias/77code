# Créditos

## Fontes

| Fonte | Autor | Licença | Origem |
|---|---|---|---|
| Anton (Regular, Latin) | The Anton Project Authors | SIL OFL 1.1 (`public/fonts/Anton-LICENSE.txt`) | https://fontsource.org/fonts/anton/about |
| Humane (Bold, SemiBold) | Rajesh Rajput | Freeware, uso comercial liberado; os arquivos não podem ser modificados (usados sem alteração) | https://rajeshrajput.gumroad.com (pacote "HUMANE Typeface") |
| Cabinet Grotesk (Extrabold 800) | Indian Type Foundry | Fontshare Free Font License (FFL); conversão e subconjunto contam como obra derivada, por isso o `.woff2` oficial é usado sem alteração | https://www.fontshare.com/fonts/cabinet-grotesk |
| Reggae One | Fontworks Inc. | SIL OFL 1.1 (sem nome reservado) | https://fonts.google.com/specimen/Reggae+One; `public/fonts/ReggaeOne-JP.woff2` é um subconjunto só com os caracteres de `src/content/jp.ts`, gerado por `scripts/make-jp-font.py` |
| Special Elite | Astigmatic | Apache 2.0 | https://fonts.google.com/specimen/Special+Elite (pacote `@fontsource/special-elite`) |
| Familjen Grotesk | Familjen | SIL OFL 1.1 | https://fonts.google.com/specimen/Familjen+Grotesk (pacote `@fontsource/familjen-grotesk`) |

Os arquivos de Anton, Humane, Cabinet Grotesk e o subconjunto do Reggae One ficam em `public/fonts/`; as demais vêm do pacote `@fontsource/*` e o Vite as serve do próprio site.

## Código de terceiros

Pens exportados pelo Jean (pastas `design/chromatic-folds/` e `design/the-matrixanimation-timeline/`, com o `LICENSE.txt` de cada um). Serviram de base; o código do site foi reescrito na identidade do DESIGN.md.

| O quê | Autor | Licença | Origem | Onde |
|---|---|---|---|---|
| Chromatic Folds (leque de dobras: `clip-path` em zigue-zague, sombra de dobra, `flex` que abre) | Matt Cannon | MIT, © 2026 Matt Cannon | https://codepen.io/editor/matt-cannon/pen/01a1e5fd-b92a-7dcd-8735-568dbe0da3fb | `src/scenes/Projects.module.css` |
| The Matrix - animation-timeline (ideia da chuva de caracteres; refeita em canvas, sem o CSS original) | Chris Bolson | MIT, © 2026 Chris Bolson | https://codepen.io/editor/cbolson/pen/01a1d14a-b9ec-7700-85c2-5107be451f2c | `src/ui/MatrixRain.tsx` |
| Loader cat (gato sentado abanando o rabo; convertido para SVG e recolorido por `scripts/make-cat.py`) | o arquivo só registra "LottieFiles" como autor | Gratuita, conforme informado pelo Jean em 2026-11-22 (sem link da página de origem) | `design/Loader cat.json`, exportado pelo Jean | `src/ui/LoaderCat.tsx`, no rodapé |

## Imagens

- **Logo 77** (`design/logo/77code.svg`): desenho enviado pelo Jean em 2026-12-22, redesenhado em vetor por nós. Dela saem `public/favicon.svg`, `public/favicon.ico` e `public/apple-touch-icon.png` (`scripts/make-images.py`).
- **40 quadros** (`public/static/frames2/`): tirados do vídeo do próprio Jean (`euu-semmarca.mp4`), recortados para fundo transparente em 2026-11-21. Personagem do Jean.
- **Retrato** (`public/static/hero/image-4.webp`, 2752×1536): personagem do Jean, mesma arte.
- **Flora** (`public/static/char/*.webp`, `char_back3.webp`, `back2.webm`): personagem e estúdio gerados pelo Jean a partir de prompts do projeto (2026-11-21); a janela em vídeo foi montada de um vídeo que ele gerou no Kling.
- **Fundo da abertura** (`design/fundo-hero/delegacia-noir-gemini.jpeg`): gerado pelo Jean no Gemini em 2026-11-22.
- **Capturas dos projetos** (`public/static/projects/`): telas dos sites do próprio Jean (e da landing da cliente Ana Julia, feita por ele), capturadas por `scripts/capture-projects.mjs` em 2026-12-16; os prints do painel do AtelieSys vêm de `~/projects/ateliesys/public/images/prints/` (estúdio de demonstração "Studio da Bia") e as telas do app do AutoGiro de `~/projects/autogiro/public/landing/`.
- **Vídeos das fichas** (`public/static/projects/<slug>/reel.mp4` e `reel.webp`): renderizados por nós no Blender 5.3 (`scripts/make-reels.py`), cena procedural sem modelo de terceiros; nas telas, o filme de rolagem dos próprios sites.
- **Clipes reaproveitados dos projetos do Jean** (`public/static/projects/<slug>/*.mp4` fora o `reel`): filme do ritual da Ana Julia e filme/hero do Átrio (Blender, com modelos gerados na Meshy pelo Jean; uso comercial coberto pela assinatura paga dele), logo 3D da Nexa (Blender + HyperFrames) e o loop da hero do CriptEnv (gerado para a marca).
- **Derivadas** (geradas por `scripts/make-images.py`): `public/static/opening/bg-*.webp` (do fundo da abertura), `public/static/frames2/m/` (os 40 quadros em 960px) e `public/og.jpg` (fundo + quadro 40 + logo + "DIAS77" desenhado com a Humane Bold; a fonte não é alterada nem distribuída).
- **Ficha contada na rolagem da Ana Julia** (`public/static/projects/ana-julia-nail-design/`): fotos dos trabalhos dela (`work/`), dos posts públicos e usadas com o aceite dela (confirmado pelo Jean em 2026-12-16); `nail.glb` (malha procedural do site dela, feita pelo Jean); `bottle.glb` (vidro de esmalte gerado na Meshy pelo Jean e reduzido no Blender; uso comercial coberto pela assinatura paga da Meshy); `monogram.svg` (logo dela redesenhado em vetor pelo Jean); `ritual-w/`, `ritual-t/` (filme do Blender do site dela, reamostrado) e `dive-w/`, `dive-t/` (renderizados por `scripts/make-reels.py --dive`).
- **Modelos 3D das fichas** (`design/meshy/`, fora do git; IDs e prompts em `design/meshy/tasks.json`): gerados por nós na Meshy (text-to-3d, meshy-7.5, geometria Ultra 4K, textura 8K com PBR) em 2026-12-16: cofre (CriptEnv), agenda de couro (AtelieSys), secador (Lene), carro (AutoGiro), escultura de nós (Nexa), headset (RANGE77) e os extras (rack, sino, tesoura, chave, braço robótico, mouse). Uso comercial coberto pela assinatura paga da Meshy do Jean (confirmado por ele em 2026-12-16). Átrio: a casa e a chave do próprio projeto (Meshy, geradas pelo Jean), na abertura em filme.
- **Filmes das fichas** (`open-w/`, `open-t/`, `film-w/`, `film-t/`, `dive-w/`, `dive-t/`): renderizados por nós no Blender 5.3 (`scripts/make-film.py`, `scripts/make-reels.py --dive`); o do Átrio é o filme "Como funciona" do próprio site, reamostrado.
- **GSeven** (`public/static/projects/gseven/`): capturas, prévia de link e modelo do controle (`phoenix.glb`, feito em Python no projeto `gseven-phoenix`) são do próprio site do Jean; `controller.glb` é esse modelo reduzido (`scripts/make-controller.mjs`) e `controller-*.webp` são fotos da nossa cena 3D (`scripts/make-controller-posters.mjs`); filmes renderizados por nós no Blender 5.3 em 2026-12-27.


- **Prévias de link nas dobras do leque** (`public/static/projects/<slug>/og.webp`): a `og:image` dos sites do próprio Jean (CriptEnv, AtelieSys, Ana Julia, Átrio, Nexa), baixada em 2026-12-16 e convertida para WebP.
- **Prévias criadas por nós** (`public/static/projects/{lene-studio-beauty,autogiro,range77}/og.webp`, `scripts/make-og.py`): para os três sites sem og:image, com o logo e uma imagem real de cada site; letras desenhadas na imagem com Playfair Display (OFL, baixada do google/fonts), Inter (OFL, do sistema) e JetBrains Mono (OFL, do repositório do RANGE77). Nenhuma dessas fontes vai para `public/fonts`.
- **Ana Julia Nail Design**. O leque de unhas, o modelo, as cinco pinceladas e o pôster vêm da landing original da Ana Julia. A fonte Bodoni Moda (arquivos `bodoni-moda-latin-opsz-*.woff2`) vem do Fontsource sob a SIL Open Font License 1.1, incluída em `public/fonts/Bodoni-Moda-LICENSE.txt`.
