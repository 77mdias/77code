import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { registerGsap, useReducedMotion } from '../lib/motion.ts';

registerGsap();

// Trilho de uma cena presa: a primeira filha (a seção) fica `sticky` (global.css) por `screens` alturas de tela.
// Quem prende é o navegador, no mesmo quadro da rolagem. O `pin` do ScrollTrigger prende por script: no toque ele
// chegava alguns quadros depois, e uma faixa do fundo ou da próxima cena aparecia na borda.
// A altura é em px e só muda no recálculo do ScrollTrigger: o teclado do celular não mexe no comprimento da página.
export function Pin({ screens, children }: { screens: number; children: ReactNode }) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (reduced) return;
    const track = ref.current!;
    const size = () => { track.style.height = `${(track.firstElementChild as HTMLElement).offsetHeight + innerHeight * screens}px`; };
    size();
    ScrollTrigger.addEventListener('refreshInit', size);
    return () => { ScrollTrigger.removeEventListener('refreshInit', size); track.style.height = ''; };
  }, [reduced, screens]);
  return <div ref={ref} className={reduced ? undefined : 'pin'}>{children}</div>;
}
