import type { ReactNode } from 'react';

/** Label that rolls up to a duplicate of itself on hover. The duplicate is hidden from screen readers. */
export function Roll({ children }: { children: ReactNode }) {
  return (
    <span className="roll">
      <span>{children}</span>
      <span aria-hidden="true">{children}</span>
    </span>
  );
}
