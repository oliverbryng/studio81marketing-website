import GlassCanvas, { type GlassSignal } from './glass/GlassCanvas';

/*
 * Hero: the brand number "81" as a piece of optical glass in a monochrome studio light rig,
 * right of the headline. On scroll it turns, moves to centre stage and the light sweeps across it.
 */

export type HeroSignal = GlassSignal;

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
  return <GlassCanvas text="81" layout="hero" signal={signal} active={active} reduced={reduced} onReady={onReady} />;
}
