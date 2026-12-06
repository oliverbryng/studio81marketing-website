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
    'Every engagement starts with the problem, not the deliverable. Open a service to see what it solves, what is included and what you walk away with.',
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

/** DRAFT — principles. Replace or approve. */
export const principles = [
  { title: 'Clarity first', text: 'If it cannot be said simply, it is not ready yet.' },
  { title: 'Craft over noise', text: 'Fewer, better things — made properly.' },
  { title: 'Honest numbers', text: 'We only publish results that are verified.' },
];

const servicePlaceholder = (n: number, word: string): Service => ({
  slug: `service-${word}`,
  number: String(n).padStart(2, '0'),
  name: `Service ${word}`,
  category: 'Category name',
  intro: 'One or two sentences on what this service is and who it is for. Supplied by Studio81.',
  problem: 'The problem this service solves for a client, in the client’s own words.',
  included: ['Included item', 'Included item', 'Included item', 'Included item'],
  receive: 'What the client walks away with — the outcome, not the activity.',
  deliverables: ['Deliverable', 'Deliverable', 'Deliverable'],
  placeholder: true,
});

/** PLACEHOLDER — Studio81's real service list is still missing (brand.md: ASK ME). */
export const services: Service[] = [
  servicePlaceholder(1, 'one'),
  servicePlaceholder(2, 'two'),
  servicePlaceholder(3, 'three'),
  servicePlaceholder(4, 'four'),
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
  casePlaceholder(1, 'one', ['service-one', 'service-two']),
  casePlaceholder(2, 'two', ['service-two', 'service-three']),
  casePlaceholder(3, 'three', ['service-one', 'service-four']),
  casePlaceholder(4, 'four', ['service-three']),
];

/** PLACEHOLDER — team not supplied. */
export const team = [
  { name: 'Team member', role: 'Role', placeholder: true },
  { name: 'Team member', role: 'Role', placeholder: true },
  { name: 'Team member', role: 'Role', placeholder: true },
];

export const serviceBySlug = (slug: string) => services.find((s) => s.slug === slug);
export const caseBySlug = (slug: string) => cases.find((c) => c.slug === slug);
