import { useEffect, useRef, type ReactNode } from 'react';
import { gsap, useGSAP } from '../../lib/gsap';
import { hasFinePointer, motionOn } from '../../lib/env';
import { site } from '../../content/site';

/** "(02) —— The studio" */
export function Eyebrow({ index, children, className = '' }: { index?: string; children: ReactNode; className?: string }) {
  return (
    <p className={`eyebrow label ${className}`} data-reveal>
      {index && <span className="eyebrow__index">({index})</span>}
      <span className="eyebrow__rule" aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

/** Magnetic pull toward the pointer: max 12px, springs back with power3.out over 0.6s (MOTION.md §4). */
export function Magnetic({ children, max = 12, className = '' }: { children: ReactNode; max?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useGSAP(
    (_c, contextSafe) => {
      const el = ref.current;
      if (!el || !contextSafe || !hasFinePointer() || !motionOn()) return;
      const xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3.out' });
      const yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3.out' });
      const clamp = gsap.utils.clamp(-max, max);
      const move = contextSafe((e: PointerEvent) => {
        const r = el.getBoundingClientRect();
        xTo(clamp((e.clientX - (r.left + r.width / 2)) * 0.35));
        yTo(clamp((e.clientY - (r.top + r.height / 2)) * 0.35));
      });
      const leave = contextSafe(() => {
        xTo(0);
        yTo(0);
      });
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerleave', leave);
      return () => {
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerleave', leave);
      };
    },
    { scope: ref },
  );
  return (
    <span ref={ref} className={`magnetic ${className}`}>
      {children}
    </span>
  );
}

/** Tilt toward the pointer, max 6deg, springs back over 0.6s. */
export function useTilt<T extends HTMLElement>(max = 6) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !hasFinePointer() || !motionOn()) return;
    gsap.set(el, { transformPerspective: 1000 });
    const rx = gsap.quickTo(el, 'rotationX', { duration: 0.6, ease: 'power3.out' });
    const ry = gsap.quickTo(el, 'rotationY', { duration: 0.6, ease: 'power3.out' });
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      ry(px * 2 * max);
      rx(-py * 2 * max);
      el.style.setProperty('--mx', `${(px + 0.5) * 100}%`);
      el.style.setProperty('--my', `${(py + 0.5) * 100}%`);
    };
    const leave = () => {
      rx(0);
      ry(0);
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
      gsap.killTweensOf(el);
    };
  }, [max]);
  return ref;
}

/*
 * Designed placeholder art in the logo's frame language: nested frames receding into depth,
 * an outlined numeral and an "awaiting" label. Swap for real photography when supplied.
 */
export function PlaceholderArt({
  label,
  index,
  ratio = '4 / 5',
  variant = 0,
  className = '',
}: {
  label: string;
  index?: string;
  ratio?: string;
  variant?: number;
  className?: string;
}) {
  const frames = [0, 1, 2, 3, 4, 5];
  const ox = [0, 6, -5, 4][variant % 4];
  const oy = [0, -4, 3, 5][variant % 4];
  return (
    <div className={`ph-art ph-art--v${variant % 4} ${className}`} style={{ aspectRatio: ratio }} role="img" aria-label={`${label} (placeholder)`}>
      <div className="ph-art__inner" data-mask-inner>
        <div className="ph-art__tunnel" aria-hidden="true">
          {frames.map((i) => (
            <span
              key={i}
              style={{
                transform: `translate(${ox * i * 0.6}%, ${oy * i * 0.6}%) scale(${1 - i * 0.14})`,
                opacity: 1 - i * 0.13,
              }}
            />
          ))}
        </div>
        {index && (
          <span className="ph-art__num" aria-hidden="true">
            {index}
          </span>
        )}
      </div>
      <span className="ph-art__label label" data-placeholder>
        {label} — awaiting client
      </span>
      <span className="ph-art__tick ph-art__tick--tl" aria-hidden="true" />
      <span className="ph-art__tick ph-art__tick--br" aria-hidden="true" />
    </div>
  );
}

/** Social / external link; placeholder links (href "#") render as inert text so no link is dead. */
export function Ext({ href, children, className = '', placeholder }: { href: string; children: ReactNode; className?: string; placeholder?: boolean }) {
  if (!href || href === '#') {
    return (
      <span className={`${className} is-pending`} data-placeholder title="Link awaiting client">
        {children}
      </span>
    );
  }
  const external = /^https?:/.test(href);
  return (
    <a
      className={className}
      href={href}
      data-placeholder={placeholder || undefined}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    >
      {children}
    </a>
  );
}

export function Socials({ className = '' }: { className?: string }) {
  return (
    <ul className={className}>
      {site.socials.map((s) => (
        <li key={s.label}>
          <Ext href={s.href} placeholder={s.placeholder}>
            {s.label}
          </Ext>
        </li>
      ))}
    </ul>
  );
}
