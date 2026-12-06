import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { hasWebGL, prefersReducedMotion } from '../../lib/env';

const FrameObject = lazy(() => import('./FrameObject'));

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <CssFrame /> : this.props.children;
  }
}

function CssFrame() {
  return (
    <div className="frame3d__css" aria-hidden="true">
      <span />
      <span />
      <span />
    </div>
  );
}

/** Lazy, self-pausing wrapper around the 3D frame still life. Falls back to CSS frames without WebGL. */
export function Frame3D({ className = '', variant = 'logo' }: { className?: string; variant?: 'logo' | 'empty' }) {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);
  const [ready, setReady] = useState(false);
  const [webgl] = useState(hasWebGL);
  const reduced = prefersReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setActive(e.isIntersecting), { rootMargin: '100px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className={`frame3d${ready || !webgl ? ' is-ready' : ''} ${className}`}>
      {webgl ? (
        <Boundary>
          <Suspense fallback={null}>
            <FrameObject reduced={reduced} active={active} variant={variant} onReady={() => setReady(true)} />
          </Suspense>
        </Boundary>
      ) : (
        <CssFrame />
      )}
    </div>
  );
}
