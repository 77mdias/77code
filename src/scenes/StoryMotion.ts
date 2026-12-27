import { useEffect, type RefObject } from 'react';
import type { CaseFile } from '../content/cases.ts';
import Lenis from 'lenis';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import gsap from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { registerGsap } from '../lib/motion.ts';

registerGsap();
gsap.registerPlugin(SplitText);

// A direção acompanha a ação do filme. O avanço continua linear e reversível.
type Slug = CaseFile['slug'];
const choreography = {
  criptenv: { from: 'start', entry: { yPercent: 105 }, exit: { yPercent: -105 } },
  ateliesys: { from: 'end', entry: { yPercent: 105, xPercent: -10 }, exit: { yPercent: -105 } },
  'ana-julia-nail-design': { from: 'center', entry: { yPercent: 105, rotation: 6 }, exit: { yPercent: -105, rotation: -4 } },
  'lene-studio-beauty': { from: 'start', entry: { xPercent: -105 }, exit: { xPercent: 105 } },
  atrio: { from: 'center', entry: { scale: 0.78, yPercent: 105 }, exit: { scale: 1.15, yPercent: -105 } },
  autogiro: { from: 'end', entry: { xPercent: 105, skewX: -10 }, exit: { xPercent: -105, skewX: -10 } },
  nexa: { from: 'edges', entry: { scale: 0.8, xPercent: -105 }, exit: { scale: 1.1, xPercent: 105 } },
  range77: { from: 'center', entry: { yPercent: 105, scaleY: 0.4 }, exit: { yPercent: -105, scaleY: 0.4 } },
  gseven: { from: 'edges', entry: { yPercent: 105, rotation: -7 }, exit: { yPercent: -105, rotation: 5 } },
} as const;

export function useStoryMotion(root: RefObject<HTMLElement | null>, reduced: boolean, slug: Slug) {
  useEffect(() => {
    const article = root.current;
    const scroller = article?.closest('dialog');
    if (!article || !scroller || reduced) return;

    const lenis = new Lenis({ wrapper: scroller, content: article, lerp: 0.12 });
    lenis.on('scroll', ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    const ctx = gsap.context(() => {}, article);
    const frame = requestAnimationFrame(() => {
      ctx.add(() => {
        const title = article.querySelector('h2');
        if (title) {
          const split = SplitText.create(title, { type: 'words,chars', tag: 'span' });
          gsap.from(split.chars, {
            yPercent: 65, opacity: 0, stagger: { each: Math.min(0.04, 0.42 / split.chars.length), from: choreography[slug].from }, duration: 0.72, ease: 'power3.out',
          });
          gsap.to(title, {
            scale: 0.84, xPercent: -5, yPercent: -14, ease: 'none',
            scrollTrigger: { scroller, trigger: title, start: 'top top', end: 'bottom top', scrub: true },
          });
        }

        article.querySelectorAll('h3').forEach((trigger) => {
          const lines = trigger.querySelectorAll('[data-line]');
          if (!lines.length) return;
          gsap.from(lines, {
            yPercent: 105, stagger: 0.12, duration: 0.56, ease: 'none',
            scrollTrigger: { scroller, trigger, start: 'top 96%', end: 'clamp(top 58%)', scrub: true },
          });
        });

        article.querySelectorAll('[data-film]').forEach((trigger) => {
          gsap.fromTo(trigger, { clipPath: 'inset(0% 8%)' }, {
            clipPath: 'inset(0% 0%)', ease: 'none',
            scrollTrigger: { scroller, trigger: trigger.parentElement, start: 'top bottom', end: 'top 35%', scrub: true },
          });
        });
      });
    });
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      cancelAnimationFrame(frame);
      ctx.revert();
    };
  }, [root, reduced, slug]);
}

export function createCaptions(trigger: HTMLElement, slug: Slug) {
  const { entry, exit } = choreography[slug];
  const timeline = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
  // Preserva as pausas antes e depois das legendas na escala de progresso do vídeo.
  timeline.set({}, {}, 1);
  trigger.querySelectorAll<HTMLElement>('[data-cue]').forEach((cue) => {
    const start = Number(cue.dataset.start);
    const end = Number(cue.dataset.end);
    const words = cue.querySelectorAll('[data-word]');
    const transition = (end - start) * 0.2;
    const stagger = transition * 0.2;
    const duration = transition - stagger;
    timeline
      .fromTo(cue, { opacity: 0 }, { opacity: 1, duration: transition }, start)
      .fromTo(words, entry, {
        xPercent: 0, yPercent: 0, scale: 1, rotation: 0, skewX: 0, duration, stagger,
      }, start)
      .to(words, { ...exit, duration, stagger }, end - transition)
      .to(cue, { opacity: 0, duration: transition }, end - transition);
  });
  return timeline;
}
