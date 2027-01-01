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

describe("guide-builder checklist extraction", () => {
  it("extracts checklist items from bullet lists", () => {
    const md = `---\nhub: web\nslug: test-guide\ntitle: Test Guide\npublished: 2024-01-01\nupdated: 2024-06-01\n---\n\n- [ ] First step\n- [x] Second step\n- Third step\n`;
    const guide = parseGuideContent(md, { hub: "web", slug: "test-guide" });

    expect(guide.checklist).toHaveLength(3);
    expect(guide.checklist[0]).toMatchObject({ text: "First step", checked: false });
    expect(guide.checklist[1]).toMatchObject({ text: "Second step", checked: true });
    expect(guide.checklist[2]).toMatchObject({ text: "Third step", checked: false });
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

  it("extracts checklist items from Markdown checklist tables", () => {
    const md = `---\nhub: web\nslug: test-guide\ntitle: Test Guide\npublished: 2024-01-01\nupdated: 2024-06-01\n---\n\n| Done | Step | Verified |\n|------|------|----------|\n| [x] | Review the spec | 2024-03-10 |\n| [ ] | Write the code | |\n| [x] | Deploy to staging | 2024-03-12 |\n`;
    const guide = parseGuideContent(md, { hub: "web", slug: "test-guide" });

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

  it("does not treat header or separator rows as steps", () => {
    const md = `---\nhub: web\nslug: test-guide\ntitle: Test Guide\npublished: 2024-01-01\nupdated: 2024-06-01\n---\n\n| Done | Step |\n|------|------|\n| [x] | Only one real step |\n`;
    const guide = parseGuideContent(md, { hub: "web", slug: "test-guide" });
    expect(guide.checklist).toHaveLength(1);
    expect(guide.checklist[0].text).toBe("Only one real step");
  });

  it("ignores unrelated tables", () => {
    const md = `---\nhub: web\nslug: test-guide\ntitle: Test Guide\npublished: 2024-01-01\nupdated: 2024-06-01\n---\n\n| Feature | Status |\n|---------|--------|\n| Dark mode | shipped |\n\n- [ ] Real checklist item\n`;
    const guide = parseGuideContent(md, { hub: "web", slug: "test-guide" });
    expect(guide.checklist).toHaveLength(1);
    expect(guide.checklist[0].text).toBe("Real checklist item");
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
