// Writes data/blog-feed.json, the guide discovery snapshot and /guides/rss.xml feed.
// Usage: node scripts/build-feed.ts [--offline] [--check]
//   --offline  local checkout only; does not establish publication
//   --check    compare with the committed snapshot and exit 1 when it is out of date (writes nothing)
// Needs the hub submodules: git submodule update --init
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { SNAPSHOT_FILE } from '../src/lib/snapshot.ts';
import { buildFeed, serializeFeed } from './lib/feed-builder.ts';

const args = new Set(process.argv.slice(2));
const root = process.cwd();
const out = resolve(root, SNAPSHOT_FILE);

const offline = args.has('--offline');
const { items, report } = await buildFeed({ root, live: !offline });
if (offline) console.log('build-feed: offline local checkout; publication has not been checked.');
for (const row of report) {
  const extra =
    row.notLive.length > 0 ? `, ${row.notLive.length} not in the live sitemap yet (left out)` : '';
  console.log(`${row.hub}: ${row.kept} of ${row.posts} eligible guides${extra}`);
}

const next = serializeFeed(items);
if (args.has('--check')) {
  const current = existsSync(out) ? readFileSync(out, 'utf8').replaceAll('\r\n', '\n') : '';
  if (current !== next) {
    console.error(`build-feed: ${SNAPSHOT_FILE} is out of date. Run pnpm feed and commit it.`);
    process.exit(1);
  }
  console.log(`build-feed: ${SNAPSHOT_FILE} is current (${items.length} guides).`);
} else {
  writeFileSync(out, next, 'utf8');
  console.log(`build-feed: wrote ${items.length} guides from ${report.length} hubs to ${SNAPSHOT_FILE}`);
}
