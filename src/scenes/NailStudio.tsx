import { useEffect, useRef, useState } from 'react';
import type { createNailScene } from './nailScene.ts';
import s from './NailStudio.module.css';

// O gel usa a cor original. Os dois tons de texto preservam contraste sobre creme e preto.
export const shades = [
  { name: 'Wine', gel: '#5a0e1f', ink: '#5a0e1f', light: '#ff889e', filter: 'none', image: '/static/projects/ana-julia-nail-design/pincelada-vinho.webp' },
  { name: 'Blue', gel: '#1a35a8', ink: '#1a35a8', light: '#8eafff', filter: 'hue-rotate(245deg) saturate(1.7)', image: '/static/projects/ana-julia-nail-design/pincelada-azul.webp' },
  { name: 'Pink', gel: '#f2a9c0', ink: '#a5325f', light: '#ffbad2', filter: 'contrast(.65) brightness(1.85) saturate(.8)', image: '/static/projects/ana-julia-nail-design/pincelada-rosa.webp' },
  { name: 'Nude', gel: '#ddae97', ink: '#855539', light: '#edbd9e', filter: 'hue-rotate(38deg) contrast(.68) brightness(1.7) saturate(.7)', image: '/static/projects/ana-julia-nail-design/pincelada-nude.webp' },
  { name: 'Black', gel: '#141012', ink: '#1a1415', light: '#dad7dc', filter: 'grayscale(1) contrast(1.45)', image: '/static/projects/ana-julia-nail-design/pincelada-preto.webp' },
];
type Shade = typeof shades[number];
type Props = { shade: Shade; select: (shade: Shade) => void; reduced: boolean };

export function NailStudio({ shade, select, reduced }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const scene = useRef<Awaited<ReturnType<typeof createNailScene>> | null>(null);
  const color = useRef(shade.gel);

  useEffect(() => {
    color.current = shade.gel;
    scene.current?.paint(shade.gel);
  }, [shade]);

  useEffect(() => {
    let cancelled = false;
    setReady(false);
    async function mount() {
      const { createNailScene } = await import('./nailScene.ts');
      if (cancelled || !canvas.current) return;
      const initial = color.current;
      const instance = await createNailScene(canvas.current, initial, reduced, () => {
        if (!cancelled) setReady(false);
      });
      if (cancelled) return instance.dispose();
      scene.current = instance;
      if (initial !== color.current) instance.paint(color.current);
      setReady(true);
    }
    // Sem WebGL a imagem ainda acompanha a escolha do esmalte.
    mount().catch(() => { if (!cancelled) setReady(false); });
    return () => {
      cancelled = true;
      scene.current?.dispose();
      scene.current = null;
    };
  }, [reduced]);

  return (
    <section className={s.studio} aria-label="Try Ana Julia’s nail colors">
      <p className={s.title} lang="pt-BR">Transformando<br />unhas em <em>arte.</em></p>
      <div className={s.stage} role="img" aria-label={`Five almond-shaped nails in ${shade.name.toLowerCase()} polish`}>
        <div className={s.oval} />
        {!ready && <img src="/static/projects/ana-julia-nail-design/hero-unhas.webp" alt="" style={{ filter: shade.filter }} />}
        <canvas ref={canvas} style={{ opacity: ready ? 1 : 0 }} aria-hidden="true" />
      </div>
      <div className={s.palette} role="group" aria-label="Choose a nail polish color">
        <p>Pick a shade <span aria-hidden="true">↓</span></p>
        {shades.map(option => (
          <button type="button" key={option.name} aria-pressed={option === shade} onClick={() => select(option)}>
            <span>{option.name}</span>
            <img src={option.image} width="240" height="659" alt="" />
          </button>
        ))}
      </div>
    </section>
  );
}
