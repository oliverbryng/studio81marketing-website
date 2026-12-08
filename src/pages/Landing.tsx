import { useEffect, useRef, useState, type ReactNode } from 'react';
import { adsFormula, industries, services, site } from '../content/site';
import { gsap, ScrollTrigger, SplitText, useGSAP } from '../lib/gsap';
import { motionOn, prefersReducedMotion } from '../lib/env';
import { getLenis, scrollToElement, startSmoothScroll, stopSmoothScroll } from '../lib/scroll';
import { useReveals } from '../lib/useReveals';
import { usePageMeta } from '../lib/usePageMeta';
import HeroStage, { type HeroSignal } from '../components/landing/HeroStage';
import { ArrowUpRight, Logo, mailto, Plus } from '../components/landing/bits';
import { ShowcaseArt, type ArtKind } from '../components/landing/ShowcaseArt';
import '../styles/landing.css';

const LINKS = [
  { id: 'work', label: 'Work' },
  { id: 'services', label: 'Services' },
  { id: 'approach', label: 'Approach' },
  { id: 'ads-formula', label: 'Ads Formula' },
  { id: 'faq', label: 'FAQ' },
];

const CONSULT = mailto('I want to elevate my marketing');

function go(id: string) {
  return (e: React.MouseEvent) => {
    e.preventDefault();
    scrollToElement(`#${id}`, id === 'top' ? 0 : -8);
  };
}

/** A giant, grey, uppercase section title (the page's display voice). Letters rise in on scroll. */
function Display({ id, children, className = '', as: Tag = 'h2' }: { id?: string; children: ReactNode; className?: string; as?: 'h2' | 'h3' }) {
  return (
    <Tag id={id} className={`lp-display ${className}`} data-split="rise">
      {children}
    </Tag>
  );
}

/** Button label that rolls up to a copy of itself on hover. */
function Roll({ children }: { children: string }) {
  return (
    <span className="lp-roll">
      <span data-label={children}>{children}</span>
    </span>
  );
}

/* ---------------- nav ---------------- */

