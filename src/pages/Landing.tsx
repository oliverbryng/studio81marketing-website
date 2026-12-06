import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { adsFormula, industries, services, site } from '../content/site';
import { gsap, ScrollTrigger, SplitText, useGSAP } from '../lib/gsap';
import { hasWebGL, motionOn, prefersReducedMotion } from '../lib/env';
import { getLenis, scrollToElement, startSmoothScroll, stopSmoothScroll } from '../lib/scroll';
import { useReveals } from '../lib/useReveals';
import { usePageMeta } from '../lib/usePageMeta';
import { useShot, type ShotName } from '../components/landing/shots';
import type { BackdropSignal } from '../components/landing/HeroBackdrop';
import { ArrowUpRight, Btn, Logo, MailIcon, mailto, Plus, Spark, Title, WhatsAppIcon } from '../components/landing/bits';
import '../styles/landing.css';

const HeroBackdrop = lazy(() => import('../components/landing/HeroBackdrop'));
const Monolith = lazy(() => import('../components/landing/Monolith'));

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
      <Spark /> {children}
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
      <a href="#top" className="lp-nav__brand" onClick={go('top')} aria-label="Studio 81 Marketing — back to top">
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

function Hero() {
  const root = useRef<HTMLElement>(null);
  const reduced = prefersReducedMotion();
  const signal = useRef<BackdropSignal>({ intro: reduced ? 1 : 0 }).current;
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

      // Scroll: the picture sinks and softens behind the copy.
      gsap
        .timeline({ scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true } })
        .to('.lp-hero__media', { yPercent: 18, scale: 1.06, ease: 'none' }, 0)
        .to('.lp-hero__inner', { yPercent: -12, opacity: 0.2, ease: 'none' }, 0);
    },
    { scope: root },
  );

  useEffect(() => {
    if (!ready || reduced) return;
    const tw = gsap.to(signal, { intro: 1, duration: 3.2, ease: 'power3.out' });
    return () => {
      tw.kill();
    };
  }, [ready, reduced, signal]);

  return (
    <section ref={root} id="top" className="lp-hero" aria-labelledby="lp-hero-title">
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

      <div className="lp-hero__foot">
        <p>
          We understand the link between marketing and sales — and build long-term strategies that bring clarity,
          creativity, consistency and real return on investment.
        </p>
        <div className="lp-hero__pills">
          <a className="lp-glass" href={CONSULT}>
            Book a free consultation
          </a>
          <a className="lp-glass lp-glass--icon" href={site.whatsapp.href} target="_blank" rel="noopener noreferrer">
            <span className="lp-glass__sq">
              <ArrowUpRight />
            </span>
            WhatsApp us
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
        Building brands across <em>five industries</em>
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

/* ---------------- bento ---------------- */

const CHATS = [
  {
    title: 'From first call to full launch',
    lines: [
      { me: true, t: 'We’re launching a new product next month.' },
      { me: false, t: 'Then let’s build the brand, the page and the campaign around it — together.' },
    ],
  },
  {
    title: 'One team for every channel',
    lines: [
      { me: true, t: 'Our socials, newsletter and ads all feel different.' },
      { me: false, t: 'We’ll give them one clear voice, so every channel sells the same story.' },
    ],
  },
  {
    title: 'Built to grow with you',
    lines: [
      { me: true, t: 'We want leads, not just likes.' },
      { me: false, t: 'Good. Every project we take on is built to convert — and to last.' },
    ],
  },
];

const TAILOR = [
  { q: 'Your industry', a: 'Hospitality, beauty, real estate, professional services or tech — we shape the work around your market.' },
  { q: 'Your goals', a: 'Leads, sales or awareness. We start from what you need the marketing to do.' },
  { q: 'Your channels', a: 'Branding, website, content, social, newsletters, ads — one of them, or all of them.' },
];

function ChatCard() {
  const [i, setI] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const id = window.setInterval(() => setI((n) => (n + 1) % CHATS.length), 6500);
    return () => window.clearInterval(id);
  }, [i]);
  useGSAP(
    () => {
      if (!motionOn()) return;
      gsap.from('.lp-bubble', { opacity: 0, y: 14, scale: 0.97, duration: 0.7, stagger: 0.35, ease: 'expo.out' });
    },
    { scope: box, dependencies: [i], revertOnUpdate: true },
  );
  const chat = CHATS[i];
  return (
    <article className="lp-card lp-card--dark lp-chat" data-reveal>
      <div className="lp-chat__bubbles" ref={box} aria-live="polite">
        {chat.lines.map((l, k) => (
          <p key={`${i}-${k}`} className={`lp-bubble${l.me ? ' is-me' : ''}`}>
            {!l.me && <span className="lp-bubble__who">Studio 81</span>}
            {l.t}
          </p>
        ))}
      </div>
      <div className="lp-chat__foot">
        <h3>{chat.title}</h3>
        <div className="lp-pager" role="tablist" aria-label="Examples">
          {CHATS.map((c, k) => (
            <button key={c.title} role="tab" aria-selected={k === i} className={k === i ? 'is-on' : ''} onClick={() => setI(k)}>
              {String(k + 1).padStart(2, '0')}
            </button>
          ))}
        </div>
      </div>
    </article>
  );
}

