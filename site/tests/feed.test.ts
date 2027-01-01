import { describe, expect, it, vi } from 'vitest';
import { buildFeed, liveUrls, selectGuidePosts, toFeedItem } from '../scripts/lib/feed-builder.ts';
import type { PostFile } from '../scripts/lib/hub-files.ts';
import {
  assertFeedItems,
  buildRssXml,
  escapeXml,
  FEED_LIMIT,
  type FeedItem,
  newestItems,
  pickFeatured,
  rfc822,
  summarize,
} from '../src/lib/feed.ts';
import { HUBS } from '../src/lib/hubs.ts';

const item = (
  hub: string,
  slug: string,
  published: string,
  type: FeedItem['type'] = 'supporting',
): FeedItem => ({
  hub,
  slug,
  title: `Post ${slug}`,
  description: `About ${slug}`,
  category: 'cat',
  type,
  published,
  updated: published,
});

const post = (hub: string, slug: string, extra: Record<string, unknown> = {}): PostFile => ({
  hub,
  rel: `cat/sub/${slug}.mdx`,
  data: {
    hub,
    slug,
    title: `Title ${slug}`,
    description: 'Desc',
    category: 'cat',
    type: 'supporting',
    published: new Date('2026-12-11T00:00:00Z'),
    ...extra,
  },
  body: '',
});

function sitemapFetch(urls: Record<string, string[]>) {
  return vi.fn(async (input: string) => {
    const hub = /\/blog\/([a-z]+)\/sitemap\.xml$/.exec(input)?.[1] ?? '';
    const locs = (urls[hub] ?? []).map((u) => `<url><loc>${u}</loc></url>`).join('');
    return new Response(`<urlset>${locs}</urlset>`, { status: 200 });
  });
}

describe('feed', () => {
  it('orders newest first and takes turns by hub on the same date', () => {
    const list = newestItems([
      item('tax', 'a', '2026-12-11'),
      item('tax', 'b', '2026-12-11'),
      item('invest', 'c', '2026-12-11'),
      item('invest', 'd', '2026-12-12'),
      item('style', 'e', '2026-01-01'),
    ]);
    expect(list.map((i) => i.slug)).toEqual(['d', 'c', 'a', 'b', 'e']);
  });

  it('escapes XML and formats RFC 822 dates', () => {
    expect(escapeXml('A & B <c> "d" \'e\'\u0001')).toBe('A &amp; B &lt;c&gt; &quot;d&quot; &apos;e&apos;');
    expect(rfc822('2026-12-11')).toBe('Fri, 11 Dec 2026 00:00:00 GMT');
    expect(() => rfc822('2026-13-99')).toThrow();
  });

  it('builds RSS 2.0 with at most 100 items and absolute links', () => {
    const many = Array.from({ length: 120 }, (_, i) =>
      item(HUBS[i % 16]?.slug ?? 'tax', `p-${i}`, '2026-12-11'),
    );
    const xml = buildRssXml(many);
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"')).toBe(true);
    expect(xml).toContain(
      '<atom:link href="https://oriz.in/guides/rss.xml" rel="self" type="application/rss+xml"/>',
    );
    expect(xml.match(/<item>/g)).toHaveLength(FEED_LIMIT);
    expect(xml).toContain('<link>https://oriz.in/blog/invest/p-0/</link>');
  });

  it('uses validated canonical paths in RSS while preserving old snapshot links', () => {
    const canonical = {
      ...item('invest', 'ordinary', '2026-12-11'),
      category: 'gold-and-alternatives',
      canonicalPath: '/guides/invest/p2p/ordinary/',
    };
    const legacy = item('tax', 'p2p-lending-interest-tax', '2026-12-11');
    const xml = buildRssXml(assertFeedItems([canonical, legacy]));
    expect(xml).toContain('<link>https://oriz.in/guides/invest/p2p/ordinary/</link>');
    expect(xml).toContain('<guid isPermaLink="true">https://oriz.in/guides/invest/p2p/ordinary/</guid>');
    expect(xml).toContain('<link>https://oriz.in/blog/tax/p2p-lending-interest-tax/</link>');
    for (const canonicalPath of [
      'https://example.org/ordinary/', '//example.org/ordinary/',
      '/guides/invest/p2p/ordinary/?q=x', '/guides/invest/p2p/ordinary/#section',
      '/guides/invest/p2p/other/', '/blog/invest/../ordinary/',
    ]) {
      expect(() => assertFeedItems([{ ...canonical, canonicalPath }])).toThrow(/canonical path/i);
    }
    expect(() => assertFeedItems([{ ...canonical, category: 'other' }])).toThrow(/canonical path/i);
  });

  it('rejects bad snapshot rows', () => {
    expect(() => assertFeedItems([item('nope', 'a', '2026-12-11')])).toThrow(/unknown hub/);
    expect(() => assertFeedItems([item('tax', 'Bad Slug', '2026-12-11')])).toThrow(/bad slug/);
    expect(() => assertFeedItems([item('tax', 'a', '11-12-2026')])).toThrow(/bad date/);
    expect(() => assertFeedItems([{ ...item('tax', 'a', '2026-12-11'), type: 'x' }])).toThrow(/bad type/);
    expect(() => assertFeedItems([item('tax', 'a', '2026-12-11'), item('tax', 'a', '2026-12-11')])).toThrow(
      /duplicate/,
    );
  });

  it('counts real posts per hub and features the newest pillar', () => {
    const items = [
      item('tax', 'a', '2026-12-10', 'pillar'),
      item('tax', 'b', '2026-12-11'),
      item('tax', 'c', '2026-12-09', 'pillar'),
      item('invest', 'd', '2026-12-11'),
    ];
    const { total, hubs } = summarize(items);
    expect(total).toBe(4);
    expect(hubs).toHaveLength(16);
    expect(hubs.find((h) => h.slug === 'tax')?.count).toBe(3);
    expect(hubs.find((h) => h.slug === 'tax')?.featured?.slug).toBe('a');
    expect(hubs.find((h) => h.slug === 'invest')?.featured?.slug).toBe('d');
    expect(hubs.find((h) => h.slug === 'food')?.count).toBe(0);
    expect(pickFeatured([])).toBeUndefined();
  });
});

