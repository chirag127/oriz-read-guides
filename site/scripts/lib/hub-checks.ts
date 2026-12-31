// Cross-hub checks: frontmatter, taxonomy placement, duplicate slugs, links between hubs and ToolLink targets.
// Pure functions over data the caller reads (scripts/check-hubs.ts), so tests need no hub checkouts.
import { posix } from 'node:path';
import { HUB_SLUGS, isHubSlug, SLUG_PATTERN } from '../../src/lib/hubs.ts';
import { type PostFile, type Taxonomy, text } from './hub-files.ts';
import { proseLines } from '../md/oriz-md.mjs';

export interface Problem {
  readonly hub: string;
  readonly file: string;
  readonly rule: string;
  readonly message: string;
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
export const REQUIRED_FIELDS = [
  'title',
  'description',
  'slug',
  'hub',
  'category',
  'subcategory',
  'tags',
  'type',
  'tldr',
  'author',
  'published',
  'updated',
  'lastChecked',
  'ymyl',
  'sensitive',
  'sources',
] as const;

/** Frontmatter contract shared by every hub (each hub's own lib/schema.ts checks the same fields). */
export function checkFrontmatter(post: PostFile, taxonomy: Taxonomy | null): Problem[] {
  const out: Problem[] = [];
  const add = (rule: string, message: string) => out.push({ hub: post.hub, file: post.rel, rule, message });
  const data = post.data;
  if (!data) {
    add('frontmatter', 'missing YAML frontmatter');
    return out;
  }
  for (const field of REQUIRED_FIELDS) {
    if (data[field] === undefined || data[field] === null || data[field] === '') {
      add('frontmatter', `missing "${field}"`);
    }
  }
  const slug = text(data.slug);
  const category = text(data.category);
  const subcategory = text(data.subcategory);
  if (text(data.hub) && text(data.hub) !== post.hub) add('frontmatter', `hub is "${text(data.hub)}"`);
  if (slug && !SLUG_PATTERN.test(slug)) add('frontmatter', `bad slug "${slug}"`);
  if (data.type !== undefined && !['pillar', 'supporting'].includes(text(data.type))) {
    add('frontmatter', `type must be pillar or supporting, not "${text(data.type)}"`);
  }
  for (const field of ['published', 'updated', 'lastChecked'] as const) {
    const value = text(data[field]);
    if (value && !DATE.test(value)) add('frontmatter', `${field} must be YYYY-MM-DD, not "${value}"`);
  }
  if (data.ymyl !== undefined && typeof data.ymyl !== 'boolean')
    add('frontmatter', 'ymyl must be true or false');
  if (data.sensitive !== undefined && typeof data.sensitive !== 'boolean') {
    add('frontmatter', 'sensitive must be true or false');
  }
  if (data.tags !== undefined && (!Array.isArray(data.tags) || data.tags.length === 0)) {
    add('frontmatter', 'tags must be a non-empty list');
  }
  if (data.sources !== undefined) {
    const sources = Array.isArray(data.sources) ? data.sources : [];
    if (sources.length === 0) add('frontmatter', 'sources must be a non-empty list');
    for (const source of sources) {
      if (typeof source !== 'string' || !/^https?:\/\//.test(source)) {
        add('frontmatter', `source is not a URL: ${String(source)}`);
      }
    }
  }
  const expected = `${category}/${subcategory}/${slug}.md`;
  if (slug && category && subcategory && post.rel !== expected) {
    add('placement', `file should be content/${expected}`);
  }
  if (taxonomy && category) {
    const subs = taxonomy.get(category);
    if (!subs) add('taxonomy', `unknown category "${category}"`);
    else if (subcategory && !subs.has(subcategory)) {
      add('taxonomy', `unknown subcategory "${subcategory}" in "${category}"`);
    }
  }
  return out;
}

/** The same slug twice in one hub breaks a page; across hubs it splits search traffic, so both are reported. */
export function checkDuplicateSlugs(posts: readonly PostFile[]): Problem[] {
  const byHub = new Map<string, PostFile[]>();
  const byAll = new Map<string, PostFile[]>();
  for (const post of posts) {
    const slug = text(post.data?.slug);
    if (!slug) continue;
    const hubKey = `${post.hub}/${slug}`;
    byHub.set(hubKey, [...(byHub.get(hubKey) ?? []), post]);
    byAll.set(slug, [...(byAll.get(slug) ?? []), post]);
  }
  const out: Problem[] = [];
  for (const [key, list] of byHub) {
    if (list.length < 2) continue;
    for (const post of list) {
      out.push({
        hub: post.hub,
        file: post.rel,
        rule: 'duplicate-slug',
        message: `slug ${key} is used ${list.length} times`,
      });
    }
  }
  for (const [slug, list] of byAll) {
    const hubs = [...new Set(list.map((p) => p.hub))];
    if (hubs.length < 2) continue;
    for (const post of list) {
      out.push({
        hub: post.hub,
        file: post.rel,
        rule: 'cross-hub-slug',
        message: `slug "${slug}" also exists in ${hubs.filter((h) => h !== post.hub).join(', ')}`,
      });
    }
  }
  return out;
}

/** Markdown links `[text](/path)` and `href="/path"` attributes that point at oriz.in paths. */
export function internalLinks(body: string): string[] {
  const links: string[] = [];
  for (const m of body.matchAll(/\]\((\/[^)\s]*)(?:\s+"[^"]*")?\)/g)) links.push(m[1] ?? '');
  for (const m of body.matchAll(/href=["'](\/[^"']*)["']/g)) links.push(m[1] ?? '');
  for (const m of body.matchAll(/\]\(https:\/\/oriz\.in(\/[^)\s]*)\)/g)) links.push(m[1] ?? '');
  return links.filter(Boolean);
}

