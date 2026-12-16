import { useEffect, useRef, useState, type RefObject } from 'react';
import type { CaseFile, Exhibit } from '../content/cases.ts';
import { Panel } from '../ui/Panel.tsx';
import { RedLabel } from '../ui/RedLabel.tsx';
import { InkButton } from '../ui/InkButton.tsx';
import { MatrixRain } from '../ui/MatrixRain.tsx';
import { Stamp } from '../ui/Stamp.tsx';
import { useReducedMotion } from '../lib/motion.ts';
import { Episode } from './episode/Episode.tsx';
import styles from './ProjectFile.module.css';

// Seção de um projeto só, por cima da página (<dialog> modal: Esc fecha e o foco fica preso sozinho).
type Props = { data: CaseFile | null; total: number; next: CaseFile; onNext: () => void; onClose: () => void };

const pad = (n: number) => String(n).padStart(2, '0');
const letter = (i: number) => String.fromCharCode(65 + i); // EXHIBIT A, B, C…

// Prova: print (ou vídeo curto) em moldura de papel, com a caixa de legenda por cima da borda.
function Proof({ item, index }: { item: Exhibit; index: number }) {
  const video = item.src.endsWith('.mp4');
  return (
    <figure className={styles.proof} data-tall={item.tall || undefined} data-reveal>
      <div className={styles.frame}>
        {video ? (
          // Toca só enquanto aparece na ficha (useReveal); com menos movimento, só com o play do visitante.
          // controls sempre: vídeo em laço precisa de pausa (WCAG 2.2.2).
          <video src={item.src} poster={item.poster} muted loop playsInline preload="none" controls aria-label={item.alt} />
        ) : (
          <img src={item.src} alt={item.alt} loading="lazy" decoding="async"
            width={item.tall ? 780 : 1280} height={item.tall ? 1688 : 800} />
        )}
      </div>
      <figcaption className={styles.caption}>
        <span className={styles.exhibit}>Exhibit {letter(index)}</span> {item.caption}
      </figcaption>
    </figure>
  );
}

// Quadros entram com corte reto ao aparecer na ficha; vídeos tocam só enquanto aparecem.
function useReveal(root: RefObject<HTMLDialogElement | null>, key: string | undefined, reduced: boolean) {
  useEffect(() => {
    const d = root.current;
    if (!d || !key) return;
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const el = e.target as HTMLElement;
        if (el instanceof HTMLVideoElement) {
          if (reduced) continue;
          if (e.isIntersecting) el.play().catch(() => {});
          else el.pause();
        } else if (e.isIntersecting) el.dataset.in = '';
      }
    }, { root: d, threshold: 0.12 });
    const els = d.querySelectorAll('[data-reveal], video');
    els.forEach((el) => io.observe(el));
    return () => {
      io.disconnect();
      els.forEach((el) => el instanceof HTMLVideoElement && el.pause());
    };
  }, [root, key, reduced]);
}