function TailorCard() {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <article className="lp-card lp-card--taupe lp-tailor" data-reveal>
      <h3>
        It’s completely <em>tailored.</em>
      </h3>
      <p className="lp-tailor__lead">Book a free consultation and get a custom quote — built around you.</p>
      <ul className="lp-chips">
        {TAILOR.map((t, k) => (
          <li key={t.q} className={open === k ? 'is-open' : ''}>
            <button aria-expanded={open === k} onClick={() => setOpen(open === k ? null : k)}>
              {t.q}
              <Plus />
            </button>
            <div className="lp-chips__body">
              <p>{t.a}</p>
            </div>
          </li>
        ))}
      </ul>
    </article>
  );
}

function Bento() {
  return (
    <section id="work" className="lp-section lp-bento-wrap">
      <header className="lp-head lp-head--center">
        <Tag>We drive growth</Tag>
        <Title>
          <em>Work made to impress</em> and convert.
        </Title>
        <p data-reveal>Every project we take on is built to last: from branding and websites to content and paid campaigns.</p>
      </header>
      <div className="lp-bento">
        <article className="lp-card lp-card--image" data-reveal>
          <Photo name="pool" />
          <div className="lp-floaters" aria-hidden="true">
            <span className="lp-floater lp-floater--a">
              <Spark /> Brand identity
            </span>
            <span className="lp-floater lp-floater--b">
              <Spark /> Website & SEO
            </span>
            <span className="lp-floater lp-floater--c">
              <Spark /> Paid campaigns
            </span>
          </div>
          <div className="lp-card__caption">
            <h3>Clarity, creativity, consistency.</h3>
            <p>The three things every brand that converts has in common.</p>
          </div>
        </article>
        <ChatCard />
        <TailorCard />
      </div>
    </section>
  );
}

/* ---------------- solutions ---------------- */

