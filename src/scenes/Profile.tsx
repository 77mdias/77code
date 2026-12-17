import { useRef, type CSSProperties } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { PROFILE } from '../content/profile.ts';
import { SplitText } from 'gsap/SplitText';
import { registerGsap, useMedia, useReducedMotion } from '../lib/motion.ts';
import styles from './Profile.module.css';

registerGsap();
gsap.registerPlugin(SplitText);

// Trecho preso: título e texto primeiro; depois os cards entram um de cada vez; o fim é pausa de leitura.
const TEXT_END = 0.28;
const CARD_AT = [0.3, 0.46, 0.62];
const CARD_IN = 0.16;
// O corte da folha no desktop: o mesmo polígono do CSS, e ele fechado na esquerda (mesmo nº de pontos).
const PAPER = { closed: 'polygon(0% 0%, 0% 0%, 0% 100%, 0% 100%)', open: 'polygon(0% 0%, 100% 0%, 82% 100%, 0% 100%)' };
const SHOWN = 'inset(-10% -10% -10% -10%)'; // inserção negativa: o corte não come o contorno nem a letra
// Saída: cada card sobe numa velocidade (o de cima vai primeiro), como folhas sendo levantadas.
const LIFT = [0.5, 0.3, 0.14];


export function Profile() {
  const reduced = useReducedMotion();
  const desk = useMedia('(min-width: 1200px)');
  const phone = useMedia('(max-width: 767px)');
  const built = useRef(false);
  const root = useRef<HTMLElement>(null);

  useGSAP(() => {
    if (reduced) return;
    const el = root.current!;
    const $ = (cls: string) => el.querySelector<HTMLElement>(`.${cls}`)!;
    const [file, paper, portrait, label, title, role, about, bigNum] = [styles.file, styles.paper,
      styles.portrait, styles.label, styles.title, styles.role, styles.about, styles.bigNum].map($);
    const slots = gsap.utils.toArray<HTMLElement>(`.${styles.slot}`, el);
    const boxes = gsap.utils.toArray<HTMLElement>('[data-testid="specialty"]', el);
    // A unidade da composição do desktop (--u no CSS).
    const u = () => Math.min(innerWidth / 100, innerHeight / 56.25, 19);

    // Pilha (até 1199px): a cena presa tem que caber na tela; encolhe a ficha se ela passar da altura.
    const onRefresh = () => {
      if (desk) { file.style.removeProperty('--fit'); return; }
      const cs = getComputedStyle(el);
      const room = el.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      file.style.setProperty('--fit', String(Math.min(1, room / file.offsetHeight)));
    };
    onRefresh();
    ScrollTrigger.addEventListener('refresh', onRefresh);
    // Recriado depois de outros pins (troca de breakpoint): volta para a ordem do documento.
    if (built.current) ScrollTrigger.sort();
    built.current = true;

    const k = phone ? 0.5 : 1; // no celular o parallax anda metade

    // Chegada, antes de prender: o personagem sobe de trás da borda de baixo do próprio quadro. Começa
    // escondido por inteiro e só sobe na 2ª metade, quando a folha já está atrás dele: sem isso ele
    // aparecia solto sobre o fundo preto (o moletom é escuro). No desktop a folha também varre a cena;
    // na pilha ela já vem com a seção, que entra rolando.
    const arrive = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: el, start: 'top 90%', end: 'top top', scrub: true } })
      .fromTo(portrait.querySelector('img'), { yPercent: 101 }, { yPercent: 0, ease: 'power3.out', duration: 0.5 }, 0.5);
    if (desk) arrive.fromTo(paper, { clipPath: PAPER.closed }, { clipPath: PAPER.open, ease: 'power2.inOut', duration: 0.6 }, 0);

    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: el, start: 'top top', end: '+=260%', pin: true, scrub: true, invalidateOnRefresh: true },
    })
      // Rótulo e cargo varrem da esquerda; o título sobe de dentro de um corte.
      .fromTo(label, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: SHOWN, duration: 0.08 }, 0)
      .fromTo(title, { clipPath: 'inset(100% 0% 0% 0%)', yPercent: 40 }, { clipPath: SHOWN, yPercent: 0, ease: 'power3.out', duration: 0.14 }, 0.02)
      .fromTo(role, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: SHOWN, duration: 0.08 }, 0.12)
      .fromTo('[data-typed] span', { opacity: 0 }, { opacity: 1, duration: 0.045, stagger: { amount: TEXT_END - 0.075 } }, 0.03)
      .fromTo(portrait, { y: () => 2.5 * u() * k }, { y: 0, duration: 1 }, 0)
      .fromTo(bigNum, { y: () => 7 * u() }, { y: () => -7 * u(), duration: 1 }, 0);
    // A máscara abre de cima para baixo. As letras e as linhas seguem o corte.
    boxes.forEach((box, i) => {
      const at = CARD_AT[i];
      const heading = SplitText.create(box.querySelector('h3')!, { type: 'chars,words', tag: 'span' });
      tl.fromTo(box, { clipPath: 'inset(0% 0% 100% 0%)', scaleY: 0.94 },
        { clipPath: 'inset(0% 0% 0% 0%)', scaleY: 1, duration: CARD_IN, ease: 'power2.out' }, at)
        .from(heading.chars, { yPercent: 100, duration: 0.08, stagger: { amount: 0.06 }, ease: 'power3.out' }, at)
        .from(box.querySelectorAll('dl > div'), { yPercent: 48, opacity: 0, duration: 0.09, stagger: 0.022, ease: 'power2.out' }, at + 0.05);
    });

    // Saída, depois do pin (a cena já está subindo): os cards são levantados em velocidades diferentes,
    // a folha e o título se afastam um do outro. Só propriedades e elementos que a entrada não usa,
    // para as duas linhas do tempo nunca disputarem o mesmo valor.
    const pin = tl.scrollTrigger!;
    const out = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: el, start: () => pin.end, end: () => pin.end + innerHeight, scrub: true, invalidateOnRefresh: true },
    });
    slots.forEach((slot, i) => {
      out.fromTo(slot, { y: 0 }, { y: () => -innerHeight * LIFT[i] * k, duration: 1 }, 0)
        .to(slot, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.56 }, i * 0.12);
    });
    if (desk) {
      out.fromTo([paper, portrait, about, label], { x: 0 }, { x: () => -innerWidth * 0.14 }, 0)
        .fromTo(title, { x: 0 }, { x: () => innerWidth * 0.1 }, 0)
        .fromTo(bigNum, { scale: 1 }, { scale: 1.3, transformOrigin: '100% 100%' }, 0);
    }
    return () => ScrollTrigger.removeEventListener('refresh', onRefresh);
    // revertOnUpdate: sem ele o useGSAP não desfaz o pin e as timelines antigas quando as dependências mudam.
  }, { dependencies: [reduced, desk, phone], scope: root, revertOnUpdate: true });

  return (
    <section ref={root} id="profile" className={styles.profile} aria-labelledby="profile-title">
      <span className={styles.bigNum} aria-hidden="true">77</span>
      <div className={styles.file}>
        <div className={styles.paper} aria-hidden="true" />
        <div className={styles.portrait}>
          <img src={PROFILE.portrait.src} alt={PROFILE.portrait.alt} width={2752} height={1536} loading="lazy" />
        </div>

        <div className={styles.head}>
          <div className={styles.label}>About me</div>
          <h2 id="profile-title" className={styles.title}>{PROFILE.name}</h2>
          <div className={styles.role}>{PROFILE.role}</div>
        </div>

        {reduced ? (
          <div className={styles.about}>{PROFILE.about.map((p) => <p key={p}>{p}</p>)}</div>
        ) : (
          <>
            <div className={styles.srOnly}>{PROFILE.about.map((p) => <p key={p}>{p}</p>)}</div>
            <div className={styles.about} data-typed aria-hidden="true">
              {PROFILE.about.map((p) => <p key={p}>{[...p].map((c, i) => <span key={i}>{c}</span>)}</p>)}
            </div>
          </>
        )}

        <div className={styles.specialties}>
          {PROFILE.specialties.map((s, n) => (
            // O degrau (slot) guarda o lugar e faz a saída; o card dentro dele faz a entrada.
            <div key={s.title} className={styles.slot} style={{ '--i': n } as CSSProperties}>
              <article data-testid="specialty" className={styles.card}>
                <span className={styles.index} aria-hidden="true">0{n + 1}</span>
                <h3>{s.title}</h3>
                <dl>
                  {s.items.map((i) => (
                    <div key={i.label}><dt>{i.label}</dt><dd>{i.text}</dd></div>
                  ))}
                </dl>
              </article>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