function Nav() {
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    let last = window.scrollY;
    const on = () => {
      const y = window.scrollY;
      setSolid(y > 40);
      // hide while reading down, come back on the way up
      if (Math.abs(y - last) > 6) {
        setHidden(y > last && y > window.innerHeight * 0.9);
        last = y;
      }
    };
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  useEffect(() => {
    if (!open) return;
    const lenis = getLenis();
    lenis?.stop();
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', key);
    return () => {
      lenis?.start();
      window.removeEventListener('keydown', key);
    };
  }, [open]);

  const jump = (id: string) => (e: React.MouseEvent) => {
    setOpen(false);
    getLenis()?.start(); // the open menu stops smooth scroll; let it move again first
    go(id)(e);
  };

  return (
    <header
      className={`lp-nav${solid ? ' is-solid' : ''}${hidden && !open ? ' is-hidden' : ''}${open ? ' is-open' : ''}`}
    >
      <a href="#top" className="lp-nav__brand" onClick={jump('top')} aria-label="Studio 81 Marketing, back to top">
        <Logo />
      </a>
      <nav className="lp-nav__links" aria-label="Sections">
        <ul>
          {LINKS.map((l) => (
            <li key={l.id}>
              <a href={`#${l.id}`} onClick={jump(l.id)}>
                {l.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <a className="lp-nav__cta" href="#contact" onClick={jump('contact')}>
        <Roll>Let’s talk</Roll>
      </a>
      <button
        className="lp-nav__toggle"
        aria-expanded={open}
        aria-controls="lp-menu"
        aria-label={open ? 'Close menu' : 'Open menu'}
        onClick={() => setOpen((o) => !o)}
      >
        <i />
        <i />
      </button>

      <div id="lp-menu" className="lp-menu" hidden={!open}>
        <ul>
          {LINKS.map((l, i) => (
            <li key={l.id} style={{ transitionDelay: `${0.06 + i * 0.04}s` }}>
              <a href={`#${l.id}`} onClick={jump(l.id)}>
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <div className="lp-menu__foot">
          <a href={site.email.href}>{site.email.label}</a>
          <a href={site.whatsapp.href} target="_blank" rel="noopener noreferrer">
            WhatsApp {site.phone.label}
          </a>
        </div>
      </div>
    </header>
  );
}

/* ---------------- hero ---------------- */

const STEPS = [
  { k: 'Design', t: 'A brand people want to pick up.', d: 'Identity, packaging and label.' },
  { k: 'Advertising', t: 'Ads that stop the scroll.', d: 'Social, print and outdoor.' },
  { k: 'Web & social', t: 'A home online, and a voice on social.', d: 'Websites, content and posts.' },
  { k: 'Growth', t: 'Then it grows.', d: 'More people who know it, want it and come back.' },
];
/** Where in the pinned scroll (0–1) the camera has arrived at each step, and the story value there. */
const STEP_AT = [0.21, 0.45, 0.68, 0.95];
const STEP_P = [0.225, 0.475, 0.725, 1];
/** Which step is showing at a point of the pinned scroll (-1 = the headline). */
const stepAt = (t: number) => (t < 0.05 ? -1 : t < 0.27 ? 0 : t < 0.52 ? 1 : t < 0.77 ? 2 : 3);

function Hero() {
  const root = useRef<HTMLElement>(null);
  const media = useRef<HTMLDivElement>(null);
  const trigger = useRef<ScrollTrigger | null>(null);
  const reduced = prefersReducedMotion();
  // /?story=0.4 freezes the scene at a point in the story (for screenshots)
  const forced = new URLSearchParams(window.location.search).get('story');
  const signal = useRef<HeroSignal>({ intro: reduced || forced ? 1 : 0, p: Number(forced ?? 0) }).current;
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState(true);
  const [step, setStep] = useState(-1);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let on = true;
    const update = () => setActive(on && document.visibilityState === 'visible');
    const io = new IntersectionObserver(([e]) => {
      on = e.isIntersecting;
      update();
    });
    io.observe(el);
    document.addEventListener('visibilitychange', update);
    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', update);
    };
  }, []);

  useGSAP(
    () => {
      const pin = {
        trigger: root.current,
        start: 'top top',
        end: () => `+=${Math.round(window.innerHeight * 3.4)}`,
        pin: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
      };

      if (reduced) {
        // Reduced motion: no camera flight. The scroll still walks through the four steps,
        // each one a still that swaps in with a short fade.
        let shown = -1;
        let tid = 0;
        trigger.current = ScrollTrigger.create({
          ...pin,
          onUpdate: (self) => {
            const i = stepAt(self.progress);
            if (i === shown) return;
            shown = i;
            setStep(i);
            const el = media.current;
            window.clearTimeout(tid);
            if (el) el.style.opacity = '0';
            tid = window.setTimeout(() => {
              signal.p = i < 0 ? 0 : STEP_P[i];
              signal.redraw?.();
              if (el) el.style.opacity = '';
            }, 220);
          },
        });
        return () => window.clearTimeout(tid);
      }

      const split = SplitText.create('.lp-hero__title', { type: 'lines', mask: 'lines' });
      gsap.set('.lp-hero__title', { visibility: 'visible' });
      gsap
        .timeline({ defaults: { ease: 'expo.out' }, delay: 0.25 })
        .from(document.querySelector('.lp-nav'), { opacity: 0, y: -14, duration: 1.1, clearProps: 'transform,opacity' }, 0)
        .from(split.lines, { yPercent: 110, duration: 1.4, stagger: 0.08 }, 0.15)
        .from('.lp-hero__actions > *', { opacity: 0, y: 18, duration: 1.1, stagger: 0.08 }, 0.5)
        .from('.lp-rail', { opacity: 0, x: 16, duration: 1.1 }, 0.7);

      // The story: the hero stays pinned while the scroll drives the scene through four steps.
      const steps = gsap.utils.toArray<HTMLElement>('.lp-story__step');
      let shown = -1;
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          ...pin,
          scrub: 0.6,
          onUpdate: (self) => {
            const i = stepAt(self.progress);
            if (i !== shown) setStep((shown = i));
          },
        },
      });
      trigger.current = tl.scrollTrigger ?? null;
      if (!forced) tl.to(signal, { p: 1, duration: 0.94 }, 0);
      tl
        .to('.lp-hero__foot', { opacity: 0, y: 24, duration: 0.05, ease: 'power1.in' }, 0.005)
        .fromTo('.lp-story', { opacity: 0 }, { opacity: 1, duration: 0.04 }, 0.05);
      // each caption holds while the camera arrives at its step, then hands over to the next
      steps.forEach((el, i) => {
        const a = i === 0 ? 0.07 : i * 0.25 + 0.04;
        const lines = el.querySelectorAll('.lp-story__k, p, small');
        tl.fromTo(lines, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.05, stagger: 0.012, ease: 'power3.out' }, a);
        if (i < steps.length - 1) tl.to(lines, { opacity: 0, y: -24, duration: 0.03, stagger: 0.006, ease: 'power1.in' }, (i + 1) * 0.25 + 0.005);
      });
      tl.to({}, { duration: 0.06 }, 0.94);
    },
    { scope: root },
  );

  useEffect(() => {
    if (!ready || reduced || forced) return;
    const tw = gsap.to(signal, { intro: 1, duration: 3.2, ease: 'power3.out' });
    return () => {
      tw.kill();
    };
  }, [ready, reduced, forced, signal]);

  /** Jump to a step of the story. */
  const goTo = (i: number) => {
    const st = trigger.current;
    if (!st) return;
    const y = st.start + (st.end - st.start) * STEP_AT[i];
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(y, { duration: 1.6 });
    else window.scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' });
  };

  return (
    <section
      ref={root}
      id="top"
      className={`lp-hero${reduced ? ' is-still' : ''}${step >= 0 ? ' is-story' : ''}`}
      aria-labelledby="lp-hero-title"
    >
      <div ref={media} className={`lp-hero__media${ready ? ' is-ready' : ''}`} aria-hidden="true">
        <HeroStage signal={signal} active={active} reduced={reduced} onReady={() => setReady(true)} />
        <div className="lp-hero__shade" />
      </div>

      <div className="lp-hero__foot">
        <h1 id="lp-hero-title" className="lp-hero__title">
          <span>Meet Studio 81. Building brands that convert.</span> Branding, websites, content, social media,
          newsletters and ads, from one studio that understands the link between marketing and sales.
        </h1>
        <div className="lp-hero__actions">
          <a className="lp-hero__link" href={CONSULT}>
            Book a free consultation
          </a>
          <a className="lp-btn lp-btn--glass" href="#work" onClick={go('work')}>
            <Roll>What we do</Roll>
          </a>
        </div>
      </div>

      <ol className="lp-story" aria-label="What we do">
        {STEPS.map((s, i) => (
          <li key={s.k} className={`lp-story__step${step === i ? ' is-on' : ''}`}>
            <span className="lp-story__k">
              {String(i + 1).padStart(2, '0')} / {s.k}
            </span>
            <p>{s.t}</p>
            <small>{s.d}</small>
          </li>
        ))}
      </ol>

      <nav className="lp-rail" aria-label="Story steps">
        {STEPS.map((s, i) => (
          <button
            key={s.k}
            type="button"
            className={step === i ? 'is-on' : step > i ? 'is-past' : ''}
            aria-current={step === i ? 'step' : undefined}
            onClick={() => goTo(i)}
          >
            <span>{String(i + 1).padStart(2, '0')}</span>
            {s.k}
          </button>
        ))}
      </nav>
    </section>
  );
}

