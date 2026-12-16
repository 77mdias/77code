// Prova da ficha: print (.webp) ou vídeo curto (.mp4, com poster). `tall`: captura de celular, em pé.
export type Exhibit = { src: string; alt: string; caption: string; tall?: boolean; poster?: string };
export type Chapter = { title: string; text: string; exhibit?: Exhibit };

// Filme por rolagem: pasta com 001.webp…NNN.webp. Escrito como frames(pasta, N) para o
// scripts/check-assets.mjs conferir cada quadro.
export type Frames = { dir: string; count: number };
const frames = (dir: string, count: number): Frames => ({ dir, count });
export type Beat = { title: string; text: string };
export type FrameFilm = { wide: Frames; tall: Frames; beats: Beat[] };

// Ficha contada na rolagem: cenas presas na ordem da história (os capítulos de `story` dão o texto).
// abertura em 3D → o caso (fotos) → a identidade (máscara que cresce) → filme do Blender → mergulho no site.
export type Episode = {
  models: { nail: string; bottle: string }; // abertura 3D (Three.js)
  photos: Exhibit[];
  reveal: { image: string; imageTall: string; logo: string; alt: string };
  ritual: FrameFilm;
  dive: FrameFilm;
  strip: Exhibit[];
};

export type CaseFile = {
  slug: 'criptenv' | 'ateliesys' | 'ana-julia-nail-design' | 'lene-studio-beauty' | 'atrio' | 'autogiro' | 'nexa' | 'range77';
  number: number;
  name: string;
  theCase: string;
  clues: string[];
  solution: string;
  stack: string[];
  url: string | null;
  screenshot: { desktop: string; mobile: string };
  meta: { type: string; year: string; role: string; status: string };
  // Prova A: a mesa do Blender com o site rolando no monitor e no celular (scripts/make-reels.py).
  reel?: { video: string; poster: string }; // a ficha contada na rolagem (episode) não usa
  story: Chapter[];
  board: Exhibit[];
  episode?: Episode;
};

