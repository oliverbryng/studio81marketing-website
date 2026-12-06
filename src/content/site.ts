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
  /** DRAFT — the client's one-line description is still missing (brand.md: ASK ME). */
  description: 'Studio81 Marketing is a marketing studio for brands that want to be noticed for the right reasons.',
  email: { label: 'hello@studio81.example', href: 'mailto:hello@example.com', placeholder: true },
  phone: { label: '+00 000 000 000', href: 'tel:+000000000000', placeholder: true },
  location: { label: 'City, Country', placeholder: true },
  hours: { label: 'Mon–Fri, office hours', placeholder: true },
  socials: [
    { label: 'Instagram', href: '#', placeholder: true },
    { label: 'LinkedIn', href: '#', placeholder: true },
    { label: 'TikTok', href: '#', placeholder: true },
  ],
  builtBy: { label: 'OKD Web', href: '#' },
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

const service = (n: number, slug: string, name: string, category: string, intro: string, problem: string, receive: string): Service => ({
  slug,
  number: String(n).padStart(2, '0'),
  name,
  category,
  intro,
  problem,
  included: ['Included item', 'Included item', 'Included item', 'Included item'],
  receive,
  deliverables: ['Deliverable', 'Deliverable', 'Deliverable'],
  placeholder: true,
});

/**
 * DRAFT — service areas from Studio81's own description (designs, ads, websites, helping products
 * grow). Names, intros and the included/deliverable lists still need Studio81's approval.
 */
export const services: Service[] = [
  service(1, 'design', 'Design', 'Brand · Packaging · Visuals',
    'Identity, packaging and visuals for products that need to look as good as they are.',
    'The product is good, but it does not look like the obvious choice yet.',
    'A look people recognise — and a product they want to pick up.'),
  service(2, 'advertising', 'Advertising', 'Social · Print · Outdoor',
    'Campaigns and ads for social, print and outdoor, built around one clear idea.',
    'People scroll and walk past without noticing the product.',
    'Ads that stop people — and a campaign you can run again.'),
  service(3, 'websites', 'Websites', 'Sites · Product pages',
    'Websites and product pages that explain the product and make it easy to buy.',
    'Attention arrives, but the site does not turn it into customers.',
    'A site that sells while you sleep.'),
  service(4, 'growth', 'Marketing & growth', 'Strategy · Content · Launches',
    'Strategy, content and launches that help a product reach more of the right people.',
    'The product deserves a bigger audience than it has today.',
    'A plan, the content to carry it, and a product that keeps growing.'),
];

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
  casePlaceholder(1, 'one', ['design', 'advertising']),
  casePlaceholder(2, 'two', ['advertising', 'websites']),
  casePlaceholder(3, 'three', ['design', 'growth']),
  casePlaceholder(4, 'four', ['websites']),
];

/** PLACEHOLDER — team not supplied. */
export const team = [
  { name: 'Team member', role: 'Role', placeholder: true },
  { name: 'Team member', role: 'Role', placeholder: true },
  { name: 'Team member', role: 'Role', placeholder: true },
];

export const serviceBySlug = (slug: string) => services.find((s) => s.slug === slug);
export const caseBySlug = (slug: string) => cases.find((c) => c.slug === slug);
