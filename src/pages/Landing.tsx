import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { adsFormula, industries, services, site } from '../content/site';
import { gsap, ScrollTrigger, SplitText, useGSAP } from '../lib/gsap';
import { hasWebGL, motionOn, prefersReducedMotion } from '../lib/env';
import { getLenis, scrollToElement, startSmoothScroll, stopSmoothScroll } from '../lib/scroll';
import { useReveals } from '../lib/useReveals';
import { usePageMeta } from '../lib/usePageMeta';
import type { BackdropSignal } from '../components/landing/HeroBackdrop';
import { ArrowUpRight, Btn, Logo, mailto, Plus, Title } from '../components/landing/bits';
import '../styles/landing.css';

const HeroBackdrop = lazy(() => import('../components/landing/HeroBackdrop'));

const LINKS = [
  { id: 'solutions', label: 'Services' },
  { id: 'approach', label: 'Approach' },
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
  const signal = useRef<BackdropSignal>({ intro: reduced || forced ? 1 : 0, p: Number(forced ?? 0) }).current;
  const [webgl] = useState(hasWebGL);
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

      const split = SplitText.create('.lp-hero__title', { type: 'lines,words', mask: 'lines' });
      gsap.set('.lp-hero__title', { visibility: 'visible' });
      gsap
        .timeline({ defaults: { ease: 'expo.out' }, delay: 0.2 })
        .from(split.words, { yPercent: 115, duration: 1.3, stagger: 0.05 }, 0)
        .from('.lp-hero__cta', { opacity: 0, y: 16, duration: 1 }, 0.5)
        .from(document.querySelector('.lp-nav'), { opacity: 0, y: -16, duration: 1 }, 0.3)
        .from(['.lp-hero__foot > *', '.lp-rail'], { opacity: 0, y: 24, duration: 1, stagger: 0.08 }, 0.65);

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
        .to('.lp-hero__inner', { opacity: 0, yPercent: -6, duration: 0.06, ease: 'power1.in' }, 0.015)
        .to('.lp-hero__foot', { opacity: 0, y: 24, duration: 0.05, ease: 'power1.in' }, 0)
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
          <li key={s.k} className={`lp-story__step${step === i ? ' is-on' : ''}`}>
            <span className="lp-story__k">
              {String(i + 1).padStart(2, '0')} · {s.k}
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

/* ---------------- services ---------------- */

/** One line per service, condensed from each service's own intro on studio81marketing.com. */
const SHORT: Record<string, string> = {
  'web-design-seo': 'Websites that get found, and turn visitors into customers.',
  branding: 'Visual identities people recognise and trust.',
  newsletters: 'E-mail campaigns that capture leads and convert them.',
  'social-media': 'A clear strategy to grow and engage your audience.',
  content: 'Photo and video that attracts the right attention.',
  advertising: 'Paid campaigns that reach your ideal customers.',
};

function Services() {
  return (
    <section id="solutions" className="lp-block lp-services" aria-labelledby="lp-services-title">
      <p className="lp-label" data-reveal>
        Services
      </p>
      <div className="lp-block__body">
        <Title id="lp-services-title" className="lp-services__title">
          Six services. One team.
        </Title>
        <p className="lp-intro" data-reveal>
          Use one, or let them work together.
        </p>
        <ul className="lp-services__grid">
          {services.map((s) => (
            <li key={s.slug} className="lp-service" data-reveal>
              <span className="lp-service__n">{s.number}</span>
              <h3>{s.name}</h3>
              <p>{SHORT[s.slug] ?? s.intro}</p>
            </li>
          ))}
        </ul>
        <dl className="lp-services__for" data-reveal>
          <dt>Industries</dt>
          <dd>
            {industries.map((x) => (
              <span key={x}>{x}</span>
            ))}
          </dd>
        </dl>
      </div>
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

function Approach() {
  return (
    <section id="approach" className="lp-block lp-approach" aria-labelledby="lp-approach-title">
      <p className="lp-label" data-reveal>
        Our approach
      </p>
      <div className="lp-block__body">
        <h2 id="lp-approach-title" className="lp-approach__title" data-fill>
          We understand the link between marketing and sales. That connection is at the core of everything we do.
        </h2>
        <dl className="lp-approach__values">
          {VALUES.map((x) => (
            <div key={x.k} data-reveal>
              <dt>{x.k}</dt>
              <dd>{x.v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/* ---------------- the seminar ---------------- */

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

function Seminar() {
  return (
    <section id="ads-formula" className="lp-block lp-seminar" aria-labelledby="lp-seminar-title">
      <p className="lp-label" data-reveal>
        Seminar
      </p>
      <div className="lp-block__body">
        <Title id="lp-seminar-title" className="lp-seminar__title">
          {adsFormula.name}
        </Title>
        <p className="lp-intro" data-reveal>
          Learn how Facebook & Instagram ads actually work. More consistency, less wasted budget.
        </p>

        <dl className="lp-facts" data-reveal>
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
          <div>
            <dt>Next session</dt>
            <dd data-placeholder>To be announced</dd>
          </div>
        </dl>

        <div className="lp-seminar__cols">
          <div data-reveal>
            <h3 className="lp-mini">You’ll learn</h3>
            <ol className="lp-check">
              {adsFormula.learn.map((x) => (
                <li key={x}>{cap(x.replace(/^How to /, ''))}</li>
              ))}
            </ol>
          </div>
          <div data-reveal>
            <h3 className="lp-mini">Included</h3>
            <ul className="lp-check">
              {adsFormula.includes.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
          <div data-reveal>
            <h3 className="lp-mini">For</h3>
            <ul className="lp-check">
              {adsFormula.forWho.slice(0, 3).map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="lp-seminar__cta" data-reveal>
          <Btn href={mailto(`${adsFormula.name}: sign up`)} variant="dark">
            Secure my spot
          </Btn>
          <p className="lp-small">{adsFormula.disclaimer}</p>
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
    a: 'Both. One channel, or the whole picture: branding, websites, content and paid campaigns.',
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
    <section id="faq" className="lp-block lp-faq" aria-labelledby="lp-faq-title">
      <p className="lp-label" data-reveal>
        FAQ
      </p>
      <div className="lp-block__body lp-faq__body">
        <div className="lp-faq__head">
          <Title id="lp-faq-title">Good questions.</Title>
          <p data-reveal>
            Something else? <a href={site.email.href}>Ask us directly.</a>
          </p>
        </div>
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
    </section>
  );
}

/* ---------------- contact + footer: one dark ending ---------------- */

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

const ROUTE = ['A free call', 'A custom quote', 'We build and launch'];

function Contact() {
  const year = new Date().getFullYear();
  return (
    <footer id="contact" className="lp-end" aria-labelledby="lp-end-title">
      <div className="lp-end__inner">
        <p className="lp-label lp-label--light" data-reveal>
          Contact
        </p>
        <div className="lp-end__main">
          <h2 id="lp-end-title" className="lp-end__title" data-split="lines">
            Let’s build a brand <em>that converts.</em>
          </h2>
          <ol className="lp-end__route" aria-label="How it starts">
            {ROUTE.map((r, i) => (
              <li key={r} data-reveal>
                <span>{i + 1}</span>
                {r}
              </li>
            ))}
          </ol>
          <ul className="lp-end__ways">
            <li data-reveal>
              <a href={CONSULT}>
                <span className="lp-end__k">E-mail</span>
                <span className="lp-end__v">{site.email.label}</span>
                <ArrowUpRight />
              </a>
            </li>
            <li data-reveal>
              <a href={site.whatsapp.href} target="_blank" rel="noopener noreferrer">
                <span className="lp-end__k">WhatsApp</span>
                <span className="lp-end__v">{site.phone.label}</span>
                <ArrowUpRight />
              </a>
            </li>
          </ul>
        </div>

        <div className="lp-end__foot">
          <div className="lp-end__brand">
            <Logo />
          </div>
          <Newsletter />
        </div>
        <div className="lp-end__legal">
          <nav aria-label="Footer">
            {LINKS.map((l) => (
              <a key={l.id} href={`#${l.id}`} onClick={go(l.id)}>
                {l.label}
              </a>
            ))}
          </nav>
          <span>© {year} Studio 81 Marketing</span>
          <span>
            Site by{' '}
            <a href={site.builtBy.href} target="_blank" rel="noopener">
              {site.builtBy.label}
            </a>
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
        <Services />
        <Approach />
        <Seminar />
        <Faq />
      </main>
      <Contact />
    </div>
  );
}
