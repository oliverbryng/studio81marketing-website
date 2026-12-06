import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { adsFormula, industries, services, site } from '../content/site';
import { gsap, ScrollTrigger, SplitText, useGSAP } from '../lib/gsap';
import { hasWebGL, motionOn, prefersReducedMotion } from '../lib/env';
import { getLenis, scrollToElement, startSmoothScroll, stopSmoothScroll } from '../lib/scroll';
import { useReveals } from '../lib/useReveals';
import { usePageMeta } from '../lib/usePageMeta';
import { useShot, type ShotName } from '../components/landing/shots';
import type { BackdropSignal } from '../components/landing/HeroBackdrop';
import { ArrowUpRight, Btn, Logo, MailIcon, mailto, Plus, Title, WhatsAppIcon } from '../components/landing/bits';
import '../styles/landing.css';

const HeroBackdrop = lazy(() => import('../components/landing/HeroBackdrop'));

const LINKS = [
  { id: 'solutions', label: 'Solutions' },
  { id: 'industries', label: 'Industries' },
  { id: 'ads-formula', label: 'Ads Formula' },
  { id: 'faq', label: 'FAQ' },
];

const CONSULT = mailto('I want to elevate my marketing');

function go(id: string) {
  return (e: React.MouseEvent) => {
    e.preventDefault();
    scrollToElement(`#${id}`, -24);
  };
}

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** A picture from the hero scene (see shots.ts); a CSS light study until it has been taken. */
function Photo({ name, className = '' }: { name: ShotName; className?: string }) {
  const url = useShot(name);
  return (
    <div className={`lp-photo${url ? ' has-img' : ''} ${className}`} aria-hidden="true">
      <div className="lp-sunlight">
        <i />
      </div>
      {url && <img src={url} alt="" decoding="async" />}
    </div>
  );
}

function Tag({ children }: { children: ReactNode }) {
  return (
    <span className="lp-tag" data-reveal>
      {children}
    </span>
  );
}

/* ---------------- nav ---------------- */

