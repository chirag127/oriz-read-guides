import { describe, expect, it } from 'vitest';
import { keyPoints, listItems, section, toGuide } from '../scripts/lib/guide-builder.ts';
import type { PostFile } from '../scripts/lib/hub-files.ts';
import { AREAS, allHubsCovered, areaOfHub, levelOf, RESERVED_SEGMENTS } from '../src/lib/areas.ts';
import { AFFILIATE_DISCLOSURE, bookRel, bookUrl } from '../src/lib/books.ts';
import {
  assertGuides,
  type GuideRecord,
  learningPath,
  quizFor,
  sizeTier,
} from '../src/lib/guides.ts';
import { HUB_SLUGS } from '../src/lib/hubs.ts';
import {
  emptyStore,
  exportStore,
  markRead,
  markUnread,
  mergeStores,
  nextUp,
  parseStore,
  resetGuide,
  setQuiz,
  tally,
} from '../src/lib/progress.ts';
import { buildQuiz, scoreQuiz } from '../src/lib/quiz.ts';
import { seriesNeighbours, type SeriesManifest } from '../src/lib/series.ts';

const guide = (n: number, over: Partial<GuideRecord> = {}): GuideRecord => ({
  id: `invest/g${n}`,
  hub: 'invest',
  slug: `g${n}`,
  title: `Guide ${n}`,
  area: 'investing',
  level: 'intermediate',
  category: 'planning',
  type: 'supporting',
  summary: [1, 2, 3, 4, 5].map((k) => `Guide ${n} key point number ${k} is here.`),
  checklist: [],
  minutes: 5,
  lastChecked: '2026-12-11',
  ymyl: true,
  ...over,
});

describe('areas', () => {
  it('has 12 areas and puts every hub in exactly one', () => {
    expect(AREAS).toHaveLength(12);
    expect(allHubsCovered()).toBe(true);
    for (const hub of HUB_SLUGS) expect(areaOfHub(hub).hubs).toContain(hub);
  });
  it('does not reuse a hub slug as a reserved segment', () => {
    for (const r of RESERVED_SEGMENTS) expect(HUB_SLUGS).not.toContain(r);
  });
  it('gives every area at least 2 books and a unique slug', () => {
    expect(new Set(AREAS.map((a) => a.slug)).size).toBe(12);
    for (const a of AREAS) expect(a.books.length).toBeGreaterThanOrEqual(2);
  });
  it('uses only explicitly authored levels', () => {
    expect(levelOf({ slug: 'advanced-derivatives', type: 'pillar' })).toBe('unknown');
    expect(levelOf({ level: 'beginner' })).toBe('beginner');
    expect(levelOf({ level: 'intermediate' })).toBe('intermediate');
    expect(levelOf({ level: 'advanced' })).toBe('advanced');
  });
});

describe('quiz', () => {
  const all = [guide(1), guide(2), guide(3)];
  it('builds 5 questions with 4 options and the right answer index', () => {
    const quiz = quizFor(all[0] as GuideRecord, all);
    expect(quiz).toHaveLength(5);
    for (const q of quiz ?? []) {
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options).size).toBe(4);
      expect((all[0] as GuideRecord).summary).toContain(q.options[q.answer]);
    }
  });
  it('is the same on every build', () => {
    expect(quizFor(all[0] as GuideRecord, all)).toEqual(quizFor(all[0] as GuideRecord, all));
  });
  it('returns null with too few points or no other guides', () => {
    expect(buildQuiz('a/b', ['one', 'two'], [])).toBeNull();
    expect(quizFor(all[0] as GuideRecord, [all[0] as GuideRecord])).toBeNull();
  });
  it('scores picks', () => {
    const quiz = quizFor(all[0] as GuideRecord, all) ?? [];
    expect(
      scoreQuiz(
        quiz,
        quiz.map((q) => q.answer),
      ),
    ).toBe(5);
    expect(
      scoreQuiz(
        quiz,
        quiz.map(() => null),
      ),
    ).toBe(0);
  });
});

describe('progress', () => {
  const t1 = '2026-12-12T10:00:00Z';
  const t2 = '2026-12-12T11:00:00Z';
  it('marks read and unread and tallies', () => {
    let s = markRead(emptyStore(), 'invest/a', t1);
    s = markRead(s, 'invest/b', t1);
    expect(tally(s, ['invest/a', 'invest/b', 'invest/c'])).toEqual({ total: 3, read: 2, percent: 67 });
    expect(nextUp(s, ['invest/a', 'invest/c'])).toBe('invest/c');
    s = markUnread(s, 'invest/a', t2);
    expect(tally(s, ['invest/a']).read).toBe(0);
  });
  it('round-trips through export and parse and rejects bad input', () => {
    const s = setQuiz(markRead(emptyStore(), 'invest/a', t1), 'invest/a', 4, 5, t2);
    expect(parseStore(exportStore(s))).toEqual(JSON.parse(JSON.stringify(s)));
    expect(() => parseStore('nope')).toThrow('not valid JSON');
    expect(() => parseStore('{"v":2}')).toThrow('wrong format');
  });
  it('merges by newest change and keeps newer tombstones', () => {
    const a = markRead(emptyStore(), 'invest/a', t1);
    const b = resetGuide(emptyStore(), 'invest/a', t2);
    const merged = mergeStores(a, b);
    expect(merged.guides['invest/a']).toBeUndefined();
    expect(merged.tombstones['invest/a']).toBe(t2);
    const c = markRead(emptyStore(), 'invest/a', t2);
    expect(mergeStores(resetGuide(emptyStore(), 'invest/a', t1), c).guides['invest/a']?.read).toBe(t2);
  });
  it('keeps the catalog denominator for empty, partial and completed progress', () => {
    const ids = ['invest/a', 'invest/b', 'invest/c'];
    expect(tally(emptyStore(), ids)).toEqual({ total: 3, read: 0, percent: 0 });
    expect(tally(emptyStore(), [])).toEqual({ total: 0, read: 0, percent: 0 });
    let store = markRead(emptyStore(), 'retired/guide', t1);
    store = setQuiz(store, 'invest/a', 5, 5, t1);
    expect(tally(store, ids)).toEqual({ total: 3, read: 0, percent: 0 });
    store = markRead(store, 'invest/a', t1);
    expect(tally(store, ids)).toEqual({ total: 3, read: 1, percent: 33 });
    store = markRead(markRead(store, 'invest/b', t1), 'invest/c', t1);
    expect(tally(store, ids)).toEqual({ total: 3, read: 3, percent: 100 });
    expect(nextUp(store, ids)).toBeUndefined();
  });
  it('preserves resets through export/import, including equal-time changes', () => {
    const older = markRead(emptyStore(), 'invest/a', t1);
    const reset = parseStore(exportStore(resetGuide(older, 'invest/a', t2)));
    for (const merged of [mergeStores(reset, older), mergeStores(older, reset)]) {
      expect(merged.tombstones['invest/a']).toBe(t2);
      expect(tally(merged, ['invest/a'])).toEqual({ total: 1, read: 0, percent: 0 });
    }
    const sameTimeRead = markRead(emptyStore(), 'invest/a', t2);
    expect(mergeStores(reset, sameTimeRead).guides['invest/a']).toBeUndefined();
    expect(mergeStores(sameTimeRead, reset).tombstones['invest/a']).toBe(t2);
  });
});

