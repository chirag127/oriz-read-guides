import { describe, expect, it } from 'vitest';
import {
  buildNotesRss,
  buildNoteSeries,
  KIND_LABEL,
  NOTES_FEED_LIMIT,
  type NoteMeta,
  noteHref,
  sortNotes,
} from '../src/lib/notes.ts';

const note = (slug: string, published: string, extra: Partial<NoteMeta> = {}): NoteMeta => ({
  slug,
  title: `Note ${slug}`,
  description: `About ${slug}`,
  kind: 'note',
  published,
  tags: [],
  ...extra,
});

describe('notes', () => {
  it('builds ordered blog series only from authored membership', () => {
    const entries = [
      { id: 'second', series: { id: 'reading', title: 'Reading', order: 2 } },
      { id: 'standalone' },
      { id: 'first', series: { id: 'reading', title: 'Reading', order: 1 } },
      { id: 'other', series: { id: 'other', title: 'Other', order: 1 } },
    ];
    const series = buildNoteSeries(entries);
    expect(series.find((s) => s.id === 'reading')?.articles).toEqual([
      { kind: 'blog', id: 'first' }, { kind: 'blog', id: 'second' },
    ]);
    expect(series.find((s) => s.id === 'other')?.articles).toEqual([{ kind: 'blog', id: 'other' }]);
    expect(series.flatMap((s) => s.articles).some((article) => article.id === 'standalone')).toBe(false);
  });

  it('rejects invalid order, conflicting titles, duplicate articles and draft members', () => {
    const member = { id: 'one', series: { id: 's', title: 'Series', order: 1 } };
    expect(() => buildNoteSeries([member, { id: 'two', series: { ...member.series, order: 1 } }])).toThrow('duplicate order');
    expect(() => buildNoteSeries([member, { id: 'two', series: { ...member.series, title: 'Different', order: 2 } }])).toThrow('inconsistent title');
    expect(() => buildNoteSeries([member, { ...member, series: { ...member.series, order: 2 } }])).toThrow('duplicate article');
    expect(() => buildNoteSeries([{ ...member, draft: true }])).toThrow('draft article');
    expect(() => buildNoteSeries([{ ...member, draft: true }, { id: member.id }])).toThrow('duplicate article');
    expect(() => buildNoteSeries([{ ...member, series: { ...member.series, order: 0 } }])).toThrow('positive integer');
    expect(() => buildNoteSeries([{ ...member, series: { ...member.series, order: 1.5 } }])).toThrow('positive integer');
  });

  it('builds trailing-slash links under /blog/', () => {
    expect(noteHref('a-b')).toBe('/blog/a-b/');
  });

  it('sorts newest first and breaks date ties by title', () => {
    const sorted = sortNotes([note('b', '2026-12-01'), note('a', '2026-12-01'), note('c', '2026-12-05')]);
    expect(sorted.map((n) => n.slug)).toEqual(['c', 'a', 'b']);
  });

  it('does not change the input array', () => {
    const input = [note('a', '2026-12-01'), note('b', '2026-12-02')];
    sortNotes(input);
    expect(input[0]?.slug).toBe('a');
  });

  it('writes RSS 2.0 with absolute links, kind and tags, and escapes XML', () => {
    const xml = buildNotesRss([note('x', '2026-12-10', { title: 'A & B <c>', kind: 'essay', tags: ['t1'] })]);
    expect(xml).toContain('<rss version="2.0"');
    expect(xml).toContain('<link>https://oriz.in/blog/x/</link>');
    expect(xml).toContain('<guid isPermaLink="true">https://oriz.in/blog/x/</guid>');
    expect(xml).toContain('<title>A &amp; B &lt;c&gt;</title>');
    expect(xml).toContain(`<category>${KIND_LABEL.essay}</category>`);
    expect(xml).toContain('<category>t1</category>');
    expect(xml).toContain('<pubDate>Thu, 10 Dec 2026 00:00:00 GMT</pubDate>');
    expect(xml).toContain('<atom:link href="https://oriz.in/blog/rss.xml"');
  });

  it('uses the updated date for lastBuildDate when it is newer', () => {
    const xml = buildNotesRss([note('x', '2026-12-01', { updated: '2026-12-09' })]);
    expect(xml).toContain('<lastBuildDate>Wed, 09 Dec 2026 00:00:00 GMT</lastBuildDate>');
  });

  it('limits the feed and handles zero notes', () => {
    const many = Array.from({ length: NOTES_FEED_LIMIT + 5 }, (_, i) => note(`n${i}`, '2026-12-01'));
    expect(buildNotesRss(many).match(/<item>/g)).toHaveLength(NOTES_FEED_LIMIT);
    const empty = buildNotesRss([]);
    expect(empty).not.toContain('<item>');
    expect(empty).not.toContain('lastBuildDate');
  });

  it('throws on an invalid date so a bad note fails the build', () => {
    expect(() => buildNotesRss([note('x', '12/12/2026')])).toThrow(/Invalid feed date/);
  });
});
