import { useEffect, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { Eyebrow } from '../ui/Primitives';
import { whenVisible } from '../../lib/stage';
import { scrollToElement } from '../../lib/scroll';

type Props = {
  index?: string;
  eyebrow: string;
  title: ReactNode;
  lead?: ReactNode;
  leadPlaceholder?: boolean;
  art?: ReactNode;
  children?: ReactNode;
};

/** Inner-page header: eyebrow, giant split headline, optional 3D art, lead + meta row. */
export function PageHead({ index, eyebrow, title, lead, leadPlaceholder, art, children }: Props) {
  return (
    <header className={`page-head theme-dark${art ? ' page-head--art' : ''}`} data-theme="dark">
      <div className="container">
        <Eyebrow index={index}>{eyebrow}</Eyebrow>
        <div className="page-head__row">
          <h1 className="display page-head__title" data-split="chars">
            {title}
          </h1>
          {art && <div className="page-head__art">{art}</div>}
        </div>
        {(lead || children) && (
          <div className="page-head__meta">
            {lead && (
              <p className="lead page-head__lead" data-reveal data-placeholder={leadPlaceholder || undefined}>
                {lead}
              </p>
            )}
            {children}
          </div>
        )}
      </div>
    </header>
  );
}

/** After the page is revealed, glide to #hash targets (e.g. /services#service-two). */
export function useHashScroll() {
  const { hash } = useLocation();
  useEffect(() => {
    if (!hash) return;
    let timer = 0;
    const cancel = whenVisible(() => {
      timer = window.setTimeout(() => {
        const el = document.getElementById(decodeURIComponent(hash.slice(1)));
        if (el) scrollToElement(el, -96);
      }, 450);
    });
    return () => {
      cancel();
      window.clearTimeout(timer);
    };
  }, [hash]);
}
