import { useEffect } from 'react';
import { site } from '../content/site';

function setMeta(selector: string, attr: 'name' | 'property', key: string, value: string) {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', value);
}

/** Per-page title, description and Open Graph tags. */
export function usePageMeta(title: string | null, description: string = site.description) {
  useEffect(() => {
    const full = title ? `${title} — ${site.name}` : `${site.name} — Marketing that earns attention`;
    document.title = full;
    setMeta('meta[name="description"]', 'name', 'description', description);
    setMeta('meta[property="og:title"]', 'property', 'og:title', full);
    setMeta('meta[property="og:description"]', 'property', 'og:description', description);
    setMeta('meta[property="og:url"]', 'property', 'og:url', window.location.href);
  }, [title, description]);
}
