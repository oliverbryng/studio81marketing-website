import ParticleCanvas from './particles/ParticleCanvas';
import type { LayoutFn, ParticleSignal } from './particles/ParticleScene';

/*
 * Hero: dust gathers into the real Studio81 logo (turned slightly in space, right of the
 * headline). On scroll the same points re-form as a giant "81" — the brand number — so the
 * hero is one object changing shape, not a fade between pictures (motion-effects: particle logo).
 */

export type HeroSignal = ParticleSignal;

const layout: LayoutFn = (vw, vh, aspectA, aspectB) => {
  const portrait = vw / vh < 0.9;
  if (portrait) {
    const sa = Math.min(vw * 0.86, (vh * 0.3) / aspectA);
    const sb = Math.min(vw * 0.82, (vh * 0.5) / aspectB);
    return {
      a: { x: 0, y: vh * 0.17, scale: sa, rot: -0.12 },
      b: { x: 0, y: vh * 0.04, scale: sb, rot: 0 },
    };
  }
  const sa = Math.min(vw * 0.44, (vh * 0.42) / aspectA);
  const sb = Math.min(vw * 0.6, (vh * 0.66) / aspectB);
  return {
    a: { x: vw * 0.2, y: vh * 0.07, scale: sa, rot: -0.32 },
    b: { x: 0, y: vh * 0.02, scale: sb, rot: 0 },
  };
};

export default function HeroCanvas({
  signal,
  active,
  reduced,
  onReady,
}: {
  signal: HeroSignal;
  active: boolean;
  reduced: boolean;
  onReady: () => void;
}) {
  const small = window.innerWidth < 760;
  return (
    <ParticleCanvas
      sources={[{ kind: 'image', url: '/brand/studio81-logo-white.png' }, { kind: 'text', text: '81', italic: true, weight: 300 }]}
      count={small ? 9000 : 20000}
      stars={small ? 1400 : 3200}
      signal={signal}
      layout={layout}
      active={active}
      reduced={reduced}
      onReady={onReady}
    />
  );
}
