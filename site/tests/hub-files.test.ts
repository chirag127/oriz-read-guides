import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { postHref } from '../src/lib/hubs.ts';
import { toGuide } from '../scripts/lib/guide-builder.ts';
import { hubDir, hubSiteDir, loadTaxonomy, readHubPosts, readMigration } from '../scripts/lib/hub-files.ts';

const roots: string[] = [];
function fixture(): string {
  const repo = mkdtempSync(join(tmpdir(), 'guides-hubs-'));
  roots.push(repo);
  const root = join(repo, 'site');
  mkdirSync(root);
  return root;
}
function put(file: string, contents: string): void {
  mkdirSync(join(file, '..'), { recursive: true });
  writeFileSync(file, contents);
}
function article(hub: string, slug: string): string {
  return `---\ntitle: Guide\nslug: ${slug}\nhub: ${hub}\ncategory: topic\ntype: supporting\nupdated: 2026-12-11\n---\n\n## In short\n\nA useful article.\n`;
}
afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('hub checkout discovery', () => {
  it('reads nested canonical Markdown in a single-site hub, ignoring README and MDX twins', () => {
    const root = fixture();
    const content = join(root, '..', 'subs', 'oriz-read-guides-banking', 'site', 'content');
    put(join(content, 'README.md'), 'generated index');
    put(join(content, 'topic', 'sub', 'guide.md'), article('banking', 'guide'));
    put(join(content, 'topic', 'sub', 'guide.mdx'), article('banking', 'guide'));
    put(join(content, 'topic', 'sub', 'README.md'), 'generated index');
    const posts = readHubPosts(root, 'banking');
    expect(posts).toHaveLength(1);
    expect(posts[0]).toMatchObject({ hub: 'banking', rel: 'topic/sub/guide.md', data: { slug: 'guide' } });
    expect(posts[0]?.body).toContain('A useful article.');
    expect(toGuide(posts[0]!, false).id).toBe('banking/guide');
    expect(postHref('banking', 'guide')).toBe('/blog/banking/guide/');
  });

  it('resolves split sibling hubs to their site roots and preserves their IDs', () => {
    const root = fixture();
    for (const hub of ['invest', 'tax']) {
      put(join(root, '..', 'subs', 'oriz-read-guides-invest', 'site', hub, 'content', 'a', 'b', 'guide.md'), article(hub, 'guide'));
    }
    expect(hubDir(root, 'tax')).toBe(join(root, '..', 'subs', 'oriz-read-guides-invest'));
    expect(hubSiteDir(root, 'tax')).toBe(join(root, '..', 'subs', 'oriz-read-guides-invest', 'site', 'tax'));
    expect(readHubPosts(root, 'tax')[0]?.hub).toBe('tax');
    expect(toGuide(readHubPosts(root, 'tax')[0]!, true).id).toBe('tax/guide');
    expect(postHref('tax', 'guide')).toBe('/blog/tax/guide/');
  });

  it('rejects duplicate IDs and missing checkout or required content', async () => {
    const root = fixture();
    expect(() => readHubPosts(root, 'tech')).toThrow(/Missing hub checkout or site directory/);
    expect(() => readMigration(root, 'tech')).toThrow(/Missing hub checkout or site directory/);
    await expect(loadTaxonomy(root, 'tech')).rejects.toThrow(/Missing hub checkout or site directory/);
    const site = join(root, '..', 'subs', 'oriz-read-guides-tech', 'site', 'tech');
    mkdirSync(site, { recursive: true });
    expect(() => readHubPosts(root, 'tech')).toThrow(/Missing required content directory/);
    expect(() => readMigration(root, 'tech')).toThrow(/Missing required content directory/);
    put(join(site, 'content', 'one', 'guide.md'), article('tech', 'guide'));
    put(join(site, 'content', 'two', 'guide.md'), article('tech', 'guide'));
    expect(() => readHubPosts(root, 'tech')).toThrow(/Duplicate guide ID tech\/guide/);
  });

  it('does not traverse linked content directories', () => {
    const root = fixture();
    const site = join(root, '..', 'subs', 'oriz-read-guides-banking', 'site');
    const outside = join(root, '..', 'outside');
    put(join(outside, 'linked.md'), article('banking', 'linked'));
    put(join(site, 'content', 'own.md'), article('banking', 'own'));
    symlinkSync(outside, join(site, 'content', 'linked'), process.platform === 'win32' ? 'junction' : 'dir');
    expect(readHubPosts(root, 'banking').map((p) => p.rel)).toEqual(['own.md']);
  });

  it('reads migration and both taxonomy locations from the site, not the repository', async () => {
    const root = fixture();
    const banking = join(root, '..', 'subs', 'oriz-read-guides-banking', 'site');
    const tech = join(root, '..', 'subs', 'oriz-read-guides-tech', 'site', 'tech');
    for (const site of [banking, tech]) mkdirSync(join(site, 'content'), { recursive: true });
    put(join(banking, 'migration.json'), JSON.stringify({ items: [{ new_slug: 'bank-guide' }] }));
    put(join(tech, 'migration.json'), JSON.stringify([{ new_slug: 'tech-guide' }]));
    put(join(banking, 'src', 'lib', 'taxonomy.ts'), "export const categories = [{ slug: 'bank', subcategories: ['accounts'] }];\n");
    put(join(tech, 'lib', 'taxonomy.ts'), "export const categories = [{ id: 'tech', subcategories: [{ id: 'devices' }] }];\n");
    expect(readMigration(root, 'banking')).toEqual([{ new_slug: 'bank-guide' }]);
    expect(readMigration(root, 'tech')).toEqual([{ new_slug: 'tech-guide' }]);
    expect((await loadTaxonomy(root, 'banking'))?.get('bank')).toEqual(new Set(['accounts']));
    expect((await loadTaxonomy(root, 'tech'))?.get('tech')).toEqual(new Set(['devices']));
    const learn = join(root, '..', 'subs', 'oriz-read-guides-learn', 'site');
    mkdirSync(join(learn, 'content'), { recursive: true });
    expect(() => readMigration(root, 'learn')).toThrow(/Missing required migration list/);
    expect(await loadTaxonomy(root, 'learn')).toBeNull();
    const livestock = join(root, '..', 'subs', 'oriz-read-guides-livestock', 'site');
    mkdirSync(join(livestock, 'content'), { recursive: true });
    expect(readMigration(root, 'livestock')).toEqual([]);
  });
});