/** Resolve local Markdown links relative to the source article, including links with fragments. */
export function checkRelativeLinks(post: PostFile, files: ReadonlySet<string>): Problem[] {
  const problems: Problem[] = [];
  const pattern = /\]\((?![a-z][a-z0-9+.-]*:|\/|#)([^)\s]+?\.md)(?:[?#][^)\s]*)?\)/gi;
  for (const line of proseLines(post.body)) {
    for (const match of line.matchAll(pattern)) {
      const href = match[1] ?? '';
      const target = posix.normalize(posix.join(posix.dirname(post.rel), href));
      if (!files.has(target)) {
        problems.push({ hub: post.hub, file: post.rel, rule: 'link', message: `${href}: no Markdown article at ${target}` });
      }
    }
  }
  return problems;
}

export type LinkVerdict = { readonly ok: true } | { readonly ok: false; readonly reason: string };

/**
 * Checks one internal link. Accepted forms:
 * - `/blog/<hub>/<slug>/`, `/blog/<hub>/<category>/` and `/blog/<hub>/<category>/<sub>/`: the post or listing must exist
 * - `/blog/<hub>/` and `/blog/`: always fine
 * - `/blog/<slug>/` and `/<slug>/`: flat post links that each hub rewrites to its own base path, so the slug must
 *   be a post in the same hub
 * - other root paths (`/money/emi/`, `/data/...`) are outside the blog and left to the ToolLink and app checks
 */
export function checkLink(
  href: string,
  hub: string,
  slugsByHub: ReadonlyMap<string, ReadonlySet<string>>,
  taxonomies: ReadonlyMap<string, Taxonomy | null>,
): LinkVerdict {
  const path = (href.split(/[?#]/, 1)[0] ?? '').replace(/\/+$/, '');
  const parts = path.split('/').filter(Boolean);
  if (parts[0] !== 'blog') {
    if (parts.length === 1 && slugsByHub.get(hub)?.has(parts[0] ?? '')) return { ok: true };
    if (parts.length === 1 && !looksLikeRootSection(parts[0] ?? '')) {
      return { ok: false, reason: `"/${parts[0]}/" is not a post in ${hub}` };
    }
    return { ok: true };
  }
  if (parts.length === 1) return { ok: true };
  const second = parts[1] ?? '';
  if (!isHubSlug(second)) {
    if (parts.length === 2 && slugsByHub.get(hub)?.has(second)) return { ok: true };
    const owners = HUB_SLUGS.filter((h) => slugsByHub.get(h)?.has(second));
    if (parts.length === 2 && owners.length > 0) {
      return {
        ok: false,
        reason: `flat link to a ${owners.join('/')} post; use /blog/${owners[0]}/${second}/`,
      };
    }
    return { ok: false, reason: `no hub or ${hub} post "${second}"` };
  }
  if (parts.length === 2) return { ok: true };
  const target = second;
  const third = parts[2] ?? '';
  const taxonomy = taxonomies.get(target);
  if (parts.length === 3) {
    if (slugsByHub.get(target)?.has(third)) return { ok: true };
    if (taxonomy?.has(third) || ['glossary', 'posts', 'page'].includes(third)) return { ok: true };
    return { ok: false, reason: `no post or category "${third}" in ${target}` };
  }
  if (parts.length === 4 && taxonomy?.get(third)?.has(parts[3] ?? '')) return { ok: true };
  if (parts[3] === 'page' || parts[2] === 'page') return { ok: true };
  return { ok: false, reason: `no page ${path}/ in ${target}` };
}

/** Root sections served by oriz-in or a tool app, so a one-segment link there is not a post link. */
const ROOT_SECTIONS = new Set([
  'tools',
  'data',
  'settings',
  'help',
  'about',
  'privacy',
  'terms',
  'legal',
  'support',
  'contact',
  'pdf',
  'invoice',
  'resume',
  'images',
  'text',
  'dev-tools',
  'money',
  'markets',
  'cards',
  'learning',
  'design',
  'play',
]);

function looksLikeRootSection(segment: string): boolean {
  return ROOT_SECTIONS.has(segment);
}

/** `<ToolLink app="x" tool="y" ... />` pairs in a post body. */
export function toolLinks(body: string): { app: string; tool: string }[] {
  const out: { app: string; tool: string }[] = [];
  for (const m of body.matchAll(/<ToolLink\b([^>]*)\/?>/g)) {
    const attrs = m[1] ?? '';
    const app = /\bapp=["']([^"']+)["']/.exec(attrs)?.[1];
    const tool = /\btool=["']([^"']+)["']/.exec(attrs)?.[1];
    if (app && tool) out.push({ app, tool });
  }
  return out;
}

/** App name in `<ToolLink app>` to its oriz-apps checkout folder. `data` is the oriz.in /data/ section. */
export const TOOL_APP_REPOS: Readonly<Record<string, string>> = {
  documents: 'oriz-documents',
  images: 'oriz-images',
  text: 'oriz-text',
  'dev-tools': 'oriz-dev-tools',
  money: 'oriz-money',
  markets: 'oriz-markets',
  cards: 'oriz-cards',
  learning: 'oriz-learning',
  design: 'oriz-design',
  play: 'oriz-play',
};

/**
 * Checks ToolLinks against the tool slugs each app ships. `tools` maps app name to its tool slugs; an app missing
 * from the map was not checked out and is reported once as skipped by the caller, not here.
 */
export function checkToolLinks(
  posts: readonly PostFile[],
  tools: ReadonlyMap<string, ReadonlySet<string>>,
): Problem[] {
  const out: Problem[] = [];
  for (const post of posts) {
    for (const { app, tool } of toolLinks(post.body)) {
      if (app === 'data') continue;
      if (!(app in TOOL_APP_REPOS)) {
        out.push({
          hub: post.hub,
          file: post.rel,
          rule: 'tool-link',
          message: `unknown app "${app}" (tool "${tool}")`,
        });
        continue;
      }
      const known = tools.get(app);
      if (known && !known.has(tool)) {
        out.push({
          hub: post.hub,
          file: post.rel,
          rule: 'tool-link',
          message: `${app} has no tool "${tool}"`,
        });
      }
    }
  }
  return out;
}

/**
 * Tool slugs of an app from its `app/` routes: `app/<tool>/page.tsx` (and `app/pdf/<tool>/page.tsx` for documents).
 * Dynamic `[slug]` routes add the slugs passed in `dynamic`.
 */
export function toolSlugsFromRoutes(routes: readonly string[], dynamic: readonly string[] = []): Set<string> {
  const slugs = new Set<string>(dynamic);
  for (const route of routes) {
    const m = /^app\/(?:pdf\/)?([a-z0-9-]+)\/page\.tsx$/.exec(route);
    if (m?.[1]) slugs.add(m[1]);
  }
  return slugs;
}
