// Per-guide study data (summary, checklist, level) and learning paths. Pure functions; no Node APIs.
// scripts/build-guides.ts writes data/guides.json from the hub posts, site/lib/guides-data.ts reads it.
import { AREAS, areaBySlug, LEVELS, type Level } from './areas.ts';
import { postHref } from './hubs.ts';
import { buildQuiz, type PoolFact, type QuizQuestion } from './quiz.ts';

export interface GuideRecord {
  readonly id: string;
  readonly hub: string;
  readonly slug: string;
  readonly title: string;
  readonly area: string;
  readonly level: Level;
  readonly category: string;
  readonly canonicalPath?: string;
  readonly type: 'pillar' | 'supporting';
  /** Key points of the guide, plain text. The quiz is built from the first five. */
  readonly summary: readonly string[];
  /** Checklist steps from the guide, plain text. Empty when the guide has no checklist. */
  readonly checklist: readonly string[];
  readonly minutes: number;
  readonly lastChecked: string;
  readonly ymyl: boolean;
}

export const SIZE_TIERS = ['quick', 'standard', 'deep', 'course'] as const;
export type SizeTier = (typeof SIZE_TIERS)[number];

/** Label from reading time: quick under 800 words, standard to 3,000, deep above, course from 5,000 words. */
export function sizeTier(minutes: number): SizeTier {
  const words = minutes * 220;
  if (words < 800) return 'quick';
  if (words <= 3000) return 'standard';
  if (words < 5000) return 'deep';
  return 'course';
}

export function assertGuides(raw: unknown): GuideRecord[] {
  if (!Array.isArray(raw)) throw new Error('guides snapshot must be an array');
  const seen = new Set<string>();
  return raw.map((value: unknown, i) => {
    const g = (value ?? {}) as Partial<GuideRecord>;
    const where = `guide ${i} (${g.id})`;
    if (!g.id || g.id !== `${g.hub}/${g.slug}`) throw new Error(`${where}: id must be hub/slug`);
    if (g.canonicalPath !== undefined) {
      postHref(g.hub!, g.slug!, g.canonicalPath);
      if (g.canonicalPath.startsWith('/guides/') && g.category !== 'gold-and-alternatives') {
        throw new Error(`${where}: bad canonical path`);
      }
    }
    if (seen.has(g.id)) throw new Error(`${where}: duplicate`);
    seen.add(g.id);
    if (!areaBySlug(g.area ?? '')) throw new Error(`${where}: unknown area`);
    if (!LEVELS.includes(g.level as Level)) throw new Error(`${where}: bad level`);
    if (!g.title?.trim()) throw new Error(`${where}: missing title`);
    if (!Array.isArray(g.summary) || !Array.isArray(g.checklist)) throw new Error(`${where}: bad lists`);
    return g as GuideRecord;
  });
}

function byPath(a: GuideRecord, b: GuideRecord): number {
  return (
    Number(b.type === 'pillar') - Number(a.type === 'pillar') ||
    a.category.localeCompare(b.category) ||
    a.title.localeCompare(b.title)
  );
}

export type LearningPath = Readonly<Record<Level, readonly GuideRecord[]>>;

/** The guides of an area, grouped by level. Pillar guides come first inside each level. */
export function learningPath(all: readonly GuideRecord[], area: string): LearningPath {
  const own = all.filter((g) => g.area === area);
  const out = {} as Record<Level, GuideRecord[]>;
  for (const level of LEVELS) out[level] = own.filter((g) => g.level === level).sort(byPath);
  return out;
}

export function flatPath(path: LearningPath): GuideRecord[] {
  return LEVELS.flatMap((level) => [...path[level]]);
}

export function guideOf(all: readonly GuideRecord[], hub: string, slug: string): GuideRecord | undefined {
  return all.find((g) => g.hub === hub && g.slug === slug);
}

/** The 5-question quiz of a guide. Wrong options are key points of other guides in the same area. */
export function quizFor(guide: GuideRecord, all: readonly GuideRecord[]): QuizQuestion[] | null {
  const pool: PoolFact[] = all
    .filter((g) => g.area === guide.area && g.id !== guide.id)
    .flatMap((g) => g.summary.map((fact) => ({ id: g.id, fact })));
  return buildQuiz(guide.id, guide.summary, pool);
}

export function areaCounts(all: readonly GuideRecord[]): Map<string, number> {
  return new Map(AREAS.map((a) => [a.slug, all.filter((g) => g.area === a.slug).length]));
}