describe('learning path', () => {
  const all = [
    guide(1, { level: 'advanced' }),
    guide(2, { level: 'beginner', type: 'pillar' }),
    guide(3, { level: 'beginner' }),
    guide(4, { area: 'tax', id: 'tax/g4', hub: 'tax' }),
  ];
  it('orders beginner first with pillars first and stays inside the area', () => {
    const p = learningPath(all, 'investing');
    expect(p.beginner.map((g) => g.slug)).toEqual(['g2', 'g3']);
    expect(p.advanced.map((g) => g.slug)).toEqual(['g1']);
  });
  it('has no series neighbours for standalone or nonmember guides', () => {
    const series: SeriesManifest = {
      id: 'series', title: 'Series', description: 'A series',
      articles: [{ kind: 'guide', id: all[0]!.id }],
    };
    const article = { kind: 'guide' as const, id: all[1]!.id };
    expect(seriesNeighbours(undefined, article)).toEqual({ prev: undefined, next: undefined });
    expect(seriesNeighbours(series, article)).toEqual({ prev: undefined, next: undefined });
  });
  it('rejects a bad snapshot', () => {
    expect(() => assertGuides([guide(1), guide(1)])).toThrow('duplicate');
    expect(() => assertGuides([guide(1, { area: 'nope' })])).toThrow('unknown area');
    expect(assertGuides([guide(1)])[0]?.id).toBe('invest/g1');
    expect(assertGuides([guide(1, { category: 'gold-and-alternatives', canonicalPath: '/guides/invest/p2p/g1/' })])[0]?.canonicalPath)
      .toBe('/guides/invest/p2p/g1/');
    for (const canonicalPath of ['https://example.org/x', '//example.org/x', '/guides/invest/p2p/g1/?q=x', '/guides/invest/p2p/g1/#h', '/blog/invest/other/']) {
      expect(() => assertGuides([guide(1, { canonicalPath })])).toThrow(/canonical path/i);
    }
  });
  it('labels size tiers from reading time', () => {
    expect(sizeTier(3)).toBe('quick');
    expect(sizeTier(8)).toBe('standard');
    expect(sizeTier(18)).toBe('deep');
    expect(sizeTier(30)).toBe('course');
  });
});

describe('books and disclosure', () => {
  it('builds an Amazon.in search link and tags it only when a tag is set', () => {
    const book = { title: 'Deep Work', author: 'Cal Newport' };
    expect(bookUrl(book, undefined)).toBe('https://www.amazon.in/s?k=Deep+Work+Cal+Newport');
    expect(bookUrl(book, 'abc-21')).toContain('tag=abc-21');
    expect(bookRel('abc-21')).toContain('sponsored');
    expect(bookRel(undefined)).not.toContain('sponsored');
    expect(AFFILIATE_DISCLOSURE).toContain('Amazon Associate');
  });
});

describe('guide builder', () => {
  const body =
    '## In short\n\n- First point is long enough to use.\n- Second point is long enough to use.\n\n## Checklist\n\n1. Do the first step now\n2. Do the second step now\n\n## Sources\n';
  it('reads sections and list items', () => {
    expect(listItems(section(body, /checklist/i))).toEqual([
      'Do the first step now',
      'Do the second step now',
    ]);
    expect(keyPoints(body, '', '')).toHaveLength(2);
  });
  it('uses and validates authored levels without inferring missing ones', () => {
    const post: PostFile = {
      hub: 'invest', rel: 'advanced-guide.mdx', body,
      data: { slug: 'advanced-guide', title: 'Guide', type: 'pillar' },
    };
    expect(toGuide(post, true).level).toBe('unknown');
    for (const level of ['beginner', 'intermediate', 'advanced', 'unknown'] as const) {
      expect(toGuide({ ...post, data: { ...post.data, level } }, true).level).toBe(level);
    }
    for (const level of ['expert', '', null, 1]) {
      expect(() => toGuide({ ...post, data: { ...post.data, level } }, true)).toThrow('invalid level');
    }
  });
});