export function ProjectFile({ data, total, next, onNext, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const reduced = useReducedMotion();
  useReveal(ref, data?.slug, reduced);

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
    if (shown.current && data) ref.current!.querySelector<HTMLElement>('#project-file-name')!.focus({ preventScroll: true });
    shown.current = data?.slug;
  }, [data]);

  // A ordem das provas segue a leitura: o vídeo é a A, depois os capítulos, depois o mural.
  const boardStart = 1 + (data?.story.filter((c) => c.exhibit).length ?? 0);

  const back = (
    <button type="button" className={styles.back} onClick={onClose}>
      <span aria-hidden="true">←</span> Back to the files
    </button>
  );
  const nextButton = (
    <button type="button" className={styles.next} onClick={onNext} data-testid="next-project">
      <img src={next.screenshot.desktop} width={1440} height={900} alt="" loading="lazy" />
      <span className={styles.nextLabel}>Next file · {pad(next.number)} / {pad(total)}</span>
      <span className={styles.nextName}>{next.name}</span>
      <span className={styles.nextArrow} aria-hidden="true">→</span>
    </button>
  );

  return (
    // data-lenis-prevent: a roda do mouse rola a ficha, não a página de trás.
    <dialog ref={ref} className={styles.file} aria-labelledby="project-file-name" data-testid="project-file"
      data-lenis-prevent onClose={() => data && onClose()}>
      {data && data.episode && open && (
        // Ficha contada na rolagem (por enquanto só a da Ana Julia, o piloto). Só depois de o <dialog> abrir:
        // o GSAP mede as cenas, e com a ficha fechada tudo mede zero.
        <Episode key={data.slug} data={data} total={total} scroller={ref.current!} back={back} next={nextButton} />
      )}
      {data && !data.episode && (
        <>
          <MatrixRain className={styles.rain} />
          {/* key: trocar de projeto refaz a entrada da ficha. */}
          <div key={data.slug} className={styles.inner}>
            {back}

            <header className={styles.head}>
              <RedLabel>File {pad(data.number)} / {pad(total)}</RedLabel>
              <h2 id="project-file-name" className={styles.name} tabIndex={-1}>{data.name}</h2>
              <dl className={styles.meta}>
                <div><dt>Type</dt><dd>{data.meta.type}</dd></div>
                <div><dt>Year</dt><dd>{data.meta.year}</dd></div>
                <div><dt>Role</dt><dd>{data.meta.role}</dd></div>
                <div><dt>Status</dt><dd>{data.meta.status}</dd></div>
              </dl>
            </header>

            {data.reel && (
              <figure className={styles.reel}>
                <span className={styles.stamp}><Stamp visible /></span>
                <video src={data.reel.video} poster={data.reel.poster} muted loop playsInline preload="none"
                  controls aria-label={`${data.name}, scrolling on a monitor and a phone on a dark desk`} />
                <figcaption className={styles.caption}>
                  <span className={styles.exhibit}>Exhibit A</span> The live site, scrolled on desktop and phone.
                  Desk rendered in Blender.
                </figcaption>
              </figure>
            )}

            <figure className={styles.photo}>
              <img src={data.screenshot.mobile} width={684} height={1480} alt={`${data.name} on a phone`} loading="lazy" />
            </figure>

            <Panel tone className={styles.sheet}>
              <h3 className={styles.part}>The case</h3>
              <p>{data.theCase}</p>
              <h3 className={styles.part}>The clues</h3>
              <ul className={styles.clues}>{data.clues.map((c) => <li key={c}>{c}</li>)}</ul>
              <h3 className={styles.part}>The solution</h3>
              <p>{data.solution}</p>
            </Panel>

            <section className={styles.story} aria-labelledby="project-story">
              <h3 id="project-story" className={styles.section}>The story</h3>
              <ol className={styles.chapters}>
                {data.story.map((c, i) => {
                  const at = 1 + data.story.slice(0, i).filter((s) => s.exhibit).length;
                  return (
                    <li key={c.title} className={styles.chapter}>
                      <div className={styles.text} data-reveal>
                        <span className={styles.idx} aria-hidden="true">{pad(i + 1)}</span>
                        <h4 className={styles.title}>{c.title}</h4>
                        <p>{c.text}</p>
                      </div>
                      {c.exhibit && <Proof item={c.exhibit} index={at} />}
                    </li>
                  );
                })}
              </ol>
            </section>

            {data.board.length > 0 && (
              <section className={styles.boardWrap} aria-labelledby="project-board">
                <h3 id="project-board" className={styles.section}>Evidence board</h3>
                <div className={styles.board}>
                  {data.board.map((b, i) => <Proof key={b.src} item={b} index={boardStart + i} />)}
                </div>
              </section>
            )}

            <Panel tone className={styles.refsSheet}>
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

            {nextButton}
          </div>
        </>
      )}
    </dialog>
  );
}