function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > window.innerHeight * 0.6);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  return (
    <header className={`lp-nav${scrolled ? ' is-scrolled' : ''}${open ? ' is-open' : ''}`}>
      <a href="#top" className="lp-nav__brand" onClick={go('top')} aria-label="Studio 81 Marketing, back to top">
        <Logo />
      </a>
      <nav className="lp-nav__pill" aria-label="Sections">
        <ul>
          {LINKS.map((l) => (
            <li key={l.id}>
              <a href={`#${l.id}`} onClick={(e) => (setOpen(false), go(l.id)(e))}>
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <a className="lp-nav__cta" href="#contact" onClick={(e) => (setOpen(false), go('contact')(e))}>
          Let’s talk
        </a>
        <button className="lp-nav__toggle" aria-expanded={open} aria-label="Menu" onClick={() => setOpen((o) => !o)}>
          <i />
          <i />
        </button>
      </nav>
    </header>
  );
}

/* ---------------- hero ---------------- */

const STEPS = [
  { k: 'Design', t: 'A brand people want to pick up.' },
  { k: 'Advertising', t: 'Ads that stop the scroll.' },
  { k: 'Web & social', t: 'A home online, and a voice on social.' },
  { k: 'Growth', t: 'Then it grows.' },
];

function Hero() {
  const root = useRef<HTMLElement>(null);
  const reduced = prefersReducedMotion();
  // /?story=0.4 freezes the scene at a point in the story (for screenshots)
  const forced = new URLSearchParams(window.location.search).get('story');
  const signal = useRef<BackdropSignal>({ intro: reduced || forced ? 1 : 0, p: reduced ? 1 : Number(forced ?? 0) }).current;
  const [webgl] = useState(hasWebGL);
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState(true);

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
      if (!motionOn()) return;
      const split = SplitText.create('.lp-hero__title', { type: 'lines,words', mask: 'lines' });
      gsap.set('.lp-hero__title', { visibility: 'visible' });
      gsap
        .timeline({ defaults: { ease: 'expo.out' }, delay: 0.2 })
        .from(split.words, { yPercent: 115, duration: 1.3, stagger: 0.05 }, 0)
        .from('.lp-hero__cta', { opacity: 0, y: 16, duration: 1 }, 0.5)
        .from(document.querySelector('.lp-nav'), { opacity: 0, y: -16, duration: 1 }, 0.3)
        .from('.lp-hero__foot > *', { opacity: 0, y: 24, duration: 1, stagger: 0.08 }, 0.65);

      // The story: the hero stays pinned while the scroll drives the scene through four steps.
      const steps = gsap.utils.toArray<HTMLElement>('.lp-story__step');
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: root.current,
          start: 'top top',
          end: () => `+=${Math.round(window.innerHeight * 3.4)}`,
          pin: true,
          scrub: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });
      if (!forced) tl.to(signal, { p: 1, duration: 0.94 }, 0);
      tl
        .to('.lp-hero__inner', { opacity: 0, yPercent: -6, duration: 0.06, ease: 'power1.in' }, 0.015)
        .to('.lp-hero__foot', { opacity: 0, y: 24, duration: 0.05, ease: 'power1.in' }, 0)
        .fromTo('.lp-story__bar i', { scaleX: 0 }, { scaleX: 1, duration: 0.94 }, 0)
        .fromTo('.lp-story', { opacity: 0 }, { opacity: 1, duration: 0.04 }, 0.05);
      // each caption holds while the camera arrives at its step, then hands over to the next
      steps.forEach((el, i) => {
        const a = i === 0 ? 0.07 : i * 0.25 + 0.04;
        tl.fromTo(el, { opacity: 0, y: 28 }, { opacity: 1, y: 0, duration: 0.04, ease: 'power2.out' }, a);
        if (i < steps.length - 1) tl.to(el, { opacity: 0, y: -20, duration: 0.03, ease: 'power1.in' }, (i + 1) * 0.25 + 0.01);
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

  return (
    <section ref={root} id="top" className={`lp-hero${reduced ? ' is-still' : ''}`} aria-labelledby="lp-hero-title">
      <div className={`lp-hero__media${ready ? ' is-ready' : ''}`} aria-hidden="true">
        <div className="lp-hero__fallback" />
        {webgl && (
          <Boundary>
            <Suspense fallback={null}>
              <HeroBackdrop signal={signal} active={active} reduced={reduced} onReady={() => setReady(true)} />
            </Suspense>
          </Boundary>
        )}
        <div className="lp-hero__shade" />
      </div>

      <div className="lp-hero__inner">
        <h1 id="lp-hero-title" className="lp-hero__title">
          Meet Studio 81. <em>Building brands</em> that convert.
        </h1>
        <div className="lp-hero__cta">
          <Btn href="#contact" variant="light">
            Let’s get started
          </Btn>
        </div>
      </div>

      <ol className="lp-story" aria-label="What we do">
        {STEPS.map((s, i) => (
          <li key={s.k} className="lp-story__step">
            <span className="lp-story__k">
              {String(i + 1).padStart(2, '0')} · {s.k}
            </span>
            <p>{s.t}</p>
          </li>
        ))}
        <span className="lp-story__bar" aria-hidden="true">
          <i />
        </span>
      </ol>

      <div className="lp-hero__foot">
        <p>
          Branding, websites, content, social media, newsletters and ads. One studio that understands the link
          between marketing and sales.
        </p>
        <div className="lp-hero__pills">
          <a className="lp-hero__link" href={CONSULT}>
            Book a free consultation
          </a>
          <a className="lp-hero__link" href={site.whatsapp.href} target="_blank" rel="noopener noreferrer">
            WhatsApp us <ArrowUpRight />
          </a>
        </div>
      </div>
    </section>
  );
}

/* ---------------- industries ---------------- */

function Industries() {
  return (
    <section id="industries" className="lp-section lp-industries">
      <p className="lp-industries__label" data-reveal>
        Building brands across five industries
      </p>
      <ul className="lp-industries__row">
        {industries.map((name) => (
          <li key={name} data-reveal>
            {name}
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ---------------- solutions ---------------- */

/** One line per service, condensed from each service's own intro on studio81marketing.com. */
const SHORT: Record<string, string> = {
  'web-design-seo': 'Websites that get found, and turn visitors into customers.',
  branding: 'Visual identities people recognise and trust.',
  newsletters: 'E-mail campaigns that capture leads and convert them.',
  'social-media': 'A clear strategy to grow and engage your audience.',
  content: 'Photo and video that attracts the right attention.',
  advertising: 'Paid campaigns that reach your ideal customers.',
};

function Solutions() {
  return (
    <section id="solutions" className="lp-section lp-solutions">
      <header className="lp-head lp-head--split">
        <div className="lp-head__lead">
          <Tag>Solutions</Tag>
          <Title>What we do</Title>
        </div>
        <p data-reveal>Six services, one team. Use one, or let them work together.</p>
      </header>
      <div className="lp-solutions__body">
        <ul className="lp-solutions__grid">
          {services.map((s) => (
            <li key={s.slug} className="lp-solution" data-reveal>
              <span className="lp-solution__n">{s.number}</span>
              <h3>{s.name}</h3>
              <p>{SHORT[s.slug] ?? s.intro}</p>
            </li>
          ))}
        </ul>
        <aside className="lp-solutions__media" aria-hidden="true">
          <div className="lp-solutions__photo" data-reveal>
            <Photo name="screens" />
          </div>
        </aside>
      </div>
    </section>
  );
}

/* ---------------- showcase: our approach over a full-width picture ---------------- */

const VALUES = [
  { k: 'Clarity', v: 'A message understood in seconds.' },
  { k: 'Creativity', v: 'Work that stands out.' },
  { k: 'Consistency', v: 'One brand on every channel.' },
  { k: 'ROI', v: 'Measured by what it brings back.' },
];

function Showcase() {
  const root = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      if (!motionOn()) return;
      gsap.fromTo(
        '.lp-showcase__media',
        { scale: 1.12, yPercent: -4 },
        { scale: 1, yPercent: 4, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top bottom', end: 'bottom top', scrub: true } },
      );
      gsap.fromTo(
        '.lp-showcase__frame',
        { clipPath: 'inset(6% 4% 6% 4% round 28px)' },
        { clipPath: 'inset(0% 0% 0% 0% round 24px)', ease: 'none', scrollTrigger: { trigger: root.current, start: 'top 85%', end: 'top 20%', scrub: true } },
      );
    },
    { scope: root },
  );
  return (
    <section ref={root} id="approach" className="lp-showcase" aria-labelledby="lp-showcase-title">
      <div className="lp-showcase__frame">
        <div className="lp-showcase__media" aria-hidden="true">
          <Photo name="wide" />
        </div>
        <div className="lp-showcase__inner">
          <span className="lp-tag lp-tag--light">Our approach</span>
          <h2 id="lp-showcase-title" className="lp-showcase__title" data-split="lines">
            We understand the link between <em>marketing and sales.</em>
          </h2>
          <p className="lp-showcase__sub" data-reveal>
            That connection is at the core of everything we do.
          </p>
          <dl className="lp-showcase__values">
            {VALUES.map((x, i) => (
              <div key={x.k} data-reveal>
                <dt>
                  <span>{String(i + 1).padStart(2, '0')}</span>
                  {x.k}
                </dt>
                <dd>{x.v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}

/* ---------------- how it starts ---------------- */

const START = [
  { k: 'A free call', v: 'Your brand, your goals, your market.' },
  { k: 'A custom quote', v: 'Built around what you actually need.' },
  { k: 'We build and launch', v: 'One channel, or all of them.' },
];

function Steps() {
  return (
    <section id="start" className="lp-section lp-steps">
      <div className="lp-steps__photo" data-reveal aria-hidden="true">
        <Photo name="reflection" />
      </div>
      <div className="lp-steps__main">
        <Tag>How it starts</Tag>
        <Title>From first call to launch.</Title>
        <ol className="lp-steps__list">
          {START.map((s, i) => (
            <li key={s.k} data-reveal>
              <span className="lp-steps__n">{i + 1}</span>
              <div>
                <h3>{s.k}</h3>
                <p>{s.v}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="lp-steps__actions" data-reveal>
          <Btn href={CONSULT} variant="dark">
            Book a free consultation
          </Btn>
          <Btn href={site.whatsapp.href} variant="outline" external icon={<WhatsAppIcon />}>
            WhatsApp
          </Btn>
        </div>
      </div>
    </section>
  );
}

/* ---------------- offers ---------------- */

const CONSULT_INCLUDES = [
  'A conversation about your brand, goals and market',
  'A clear view of which channels to focus on',
  'A custom quote for your project',
  'Branding, web, content, social, newsletters or ads, or all of it',
];

function Offers() {
  return (
    <section id="ads-formula" className="lp-offers">
      <div className="lp-offers__inner">
        <header className="lp-head lp-head--split lp-head--dark">
          <div className="lp-head__lead">
            <Tag>Two ways to start</Tag>
            <Title>Grow with us, or learn to run ads yourself.</Title>
          </div>
          <p data-reveal>We do it for you, or we teach you how. Pick the one that fits.</p>
        </header>
        <div className="lp-offers__grid">
          <article className="lp-offer lp-offer--outline" data-reveal>
            <div className="lp-offer__top">
              <span className="lp-offer__kicker">For your brand</span>
              <h3>Free consultation</h3>
              <p>Tell us where you are and where you want to go. You get a custom quote, with no commitment.</p>
              <div className="lp-offer__actions">
                <Btn href={CONSULT} variant="taupe">
                  Book a free consultation
                </Btn>
                <Btn href={site.whatsapp.href} variant="ghost" external icon={<WhatsAppIcon />}>
                  WhatsApp
                </Btn>
              </div>
            </div>
            <div className="lp-offer__list">
              <h4>What you get</h4>
              <ul>
                {CONSULT_INCLUDES.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
          </article>

          <article className="lp-offer lp-offer--taupe" data-reveal>
            <div className="lp-offer__top">
              <span className="lp-offer__kicker">Live seminar · 3 hours</span>
              <h3>{adsFormula.name}</h3>
              <p>{adsFormula.lead}</p>
              <ul className="lp-offer__benefits">
                {adsFormula.benefits.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
              <div className="lp-offer__actions">
                <Btn href={mailto(`${adsFormula.name}: sign up`)} variant="light">
                  Secure my spot
                </Btn>
              </div>
              <p className="lp-offer__note" data-placeholder>
                {adsFormula.nextSession}
              </p>
            </div>
            <div className="lp-offer__list">
              <h4>Includes</h4>
              <ul>
                {adsFormula.includes.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
          </article>
        </div>

        <div className="lp-formula">
          <div className="lp-formula__col" data-reveal>
            <h4>Who it’s for</h4>
            <ul>
              {adsFormula.forWho.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
          <div className="lp-formula__col" data-reveal>
            <h4>What you’ll learn</h4>
            <ul>
              {adsFormula.learn.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
          <div className="lp-formula__col" data-reveal>
            <h4>Before you join</h4>
            <ul>
              {adsFormula.beforeList.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
            <p className="lp-formula__quote">
              <em>“This isn’t just another ad seminar. It’s the start of your next level in marketing.”</em>
            </p>
          </div>
        </div>
        <p className="lp-offers__small">{adsFormula.disclaimer}</p>
      </div>
    </section>
  );
}

/* ---------------- FAQ ---------------- */

/** Answers are a short line, optionally followed by a list. */
const FAQ: { q: string; a: string; list?: string[] }[] = [
  { q: 'What does Studio 81 do?', a: 'We build brands that convert, across six services:', list: services.map((x) => x.name) },
  { q: 'Which industries do you work with?', a: 'Five, mainly:', list: [...industries] },
  {
    q: 'How do we get started?',
    a: 'Three steps:',
    list: ['Book a free consultation by e-mail or WhatsApp', 'We talk through your brand and goals', 'You get a custom quote'],
  },
  {
    q: 'Can you handle everything, or just one part?',
    a: 'Both. One channel, or the whole picture: branding, websites, content and paid campaigns.',
  },
  {
    q: 'What is The Profitable Ads Formula?',
    a: 'A 3-hour live seminar on how Facebook & Instagram ads actually work. You learn:',
    list: [...adsFormula.learn],
  },
  { q: 'Who is the seminar for?', a: 'For people who want ads that pay off:', list: [...adsFormula.forWho] },
  {
    q: 'What do I get when I sign up?',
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

function FaqPicture() {
  return (
    <div className="lp-faq__object" data-reveal>
      <Photo name="golden" />
    </div>
  );
}

function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="faq" className="lp-section lp-faq">
      <div className="lp-faq__main">
        <Tag>FAQ</Tag>
        <Title>Questions, answered</Title>
        <ul className="lp-faq__list">
          {FAQ.map((f, k) => (
            <li key={f.q} className={open === k ? 'is-open' : ''} data-reveal>
              <button aria-expanded={open === k} onClick={() => setOpen(open === k ? null : k)}>
                <span>{f.q}</span>
                <Plus />
              </button>
              <div className="lp-faq__a">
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
      </div>
      <FaqPicture />
    </section>
  );
}

/* ---------------- CTA + footer ---------------- */

function Cta() {
  return (
    <section id="contact" className="lp-section lp-cta">
      <Title className="lp-cta__title">
        <em>Let’s build a brand</em> that converts, with clarity, consistency and real ROI.
      </Title>
      <p data-reveal>Book a free consultation and get a custom quote today.</p>
      <div className="lp-cta__actions" data-reveal>
        <Btn href={CONSULT} variant="dark">
          Let’s get started
        </Btn>
        <Btn href={site.whatsapp.href} variant="outline" external icon={<WhatsAppIcon />}>
          WhatsApp
        </Btn>
        <Btn href={site.email.href} variant="outline" icon={<MailIcon />}>
          E-mail
        </Btn>
      </div>
    </section>
  );
}

function Newsletter() {
  const [email, setEmail] = useState('');
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const body = `Please subscribe me to Studio 81's marketing news and offers.\n\nE-mail: ${email}`;
    window.location.href = `${mailto('Subscribe me to the newsletter')}&body=${encodeURIComponent(body)}`;
  };
  return (
    <form className="lp-news" onSubmit={submit}>
      <label htmlFor="lp-news-email">Subscribe to receive marketing news and offers</label>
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

function Footer() {
  const year = new Date().getFullYear();
  const [pages, setPages] = useState(false);
  return (
    <footer className="lp-footer">
      <div className="lp-footer__card">
        <div className="lp-footer__brand">
          <Logo />
          <p>Building brands that convert.</p>
        </div>
        <div className="lp-footer__side">
          <a className="lp-footer__mini" href={CONSULT}>
            <span className="lp-footer__thumb" aria-hidden="true">
              <Photo name="meadow" />
            </span>
            <span>
              <strong>Free consultation</strong>
              <small>Get a custom quote for your brand</small>
            </span>
            <span className="lp-footer__go" aria-hidden="true">
              <ArrowUpRight />
            </span>
          </a>
          <div className="lp-footer__contact">
            <Btn href={site.email.href} variant="light" icon={<MailIcon />}>
              {site.email.label}
            </Btn>
            <Btn href={site.whatsapp.href} variant="ghost" external icon={<WhatsAppIcon />}>
              {site.phone.label}
            </Btn>
          </div>
        </div>
        <Newsletter />
        <div className="lp-footer__row">
          <div className="lp-footer__social">
            <a href={site.whatsapp.href} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp">
              <WhatsAppIcon />
            </a>
            <a href={site.email.href} aria-label="E-mail">
              <MailIcon />
            </a>
          </div>
          <div className={`lp-footer__pages${pages ? ' is-open' : ''}`}>
            <button aria-expanded={pages} onClick={() => setPages((p) => !p)}>
              Pages <Plus />
            </button>
            <ul>
              {LINKS.map((l) => (
                <li key={l.id}>
                  <a href={`#${l.id}`} onClick={go(l.id)}>
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="lp-footer__legal">
          <span>© {year} Studio 81 Marketing</span>
          <span>
            Site by <a href={site.builtBy.href}>{site.builtBy.label}</a>
          </span>
        </div>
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
    const hash = window.location.hash.slice(1);
    let hid = 0;
    if (hash && document.getElementById(hash)) {
      hid = window.setTimeout(() => {
        const el = document.getElementById(hash);
        const l = getLenis();
        if (el && l) l.scrollTo(el, { immediate: true, offset: -24 });
        else el?.scrollIntoView();
      }, 120);
    }
    // keep triggers right when content height changes (fonts, accordions)
    const ro = new ResizeObserver(() => {
      window.clearTimeout(tid);
      window.clearTimeout(hid);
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
        <Industries />
        <Solutions />
        <Showcase />
        <Steps />
        <Offers />
        <Faq />
        <Cta />
      </main>
      <Footer />
    </div>
  );
}