/* ---------------- work: what we do, one big visual per service ---------------- */

/** Studio81's six services (studio81marketing.com), each in one short line. */
const WORK: { art: ArtKind; name: string; line: string }[] = [
  { art: 'web', name: 'Web Design & SEO', line: 'Websites that get found and turn visitors into customers.' },
  { art: 'identity', name: 'Branding & Graphic Design', line: 'A clear look that people recognise and trust.' },
  { art: 'mail', name: 'Newsletters & Lead Generation', line: 'E-mails that win new leads and turn them into customers.' },
  { art: 'social', name: 'Social Media Management', line: 'A clear plan that grows your audience.' },
  { art: 'content', name: 'Content Creation', line: 'Photo and video that gets your brand noticed.' },
  { art: 'poster', name: 'Advertising', line: 'Paid ads that reach the right people and pay back.' },
];

function Work() {
  return (
    <section id="work" className="lp-sec lp-work" aria-labelledby="lp-work-title">
      <Display id="lp-work-title">What we do</Display>
      <ul className="lp-work__grid">
        {WORK.map((w, i) => (
          <li key={w.art} className="lp-tile">
            <a href="#services" onClick={go('services')}>
              <div className="lp-tile__media" data-reveal="mask">
                <div className="lp-tile__inner" data-mask-inner>
                  <ShowcaseArt kind={w.art} />
                </div>
                <span className="lp-tile__tag">{String(i + 1).padStart(2, '0')}</span>
              </div>
              <p className="lp-tile__cap" data-reveal>
                <strong>{w.name}</strong> {w.line}
              </p>
            </a>
          </li>
        ))}
      </ul>
      <div className="lp-center" data-reveal>
        <a className="lp-btn lp-btn--outline" href="#services" onClick={go('services')}>
          <Roll>All services</Roll>
        </a>
      </div>
    </section>
  );
}

