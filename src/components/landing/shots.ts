import { useSyncExternalStore } from 'react';

/*
 * "Photographs" taken inside the hero scene once it has settled: the same bottle, meadow and pool
 * from other angles and other moments of the story. Cards further down the page use them, so every
 * image on the page comes from one consistent set. Until they exist, the cards show a CSS light study.
 */

export type ShotName = 'web' | 'brand' | 'mail' | 'social' | 'content' | 'ads' | 'horizon' | 'poster';

let shots: Partial<Record<ShotName, string>> = {};
const subs = new Set<() => void>();

export function setShot(name: ShotName, url: string) {
  shots = { ...shots, [name]: url };
  if (import.meta.env.DEV) (window as unknown as { __shots: typeof shots }).__shots = shots;
  subs.forEach((f) => f());
}

export function useShot(name: ShotName) {
  return useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      return () => subs.delete(cb);
    },
    () => shots[name],
  );
}
