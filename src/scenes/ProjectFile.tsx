import { useEffect, useRef, useState } from 'react';
import type { CaseFile } from '../content/cases.ts';
import { ProjectStory } from './ProjectStory.tsx';
import styles from './ProjectFile.module.css';

type Props = { data: CaseFile | null; next: CaseFile; onNext: () => void; onClose: () => void };

export function ProjectFile({ data, next, onNext, onClose }: Props) {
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

  return (
    // data-lenis-prevent: a roda do mouse rola a ficha, não a página de trás.
    <dialog ref={ref} className={styles.file} aria-labelledby="project-file-name" data-testid="project-file"
      data-lenis-prevent onClose={() => data && onClose()}>
      {/* Só depois de o <dialog> abrir: o GSAP mede as cenas, e com a ficha fechada tudo mede zero. */}
      {data && open && (
        <ProjectStory key={data.slug} data={data} next={next} onNext={onNext} onClose={onClose} />
      )}
    </dialog>
  );
}