/* ---------------- services: a list you read down ---------------- */

const byslug = (slug: string) => services.find((s) => s.slug === slug)?.intro ?? '';

/** Studio81's services: the six from studio81marketing.com, with the formats the client named split out. */
const SERVICES: { name: string; tags: string; text: string }[] = [
  { name: 'Branding & Visual Identity', tags: 'Identity · Logo · Guidelines', text: byslug('branding') },
  { name: 'Graphic Design', tags: 'Print · Digital · Packaging', text: 'Design for everything your brand puts out, made to look like one brand on every surface.' },
  { name: 'Advertising & Promotional Posters', tags: 'Print · Outdoor · Social', text: 'Posters and campaign visuals made to be noticed, in print, outdoors and on social.' },
  { name: 'Paid Advertising', tags: 'Meta · Paid · Performance', text: byslug('advertising') },
  { name: 'Website Design, Development & SEO', tags: 'Web · Development · Search', text: byslug('web-design-seo') },
  { name: 'Online Shops & E-commerce', tags: 'Shop · Product pages · Checkout', text: 'Online shops that show your products well and make ordering simple, on any screen.' },
  { name: 'Social Media Management', tags: 'Strategy · Community', text: byslug('social-media') },
  { name: 'Content Creation', tags: 'Photo · Video', text: byslug('content') },
  { name: 'Newsletters & Lead Generation', tags: 'E-mail · Leads', text: byslug('newsletters') },
  { name: 'Marketing Materials', tags: 'Brochures · Signage · Promotional content', text: 'Creative promotional content and materials for launches, events and everyday sales.' },
];

function Services() {
  const [on, setOn] = useState(0);
  const list = useRef<HTMLOListElement>(null);

  useGSAP(
    () => {
      if (!motionOn()) return;
      // the item crossing the middle of the screen is the one being read
      gsap.utils.toArray<HTMLElement>('.lp-svc').forEach((el, i) => {
        ScrollTrigger.create({
          trigger: el,
          start: 'top 56%',
          end: 'bottom 56%',
          onToggle: (self) => self.isActive && setOn(i),
        });
      });
    },
    { scope: list },
  );

  const s = SERVICES[on];
  return (
    <section id="services" className="lp-sec lp-services" aria-labelledby="lp-services-title">
      <Display id="lp-services-title" className="lp-services__title">
        One studio. Every channel.
      </Display>
      <div className="lp-services__body">
        <ol ref={list} className="lp-services__list">
          {SERVICES.map((x, i) => (
            <li
              key={x.name}
              className={`lp-svc${on === i ? ' is-on' : ''}`}
              onMouseEnter={() => setOn(i)}
            >
              <span className="lp-svc__n">{String(i + 1).padStart(2, '0')}</span>
              <h3>{x.name}</h3>
              <p className="lp-svc__text">{x.text}</p>
            </li>
          ))}
        </ol>
        <aside className="lp-services__panel" aria-hidden="true">
          <div className="lp-services__sticky">
            <span className="lp-services__big" key={on}>
              {String(on + 1).padStart(2, '0')}
            </span>
            <p className="lp-services__tags">{s.tags}</p>
            <p className="lp-services__text" key={`t${on}`}>
              {s.text}
            </p>
            <a className="lp-btn lp-btn--outline" href={CONSULT} tabIndex={-1}>
              <Roll>Start a project</Roll>
            </a>
          </div>
        </aside>
      </div>
      <dl className="lp-industries" data-reveal>
        <dt>Industries</dt>
        <dd>
          {industries.map((x) => (
            <span key={x}>{x}</span>
          ))}
        </dd>
      </dl>
    </section>
  );
}

