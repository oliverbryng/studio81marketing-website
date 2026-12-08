/*
 * ALL client-facing content lives here.
 *
 * RULE: never invent customers, testimonials, statistics or results.
 * Anything not supplied by Studio81 is marked `placeholder: true` (or listed in `draft`)
 * and is shown with a dashed underline in dev or with ?review in the URL.
 * Replace the values, then set the flag to false.
 */

export type Service = {
  slug: string;
  number: string;
  name: string;
  category: string;
  intro: string;
  problem: string;
  included: string[];
  receive: string;
  deliverables: string[];
  placeholder: boolean;
};

export type CaseStudy = {
  slug: string;
  client: string;
  title: string;
  sector: string;
  year: string;
  summary: string;
  need: string;
  approach: string;
  services: string[]; // service slugs
  result: { metric: string; label: string; verified: boolean };
  gallery: number; // number of image slots in the case study
  placeholder: boolean;
};

export const site = {
  name: 'Studio81 Marketing',
  shortName: 'Studio81',
  /** From studio81marketing.com */
  description: 'Studio 81 Marketing builds brands that convert: branding, graphic design, posters and advertising, websites, online shops, content, social media and newsletters.',
  email: { label: 'ida@studio81marketing.com', href: 'mailto:ida@studio81marketing.com', placeholder: false },
  phone: { label: '+971 50 893 0216', href: 'tel:+971508930216', placeholder: false },
  whatsapp: { label: 'WhatsApp', href: 'https://wa.me/971508930216', placeholder: false },
  location: { label: 'City, Country', placeholder: true },
  hours: { label: 'Mon–Fri, office hours', placeholder: true },
  socials: [
    { label: 'Instagram', href: '#', placeholder: true },
    { label: 'LinkedIn', href: '#', placeholder: true },
    { label: 'TikTok', href: '#', placeholder: true },
  ],
  builtBy: { label: 'OKD Web', href: 'https://okdweb.com' },
};

export const nav = [
  { to: '/work', label: 'Work', index: '01' },
  { to: '/services', label: 'Services', index: '02' },
  { to: '/studio', label: 'Studio', index: '03' },
  { to: '/contact', label: 'Contact', index: '04' },
] as const;

/** Copy written by OKD Web as a draft. Needs the client's approval before launch. */
export const draft = {
  heroLines: ['Marketing', 'that earns', 'attention.'],
  heroLead: 'Strategy, content and campaigns for brands that want to be noticed for the right reasons — and remembered after.',
  statement:
    'Studio81 is a marketing studio built on a simple idea: attention is earned, not bought. We pair clear strategy with considered craft, so every campaign, post and page looks the part — and does the work.',
  contactLead:
    "Tell us where your brand is today and where you want it to go. We'll come back with an honest view of how we can help.",
  servicesIntro:
    'Every engagement starts with the problem, not the deliverable. Here is what each service solves, what is included and what you walk away with.',
  workIntro:
    'A selection of projects. Every result shown here is verified with the client before it is published.',
  studioIntro:
    'A small, senior team that cares about the details nobody asks for — because those are the ones people remember.',
};

/** DRAFT — a generic way of working. Replace with Studio81's real process if it differs. */
export const approach = [
  { n: '01', title: 'Listen', text: 'We start with your business, your audience and what success looks like — before any ideas.' },
  { n: '02', title: 'Plan', text: 'A clear strategy: who we are talking to, what we say, where we say it and how we will measure it.' },
  { n: '03', title: 'Make', text: 'Content, campaigns and pages crafted with care, reviewed together, delivered on time.' },
  { n: '04', title: 'Measure', text: 'We report honestly on what worked and what did not, then sharpen the next round.' },
];

/**
 * DRAFT — the home page's 3D story. Based on what Studio81 told us it does: designs, ads and
 * websites for products, and helping people market their products and grow. Wording needs approval.
 */
export const story = [
  { label: 'Your product', title: 'It starts with something', accent: 'worth showing.', text: 'You bring the product. We make sure people see it, want it and remember it.' },
  { label: 'Design', title: 'Designed to be', accent: 'picked up.', text: 'Identity, packaging and visuals that make it look like the obvious choice.' },
  { label: 'Advertising', title: 'Ads people', accent: 'stop for.', text: 'Campaigns for social, print and outdoor — made to be noticed for the right reasons.' },
  { label: 'Websites', title: 'A home that', accent: 'sells.', text: 'Websites and product pages that turn attention into customers.' },
  { label: 'Growth', title: 'Then —', accent: 'bigger.', text: 'More people who know it, want it and come back for it.' },
];

/** DRAFT — principles. Replace or approve. */
export const principles = [
  { title: 'Clarity first', text: 'If it cannot be said simply, it is not ready yet.' },
  { title: 'Craft over noise', text: 'Fewer, better things — made properly.' },
  { title: 'Honest numbers', text: 'We only publish results that are verified.' },
];

