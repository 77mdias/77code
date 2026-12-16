import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import Lenis from 'lenis';
import type { CaseFile, FrameFilm } from '../../content/cases.ts';
import { Panel } from '../../ui/Panel.tsx';
import { RedLabel } from '../../ui/RedLabel.tsx';
import { InkButton } from '../../ui/InkButton.tsx';
import { Stamp } from '../../ui/Stamp.tsx';
import { registerGsap, useMedia, useReducedMotion } from '../../lib/motion.ts';
import { createFilm, frameSrc } from './film.ts';
import styles from './Episode.module.css';

registerGsap();

// Ficha contada na rolagem (DESIGN_V1.md §5, "Episódio"): cenas presas dentro do <dialog>, que é o
// scroller (o Lenis próprio da ficha suaviza a roda). Abertura 3D → o caso → a identidade → o filme do
// Blender → o mergulho no site → a tira de telas → o fecho com o carimbo.
type Props = { data: CaseFile; total: number; scroller: HTMLDialogElement; back: ReactNode; next: ReactNode };

const pad = (n: number) => String(n).padStart(2, '0');

// Quadros parados de um filme, um por passo: o que aparece com menos movimento no lugar do canvas.
const stills = (f: FrameFilm, tall: boolean) => f.beats.map((_, i) => {
  const fr = tall ? f.tall : f.wide;
  return frameSrc(fr, Math.round(((i + 1) / f.beats.length) * (fr.count - 1)) + 1);
});

function Film({ film, idx, title, text, tall, reduced, cls }: {
  film: FrameFilm; idx: number; title: string; text: string; tall: boolean; reduced: boolean; cls: string;
}) {
  return (
    <section className={`${styles.film} ${cls}`} data-film={cls}>
      {reduced
        ? <div className={styles.stills}>{stills(film, tall).map((s, i) => <img key={s} src={s} alt={film.beats[i].title} loading="lazy" />)}</div>
        : <canvas className={styles.canvas} aria-hidden="true" />}
      <Panel className={styles.filmCard}>
        <span className={styles.idx} aria-hidden="true">{pad(idx)}</span>
        <h3 className={styles.title}>{title}</h3>
        <p>{text}</p>
      </Panel>
      <ol className={styles.beats}>
        {film.beats.map((b, i) => (
          <li key={b.title} data-on={reduced || i === 0 || undefined}>
            <span className={styles.beatNum}>{pad(i + 1)}</span>
            <strong>{b.title}</strong> {b.text}
          </li>
        ))}
      </ol>
      <div className={styles.bar} aria-hidden="true"><i /></div>
    </section>
  );
}

