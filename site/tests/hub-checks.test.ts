import { describe, expect, it } from 'vitest';
import {
  checkDuplicateSlugs,
  checkFrontmatter,
  checkLink,
  checkRelativeLinks,
  checkToolLinks,
  internalLinks,
  toolLinks,
  toolSlugsFromRoutes,
} from '../scripts/lib/hub-checks.ts';
import {
  migrationItems,
  readFrontmatter,
  type Taxonomy,
  taxonomyFromModule,
} from '../scripts/lib/hub-files.ts';
import { hubMigration, reportMarkdown } from '../scripts/lib/migration.ts';
import { EMPTY_MIGRATION, isTemplateFile, retarget, validateNewSlug } from '../scripts/lib/new-hub.ts';

const FM = `---
title: "A title"
description: "A description"
slug: good-post
hub: tax
category: income-tax
subcategory: slabs
tags: [a]
type: pillar
tldr: Short
author: Someone
published: 2026-12-11
updated: 2026-12-11
lastChecked: 2026-12-11
ymyl: true
sensitive: false
sources:
  - https://incometaxindia.gov.in/
---
Body`;

const taxonomy: Taxonomy = new Map([['income-tax', new Set(['slabs'])]]);
const post = (rel: string, source = FM, hub = 'tax') => ({
  hub,
  rel,
  data: readFrontmatter(source),
  body: source.split('---').slice(2).join('---'),
});

describe('frontmatter', () => {
  it('accepts a valid post in the right folder', () => {
    expect(checkFrontmatter(post('income-tax/slabs/good-post.md'), taxonomy)).toEqual([]);
  });

  it('reports a wrong folder, unknown taxonomy, bad fields and missing fields', () => {
    const bad = FM.replace('subcategory: slabs', 'subcategory: nope')
      .replace('type: pillar', 'type: guide')
      .replace('published: 2026-12-11', 'published: 11-12-2026')
      .replace('author: Someone\n', '');
    const rules = checkFrontmatter(post('income-tax/slabs/good-post.mdx', bad), taxonomy).map(
      (p) => p.message,
    );
    expect(rules).toContain('missing "author"');
    expect(rules).toContain('type must be pillar or supporting, not "guide"');
    expect(rules).toContain('published must be YYYY-MM-DD, not "11-12-2026"');
    expect(rules).toContain('file should be content/income-tax/nope/good-post.md');
    expect(rules).toContain('unknown subcategory "nope" in "income-tax"');
    expect(checkFrontmatter({ hub: 'tax', rel: 'x.mdx', data: null, body: '' }, null)[0]?.rule).toBe(
      'frontmatter',
    );
  });
});

describe('slugs and links', () => {
  it('finds duplicate slugs inside a hub and across hubs', () => {
    const a = post('income-tax/slabs/good-post.mdx');
    const rules = checkDuplicateSlugs([
      a,
      a,
      post('x/y/good-post.mdx', FM.replace('hub: tax', 'hub: invest'), 'invest'),
    ]);
    expect(rules.filter((p) => p.rule === 'duplicate-slug')).toHaveLength(2);
    expect(rules.filter((p) => p.rule === 'cross-hub-slug')).toHaveLength(3);
  });

  it('reads markdown, href and absolute oriz.in links', () => {
    expect(
      internalLinks(
        '[a](/blog/tax/x/) <a href="/money/emi/"> [b](https://oriz.in/blog/) [c](https://x.com/)',
      ),
    ).toEqual(['/blog/tax/x/', '/money/emi/', '/blog/']);
  });

  it('checks relative Markdown targets against article paths', () => {
    const source = { ...post('income-tax/slabs/good-post.md'), body: '[valid](../other/a.md#part) [bad](../other/missing.md)' };
    expect(checkRelativeLinks(source, new Set(['income-tax/other/a.md']))).toEqual([
      { hub: 'tax', file: 'income-tax/slabs/good-post.md', rule: 'link', message: '../other/missing.md: no Markdown article at income-tax/other/missing.md' },
    ]);
    const code = { ...source, body: '`[example](missing.md)`\n\n```md\n[example](missing.md)\n```' };
    expect(checkRelativeLinks(code, new Set())).toEqual([]);
  });

  it('checks links against posts and taxonomies of every hub', () => {
    const slugs = new Map([
      ['tax', new Set(['income-tax-guide'])],
      ['invest', new Set(['sip-guide'])],
    ]);
    const tax = new Map<string, Taxonomy | null>([['tax', taxonomy]]);
    expect(checkLink('/blog/tax/income-tax-guide/', 'invest', slugs, tax).ok).toBe(true);
    expect(checkLink('/blog/tax/income-tax/slabs/', 'invest', slugs, tax).ok).toBe(true);
    expect(checkLink('/blog/tax/', 'invest', slugs, tax).ok).toBe(true);
    expect(checkLink('/blog/income-tax-guide/#a', 'tax', slugs, tax).ok).toBe(true);
    expect(checkLink('/income-tax-guide/', 'tax', slugs, tax).ok).toBe(true);
    expect(checkLink('/money/emi/', 'tax', slugs, tax).ok).toBe(true);
    expect(checkLink('/blog/tax/missing/', 'invest', slugs, tax)).toMatchObject({ ok: false });
    expect(checkLink('/blog/sip-guide/', 'tax', slugs, tax)).toEqual({
      ok: false,
      reason: 'flat link to a invest post; use /blog/invest/sip-guide/',
    });
    expect(checkLink('/not-a-post/', 'tax', slugs, tax)).toMatchObject({ ok: false });
  });
});