const service = (n: number, slug: string, name: string, category: string, intro: string): Service => ({
  slug,
  number: String(n).padStart(2, '0'),
  name,
  category,
  intro,
  problem: 'The problem this service solves for a client, in the client’s own words.',
  included: ['Included item', 'Included item', 'Included item', 'Included item'],
  receive: 'What the client walks away with — the outcome, not the activity.',
  deliverables: ['Deliverable', 'Deliverable', 'Deliverable'],
  // name + intro are Studio81's own (studio81marketing.com); problem / included / deliverables still missing
  placeholder: true,
});

/** Studio81's six solutions, as written on studio81marketing.com. */
export const services: Service[] = [
  service(1, 'web-design-seo', 'Web Design & SEO', 'Websites · Search',
    'We build responsive websites optimized for search engines to help your business get found online and turn visitors into customers.'),
  service(2, 'branding', 'Branding & Graphic Design', 'Identity · Design',
    'We create visual identities that communicate your brand clearly and make you stand out, helping you build recognition and trust.'),
  service(3, 'newsletters', 'Newsletters & Lead Generation', 'E-mail · Leads',
    'We help you capture leads and convert them through targeted email campaigns that keep your audience informed and engaged.'),
  service(4, 'social-media', 'Social Media Management', 'Strategy · Community',
    'We manage your social platforms with a clear strategy to grow your audience, increase engagement, and drive consistent results.'),
  service(5, 'content', 'Content Creation', 'Photo · Video',
    'We produce professional photo and video content that represents your brand and attracts the right attention across all channels.'),
  service(6, 'advertising', 'Advertising', 'Paid · Performance',
    'We run paid ad campaigns that reach your ideal customers and deliver measurable ROI, whether you want leads, sales, or awareness.'),
];

/** From studio81marketing.com */
export const industries = [
  'Lifestyle & Hospitality',
  'Beauty, Fashion & Wellness',
  'Real Estate & Interior Design',
  'Corporate & Professional Services',
  'Tech & Digital Innovation',
];

/** From studio81marketing.com/adsformula. Prices removed on request; next date must be confirmed before launch. */
export const adsFormula = {
  name: 'The Profitable Ads Formula',
  lead: 'A 3-hour live seminar for business owners who want real clarity on how Facebook & Instagram (Meta) ads work, with more consistency and less wasted budget.',
  benefits: ['Learn the strategy behind profitable ads', 'Build campaigns that attract better leads', 'Understand what actually drives conversions'],
  forWho: [
    'Business owners who want consistent leads',
    'Freelancers & agency owners tired of guessing',
    'Entrepreneurs looking for quality buyers',
    'Anyone who wants to finally understand how profitable ads really work',
  ],
  learn: [
    'How to structure campaigns from the ground up',
    'How to define and reach your ideal audience',
    'How to write ad messages that stop the scroll',
    'How to spend with data and optimise without wasting money',
  ],
  includes: [
    '3-hour live seminar',
    'Workbook & pre-launch checklist',
    'Lifetime replay access',
    'Live Q&A to fine-tune your strategy',
    'Copy prompts & audience questions',
  ],
  beforeList: ['Your Meta ad account', 'A payment method', 'Your creatives, ready to go', 'After sign-up: a quick-start guide for your ad account and pixel'],
  before: 'Have your Meta ad account, a payment method and your creatives ready before the seminar. After signing up you get a quick-start guide for setting up your ad account and pixel.',
  disclaimer: 'Results vary by industry, budget and experience. The seminar is educational and does not guarantee specific outcomes.',
  nextSession: 'Next session to be announced',
  placeholder: true,
};

const casePlaceholder = (n: number, word: string, svc: string[]): CaseStudy => ({
  slug: `case-${word}`,
  client: 'Client name',
  title: `Project title ${word}`,
  sector: 'Sector',
  year: 'Year',
  summary: 'A short description of the project and the brand behind it. Supplied by Studio81.',
  need: 'What the client needed and why — the situation before Studio81 was involved.',
  approach: 'What Studio81 did: the strategy, the idea and the work that was delivered.',
  services: svc,
  result: { metric: '—', label: 'Verified result · source and period', verified: false },
  gallery: n % 2 === 0 ? 3 : 4,
  placeholder: true,
});

/** PLACEHOLDER — no real cases supplied yet. Results must be verified before publishing. */
export const cases: CaseStudy[] = [
  casePlaceholder(1, 'one', ['branding', 'advertising']),
  casePlaceholder(2, 'two', ['advertising', 'web-design-seo']),
  casePlaceholder(3, 'three', ['branding', 'social-media']),
  casePlaceholder(4, 'four', ['content']),
];

/** PLACEHOLDER — team not supplied. */
export const team = [
  { name: 'Team member', role: 'Role', placeholder: true },
  { name: 'Team member', role: 'Role', placeholder: true },
  { name: 'Team member', role: 'Role', placeholder: true },
];

export const serviceBySlug = (slug: string) => services.find((s) => s.slug === slug);
export const caseBySlug = (slug: string) => cases.find((c) => c.slug === slug);