// Fatos tirados das notas do projeto e dos repositórios (2026-12-16); nada de pesquisa, métrica ou depoimento inventado.
export const CASES: readonly CaseFile[] = [
  {
    slug: 'criptenv',
    number: 1,
    name: 'CRIPTENV',
    theCase: 'Teams need to manage .env files and API keys without handing their secrets to a server.',
    clues: [
      'Secrets must be encrypted on the device before anything leaves it.',
      'The vault password is created on the client and never sent to the API.',
      'The workflow is CLI-first, with a web dashboard and CI usage.',
    ],
    solution:
      'An open source alternative to Doppler and Infisical. Secrets are encrypted with AES-256-GCM on the device, so the server only stores encrypted blobs. It adds blob versioning, an audit trail and team invitations, and runs on my own VPS behind Cloudflare.',
    stack: ['Python', 'FastAPI', 'Next.js', 'TypeScript', 'PostgreSQL', 'Docker', 'Cloudflare'],
    url: 'https://criptenv.77mdevseven.tech',
    screenshot: { desktop: '/static/projects/criptenv.jpg', mobile: '/static/projects/criptenv-mobile.jpg' },
    meta: { type: 'Open source product (MIT)', year: '2026', role: 'Product, design, code and infrastructure', status: 'Live' },
    reel: { video: '/static/projects/criptenv/reel.mp4', poster: '/static/projects/criptenv/reel.webp' },
    story: [
      {
        title: 'Secrets everywhere',
        text: 'Secrets tend to live in .env files on several machines, in chat messages and in hosting dashboards, with no central control. CriptEnv started in April 2026 as a monorepo: a Python and FastAPI API and a Next.js dashboard. On day one the frontend moved to Cloudflare, and the API went to my own VPS behind it.',
        exhibit: {
          src: '/static/projects/criptenv/vault.webp',
          alt: 'CriptEnv landing section showing loose .env values turning into a sealed vault',
          caption: 'From a loose .env to a sealed vault: the problem, told on the landing.',
        },
      },
      {
        title: 'The server sees nothing',
        text: 'The rule was zero-knowledge. The vault password is created on the client, a key is derived with PBKDF2-SHA256 and every secret is encrypted with AES-256-GCM before it leaves the device. That rule shaped other features too: syncing to Vercel, Render or Cloudflare Workers is one-way and runs on the client, because the server never has the key.',
        exhibit: {
          src: '/static/projects/criptenv/integrations.webp',
          alt: 'CriptEnv docs page about integrations with GitHub Actions, Vercel and Cloudflare Workers',
          caption: 'Integrations run on the client: the server only ever holds ciphertext.',
        },
      },
      {
        title: 'One environment per worktree',
        text: 'Running several coding agents in parallel meant one git worktree each, and each needed its own secrets. So I built child environments: a child inherits from its parent, stores only what changes, and depth stops at three. Each inherited value is decrypted with the key of the environment it came from, so zero-knowledge still holds. A child can also expire on its own.',
        exhibit: {
          src: '/static/projects/criptenv/cli.webp',
          alt: 'CriptEnv CLI command reference in the documentation',
          caption: 'The CLI is the front door: init, login, set, pull, run.',
        },
      },
      {
        title: 'Used every day',
        text: 'The CLI ships on PyPI and as a container image, and my other products load their secrets with criptenv run when the container starts, with no .env on disk. A late SEO bug left a rule behind: the landing waited for a client-only animation loader, so the server HTML had no heading. Now content is never client-only; only the animation is.',
        exhibit: {
          src: '/static/projects/criptenv/hero.mp4',
          poster: '/static/projects/criptenv/hero.webp',
          alt: 'Generated hero loop of the CriptEnv landing: a stone vault with light and particles',
          caption: 'The hero loop of the landing, generated for the brand.',
        },
      },
    ],
    board: [
      {
        src: '/static/projects/criptenv/home-mobile.webp',
        tall: true,
        alt: 'CriptEnv landing on a phone',
        caption: 'The landing on a phone.',
      },
      {
        src: '/static/projects/criptenv/remote.webp',
        alt: 'CriptEnv section explaining the remote vault with a terminal session',
        caption: 'A remote vault with zero plaintext on the server, from the terminal to the deploy.',
      },
      {
        src: '/static/projects/criptenv/results.webp',
        alt: 'CriptEnv landing showing the dashboard on desktop and on a phone',
        caption: 'You only see results: the dashboard, on desktop and on a phone.',
      },
      {
        src: '/static/projects/criptenv/features-mobile.webp',
        tall: true,
        alt: 'CriptEnv feature list on a phone',
        caption: 'Features on a phone: zero-knowledge, remote CLI, team sync.',
      },
    ],
  },
  {
    slug: 'ateliesys',
    number: 2,
    name: 'ATELIESYS',
    theCase: 'Beauty studios (nails, brows, lashes and hair) need online booking that fits the way they already confirm on WhatsApp.',
    clues: [
      'Each studio needs its own booking link and subdomain.',
      'Clients pick a service and a time; the studio confirms on WhatsApp.',
      'Deposits are paid by Pix through Stripe Connect.',
    ],
    solution:
      'A multi-tenant SaaS with an agenda, teams, a WhatsApp assistant on the official Cloud API that answers and books for the studio, and monthly or yearly plans. It also shows what each service costs, what is left over and what to charge for the profit the studio wants. It runs on my own VPS, with a synthetic test of the main flow every 15 minutes.',
    stack: ['Next.js', 'TypeScript', 'PostgreSQL', 'Stripe', 'WhatsApp Cloud API', 'OpenAI', 'Docker'],
    url: 'https://ateliesys.tech',
    screenshot: { desktop: '/static/projects/ateliesys.jpg', mobile: '/static/projects/ateliesys-mobile.jpg' },
    meta: { type: 'SaaS product', year: '2026', role: 'Product, design, code and infrastructure', status: 'Live' },
    reel: { video: '/static/projects/ateliesys/reel.mp4', poster: '/static/projects/ateliesys/reel.webp' },
    story: [
      {
        title: 'From nails to studios',
        text: 'It started on 2026-11-05 as NailStack, for nail designers only. Two days later it became AtelieSys and opened to every kind of beauty studio. The free plan shipped first: a public booking link and an agenda, where the studio confirms on its own WhatsApp.',
        exhibit: {
          src: '/static/projects/ateliesys/booking.webp',
          tall: true,
          alt: 'Public booking page of the demo studio on a phone, with day and time slots',
          caption: 'The public booking link of the demo studio: service, day, time.',
        },
      },
      {
        title: 'Leaving the managed stack',
        text: 'The first production ran on Vercel and Supabase. On 2026-11-09 I moved everything to my own VPS: Caddy, Postgres with no public port, and n8n only on the internal network. Caddy gives each studio a subdomain with a wildcard certificate. Deposits are direct charges on Stripe Connect, so the money goes straight to the studio.',
        exhibit: {
          src: '/static/projects/ateliesys/agenda.webp',
          alt: 'AtelieSys panel showing the weekly agenda of a studio',
          caption: 'The agenda in the studio panel.',
        },
      },
      {
        title: 'An AI on WhatsApp',
        text: 'The AI secretary runs on the official WhatsApp Cloud API and uses Claude with strict tool use to check times and book. The hard part was trust: each turn has a fixed time budget, the AI pauses when the owner replies by hand, and voice notes are transcribed before it answers. The in-panel assistant follows the same idea: it saves nothing until someone taps Confirm.',
        exhibit: {
          src: '/static/projects/ateliesys/handoff.webp',
          tall: true,
          alt: 'WhatsApp conversation where the AI secretary passes a request to the studio owner',
          caption: 'When a request needs the owner, the AI says so and steps aside.',
        },
      },
      {
        title: 'Running the whole studio',
        text: 'Later waves turned it into the front desk: a receptionist role, team members paid by commission or renting a chair, cash register, stock, and contracts stored encrypted. Data deletion follows Brazil’s LGPD. Pull requests get a fast CI, the full database and browser suites run every night on a self-hosted runner, and a synthetic test checks booking every 15 minutes.',
        exhibit: {
          src: '/static/projects/ateliesys/requests.webp',
          alt: 'AtelieSys panel with the list of new booking requests',
          caption: 'New requests land in the panel, ready to confirm or move.',
        },
      },
    ],
    board: [
      {
        src: '/static/projects/ateliesys/chapter.webp',
        alt: 'AtelieSys landing chapter with a real booking replayed on a 3D phone',
        caption: 'The landing replays a real booking on a 3D phone, step by step as you scroll.',
      },
      {
        src: '/static/projects/ateliesys/today.webp',
        tall: true,
        alt: 'AtelieSys panel on a phone showing today’s bookings',
        caption: 'The day at a glance, on the owner’s phone.',
      },
      {
        src: '/static/projects/ateliesys/secretary.webp',
        alt: 'Settings page of the AI secretary in the AtelieSys panel',
        caption: 'The studio decides how the AI secretary talks and what it may do.',
      },
      {
        src: '/static/projects/ateliesys/costs.webp',
        alt: 'AtelieSys landing chapter with a laptop rendered in Blender showing the cost screens',
        caption: 'The costs chapter: a laptop rendered in Blender shows what each service costs.',
      },
      {
        src: '/static/projects/ateliesys/signin.webp',
        alt: 'AtelieSys sign-in screen next to a booking scene',
        caption: 'Even the sign-in screen tells the product story.',
      },
    ],
  },
  {
    slug: 'ana-julia-nail-design',
    number: 3,
    name: 'ANA JULIA NAIL DESIGN',
    theCase: 'Ana Julia, a nail designer in Presidente Prudente, needed a page that presents her work and sends visitors straight to her online booking.',
    clues: [
      'She already takes bookings on her AtelieSys page, so every booking button had to lead there.',
      'Her work lives in public Instagram posts: photos and captions had to come from there, with no invented reviews.',
      'Most visitors arrive on a phone, and the page must stay complete with no motion and no JavaScript.',
    ],
    solution:
      'A one-page site in Vite and plain JavaScript, with GSAP and Lenis for scroll and Three.js only in the hero, where five 3D nails change color. A scroll film rendered in Blender, "The ritual", shows a manicure in four steps, and a horizontal gallery shows ten real pieces of her work. It runs as a static Cloudflare Worker with a strict CSP.',
    stack: ['Vite', 'JavaScript', 'GSAP', 'Lenis', 'Three.js', 'Blender', 'Cloudflare Workers'],
    url: 'https://anajulia.ateliesys.tech',
    screenshot: {
      desktop: '/static/projects/ana-julia-nail-design/cover.webp',
      mobile: '/static/projects/ana-julia-nail-design/cover-mobile.webp',
    },
    meta: { type: 'Client website', year: '2026', role: 'Art direction, 3D, motion and code', status: 'Live' },
    story: [
      {
        title: 'Real content only',
        text: 'The brief was simple: only what is true. Sixteen photos and twelve captions came from her public posts, and the services and durations from her booking page. There are no made-up reviews and no generated people, and the footer says which images are illustrations.'
      },
      {
        title: 'The oval',
        text: 'The art direction grew from the oval in her logo: double oval frames, arch masks and the four-point star as a marker. The palette is cream, deep wine and rose gold, with Bodoni Moda for headlines and Jost for text. I redrew her logo as a vector monogram, because the thin letters of the original got lost at icon size.'
      },
      {
        title: 'The ritual film',
        text: 'The film was rendered in Blender as 180 wide frames for desktop and 120 tall frames for phones, with three models made in Meshy: the nail lamp, a polish bottle and a gel jar. The 3D nails in the hero are a procedural mesh, so they stay light. The film background is the exact page color, so the frames melt into the page.'
      },
      {
        title: 'Built to fail well',
        text: 'With reduced motion or no JavaScript, the hero shows a poster, the film becomes four frames with text and the gallery becomes a strip you swipe. A smoke script checks console errors, the CSP and network requests in four modes. It shipped the day it started, on a subdomain next to her booking page.'
      },
    ],
    board: [],
    episode: {
      models: { nail: '/static/projects/ana-julia-nail-design/nail.glb', bottle: '/static/projects/ana-julia-nail-design/bottle.glb' },
      photos: [
        { src: '/static/projects/ana-julia-nail-design/work/azul-cobalto.webp', alt: 'Cobalt blue nails by Ana Julia', caption: 'Cobalt blue' },
        { src: '/static/projects/ana-julia-nail-design/work/francesinha-flor-3d.webp', alt: 'French tips with a 3D flower', caption: 'French tip, 3D flower' },
        { src: '/static/projects/ana-julia-nail-design/work/laco-3d.webp', alt: 'Nails with a 3D bow', caption: '3D bow' },
        { src: '/static/projects/ana-julia-nail-design/work/marrom-dourado.webp', alt: 'Brown and gold nails', caption: 'Brown and gold' },
        { src: '/static/projects/ana-julia-nail-design/work/branco-e-perolas.webp', alt: 'White nails with pearls', caption: 'White and pearls' },
      ],
      reveal: { image: '/static/projects/ana-julia-nail-design/hero.webp', imageTall: '/static/projects/ana-julia-nail-design/cover-mobile.webp', logo: '/static/projects/ana-julia-nail-design/monogram.svg', alt: 'Ana Julia landing hero with five 3D nails' },
      ritual: {
        wide: frames('/static/projects/ana-julia-nail-design/ritual-w/', 120),
        tall: frames('/static/projects/ana-julia-nail-design/ritual-t/', 90),
        beats: [
          { title: 'F1 mold', text: 'The gel goes into the mold and sets on the nail.' },
          { title: 'Gel color', text: 'Color goes on in thin coats, from cuticle to tip.' },
          { title: 'Curing', text: 'Each coat cures under the LED lamp.' },
          { title: 'Art', text: 'French tips, 3D bows, flowers and the final shine.' },
        ],
      },
      dive: {
        wide: frames('/static/projects/ana-julia-nail-design/dive-w/', 120),
        tall: frames('/static/projects/ana-julia-nail-design/dive-t/', 90),
        beats: [
          { title: 'The desk', text: 'Her real site, rolling on a monitor and a phone.' },
          { title: 'Inside', text: 'Into the page: wine, cream and her signature.' },
        ],
      },
      strip: [
        { src: '/static/projects/ana-julia-nail-design/cover-mobile.webp', tall: true, alt: 'Hero with 3D nails on a phone', caption: 'Hero on a phone' },
        { src: '/static/projects/ana-julia-nail-design/hero-mobile.webp', tall: true, alt: 'About section in an arch frame on a phone', caption: 'The arch frames' },
        { src: '/static/projects/ana-julia-nail-design/gallery.webp', alt: 'Gallery of her real work', caption: 'Ten real pieces' },
        { src: '/static/projects/ana-julia-nail-design/ritual-mobile.webp', tall: true, alt: 'The ritual film in its tall version', caption: 'A taller film for phones' },
        { src: '/static/projects/ana-julia-nail-design/book.webp', alt: 'Three taps to book', caption: 'Three taps to book' },
        { src: '/static/projects/ana-julia-nail-design/cabin.webp', alt: 'Ritual frame with the nail lamp', caption: 'Curing in the lamp' },
      ],
    },
  },
  {
    slug: 'lene-studio-beauty',
    number: 4,
    name: 'LENE STUDIO BEAUTY',
    theCase: 'A hair salon in Presidente Prudente needed a website that presents its work and takes bookings on WhatsApp.',
    clues: [
      'It must work well on a phone, with one button straight to the chat.',
      'Services are shown with their duration, next to a before and after slider.',
      "Reviews arrive through WhatsApp and are published with the owner's approval.",
    ],
    solution:
      "A fast website with a gallery, the owner's story, opening hours and a Google Maps route to the salon. Security headers (HSTS with preload, CSP, frame protection) and a CI/CD pipeline come included.",
    stack: ['Next.js', 'Tailwind CSS', 'Vercel'],
    url: 'https://lenestudiobeauty.vercel.app/',
    screenshot: {
      desktop: '/static/projects/lenestudiobeauty.jpg',
      mobile: '/static/projects/lene-studio-beauty/cover-mobile.webp',
    },
    meta: { type: 'Client website', year: '2026', role: 'Design, code and CI/CD', status: 'Live' },
    reel: { video: '/static/projects/lene-studio-beauty/reel.mp4', poster: '/static/projects/lene-studio-beauty/reel.webp' },
    story: [
      {
        title: 'One button to the chat',
        text: 'The salon takes every booking on WhatsApp, so the page had one job: get a visitor to the chat. The call to action sits in the hero and in a floating button on every screen. There is no backend at all: the page is fully static.',
        exhibit: {
          src: '/static/projects/lene-studio-beauty/chat-mobile.webp',
          tall: true,
          alt: 'Lene Studio Beauty services on a phone, with the floating WhatsApp button',
          caption: 'The floating chat button follows the visitor on every screen.',
        },
      },
      {
        title: 'Show the work',
        text: 'Hair work sells with proof, so the page puts the services and how long each one takes next to a before and after slider and a gallery of work done in the salon. The owner’s story, opening hours and a Google Maps route close the page.',
        exhibit: {
          src: '/static/projects/lene-studio-beauty/services.webp',
          alt: 'Services section with the duration of each service',
          caption: 'Services with how long each one takes.',
        },
      },
      {
        title: 'Security on a static page',
        text: 'Even a static page got real security headers: a strict CSP, HSTS with preload, frame protection, nosniff and a referrer policy. The image optimizer accepts no remote origins. The CI fails the build on any critical vulnerability, scans the code and history for leaked secrets with Gitleaks, and runs CodeQL every week.',
        exhibit: {
          src: '/static/projects/lene-studio-beauty/before-after.webp',
          alt: 'Before and after slider of a hair treatment',
          caption: 'Before and after, side by side.',
        },
      },
      {
        title: 'Motion, then tests',
        text: 'Animations came in a second pass, with GSAP and AOS, after the content was right. Unit and component tests run on Vitest and Testing Library, and Playwright covers the page end to end. Every push to main deploys on Vercel, and every pull request gets a preview.',
        exhibit: {
          src: '/static/projects/lene-studio-beauty/slider-mobile.webp',
          tall: true,
          alt: 'Before and after slider of a hair treatment on a phone',
          caption: 'The before and after slider works by touch on a phone.',
        },
      },
    ],
    board: [
      {
        src: '/static/projects/lene-studio-beauty/gallery.webp',
        alt: 'Gallery of hair work done in the salon',
        caption: 'Work done in the salon.',
      },
      {
        src: '/static/projects/lene-studio-beauty/about.webp',
        alt: 'Section with the owner’s story',
        caption: 'The owner’s story, in her own words.',
      },
    ],
  },
  {
    slug: 'atrio',
    number: 5,
    name: 'ÁTRIO',
    theCase: 'An AI WhatsApp agent for real estate agencies needed a page that sells it and meets what Meta and Google ask of an app: privacy, terms and data deletion pages.',
    clues: [
      'The page could state only product facts: no numbers, testimonials, client logos or awards.',
      'The privacy policy promises no tracking cookies, so the page ships no analytics or ad pixels.',
      'The product had to look like real estate, not like a blue robot.',
    ],
    solution:
      'A landing for Sofia, the agent that answers leads on the official WhatsApp, qualifies them, books the visit in the broker’s Google Calendar and hands the lead over. The hero is a Three.js scene with 3D models of a house, a key, a phone and a calendar. In "How it works" the section pins and the scroll plays a Blender film through the four steps.',
    stack: ['Next.js', 'TypeScript', 'Tailwind CSS', 'GSAP', 'Lenis', 'Three.js', 'Blender', 'Cloudflare Workers'],
    url: 'https://atrio.wdias.tech',
    screenshot: { desktop: '/static/projects/atrio/cover.webp', mobile: '/static/projects/atrio/cover-mobile.webp' },
    meta: { type: 'Product landing page', year: '2026', role: 'Art direction, 3D, motion and code', status: 'Live' },
    reel: { video: '/static/projects/atrio/reel.mp4', poster: '/static/projects/atrio/reel.webp' },
    story: [
      {
        title: 'Its own address',
        text: 'The agent first lived as a section of the Nexa company site, together with the legal pages Meta and Google require. On 2026-12-14 it became a product with its own name, site and public repository. The legal pages moved with it, and the old addresses answer with a permanent redirect.',
        exhibit: {
          src: '/static/projects/atrio/hero.mp4',
          poster: '/static/projects/atrio/hero.webp',
          alt: 'Blender render of the Átrio hero: a house, a key, a phone and a calendar on paper',
          caption: 'The hero rendered in Blender, for phones without WebGL.',
        },
      },
      {
        title: 'Paper and brass',
        text: 'The art direction is paper and graphite with emerald and brass, like an architect’s model, not a blue robot. The 3D models were made in Meshy and the photos in Gemini. Every line of copy lives in one file, so the facts-only rule is easy to review.',
        exhibit: {
          src: '/static/projects/atrio/features.webp',
          alt: 'Átrio features section on paper with emerald details',
          caption: 'What Sofia does, and what she never invents.',
        },
      },
      {
        title: 'Frames on scroll',
        text: 'After the first version the brief changed: "How it works" should play real Blender scenes as you scroll. The section now pins and steps through 180 frames on desktop and 120 on phones. On weak phones the hero switches to a rendered video, and with reduced motion it becomes a still image.',
        exhibit: {
          src: '/static/projects/atrio/flow.mp4',
          poster: '/static/projects/atrio/flow.webp',
          alt: 'Blender film: a phone receives messages and a calendar fills in',
          caption: 'The 180 frames of "How it works", played here as a video.',
        },
      },
      {
        title: 'Built in a day',
        text: 'It went from first commit to live in a single day, after a code review and a security review with no blockers left. On the public URL, Lighthouse scored 90, 100, 100 and 100 on mobile and 100 across the board on desktop, with no layout shift. Every push to main deploys through GitHub Actions.',
        exhibit: {
          src: '/static/projects/atrio/chat-mobile.webp',
          tall: true,
          alt: 'Átrio section with Sofia’s WhatsApp conversation on a phone',
          caption: 'A conversation, not a form: Sofia’s chat, on a phone.',
        },
      },
    ],
    board: [
      {
        src: '/static/projects/atrio/steps.webp',
        alt: 'Átrio "How it works" section pinned mid-film',
        caption: 'Four steps: message, qualification, visit, broker.',
      },
      {
        src: '/static/projects/atrio/steps-mobile.webp',
        tall: true,
        alt: 'The "How it works" film in its tall version on a phone',
        caption: 'A taller film for phones.',
      },
      {
        src: '/static/projects/atrio/security.webp',
        alt: 'Átrio section about security and privacy',
        caption: 'Privacy as a selling point: no tracking cookies on the page.',
      },
    ],
  },
  {
    slug: 'autogiro',
    number: 6,
    name: 'AUTOGIRO',
    theCase: 'Small used-car dealers need to put their stock online and share it with buyers, without the big systems they find complicated and expensive.',
    clues: [
      'Many dealers are not used to modern websites, so the product has to be plain and large.',
      'A car must be listed from the phone in about a minute, with no training.',
      'A financing request carries the buyer’s driver’s license, which is personal data under Brazil’s LGPD.',
    ],
    solution:
      'A mobile-first PWA where each dealer lists cars with photos and gets a public store page and a link per car. Buyers message the store on WhatsApp or ask for a financing simulation, attaching their license with consent. The license goes to a private bucket, opens only through a 5-minute signed link and is deleted by a scheduled job. Bigger stores get sellers, approvals, sales and commissions.',
    stack: ['Next.js', 'TypeScript', 'Tailwind CSS', 'Drizzle', 'PostgreSQL', 'Better Auth', 'Cloudflare Workers'],
    url: 'https://autogiro.wdias.tech',
    screenshot: { desktop: '/static/projects/autogiro/cover.webp', mobile: '/static/projects/autogiro/cover-mobile.webp' },
    meta: { type: 'SaaS product', year: '2026', role: 'Product, code and infrastructure, with a partner on sales', status: 'Live' },
    reel: { video: '/static/projects/autogiro/reel.mp4', poster: '/static/projects/autogiro/reel.webp' },
    story: [
      {
        title: 'Drop the showroom',
        text: 'The first landing was a 3D showroom with a car model and scroll effects. On 2026-11-04 I replaced it with a page you read top to bottom: large text, 56 px touch targets and the same "try it free" button at the top, in the middle and at the end. It removed about 28 MB of 3D assets and fits a buyer who rarely uses modern sites.',
        exhibit: {
          src: '/static/projects/autogiro/features-mobile.webp',
          tall: true,
          alt: 'AutoGiro landing on a phone listing what it does, in large text',
          caption: 'Large text and big buttons, on purpose.',
        },
      },
      {
        title: 'Payments that cannot drift',
        text: 'Billing runs on Asaas, a Brazilian payment provider, with a webhook that turns stores on and off. Each event is recorded and applied in the same transaction, so a resent event does nothing and a failure rolls back and is retried. An overdue payment pauses the dashboard and the public store at once.',
        exhibit: {
          src: '/static/projects/autogiro/stock.webp',
          tall: true,
          alt: 'AutoGiro app screen with the dealer’s stock of cars',
          caption: 'The stock screen, where the dealer runs the store.',
        },
      },
      {
        title: 'Off Vercel, onto a Worker',
        text: 'On 2026-11-16 I moved the app to a Cloudflare Worker through vinext, which runs Next.js on Vite. Auth.js did not run there, so login moved to Better Auth, and email accounts kept their ids and password hashes. The database connects per request through Hyperdrive, and the cleanup job runs inside the Worker itself.',
        exhibit: {
          src: '/static/projects/autogiro/steps.webp',
          alt: 'AutoGiro landing section with three steps shown on real app screens',
          caption: 'Three steps, shown with the real screens.',
        },
      },
      {
        title: 'One store, many sellers',
        text: 'Every row carries a store id that comes only from the session, never from the request, so stores never see each other’s data. Sellers have their own cars and leads, and their edits become requests the manager approves. Marking a car as sold records the sale and the seller, which feeds a monthly commissions view.',
        exhibit: {
          src: '/static/projects/autogiro/leads.webp',
          alt: 'AutoGiro screen of interested buyers, with the automatic deletion notice under Brazil’s LGPD',
          caption: 'Interested buyers arrive with the license attached, and the deletion clock is already running.',
        },
      },
    ],
    board: [
      {
        src: '/static/projects/autogiro/listing.webp',
        tall: true,
        alt: 'AutoGiro form to list a car from the phone',
        caption: 'Listing a car: photos, price and details from the phone.',
      },
      {
        src: '/static/projects/autogiro/why.webp',
        alt: 'AutoGiro landing section with what it does for the store',
        caption: 'What it does for a small dealer, in plain words.',
      },
    ],
  },
  {
    slug: 'nexa',
    number: 7,
    name: 'NEXA',
    theCase: 'A two-person software company, one on code and one on sales, needed a site that explains what it builds and shows real projects, in Portuguese and English.',
    clues: [
      'The logo already existed, so the palette had to come from it.',
      'The main buttons had to lead to the sales partner’s WhatsApp, the channel buyers already use.',
      'The site has no database and no secrets, so a single Worker is enough.',
    ],
    solution:
      'A bilingual site that reads like the canvas of an automation editor: nodes with ports and a wire that links a problem to a system. It shows live projects and the Átrio product, and the hero has a 3D animated logo. It runs on Next.js on Cloudflare Workers, and every push to main deploys.',
    stack: ['Next.js', 'TypeScript', 'Tailwind CSS', 'vinext', 'Cloudflare Workers', 'Blender', 'HyperFrames'],
    url: 'https://nexa.wdias.tech/en',
    screenshot: { desktop: '/static/projects/nexa/cover.webp', mobile: '/static/projects/nexa/cover-mobile.webp' },
    meta: { type: 'Company website', year: '2026', role: 'Design system, design and code', status: 'Live' },
    reel: { video: '/static/projects/nexa/reel.mp4', poster: '/static/projects/nexa/reel.webp' },
    story: [
      {
        title: 'The logo wins',
        text: 'The design system came from two studies of reference sites, keeping their technique and rhythm but none of their text, images or code. The first proposal used lime, and it fought with the logo the company already had. So the palette moved to the logo’s cyan and blue, with Archivo, Figtree and JetBrains Mono for type.',
        exhibit: {
          src: '/static/projects/nexa/services.webp',
          alt: 'Nexa services section with cards in the logo’s blue',
          caption: 'Cards with ports, in the logo’s cyan and blue.',
        },
      },
      {
        title: 'A canvas of nodes',
        text: 'The concept is an automation editor: each section is a node, and a wire runs down the page from the problem to the system. All motion lives in one small client file: scroll reveals, the wire, the hiding nav, the project rail and the footer letters. Without JavaScript the page is complete and still.',
        exhibit: {
          src: '/static/projects/nexa/process.webp',
          alt: 'Nexa process section with a wire linking the steps',
          caption: 'A wire that runs from the problem to the system.',
        },
      },
      {
        title: 'A logo in 3D',
        text: 'The animated logo was planned in Rive, but its current plan adds a watermark. I modeled it in Blender instead and put it together in HyperFrames: transparent videos play over the official SVG, a 2.4-second intro and a 6-second loop, about 500 KB in total. The logo was also redrawn as a vector.',
        exhibit: {
          src: '/static/projects/nexa/logo.mp4',
          poster: '/static/projects/nexa/logo.webp',
          alt: 'The Nexa N logo in 3D with a blue orbit, rendered in Blender',
          caption: 'The 6-second loop of the logo, modeled in Blender.',
        },
      },
      {
        title: 'Two languages, one Worker',
        text: 'Portuguese lives at / and English at /en, each with its own root layout, so the page language is right in the server HTML. Both content files share one type, so a missing translation fails the build. It reuses the AutoGiro setup: Next.js on a Cloudflare Worker through vinext, with HTTPS forced in the Worker.',
        exhibit: {
          src: '/static/projects/nexa/process-mobile.webp',
          tall: true,
          alt: 'Nexa process steps linked by a wire, on a phone',
          caption: 'The wire on a phone: from the first chat to delivery.',
        },
      },
    ],
    board: [
      {
        src: '/static/projects/nexa/projects.webp',
        alt: 'Nexa horizontal rail with real projects',
        caption: 'Real systems in production, on a horizontal rail.',
      },
      {
        src: '/static/projects/nexa/services-mobile.webp',
        tall: true,
        alt: 'Nexa services as nodes on a phone',
        caption: 'Services as nodes on a canvas.',
      },
    ],
  },
  {
    slug: 'range77',
    number: 8,
    name: 'RANGE77',
    theCase: 'Sending raw match data to a language model costs tokens and lets it invent numbers.',
    clues: [
      "Match data comes in Riot's official VAL-MATCH-V1 format.",
      'Metrics are derived from it: KAST, ADR, ACS, first bloods and round economy.',
      'The model must only receive the computed summary.',
    ],
    solution:
      'A three-layer contract for the AI coach: exact numbers, a rating by range and pre-computed coaching hooks. The model spends fewer tokens and cannot fabricate data. It is a prototype running on simulated data, tested with Vitest.',
    stack: ['Next.js', 'TypeScript', 'Vitest', 'Docker', 'Vercel', 'LLM API'],
    url: 'https://range77.vercel.app',
    screenshot: { desktop: '/static/projects/range77.jpg', mobile: '/static/projects/range77-mobile.jpg' },
    meta: { type: 'AI product prototype', year: '2026', role: 'Product, design and code', status: 'Prototype' },
    reel: { video: '/static/projects/range77/reel.mp4', poster: '/static/projects/range77/reel.webp' },
    story: [
      {
        title: 'Tests from day one',
        text: 'The first commit set up Next.js with test, dev and production environments and a TDD workflow. The second already had the combat metrics and the three-layer envelope for the AI coach. All math lives in one analytics layer with full test coverage, and the components only render.',
        exhibit: {
          src: '/static/projects/range77/player.webp',
          alt: 'RANGE77 demo player report with K/D, KAST, headshot rate and ACS',
          caption: 'The demo player report: every number comes from the analytics layer.',
        },
      },
      {
        title: 'Three layers, no guessing',
        text: 'Raw match data costs tokens and invites made-up numbers. So the backend sends a summary in three layers: exact metrics, a rating by range from critical to excellent, and pre-written coaching hooks. The repo’s first rule is "never fabricate data": a field with no source shows a dash.',
        exhibit: {
          src: '/static/projects/range77/console.webp',
          alt: 'RANGE77 console showing the data and coaching pipeline with its payload',
          caption: 'The pipeline console: raw match in, three-layer payload out.',
        },
      },
      {
        title: 'Waiting on Riot',
        text: 'Real match data needs Riot’s production API key, so everything runs on simulated data in the official VAL-MATCH-V1 format. A player’s data shows only with consent, through Riot Sign-On (simulated for now) and an opt-in public profile. One setting switches the source to Riot when the key arrives.',
        exhibit: {
          src: '/static/projects/range77/player-mobile.webp',
          tall: true,
          alt: 'RANGE77 demo player report on a phone',
          caption: 'The report on a phone, flagged as simulated data.',
        },
      },
      {
        title: 'A demo end to end',
        text: 'The demo profile goes from the three-layer animation to a full report: K/D, KAST, headshot rate, ACS, recent matches and a diagnosis. The interface follows its own design system, "Protocol Precision". There are no .env files in the repo: secrets come from a secret manager in development.',
        exhibit: {
          src: '/static/projects/range77/landing.webp',
          alt: 'RANGE77 landing: telemetry analysis and AI coaching for Valorant',
          caption: 'Telemetry and an AI coach for Valorant.',
        },
      },
    ],
    board: [
      {
        src: '/static/projects/range77/landing-mobile.webp',
        tall: true,
        alt: 'RANGE77 landing on a phone',
        caption: 'The landing on a phone.',
      },
      {
        src: '/static/projects/range77/layers.webp',
        alt: 'RANGE77 landing section explaining the three layers',
        caption: 'Exact metrics, a rating by range and coaching hooks.',
      },
    ],
  },
];
