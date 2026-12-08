import { useEffect, useRef, useState, type ReactNode } from 'react';
import { adsFormula, industries, site } from '../content/site';
import { gsap, ScrollTrigger, SplitText, useGSAP } from '../lib/gsap';
import { motionOn, prefersReducedMotion } from '../lib/env';
import { getLenis, scrollToElement, startSmoothScroll, stopSmoothScroll } from '../lib/scroll';
import { useReveals } from '../lib/useReveals';
import { usePageMeta } from '../lib/usePageMeta';
import { ArrowUpRight, Logo, mailto, Plus } from '../components/landing/bits';
import '../styles/landing.css';

const LINKS = [
  { id: 'work', label: 'Work' },
  { id: 'clients', label: 'Clients' },
  { id: 'services', label: 'Services' },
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

/**
 * The hero video. Studio81 will send the film later: put the file in public/video/ and set src
 * (and a poster frame). Until then the hero shows a clearly marked placeholder.
 */
const HERO_VIDEO = { src: '', poster: '' };

function Hero() {
  const root = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const reduced = prefersReducedMotion();

  // play only while the hero is on screen
  useEffect(() => {
    const el = root.current;
    const v = video.current;
    if (!el || !v || reduced) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) v.play().catch(() => {});
      else v.pause();
    });
    io.observe(el);
    return () => io.disconnect();
  }, [reduced]);

  useGSAP(
    () => {
      if (reduced) return;
      const split = SplitText.create('.lp-hero__title', { type: 'lines', mask: 'lines' });
      gsap.set('.lp-hero__title', { visibility: 'visible' });
      gsap
        .timeline({ defaults: { ease: 'expo.out' }, delay: 0.25 })
        .from(document.querySelector('.lp-nav'), { opacity: 0, y: -14, duration: 1.1, clearProps: 'transform,opacity' }, 0)
        .from('.lp-hero__media', { opacity: 0, scale: 1.06, duration: 2.4, ease: 'power3.out' }, 0)
        .from(split.lines, { yPercent: 110, duration: 1.4, stagger: 0.08 }, 0.3)
        .from('.lp-hero__actions > *', { opacity: 0, y: 18, duration: 1.1, stagger: 0.08 }, 0.6);
    },
    { scope: root },
  );

  return (
    <section ref={root} id="top" className="lp-hero" aria-labelledby="lp-hero-title">
      <div className="lp-hero__media" aria-hidden={HERO_VIDEO.src ? undefined : true}>
        {HERO_VIDEO.src ? (
          <video
            ref={video}
            className="lp-hero__video"
            src={HERO_VIDEO.src}
            poster={HERO_VIDEO.poster || undefined}
            muted
            loop
            playsInline
            autoPlay={!reduced}
            preload="metadata"
          />
        ) : (
          <div className="lp-hero__ph">
            <span className="lp-hero__ph-play" />
            <span className="lp-hero__ph-label">Video coming soon</span>
            <span className="lp-hero__ph-note">Placeholder · Studio81 hero film</span>
          </div>
        )}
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
    </section>
  );
}

/* ---------------- work: what we do, one big picture per service ---------------- */

/** Studio81's six services, each in one short line. Pictures are placeholders until Studio81 sends real ones. */
const WORK: { name: string; line: string; img?: string }[] = [
  { name: 'Web Design & SEO', line: 'Websites that get found and turn visitors into customers.' },
  { name: 'Branding & Graphic Design', line: 'A clear look that people recognise and trust.' },
  { name: 'Newsletters & Lead Generation', line: 'E-mails that win new leads and turn them into customers.' },
  { name: 'Social Media Management', line: 'A clear plan that grows your audience.' },
  { name: 'Content Creation', line: 'Photo and video that gets your brand noticed.' },
  { name: 'Advertising', line: 'Paid ads that reach the right people and pay back.' },
];