describe('feed builder', () => {
  it('turns YAML dates back into YYYY-MM-DD and falls back to tldr', () => {
    const row = toFeedItem(post('tax', 'x', { description: undefined, tldr: 'Short', type: 'pillar' }));
    expect(row).toMatchObject({
      published: '2026-12-11',
      updated: '2026-12-11',
      description: 'Short',
      type: 'pillar',
    });
    expect(() => toFeedItem(post('tax', 'x', { hub: 'invest' }))).toThrow(/frontmatter hub/);
  });

  it('derives routes from hub and taxonomy, not slug text', () => {
    const metadata = { category: 'gold-and-alternatives', subcategory: 'p2p-lending' };
    expect(toFeedItem(post('invest', 'ordinary', metadata)).canonicalPath).toBe('/guides/invest/p2p/ordinary/');
    expect(toFeedItem(post('invest', 'p2p-named', { ...metadata, subcategory: 'gold' })).canonicalPath)
      .toBe('/blog/invest/p2p-named/');
    expect(toFeedItem(post('tax', 'p2p-named', metadata)).canonicalPath).toBe('/blog/tax/p2p-named/');
  });

  it('filters against the canonical P2P sitemap URL', async () => {
    const metadata = { category: 'gold-and-alternatives', subcategory: 'p2p-lending' };
    const readPosts = (_root: string, hub: string) => hub === 'invest'
      ? [post('invest', 'ordinary', metadata), post('invest', 'draft', metadata), post('invest', 'p2p-named')]
      : [];
    const fetchImpl = sitemapFetch({ invest: [
      'https://oriz.in/guides/invest/p2p/ordinary/',
      'https://oriz.in/blog/invest/draft/',
      'https://oriz.in/blog/invest/p2p-named/',
    ] });
    const { items, report } = await buildFeed({ root: '.', fetchImpl, readPosts });
    expect(items.map((p) => p.slug)).toEqual(['ordinary', 'p2p-named']);
    expect(report.find((r) => r.hub === 'invest')?.notLive).toEqual(['draft']);
  });

  it('selects explicit and legacy guides, excluding drafts and blogs even offline', async () => {
    const readPosts = (_root: string, hub: string) => hub === 'tax' ? [
      post(hub, 'legacy'), post(hub, 'guide', { contentKind: 'guide' }),
      post(hub, 'blog', { contentKind: 'blog' }), post(hub, 'draft', { draft: true }),
      post(hub, 'draft-guide', { contentKind: 'guide', draft: true }),
    ] : [];
    const fetchImpl = sitemapFetch({ tax: [
      'https://oriz.in/blog/tax/legacy/', 'https://oriz.in/blog/tax/guide/',
      'https://oriz.in/blog/tax/blog/', 'https://oriz.in/blog/tax/draft/',
      'https://oriz.in/blog/tax/draft-guide/',
    ] });
    for (const live of [true, false]) {
      const options = { root: '.', live, fetchImpl, readPosts };
      expect((await selectGuidePosts(options)).posts.map((p) => p.data?.slug)).toEqual(['legacy', 'guide']);
      expect((await buildFeed(options)).items.map((p) => p.slug)).toEqual(['guide', 'legacy']);
    }
  });

  it('rejects invalid classification and draft metadata rather than guessing', async () => {
    for (const extra of [{ contentKind: 'article' }, { contentKind: null }, { draft: 'false' }]) {
      const readPosts = (_root: string, hub: string) => hub === 'tax' ? [post(hub, 'bad', extra)] : [];
      await expect(selectGuidePosts({ root: '.', live: false, readPosts })).rejects.toThrow(/invalid/);
    }
  });

  it('selects canonical P2P URLs independently of the feed snapshot', async () => {
    const metadata = { category: 'gold-and-alternatives', subcategory: 'p2p-lending', contentKind: 'guide' };
    const readPosts = (_root: string, hub: string) => hub === 'invest'
      ? [post(hub, 'live', metadata), post(hub, 'undeployed', metadata)] : [];
    const fetchImpl = sitemapFetch({ invest: [
      'https://oriz.in/guides/invest/p2p/live/', 'https://oriz.in/blog/invest/undeployed/',
    ] });
    const live = await selectGuidePosts({ root: '.', readPosts, fetchImpl });
    expect(live.posts.map((p) => p.data?.slug)).toEqual(['live']);
    expect(live.report.find((r) => r.hub === 'invest')?.notLive).toEqual(['undeployed']);
    const offline = await selectGuidePosts({ root: '.', live: false, readPosts });
    expect(offline.posts.map((p) => p.data?.slug)).toEqual(['live', 'undeployed']);
  });

  it('fails if any required content root cannot be read', async () => {
    const readPosts = (_root: string, hub: string) => {
      if (hub === 'tax') throw new Error('missing content root');
      return [];
    };
    await expect(selectGuidePosts({ root: '.', live: false, readPosts })).rejects.toThrow(/missing content root/);
  });

  it('reads post URLs from the hub sitemap with a mocked fetch', async () => {
    const fetchImpl = sitemapFetch({ tax: ['https://oriz.in/blog/tax/a/', 'https://oriz.in/blog/tax/'] });
    const urls = await liveUrls('tax', fetchImpl);
    expect(urls.has('https://oriz.in/blog/tax/a/')).toBe(true);
    expect(fetchImpl).toHaveBeenCalledWith('https://oriz.in/blog/tax/sitemap.xml', expect.anything());
    const failing = vi.fn(async () => new Response('', { status: 404 }));
    await expect(liveUrls('tax', failing)).rejects.toThrow(/404/);
  });

  it('keeps only posts the live sitemap lists', async () => {
    const readPosts = (_root: string, hub: string) =>
      hub === 'tax' ? [post('tax', 'live'), post('tax', 'draft')] : [];
    const fetchImpl = sitemapFetch({ tax: ['https://oriz.in/blog/tax/live/'] });
    const { items, report } = await buildFeed({ root: '.', fetchImpl, readPosts });
    expect(items.map((i) => i.slug)).toEqual(['live']);
    expect(report.find((r) => r.hub === 'tax')).toMatchObject({ posts: 2, kept: 1, notLive: ['draft'] });
    expect(fetchImpl).toHaveBeenCalledTimes(16);

    const offline = await buildFeed({ root: '.', live: false, readPosts });
    expect(offline.items).toHaveLength(2);
  });
});
