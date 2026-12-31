// Cross-hub checks over every hub checkout: frontmatter, taxonomy placement, duplicate slugs, links between
// hubs and ToolLink targets.
// Usage: node scripts/check-hubs.ts [--all] [--strict]
//   --all     print every problem (default: the first 25 per rule)
//   --strict  warnings (cross-hub slugs, tool links) also fail
// Errors always fail: frontmatter, placement, taxonomy, duplicate-slug, link.
// ToolLink targets come from the app checkouts in $ORIZ_APPS_DIR (default ../apps/apps: the apps/ submodule next to guides/ in oriz-root); an app that is
// not checked out is skipped and named in the output.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { HUBS } from '../src/lib/hubs.ts';
import {
  checkDuplicateSlugs,
  checkFrontmatter,
  checkLink,
  checkRelativeLinks,
  checkToolLinks,
  internalLinks,
  type Problem,
  TOOL_APP_REPOS,
  toolSlugsFromRoutes,
} from './lib/hub-checks.ts';
import { loadTaxonomy, type PostFile, readHubPosts, type Taxonomy, text } from './lib/hub-files.ts';

const args = new Set(process.argv.slice(2));
const root = process.cwd();
const appsDir = resolve(process.env.ORIZ_APPS_DIR ?? join(root, '..', 'apps', 'apps'));
const ERROR_RULES = new Set(['frontmatter', 'placement', 'taxonomy', 'duplicate-slug', 'link']);

const posts: PostFile[] = [];
const taxonomies = new Map<string, Taxonomy | null>();
const problems: Problem[] = [];
for (const { slug } of HUBS) {
  posts.push(...readHubPosts(root, slug));
  try {
    taxonomies.set(slug, await loadTaxonomy(root, slug));
  } catch (error) {
    taxonomies.set(slug, null);
    problems.push({
      hub: slug,
      file: 'lib/taxonomy.ts',
      rule: 'taxonomy',
      message: `cannot load: ${error instanceof Error ? error.message : String(error)}`,
    });
  }
  if (!taxonomies.get(slug)) {
    problems.push({
      hub: slug,
      file: 'lib/taxonomy.ts',
      rule: 'taxonomy',
      message: 'no category list found',
    });
  }
}

const slugsByHub = new Map<string, Set<string>>();
const filesByHub = new Map<string, Set<string>>();
for (const post of posts) {
  const set = slugsByHub.get(post.hub) ?? new Set<string>();
  set.add(text(post.data?.slug));
  slugsByHub.set(post.hub, set);
  const files = filesByHub.get(post.hub) ?? new Set<string>();
  files.add(post.rel);
  filesByHub.set(post.hub, files);
}

for (const post of posts) {
  problems.push(...checkFrontmatter(post, taxonomies.get(post.hub) ?? null));
  problems.push(...checkRelativeLinks(post, filesByHub.get(post.hub) ?? new Set()));
  for (const href of internalLinks(post.body)) {
    const verdict = checkLink(href, post.hub, slugsByHub, taxonomies);
    if (!verdict.ok)
      problems.push({ hub: post.hub, file: post.rel, rule: 'link', message: `${href}: ${verdict.reason}` });
  }
}
problems.push(...checkDuplicateSlugs(posts));

function moneyOrder(dir: string): string[] {
  const file = join(dir, 'lib', 'tools.ts');
  if (!existsSync(file)) return [];
  const block = /const ORDER[^=]*=\s*\[([\s\S]*?)\]/.exec(readFileSync(file, 'utf8'))?.[1] ?? '';
  return [...block.matchAll(/'([a-z0-9-]+)'/g)].map((m) => m[1] ?? '');
}

const tools = new Map<string, Set<string>>();
const skippedApps: string[] = [];
for (const [app, repo] of Object.entries(TOOL_APP_REPOS)) {
  const dir = join(appsDir, repo);
  if (!existsSync(join(dir, 'app'))) {
    skippedApps.push(app);
    continue;
  }
  const routes = execFileSync('git', ['-C', dir, 'ls-files', 'app'], { encoding: 'utf8' }).split(/\r?\n/);
  tools.set(app, toolSlugsFromRoutes(routes, app === 'money' ? moneyOrder(dir) : []));
}
problems.push(...checkToolLinks(posts, tools));

const byRule = new Map<string, Problem[]>();
for (const p of problems) byRule.set(p.rule, [...(byRule.get(p.rule) ?? []), p]);
const limit = args.has('--all') ? Number.POSITIVE_INFINITY : 25;
for (const [rule, list] of [...byRule].sort(([a], [b]) => a.localeCompare(b))) {
  const level = ERROR_RULES.has(rule) ? 'error' : 'warning';
  console.log(`${rule} (${level}): ${list.length}`);
  for (const p of list.slice(0, limit)) console.log(`  ${p.hub}/${p.file}: ${p.message}`);
  if (list.length > limit) console.log(`  ... ${list.length - limit} more (use --all)`);
}

const errors = problems.filter((p) => ERROR_RULES.has(p.rule)).length;
const warnings = problems.length - errors;
const skipped = skippedApps.length > 0 ? ` ToolLink apps not checked out: ${skippedApps.join(', ')}.` : '';
console.log(
  `check-hubs: ${posts.length} posts in ${HUBS.length} hubs, ${errors} errors, ${warnings} warnings.${skipped}`,
);
if (errors > 0 || (args.has('--strict') && warnings > 0)) process.exit(1);
