import type { ReactNode } from 'react';
import { site } from '../../content/site';

/* Small shared pieces for the landing page. */

export const mailto = (subject?: string) =>
  `${site.email.href}${subject ? `?subject=${encodeURIComponent(subject)}` : ''}`;

export function Logo({ className = '' }: { className?: string }) {
  return (
    <img
      className={`lp-logo ${className}`}
      src={`${import.meta.env.BASE_URL}brand/studio81-logo-white-960.png`}
      srcSet={`${import.meta.env.BASE_URL}brand/studio81-logo-white-960.png 960w, ${import.meta.env.BASE_URL}brand/studio81-logo-white-1868.png 1868w`}
      sizes="(min-width: 900px) 320px, 200px"
      alt="Studio 81 Marketing"
      width={1868}
      height={900}
      decoding="async"
    />
  );
}

export function ArrowUpRight() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <path d="M4.5 11.5 11.5 4.5M5.5 4.5h6v6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Plus() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" className="lp-plus">
      <path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function Spark() {
  return (
    <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true" className="lp-spark">
      <path d="M8 1.5v13M1.5 8h13M3.4 3.4l9.2 9.2M12.6 3.4l-9.2 9.2" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.3.8 3.2.7a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.2-.2-.5-.3Z"
      />
    </svg>
  );
}

export function MailIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <path d="M3.5 6.5h17v11h-17zM3.8 7l8.2 6 8.2-6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}

/** A section title in the template's voice: grotesk, with an italic serif accent. */
export function Title({ as: Tag = 'h2', children, className = '', id }: { as?: 'h1' | 'h2' | 'h3'; children: ReactNode; className?: string; id?: string }) {
  return (
    <Tag id={id} className={`lp-title ${className}`} data-split="lines">
      {children}
    </Tag>
  );
}

export function Btn({
  href,
  children,
  variant = 'dark',
  icon,
  external,
}: {
  href: string;
  children: ReactNode;
  variant?: 'dark' | 'light' | 'glass' | 'taupe' | 'outline' | 'ghost';
  icon?: ReactNode;
  external?: boolean;
}) {
  return (
    <a
      className={`lp-btn lp-btn--${variant}`}
      href={href}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    >
      <span>{children}</span>
      {icon && <span className="lp-btn__icon">{icon}</span>}
    </a>
  );
}
