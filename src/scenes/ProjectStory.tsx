import { ScrollTrigger } from 'gsap/ScrollTrigger';
import gsap from 'gsap';
import { useMedia, useReducedMotion } from '../lib/motion.ts';
import { createFilm, frameSrc } from './episode/film.ts';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { stories } from '../content/stories.ts';
import type { CaseFile } from '../content/cases.ts';
import { createCaptions, useStoryMotion } from './StoryMotion.ts';
import { ControllerStudio, finishes, type Finish } from './ControllerStudio.tsx';
import { NailStudio, shades } from './NailStudio.tsx';
import s from './ProjectStory.module.css';

type Props = { data: CaseFile; next: CaseFile; onNext: () => void; onClose: () => void };

function Sequence({ name, data, alt }: { name: 'film' | 'dive'; data: CaseFile; alt: string }) {
  const reduced = useReducedMotion();
  const tall = useMedia('(max-aspect-ratio: 1/1)');
  const frames = data.episode[name][tall ? 'tall' : 'wide'];
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = canvas.current;
    if (!el || reduced) return;
    const scroller = el.closest('dialog')!;
    const trigger = el.closest('figure')!;
    const player = createFilm(el, frames);
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer.disconnect();
        player.start();
      }
    }, { root: scroller, rootMargin: '100% 0px' });
    observer.observe(trigger);
    const ctx = gsap.context(() => {
      const captions = createCaptions(trigger, data.slug);
      const render = ({ progress }: ScrollTrigger) => {
        player.progress(progress);
        captions.progress(progress);
      };
      const timeline = ScrollTrigger.create({
        trigger, scroller, start: 'top top', end: 'bottom bottom',
        onUpdate: render,
        onRefresh: render,
      });
      render(timeline);
    }, trigger);
    return () => {
      observer.disconnect();
      ctx.revert();
      player.destroy();
    };
  }, [frames, reduced, data.slug]);

  return (
    <figure data-sequence={name} className={s.sequence}>
      <div data-film>
        <img src={frameSrc(frames, reduced ? Math.round(frames.count * 0.65) : 1)} alt={alt} />
        {!reduced && (
          <>
            <canvas ref={canvas} aria-hidden="true" />
            {stories[data.slug][name].map(({ start, end, lead, accent }) => (
              <p key={lead} className={s.cue} data-cue data-start={start} data-end={end} aria-hidden="true">
                <span><span data-word>{lead}</span></span>
                <span><span data-word>{accent}</span></span>
              </p>
            ))}
          </>
        )}
      </div>
    </figure>
  );
}

function Chapter({ lines, text }: { lines: string[]; text: string }) {
  return (
    <section className={s.chapter}>
      <h3 aria-label={lines.join(' ')}>
        {lines.map(line => <span key={line}><span data-line>{line}</span></span>)}
      </h3>
      <p>{text}</p>
    </section>
  );
}

function DiagonalArrow() {
  return (
    <svg className={s.arrow} viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
      <path d="M4 20 20 4M7 4h13v13" stroke="currentColor" strokeWidth="3" />
    </svg>
  );
}

export function ProjectStory({ data, next, onNext, onClose }: Props) {
  const reduced = useReducedMotion();
  const root = useRef<HTMLElement>(null);
  const isNailDesign = data.slug === 'ana-julia-nail-design';
  const [shade, select] = useState(shades[0]);
  const isController = data.slug === 'gseven';
  const [finish, paint] = useState<Finish>(finishes[0]);
  const theme = (isNailDesign ? { '--polish-ink': shade.ink, '--polish-light': shade.light }
    : isController ? { '--room': finish.room } : undefined) as CSSProperties | undefined;
  const [paused, setPaused] = useState(false);
  useStoryMotion(root, reduced, data.slug);
  const story = stories[data.slug];
  const [first, second, third, fourth] = story.chapters;
  return (
    <article style={theme} data-project={data.slug} className={s.story} ref={root}>
      <nav>
        <button onClick={onClose}>← Projects</button>
        {data.url && <a href={data.url} target="_blank" rel="noopener noreferrer">View the site <DiagonalArrow /></a>}
      </nav>
      <header>
        <div className={s.brand}>
          <h2 id="project-file-name" tabIndex={-1}>{data.name}</h2>
          <svg aria-hidden="true" viewBox="0 0 100 100">
            {[0, 30, 60, 90, 120, 150].map(a =>
              <rect key={a} x="44" width="12" height="100" transform={`rotate(${a} 50 50)`} />)}
          </svg>
        </div>
        <div className={s.deck}>
          <span>{story.label}<br />{data.meta.year}</span>
          <p>{story.intro}</p>
          <span aria-hidden="true">↓</span>
        </div>
      </header>
      {isNailDesign && <NailStudio shade={shade} select={select} reduced={reduced} />}
      {isController && <ControllerStudio finish={finish} select={paint} reduced={reduced} />}
      <Sequence name="film" data={data} alt={story.alt} />
      <Chapter {...first} />
      <div className={s.band}>
        <div aria-hidden="true" className={s.track} style={{ animationPlayState: paused ? 'paused' : 'running' }}>
          {[0, 1].map(copy => (
            <span key={copy}>
              {story.marquee.map(word => (
                <span className={s.marqueeWord} key={word}>
                  {word}
                  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
                    <path d="M12 2v20M2 12h20M4.2 4.2l15.6 15.6M19.8 4.2 4.2 19.8" stroke="currentColor" strokeWidth="3" />
                  </svg>
                </span>
              ))}
            </span>
          ))}
        </div>
        {!reduced && (
          <button aria-label={paused ? 'Play marquee' : 'Pause marquee'} onClick={() => setPaused(!paused)}>
            <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" focusable="false">
              <path d={paused ? 'M5 2 14 8 5 14Z' : 'M4 2h2v12H4zM10 2h2v12h-2z'} />
            </svg>
          </button>
        )}
      </div>
      <Chapter {...second} />
      <Sequence name="dive" data={data} alt={`A close-up of the ${data.name} website`} />
      <Chapter {...third} />
      <section className={s.end}>
        <Chapter {...fourth} />
        <p>{data.meta.role}</p>
        <ul aria-label="Stack">{data.stack.map(item => <li key={item}>{item}</li>)}</ul>
        <button data-testid="next-project" onClick={onNext}><small>Next project</small>{next.name} <DiagonalArrow /></button>
      </section>
    </article>
  );
}
