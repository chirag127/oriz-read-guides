// Rebuilds the Cloudflare Bulk Redirect list `oriz_blog_migration` from the guide site migration lists.
// Usage: node scripts/build-redirects.ts [--apply] [--skip-targets]
//   default        dry run: reads the live list, prints the diff, checks every target answers 200, uploads nothing
//   --apply        also replaces the list items (only when there are no unresolved conflicts and no failed targets)
//   --skip-targets skip the 200 check on targets (dry run only; --apply always checks)
// Env (from the shell or C:/ws/.env style KEY=value lines in $ORIZ_ENV_FILE): CLOUDFLARE_ACCOUNT_ID,
// CLOUDFLARE_API_TOKEN (needs Account Filter Lists edit). The token is never printed.
// Works on the existing list only: it never creates, renames or deletes a list.
import { existsSync, readFileSync } from 'node:fs';
import { HUBS } from '../src/lib/hubs.ts';
import { CloudflareLists } from './lib/cloudflare.ts';
import { toFeedItem } from './lib/feed-builder.ts';
import { readHubPosts, readMigration } from './lib/hub-files.ts';
import {
  checkTargets,
  collectClaims,
  diffItems,
  LIST_NAME,
  resolveClaims,
  targetMap,
  toItems,
} from './lib/redirects.ts';

const args = new Set(process.argv.slice(2));
const apply = args.has('--apply');
const root = process.cwd();

function env(name: string): string {
  const direct = process.env[name]?.trim();
  if (direct) return direct;
  const file = process.env.ORIZ_ENV_FILE;
  if (file && existsSync(file)) {
    for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
      const at = line.indexOf('=');
      if (at > 0 && line.slice(0, at).trim() === name) {
        return line
          .slice(at + 1)
          .trim()
          .replace(/^["']|["']$/g, '');
      }
    }
  }
  throw new Error(`Set ${name} (or ORIZ_ENV_FILE pointing at a KEY=value file).`);
}

const canonicalPaths = new Map<string, string>();
for (const { slug } of HUBS) {
  for (const post of readHubPosts(root, slug)) {
    const item = toFeedItem(post);
    if (item.canonicalPath !== undefined) canonicalPaths.set(`${item.hub}/${item.slug}`, item.canonicalPath);
  }
}
const { claims, counts, offZoneHosts } = collectClaims(
  HUBS.map(({ slug }) => ({ hub: slug, items: readMigration(root, slug) })),
  canonicalPaths,
);
console.log(
  `migration: ${counts.included} items with an oriz.in old URL, ${claims.size} unique old paths; ` +
    `left out: ${counts.noUrl} with no old URL, ${counts.offZone} off the oriz.in zone ` +
    `(${[...offZoneHosts].map(([h, n]) => `${h} ${n}`).join(', ') || 'none'}), ` +
    `${counts.invalid} invalid, ${counts.notDone} not migrated or merged.`,
);

const cf = new CloudflareLists(env('CLOUDFLARE_ACCOUNT_ID'), env('CLOUDFLARE_API_TOKEN'));
const list = await cf.findList(LIST_NAME);
const live = await cf.listItems(list.id);
console.log(`live list ${LIST_NAME} (${list.id.slice(0, 8)}...): ${live.length} items.`);

const { targets, keptPicks, unresolved } = resolveClaims(claims, targetMap(live));
const wanted = toItems(targets);
const diff = diffItems(wanted, live);
const multi = [...claims.values()].filter((c) => c.length > 1).length;
console.log(
  `wanted: ${wanted.length} items for ${targets.size} paths. Conflicts: ${multi} paths claimed by 2+ hubs, ` +
    `${keptPicks.length} kept the live pick, ${unresolved.length} unresolved.`,
);
console.log(
  `diff: ${diff.added.length} added, ${diff.changed.length} changed, ${diff.removed.length} removed, ` +
    `${diff.unchanged} unchanged.`,
);
for (const s of diff.added.slice(0, 40)) console.log(`  + ${s}`);
for (const c of diff.changed.slice(0, 40)) console.log(`  ~ ${c.source}: ${c.from} -> ${c.to}`);
for (const s of diff.removed.slice(0, 40)) console.log(`  - ${s}`);
for (const u of unresolved) console.log(`  ! ${u.path}: ${u.targets.join(' | ')}`);

let failed: { url: string; status: number | string }[] = [];
if (apply || !args.has('--skip-targets')) {
  failed = await checkTargets([...targets.values()]);
  console.log(`targets: ${new Set(targets.values()).size} unique, ${failed.length} not 200.`);
  for (const f of failed) console.log(`  x ${f.url}: ${f.status}`);
}

if (!apply) {
  console.log('Dry run: nothing uploaded. Re-run with --apply to replace the list items.');
} else if (unresolved.length > 0 || failed.length > 0) {
  console.error('Not applied: fix the unresolved conflicts and failed targets first.');
  process.exit(1);
} else if (diff.added.length + diff.changed.length + diff.removed.length === 0) {
  console.log('Not applied: the live list already matches.');
} else {
  const operation = await cf.replaceItems(list.id, wanted);
  await cf.waitForOperation(operation);
  console.log(`Applied: bulk operation ${operation} completed, ${wanted.length} items.`);
}
