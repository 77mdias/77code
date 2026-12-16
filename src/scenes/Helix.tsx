import { useRef, type CSSProperties } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { CASES } from '../content/cases.ts';
import { RedLabel } from '../ui/RedLabel.tsx';
import { registerGsap, useReducedMotion } from '../lib/motion.ts';
import styles from './Helix.module.css';

registerGsap();

// Hélice 3D de telas (DESIGN_V2.md §8.5), em CSS 3D: sem WebGL e sem dependência nova.
// Uma dupla por projeto (computador e celular, lado a lado e na mesma altura), com um vão largo até a dupla do
// próximo projeto. Ângulos em graus na espiral; a tela de 1,2r cobre ~69° e a de 0,6r ~34° (CSS).
const SCREENS = CASES.flatMap((c, g) => [
  { key: `${c.slug}-d`, src: c.screenshot.desktop, tall: false, g },
  { key: `${c.slug}-m`, src: c.screenshot.mobile, tall: true, g },
]);
const STEP = 140; // de uma dupla para a próxima: 109° da dupla + 31° de vão
const OFFSET = { desk: -20, tall: 37.5 }; // posição de cada tela em volta do centro da dupla (6° entre as duas)
const groups = CASES.length;
const angleOf = (i: number) => SCREENS[i].g * STEP + (SCREENS[i].tall ? OFFSET.tall : OFFSET.desk);
const yOf = (g: number) => g / (groups - 1) - 0.5; // em frações de --h (CSS)
// Em alturas de tela: a espiral começa abaixo da cena e termina acima dela.
const FROM = 1.75;
const TO = -1.95;
const H = 1.6; // --h em alturas de tela
const TEXT_OUT = 0.35;
// O giro acompanha a subida: cada dupla fica de frente quando passa pelo meio da cena.
const pAt = (g: number) => (FROM + H * yOf(g)) / (FROM - TO);
const spinAt = (p: number) => ((p - pAt(0)) / (pAt(groups - 1) - pAt(0))) * STEP * (groups - 1);

export function Helix() {
  const reduced = useReducedMotion();
  const built = useRef(false);
  const root = useRef<HTMLElement>(null);

  useGSAP(() => {
    if (reduced) return;
    const el = root.current!;
    const spiral = el.querySelector<HTMLElement>(`.${styles.spiral}`)!;
    const intro = el.querySelector<HTMLElement>(`.${styles.intro}`)!;
    const cards = gsap.utils.toArray<HTMLElement>(`.${styles.screen}`, el);

    const draw = (p: number) => {
      const spin = spinAt(p);
      gsap.set(spiral, { y: (FROM + (TO - FROM) * p) * el.clientHeight, rotationY: -spin });
      // O texto recua e apaga enquanto as telas sobem.
      gsap.set(intro, { opacity: Math.max(0, 1 - p / TEXT_OUT), scale: Math.max(0.5, 1 - (p / 0.4) * 0.5) });
      // Névoa: quanto mais para trás, mais escura; só a tela de frente ganha cor (DESIGN_V1.md §7).
      cards.forEach((card, i) => {
        const z = Math.cos(((angleOf(i) - spin) * Math.PI) / 180); // 1 = de frente, -1 = de costas
        const light = 0.16 + 0.84 * Math.max(0, (z + 0.6) / 1.6) ** 1.5;
        const gray = 1 - Math.max(0, (z - 0.8) / 0.2);
        card.style.filter = `grayscale(${gray.toFixed(2)}) brightness(${light.toFixed(2)})`;
      });
    };
    draw(0);
    // Recriada depois de outros pins (menos movimento desligado): volta para a ordem do documento.
    if (built.current) ScrollTrigger.sort();
    built.current = true;
    ScrollTrigger.create({
      // 6,8 telas: com 3,8 o giro de 980° passava rápido demais (Jean, 2026-12-16).
      trigger: el, start: 'top top', end: '+=680%', pin: true, scrub: true,
      onUpdate: (s) => draw(s.progress), onRefresh: (s) => draw(s.progress),
    });
  }, { dependencies: [reduced], scope: root, revertOnUpdate: true });

  // Decorativa: com menos movimento ela não existe (a lista de projetos vem logo depois).
  if (reduced) return null;

  return (
    <section ref={root} id="screens" className={styles.helix} aria-label="Project screens">
      <div className={styles.intro}>
        <RedLabel>Case file 77 · Evidence</RedLabel>
        <p className={styles.big}>The work,<br />on screen.</p>
      </div>
      <div className={styles.stage} aria-hidden="true">
        <div className={styles.spiral}>
          {SCREENS.map((s, i) => (
            <img key={s.key} className={`${styles.screen} ${s.tall ? styles.tall : ''}`} src={s.src} alt="" loading="lazy"
              width={s.tall ? 684 : 1440} height={s.tall ? 1480 : 900}
              style={{ '--a': `${angleOf(i)}deg`, '--y': yOf(s.g) } as CSSProperties} />
          ))}
        </div>
      </div>
    </section>
  );
}
