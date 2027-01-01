import { describe, expect, it } from 'vitest';
import { LEVEL_LABEL, LEVELS, levelOf } from '../src/lib/areas.ts';
import { assertGuides, learningPath, type GuideRecord } from '../src/lib/guides.ts';
import { assertSeries, seriesNeighbours, type ArticleRef, type SeriesArticle, type SeriesManifest } from '../src/lib/series.ts';

const a: ArticleRef = { kind: 'guide', id: 'invest/a' };
const b: ArticleRef = { kind: 'blog', id: 'invest/b' };
const c: ArticleRef = { kind: 'guide', id: 'invest/c' };
const catalogue: SeriesArticle[] = [a, b, c, { kind: 'blog', id: 'invest/draft', draft: true }];
const series: SeriesManifest = { id: 'first', title: 'First', description: 'A sequence', articles: [c, a, b] };
const guide: GuideRecord = {
  id: 'invest/a', hub: 'invest', slug: 'a', title: 'A', area: 'investing', level: 'unknown',
  category: 'planning', type: 'pillar', summary: [], checklist: [], minutes: 5, lastChecked: '2026-12-11', ymyl: true,
};

describe('authored reading series', () => {
  it('uses authored order and handles endpoints and standalone articles', () => {
    expect(assertSeries([series], catalogue)).toEqual([series]);
    expect(seriesNeighbours(series, c)).toEqual({ prev: undefined, next: a });
    expect(seriesNeighbours(series, a)).toEqual({ prev: c, next: b });
    expect(seriesNeighbours(series, b)).toEqual({ prev: a, next: undefined });
    expect(seriesNeighbours(series, { kind: 'blog', id: a.id })).toEqual({ prev: undefined, next: undefined });
    expect(seriesNeighbours(undefined, a)).toEqual({ prev: undefined, next: undefined });
  });

  it('uses only the chosen series when an article belongs to several', () => {
    const other: SeriesManifest = { ...series, id: 'second', articles: [b, a, c] };
    expect(assertSeries([series, other], catalogue)).toEqual([series, other]);
    expect(seriesNeighbours(series, a)).toEqual({ prev: c, next: b });
    expect(seriesNeighbours(other, a)).toEqual({ prev: b, next: c });
  });

  it('rejects duplicate IDs, empty membership, and duplicate, missing, draft or malformed references', () => {
    expect(() => assertSeries([series, series], catalogue)).toThrow('duplicate id');
    expect(() => assertSeries([{ ...series, articles: [] }], catalogue)).toThrow('empty articles');
    expect(() => assertSeries([{ ...series, articles: [a, a] }], catalogue)).toThrow('duplicate article');
    expect(() => assertSeries([{ ...series, articles: [{ kind: 'blog', id: a.id }] }], catalogue)).toThrow('missing article');
    expect(() => assertSeries([{ ...series, articles: [{ kind: 'blog', id: 'invest/draft' }] }], catalogue)).toThrow('draft article');
    expect(() => assertSeries([{ ...series, articles: [{ kind: 'note', id: 'x' }] }], catalogue)).toThrow('invalid article reference');
    expect(() => assertSeries([{ ...series, articles: [{ kind: 'guide', id: '' }] }], catalogue)).toThrow('invalid article reference');
  });

  it('distinguishes kinds even when IDs match', () => {
    const both = { ...series, articles: [a, { kind: 'blog', id: a.id }] };
    expect(assertSeries([both], [...catalogue, { kind: 'blog', id: a.id }])).toEqual([both]);
  });
});

describe('explicit levels and area browsing', () => {
  it('does not infer difficulty or a series from an area', () => {
    expect(levelOf({ slug: 'advanced-derivatives', type: 'pillar' })).toBe('unknown');
    expect(levelOf({ level: 'advanced' })).toBe('advanced');
    expect(LEVELS).toContain('unknown');
    expect(LEVEL_LABEL.unknown).toBe('Not specified');
    expect(assertGuides([guide])).toEqual([guide]);
    const second = { ...guide, id: 'invest/b', slug: 'b', title: 'B' };
    expect(learningPath([second, guide], 'investing').unknown).toEqual([guide, second]);
    expect(seriesNeighbours(undefined, { kind: 'guide', id: guide.id })).toEqual({ prev: undefined, next: undefined });
    expect(seriesNeighbours(series, { kind: 'guide', id: second.id })).toEqual({ prev: undefined, next: undefined });
  });
});
