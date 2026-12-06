import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { sampleImage, sampleText, sortByX, type Shape } from './shapes';
import { CAM_Z, ParticleScene, type LayoutFn, type ParticleSignal } from './ParticleScene';

export type ShapeSource =
  | { kind: 'image'; url: string }
  | { kind: 'text'; text: string; italic?: boolean; weight?: number };

const load = (s: ShapeSource, count: number, seed: number) =>
  s.kind === 'image' ? sampleImage(s.url, count, seed) : sampleText(s.text, count, { italic: s.italic, weight: s.weight, seed });

/** Reduced motion renders on demand: redraw the still frame whenever the page comes back into view. */
function RedrawOnShow() {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const on = () => document.visibilityState === 'visible' && invalidate();
    document.addEventListener('visibilitychange', on);
    window.addEventListener('pageshow', on);
    return () => {
      document.removeEventListener('visibilitychange', on);
      window.removeEventListener('pageshow', on);
    };
  }, [invalidate]);
  return null;
}

/** Drop the pixel ratio if the device can't hold ~45fps (checked once after warm-up). */
function AdaptiveQuality() {
  const setDpr = useThree((s) => s.setDpr);
  const dpr = useThree((s) => s.viewport.dpr);
  const acc = useRef({ frames: 0, time: 0, done: false });
  useFrame((_, delta) => {
    const a = acc.current;
    if (a.done) return;
    a.frames++;
    if (a.frames < 30) return; // ignore warm-up (shader compile, first layout)
    a.time += delta;
    if (a.frames >= 120) {
      a.done = true;
      const avg = a.time / 90;
      if (avg > 1 / 45 && dpr > 1) setDpr(1);
    }
  });
  return null;
}

type Props = {
  sources: [ShapeSource, ShapeSource?];
  count: number;
  stars: number;
  signal: ParticleSignal;
  layout: LayoutFn;
  active: boolean;
  reduced: boolean;
  maxDpr?: number;
  /** Solid clear colour, or null for a transparent canvas over the page. */
  background?: string | null;
  onReady?: () => void;
};

export default function ParticleCanvas({ sources, count, stars, signal, layout, active, reduced, maxDpr = 1.5, background = '#0a0a0a', onReady }: Props) {
  const [shapes, setShapes] = useState<[Shape, Shape] | null>(null);
  const key = JSON.stringify(sources) + count;

  useEffect(() => {
    let alive = true;
    (async () => {
      const a = sortByX(await load(sources[0], count, 81));
      const b = sources[1] ? sortByX(await load(sources[1], count, 82)) : a;
      if (alive) setShapes([a, b]);
    })().catch(() => {
      /* sampling failed (very old browser) — the CSS backdrop stays */
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // Reduced motion: nothing moves, so render live briefly while everything settles, then on demand.
  const [settled, setSettled] = useState(false);
  const [drawn, setDrawn] = useState(false);
  useEffect(() => {
    if (!drawn || !reduced) return;
    const t = window.setTimeout(() => setSettled(true), 1200);
    return () => window.clearTimeout(t);
  }, [drawn, reduced]);
  const handleFirstFrame = () => {
    setDrawn(true);
    onReady?.();
  };

  if (!shapes) return null;
  return (
    <Canvas
      dpr={[1, Math.min(maxDpr, window.devicePixelRatio || 1)]}
      gl={{ antialias: false, alpha: background === null, powerPreference: 'high-performance', stencil: false, depth: false, preserveDrawingBuffer: reduced }}
      camera={{ fov: 35, near: 0.1, far: 120, position: [0, 0, CAM_Z] }}
      frameloop={reduced ? (settled ? 'demand' : 'always') : active ? 'always' : 'never'}
      aria-hidden="true"
    >
      {background && <color attach="background" args={[background]} />}
      <ParticleScene shapes={shapes} stars={stars} signal={signal} layout={layout} reduced={reduced} onFirstFrame={handleFirstFrame} />
      {reduced ? <RedrawOnShow /> : <AdaptiveQuality />}
    </Canvas>
  );
}
