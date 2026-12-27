import { useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { CASES } from '../content/cases.ts';
import { MatrixRain } from '../ui/MatrixRain.tsx';
import { Pin } from '../ui/Pin.tsx';
import { pinned, registerGsap, useMedia, useReducedMotion } from '../lib/motion.ts';
import { ProjectFile } from './ProjectFile.tsx';
import styles from './Projects.module.css';

registerGsap();

// Breve pausa com todas as dobras visíveis antes de abrir a primeira.
const REVEAL = 0.07;
// Trecho preso, em telas, e a fração dele em que cada dobra está no meio da sua vez.
const SCREENS = 0.25 + CASES.length * 0.4;
const middleOf = (i: number) => REVEAL + ((i + 0.5) / CASES.length) * (1 - REVEAL);

// A ficha aberta mora no estado do histórico, sem mexer no endereço: o botão voltar fecha a ficha.
const CHANGE = 'dias77:project';
const onProject = (cb: () => void) => {
  addEventListener('popstate', cb);
  addEventListener(CHANGE, cb);
  return () => { removeEventListener('popstate', cb); removeEventListener(CHANGE, cb); };
};
const currentSlug = () => (history.state as { project?: string } | null)?.project ?? '';
const show = (slug: string, how: 'pushState' | 'replaceState') => {
  const preview = import.meta.env.DEV && new URLSearchParams(location.search).has('preview');
  history[how]({ project: slug }, '', preview ? `?preview=${slug}` : undefined);
  dispatchEvent(new Event(CHANGE));
};

export function Projects() {
  const reduced = useReducedMotion();
  const phone = useMedia('(max-width: 767px)');
  const root = useRef<HTMLElement>(null);
  // Dobra aberta: vale a última ação, seja rolagem, mouse ou foco do teclado. Nada de :hover ou :focus-within no
  // CSS: no toque os dois ficam presos na dobra tocada, e a rolagem deixava de abrir as outras.
  const [active, setActive] = useState(-1);
  const scrolled = useRef(-1); // a dobra da rolagem
  const slug = useSyncExternalStore(onProject, currentSlug);
  const at = CASES.findIndex((c) => c.slug === slug);
  const open = CASES[at] ?? null;
  const next = CASES[(at + 1) % CASES.length];

  useGSAP(() => {
    if (reduced) return;
    const el = root.current!;
    const $ = (cls: string) => el.querySelector<HTMLElement>(`.${cls}`)!;
    const k = phone ? 0.5 : 1; // no celular o parallax anda metade
    // A sanfona se revela enquanto a seção entra, logo atrás da hélice.
    gsap.timeline({
      scrollTrigger: { trigger: el.parentElement, start: 'top 82%', end: 'top top', scrub: true },
    })
      .fromTo($(styles.head), { y: 24 * k }, { y: 0, duration: 0.5, ease: 'power2.out' }, 0)
      .fromTo($(styles.folds),
        { clipPath: phone ? 'inset(0% 0% 100% 0%)' : 'inset(0% 100% 0% 0%)', rotation: -8 },
        { clipPath: 'inset(-10% -10% -10% -10%)', rotation: phone ? -2 : -3, ease: 'power2.out', duration: 0.85 }, 0.15);

    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        ...pinned(el), invalidateOnRefresh: true,
        onUpdate: (st) => {
          const i = st.progress < REVEAL ? -1
            : Math.min(CASES.length - 1, Math.floor(((st.progress - REVEAL) / (1 - REVEAL)) * CASES.length));
          if (i !== scrolled.current) setActive(scrolled.current = i);
        },
      },
    })
      .fromTo(`.${styles.shot}`, { xPercent: -4 * k }, { xPercent: 4 * k, duration: 1 }, 0)
      .fromTo($(styles.rain), { y: 0 }, { y: -80 * k, duration: 1 }, 0);

    // Teclado: foco num projeto antes de o leque abrir leva ao ponto em que ele já está inteiro.
    const st = tl.scrollTrigger!;
    const onFocus = () => requestAnimationFrame(() => {
      if (st.progress < REVEAL) scrollTo(0, st.start + (st.end - st.start) * REVEAL);
    });
    el.addEventListener('focusin', onFocus);

    // Mouse: o leque inclina em 3D e a chuva anda ao contrário (só onde existe ponteiro).
    const fine = matchMedia('(hover: hover)').matches;
    const tilt = $(styles.tilt);
    const to = {
      ry: gsap.quickTo(tilt, 'rotationY', { duration: 0.6, ease: 'power3.out' }),
      rx: gsap.quickTo(tilt, 'rotationX', { duration: 0.6, ease: 'power3.out' }),
      x: gsap.quickTo($(styles.rain), 'x', { duration: 0.8, ease: 'power3.out' }),
    };
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      to.ry(px * 10); to.rx(py * -6); to.x(px * -30);
    };
    const onLeave = () => { to.ry(0); to.rx(0); to.x(0); };
    if (fine) { el.addEventListener('pointermove', onMove); el.addEventListener('pointerleave', onLeave); }
    return () => {
      el.removeEventListener('focusin', onFocus);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
    };
    // revertOnUpdate: sem ele o useGSAP não desfaz o pin e a timeline antigos quando as dependências mudam.
  }, { dependencies: [reduced, phone], scope: root, revertOnUpdate: true });

  return (
    <>
      <Pin screens={SCREENS}>
        <section ref={root} id="projects" className={styles.projects} aria-labelledby="projects-title">
          <div className={styles.rain}><MatrixRain className={styles.canvas} /></div>
          <div className={styles.head}>
            <h2 id="projects-title" className={styles.title}>Projects.</h2>
            <p className={styles.hint}>Select a project to explore</p>
          </div>
          <div className={styles.stage}>
            <div className={styles.tilt}>
              <ul className={styles.folds} style={{ '--n': CASES.length } as CSSProperties} onPointerLeave={() => setActive(scrolled.current)}>
                {CASES.map((c, i) => (
                  // Com menos movimento não há rolagem abrindo as dobras: todas já mostram o resumo.
                  <li key={c.slug} className={styles.fold} style={{ '--i': i + 1, '--len': c.name.length } as CSSProperties}
                    data-testid="project" data-project-preview={import.meta.env.DEV ? c.slug : undefined} data-active={i === active || (reduced && active < 0) || undefined}
                    onPointerMove={(e) => e.pointerType === 'mouse' && setActive(i)}
                    onFocus={(e) => e.target.matches(':focus-visible') && setActive(i)}>
                    <button type="button" className={styles.link} onClick={() => show(c.slug, 'pushState')}>
                      <img className={styles.shot} src={c.preview} width={1200} height={630} alt="" loading="lazy" />
                      <span className={styles.num} aria-hidden="true">0{c.number}</span>
                      <span className={styles.spine} aria-hidden="true">{c.name}</span>
                      <span className={styles.body}>
                        <span className={styles.name}>{c.name}</span>
                        <span className={styles.summary}>{c.theCase}</span>
                        <span className={styles.cta}>View project <span aria-hidden="true">→</span></span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
        {/* No toque, um arrasto rápido passava pela sanfona inteira: a rolagem para em cada projeto (Projects.module.css). */}
        {!reduced && CASES.map((c, i) => <i key={c.slug} className={styles.stop} style={{ '--at': middleOf(i) } as CSSProperties} />)}
      </Pin>
      {/* Próximo projeto troca a ficha no mesmo passo do histórico: um voltar fecha tudo. */}
      <ProjectFile data={open} next={next} onNext={() => show(next.slug, 'replaceState')} onClose={() => history.back()} />
    </>
  );
}
