// The 12 guide areas. They group the 16 blog hubs for learning paths; every post URL stays at /blog/<hub>/<slug>/.
// Pure data and pure functions, no Node APIs, so scripts, tests and pages share it.
import { HUB_SLUGS } from './hubs.ts';

export type Level = 'beginner' | 'intermediate' | 'advanced' | 'unknown';
export const LEVELS: readonly Level[] = ['beginner', 'intermediate', 'advanced', 'unknown'];

export const LEVEL_LABEL: Readonly<Record<Level, string>> = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
  unknown: 'Not specified',
};

export interface Book {
  readonly title: string;
  readonly author: string;
}

export interface Area {
  readonly slug: string;
  readonly name: string;
  readonly summary: string;
  /** Hubs folded into this area. Every hub is in exactly one area. */
  readonly hubs: readonly string[];
  /** "Your money or your life" area: primary sources and a last-checked date on every guide. */
  readonly ymyl: boolean;
  /** General reading, not tied to one guide. Titles and authors only; links are built from a search. */
  readonly books: readonly Book[];
}

export const AREAS: readonly Area[] = [
  {
    slug: 'investing',
    name: 'Investing and planning',
    summary: 'Mutual funds, stocks, gold, bonds, retirement products and financial planning.',
    hubs: ['invest'],
    ymyl: true,
    books: [
      { title: 'The Psychology of Money', author: 'Morgan Housel' },
      { title: 'The Little Book of Common Sense Investing', author: 'John C. Bogle' },
      { title: "Let's Talk Money", author: 'Monika Halan' },
    ],
  },
  {
    slug: 'tax',
    name: 'Tax',
    summary: 'Income tax, capital gains, TDS, ITR filing, NRI tax and GST for individuals.',
    hubs: ['tax'],
    ymyl: true,
    books: [
      { title: "Students' Guide to Income Tax", author: 'Vinod K. Singhania' },
      { title: "Let's Talk Money", author: 'Monika Halan' },
    ],
  },
  {
    slug: 'banking',
    name: 'Banking and credit',
    summary: 'Accounts, deposits, loans, credit cards, credit scores, UPI and insurance.',
    hubs: ['banking'],
    ymyl: true,
    books: [
      { title: 'Your Money or Your Life', author: 'Vicki Robin' },
      { title: 'The Psychology of Money', author: 'Morgan Housel' },
      { title: "Let's Talk Money", author: 'Monika Halan' },
    ],
  },
  {
    slug: 'work-and-business',
    name: 'Work and business',
    summary: 'Salary and CTC, job search, offers, workplace rights, GST for sellers and running a business.',
    hubs: ['careers', 'business'],
    ymyl: false,
    books: [
      { title: 'Deep Work', author: 'Cal Newport' },
      { title: "So Good They Can't Ignore You", author: 'Cal Newport' },
      { title: 'The Lean Startup', author: 'Eric Ries' },
    ],
  },
  {
    slug: 'tech-and-security',
    name: 'Tech and security',
    summary: 'Phones, computers, privacy, scams and smart buying.',
    hubs: ['tech'],
    ymyl: false,
    books: [
      { title: 'The Art of Invisibility', author: 'Kevin Mitnick' },
      { title: 'Click Here to Kill Everybody', author: 'Bruce Schneier' },
    ],
  },
  {
    slug: 'ai',
    name: 'AI',
    summary: 'AI assistants, coding agents, local AI, prompts, media and pricing.',
    hubs: ['ai'],
    ymyl: false,
    books: [
      { title: 'Co-Intelligence', author: 'Ethan Mollick' },
      { title: 'AI Snake Oil', author: 'Arvind Narayanan and Sayash Kapoor' },
      { title: 'Human Compatible', author: 'Stuart Russell' },
    ],
  },
  {
    slug: 'government-and-law',
    name: 'Government and law',
    summary: 'IDs and documents, schemes, consumer rights, RTI and NRI life.',
    hubs: ['gov'],
    ymyl: true,
    books: [
      { title: 'Our Constitution', author: 'Subhash C. Kashyap' },
      { title: 'Indian Polity', author: 'M. Laxmikanth' },
      { title: 'The Indian Constitution: Cornerstone of a Nation', author: 'Granville Austin' },
    ],
  },
  {
    slug: 'learning',
    name: 'Learning and exams',
    summary: 'Exams, study skills, science and space, books and reading.',
    hubs: ['learn'],
    ymyl: false,
    books: [
      { title: 'Make It Stick', author: 'Peter C. Brown, Henry L. Roediger III and Mark A. McDaniel' },
      { title: 'A Mind for Numbers', author: 'Barbara Oakley' },
      { title: 'Ultralearning', author: 'Scott H. Young' },
    ],
  },
  {
    slug: 'health',
    name: 'Health',
    summary: 'Healthcare access and costs, mental health, nutrition and fitness.',
    hubs: ['health'],
    ymyl: true,
    books: [
      { title: 'Atomic Habits', author: 'James Clear' },
      { title: 'Being Mortal', author: 'Atul Gawande' },
      { title: 'Outlive', author: 'Peter Attia' },
    ],
  },
  {
    slug: 'family-and-home',
    name: 'Family and home',
    summary: 'Family money, pregnancy and babies, kids, marriage, senior care, buying and renting a home.',
    hubs: ['family', 'home'],
    ymyl: false,
    books: [
      {
        title: 'How to Talk So Kids Will Listen and Listen So Kids Will Talk',
        author: 'Adele Faber and Elaine Mazlish',
      },
      { title: 'The Gardener and the Carpenter', author: 'Alison Gopnik' },
      { title: 'The Life-Changing Magic of Tidying Up', author: 'Marie Kondo' },
    ],
  },
  {
    slug: 'food-and-travel',
    name: 'Food and travel',
    summary: 'Cooking technique, Indian regional food, labels and safety, cars, driving and trips.',
    hubs: ['food', 'travel'],
    ymyl: false,
    books: [
      { title: 'Salt Fat Acid Heat', author: 'Samin Nosrat' },
      { title: 'The Food Lab', author: 'J. Kenji Lopez-Alt' },
      { title: 'Vagabonding', author: 'Rolf Potts' },
    ],
  },
  {
    slug: 'style-and-leisure',
    name: 'Style and leisure',
    summary: 'Clothing and fit, skincare, grooming, movies, music, games, photography and collecting.',
    hubs: ['style', 'leisure'],
    ymyl: false,
    books: [
      { title: 'Ways of Seeing', author: 'John Berger' },
      { title: "The Photographer's Eye", author: 'Michael Freeman' },
      { title: 'Dressing the Man', author: 'Alan Flusser' },
    ],
  },
];