export function Episode({ data, total, scroller, back, next }: Props) {
  const ep = data.episode;
  const root = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const phone = useMedia('(max-width: 767px)');
  const tall = useMedia('(max-aspect-ratio: 1/1)');

  // Lenis da ficha: suaviza a roda dentro do <dialog> e avisa o ScrollTrigger a cada passo.
  useEffect(() => {
    if (reduced) return;
    const lenis = new Lenis({ wrapper: scroller, content: root.current!, lerp: 0.12 });
    lenis.on('scroll', ScrollTrigger.update);
    const tick = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(tick);
    return () => { gsap.ticker.remove(tick); lenis.destroy(); };
  }, [scroller, reduced]);

  useGSAP(() => {
    if (reduced) return;
    const el = root.current!;
    const $ = (cls: string) => el.querySelector<HTMLElement>(`.${cls}`)!;
    const $$ = (cls: string) => gsap.utils.toArray<HTMLElement>(el.querySelectorAll(`.${cls}`));
    const pin = (trigger: HTMLElement, length: string) => ({
      trigger, scroller, start: 'top top', end: `+=${length}`, pin: true, scrub: true, invalidateOnRefresh: true,
    });
    const k = phone ? 0.6 : 1;
    // Entrada enquanto a cena sobe (antes de prender): sem tela preta vazia entre uma cena e outra.
    const enter = (section: HTMLElement) => gsap.timeline({ defaults: { ease: 'none' },
      scrollTrigger: { trigger: section, scroller, start: 'top bottom', end: 'top top', scrub: true } });

    // 1. Abertura: o nome sobe palavra a palavra de dentro de um corte; a rolagem gira o modelo (filme ou 3D).
    let stage: { progress(p: number): void; destroy(): void } | null = null;
    let dead = false;
    const gl = $(styles.gl) as unknown as HTMLCanvasElement;
    const st = ep.stage;
    if (st.kind === 'film') {
      // Filme do Blender do modelo girando: a rolagem do pin passa os quadros.
      const film = createFilm(gl, tall ? st.tall : st.wide);
      film.start();
      stage = film;
      el.dataset.gl = 'on';
    } else {
      import('./nails3d.ts').then(({ startNails }) => startNails(gl, { nail: st.nail, bottle: st.bottle }))
        .then((s) => { if (dead) s.destroy(); else { stage = s; el.dataset.gl = 'on'; } })
        .catch(() => { el.dataset.gl = 'off'; }); // sem WebGL: fica a imagem parada embaixo
    }
    gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { ...pin($(styles.open), '170%'), onUpdate: (st) => stage?.progress(st.progress) } })
      .fromTo($$(styles.word), { yPercent: 110 }, { yPercent: 0, stagger: 0.04, duration: 0.18, ease: 'power3.out' }, 0)
      .fromTo($(styles.meta), { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.2 }, 0.12)
      .fromTo($(styles.hint), { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.1 }, 0.05)
      .to($(styles.openText), { yPercent: -35, clipPath: 'inset(0 0 100% 0)', duration: 0.14, ease: 'power2.in' }, 0.86);

    // 2. O caso: a folha abre, as pistas entram uma a uma e as fotos dela caem na mesa, cada uma numa altura.
    const photos = $$(styles.photo);
    enter($(styles.case))
      .fromTo($(styles.caseSheet), { clipPath: 'inset(0 100% 0 0)', yPercent: 30 }, { clipPath: 'inset(0 0% 0 0)', yPercent: 0, duration: 1, ease: 'power2.out' }, 0);
    gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: pin($(styles.case), '220%') })
      .fromTo($$(styles.clue), { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', stagger: 0.08, duration: 0.1 }, 0)
      .fromTo(photos, { x: () => innerWidth * 0.6, y: () => innerHeight * 0.5, rotation: (i) => 40 - i * 18 },
        { x: 0, y: 0, rotation: (i) => Number(photos[i].dataset.r), stagger: 0.08, duration: 0.22, ease: 'power3.out' }, 0.02)
      .fromTo($(styles.pile), { y: 40 * k }, { y: -60 * k, duration: 1 }, 0)
      .fromTo($(styles.caseStory), { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.15 }, 0.45)
      .to(photos, { y: (i) => -innerHeight * (0.9 + i * 0.12), rotation: (i) => (i % 2 ? 25 : -25), stagger: 0.02, duration: 0.12, ease: 'power2.in' }, 0.88)
      .to($(styles.caseSheet), { xPercent: -120, rotation: -6, duration: 0.12, ease: 'power2.in' }, 0.88)
      .to($(styles.caseStory), { yPercent: 60, clipPath: 'inset(0 0 100% 0)', duration: 0.12, ease: 'power2.in' }, 0.88);

    // 3. A identidade: um oval cresce do centro até a tela inteira, mostrando o site em cor.
    enter($(styles.reveal))
      .fromTo($(styles.mask), { clipPath: 'ellipse(4% 7% at 58% 50%)' }, { clipPath: 'ellipse(16% 26% at 58% 50%)', duration: 1 }, 0);
    const reveal = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: pin($(styles.reveal), '180%') })
      .fromTo($(styles.mask), { clipPath: 'ellipse(16% 26% at 58% 50%)' }, { clipPath: 'ellipse(78% 92% at 50% 50%)', duration: 0.55, ease: 'power2.inOut' }, 0)
      .fromTo($(styles.maskImg), { scale: 1.35 }, { scale: 1, duration: 0.7 }, 0)
      .fromTo($(styles.revealCard), { xPercent: -110, rotation: -4 }, { xPercent: 0, rotation: -1.5, duration: 0.2, ease: 'power3.out' }, 0.5)
      .fromTo($$(styles.swatch), { scaleY: 0 }, { scaleY: 1, stagger: 0.03, duration: 0.1 }, 0.62)
      .to($(styles.mask), { clipPath: 'ellipse(0% 0% at 50% 50%)', duration: 0.12, ease: 'power2.in' }, 0.88)
      .to($(styles.revealCard), { yPercent: 120, rotation: 6, duration: 0.12, ease: 'power2.in' }, 0.88);
    // o logo do projeto (quando há um) sobe de dentro de um corte e vai para o canto
    const logo = el.querySelector<HTMLElement>(`.${styles.logo}`);
    if (logo) {
      reveal.fromTo(logo, { clipPath: 'inset(100% 0 0 0)', yPercent: 20 }, { clipPath: 'inset(0% 0 0 0)', yPercent: 0, duration: 0.2 }, 0.05)
        .to(logo, { scale: 0.45, x: () => -innerWidth * (phone ? 0.25 : 0.33), y: () => -innerHeight * 0.32, duration: 0.25 }, 0.45)
        .to(logo, { yPercent: 120, rotation: 6, duration: 0.12, ease: 'power2.in' }, 0.88);
    }

    // 4 e 5. Filmes do Blender: o progresso do pin vira o quadro; os passos acendem um de cada vez.
    const films = $$(styles.film).map((section) => {
      const key = section.dataset.film === styles.ritual ? 'film' : 'dive';
      const film = ep[key];
      const player = createFilm(section.querySelector('canvas')!, tall ? film.tall : film.wide);
      const beats = [...section.querySelectorAll<HTMLElement>(`.${styles.beats} li`)];
      const bar = section.querySelector<HTMLElement>(`.${styles.bar} i`)!;
      ScrollTrigger.create({ trigger: section, scroller, start: 'top 400%', once: true, onEnter: player.start });
      const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: {
        ...pin(section, key === 'film' ? '320%' : '240%'),
        onUpdate: (st) => {
          player.progress(st.progress);
          const on = Math.min(beats.length - 1, Math.floor(st.progress * beats.length));
          beats.forEach((b, i) => b.toggleAttribute('data-on', i === on));
          bar.style.transform = `scaleX(${st.progress})`;
        },
      } })
      tl.fromTo(section.querySelector(`.${styles.filmCard}`), { clipPath: 'inset(0 100% 0 0)' },
          { clipPath: 'inset(0 0% 0 0)', duration: 0.12, ease: 'power2.inOut' }, key === 'film' ? 0 : 0.55)
        .fromTo(section.querySelector(`.${styles.canvas}`), { scale: 1.08 }, { scale: 1, duration: 1 }, 0);
      // No celular o cartão cobre o quadro em pé: entra, dá tempo de ler e sobe, e o filme roda livre.
      if (phone && key === 'film') {
        tl.to(section.querySelector(`.${styles.filmCard}`), { yPercent: -140, rotation: -5, duration: 0.12, ease: 'power2.in' }, 0.24);
      }
      return player;
    });

    // 6. A tira: as telas correm para o lado, cada uma numa velocidade (parallax horizontal).
    const track = $(styles.track);
    gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: pin($(styles.strip), '200%') })
      .to(track, { x: () => -(track.scrollWidth - innerWidth + innerWidth * 0.08), duration: 1 }, 0)
      .fromTo($$(styles.shot), { yPercent: (i) => (i % 2 ? 12 : -12) }, { yPercent: (i) => (i % 2 ? -12 : 12), duration: 1 }, 0);

    // 7. O fecho: o carimbo bate e a folha da solução sobe torta.
    gsap.timeline({ scrollTrigger: { trigger: $(styles.close), scroller, start: 'top 75%', end: 'top 20%', scrub: true } })
      .fromTo($(styles.closeSheet), { yPercent: 30, rotation: 4 }, { yPercent: 0, rotation: -1, ease: 'power3.out' }, 0)
      .fromTo($(styles.stamp), { scale: 4, opacity: 0, rotation: 18 }, { scale: 2.2, opacity: 1, rotation: 0, ease: 'back.out(2)' }, 0.3);

    // Recalcula só as travas da ficha: um refresh geral com a ficha aberta remedia também as da página (o leque
    // atrás dela) e, ao voltar, o leque ficava com as medidas erradas até rolar para cima.
    const own = () => ScrollTrigger.getAll().filter((t) => t.scroller === scroller);
    own().forEach((t) => t.refresh());
    return () => {
      dead = true; stage?.destroy(); films.forEach((f) => f.destroy());
      // A ficha fechou (ou trocou de projeto): as travas da página voltam a medir a página como ela é.
      requestAnimationFrame(() => ScrollTrigger.refresh());
    };
  }, { dependencies: [reduced, phone, tall, data.slug], scope: root, revertOnUpdate: true });

  const [c1, c2, c3, c4] = data.story;
  return (
    <div ref={root} className={styles.ep} data-reduced={reduced || undefined}>
      {back}

      <section className={styles.open}>
        <img className={styles.poster} alt=""
          src={ep.stage.kind === 'film' ? frameSrc(tall ? ep.stage.tall : ep.stage.wide, (tall ? ep.stage.tall : ep.stage.wide).count) : ep.reveal.image} />
        {!reduced && <canvas className={styles.gl} aria-hidden="true" />}
        <div className={styles.openText}>
          <RedLabel>File {pad(data.number)} / {pad(total)}</RedLabel>
          <h2 id="project-file-name" className={styles.name} tabIndex={-1}>
            {data.name.split(' ').map((w, i) => (
              <span key={w}>{i > 0 && ' '}<span className={styles.line}><span className={styles.word}>{w}</span></span></span>
            ))}
          </h2>
          <dl className={styles.meta}>
            <div><dt>Type</dt><dd>{data.meta.type}</dd></div>
            <div><dt>Year</dt><dd>{data.meta.year}</dd></div>
            <div><dt>Role</dt><dd>{data.meta.role}</dd></div>
            <div><dt>Status</dt><dd>{data.meta.status}</dd></div>
          </dl>
          <p className={styles.hint} aria-hidden="true">Scroll to open the file ↓</p>
        </div>
      </section>

      <section className={styles.case}>
        <Panel tone className={styles.caseSheet}>
          <h3 className={styles.part}>The case</h3>
          <p>{data.theCase}</p>
          <h3 className={styles.part}>The clues</h3>
          <ul className={styles.clues}>{data.clues.map((c) => <li key={c} className={styles.clue}>{c}</li>)}</ul>
        </Panel>
        <div className={styles.pile}>
          {ep.photos.map((p, i) => {
            const r = [-7, 5, -3, 8, -5][i % 5];
            return (
              <figure key={p.src} className={styles.photo} data-r={r} data-tall={p.tall || undefined} style={{ '--i': i, '--r': `${r}deg` } as CSSProperties}>
                <img src={p.src} alt={p.alt} loading="lazy" />
                <figcaption>{p.caption}</figcaption>
              </figure>
            );
          })}
        </div>
        <div className={styles.caseStory}>
          <span className={styles.idx} aria-hidden="true">01</span>
          <h3 className={styles.title}>{c1.title}</h3>
          <p>{c1.text}</p>
        </div>
      </section>

      <section className={styles.reveal}>
        <div className={styles.mask}>
          <picture>
            <source media="(max-aspect-ratio: 1/1)" srcSet={ep.reveal.imageTall} />
            <img className={styles.maskImg} src={ep.reveal.image} alt={ep.reveal.alt} loading="lazy" />
          </picture>
        </div>
        {ep.reveal.logo && <img className={styles.logo} src={ep.reveal.logo} alt="" />}
        <Panel className={styles.revealCard}>
          <span className={styles.idx} aria-hidden="true">02</span>
          <h3 className={styles.title}>{c2.title}</h3>
          <p>{c2.text}</p>
          <ul className={styles.palette} aria-label="Palette">
            {ep.palette.map((c) => <li key={c} className={styles.swatch} style={{ background: c }} title={c} />)}
          </ul>
        </Panel>
      </section>

      <Film film={ep.film} idx={3} title={c3.title} text={c3.text} tall={tall} reduced={reduced} cls={styles.ritual} />
      <Film film={ep.dive} idx={4} title={c4.title} text={c4.text} tall={tall} reduced={reduced} cls={styles.dive} />

      <section className={styles.strip} aria-label="Screens of the live site">
        <p className={styles.stripLabel}>Exhibits · the live site</p>
        <div className={styles.track}>
          {ep.strip.map((s) => (
            <figure key={s.src} className={styles.shot} data-tall={s.tall || undefined}>
              <img src={s.src} alt={s.alt} loading="lazy" />
              <figcaption>{s.caption}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className={styles.close}>
        <span className={styles.stamp}><Stamp visible /></span>
        <Panel tone className={styles.closeSheet}>
          <h3 className={styles.part}>The solution</h3>
          <p>{data.solution}</p>
          <h3 className={styles.part}>Stack</h3>
          <ul className={styles.tags} aria-label="Stack">{data.stack.map((s) => <li key={s}>{s}</li>)}</ul>
          {data.url && (
            <>
              <h3 className={styles.part}>References</h3>
              <p className={styles.refs}>
                <span className={styles.host}>{new URL(data.url).host}</span>
                <InkButton href={data.url} external>View the site <span aria-hidden="true">→</span></InkButton>
              </p>
            </>
          )}
        </Panel>
        {next}
      </section>
    </div>
  );
}
