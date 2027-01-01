// Plans a new hub folder from an existing hub's layout, without its posts, migration list or hub notes.
import { SLUG_PATTERN } from '../../src/lib/hubs.ts';

/** Paths from the template hub that are never copied (posts, migration state, hub-only notes, test output). */
export function isTemplateFile(rel: string): boolean {
  if (rel.startsWith('content/')) return false;
  if (rel === 'migration.json' || rel === 'okf/decisions.md') return false;
  if (rel.startsWith('tests/e2e/') || rel.startsWith('public/og/')) return false;
  return true;
}

/** Text files get the hub name replaced; tarballs and images are copied as bytes. */
export function isTextFile(rel: string): boolean {
  return (
    /\.(ts|tsx|mjs|js|json|jsonc|md|mdx|css|yml|yaml|txt|svg)$/.test(rel) ||
    rel.endsWith('_headers') ||
    rel === '.gitignore' ||
    rel === 'LICENSE'
  );
}

/** Replaces the template hub slug in repo names, base paths and the frontmatter hub literal. */
export function retarget(source: string, from: string, to: string): string {
  return source
    .replaceAll(`oriz-read-guides-${from}`, `oriz-read-guides-${to}`)
    .replaceAll(`oriz-blog-${from}`, `oriz-blog-${to}`)
    .replaceAll(`/blog/${from}`, `/blog/${to}`)
    .replaceAll(`z.literal('${from}')`, `z.literal('${to}')`)
    .replaceAll(`hub: '${from}'`, `hub: '${to}'`)
    .replaceAll(`"topic": "${from}"`, `"topic": "${to}"`);
}

export function validateNewSlug(slug: string, existing: readonly string[]): string | null {
  if (!SLUG_PATTERN.test(slug)) return `"${slug}" is not a lowercase slug`;
  if (existing.includes(slug)) return `"${slug}" is already a hub`;
  return null;
}

export const EMPTY_MIGRATION = (hub: string, date: string): string =>
  `${JSON.stringify({ hub, generated: date, counts: { migrated: 0, merged: 0, pending: 0 }, items: [] }, null, 2)}\n`;