/* ---------------- approach ---------------- */

const VALUES = [
  { k: 'Clarity', v: 'A message understood in seconds.' },
  { k: 'Creativity', v: 'Work that stands out.' },
  { k: 'Consistency', v: 'One brand on every channel.' },
  { k: 'ROI', v: 'Measured by what it brings back.' },
];
const ROUTE = [
  { k: 'A free call', v: 'About your brand, your goals and where you want to go.' },
  { k: 'A custom quote', v: 'Built around what you actually need.' },
  { k: 'We build and launch', v: 'One team, from first idea to live.' },
];

function Approach() {
  return (
    <section id="approach" className="lp-sec lp-approach" aria-labelledby="lp-approach-title">
      <Display id="lp-approach-title" className="lp-display--xl">
        Approach
      </Display>
      <div className="lp-approach__grid">
        <p className="lp-approach__lead" data-fill>
          We understand the link between marketing and sales. That connection is at the core of everything we do.
        </p>
        <div className="lp-approach__cols">
          <div>
            <h3 className="lp-kicker" data-reveal>
              What we stand for
            </h3>
            <dl className="lp-rows">
              {VALUES.map((x) => (
                <div key={x.k} data-reveal>
                  <dt>{x.k}</dt>
                  <dd>{x.v}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div>
            <h3 className="lp-kicker" data-reveal>
              How it starts
            </h3>
            <ol className="lp-rows lp-rows--num">
              {ROUTE.map((x, i) => (
                <li key={x.k} data-reveal>
                  <span>{String(i + 1).padStart(2, '0')}</span>
                  <strong>{x.k}</strong>
                  <em>{x.v}</em>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- the seminar: one light card ---------------- */

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

function Seminar() {
  const card = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      if (!motionOn()) return;
      gsap.fromTo(
        card.current,
        { scale: 0.92, borderRadius: 40 },
        {
          scale: 1,
          borderRadius: 12,
          ease: 'none',
          scrollTrigger: { trigger: card.current, start: 'top bottom', end: 'top 30%', scrub: true },
        },
      );
    },
    { scope: card },
  );

  return (
    <section id="ads-formula" className="lp-sec lp-seminar" aria-labelledby="lp-seminar-title">
      <div ref={card} className="lp-card">
        <div className="lp-card__top">
          <p className="lp-kicker">Live seminar</p>
          <p className="lp-card__next">
            Next session: <span data-placeholder>to be announced</span>
          </p>
        </div>
        <Display id="lp-seminar-title" as="h2" className="lp-card__title">
          {adsFormula.name}
        </Display>
        <div className="lp-card__grid">
          <p className="lp-card__lead" data-reveal>
            {adsFormula.lead}
          </p>
          <dl className="lp-card__facts" data-reveal>
            <div>
              <dt>Format</dt>
              <dd>Live seminar</dd>
            </div>
            <div>
              <dt>Length</dt>
              <dd>3 hours</dd>
            </div>
            <div>
              <dt>Replay</dt>
              <dd>Lifetime access</dd>
            </div>
          </dl>
        </div>
        <div className="lp-card__cols">
          <div data-reveal>
            <h3>You’ll learn</h3>
            <ol>
              {adsFormula.learn.map((x) => (
                <li key={x}>{cap(x.replace(/^How to /, ''))}</li>
              ))}
            </ol>
          </div>
          <div data-reveal>
            <h3>Included</h3>
            <ul>
              {adsFormula.includes.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
          <div data-reveal>
            <h3>For</h3>
            <ul>
              {adsFormula.forWho.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
        </div>
        <div className="lp-card__cta" data-reveal>
          <a className="lp-btn lp-btn--dark" href={mailto(`${adsFormula.name}: sign up`)}>
            <Roll>Secure my spot</Roll>
          </a>
          <p>{adsFormula.disclaimer}</p>
        </div>
      </div>
    </section>
  );
}

/* ---------------- FAQ ---------------- */

/** Answers are a short line, optionally followed by a list. */
const FAQ: { q: string; a: string; list?: string[] }[] = [
  {
    q: 'How do we get started?',
    a: 'Three steps:',
    list: ['A free call about your brand and goals', 'A custom quote, built around what you need', 'We build and launch'],
  },
  {
    q: 'Can you handle everything, or just one part?',
    a: 'Both. One channel, or the whole picture: branding, design, websites, online shops, content and paid campaigns.',
  },
  { q: 'Who is the seminar for?', a: 'For people who want ads that pay off:', list: [...adsFormula.forWho] },
  {
    q: 'What do I get when I sign up for the seminar?',
    a: 'Everything you need to run your first campaigns:',
    list: [
      'A quick-start guide for your ad account and pixel',
      'A workbook for three ad types: reel, still image and carousel',
      'Copy prompts and audience questions',
      'Lifetime access to the replay and a live Q&A',
    ],
  },
  { q: 'What do I need before the seminar?', a: 'Three things:', list: adsFormula.beforeList.slice(0, 3) },
];

function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="faq" className="lp-sec lp-faq" aria-labelledby="lp-faq-title">
      <div className="lp-faq__head">
        <Display id="lp-faq-title">FAQ</Display>
        <p data-reveal>
          Something else? <a href={site.email.href}>Ask us directly.</a>
        </p>
      </div>
      <ul className="lp-faq__list">
        {FAQ.map((f, k) => (
          <li key={f.q} className={open === k ? 'is-open' : ''} data-reveal>
            <h3>
              <button aria-expanded={open === k} aria-controls={`lp-faq-${k}`} onClick={() => setOpen(open === k ? null : k)}>
                <span>{f.q}</span>
                <Plus />
              </button>
            </h3>
            <div className="lp-faq__a" id={`lp-faq-${k}`} role="region">
              <div>
                <p>{f.a}</p>
                {f.list && (
                  <ul>
                    {f.list.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ---------------- contact + footer ---------------- */

function Newsletter() {
  const [email, setEmail] = useState('');
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const body = `Please subscribe me to Studio 81's marketing news and offers.\n\nE-mail: ${email}`;
    window.location.href = `${mailto('Subscribe me to the newsletter')}&body=${encodeURIComponent(body)}`;
  };
  return (
    <form className="lp-news" onSubmit={submit}>
      <label htmlFor="lp-news-email">Marketing news and offers, now and then.</label>
      <div className="lp-news__row">
        <input
          id="lp-news-email"
          type="email"
          required
          placeholder="Your e-mail"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <button type="submit">Subscribe</button>
      </div>
    </form>
  );
}

function Contact() {
  const root = useRef<HTMLElement>(null);
  const year = new Date().getFullYear();

  useGSAP(
    () => {
      if (!motionOn()) return;
      const st = { trigger: '.lp-end__big', start: 'top bottom', end: 'bottom 75%', scrub: 0.8 };
      gsap.fromTo('.lp-end__big span:first-child', { xPercent: -22, opacity: 0.2 }, { xPercent: 0, opacity: 1, ease: 'none', scrollTrigger: st });
      gsap.fromTo('.lp-end__big span:last-child', { xPercent: 22, opacity: 0.2 }, { xPercent: 0, opacity: 1, ease: 'none', scrollTrigger: st });
    },
    { scope: root },
  );

  return (
    <footer ref={root} id="contact" className="lp-end" aria-labelledby="lp-end-title">
      <h2 id="lp-end-title" className="lp-end__big" aria-label="Let’s talk">
        <span aria-hidden="true">Let’s</span>
        <span aria-hidden="true">Talk</span>
      </h2>

      <div className="lp-end__grid">
        <div className="lp-end__ask">
          <p className="lp-end__line" data-reveal>
            Let’s build a brand that converts.
          </p>
          <div data-reveal>
            <h3>Have a question?</h3>
            <a href={CONSULT}>{site.email.label}</a>
          </div>
          <div data-reveal>
            <h3>Speak to someone?</h3>
            <a href={site.whatsapp.href} target="_blank" rel="noopener noreferrer">
              {site.phone.label} <span className="lp-end__via">on WhatsApp</span>
            </a>
          </div>
          <a className="lp-btn lp-btn--light" href={CONSULT} data-reveal>
            <Roll>Book a free consultation</Roll>
          </a>
        </div>

        <nav className="lp-end__col" aria-label="Footer">
          <h3>Go to</h3>
          {LINKS.map((l) => (
            <a key={l.id} href={`#${l.id}`} onClick={go(l.id)}>
              {l.label}
            </a>
          ))}
        </nav>
        <div className="lp-end__col">
          <h3>Contact</h3>
          <a href={CONSULT}>E-mail</a>
          <a href={site.whatsapp.href} target="_blank" rel="noopener noreferrer">
            WhatsApp <ArrowUpRight />
          </a>
          <a href={site.phone.href}>Call</a>
        </div>
        <div className="lp-end__col lp-end__col--news">
          <h3>Newsletter</h3>
          <Newsletter />
        </div>
      </div>

      <div className="lp-end__legal">
        <a href="#top" className="lp-end__logo" onClick={go('top')} aria-label="Studio 81 Marketing, back to top">
          <Logo />
        </a>
        <span>© {year} Studio 81 Marketing</span>
        <span>
          Site by{' '}
          <a href={site.builtBy.href} target="_blank" rel="noopener">
            {site.builtBy.label}
          </a>
        </span>
      </div>
    </footer>
  );
}

/* ---------------- page ---------------- */

export function Landing() {
  const root = useRef<HTMLDivElement>(null);
  usePageMeta(null);
  useReveals(root);

  useEffect(() => {
    document.documentElement.classList.add('is-landing');
    if (motionOn()) startSmoothScroll();
    const lenis = getLenis();
    let tid = 0;
    let last = 0;
    const refresh = () => ScrollTrigger.refresh();
    document.fonts?.ready.then(refresh);
    // deep links such as /#faq
    // (main.tsx holds the hash of a deep link back until the page is built; see there)
    const held = window as unknown as { __s81Hash?: string };
    const hash = (held.__s81Hash ?? window.location.hash).slice(1);
    let hid = 0;
    if (hash && document.getElementById(hash)) {
      hid = window.setTimeout(() => {
        const el = document.getElementById(hash);
        const l = getLenis();
        if (el && l) l.scrollTo(el, { immediate: true, offset: -8 });
        else el?.scrollIntoView();
        held.__s81Hash = undefined;
        history.replaceState(history.state, '', `#${hash}`);
      }, 120);
    }
    // keep triggers right when content height changes (fonts, accordions)
    const ro = new ResizeObserver(() => {
      window.clearTimeout(tid);
      tid = window.setTimeout(() => {
        const h = root.current?.offsetHeight ?? 0;
        if (Math.abs(h - last) < 2) return;
        last = h;
        refresh();
      }, 220);
    });
    if (root.current) ro.observe(root.current);
    return () => {
      ro.disconnect();
      window.clearTimeout(tid);
      window.clearTimeout(hid);
      if (lenis) stopSmoothScroll();
      document.documentElement.classList.remove('is-landing');
    };
  }, []);

  return (
    <div ref={root} className="lp">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Nav />
      <Hero />
      <main id="main" tabIndex={-1}>
        <Work />
        <Services />
        <Approach />
        <Seminar />
        <Faq />
      </main>
      <Contact />
    </div>
  );
}
