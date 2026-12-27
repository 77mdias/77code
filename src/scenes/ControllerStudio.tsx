import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { createControllerScene } from './controllerScene.ts';
import s from './ControllerStudio.module.css';

// Quatro presets do configurador do site, um por botão. `room` pinta a sala e os destaques da ficha; `led`, as luzes do controle.
export const finishes = [
  { key: 'Y', name: 'Phoenix', room: '#ff6a12', led: '#ff5c00', image: '/static/projects/gseven/controller-phoenix.webp' },
  { key: 'X', name: 'Glacier', room: '#4aa8ff', led: '#2e9bff', image: '/static/projects/gseven/controller-glacier.webp' },
  { key: 'B', name: 'Inferno', room: '#ff5247', led: '#ff3d1f', image: '/static/projects/gseven/controller-inferno.webp' },
  { key: 'A', name: 'Aurora', room: '#3fe0a4', led: '#4dffc0', image: '/static/projects/gseven/controller-aurora.webp' },
] as const;
export type Finish = typeof finishes[number];
type Props = { finish: Finish; select: (finish: Finish) => void; reduced: boolean };

export function ControllerStudio({ finish, select, reduced }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const trigger = useRef<HTMLInputElement>(null);
  const [ready, setReady] = useState(false);
  const scene = useRef<Awaited<ReturnType<typeof createControllerScene>> | null>(null);
  const current = useRef(finish);

  useEffect(() => {
    if (current.current === finish) return;
    current.current = finish;
    scene.current?.paint(finish);
  }, [finish]);

  useEffect(() => {
    let cancelled = false;
    setReady(false);
    async function mount() {
      const { createControllerScene } = await import('./controllerScene.ts');
      if (cancelled || !canvas.current) return;
      const initial = current.current;
      const instance = await createControllerScene(canvas.current, initial, finishes, reduced, select, () => {
        if (!cancelled) setReady(false);
      });
      if (cancelled) return instance.dispose();
      scene.current = instance;
      if (initial !== current.current) instance.paint(current.current);
      instance.pull(trigger.current!.valueAsNumber / 100);
      setReady(true);
    }
    // Sem WebGL a imagem ainda acompanha a escolha do acabamento.
    mount().catch(() => { if (!cancelled) setReady(false); });
    return () => {
      cancelled = true;
      scene.current?.dispose();
      scene.current = null;
    };
  }, [reduced, select]);

  return (
    <section className={s.studio} aria-label="Try the GSeven controller">
      <p className={s.title}>Press any <span>button</span></p>
      <div className={s.stage} role="img" aria-label={`Phoenix controller in the ${finish.name} finish`}>
        {!ready && <img src={finish.image} alt="" />}
        <canvas ref={canvas} style={{ opacity: ready ? 1 : 0 }} aria-hidden="true" />
      </div>
      <div className={s.keys} role="group" aria-label="Choose a controller finish">
        {finishes.map(option => (
          <button type="button" key={option.key} data-key={option.key} style={{ '--led': option.room } as CSSProperties}
            aria-pressed={option === finish} onClick={() => select(option)}>
            <b>{option.key}</b> <span>{option.name}</span>
          </button>
        ))}
      </div>
      <label className={s.trigger}>
        <span>Pull the trigger to take it apart</span>
        <input ref={trigger} type="range" min="0" max="100" defaultValue="0" disabled={!ready}
          onInput={event => scene.current?.pull(event.currentTarget.valueAsNumber / 100)} />
        <small>Drag a stick to turn it around</small>
      </label>
    </section>
  );
}