function Solutions() {
  return (
    <section id="solutions" className="lp-section lp-solutions">
      <header className="lp-head lp-head--split">
        <div className="lp-head__lead">
          <Tag>Solutions</Tag>
          <Title>
            Explore our <em>solutions</em>
          </Title>
        </div>
        <p data-reveal>
          We don’t just market, we build strategies that deliver. Studio 81 brings clarity, consistency and performance to
          every project. Whether you’re launching or scaling, our work is built to convert.
        </p>
      </header>
      <ul className="lp-solutions__grid">
        {services.map((s) => (
          <li key={s.slug} className="lp-solution" data-reveal>
            <span className="lp-solution__n">{s.number}</span>
            <h3>{s.name}</h3>
            <p>{s.intro}</p>
            <span className="lp-solution__cat">{s.category}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ---------------- what sets us apart ---------------- */

function Apart() {
  return (
    <section id="apart" className="lp-section lp-apart">
      <div className="lp-apart__intro">
        <Tag>Our approach</Tag>
        <Title>
          What sets us <em>apart?</em>
        </Title>
        <Btn href={CONSULT} variant="dark">
          Elevate your marketing now
        </Btn>
      </div>
      <div className="lp-apart__media" data-reveal>
        <div className="lp-card lp-card--photo">
          <Photo name="ceiling" />
        </div>
        <div className="lp-card lp-card--logo">
          <Logo />
        </div>
      </div>
      <blockquote className="lp-card lp-quote" data-reveal>
        <p>
          “We understand the link between marketing and sales. That connection is at the core of everything we do.”
        </p>
        <footer>
          <em>Studio 81</em>
          <span>Our approach</span>
        </footer>
      </blockquote>
    </section>
  );
}

/* ---------------- values (in place of stats) ---------------- */

const VALUES = [
  { k: 'Clarity', v: 'A message your customers understand in seconds.' },
  { k: 'Creativity', v: 'Work made to impress — and to stand out.' },
  { k: 'Consistency', v: 'One brand, told the same way on every channel.' },
  { k: 'ROI', v: 'Marketing measured by what it brings back.' },
];

function Values() {
  return (
    <section id="values" className="lp-section lp-values">
      <div className="lp-head__lead">
        <Tag>How we work</Tag>
        <Title className="lp-values__title">
          Plan, launch and <em>grow.</em>
        </Title>
      </div>
      <div className="lp-values__body">
        <p className="lp-values__lead" data-fill>
          We’re here to create long-term strategies that bring clarity, creativity, consistency and real return on
          investment — so your marketing doesn’t just look good, it sells.
        </p>
        <dl className="lp-values__grid">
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

/* ---------------- offers ---------------- */

const CONSULT_INCLUDES = [
  'A conversation about your brand, goals and market',
  'A clear view of which channels to focus on',
  'A custom quote for your project',
  'Branding, web, content, social, newsletters or ads — or all of it',
];

function Offers() {
  return (
    <section id="ads-formula" className="lp-offers">
      <div className="lp-offers__inner">
        <header className="lp-head lp-head--split lp-head--dark">
          <div className="lp-head__lead">
            <Tag>Two ways to start</Tag>
            <Title>
              <em>Grow with us,</em> or learn to run ads yourself.
            </Title>
          </div>
          <p data-reveal>
            Book a free consultation for your brand — or join our live seminar and finally understand how profitable
            Facebook & Instagram ads really work.
          </p>
        </header>
        <div className="lp-offers__grid">
          <article className="lp-offer lp-offer--outline" data-reveal>
            <div className="lp-offer__top">
              <span className="lp-offer__kicker">For your brand</span>
              <h3>Free consultation</h3>
              <p>Tell us where you are and where you want to go. You get a custom quote — no commitment.</p>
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
                  <li key={x}>
                    <Spark /> {x}
                  </li>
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
                <Btn href={mailto(`${adsFormula.name} — sign up`)} variant="light">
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
                  <li key={x}>
                    <Spark /> {x}
                  </li>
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
            <p>{adsFormula.before}</p>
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

const FAQ = [
  {
    q: 'What does Studio 81 do?',
    a: 'We build brands that convert: web design & SEO, branding & graphic design, newsletters & lead generation, social media management, content creation and advertising.',
  },
  {
    q: 'Which industries do you work with?',
    a: `${industries.slice(0, -1).join(', ')} and ${industries[industries.length - 1]}.`,
  },
  {
    q: 'How do we get started?',
    a: 'Book a free consultation by email or WhatsApp. We talk through your brand and goals, then send you a custom quote.',
  },
  {
    q: 'Can you handle everything, or just one part?',
    a: 'Both. Whether you’re launching or scaling, we can take on a single channel or the whole picture — from branding and websites to content and paid campaigns.',
  },
  {
    q: 'What is The Profitable Ads Formula?',
    a: 'A 3-hour live seminar for business owners and marketers on how Facebook & Instagram ads actually work: campaign structure, reaching the right audience, ads that stop the scroll and spending your budget with data.',
  },
  {
    q: 'Who is the seminar for?',
    a: 'Business owners who want consistent leads, freelancers and agency owners tired of guessing, entrepreneurs looking for quality buyers — and anyone who wants to finally understand how profitable ads really work.',
  },
  {
    q: 'What do I get when I sign up for the seminar?',
    a: 'A confirmation e-mail with a quick-start guide for setting up your ad account and pixel, a workbook for three ad types (reel, still image and carousel), copy prompts and audience questions — plus lifetime access to the replay and a live Q&A.',
  },
  {
    q: 'What do I need before the seminar?',
    a: 'Your Meta ad account, a payment method and your creatives, ready to go.',
  },
];

function FaqObject() {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = prefersReducedMotion();
  const [webgl] = useState(hasWebGL);
  const [active, setActive] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let on = false;
    const update = () => setActive(on && document.visibilityState === 'visible');
    const io = new IntersectionObserver(
      ([e]) => {
        on = e.isIntersecting;
        update();
      },
      { rootMargin: '120px' },
    );
    io.observe(el);
    document.addEventListener('visibilitychange', update);
    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', update);
    };
  }, []);
  return (
    <div ref={ref} className={`lp-faq__object${ready ? ' is-ready' : ''}`} data-reveal aria-hidden="true">
      {webgl && (
        <Boundary>
          <Suspense fallback={null}>
            <Monolith active={active} reduced={reduced} onReady={() => setReady(true)} />
          </Suspense>
        </Boundary>
      )}
      <span className="lp-faq__caption">Studio 81 — built to last</span>
    </div>
  );
}

function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="faq" className="lp-section lp-faq">
      <div className="lp-faq__main">
        <Tag>FAQ</Tag>
        <Title>
          <em>Frequently</em> asked questions
        </Title>
        <ul className="lp-faq__list">
          {FAQ.map((f, k) => (
            <li key={f.q} className={open === k ? 'is-open' : ''} data-reveal>
              <button aria-expanded={open === k} onClick={() => setOpen(open === k ? null : k)}>
                <span>{f.q}</span>
                <Plus />
              </button>
              <div className="lp-faq__a">
                <p>{f.a}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <FaqObject />
    </section>
  );
}

/* ---------------- CTA + footer ---------------- */

function Cta() {
  return (
    <section id="contact" className="lp-section lp-cta">
      <Title className="lp-cta__title">
        <em>Let’s build a brand</em> that converts — with clarity, consistency and real ROI.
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
              <Photo name="grass" />
            </span>
            <span>
              <strong>Free consultation</strong>
              <small>Get a custom quote for your brand</small>
            </span>
            <span className="lp-footer__go" aria-hidden="true">
              <ArrowUpRight />
            </span>
          </a>
          <Btn href={site.email.href} variant="light">
            {site.email.label}
          </Btn>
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
        <Bento />
        <Solutions />
        <Apart />
        <Values />
        <Offers />
        <Faq />
        <Cta />
      </main>
      <Footer />
    </div>
  );
}