function Work() {
  return (
    <section id="work" className="lp-sec lp-work" aria-labelledby="lp-work-title">
      <Display id="lp-work-title">What we do</Display>
      <ul className="lp-work__grid">
        {WORK.map((w) => (
          <li key={w.name} className="lp-tile">
            <a href="#services" onClick={go('services')}>
              <div className="lp-tile__media" data-reveal="mask">
                <div className="lp-tile__inner" data-mask-inner>
                  {w.img ? (
                    <img src={w.img} alt="" loading="lazy" />
                  ) : (
                    <div className="lp-ph" data-placeholder>
                      <span>Image placeholder</span>
                    </div>
                  )}
                </div>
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

/* ---------------- clients: who we work with + logos (placeholders until Studio81 sends them) ---------------- */

/** Fill with real client logos from Studio81 (file + name). Empty = placeholder tiles. */
const BRANDS: { name: string; logo: string }[] = [];

function Clients() {
  return (
    <section id="clients" className="lp-sec lp-clients" aria-labelledby="lp-clients-title">
      <Display id="lp-clients-title" className="lp-display--fit">
        Clients
      </Display>
      <p className="lp-clients__lead" data-reveal>
        We work with brands in {industries.slice(0, -1).join(', ').toLowerCase()} and {industries[industries.length - 1].toLowerCase()}. Brands that want marketing that sells.
      </p>
      <ul className="lp-logos">
        {BRANDS.length
          ? BRANDS.map((b) => (
              <li key={b.name} data-reveal>
                <img src={b.logo} alt={b.name} loading="lazy" />
              </li>
            ))
          : Array.from({ length: 4 }, (_, i) => (
              <li key={i} className="is-ph" data-reveal data-placeholder>
                Client logo
              </li>
            ))}
      </ul>
    </section>
  );
}

/* ---------------- services: a plain list in two columns ---------------- */

const SERVICES = [
  'Branding & Visual Identity',
  'Graphic Design',
  'Advertising & Posters',
  'Paid Advertising',
  'Website Design & SEO',
  'Online Shops & E-commerce',
  'Social Media Management',
  'Content Creation',
  'Newsletters & Lead Generation',
  'Marketing Materials',
];

function Services() {
  return (
    <section id="services" className="lp-sec lp-services" aria-labelledby="lp-services-title">
      <Display id="lp-services-title" className="lp-services__title">
        One studio. Every channel.
      </Display>
      <div className="lp-services__body">
        <ul className="lp-services__list">
          {SERVICES.map((x) => (
            <li key={x} data-reveal>
              {x}
            </li>
          ))}
        </ul>
        <a className="lp-btn lp-btn--outline" href={CONSULT} data-reveal>
          <Roll>Start a project</Roll>
        </a>
      </div>
    </section>
  );
}

/* ---------------- the seminar: one light card ---------------- */

/** The card's text, kept short. The full details stay in site.ts (and in the FAQ). */
const SEMINAR = {
  lead: 'A 3-hour live seminar on Facebook & Instagram ads. Less guessing, less wasted budget.',
  learn: ['Build campaigns from scratch', 'Reach the right audience', 'Write ads that stop the scroll'],
  includes: ['3-hour live seminar', 'Workbook & checklist', 'Lifetime replay', 'Live Q&A'],
  forWho: ['Business owners', 'Freelancers & agencies', 'Entrepreneurs'],
  note: 'Educational. Results vary by business and budget.',
};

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
            {SEMINAR.lead}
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
              {SEMINAR.learn.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ol>
          </div>
          <div data-reveal>
            <h3>Included</h3>
            <ul>
              {SEMINAR.includes.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
          <div data-reveal>
            <h3>For</h3>
            <ul>
              {SEMINAR.forWho.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
        </div>
        <div className="lp-card__cta" data-reveal>
          <a className="lp-btn lp-btn--dark" href={mailto(`${adsFormula.name}: sign up`)}>
            <Roll>Secure my spot</Roll>
          </a>
          <p>{SEMINAR.note}</p>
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
    q: 'What do you stand for?',
    a: 'Four things:',
    list: ['Clarity: a message understood in seconds', 'Creativity: work that stands out', 'Consistency: one brand on every channel', 'ROI: measured by what it brings back'],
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
        <Clients />
        <Services />
        <Seminar />
        <Faq />
      </main>
      <Contact />
    </div>
  );
}
