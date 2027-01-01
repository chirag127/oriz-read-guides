// Selects guides from canonical Markdown for both snapshots. Live mode additionally requires the canonical URL
// in the hub sitemap; offline mode is for local builds and does not establish publication.
import { assertFeedItems, type FeedItem } from '../../src/lib/feed.ts';
import { absoluteUrl, canonicalPostPath, HUBS, hubHref, postHref } from '../../src/lib/hubs.ts';
import { type PostFile, readHubPosts, text } from './hub-files.ts';

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

/** One snapshot row from a post's frontmatter. Throws on a hub mismatch or a missing slug. */
export function toFeedItem(post: PostFile): FeedItem {
  const where = `${post.hub}/${post.rel}`;
  const data = post.data;
  if (!data) throw new Error(`${where}: missing frontmatter`);
  const hub = text(data.hub);
  if (hub !== post.hub) throw new Error(`${where}: frontmatter hub "${hub}" is not "${post.hub}"`);
  const published = text(data.published);
  const type = text(data.type) === 'pillar' ? 'pillar' : 'supporting';
  const slug = text(data.slug);
  const canonicalPath = postHref(hub, slug, canonicalPostPath(hub, slug, text(data.category), text(data.subcategory)));
  return {
    hub,
    slug,
    canonicalPath,
    title: text(data.title),
    description: text(data.description) || text(data.tldr),
    category: text(data.category),
    type,
    published,
    updated: text(data.updated) || published,
  };
}

/** Post URLs in https://oriz.in/blog/<hub>/sitemap.xml. */
export async function liveUrls(hub: string, fetchImpl: FetchLike = fetch): Promise<Set<string>> {
  const url = absoluteUrl(`${hubHref(hub)}sitemap.xml`);
  const response = await fetchImpl(url, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`${url} returned ${response.status}`);
  const xml = await response.text();
  return new Set([...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map((m) => m[1] ?? ''));
}

export interface HubFeedReport {
  readonly hub: string;
  readonly posts: number;
  readonly kept: number;
  /** Posts in the repo that the live sitemap does not list yet. */
  readonly notLive: readonly string[];
}

export interface BuildFeedOptions {
  readonly root: string;
  /** Check each post against the hub's live sitemap (default true). */
  readonly live?: boolean;
  readonly fetchImpl?: FetchLike;
  readonly readPosts?: (root: string, hub: string) => PostFile[];
}

/** Missing contentKind is the legacy-guide convention, never a title or date inference. */
function isEligibleGuide(post: PostFile): boolean {
  const where = `${post.hub}/${post.rel}`;
  const data = post.data;
  if (!data) throw new Error(`${where}: missing frontmatter`);
  if (data.contentKind !== undefined && data.contentKind !== 'guide' && data.contentKind !== 'blog') {
    throw new Error(`${where}: invalid contentKind`);
  }
  if (data.draft !== undefined && typeof data.draft !== 'boolean') {
    throw new Error(`${where}: invalid draft`);
  }
  return data.contentKind !== 'blog' && data.draft !== true;
}

/** Select independently of either stored snapshot, checking canonical URLs in live mode. */
export async function selectGuidePosts(
  options: BuildFeedOptions,
): Promise<{ posts: PostFile[]; report: HubFeedReport[] }> {
  const { root, live = true, fetchImpl = fetch, readPosts = readHubPosts } = options;
  // Read all roots before network access or output, so missing checkouts cannot produce a partial snapshot.
  const sources = HUBS.map(({ slug: hub }) => ({ hub, posts: readPosts(root, hub).filter(isEligibleGuide) }));
  const selected: PostFile[] = [];
  const report: HubFeedReport[] = [];
  for (const { hub, posts } of sources) {
    const urls = live ? await liveUrls(hub, fetchImpl) : null;
    const notLive: string[] = [];
    let kept = 0;
    for (const post of posts) {
      const data = post.data!;
      const slug = text(data.slug);
      if (text(data.hub) !== hub) throw new Error(`${hub}/${post.rel}: frontmatter hub mismatch`);
      const path = postHref(hub, slug, canonicalPostPath(hub, slug, text(data.category), text(data.subcategory)));
      if (urls && !urls.has(absoluteUrl(path))) {
        notLive.push(slug);
      } else {
        selected.push(post);
        kept++;
      }
    }
    report.push({ hub, posts: posts.length, kept, notLive });
  }
  return { posts: selected, report };
}

export async function buildFeed(
  options: BuildFeedOptions,
): Promise<{ items: FeedItem[]; report: HubFeedReport[] }> {
  const { posts, report } = await selectGuidePosts(options);
  const items = posts.map(toFeedItem);
  items.sort((a, b) => a.hub.localeCompare(b.hub) || a.slug.localeCompare(b.slug));
  return { items: assertFeedItems(items), report };
}

export function serializeFeed(items: readonly FeedItem[]): string {
  return `${JSON.stringify(items, null, 2)}\n`;
}
