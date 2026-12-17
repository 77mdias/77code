import { useEffect, useRef, useState } from 'react';
import type { CaseFile } from '../content/cases.ts';
import { Episode } from './episode/Episode.tsx';
import { frameSrc } from './episode/film.ts';
import styles from './ProjectFile.module.css';

// Ficha de um projeto, por cima da página (<dialog> modal: Esc fecha e o foco fica preso sozinho), contada
// na rolagem como um episódio (src/scenes/episode/, DESIGN_V1.md §5).
type Props = { data: CaseFile | null; total: number; next: CaseFile; onNext: () => void; onClose: () => void };

const pad = (n: number) => String(n).padStart(2, '0');
// Quadro do filme do Blender do próximo projeto: o último da abertura (o modelo de perto) ou, na Ana, o meio do ritual.
const nextFrame = (c: CaseFile) => {
  const st = c.episode.stage;
  return st.kind === 'film' ? frameSrc(st.wide, st.wide.count) : frameSrc(c.episode.film.wide, Math.round(c.episode.film.wide.count / 2));
};

export function ProjectFile({ data, total, next, onNext, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const d = ref.current!;
    if (data && !d.open) d.showModal();
    setOpen(!!data);
    if (data) d.scrollTop = 0; // abrir e trocar para o próximo começam do topo
    if (!data && d.open) d.close();
  }, [data]);

  // "Next file": o foco ficava no botão do fim; vai para o nome do projeto novo (leitor de tela anuncia).
  const shown = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (shown.current && data) ref.current!.querySelector<HTMLElement>('#project-file-name')?.focus({ preventScroll: true });
    shown.current = data?.slug;
  }, [data]);

  const back = (
    <button type="button" className={styles.back} onClick={onClose}>
      <span aria-hidden="true">←</span> Back to the files
    </button>
  );
  const nextButton = (
    <button type="button" className={styles.next} onClick={onNext} data-testid="next-project">
      <img src={nextFrame(next)} width={1600} height={900} alt="" loading="lazy" />
      <span className={styles.nextText}>
        <span className={styles.nextLabel}>Next file · {pad(next.number)} / {pad(total)}</span>
        <span className={styles.nextName}>{next.name}</span>
        <span className={styles.nextCase}>{next.theCase}</span>
        <span className={styles.nextCta}>Open the next file <span className={styles.nextArrow} aria-hidden="true">→</span></span>
      </span>
    </button>
  );

  return (
    // data-lenis-prevent: a roda do mouse rola a ficha, não a página de trás.
    <dialog ref={ref} className={styles.file} aria-labelledby="project-file-name" data-testid="project-file"
      data-lenis-prevent onClose={() => data && onClose()}>
      {/* Só depois de o <dialog> abrir: o GSAP mede as cenas, e com a ficha fechada tudo mede zero. */}
      {data && open && <Episode key={data.slug} data={data} total={total} scroller={ref.current!} back={back} next={nextButton} />}
    </dialog>
  );
}