const AREA_BY_SLUG = new Map(AREAS.map((area) => [area.slug, area]));
const AREA_BY_HUB = new Map(AREAS.flatMap((area) => area.hubs.map((hub) => [hub, area] as const)));

export const AREA_SLUGS: readonly string[] = AREAS.map((area) => area.slug);

export function areaBySlug(slug: string): Area | undefined {
  return AREA_BY_SLUG.get(slug);
}

/** The area a hub belongs to. Throws for an unknown hub so a new hub cannot be left out. */
export function areaOfHub(hub: string): Area {
  const area = AREA_BY_HUB.get(hub);
  if (!area) throw new Error(`Hub "${hub}" is not in any guide area. Add it to AREAS in site/lib/areas.ts.`);
  return area;
}

export function areaHref(area: string): string {
  return `/guides/areas/${area}/`;
}

/** Study page of one guide: summary, checklist, quiz and books. The article itself stays at postHref. */
export function studyHref(hub: string, slug: string): string {
  return `/guides/study/${hub}/${slug}/`;
}

export function guideId(hub: string, slug: string): string {
  return `${hub}/${slug}`;
}

/** Folders that must not be reused as a hub slug, because the blog site owns them. */
export const RESERVED_SEGMENTS: readonly string[] = ['areas', 'study'];

export function hubsCovered(): string[] {
  return AREAS.flatMap((area) => [...area.hubs]).sort();
}

export function allHubsCovered(): boolean {
  const covered = hubsCovered();
  const expected = [...HUB_SLUGS].sort();
  return covered.length === expected.length && covered.every((hub, i) => hub === expected[i]);
}

/** Use an authored level only; a title, slug or post type cannot establish difficulty. */
export function levelOf(item: { readonly slug?: string; readonly type?: string; readonly level?: Level }): Level {
  return item.level ?? 'unknown';
}
export function resolveSeries(metadata: AreaMetadata | undefined): { series: string | null; orderInSeries: number | null } {
  if (!metadata?.series) return { series: null, orderInSeries: null }
  return { series: metadata.series, orderInSeries: metadata.orderInSeries ?? null }
}