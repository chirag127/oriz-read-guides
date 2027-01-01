// Writes study data directly from canonical guide Markdown, independently of the feed snapshot.
// Usage: node scripts/build-guides.ts [--offline] [--check]
//   --offline  local checkout only; does not establish publication
//   --check    compare with the committed file and exit 1 when it is out of date (writes nothing)
// Live mode (the default) includes only canonical URLs listed by each hub's live sitemap.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { assertGuides } from '../src/lib/guides.ts';
import { GUIDES_FILE } from '../src/lib/guides-data.ts';
import { HUBS } from '../src/lib/hubs.ts';
import { selectGuidePosts } from './lib/feed-builder.ts';
import { toGuide } from './lib/guide-builder.ts';

const root = process.cwd();
const args = new Set(process.argv.slice(2));
const check = args.has('--check');
const offline = args.has('--offline');
const { posts } = await selectGuidePosts({ root, live: !offline });
const hubs = new Map(HUBS.map((hub) => [hub.slug, hub]));
const guides = posts.map((post) => toGuide(post, hubs.get(post.hub)!.ymyl));
if (offline) console.log('build-guides: offline local checkout; publication has not been checked.');
guides.sort((a, b) => a.id.localeCompare(b.id));
const out = `${JSON.stringify(assertGuides(guides), null, 2)}\n`;
const file = resolve(root, GUIDES_FILE);
if (check) {
  const current = existsSync(file) ? readFileSync(file, 'utf8').replaceAll('\r\n', '\n') : '';
  if (current !== out) {
    console.error(`build-guides: ${GUIDES_FILE} is out of date. Run pnpm guides and commit it.`);
    process.exit(1);
  }
  console.log(`build-guides: ${GUIDES_FILE} is current (${guides.length} guides).`);
} else {
  writeFileSync(file, out, 'utf8');
  const quizzable = guides.filter((g) => g.summary.length >= 5).length;
  const withList = guides.filter((g) => g.checklist.length > 0).length;
  console.log(
    `build-guides: wrote ${guides.length} guides to ${GUIDES_FILE} (${quizzable} with 5+ key points, ${withList} with a checklist)`,
  );
}