describe('tool links', () => {
  it('parses ToolLink tags and checks them against app routes', () => {
    expect(toolLinks('<ToolLink app="money" tool="emi" label="x" />')).toEqual([
      { app: 'money', tool: 'emi' },
    ]);
    const tools = new Map([
      ['money', toolSlugsFromRoutes(['app/[slug]/page.tsx', 'app/glossary/page.tsx'], ['emi'])],
      ['documents', toolSlugsFromRoutes(['app/pdf/merge/page.tsx', 'app/invoice/page.tsx'])],
    ]);
    expect([...(tools.get('documents') ?? [])].sort()).toEqual(['invoice', 'merge']);
    const body =
      '<ToolLink app="money" tool="emi" /><ToolLink app="money" tool="nope" /><ToolLink app="zzz" tool="a" /><ToolLink app="data" tool="mandi" /><ToolLink app="text" tool="any" />';
    const found = checkToolLinks([{ hub: 'tax', rel: 'a.mdx', data: null, body }], tools).map(
      (p) => p.message,
    );
    expect(found).toEqual(['money has no tool "nope"', 'unknown app "zzz" (tool "a")']);
  });
});

describe('hub files', () => {
  it('reads both migration.json shapes', () => {
    expect(migrationItems([{ status: 'merged' }])).toHaveLength(1);
    expect(migrationItems({ items: [{ status: 'merged' }] })).toHaveLength(1);
    expect(() => migrationItems({})).toThrow();
  });

  it('finds the taxonomy array whether categories use slug or id', () => {
    const viaSlug = taxonomyFromModule({
      HUB: { x: 1 },
      CATEGORIES: [{ slug: 'a', subcategories: [{ slug: 'b' }] }],
    });
    const viaId = taxonomyFromModule({ CATEGORIES: [{ id: 'a', subcategories: [{ id: 'b' }, 'c'] }] });
    expect([...(viaSlug?.get('a') ?? [])]).toEqual(['b']);
    expect([...(viaId?.get('a') ?? [])]).toEqual(['b', 'c']);
    expect(taxonomyFromModule({ x: [] })).toBeNull();
  });
});

describe('migration report', () => {
  it('counts statuses and URL kinds and lists missing targets', () => {
    const row = hubMigration(
      'tax',
      [
        { status: 'migrated', new_slug: 'a', old_url_guess: 'https://oriz.in/x/' },
        { status: 'merged', new_slug: 'gone', old_url_guess: 'https://chirag127.github.io/y/' },
        { status: 'pending', new_slug: 'later', old_url_guess: '' },
        { status: 'merged', new_slug: 'elsewhere', owner_hub: 'leisure' },
        { status: 'merged', new_slug: 'nowhere', hub: 'leisure' },
      ],
      new Map([
        ['tax', new Set(['a'])],
        ['leisure', new Set(['elsewhere'])],
      ]),
    );
    expect(row).toMatchObject({
      total: 5,
      onZone: 1,
      offZone: 1,
      noUrl: 3,
      missingTargets: ['gone', 'leisure/nowhere'],
    });
    expect(row.byStatus).toEqual({ migrated: 1, merged: 3, pending: 1 });
    const md = reportMarkdown([row]);
    expect(md).toContain('| tax | 5 | 1 | 3 | 1 | 0 | 0 | 1 | 1 | 3 | 2 |');
    expect(md).toContain('- tax: `gone`');
  });
});

describe('new hub template', () => {
  it('skips content and hub-only files and retargets names and paths', () => {
    expect(isTemplateFile('content/a/b/c.md')).toBe(false);
    expect(isTemplateFile('migration.json')).toBe(false);
    expect(isTemplateFile('lib/site.ts')).toBe(true);
    expect(
      retarget("name: 'oriz-blog-tech', basePath: '/blog/tech', hub: z.literal('tech')", 'tech', 'pets'),
    ).toBe("name: 'oriz-blog-pets', basePath: '/blog/pets', hub: z.literal('pets')");
    expect(retarget('{"topic": "tech", "repo": "oriz-read-guides-tech"}', 'tech', 'pets'))
      .toBe('{"topic": "pets", "repo": "oriz-read-guides-pets"}');
    expect(validateNewSlug('tax', ['tax'])).toMatch(/already/);
    expect(validateNewSlug('Bad', [])).toMatch(/not a lowercase/);
    expect(validateNewSlug('pets', ['tax'])).toBeNull();
    expect(JSON.parse(EMPTY_MIGRATION('pets', '2026-12-11'))).toMatchObject({ hub: 'pets', items: [] });
  });
});
